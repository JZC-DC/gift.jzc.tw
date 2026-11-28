/**
 * ZJ Card 加密保險箱 (Vault v2)
 * ─────────────────────────────────────────────
 * 舊版 (v1) 以「Email + 程式內固定鹽值」衍生金鑰。由於程式碼公開，
 * 只要取得雲端檔案並知道 Email，任何人都能解密。
 *
 * v2 改為信封加密 (Envelope Encryption)：
 * 1. 資料金鑰 (DEK)：每位使用者隨機產生的 AES-256-GCM 金鑰，用來加密卡片資料。
 * 2. 包裝金鑰 (KEK)：由使用者自設的「同步密碼」+ 每位使用者隨機鹽值，
 *    以 PBKDF2-SHA256 (600,000 次) 衍生，只用來包裝 DEK。
 * 3. 雲端檔案只存放「被包裝的 DEK」與「被 DEK 加密的資料」，
 *    沒有同步密碼就無法解開，伺服器與 Google 皆無法讀取。
 * 4. 變更同步密碼只需重新包裝 DEK，不必重新加密全部資料。
 */

import type { DriveDB } from "./driveFile";

export const VAULT_VERSION = 2;
export const PBKDF2_ITERATIONS = 600_000;
export const MIN_PASSWORD_LENGTH = 8;

const LOCAL_PREFIX = "v2.";

export interface VaultHeader {
  v: 2;
  kdf: { alg: "PBKDF2-SHA256"; iter: number; salt: string };
  wrappedKey: { iv: string; ct: string };
}

export interface VaultEnvelope extends VaultHeader {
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

function randomBytes(n: number): Uint8Array<ArrayBuffer> {
  return crypto.getRandomValues(new Uint8Array(n));
}

// ─── 金鑰衍生與包裝 ─────────────────────────────────────

async function deriveKek(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password.normalize("NFKC")),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["wrapKey", "unwrapKey"]
  );
}

async function wrapDek(dek: CryptoKey, kek: CryptoKey) {
  const iv = randomBytes(12);
  const ct = await crypto.subtle.wrapKey("raw", dek, kek, { name: "AES-GCM", iv });
  return { iv: toB64(iv), ct: toB64(ct) };
}

async function unwrapDek(header: VaultHeader, kek: CryptoKey, extractable: boolean): Promise<CryptoKey> {
  return crypto.subtle.unwrapKey(
    "raw",
    fromB64(header.wrappedKey.ct),
    kek,
    { name: "AES-GCM", iv: fromB64(header.wrappedKey.iv) },
    { name: "AES-GCM", length: 256 },
    extractable,
    ["encrypt", "decrypt"]
  );
}

export class WrongPasswordError extends Error {
  constructor() {
    super("同步密碼錯誤");
    this.name = "WrongPasswordError";
  }
}

export function validatePassword(password: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) return `同步密碼至少需要 ${MIN_PASSWORD_LENGTH} 個字元`;
  return null;
}

/**
 * 建立新的保險箱：產生隨機 DEK，並以同步密碼包裝。
 * 回傳的 dek 為不可匯出 (non-extractable) 的 CryptoKey。
 */
export async function createVault(password: string): Promise<{ header: VaultHeader; dek: CryptoKey }> {
  const err = validatePassword(password);
  if (err) throw new Error(err);

  const salt = randomBytes(16);
  const kek = await deriveKek(password, salt, PBKDF2_ITERATIONS);
  const exportable = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);

  const header: VaultHeader = {
    v: 2,
    kdf: { alg: "PBKDF2-SHA256", iter: PBKDF2_ITERATIONS, salt: toB64(salt) },
    wrappedKey: await wrapDek(exportable, kek),
  };

  // 重新解包為不可匯出的金鑰，避免原始金鑰材料留在記憶體可被讀出
  const dek = await unwrapDek(header, kek, false);
  return { header, dek };
}

