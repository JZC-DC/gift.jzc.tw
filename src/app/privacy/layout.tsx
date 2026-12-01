import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "隱私權政策與使用者條款",
  description:
    "ZJ Card 奇蹟卡隱私權政策：不保存個資，卡片資料以 AES-256-GCM 加密後存放於使用者自己 Google Drive 的隱藏應用程式資料夾，開發者無法讀取；說明 Cookie、本機儲存與刪除帳號方式。",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
