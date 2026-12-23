import { decryptDB } from "./crypto";

export const VISIBLE_FILENAME = "zj-card-sync.json";
export const PRIVATE_FILENAME = "zj-card-private-sync.json";
export const KEY_FILENAME = "zj-card-key.json";

const DRIVE_API = "https://www.googleapis.com/drive/v3";
const UPLOAD_API = "https://www.googleapis.com/upload/drive/v3";

export type DriveCardStatus = "Active" | "Trashed" | "Empty";

export interface DriveCard {
  id: string;
  merchant: string;
  name: string;
  barcode: string;
  secondaryBarcode: string | null;
  amount: number;
  createdAt: number;
  deletedAt: number | null;
  status: DriveCardStatus;
  /** v2.40.1 最後修改時間，兩台裝置改同一張卡時較新的為準 (舊資料沒有這個欄位) */
  updatedAt?: number;
}

export interface DriveDB {
  version: number;
  lastModified: number;
  cards: DriveCard[];
  customMerchants: string[];
}

export const emptyDB = (): DriveDB => ({
  version: 1,
  lastModified: Date.now(),
  cards: [],
  customMerchants: [],
});

/**
 * 徹底刪除雲端檔案 (v2.24.0 重設工具專用)
 */
export async function deleteDriveFile(token: string, fileId: string): Promise<void> {
  const res = await fetch(`${DRIVE_API}/files/${fileId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok && res.status !== 404) {
    throw new Error(`Delete failed: ${res.status}`);
  }
}

/**
 * 在指定空間搜尋檔案，回傳依 orderBy 排序的檔案 ID。
 */
async function listFiles(token: string, fileName: string, space: 'drive' | 'appDataFolder', orderBy = 'createdTime'): Promise<string[]> {
  const q = `name='${fileName}' and trashed=false`;
  const res = await fetch(
    `${DRIVE_API}/files?q=${encodeURIComponent(q)}&fields=files(id,createdTime)&orderBy=${encodeURIComponent(orderBy)}&spaces=${space}&t=${Date.now()}`,
    { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }
  );
  if (!res.ok) throw new Error(`Search failed in ${space}: ${await describeError(res)}`);
  const data = await res.json();
  return (data.files || []).map((f: { id: string }) => f.id);
}

/** 將 Google API 錯誤整理成可讀訊息 (狀態碼 + 原因)，方便從同步日誌判斷問題。 */
async function describeError(res: Response): Promise<string> {
  try {
    const data = await res.json();
    const reason = data?.error?.errors?.[0]?.reason || data?.error?.status || "";
    const message = data?.error?.message || "";
    return [res.status, reason, message].filter(Boolean).join(" ");
  } catch {
    return String(res.status);
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * 建立檔案：先建立 metadata，再以 media 上傳內容 (與一般寫入同一條路徑)。
 * 遇到暫時性錯誤 (速率限制、伺服器錯誤) 會重試。
 */
async function createFile(token: string, fileName: string, space: 'drive' | 'appDataFolder', body: string, mimeType = "text/plain"): Promise<string> {
  const metadata = {
    name: fileName,
    mimeType,
    parents: [space === 'drive' ? 'root' : 'appDataFolder'],
  };

  let lastError = "";
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) await sleep(800 * attempt);
    const res = await fetch(`${DRIVE_API}/files?fields=id`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json; charset=UTF-8" },
      body: JSON.stringify(metadata),
    });
    if (!res.ok) {
      lastError = await describeError(res);
      const retryable = res.status === 429 || res.status >= 500 || /rateLimit/i.test(lastError);
      if (!retryable) break;
      continue;
    }
    const created = await res.json();
    if (body !== "") {
      const up = await fetch(`${UPLOAD_API}/files/${created.id}?uploadType=media`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": mimeType },
        body,
      });
      if (!up.ok) {
        const detail = await describeError(up);
        await deleteDriveFile(token, created.id).catch(() => {});
        throw new Error(`Create failed (upload): ${detail}`);
      }
    }
    return created.id;
  }
  throw new Error(`Create failed: ${lastError}`);
}

/**
 * 尋找舊版存放在 Drive 根目錄的同步檔 (v2.35.0 起不再寫入，只用於遷移與清除)。
 */
export async function findVisibleDriveFile(token: string): Promise<string | null> {
  const ids = await listFiles(token, VISIBLE_FILENAME, 'drive', 'modifiedTime desc');
  return ids[0] ?? null;
}

/**
 * 搜尋或建立隱藏資料夾中的資料檔。新檔案以空白內容建立。
 */
export async function getOrCreateDataFile(token: string, logFn?: (msg: string) => void): Promise<string> {
  logFn?.(`🔍 搜尋雲端同步檔...`);
  const ids = await listFiles(token, PRIVATE_FILENAME, 'appDataFolder', 'modifiedTime desc');
  if (ids.length > 0) {
    logFn?.(`✅ 已備妥雲端存取。`);
    // 沿用舊版行為：取最近修改的檔案
    return ids[0];
  }
  logFn?.(`🆕 建立新同步檔...`);
  const id = await createFile(token, PRIVATE_FILENAME, 'appDataFolder', "");
  logFn?.(`✨ 雲端存取初始化完成。`);
  return id;
}

/**
 * 取得或建立隱藏資料夾中的金鑰檔。
 * 若多台裝置同時首次建立，一律採用最早建立的那一把，並刪除自己多建的檔案。
 */
export async function getOrCreateKeyFile(
  token: string,
  generateRawKey: () => string,
  logFn?: (msg: string) => void
): Promise<{ fileId: string; rawKey: string }> {
  const readKey = async (fileId: string) => {
    const text = await readDriveText(token, fileId);
    const obj = JSON.parse(text);
    if (typeof obj?.key !== "string") throw new Error("金鑰檔格式錯誤");
    return obj.key as string;
  };

  let ids = await listFiles(token, KEY_FILENAME, 'appDataFolder');
  if (ids.length > 0) {
    return { fileId: ids[0], rawKey: await readKey(ids[0]) };
  }

  logFn?.(`🔐 產生新的加密金鑰...`);
  const rawKey = generateRawKey();
  const body = JSON.stringify({ v: 1, alg: "AES-256-GCM", key: rawKey, createdAt: Date.now() });
  const myId = await createFile(token, KEY_FILENAME, 'appDataFolder', body, "application/json");

  ids = await listFiles(token, KEY_FILENAME, 'appDataFolder');
  if (ids.length > 0 && ids[0] !== myId) {
    await deleteDriveFile(token, myId).catch(() => {});
    return { fileId: ids[0], rawKey: await readKey(ids[0]) };
  }
  return { fileId: myId, rawKey };
}

/**
 * 列出隱藏資料夾中所有金鑰檔 (最早建立的在前)。
 * 正常只有一把；若多台裝置同時首次建立，可能出現多把，用於解密失敗時的救援。
 */
export async function listAllKeys(token: string): Promise<{ fileId: string; rawKey: string }[]> {
  const ids = await listFiles(token, KEY_FILENAME, 'appDataFolder');
  const keys: { fileId: string; rawKey: string }[] = [];
  for (const id of ids) {
    try {
      const obj = JSON.parse(await readDriveText(token, id));
      if (typeof obj?.key === "string") keys.push({ fileId: id, rawKey: obj.key });
    } catch {
      // 略過損壞的金鑰檔
    }
  }
  return keys;
}

/**
 * 列出檔案的歷史版本 (由舊到新)。
 */
export async function listRevisions(token: string, fileId: string): Promise<string[]> {
  const res = await fetch(`${DRIVE_API}/files/${fileId}/revisions?fields=revisions(id)&pageSize=200`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) return [];
  const data = await res.json();
  return (data.revisions || []).map((r: { id: string }) => r.id);
}

export async function readRevisionText(token: string, fileId: string, revisionId: string): Promise<string> {
  const res = await fetch(`${DRIVE_API}/files/${fileId}/revisions/${revisionId}?alt=media&t=${Date.now()}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Read revision failed: ${res.status}`);
  return res.text();
}

/**
 * 讀取雲端檔案原始內容
 */
export async function readDriveText(token: string, fileId: string, logFn?: (msg: string) => void): Promise<string> {
  logFn?.(`📡 抓取數據中...`);
  const res = await fetch(`${DRIVE_API}/files/${fileId}?alt=media&t=${Date.now()}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Read failed: ${await describeError(res)}`);
  return res.text();
}

/**
 * 寫入雲端檔案原始內容
 */
export async function writeDriveText(token: string, fileId: string, body: string, logFn?: (msg: string) => void): Promise<void> {
  logFn?.(`🚀 同步至雲端...`);
  const res = await fetch(`${UPLOAD_API}/files/${fileId}?uploadType=media`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "text/plain",
    },
    body,
  });
  if (!res.ok) throw new Error(`Write failed: ${await describeError(res)}`);
  logFn?.(`✅ 同步成功。`);
}

/**
 * 解析舊版 (v1) 資料：明文 JSON、Email 金鑰或更早期的 UID 金鑰。
 * 僅用於一次性遷移至 Vault v2。
 */
export async function decryptLegacyDB(text: string, email: string, legacyUid?: string): Promise<DriveDB> {
  const trimmed = text.trim();
  if (trimmed === "") return emptyDB();
  if (trimmed.startsWith("{")) {
    const parsed = JSON.parse(trimmed);
    if (!Array.isArray(parsed?.cards)) throw new Error("無法辨識的資料格式");
    return parsed as DriveDB;
  }

  try {
    return await decryptDB(trimmed, email);
  } catch (e) {
    if (legacyUid && legacyUid !== email) {
      return await decryptDB(trimmed, legacyUid);
    }
    throw e;
  }
}

/**
 * 刪除雲端檔案的歷史版本，只保留目前版本。
 * 遷移後舊版本仍以弱金鑰加密，因此一併移除 (盡力而為，失敗不影響同步)。
 */
export async function deleteOldRevisions(token: string, fileId: string, logFn?: (msg: string) => void): Promise<void> {
  try {
    const res = await fetch(`${DRIVE_API}/files/${fileId}/revisions?fields=revisions(id)&pageSize=200`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return;
    const data = await res.json();
    const revisions: { id: string }[] = data.revisions || [];
    // 最後一筆為目前版本，無法也不應刪除
    const old = revisions.slice(0, -1);
    for (const rev of old) {
      await fetch(`${DRIVE_API}/files/${fileId}/revisions/${rev.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
    }
    if (old.length > 0) logFn?.(`🧹 已清除 ${old.length} 個舊版加密備份。`);
  } catch {
    // 忽略
  }
}

export function cleanupTrash(db: DriveDB): { db: DriveDB; changed: boolean } {
  const fifteenDaysAgo = Date.now() - 15 * 24 * 60 * 60 * 1000;
  const before = db.cards.length;
  db.cards = db.cards.filter((c) => !c.deletedAt || c.deletedAt >= fifteenDaysAgo);
  return { db, changed: db.cards.length !== before };
}
