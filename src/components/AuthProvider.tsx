"use client";

import { SessionProvider, useSession } from "next-auth/react";
import { useEffect } from "react";
import { useAuthStore } from "@/store/useAuthStore";
import { useDriveSync } from "@/hooks/useDriveSync";
import { useVaultStore } from "@/store/useVaultStore";
import VaultGate from "@/components/VaultGate";

function SessionSync() {
  const { data: session, status } = useSession();
  const setUser = useAuthStore((state) => state.setUser);
  const setLoading = useAuthStore((state) => state.setLoading);
  
  // 啟動雲端同步機制
  useDriveSync();

  useEffect(() => {
    if (status === "loading") {
      setLoading(true);
      return;
    }

    if (session) {
      setUser({
        // session.uid = token.sub (Google 帳號 ID)，由 auth.ts session callback 注入
        // 作為 AES-GCM 金鑰種子，確保每個帳號的加密金鑰唯一
        uid: (session as any).uid || session.user?.email || "unknown",
        email: session.user?.email || null,
        displayName: session.user?.name || null,
        driveToken: (session as any).accessToken || null,
      });
    } else {
      setUser(null);
      useVaultStore.getState().reset();
    }
  }, [session, status, setUser, setLoading]);

  return null;
}

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <SessionSync />
      {children}
      <VaultGate />
    </SessionProvider>
  );
}
