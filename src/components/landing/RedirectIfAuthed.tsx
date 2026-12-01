"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/useAuthStore";

/** 已登入的使用者直接進卡包 (middleware 也會擋，這裡處理用戶端登入狀態) */
export default function RedirectIfAuthed() {
  const router = useRouter();
  const { user, loading } = useAuthStore();

  useEffect(() => {
    if (!loading && user) router.replace("/dashboard");
  }, [user, loading, router]);

  return null;
}
