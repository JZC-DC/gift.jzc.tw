/**
 * useDriveSync — v2.35.0 保險箱同步 (Vault v2)
 *
 * 核心原則：
 * 1. 雲端資料以「同步密碼」保護的隨機資料金鑰加密 (見 lib/vault.ts)。
 * 2. 自動遷移：偵測到舊版 (Email / UID 金鑰) 資料時，請使用者設定同步密碼後轉換為 v2，
 *    並清除雲端舊版本。
 * 3. 裝置記憶：解鎖後的金鑰以不可匯出的形式保存在此裝置，登出即清除。
 */

import { useEffect, useRef, useCallback } from "react";
import { useAuthStore } from "@/store/useAuthStore";
import { useCardStore } from "@/store/useCardStore";
import { VERSION } from "@/constants/version";
import { useVaultStore } from "@/store/useVaultStore";
import {
  getOrCreateDriveFile,
  readDriveText,
  writeDriveText,
  decryptLegacyDB,
  deleteOldRevisions,
  cleanupTrash,
  type DriveDB,
} from "@/lib/driveFile";
import {
  createVault,
  unlockVault,
  decryptEnvelope,
  encryptEnvelope,
  parseEnvelope,
  headerOf,
  WrongPasswordError,
  type VaultHeader,
} from "@/lib/vault";
import { loadDeviceKey, saveDeviceKey } from "@/lib/keyStore";
import { mergeCards } from "@/lib/mergeCards";

const MAX_BACKOFF_MS = 60_000;
const LEGACY_CLEANUP_KEY = "zj-legacy-cleanup-pending";

function readLegacyCleanupFlag(): boolean {
  try {
    return localStorage.getItem(LEGACY_CLEANUP_KEY) === "1";
  } catch {
    return false;
  }
}

