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
  listAllKeys,
  listRevisions,
  readRevisionText,
  type DriveDB,
  type DriveCard,
} from "@/lib/driveFile";
import {
  generateRawKey,
  importDataKey,
  decryptEnvelope,
  encryptEnvelope,
  parseEnvelope,
  type DataEnvelope,
} from "@/lib/vault";
import { loadDeviceKey, saveDeviceKey } from "@/lib/keyStore";
import { mergeCards, type LocalCard } from "@/lib/mergeCards";

const MAX_BACKOFF_MS = 60_000;
const LEGACY_CLEANUP_KEY = "zj-legacy-cleanup-pending";
// 遷移後保留舊版檔案與歷史版本的天數，期間如有問題仍可從中救回資料
const LEGACY_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;

/** 回傳待清除旗標的建立時間；沒有旗標回傳 null。 */
function readLegacyCleanupFlag(): number | null {
  try {
    const v = localStorage.getItem(LEGACY_CLEANUP_KEY);
    if (!v) return null;
    const ts = Number(v);
    // 舊版旗標為 "1"：重新計算保留期
    if (!Number.isFinite(ts) || ts < 1_000_000_000_000) {
      localStorage.setItem(LEGACY_CLEANUP_KEY, String(Date.now()));
      return Date.now();
    }
    return ts;
  } catch {
    return null;
  }
}

function setLegacyCleanupFlag() {
  try {
    if (!localStorage.getItem(LEGACY_CLEANUP_KEY)) localStorage.setItem(LEGACY_CLEANUP_KEY, String(Date.now()));
  } catch {}
}

/** 同一分頁內的初始化與上傳依序執行，避免同時建立多把金鑰，或用較舊的雲端內容蓋掉剛上傳的變更。 */
let chain: Promise<void> = Promise.resolve();

function runExclusive(task: () => Promise<void>): Promise<void> {
  const run = chain.then(task);
  chain = run.catch(() => {});
  return run;
}

/** 移除只在本機使用的欄位 */
function stripLocal(cards: LocalCard[]): DriveCard[] {
  return cards.map(({ isSynced: _, ...c }) => c);
}

async function tryDecryptEnvelope(envelope: DataEnvelope, keys: CryptoKey[]): Promise<{ db: DriveDB; key: CryptoKey } | null> {
  for (const key of keys) {
    try {
      return { db: await decryptEnvelope(envelope, key), key };
    } catch {
      // 試下一把
    }
  }
  return null;
}

/** 以所有可能的金鑰 (新版金鑰、舊版 Email / UID 金鑰) 解開一段雲端內容。 */
async function decryptAnyFormat(text: string, keys: CryptoKey[], email: string, uid?: string): Promise<DriveDB | null> {
  const env = parseEnvelope(text);
  if (env) return (await tryDecryptEnvelope(env, keys))?.db ?? null;
  try {
    return await decryptLegacyDB(text, email, uid);
  } catch {
    return null;
  }
}

/** 以 id 合併多份卡片清單，後面的來源覆蓋前面的。 */
function unionCards(...lists: DriveCard[][]): DriveCard[] {
  const map = new Map<string, DriveCard>();
  lists.forEach((list) => list.forEach((c) => map.set(c.id, c)));
  return Array.from(map.values());
}

/**
 * 從 Drive 根目錄舊檔與隱藏檔的歷史版本救回卡片。都找不到時丟出錯誤 (呼叫端不會寫入)。
 */