/**
 * 以同步密碼解開保險箱，取得 DEK。
 */
export async function unlockVault(header: VaultHeader, password: string, extractable = false): Promise<CryptoKey> {
  const kek = await deriveKek(password, fromB64(header.kdf.salt), header.kdf.iter);
  try {
    return await unwrapDek(header, kek, extractable);
  } catch {
    throw new WrongPasswordError();
  }
}

/**
 * 變更同步密碼：驗證目前密碼後，以新密碼與新鹽值重新包裝同一把 DEK。
 */
export async function changeVaultPassword(header: VaultHeader, currentPassword: string, newPassword: string): Promise<VaultHeader> {
  const err = validatePassword(newPassword);
  if (err) throw new Error(err);

  const dek = await unlockVault(header, currentPassword, true);
  const salt = randomBytes(16);
  const kek = await deriveKek(newPassword, salt, PBKDF2_ITERATIONS);
  return {
    v: 2,
    kdf: { alg: "PBKDF2-SHA256", iter: PBKDF2_ITERATIONS, salt: toB64(salt) },
    wrappedKey: await wrapDek(dek, kek),
  };
}

// ─── 資料加解密 ─────────────────────────────────────────

async function aesEncrypt(text: string, key: CryptoKey) {
  const iv = randomBytes(12);
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(text));
  return { iv: toB64(iv), ct: toB64(ct) };
}

async function aesDecrypt(payload: { iv: string; ct: string }, key: CryptoKey): Promise<string> {
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(payload.iv) }, key, fromB64(payload.ct));
  return new TextDecoder().decode(plain);
}

export async function encryptEnvelope(db: DriveDB, dek: CryptoKey, header: VaultHeader): Promise<string> {
  const envelope: VaultEnvelope = {
    v: 2,
    kdf: header.kdf,
    wrappedKey: header.wrappedKey,
    data: await aesEncrypt(JSON.stringify(db), dek),
  };
  return JSON.stringify(envelope);
}

export async function decryptEnvelope(envelope: VaultEnvelope, dek: CryptoKey): Promise<DriveDB> {
  return JSON.parse(await aesDecrypt(envelope.data, dek)) as DriveDB;
}

/**
 * 判斷雲端檔案內容是否為 v2 保險箱格式。
 */
export function parseEnvelope(text: string): VaultEnvelope | null {
  const trimmed = text.trim();
  if (!trimmed.startsWith("{")) return null;
  try {
    const obj = JSON.parse(trimmed);
    if (
      obj && obj.v === VAULT_VERSION &&
      obj.kdf?.alg === "PBKDF2-SHA256" && typeof obj.kdf.salt === "string" && Number.isInteger(obj.kdf.iter) &&
      typeof obj.wrappedKey?.iv === "string" && typeof obj.wrappedKey?.ct === "string" &&
      typeof obj.data?.iv === "string" && typeof obj.data?.ct === "string"
    ) {
      return obj as VaultEnvelope;
    }
  } catch {
    // 不是 JSON
  }
  return null;
}

export function headerOf(envelope: VaultEnvelope): VaultHeader {
  return { v: 2, kdf: envelope.kdf, wrappedKey: envelope.wrappedKey };
}

// ─── 本機快取加解密 (localStorage) ──────────────────────

export function isLocalV2(value: string): boolean {
  return value.startsWith(LOCAL_PREFIX);
}

export async function encryptLocal(text: string, dek: CryptoKey): Promise<string> {
  const { iv, ct } = await aesEncrypt(text, dek);
  return `${LOCAL_PREFIX}${iv}.${ct}`;
}

export async function decryptLocal(value: string, dek: CryptoKey): Promise<string> {
  const [iv, ct] = value.slice(LOCAL_PREFIX.length).split(".");
  if (!iv || !ct) throw new Error("Format invalid");
  return aesDecrypt({ iv, ct }, dek);
}