export function useDriveSync() {
  const { user, setSyncStatus, setSyncError } = useAuthStore();
  const {
    cards: storeCards,
    setCards,
    markCardSynced,
    isInitialized,
    finishInitialization,
    addCustomMerchant,
    syncQueue,
    isGlobalSyncing,
    setGlobalSyncing,
    removeFromQueue,
    setCloudFileIds,
    addSyncLog,
  } = useCardStore();

  const hiddenIdRef    = useRef<string | null>(null);
  const visibleIdRef   = useRef<string | null>(null);
  const retryCountRef  = useRef(0);
  const retryTimerRef  = useRef<ReturnType<typeof setTimeout> | null>(null);
  const workerBusyRef  = useRef(false);

  // 帳號識別 (用於裝置金鑰索引與舊版資料遷移，不再作為加密金鑰)
  const primaryEmail = user?.email;
  const legacyUid = user?.uid;

  // 雙發寫入
  const processQueue = useCallback(async () => {
    if (workerBusyRef.current || syncQueue.length === 0) return;
    if (!hiddenIdRef.current || !user?.driveToken || !primaryEmail) return;
    const { dek, header, status } = useVaultStore.getState();
    if (status !== "ready" || !dek || !header) return;

    workerBusyRef.current = true;
    setGlobalSyncing(true);
    setSyncStatus(true, useAuthStore.getState().lastSync);

    const batchIds = [...syncQueue];
    
    try {
      const currentDB = {
        version: 1,
        lastModified: Date.now(),
        cards: storeCards.map(({ isSynced: _, ...c }) => c) as any,
        customMerchants: useCardStore.getState().customMerchants,
      };

      const body = await encryptEnvelope(currentDB, dek, header);
      await writeDriveText(user.driveToken, hiddenIdRef.current, body, addSyncLog);

      if (visibleIdRef.current) {
        writeDriveText(user.driveToken, visibleIdRef.current, body).catch(() => {});
      }

      removeFromQueue(batchIds);
      batchIds.forEach(id => markCardSynced(id, true));
      
      setSyncStatus(false, Date.now());
      setSyncError(false);
      retryCountRef.current = 0;
      addSyncLog(`✅ 已同步。`);

    } catch (e: any) {
      addSyncLog(`❌ 同步失敗: ${e.message || e}`);
      setSyncStatus(false, useAuthStore.getState().lastSync);
      setSyncError(true);

      const delay = Math.min(2000 * Math.pow(2, retryCountRef.current), MAX_BACKOFF_MS);
      retryCountRef.current = Math.min(retryCountRef.current + 1, 5);
      
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
      retryTimerRef.current = setTimeout(() => {
        workerBusyRef.current = false;
        processQueue();
      }, delay);
    } finally {
      workerBusyRef.current = false;
      setGlobalSyncing(false);
      if (useCardStore.getState().syncQueue.length > 0) {
        setTimeout(() => processQueue(), 100);
      }
    }
  }, [user?.driveToken, primaryEmail, syncQueue, storeCards, setGlobalSyncing, removeFromQueue, markCardSynced, setSyncStatus, setSyncError, addSyncLog]);

  // ─── 初始化邏輯 (極簡遷移版) ──────────────────────────
  useEffect(() => {
    if (!user?.driveToken || !primaryEmail) return;

    const vault = useVaultStore.getState();
    let cancelled = false;

    const init = async () => {
      vault.setStatus("checking");
      setSyncStatus(true, null);

      try {
        const token = user.driveToken!;

        // 1. 建立連結
        const [hid, vid] = await Promise.all([
          getOrCreateDriveFile(token, 'appDataFolder', addSyncLog),
          getOrCreateDriveFile(token, 'drive', addSyncLog)
        ]);

        hiddenIdRef.current = hid;
        visibleIdRef.current = vid;
        setCloudFileIds({ visible: vid, hidden: hid });

        // 2. 解鎖保險箱
        const hiddenText = await readDriveText(token, hid, addSyncLog);
        const envelope = parseEnvelope(hiddenText);

        let dek: CryptoKey | null = null;
        let header: VaultHeader;
        let cloudDb: DriveDB | null = null;
        let migrated = false;

        if (envelope) {
          header = headerOf(envelope);

          // 2a. 先嘗試此裝置記住的金鑰
          const deviceKey = await loadDeviceKey(primaryEmail);
          if (deviceKey) {
            try {
              cloudDb = await decryptEnvelope(envelope, deviceKey);
              dek = deviceKey;
            } catch {
              addSyncLog(`🔑 裝置金鑰已失效，需要重新輸入同步密碼。`);
            }
          }

          // 2b. 請使用者輸入同步密碼
          let error: string | null = null;
          while (!dek || !cloudDb) {
            setSyncStatus(false, null);
            const password = await useVaultStore.getState().requestPassword("locked", { error });
            if (cancelled) return;
            try {
              const unlocked = await unlockVault(header, password);
              cloudDb = await decryptEnvelope(envelope, unlocked);
              dek = unlocked;
            } catch (e) {
              error = e instanceof WrongPasswordError ? "同步密碼錯誤，請再試一次。" : "無法解開雲端資料，請再試一次。";
            }
          }
          await saveDeviceKey(primaryEmail, dek);
          addSyncLog(`🔓 保險箱已解鎖。`);
        } else {
          // 2c. 舊版資料或全新帳號：讀取後要求設定同步密碼
          let legacyDb = await decryptLegacyDB(hiddenText, primaryEmail, legacyUid);
          if (legacyDb.cards.length === 0) {
            try {
              const visibleText = await readDriveText(token, vid);
              if (!parseEnvelope(visibleText)) {
                const visibleDb = await decryptLegacyDB(visibleText, primaryEmail, legacyUid);
                if (visibleDb.cards.length > 0) {
                  addSyncLog(`🔄 發現舊資料，執行自動遷移。`);
                  legacyDb = visibleDb;
                }
              }
            } catch {
              // 略過
            }
          }

          setSyncStatus(false, null);
          let error: string | null = null;
          let created: { header: VaultHeader; dek: CryptoKey } | null = null;
          while (!created) {
            const password = await useVaultStore.getState().requestPassword("needs-setup", {
              error,
              legacyCardCount: legacyDb.cards.length,
            });
            if (cancelled) return;
            try {
              created = await createVault(password);
            } catch (e: any) {
              error = e?.message || "建立失敗，請再試一次。";
            }
          }
          header = created.header;
          dek = created.dek;
          cloudDb = legacyDb;
          migrated = true;
          await saveDeviceKey(primaryEmail, dek);
          addSyncLog(`🔐 已啟用同步密碼保護。`);
        }

        if (cancelled) return;
        setSyncStatus(true, null);
        useVaultStore.getState().setReady(header, dek);

        // 3. 解鎖後才讀取本機快取 (本機資料同樣以資料金鑰加密)
        await (useCardStore.persist as any).rehydrate();

        const { db: cleanedDb, changed } = cleanupTrash(cloudDb);

        const localCards = useCardStore.getState().cards;
        const mergedCards = mergeCards(cleanedDb.cards, localCards, migrated);
        setCards(mergedCards as any);
        if (cleanedDb.customMerchants) {
          cleanedDb.customMerchants.forEach((m) => addCustomMerchant(m));
        }

        // 4. 遷移或清理後寫回 v2 格式
        if (migrated || changed) {
          const toWrite: DriveDB = migrated
            ? { ...cleanedDb, cards: mergedCards.map(({ isSynced: _, ...c }) => c) }
            : cleanedDb;
          const body = await encryptEnvelope(toWrite, dek, header);
          await writeDriveText(token, hid, body, addSyncLog);
          await writeDriveText(token, vid, body).catch(() => {});
          if (migrated) {
            // 舊版本先保留作為安全網，下次以同步密碼成功解鎖後才清除
            try { localStorage.setItem(LEGACY_CLEANUP_KEY, "1"); } catch {}
            setCards(mergedCards.map((c) => ({ ...c, isSynced: true })) as any);
          }
        } else if (readLegacyCleanupFlag()) {
          // 5. 遷移後的下一次啟動：確認 v2 可正常解開後，刪除以舊金鑰加密的歷史版本
          await deleteOldRevisions(token, hid, addSyncLog);
          await deleteOldRevisions(token, vid, addSyncLog);
          try { localStorage.removeItem(LEGACY_CLEANUP_KEY); } catch {}
        }

        setSyncStatus(false, Date.now());
        addSyncLog(`🏁 ZJ Card ${VERSION} 同步已就緒。`);
      } catch (err: any) {
        addSyncLog(`🔥 初始化失敗: ${err.message || err}`);
        setSyncStatus(false, null);
        setSyncError(true);
      } finally {
        if (!cancelled) finishInitialization();
      }
    };

    init();
    return () => {
      cancelled = true;
    };
  }, [user?.driveToken, primaryEmail, legacyUid]);

  useEffect(() => {
    if (isInitialized && hiddenIdRef.current && syncQueue.length > 0) {
      processQueue();
    }
  }, [syncQueue, isInitialized, processQueue]);
}