async function recoverFromHistory(
  token: string, hid: string, vid: string | null, keys: CryptoKey[], email: string, uid?: string,
): Promise<DriveDB> {
  let rootCards: DriveCard[] = [];
  if (vid) {
    const rootDb = await decryptAnyFormat(await readDriveText(token, vid).catch(() => ""), keys, email, uid);
    rootCards = rootDb?.cards ?? [];
  }
  let revisionDb: DriveDB | null = null;
  const revisions = await listRevisions(token, hid);
  for (const rev of revisions.reverse()) {
    const text = await readRevisionText(token, hid, rev).catch(() => "");
    if (!text.trim()) continue;
    const db = await decryptAnyFormat(text, keys, email, uid);
    if (db && db.cards.length > 0) { revisionDb = db; break; }
  }
  if (rootCards.length === 0 && !revisionDb) {
    throw new Error("雲端資料無法解密，且找不到可救回的舊版資料。");
  }
  return {
    ...(revisionDb ?? { version: 1, lastModified: Date.now(), customMerchants: [] }),
    cards: unionCards(rootCards, revisionDb?.cards ?? []),
  } as DriveDB;
}

export function useDriveSync() {
  const { user, offline, setSyncStatus, setSyncError } = useAuthStore();
  const {
    setCards,
    applyCloud,
    isInitialized,
    finishInitialization,
    syncQueue,
    setGlobalSyncing,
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

  /** 失敗後等待重試，每次間隔加倍 (2 秒起，最長 1 分鐘) */
  const scheduleRetry = useCallback(() => {
    const delay = Math.min(2000 * Math.pow(2, retryCountRef.current), MAX_BACKOFF_MS);
    retryCountRef.current = Math.min(retryCountRef.current + 1, 5);
    if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    retryTimerRef.current = setTimeout(() => {
      retryTimerRef.current = null;
      processQueueRef.current();
    }, delay);
  }, []);

  /**
   * v2.40.1 上傳本機變更：先讀取雲端最新內容再合併，避免蓋掉其他裝置的變更。
   */
  const processQueue = useCallback(async () => {
    if (workerBusyRef.current || !cloudReadyRef.current || useCardStore.getState().syncQueue.length === 0) return;
    workerBusyRef.current = true;
    if (retryTimerRef.current) { clearTimeout(retryTimerRef.current); retryTimerRef.current = null; }

    let uploaded = false;
    const upload = async () => {
      const token = useAuthStore.getState().user?.driveToken;
      const fileId = hiddenIdRef.current;
      const { dek } = useVaultStore.getState();
      if (!cloudReadyRef.current || !token || !fileId || !dek) return;

      setGlobalSyncing(true);
      setSyncStatus(true, useAuthStore.getState().lastSync);
      try {
        const text = await readDriveText(token, fileId);
        const envelope = parseEnvelope(text);
        if (!envelope) throw new Error("雲端資料格式不符，先不寫入。");
        const cloudDb = await decryptEnvelope(envelope, dek);

        const { cards, customMerchants, deletedIds } = useCardStore.getState();
        const next: DriveDB = {
          ...cloudDb,
          lastModified: Date.now(),
          cards: stripLocal(mergeCards(cloudDb.cards, cards, false, deletedIds)),
          customMerchants: Array.from(new Set([...(cloudDb.customMerchants ?? []), ...customMerchants])),
        };
        await writeDriveText(token, fileId, await encryptEnvelope(next, dek), addSyncLog);

        applyCloud(next);
        uploaded = true;
        setSyncStatus(false, Date.now());
        setSyncError(false);
        retryCountRef.current = 0;
        addSyncLog(`✅ 已同步。`);
      } catch (e: any) {
        addSyncLog(`❌ 同步失敗: ${e.message || e}`);
        setSyncStatus(false, useAuthStore.getState().lastSync);
        setSyncError(true);
        scheduleRetry();
      } finally {
        setGlobalSyncing(false);
      }
    };

    try {
      await runExclusive(upload);
    } finally {
      workerBusyRef.current = false;
    }
    // 上傳途中又有新的變更：接著傳。失敗時則等重試計時器
    if (uploaded && useCardStore.getState().syncQueue.length > 0) {
      setTimeout(() => processQueueRef.current(), 100);
    }
  }, [applyCloud, setGlobalSyncing, setSyncStatus, setSyncError, addSyncLog, scheduleRetry]);

  processQueueRef.current = processQueue;

  useEffect(() => () => {
    if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    cloudReadyRef.current = false;
  }, []);

  // ─── 初始化 ───────────────────────────────────────────
  useEffect(() => {
    if (!primaryEmail) return;

    let cancelled = false;
    cloudReadyRef.current = false;

    // v2.41.0 離線：只讀取本機快取。恢復連線後這個 effect 會重跑，並補傳離線時的變更
    if (offline || !user?.driveToken) {
      const loadLocal = async () => {
        if (cancelled) return;
        if (useVaultStore.getState().status !== "ready") {
          const deviceKey = await loadDeviceKey(primaryEmail);
          if (cancelled) return;
          if (deviceKey) useVaultStore.getState().setReady(deviceKey);
          await (useCardStore.persist as any).rehydrate();
        }
        setSyncStatus(false, useAuthStore.getState().lastSync);
        finishInitialization();
      };
      void runExclusive(loadLocal);
      return () => { cancelled = true; };
    }

    const init = async () => {
      setSyncStatus(true, null);
      const vault = useVaultStore.getState();
      if (vault.status !== "ready") vault.setStatus("checking");
      const token = user.driveToken!;
      let vid: string | null = null;

      try {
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
        const [hid, keyFile, visibleId] = await Promise.all([
          getOrCreateDataFile(token, addSyncLog),
          getOrCreateKeyFile(token, generateRawKey, addSyncLog),
          findVisibleDriveFile(token).catch(() => null),
        ]);
        vid = visibleId;
        if (cancelled) return;

        hiddenIdRef.current = hid;
        setCloudFileIds({ visible: vid, hidden: hid, key: keyFile.fileId });
        const dek = await importDataKey(keyFile.rawKey);

        // 2. 讀取並解開雲端資料
        const hiddenText = await readDriveText(token, hid, addSyncLog);
        const envelope = parseEnvelope(hiddenText);

        let cloudDb: DriveDB;
        let migrated = false;
        let needsWrite = false;

        if (envelope) {
          const opened = await tryDecryptEnvelope(envelope, [dek]);
          if (opened) {
            cloudDb = opened.db;
            addSyncLog(`✅ 解析成功。`);
          } else {
            // 救援：資料可能是用另一把金鑰加密 (多台裝置同時首次升級)，
            // 或需要從根目錄舊檔 / 歷史版本找回。找不回來就丟出錯誤，絕不覆寫。
            addSyncLog(`⚠️ 目前的金鑰解不開雲端資料，嘗試救回...`);
            const others: CryptoKey[] = [];
            for (const k of await listAllKeys(token)) {
              if (k.fileId === keyFile.fileId) continue;
              try { others.push(await importDataKey(k.rawKey)); } catch {}
            }
            const alt = await tryDecryptEnvelope(envelope, others);
            if (alt) {
              cloudDb = alt.db;
              addSyncLog(`🩹 已用另一把金鑰解開資料，統一改用同一把金鑰。`);
            } else {
              cloudDb = await recoverFromHistory(token, hid, vid, [dek, ...others], primaryEmail, legacyUid);
              migrated = true;
              addSyncLog(`🩹 已從舊版同步檔救回 ${cloudDb.cards.length} 張卡片。`);
            }
            needsWrite = true;
          }
        } else {
          // 舊版資料：用舊金鑰解開後轉換為新格式
          try {
            cloudDb = await decryptLegacyDB(hiddenText, primaryEmail, legacyUid);
          } catch {
            // 隱藏檔解不開：改從根目錄舊檔與歷史版本救回 (找不回來才丟出錯誤)
            addSyncLog(`⚠️ 隱藏同步檔無法解析，嘗試從舊版同步檔救回...`);
            cloudDb = await recoverFromHistory(token, hid, vid, [dek], primaryEmail, legacyUid);
            addSyncLog(`🩹 已從舊版同步檔救回 ${cloudDb.cards.length} 張卡片。`);
          }
          if (vid) {
            try {
              const visibleDb = await decryptLegacyDB(await readDriveText(token, vid), primaryEmail, legacyUid);
              if (visibleDb.cards.length > 0) {
                addSyncLog(`🔄 合併 Drive 根目錄的舊版同步檔。`);
                // 舊版會同時寫入兩個檔案；以隱藏檔為準，補上只存在根目錄檔的卡片
                cloudDb = { ...cloudDb, cards: unionCards(visibleDb.cards, cloudDb.cards) };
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
        const cardsBeforeKeySwitch = useCardStore.getState().cards;
        useVaultStore.getState().setReady(dek);
        if (previousKey !== dek) {
          await (useCardStore.persist as any).rehydrate();
          // 本機快取若是用另一把金鑰加密而讀不出來，保留剛才已讀到的卡片
          if (useCardStore.getState().cards.length === 0 && cardsBeforeKeySwitch.length > 0) {
            setCards(cardsBeforeKeySwitch as any);
          }
        }

        const { db: cleanedDb, changed } = cleanupTrash(cloudDb);

        applyCloud(cleanedDb, migrated);

        // 4. 遷移、救援或清理後寫回新格式
        if (migrated || needsWrite || changed || hiddenText.trim() === "") {
          const { cards, deletedIds, customMerchants } = useCardStore.getState();
          const toWrite: DriveDB = {
            ...cleanedDb,
            cards: stripLocal(mergeCards(cleanedDb.cards, cards, migrated, deletedIds)),
            customMerchants,
          };
          await writeDriveText(token, hid, await encryptEnvelope(toWrite, dek), addSyncLog);
          applyCloud(toWrite);
          if (migrated) {
            // 舊版檔案與歷史版本先保留作為安全網，保留期過後才清除
            setLegacyCleanupFlag();
            addSyncLog(`🔐 已升級為新版加密。`);
          }
        } else {
          const flaggedAt = readLegacyCleanupFlag();
          if (flaggedAt !== null && Date.now() - flaggedAt >= LEGACY_RETENTION_MS) {
            // 5. 保留期已過且新格式可正常讀取：清除以舊金鑰加密的資料
            await deleteOldRevisions(token, hid, addSyncLog);
            if (vid) {
              await deleteDriveFile(token, vid).catch(() => {});
              setCloudFileIds({ visible: null, hidden: hid, key: keyFile.fileId });
              addSyncLog(`🧹 已移除 Drive 根目錄的舊版同步檔。`);
            }
            try { localStorage.removeItem(LEGACY_CLEANUP_KEY); } catch {}
          }
        }

        cloudReadyRef.current = true;
        setSyncStatus(false, Date.now());
        setSyncError(false);
        addSyncLog(`🏁 ZJ Card ${VERSION} 同步已就緒。`);
        // 送出在連線完成前就排入佇列的變更
        setTimeout(() => processQueueRef.current(), 0);
      } catch (err: any) {
        addSyncLog(`🔥 初始化失敗: ${err.message || err}`);
        // 至少把 Drive 根目錄舊版同步檔中的卡片顯示出來 (唯讀，不寫入雲端)
        if (!cancelled) {
          try {
            const rootId = vid ?? (await findVisibleDriveFile(token));
            if (rootId) {
              const rootDb = await decryptLegacyDB(await readDriveText(token, rootId), primaryEmail, legacyUid);
              if (rootDb.cards.length > 0 && !cancelled) {
                const shown = mergeCards(rootDb.cards, useCardStore.getState().cards, true);
                setCards(shown as any);
                addSyncLog(`🛟 已顯示 Drive 根目錄舊版同步檔中的 ${rootDb.cards.length} 張卡片 (暫不同步)。`);
              }
            }
          } catch {
            // 略過
          }
        }
        setSyncStatus(false, null);
        setSyncError(true);
      } finally {
        if (!cancelled) finishInitialization();
      }
    };

    runExclusive(init);
    return () => {
      cancelled = true;
    };
  }, [user?.driveToken, primaryEmail, legacyUid, offline]);

  useEffect(() => {
    if (isInitialized && cloudReadyRef.current && syncQueue.length > 0) {
      processQueue();
    }
  }, [syncQueue, isInitialized, processQueue]);
}
