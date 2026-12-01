import type { Metadata } from "next";
import Link from "next/link";
import {
  ScanBarcode, Cloud, ShieldCheck, Wallet, Smartphone, Trash2, Lock, KeyRound,
  Gift, Layers, ArrowRight, Check, ChevronDown, HardDrive,
} from "lucide-react";
import SiteHeader from "@/components/landing/SiteHeader";
import SiteFooter from "@/components/landing/SiteFooter";
import LoginButton from "@/components/landing/LoginButton";
import RedirectIfAuthed from "@/components/landing/RedirectIfAuthed";
import PhoneMock, { MockCard } from "@/components/landing/CardMock";
import JsonLd from "@/components/landing/JsonLd";
import {
  SITE_URL, SITE_NAME, SITE_NAME_ZH, SITE_DESCRIPTION, SITE_KEYWORDS,
  HOME_FAQ, HOW_STEPS, GITHUB_URL, AUTHOR_URL, LINE_URL,
} from "@/lib/site";
import { VERSION } from "@/constants/version";

/**
 * 官網首頁 (v2.39.0)
 * 未登入：宣傳官網 (伺服器端渲染，讓搜尋引擎與 AI 讀得到完整內容)
 * 已登入：middleware 與 RedirectIfAuthed 直接導向 /dashboard
 */

export const metadata: Metadata = {
  title: { absolute: "ZJ Card 奇蹟卡｜實體禮物卡雲端卡包・7-11 全家禮物卡管理" },
  description: SITE_DESCRIPTION,
  keywords: SITE_KEYWORDS,
  alternates: { canonical: "/" },
};

const FEATURES = [
  {
    icon: ScanBarcode,
    title: "掃描條碼，自動建卡",
    body: "對準禮物卡背面，卡號與密碼自動辨識。全家卡上下兩個條碼一次讀取，並自動分辨哪個是卡號、哪個是密碼。",
  },
  {
    icon: Layers,
    title: "批量掃描一疊卡",
    body: "選好商家與面額後一張接一張掃，適合股東紀念品、年節禮品一次收到很多張的時候。",
  },
  {
    icon: Wallet,
    title: "餘額與張數一目了然",
    body: "面額快選 35 / 50 / 100 / 200 元，點金額即可更新餘額。首頁顯示總張數與總餘額，可依商家切換。",
  },
  {
    icon: Smartphone,
    title: "結帳直接出示條碼",
    body: "點卡片即可全螢幕放大條碼，店員掃描更順。可加入手機主畫面，開啟就像原生 App。",
  },
  {
    icon: Cloud,
    title: "Google Drive 加密同步",
    body: "換手機、多台裝置都能看到同一組卡片。資料存在你自己的 Google Drive，不在任何第三方伺服器。",
  },
  {
    icon: Trash2,
    title: "回收桶防誤刪",
    body: "刪除的卡片先進回收桶，可隨時還原。餘額歸零時會提醒你移到回收桶，卡包保持乾淨。",
  },
];

const SECURITY_POINTS = [
  { icon: Lock, title: "AES-256-GCM 本機加密", body: "卡號、密碼與餘額在你的手機上先加密，才同步到雲端。" },
  { icon: KeyRound, title: "每人專屬隨機金鑰", body: "金鑰第一次使用時隨機產生，無法由 Email 或任何公開資訊推算。" },
  { icon: HardDrive, title: "存在你的 Google Drive 隱藏資料夾", body: "只有 ZJ Card 能存取的應用程式資料夾，網頁版 Drive 看不到、也無法被分享。" },
  { icon: ShieldCheck, title: "開發者看不到你的卡片", body: "ZJ Card 沒有自己的資料庫，不保存卡片與個資。原始碼公開，接受 CodeQL 與 OpenSSF 檢查。" },
];

