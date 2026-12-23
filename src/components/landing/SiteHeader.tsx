import Image from "next/image";
import Link from "next/link";
import LoginButton from "./LoginButton";

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-slate-100/80 bg-slate-50/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:px-6">
        <Link href="/" className="flex items-center gap-2.5" aria-label="ZJ Card 首頁">
          <Image src="/logo.png" alt="ZJ Card 標誌" width={36} height={36} className="rounded-xl border border-slate-100 bg-white p-1" priority />
          <span className="text-lg font-black tracking-tight text-slate-900">ZJ Card</span>
        </Link>
        <nav className="hidden items-center gap-7 text-sm font-bold text-slate-500 md:flex" aria-label="主要導覽">
          <Link href="/#features" className="hover:text-slate-900">功能</Link>
          <Link href="/#security" className="hover:text-slate-900">安全與隱私</Link>
          <Link href="/shareholder-gift-cards" className="hover:text-slate-900">股東紀念品</Link>
          <Link href="/blog" className="hover:text-slate-900">部落格</Link>
          <Link href="/#faq" className="hover:text-slate-900">常見問題</Link>
        </nav>
        <div className="flex items-center gap-1">
          <Link href="/blog" className="px-3 py-3 text-sm font-bold text-slate-600 md:hidden">部落格</Link>
          <LoginButton variant="compact" label="登入" />
        </div>
      </div>
    </header>
  );
}
