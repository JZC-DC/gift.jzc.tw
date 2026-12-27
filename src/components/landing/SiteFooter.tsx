import Link from "next/link";
import { VERSION } from "@/constants/version";
import { AUTHOR_URL, GITHUB_URL, LINE_URL, SUPPORT_URL } from "@/lib/site";

export default function SiteFooter() {
  return (
    <footer className="border-t border-slate-100 bg-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:grid-cols-3 md:px-6">
        <div className="space-y-3">
          <p className="text-lg font-black text-slate-900">ZJ Card 奇蹟卡</p>
          <p className="text-sm leading-relaxed text-slate-500">
            免費的實體禮物卡雲端卡包。支援 7-11 禮物卡，全家即將開放，資料加密存在你自己的 Google Drive。
          </p>
          <p className="text-xs font-bold text-slate-300" data-nosnippet>v{VERSION}</p>
        </div>
        <nav className="grid grid-cols-2 gap-x-3 text-sm font-bold text-slate-500 [&>a]:py-2.5 md:gap-y-1 md:[&>a]:py-1" aria-label="頁尾導覽">
          <Link href="/#features" className="hover:text-slate-900">功能介紹</Link>
          <Link href="/shareholder-gift-cards" className="hover:text-slate-900">股東紀念品轉雲端</Link>
          <Link href="/blog" className="hover:text-slate-900">部落格</Link>
          <Link href="/#security" className="hover:text-slate-900">安全與隱私</Link>
          <Link href="/#faq" className="hover:text-slate-900">常見問題</Link>
          <Link href="/privacy" className="hover:text-slate-900">隱私權政策</Link>
          <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="hover:text-slate-900">GitHub 原始碼</a>
          <a href={LINE_URL} target="_blank" rel="noopener noreferrer" className="hover:text-slate-900">LINE 官方帳號</a>
          <a href={AUTHOR_URL} target="_blank" rel="noopener noreferrer" className="hover:text-slate-900">JZC Design</a>
          <a href={SUPPORT_URL} target="_blank" rel="noopener noreferrer" className="text-rose-500 hover:text-rose-600">♥ 贊助開發者 (Ko-fi)</a>
        </nav>
        <p className="text-xs leading-relaxed text-slate-400" data-nosnippet>
          ZJ Card 為 JZC Design 獨立開發之非營利專案，與統一超商 (7-ELEVEN)、全家便利商店 (FamilyMart) 無合作或隸屬關係，各商標屬其所有人。禮物卡使用規則以發卡公司公告為準。
        </p>
      </div>
    </footer>
  );
}