export default function Home() {
  const appLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        alternateName: [SITE_NAME_ZH, "奇蹟卡"],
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
        sameAs: [GITHUB_URL, LINE_URL],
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
        "@type": "FAQPage",
        "@id": `${SITE_URL}/#faq`,
        mainEntity: HOME_FAQ.map((f) => ({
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

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute left-[-10%] top-[-20%] h-[50vw] w-[50vw] rounded-full bg-[#34DA4F]/10 blur-[100px]" aria-hidden="true" />
          <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 pb-20 pt-12 md:grid-cols-[1.15fr_1fr] md:px-6 md:pb-28 md:pt-20">
            <div className="relative space-y-7">
              <p className="inline-flex items-center gap-2 rounded-full border border-[#34DA4F]/20 bg-[#34DA4F]/10 px-3 py-1 text-xs font-black text-[#0EBE2C]">
                <Gift size={14} aria-hidden="true" /> 支援 7-11 禮物卡・全家禮物卡
              </p>
              <h1 className="text-4xl font-black leading-[1.15] tracking-tight md:text-6xl">
                實體禮物卡，
                <br />
                <span className="text-[#0EBE2C]">一掃變成雲端卡包</span>
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-slate-600 md:text-lg">
                ZJ Card 奇蹟卡幫你把一疊超商禮物卡收進手機：掃描卡片背面條碼，自動記下卡號與密碼，餘額一目了然，結帳時直接出示條碼。股東紀念品領到的禮物卡，也能一次轉成雲端版本。
              </p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <LoginButton />
                <Link
                  href="/shareholder-gift-cards"
                  className="flex items-center justify-center gap-2 rounded-3xl border border-slate-200 bg-white px-6 py-4 font-black text-slate-700 transition-all hover:border-slate-300 active:scale-95"
                >
                  股東紀念品怎麼轉？ <ArrowRight size={18} aria-hidden="true" />
                </Link>
              </div>
              <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-bold text-slate-500">
                {["完全免費、無廣告", "AES-256 加密", "資料在你的 Google Drive", "免下載，可加入主畫面"].map((t) => (
                  <li key={t} className="flex items-center gap-1.5">
                    <Check size={16} className="text-[#34DA4F]" aria-hidden="true" /> {t}
                  </li>
                ))}
              </ul>
            </div>
            <PhoneMock />
          </div>
        </section>

        {/* 什麼是 ZJ Card：給搜尋引擎與 AI 的一段式定義 */}
        <section className="border-y border-slate-100 bg-white">
          <div className="mx-auto max-w-4xl px-4 py-14 text-center md:px-6">
            <h2 className="text-2xl font-black tracking-tight md:text-3xl">ZJ Card 是什麼？</h2>
            <p className="mt-5 text-base leading-loose text-slate-600 md:text-lg">
              <strong className="text-slate-900">ZJ Card（奇蹟卡）</strong>
              是一款免費的實體禮物卡管理網頁 App（PWA），由台灣的 JZC Design 開發。它用手機相機讀取 7-11 與全家禮物卡背面的條碼，把卡號、密碼與餘額存成雲端版本，並以 AES-256-GCM 加密同步到使用者自己的 Google Drive。不需安裝 App、不需另外註冊，用 Google 帳號登入即可使用。
            </p>
          </div>
        </section>

        {/* 功能 */}
        <section id="features" className="scroll-mt-20">
          <div className="mx-auto max-w-6xl px-4 py-20 md:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-black uppercase tracking-[0.3em] text-[#34DA4F]">Features</p>
              <h2 className="mt-3 text-3xl font-black tracking-tight md:text-4xl">禮物卡管理需要的，都在這裡</h2>
              <p className="mt-4 text-slate-500">從收到卡片、記錄餘額，到結帳出示條碼，全部在一支手機完成。</p>
            </div>
            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ icon: Icon, title, body }) => (
                <article key={title} className="rounded-[2rem] border border-slate-100 bg-white p-7 shadow-sm">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#34DA4F]/10 text-[#0EBE2C]">
                    <Icon size={24} aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 text-lg font-black">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-500">{body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 三步驟 */}
        <section className="bg-slate-900 text-white">
          <div className="mx-auto max-w-6xl px-4 py-20 md:px-6">
            <h2 className="text-center text-3xl font-black tracking-tight md:text-4xl">三步驟，把實體禮物卡存到雲端</h2>
            <ol className="mt-12 grid gap-6 md:grid-cols-3">
              {HOW_STEPS.map((s, i) => (
                <li key={s.title} className="rounded-[2rem] border border-white/10 bg-white/5 p-7">
                  <span className="text-4xl font-black text-[#5CF777]">0{i + 1}</span>
                  <h3 className="mt-4 text-lg font-black">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 股東紀念品 */}
        <section id="shareholder" className="scroll-mt-20">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 md:grid-cols-2 md:px-6">
            <div className="relative order-2 mx-auto w-full max-w-sm md:order-1">
              <MockCard merchant="7-11" amount={50} seed={77} className="ml-12 rotate-6 opacity-70" />
              <MockCard merchant="全家" amount={100} seed={11} double className="z-10 mr-8 -mt-28 -rotate-3" />
            </div>
            <div className="order-1 space-y-5 md:order-2">
              <p className="text-xs font-black uppercase tracking-[0.3em] text-[#34DA4F]">Shareholder Gifts</p>
              <h2 className="text-3xl font-black tracking-tight md:text-4xl">股東紀念品禮物卡，轉成雲端版本</h2>
              <p className="leading-relaxed text-slate-600">
                每到股東會旺季，零股代領或自己領回的紀念品常常是一疊 7-11、全家禮物卡。卡片小、容易掉，也很難記得哪張還剩多少。用 ZJ Card 批量掃描，幾分鐘就能把整疊紀念品卡收進手機，張數與總餘額自動統計。
              </p>
              <ul className="space-y-2 text-sm font-bold text-slate-600">
                {["同商家、同面額可以連續掃描", "總張數與總餘額自動加總", "家人共用同一個 Google 帳號就能一起用"].map((t) => (
                  <li key={t} className="flex items-start gap-2">
                    <Check size={18} className="mt-0.5 shrink-0 text-[#34DA4F]" aria-hidden="true" /> {t}
                  </li>
                ))}
              </ul>
              <Link href="/shareholder-gift-cards" className="inline-flex items-center gap-2 font-black text-[#0EBE2C] hover:underline">
                看完整教學：股東紀念品禮物卡轉雲端 <ArrowRight size={18} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* 安全 */}
        <section id="security" className="scroll-mt-20 border-y border-slate-100 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-20 md:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-black uppercase tracking-[0.3em] text-[#34DA4F]">Privacy First</p>
              <h2 className="mt-3 text-3xl font-black tracking-tight md:text-4xl">卡號和密碼，只有你看得到</h2>
              <p className="mt-4 text-slate-500">禮物卡的卡號與密碼就跟現金一樣，所以 ZJ Card 從設計上就不經手你的資料。</p>
            </div>
            <div className="mt-12 grid gap-5 sm:grid-cols-2">
              {SECURITY_POINTS.map(({ icon: Icon, title, body }) => (
                <div key={title} className="flex gap-4 rounded-[2rem] bg-slate-50 p-6">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-[#5CF777]">
                    <Icon size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="font-black">{title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-500">{body}</p>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-8 text-center text-sm text-slate-400">
              詳細說明請見 <Link href="/privacy" className="font-bold text-slate-600 underline underline-offset-4">隱私權政策</Link>
              ，原始碼公開於{" "}
              <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="font-bold text-slate-600 underline underline-offset-4">GitHub</a>。
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-20">
          <div className="mx-auto max-w-3xl px-4 py-20 md:px-6">
            <h2 className="text-center text-3xl font-black tracking-tight md:text-4xl">常見問題</h2>
            <div className="mt-10 space-y-3">
              {HOME_FAQ.map((f) => (
                <details key={f.q} className="group rounded-3xl border border-slate-100 bg-white p-6 open:shadow-sm">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-black [&::-webkit-details-marker]:hidden">
                    <h3 className="text-base">{f.q}</h3>
                    <ChevronDown size={20} className="shrink-0 text-slate-400 transition-transform group-open:rotate-180" aria-hidden="true" />
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="px-4 pb-20 md:px-6">
          <div className="mx-auto flex max-w-5xl flex-col items-center gap-6 rounded-[3rem] bg-gradient-to-br from-[#5CF777] via-[#34DA4F] to-[#0EBE2C] px-6 py-14 text-center text-white shadow-2xl shadow-[#34DA4F]/30">
            <h2 className="text-3xl font-black tracking-tight md:text-4xl">現在就把抽屜裡的禮物卡收進手機</h2>
            <p className="max-w-xl font-bold text-white/90">免費、免下載、免註冊。用 Google 帳號登入，馬上開始掃描。</p>
            <LoginButton variant="light" />
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
