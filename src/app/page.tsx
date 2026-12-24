import type { Metadata } from "next";
import Link from "next/link";
import {
  ScanBarcode, Cloud, Wallet, Maximize2, Trash2, Layers, ArrowRight, Check, X,
  Smartphone, Laptop, RotateCcw, HeartHandshake, Coffee,
} from "lucide-react";
import SiteHeader from "@/components/landing/SiteHeader";
import SiteFooter from "@/components/landing/SiteFooter";
import LoginButton from "@/components/landing/LoginButton";
import RedirectIfAuthed from "@/components/landing/RedirectIfAuthed";
import ScanDemo from "@/components/landing/ScanDemo";
import BeforeAfter from "@/components/landing/BeforeAfter";
import GiftCalculator from "@/components/landing/GiftCalculator";
import SecurityFlow from "@/components/landing/SecurityFlow";
import FaqTabs from "@/components/landing/FaqTabs";
import { FakeBars } from "@/components/landing/CardMock";
import JsonLd from "@/components/landing/JsonLd";
import InView from "@/components/landing/InView";
import SwipeRow from "@/components/landing/SwipeRow";
import MobileCTA from "@/components/landing/MobileCTA";
import {
  SITE_URL, SITE_NAME, SITE_NAME_ZH, SITE_DESCRIPTION, SITE_TITLE, SITE_KEYWORDS,
  FAQ_GROUPS, ALL_FAQ, HOW_STEPS, GITHUB_URL, AUTHOR_URL, LINE_URL, SUPPORT_URL,
} from "@/lib/site";
import { VERSION } from "@/constants/version";

/**
 * 官網首頁 (v2.39.0)
 * 未登入：宣傳官網 (伺服器端渲染，互動區塊為用戶端元件)
 * 已登入：middleware 與 RedirectIfAuthed 直接導向 /dashboard
 * 說明性文字集中在常見問題 (FAQPage 結構化資料)，畫面以圖像與互動為主。
 */

export const metadata: Metadata = {
  title: { absolute: SITE_TITLE },
  description: SITE_DESCRIPTION,
  keywords: SITE_KEYWORDS,
  alternates: { canonical: "/" },
};

const STATS = [
  { big: "$0", small: "完全免費・無廣告" },
  { big: "2", small: "7-11・全家禮物卡" },
  { big: "256", small: "位元 AES 加密" },
  { big: "0", small: "筆個資留在我們這" },
];

const COMPARE = [
  { label: "隨身攜帶", paper: "一疊卡塞皮夾", zj: "一支手機" },
  { label: "剩多少錢", paper: "要自己記", zj: "總餘額自動加總" },
  { label: "掉了怎麼辦", paper: "就沒了", zj: "雲端有備份" },
  { label: "換手機", paper: "—", zj: "登入就同步" },
  { label: "分類整理", paper: "混在一起", zj: "依商家切換" },
];

function Bento({ className = "", title, line, children }: { className?: string; title: string; line: string; children: React.ReactNode }) {
  return (
    <InView as="article" className={`group relative flex flex-col overflow-hidden rounded-[2rem] border border-slate-100 bg-white p-6 shadow-sm transition-all duration-300 md:hover:-translate-y-1 md:hover:shadow-xl ${className}`}>
      <div className="flex flex-1 items-center justify-center py-4">{children}</div>
      <h3 className="text-lg font-black">{title}</h3>
      <p className="mt-1 text-sm text-slate-500">{line}</p>
    </InView>
  );
}

