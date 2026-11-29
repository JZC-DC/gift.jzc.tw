/**
 * useDriveSync — v2.35.0 隨機金鑰同步
 *
 * 核心原則：
 * 1. 卡片資料以每位使用者專屬的隨機金鑰加密 (見 lib/vault.ts)，
 *    金鑰存放在 Google Drive 隱藏應用程式資料夾，只有 ZJ Card 讀得到。
 * 2. 自動遷移：偵測到舊版 (Email / UID 金鑰) 資料時，自動轉換為新格式，使用者無感。
 * 3. 安全第一：雲端資料解不開時絕不覆寫；遷移時保守合併；
 *    舊版檔案與歷史版本保留到下一次成功啟動後才清除。
 * 4. 不再寫入 Drive 根目錄的可見同步檔。
 */

import { useEffect, useRef, useCallback } from "react";
import { useAuthStore } from "@/store/useAuthStore";
import { useCardStore } from "@/store/useCardStore";
import { useVaultStore } from "@/store/useVaultStore";
import { VERSION } from "@/constants/version";
import {
  getOrCreateDataFile,
  getOrCreateKeyFile,
  findVisibleDriveFile,
  readDriveText,
  writeDriveText,
  decryptLegacyDB,
  deleteOldRevisions,
  deleteDriveFile,
  cleanupTrash,
  type DriveDB,
} from "@/lib/driveFile";
import {
  generateRawKey,
  importDataKey,
  decryptEnvelope,
  encryptEnvelope,
  parseEnvelope,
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
    setGlobalSyncing,
    removeFromQueue,
    setCloudFileIds,
    addSyncLog,
  } = useCardStore();

  const hiddenIdRef    = useRef<string | null>(null);
  // 只有在成功解開雲端資料後才允許寫入，避免覆寫無法解密的檔案
  const cloudReadyRef  = useRef(false);
  const retryCountRef  = useRef(0);
  const retryTimerRef  = useRef<ReturnType<typeof setTimeout> | null>(null);
  const workerBusyRef  = useRef(false);
  const processQueueRef = useRef<() => void>(() => {});

  // 帳號識別 (用於裝置金鑰索引與舊版資料遷移，不再作為加密金鑰)
  const primaryEmail = user?.email;
  const legacyUid = user?.uid;

  const processQueue = useCallback(async () => {
    if (workerBusyRef.current || syncQueue.length === 0) return;
    if (!cloudReadyRef.current || !hiddenIdRef.current || !user?.driveToken || !primaryEmail) return;
    const { dek } = useVaultStore.getState();
    if (!dek) return;

    workerBusyRef.current = true;
    setGlobalSyncing(true);
    setSyncStatus(true, useAuthStore.getState().lastSync);

    const batchIds = [...syncQueue];

    try {
      const currentDB: DriveDB = {
        version: 1,
        lastModified: Date.now(),
        cards: storeCards.map(({ isSynced: _, ...c }) => c) as any,
        customMerchants: useCardStore.getState().customMerchants,
      };

      const body = await encryptEnvelope(currentDB, dek);
      await writeDriveText(user.driveToken, hiddenIdRef.current, body, addSyncLog);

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

  processQueueRef.current = processQueue;

  // ─── 初始化 ───────────────────────────────────────────
  useEffect(() => {
    if (!user?.driveToken || !primaryEmail) return;

    let cancelled = false;
    cloudReadyRef.current = false;

    const init = async () => {
      setSyncStatus(true, null);
      const vault = useVaultStore.getState();
      if (vault.status !== "ready") vault.setStatus("checking");

      try {
        const token = user.driveToken!;

        // 0. 先用裝置記住的金鑰讀取本機快取，離線時也能顯示條碼
        const deviceKey = await loadDeviceKey(primaryEmail);
        if (deviceKey && useVaultStore.getState().status !== "ready") {
          useVaultStore.getState().setReady(deviceKey);
          await (useCardStore.persist as any).rehydrate();
        } else if (!deviceKey) {
          // 尚未升級的裝置：先讀取舊格式的本機快取，即使雲端同步失敗也能顯示卡片
          await (useCardStore.persist as any).rehydrate();
        }

        // 1. 取得資料檔與金鑰 (皆在隱藏應用程式資料夾)
        const [hid, keyFile, vid] = await Promise.all([
          getOrCreateDataFile(token, addSyncLog),
          getOrCreateKeyFile(token, generateRawKey, addSyncLog),
          findVisibleDriveFile(token).catch(() => null),
        ]);
        if (cancelled) return;

        hiddenIdRef.current = hid;
        setCloudFileIds({ visible: vid, hidden: hid, key: keyFile.fileId });
        const dek = await importDataKey(keyFile.rawKey);

        // 2. 讀取並解開雲端資料
        const hiddenText = await readDriveText(token, hid, addSyncLog);
        const envelope = parseEnvelope(hiddenText);

        let cloudDb: DriveDB;
        let migrated = false;

        if (envelope) {
          // 解不開就丟出錯誤，絕不覆寫
          cloudDb = await decryptEnvelope(envelope, dek);
          addSyncLog(`✅ 解析成功。`);
        } else {
          // 舊版資料：用舊金鑰解開後轉換為新格式
          cloudDb = await decryptLegacyDB(hiddenText, primaryEmail, legacyUid);
          if (cloudDb.cards.length === 0 && vid) {
            try {
              const visibleDb = await decryptLegacyDB(await readDriveText(token, vid), primaryEmail, legacyUid);
              if (visibleDb.cards.length > 0) {
                addSyncLog(`🔄 發現舊資料，執行自動遷移。`);
                cloudDb = visibleDb;
              }
            } catch {
              // 略過
            }
          }
          migrated = hiddenText.trim() !== "" || cloudDb.cards.length > 0;
          if (migrated) addSyncLog(`🔐 正在升級為新版加密...`);
        }
        if (cancelled) return;

        // 3. 儲存金鑰並讀取本機快取
        await saveDeviceKey(primaryEmail, dek);
        const previousKey = useVaultStore.getState().dek;
        useVaultStore.getState().setReady(dek);
        if (previousKey !== dek) {
          await (useCardStore.persist as any).rehydrate();
        }

        const { db: cleanedDb, changed } = cleanupTrash(cloudDb);

        const localCards = useCardStore.getState().cards;
        const mergedCards = mergeCards(cleanedDb.cards, localCards, migrated);
        setCards(mergedCards as any);
        if (cleanedDb.customMerchants) {
          cleanedDb.customMerchants.forEach((m) => addCustomMerchant(m));
        }

        // 4. 遷移或清理後寫回新格式
        if (migrated || changed || hiddenText.trim() === "") {
          const toWrite: DriveDB = { ...cleanedDb, cards: mergedCards.map(({ isSynced: _, ...c }) => c) };
          await writeDriveText(token, hid, await encryptEnvelope(toWrite, dek), addSyncLog);
          if (migrated) {
            // 舊版檔案與歷史版本先保留作為安全網，下次成功啟動後才清除
            try { localStorage.setItem(LEGACY_CLEANUP_KEY, "1"); } catch {}
            setCards(mergedCards.map((c) => ({ ...c, isSynced: true })) as any);
            addSyncLog(`🔐 已升級為新版加密。`);
          }
        } else if (readLegacyCleanupFlag()) {
          // 5. 遷移後的下一次啟動：新格式已確認可正常讀取，清除以舊金鑰加密的資料
          await deleteOldRevisions(token, hid, addSyncLog);
          if (vid) {
            await deleteDriveFile(token, vid).catch(() => {});
            setCloudFileIds({ visible: null, hidden: hid, key: keyFile.fileId });
            addSyncLog(`🧹 已移除 Drive 根目錄的舊版同步檔。`);
          }
          try { localStorage.removeItem(LEGACY_CLEANUP_KEY); } catch {}
        }

        cloudReadyRef.current = true;
        setSyncStatus(false, Date.now());
        addSyncLog(`🏁 ZJ Card ${VERSION} 同步已就緒。`);
        // 送出在連線完成前就排入佇列的變更
        setTimeout(() => processQueueRef.current(), 0);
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
    if (isInitialized && cloudReadyRef.current && syncQueue.length > 0) {
      processQueue();
    }
  }, [syncQueue, isInitialized, processQueue]);
}
