/**
 * 裝置金鑰保存 (IndexedDB)
 * ─────────────────────────────────────────────
 * 將解開後的資料金鑰 (DEK) 以「不可匯出的 CryptoKey」存放在此裝置，
 * 讓使用者不必每次開啟都輸入同步密碼。
 * 不可匯出代表即使網頁程式碼也無法讀出金鑰原始內容，只能拿來加解密。
 * 登出、刪除帳號或重設同步時會一併清除。
 */

const DB_NAME = "zj-card-vault";
const STORE = "keys";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req.result as T);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function saveDeviceKey(account: string, key: CryptoKey): Promise<void> {
  try {
    await run("readwrite", (s) => s.put(key, account));
  } catch (e) {
    console.warn("[KeyStore] 無法保存裝置金鑰，下次開啟需重新輸入同步密碼。", e);
  }
}

export async function loadDeviceKey(account: string): Promise<CryptoKey | null> {
  try {
    const key = await run<CryptoKey | undefined>("readonly", (s) => s.get(account));
    return key ?? null;
  } catch {
    return null;
  }
}

export async function clearDeviceKeys(): Promise<void> {
  try {
    await run("readwrite", (s) => s.clear());
  } catch {
    // 忽略
  }
}
