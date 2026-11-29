/**
 * ZJ Card 資料加密 (v3：隨機金鑰)
 * ─────────────────────────────────────────────
 * 舊版 (v1) 以「Email + 程式內固定鹽值」衍生金鑰。由於程式碼公開，
 * 只要取得雲端檔案並知道 Email，任何人都能解密。
 *
 * v3 改為：
 * 1. 每位使用者第一次使用時，於裝置上隨機產生一把 AES-256-GCM 資料金鑰。
 * 2. 金鑰存放在 Google Drive「隱藏應用程式資料夾」(appDataFolder) 的獨立檔案中。
 *    該資料夾只有 ZJ Card 這個 OAuth 用戶端讀得到，使用者在 Drive 網頁上也看不到，
 *    無法被分享，也不會被 Drive 電腦版同步到電腦。
 * 3. 卡片資料以這把金鑰加密，金鑰不再能從公開資訊推算。
 * 4. 解開後的金鑰以「不可匯出」的 CryptoKey 形式保存在裝置 (IndexedDB)，供離線顯示條碼。
 */

import type { DriveDB } from "./driveFile";

export const ENVELOPE_VERSION = 3;
const LOCAL_PREFIX = "v3.";

export interface DataEnvelope {
  v: 3;
  alg: "AES-256-GCM";
  data: { iv: string; ct: string };
}

// ─── Base64 工具 ────────────────────────────────────────

function toB64(buf: ArrayBuffer | Uint8Array): string {
  const arr = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let binary = "";
  for (let i = 0; i < arr.byteLength; i++) binary += String.fromCharCode(arr[i]);
  return btoa(binary);
}

function fromB64(b64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(b64);
  const arr = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) arr[i] = binary.charCodeAt(i);
  return arr;
}

// ─── 金鑰 ───────────────────────────────────────────────

/**
 * 產生新的隨機資料金鑰，回傳要寫入雲端金鑰檔的 Base64 內容。
 */
export function generateRawKey(): string {
  return toB64(crypto.getRandomValues(new Uint8Array(32)));
}

/**
 * 將 Base64 金鑰匯入為不可匯出的 CryptoKey。
 */
export async function importDataKey(rawB64: string): Promise<CryptoKey> {
  const raw = fromB64(rawB64);
  if (raw.byteLength !== 32) throw new Error("金鑰格式錯誤");
  return crypto.subtle.importKey("raw", raw, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

// ─── 資料加解密 ─────────────────────────────────────────

async function aesEncrypt(text: string, key: CryptoKey) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(text));
  return { iv: toB64(iv), ct: toB64(ct) };
}

async function aesDecrypt(payload: { iv: string; ct: string }, key: CryptoKey): Promise<string> {
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(payload.iv) }, key, fromB64(payload.ct));
  return new TextDecoder().decode(plain);
}

export async function encryptEnvelope(db: DriveDB, key: CryptoKey): Promise<string> {
  const envelope: DataEnvelope = {
    v: 3,
    alg: "AES-256-GCM",
    data: await aesEncrypt(JSON.stringify(db), key),
  };
  return JSON.stringify(envelope);
}

export async function decryptEnvelope(envelope: DataEnvelope, key: CryptoKey): Promise<DriveDB> {
  return JSON.parse(await aesDecrypt(envelope.data, key)) as DriveDB;
}

/**
 * 判斷雲端檔案內容是否為 v3 格式；舊版內容回傳 null。
 */
export function parseEnvelope(text: string): DataEnvelope | null {
  const trimmed = text.trim();
  if (!trimmed.startsWith("{")) return null;
  try {
    const obj = JSON.parse(trimmed);
    if (obj && obj.v === ENVELOPE_VERSION && typeof obj.data?.iv === "string" && typeof obj.data?.ct === "string") {
      return obj as DataEnvelope;
    }
  } catch {
    // 不是 JSON
  }
  return null;
}

// ─── 本機快取加解密 (localStorage) ──────────────────────

export function isLocalEncrypted(value: string): boolean {
  return value.startsWith(LOCAL_PREFIX);
}

export async function encryptLocal(text: string, key: CryptoKey): Promise<string> {
  const { iv, ct } = await aesEncrypt(text, key);
  return `${LOCAL_PREFIX}${iv}.${ct}`;
}

export async function decryptLocal(value: string, key: CryptoKey): Promise<string> {
  const [iv, ct] = value.slice(LOCAL_PREFIX.length).split(".");
  if (!iv || !ct) throw new Error("Format invalid");
  return aesDecrypt({ iv, ct }, key);
}