export default function Home() {
  const appLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: `${SITE_URL}/`,
        name: SITE_NAME_ZH,
        alternateName: [SITE_NAME, "奇蹟卡", "ZJ Card 禮物卡雲端卡包"],
        description: SITE_DESCRIPTION,
        inLanguage: "zh-TW",
        publisher: { "@id": `${SITE_URL}/#org` },
      },
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#org`,
        name: "JZC Design",
        url: AUTHOR_URL,
        logo: `${SITE_URL}/logo.png`,
        email: "admin@jzc.tw",
        sameAs: [GITHUB_URL, LINE_URL, SUPPORT_URL],
      },
      {
        "@type": "WebApplication",
        "@id": `${SITE_URL}/#app`,
        name: SITE_NAME_ZH,
        alternateName: SITE_NAME,
        url: SITE_URL,
        description: SITE_DESCRIPTION,
        applicationCategory: "FinanceApplication",
        operatingSystem: "iOS, Android, Windows, macOS（瀏覽器 / PWA）",
        browserRequirements: "需要支援相機的現代瀏覽器",
        softwareVersion: VERSION,
        inLanguage: "zh-TW",
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "TWD" },
        featureList: [
          "掃描 7-11 禮物卡條碼",
          "掃描全家禮物卡卡號與密碼雙條碼",
          "批量掃描多張禮物卡",
          "禮物卡餘額記錄與總餘額統計",
          "結帳時全螢幕出示條碼",
          "AES-256-GCM 加密同步至使用者自己的 Google Drive",
          "回收桶",
          "可安裝為 PWA",
        ],
        publisher: { "@id": `${SITE_URL}/#org` },
      },
      {
        "@type": "HowTo",
        name: "如何把實體禮物卡存到手機",
        step: HOW_STEPS.map((s, i) => ({ "@type": "HowToStep", position: i + 1, name: s.title, text: s.body })),
      },
      {
        "@type": "FAQPage",
        "@id": `${SITE_URL}/#faq`,
        mainEntity: ALL_FAQ.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };

  return (
    <div className="flex min-h-[100dvh] flex-col bg-slate-50 text-slate-900">
      <RedirectIfAuthed />
      <JsonLd data={appLd} />
      <SiteHeader />

      <main className="flex-1 overflow-x-hidden">
        {/* Hero */}
        <section id="hero" className="relative overflow-hidden lg:h-[680px]">
          {/* 品牌綠色塊：手機放在上面，實體卡從左邊的白底滑進來 */}
          <div className="absolute inset-x-0 bottom-0 h-[500px] bg-[#34DA4F] lg:left-[58%] lg:h-full" aria-hidden="true" />
          <div className="relative mx-auto max-w-6xl px-4 pt-8 md:px-6 lg:flex lg:h-full lg:items-center lg:pt-0">
            <div className="relative z-10 space-y-5 lg:max-w-[33rem] lg:space-y-7">
              <p className="text-sm font-bold text-slate-600">7-11 禮物卡・全家禮物卡・股東紀念品</p>
              <h1 className="text-[2.6rem] font-black leading-[1.14] tracking-tight md:text-6xl">
                實體禮物卡，
                <br />
                <span className="text-[#0A9F24]">一掃變成雲端卡包</span>
              </h1>
              <p className="max-w-md text-base font-bold leading-relaxed text-slate-600 md:text-lg">
                掃卡背條碼，存進手機，結帳出示。
                <br />
                免費、免下載、加密存在你的 Google Drive。
              </p>
              <div className="flex flex-col gap-3 sm:flex-row lg:flex-col lg:items-start xl:flex-row">
                <LoginButton className="w-full sm:w-auto" />
                <Link
                  href="/shareholder-gift-cards"
                  className="flex items-center justify-center gap-2 rounded-3xl px-6 py-3 font-black text-slate-700 transition-all hover:text-slate-900 active:scale-95 sm:py-4"
                >
                  股東紀念品怎麼轉？ <ArrowRight size={18} aria-hidden="true" />
                </Link>
              </div>
            </div>
            <div className="relative mt-6 h-[540px] lg:absolute lg:inset-y-0 lg:right-6 lg:mt-0 lg:h-auto lg:w-[300px] xl:right-16">
              <div className="absolute left-1/2 top-3 ml-[-100px] origin-top rotate-[7deg] scale-[0.94] lg:left-0 lg:top-[58px] lg:ml-0 lg:scale-[1.08]">
                <ScanDemo />
              </div>
            </div>
          </div>
        </section>

        {/* 數字列 */}
        <section className="border-y border-slate-100 bg-white">
          <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-y-6 px-4 py-8 md:grid-cols-4 md:px-6">
            {STATS.map((s) => (
              <div key={s.small} className="text-center">
                <dt className="text-xs font-bold text-slate-400">{s.small}</dt>
                <dd className="order-first text-4xl font-black tracking-tight text-slate-900 md:text-5xl">{s.big}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* 以前 vs 現在 */}
        <section className="px-4 py-14 md:px-6 md:py-20">
          <h2 className="text-center text-[1.7rem] font-black leading-tight tracking-tight md:text-4xl">抽屜裡那疊禮物卡，換個地方住</h2>
          <p className="mt-3 text-center font-bold text-slate-400">左右滑動或點按切換</p>
          <div className="mt-10">
            <BeforeAfter />
          </div>
        </section>

        {/* 功能 Bento */}
        <section id="features" className="scroll-mt-20 bg-white px-4 py-14 md:px-6 md:py-20">
          <div className="mx-auto max-w-6xl">
            <h2 className="text-center text-[1.7rem] font-black leading-tight tracking-tight md:text-4xl">一支手機，管好所有禮物卡</h2>
            <div className="mt-10 md:mt-12">
              <SwipeRow label="功能介紹" desktopClassName="md:grid md:grid-cols-3 md:grid-rows-2 md:gap-4">
              <Bento className="md:row-span-2 bg-gradient-to-b from-white to-[#34DA4F]/5" title="掃描條碼，自動建卡" line="卡號＋密碼一次讀，全家雙條碼自動分辨">
                <div className="relative w-full max-w-[220px] rounded-2xl bg-white p-4 shadow-lg ring-1 ring-slate-100">
                  <ScanBarcode className="absolute -right-3 -top-3 rounded-xl bg-[#34DA4F] p-1.5 text-white shadow-lg" size={34} aria-hidden="true" />
                  <div className="rounded-md bg-[#34DA4F]/15 p-1"><FakeBars seed={3} className="h-10" /></div>
                  <p className="mt-1 text-[10px] font-black text-[#0EBE2C]">✓ 卡號</p>
                  <div className="mt-2 rounded-md bg-[#34DA4F]/15 p-1"><FakeBars seed={9} className="h-10" /></div>
                  <p className="mt-1 text-[10px] font-black text-[#0EBE2C]">✓ 密碼</p>
                </div>
              </Bento>
              <Bento title="批量掃描" line="同商家、同面額一張接一張">
                <div className="relative h-20 w-36" aria-hidden="true">
                  {[0, 1, 2, 3].map((i) => (
                    <span key={i} className="absolute h-16 w-28 rounded-xl border border-slate-200 bg-white shadow transition-transform duration-500 group-hover:translate-x-[var(--dx)] group-data-[inview=true]:translate-x-[var(--dx)]" style={{ left: i * 6, top: i * 4, ["--dx" as string]: `${i * 10}px` }} />
                  ))}
                  <span className="absolute -right-2 -top-2 rounded-full bg-slate-900 px-2.5 py-1 text-xs font-black text-white"><Layers size={12} className="mr-1 inline" />×24</span>
                </div>
              </Bento>
              <Bento title="餘額一目了然" line="面額快選，點金額就能改">
                <div className="w-full max-w-[220px] space-y-2" aria-hidden="true">
                  <div className="flex gap-1.5">
                    {[35, 50, 100, 200].map((f) => (
                      <span key={f} className={`flex-1 rounded-lg py-1.5 text-center text-xs font-black ${f === 100 ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-500"}`}>${f}</span>
                    ))}
                  </div>
                  {[{ m: "7-11", v: 72, c: "bg-[#34DA4F]", n: "$1,200" }, { m: "全家", v: 45, c: "bg-sky-400", n: "$750" }].map((b) => (
                    <div key={b.m} className="flex items-center gap-2 text-[10px] font-black text-slate-500">
                      <span className="w-8">{b.m}</span>
                      <span className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100"><span className={`block h-full w-[var(--w)] rounded-full ${b.c} transition-all duration-700 group-hover:w-full group-data-[inview=true]:w-full`} style={{ ["--w" as string]: `${b.v}%` }} /></span>
                      <span className="w-12 text-right">{b.n}</span>
                    </div>
                  ))}
                </div>
              </Bento>
              <Bento title="結帳全螢幕條碼" line="點一下放大，店員好掃">
                <div className="flex items-center gap-3" aria-hidden="true">
                  <span className="rounded-xl bg-white p-2 shadow ring-1 ring-slate-100"><FakeBars seed={5} className="h-6 w-16" /></span>
                  <Maximize2 className="text-[#34DA4F] transition-transform group-hover:scale-125 group-data-[inview=true]:scale-125" size={22} />
                  <span className="rounded-xl bg-white p-3 shadow-lg ring-1 ring-slate-100 transition-transform group-hover:scale-110 group-data-[inview=true]:scale-110"><FakeBars seed={5} className="h-12 w-28" /></span>
                </div>
              </Bento>
              <Bento title="跨裝置同步・回收桶" line="換手機登入就回來，誤刪可還原">
                <div className="flex items-center gap-3 text-slate-400" aria-hidden="true">
                  <Smartphone size={30} />
                  <span className="h-0.5 w-6 bg-[#34DA4F]" />
                  <span className="rounded-2xl bg-[#34DA4F]/10 p-3 text-[#0EBE2C]"><Cloud size={30} /></span>
                  <span className="h-0.5 w-6 bg-[#34DA4F]" />
                  <Laptop size={30} />
                  <span className="ml-2 flex items-center gap-1 rounded-xl bg-slate-100 px-2 py-1.5 text-slate-500"><Trash2 size={16} /><RotateCcw size={14} className="text-[#0EBE2C] transition-transform group-hover:-rotate-180 group-data-[inview=true]:-rotate-180" /></span>
                </div>
              </Bento>
              </SwipeRow>
            </div>
          </div>
        </section>

        {/* 三步驟 */}
        <section className="px-4 py-14 md:px-6 md:py-20">
          <div className="mx-auto max-w-5xl">
            <h2 className="text-center text-[1.7rem] font-black leading-tight tracking-tight md:text-4xl">3 步驟開始</h2>
            <ol className="relative mt-10 grid gap-6 md:mt-12 md:grid-cols-3 md:gap-8">
              <span className="absolute bottom-8 left-8 top-8 w-1 -translate-x-1/2 rounded-full bg-gradient-to-b from-[#34DA4F]/20 via-[#34DA4F] to-[#34DA4F]/20 md:hidden" aria-hidden="true" />
              <span className="absolute left-[16%] right-[16%] top-8 hidden h-1 rounded-full bg-gradient-to-r from-[#34DA4F]/20 via-[#34DA4F] to-[#34DA4F]/20 md:block" aria-hidden="true" />
              {HOW_STEPS.map((s, i) => {
                const Icon = [Smartphone, ScanBarcode, Wallet][i];
                return (
                  <li key={s.title} className="relative flex items-center gap-4 text-left md:flex-col md:items-center md:gap-0 md:text-center">
                    <span className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl bg-slate-900 text-[#5CF777] shadow-xl">
                      <Icon size={28} aria-hidden="true" />
                      <span className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#34DA4F] text-xs font-black text-white">{i + 1}</span>
                    </span>
                    <div>
                      <h3 className="text-lg font-black md:mt-5">{s.title}</h3>
                      <p className="mt-1 text-sm text-slate-500 md:mx-auto md:max-w-[16rem]">{s.body}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* 股東紀念品試算 */}
        <section id="shareholder" className="scroll-mt-20 bg-gradient-to-b from-white to-slate-50 px-4 py-14 md:px-6 md:py-20">
          <div className="mx-auto max-w-5xl">
            <p className="text-center text-xs font-black uppercase tracking-[0.3em] text-[#34DA4F]">Shareholder Gifts</p>
            <h2 className="mt-3 text-center text-[1.7rem] font-black leading-tight tracking-tight md:text-4xl">股東紀念品禮物卡，算算看</h2>
            <p className="mt-3 text-center font-bold text-slate-400">拖拉張數、選面額，看整疊紀念品卡轉成雲端後的樣子</p>
            <div className="mt-10">
              <GiftCalculator />
            </div>
            <div className="mt-6 text-center">
              <Link href="/shareholder-gift-cards" className="inline-flex items-center gap-2 py-3 font-black text-[#0EBE2C] hover:underline">
                股東紀念品轉雲端完整教學 <ArrowRight size={18} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* 安全 */}
        <section id="security" className="scroll-mt-20 px-4 py-14 md:px-6 md:py-20">
          <div className="mx-auto max-w-5xl">
            <h2 className="text-center text-[1.7rem] font-black leading-tight tracking-tight md:text-4xl">卡號和密碼，只有你看得到</h2>
            <p className="mt-3 text-center font-bold text-slate-400">資料怎麼走，一張圖看懂</p>
            <div className="mt-10">
              <SecurityFlow />
            </div>
            <p className="mt-6 text-center text-sm text-slate-400">
              <Link href="/privacy" className="font-bold text-slate-600 underline underline-offset-4">隱私權政策</Link>
              {" · "}
              <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="font-bold text-slate-600 underline underline-offset-4">原始碼公開於 GitHub</a>
            </p>
          </div>
        </section>

        {/* 比較表 */}
        <section className="bg-white px-4 py-14 md:px-6 md:py-20">
          <div className="mx-auto max-w-3xl">
            <h2 className="text-center text-[1.7rem] font-black leading-tight tracking-tight md:text-4xl">實體卡 vs ZJ Card</h2>
            <div className="mt-10 overflow-hidden rounded-[2rem] border border-slate-100">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 text-xs font-black text-slate-400">
                    <th scope="col" className="p-4 text-left"></th>
                    <th scope="col" className="p-4">實體卡</th>
                    <th scope="col" className="bg-[#34DA4F]/10 p-4 text-[#0EBE2C]">ZJ Card</th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARE.map((r) => (
                    <tr key={r.label} className="border-t border-slate-100">
                      <th scope="row" className="p-4 text-left font-black">{r.label}</th>
                      <td className="p-4 text-center text-slate-400">
                        <X size={16} className="mx-auto mb-1 text-rose-400" aria-hidden="true" />
                        {r.paper}
                      </td>
                      <td className="bg-[#34DA4F]/5 p-4 text-center font-bold text-slate-700">
                        <Check size={16} className="mx-auto mb-1 text-[#34DA4F]" aria-hidden="true" />
                        {r.zj}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-20 px-4 py-14 md:px-6 md:py-20">
          <div className="mx-auto max-w-3xl">
            <h2 className="text-center text-[1.7rem] font-black leading-tight tracking-tight md:text-4xl">常見問題</h2>
            <p className="mt-3 text-center font-bold text-slate-400">{ALL_FAQ.length} 個問題，分類找答案</p>
            <div className="mt-10">
              <FaqTabs groups={FAQ_GROUPS} />
            </div>
          </div>
        </section>

        {/* 贊助 */}
        <section id="support" className="scroll-mt-20 px-4 pb-16 md:px-6">
          <div className="relative mx-auto grid max-w-5xl items-center gap-8 overflow-hidden rounded-[2.5rem] bg-slate-900 p-8 text-white md:grid-cols-[auto_1fr_auto] md:p-10">
            <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-rose-500/20 blur-3xl" aria-hidden="true" />
            <span className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-white/5 text-rose-400 ring-1 ring-white/10">
              <HeartHandshake size={40} className="zj-float" aria-hidden="true" />
            </span>
            <div className="relative text-center md:text-left">
              <p className="text-xs font-black uppercase tracking-[0.3em] text-rose-300">Support</p>
              <h2 className="mt-2 text-2xl font-black md:text-3xl">喜歡 ZJ Card？請開發者喝杯咖啡</h2>
              <p className="mt-2 text-sm text-slate-400">ZJ Card 是非營利的公益開源專案，免費、無廣告。維護與持續開發需要一點成本，你的小額支持是最大的鼓勵。</p>
            </div>
            <a
              href={SUPPORT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="relative flex items-center justify-center gap-2 rounded-3xl bg-gradient-to-r from-pink-500 to-rose-600 px-7 py-4 font-black text-white shadow-[0_10px_30px_rgba(244,63,94,0.35)] transition-all hover:shadow-[0_15px_40px_rgba(244,63,94,0.45)] active:scale-95"
            >
              <Coffee size={20} aria-hidden="true" /> 到 Ko-fi 贊助
            </a>
          </div>
        </section>

        {/* CTA */}
        <section id="final-cta" className="px-4 pb-20 md:px-6">
          <div className="relative mx-auto flex max-w-5xl flex-col items-center gap-6 overflow-hidden rounded-[3rem] bg-gradient-to-br from-[#5CF777] via-[#34DA4F] to-[#0EBE2C] px-6 py-14 text-center text-white shadow-2xl shadow-[#34DA4F]/30">
            <div className="zj-float pointer-events-none absolute -left-6 top-6 h-16 w-24 rotate-[-15deg] rounded-xl bg-white/20" aria-hidden="true" />
            <div className="zj-float pointer-events-none absolute -right-4 bottom-8 h-16 w-24 rotate-[12deg] rounded-xl bg-white/20 [animation-delay:1.5s]" aria-hidden="true" />
            <h2 className="relative text-[1.7rem] font-black leading-tight tracking-tight md:text-4xl">現在就把禮物卡收進手機</h2>
            <p className="relative max-w-xl font-bold text-white/90">免費・免下載・免註冊</p>
            <LoginButton variant="light" className="relative" />
          </div>
        </section>
      </main>

      <SiteFooter />
      <MobileCTA showAfterId="hero" hideAtId="final-cta" />
    </div>
  );
}
