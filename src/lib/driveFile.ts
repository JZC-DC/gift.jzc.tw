import { decryptDB } from "./crypto";

export const VISIBLE_FILENAME = "zj-card-sync.json";
export const PRIVATE_FILENAME = "zj-card-private-sync.json"; 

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
 * 搜尋或建立資料檔案
 * v2.35.0：新檔案以空白內容建立，由保險箱 (Vault v2) 設定同步密碼後才寫入加密資料。
 */
export async function getOrCreateDriveFile(
  token: string,
  space: 'drive' | 'appDataFolder' = 'drive',
  logFn?: (msg: string) => void
): Promise<string> {
  const fileName = space === 'drive' ? VISIBLE_FILENAME : PRIVATE_FILENAME;
  const q = `name='${fileName}' and trashed=false`;

  logFn?.(`🔍 搜尋雲端同步檔: ${fileName}...`);

  const res = await fetch(
    `${DRIVE_API}/files?q=${encodeURIComponent(q)}&fields=files(id,modifiedTime)&spaces=${space}&t=${Date.now()}`,
    { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }
  );
  if (!res.ok) throw new Error(`Search failed in ${space}`);

  const data = await res.json();

  if (data.files && data.files.length > 0) {
    const sorted = data.files.sort((a: any, b: any) =>
      new Date(b.modifiedTime).getTime() - new Date(a.modifiedTime).getTime()
    );
    logFn?.(`✅ 已備妥雲端存取。`);
    return sorted[0].id;
  }

  logFn?.(`🆕 建立新同步檔...`);
  const metadata: any = {
    name: fileName,
    mimeType: "text/plain",
    parents: [space === 'drive' ? 'root' : 'appDataFolder']
  };

  const form = new FormData();
  form.append("metadata", new Blob([JSON.stringify(metadata)], { type: "application/json" }));
  form.append("file", new Blob([""], { type: "text/plain" }));

  const createRes = await fetch(`${UPLOAD_API}/files?uploadType=multipart&fields=id`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  if (!createRes.ok) throw new Error(`Create failed`);
  const created = await createRes.json();
  logFn?.(`✨ 雲端存取初始化完成。`);
  return created.id;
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
  if (!res.ok) throw new Error(`Read failed: ${res.status}`);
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
  if (!res.ok) throw new Error(`Write failed`);
  logFn?.(`✅ 同步成功。`);
}

/**
 * 解析舊版 (v1) 資料：明文 JSON、Email 金鑰或更早期的 UID 金鑰。
 * 僅用於一次性遷移至 Vault v2。
 */
export async function decryptLegacyDB(text: string, email: string, legacyUid?: string): Promise<DriveDB> {
  const trimmed = text.trim();
  if (trimmed === "") return emptyDB();
  if (trimmed.startsWith("{")) return JSON.parse(trimmed) as DriveDB;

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
