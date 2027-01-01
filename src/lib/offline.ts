/**
 * 離線使用 (v2.41.0)
 * 記住曾在這台裝置登入的帳號，沒網路時才不會被當成登出。
 * 只記帳號識別資料，不含 Google 權杖；卡片仍以裝置金鑰加密保存。
 */
const IDENTITY_KEY = "zj-device-account";
const PROBE_TIMEOUT_MS = 5000;

export interface DeviceIdentity {
  uid: string;
  email: string;
  displayName: string | null;
  /** v2.45.0 搶先測試資格也要記住，門市沒網路時才不會換回舊的條碼 */
  earlyAccess?: true;
}

export function loadIdentity(): DeviceIdentity | null {
  try {
    const v = JSON.parse(localStorage.getItem(IDENTITY_KEY) ?? "null");
    return typeof v?.email === "string" && typeof v?.uid === "string" ? v : null;
  } catch {
    return null;
  }
}

export function saveIdentity(identity: DeviceIdentity): void {
  try { localStorage.setItem(IDENTITY_KEY, JSON.stringify(identity)); } catch {}
}

/** 登出時移除：之後離線就不能再打開卡包 */
export async function clearOfflineAccess(): Promise<void> {
  try { localStorage.removeItem(IDENTITY_KEY); } catch {}
  try {
    if ("caches" in window) await caches.delete("zj-pages-v1");
  } catch {}
}

/**
 * next-auth 連不上伺服器時也會回報「未登入」，所以要自己再確認一次：
 * 伺服器明確回答沒有登入，才算登出；連不上、逾時或回傳的不是 JSON (例如 Wi-Fi 登入頁) 都算離線。
 */
export async function probeSession(): Promise<"signed-in" | "signed-out" | "unreachable"> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
  try {
    const res = await fetch("/api/auth/session", { cache: "no-store", signal: controller.signal });
    if (!res.ok) return "unreachable";
    const session = await res.json();
    return session?.user ? "signed-in" : "signed-out";
  } catch {
    return "unreachable";
  } finally {
    clearTimeout(timer);
  }
}

export function registerServiceWorker(): void {
  if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch((e) => {
    console.warn("[Offline] 離線功能無法啟用:", e);
  });
  // 加到主畫面使用時，請瀏覽器長期保存資料
  if (window.matchMedia?.("(display-mode: standalone)").matches) {
    navigator.storage?.persist?.().catch(() => {});
  }
}
