"use client";

import { SessionProvider, useSession } from "next-auth/react";
import { useCallback, useEffect, useRef } from "react";
import { useAuthStore } from "@/store/useAuthStore";
import { useDriveSync } from "@/hooks/useDriveSync";
import { useVaultStore } from "@/store/useVaultStore";
import { clearOfflineAccess, loadIdentity, probeSession, registerServiceWorker, saveIdentity } from "@/lib/offline";

/** 登入狀態這麼久還沒回應，就先用這台裝置記住的帳號打開卡包 */
const SESSION_WAIT_MS = 2000;
const RECONNECT_INTERVAL_MS = 15_000;

export function SessionSync() {
  const { data: session, status, update } = useSession();
  const setUser = useAuthStore((state) => state.setUser);
  const setLoading = useAuthStore((state) => state.setLoading);
  const setOffline = useAuthStore((state) => state.setOffline);
  const offline = useAuthStore((state) => state.offline);
  const updateRef = useRef(update);
  updateRef.current = update;
  const probing = useRef(false);

  // 啟動雲端同步機制
  useDriveSync();

  /** 沒網路但曾在這台裝置登入：維持登入畫面。沒有登入紀錄時回傳 false */
  const goOffline = useCallback(() => {
    if (!useAuthStore.getState().user) {
      const identity = loadIdentity();
      if (!identity) return false;
      setUser({ ...identity, driveToken: null });
    }
    setOffline(true);
    return true;
  }, [setUser, setOffline]);

  const signOutLocally = useCallback(() => {
    setUser(null);
    setOffline(false);
    useVaultStore.getState().reset();
    void clearOfflineAccess();
  }, [setUser, setOffline]);

  /** 問伺服器目前的登入狀態：恢復連線就更新登入資訊，明確登出才登出 */
  const checkConnection = useCallback(async () => {
    if (probing.current) return;
    probing.current = true;
    try {
      const result = await probeSession();
      if (result === "signed-in") await updateRef.current();
      else if (result === "signed-out" || !goOffline()) signOutLocally();
    } finally {
      probing.current = false;
    }
  }, [goOffline, signOutLocally]);

  useEffect(() => {
    if (status === "loading") {
      if (useAuthStore.getState().user) return;
      setLoading(true);
      const timer = setTimeout(goOffline, navigator.onLine === false ? 0 : SESSION_WAIT_MS);
      return () => clearTimeout(timer);
    }

    if (session) {
      const account = {
        // session.uid = token.sub (Google 帳號 ID)，由 auth.ts session callback 注入
        // 作為 AES-GCM 金鑰種子，確保每個帳號的加密金鑰唯一
        uid: (session as any).uid || session.user?.email || "unknown",
        email: session.user?.email || null,
        displayName: session.user?.name || null,
      };
      const earlyAccess = (session as any).earlyAccess === true;
      setUser({ ...account, driveToken: (session as any).accessToken || null, earlyAccess });
      setOffline(false);
      if (account.email) saveIdentity({ ...account, email: account.email, ...(earlyAccess && { earlyAccess }) });
      return;
    }

    if (loadIdentity()) void checkConnection();
    else signOutLocally();
  }, [session, status, setUser, setLoading, setOffline, goOffline, checkConnection, signOutLocally]);

  const signedIn = !!session;
  useEffect(() => {
    if (signedIn) registerServiceWorker();
  }, [signedIn]);

  useEffect(() => {
    const onOffline = () => { goOffline(); };
    window.addEventListener("offline", onOffline);
    return () => window.removeEventListener("offline", onOffline);
  }, [goOffline]);

  // 離線期間：網路恢復、回到畫面或每隔一段時間就再試一次
  useEffect(() => {
    if (!offline) return;
    const retry = () => { if (document.visibilityState === "visible") void checkConnection(); };
    const timer = setInterval(retry, RECONNECT_INTERVAL_MS);
    window.addEventListener("online", retry);
    document.addEventListener("visibilitychange", retry);
    return () => {
      clearInterval(timer);
      window.removeEventListener("online", retry);
      document.removeEventListener("visibilitychange", retry);
    };
  }, [offline, checkConnection]);

  return null;
}

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <SessionSync />
      {children}
    </SessionProvider>
  );
}
