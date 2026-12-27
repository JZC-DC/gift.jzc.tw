import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight, AlertCircle, Search, CircleHelp, Shuffle, PackageOpen,
  Layers, Smartphone, Store, ScanBarcode, Repeat, Wallet, Sun, Ruler, ArrowUpDown, ListOrdered,
} from "lucide-react";
import GiftCalculator from "@/components/landing/GiftCalculator";
import FaqTabs from "@/components/landing/FaqTabs";
import { MockCard } from "@/components/landing/CardMock";
import SiteHeader from "@/components/landing/SiteHeader";
import SiteFooter from "@/components/landing/SiteFooter";
import LoginButton from "@/components/landing/LoginButton";
import JsonLd from "@/components/landing/JsonLd";
import { SITE_URL, SITE_NAME_ZH, SHAREHOLDER_FAQ, SHAREHOLDER_STEPS, AUTHOR_URL, FAQ_GROUPS } from "@/lib/site";

/**
 * 股東紀念品禮物卡轉雲端教學 (v2.39.0)
 * 鎖定「股東紀念品 / 股東會紀念品 禮物卡 電子化」等搜尋與 AI 問答情境。
 */

const PATH = "/shareholder-gift-cards";
const TITLE = "股東紀念品禮物卡怎麼轉成雲端版本？7-11 禮物卡數位化教學（全家即將開放）";
const DESCRIPTION =
  "股東會紀念品領到一疊 7-11 禮物卡？用免費的 ZJ Card 掃描卡片背面條碼（全家即將開放），6 個步驟把紀念品禮物卡轉成手機裡的雲端版本，自動統計張數與總餘額，結帳直接出示條碼。";
const UPDATED = "2026-12-27";

export const metadata: Metadata = {
  title: { absolute: `${TITLE}｜ZJ Card 奇蹟卡` },
  description: DESCRIPTION,
  keywords: [
    "股東紀念品",
    "股東會紀念品",
    "股東紀念品 禮物卡",
    "股東紀念品 電子化",
    "股東紀念品 轉電子",
    "零股 紀念品 禮物卡",
    "7-11 禮物卡 電子化",
    "全家禮物卡 電子化",
    "禮物卡 轉雲端",
    "實體禮物卡 數位化",
    "禮物卡收納",
  ],
  alternates: { canonical: PATH },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: `${SITE_URL}${PATH}`,
    type: "article",
    locale: "zh_TW",
    siteName: "ZJ Card 奇蹟卡",
    images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: "ZJ Card 奇蹟卡：實體禮物卡一掃變成雲端卡包" }],
  },
};

const PAINS = [
  { icon: PackageOpen, t: "容易遺失", d: "卡片小又多" },
  { icon: CircleHelp, t: "忘記餘額", d: "哪張還剩多少？" },
  { icon: Search, t: "結帳找卡", d: "一疊裡翻半天" },
  { icon: Shuffle, t: "帶錯商家", d: "7-11、全家混在一起" },
];

const STEP_ICONS = [Layers, Smartphone, Store, ScanBarcode, Repeat, Wallet];

const TIPS = [
  { icon: Sun, t: "光線充足、卡片放平" },
  { icon: Ruler, t: "距離約 20 公分" },
  { icon: ArrowUpDown, t: "卡號、密碼兩個條碼都入鏡" },
  { icon: ListOrdered, t: "同面額先掃完再換" },
];

export default function ShareholderGiftCardsPage() {
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "ZJ Card", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "股東紀念品禮物卡轉雲端", item: `${SITE_URL}${PATH}` },
        ],
      },
      {
        "@type": "Article",
        headline: TITLE,
        description: DESCRIPTION,
        inLanguage: "zh-TW",
        datePublished: "2026-12-01",
        dateModified: UPDATED,
        mainEntityOfPage: `${SITE_URL}${PATH}`,
        image: `${SITE_URL}/opengraph-image.png`,
        author: { "@type": "Organization", name: "JZC Design", url: AUTHOR_URL },
        publisher: { "@type": "Organization", name: "JZC Design", logo: { "@type": "ImageObject", url: `${SITE_URL}/logo.png` } },
        about: ["股東紀念品", "禮物卡", "7-11 禮物卡", "全家禮物卡"],
      },
      {
        "@type": "HowTo",
        name: "如何把股東紀念品的實體禮物卡轉成雲端版本",
        description: "使用免費的 ZJ Card 掃描 7-11 禮物卡背面條碼（全家即將開放），把股東會紀念品禮物卡存到手機並同步到 Google Drive。",
        totalTime: "PT5M",
        estimatedCost: { "@type": "MonetaryAmount", currency: "TWD", value: "0" },
        supply: [{ "@type": "HowToSupply", name: "7-11 的實體禮物卡" }],
        tool: [
          { "@type": "HowToTool", name: "有相機的智慧型手機" },
          { "@type": "HowToTool", name: "Google 帳號" },
          { "@type": "HowToTool", name: SITE_NAME_ZH },
        ],
        step: SHAREHOLDER_STEPS.map((s, i) => ({
          "@type": "HowToStep",
          position: i + 1,
          name: s.name,
          text: s.text,
          url: `${SITE_URL}${PATH}#step-${i + 1}`,
        })),
      },
      {
        "@type": "FAQPage",
        mainEntity: SHAREHOLDER_FAQ.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };

  return (
    <div className="flex min-h-[100dvh] flex-col bg-slate-50 text-slate-900">
      <JsonLd data={ld} />
      <SiteHeader />

      <main className="flex-1 overflow-x-hidden">
        {/* Hero */}
        <section className="relative">
          <div className="pointer-events-none absolute right-[-10%] top-[-20%] h-[50vw] w-[50vw] rounded-full bg-[#34DA4F]/10 blur-[100px]" aria-hidden="true" />
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-12 pt-8 md:grid-cols-[1.2fr_1fr] md:px-6 md:pb-20 md:pt-14">
            <div className="relative space-y-6">
              <nav aria-label="麵包屑" className="text-xs font-bold text-slate-400">
                <Link href="/" className="hover:text-slate-700">ZJ Card</Link>
                <span className="mx-2">/</span>
                <span className="text-slate-600">股東紀念品禮物卡轉雲端</span>
              </nav>
              <h1 className="text-[2.2rem] font-black leading-tight tracking-tight md:text-5xl">
                股東紀念品禮物卡，
                <br />
                <span className="text-[#0EBE2C]">怎麼轉成雲端版本？</span>
              </h1>
              <p className="text-sm font-bold text-slate-400">
                <time dateTime={UPDATED}>更新於 2026 年 12 月 27 日</time> · JZC Design
              </p>
              {/* 重點摘要：給讀者與 AI 的直接答案 */}
              <div className="rounded-[1.5rem] border border-[#34DA4F]/20 bg-white/70 p-5 backdrop-blur">
                <p className="text-xs font-black uppercase tracking-[0.2em] text-[#0EBE2C]">一句話答案</p>
                <p className="mt-2 leading-relaxed text-slate-700">
                  股東會紀念品如果是 <strong>7-11 禮物卡</strong>，用免費的 <strong>ZJ Card</strong>（gift.jzc.tw）掃描卡背條碼，就能把卡號、密碼與餘額存進手機，加密同步到你的 Google Drive，結帳直接出示手機條碼。全家禮物卡的掃描即將開放。
                </p>
              </div>
            </div>
            <div className="relative mx-auto h-[300px] w-full max-w-sm" aria-hidden="true">
              <div className="absolute left-0 top-4 w-[62%] -rotate-12 opacity-80"><MockCard merchant="7-11" amount={50} seed={77} className="zj-float" /></div>
              <div className="absolute right-0 top-0 w-[62%] rotate-12 opacity-80"><MockCard merchant="7-11" amount={200} seed={31} className="zj-float [animation-delay:1s]" /></div>
              <div className="absolute left-[16%] top-16 z-10 w-[68%]"><MockCard merchant="7-11" amount={100} seed={11} double className="zj-float [animation-delay:2s]" /></div>
            </div>
          </div>
        </section>

        {/* 困擾 */}
        <section aria-labelledby="why" className="border-y border-slate-100 bg-white px-4 py-16 md:px-6">
          <div className="mx-auto max-w-5xl">
            <h2 id="why" className="text-center text-2xl font-black tracking-tight md:text-3xl">零股代領一季，手上幾十張卡？</h2>
            <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4">
              {PAINS.map(({ icon: Icon, t, d }) => (
                <div key={t} className="rounded-[1.75rem] bg-rose-50/60 p-5 text-center transition-transform hover:-translate-y-1">
                  <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-rose-400 shadow-sm">
                    <Icon size={24} aria-hidden="true" />
                  </span>
                  <p className="mt-3 font-black">{t}</p>
                  <p className="mt-1 text-xs text-slate-500">{d}</p>
                </div>
              ))}
            </div>
            <p className="mx-auto mt-8 max-w-2xl text-center text-sm leading-relaxed text-slate-500">
              台灣不少上市櫃公司的股東會紀念品是超商禮物卡。轉成雲端版本後，卡片集中在手機裡，依商家分類、自動加總總餘額。
            </p>
          </div>
        </section>

        {/* 步驟 */}
        <section aria-labelledby="steps" className="px-4 py-20 md:px-6">
          <div className="mx-auto max-w-5xl">
            <h2 id="steps" className="text-center text-2xl font-black tracking-tight md:text-3xl">6 個步驟，紀念品卡轉雲端</h2>
            <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {SHAREHOLDER_STEPS.map((s, i) => {
                const Icon = STEP_ICONS[i];
                return (
                  <li key={s.name} id={`step-${i + 1}`} className="group relative scroll-mt-20 overflow-hidden rounded-[2rem] border border-slate-100 bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:shadow-xl">
                    <span className="absolute -right-3 -top-6 text-[7rem] font-black leading-none text-slate-50 transition-colors group-hover:text-[#34DA4F]/10" aria-hidden="true">{i + 1}</span>
                    <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-[#5CF777]">
                      <Icon size={22} aria-hidden="true" />
                    </span>
                    <h3 className="relative mt-4 font-black">
                      <span className="mr-1.5 text-[#0EBE2C]">{i + 1}.</span>
                      {s.name}
                    </h3>
                    <p className="relative mt-2 text-sm leading-relaxed text-slate-500">{s.text}</p>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* 試算 */}
        <section aria-labelledby="calc" className="bg-white px-4 py-20 md:px-6">
          <div className="mx-auto max-w-5xl">
            <h2 id="calc" className="text-center text-2xl font-black tracking-tight md:text-3xl">你的紀念品卡，算算看</h2>
            <div className="mt-10">
              <GiftCalculator />
            </div>
          </div>
        </section>

        {/* 小技巧 + 注意 */}
        <section className="px-4 py-20 md:px-6">
          <div className="mx-auto grid max-w-5xl gap-6 md:grid-cols-2">
            <div aria-labelledby="tips" className="rounded-[2rem] bg-slate-900 p-6 text-white md:p-8">
              <h2 id="tips" className="text-xl font-black">掃描小技巧</h2>
              <ul className="mt-5 grid grid-cols-2 gap-3">
                {TIPS.map(({ icon: Icon, t }) => (
                  <li key={t} className="rounded-2xl bg-white/5 p-4">
                    <Icon size={22} className="text-[#5CF777]" aria-hidden="true" />
                    <p className="mt-2 text-sm font-bold">{t}</p>
                  </li>
                ))}
              </ul>
            </div>
            <div aria-labelledby="note" className="rounded-[2rem] bg-amber-50 p-6 text-amber-900 md:p-8">
              <h2 id="note" className="flex items-center gap-2 text-xl font-black">
                <AlertCircle size={22} aria-hidden="true" /> 使用前請注意
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm leading-relaxed">
                <li>• 非 7-11、全家官方服務，使用規則以發卡公司為準</li>
                <li>• 餘額是你輸入的數字，不會查詢官方餘額</li>
                <li>• 建議保留實體卡到餘額用完</li>
                <li>• 卡號密碼等同現金，別把截圖傳給不信任的人</li>
              </ul>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section aria-labelledby="faq" className="bg-white px-4 py-20 md:px-6">
          <div className="mx-auto max-w-3xl">
            <h2 id="faq" className="text-center text-2xl font-black tracking-tight md:text-3xl">常見問題</h2>
            <div className="mt-10">
              <FaqTabs groups={FAQ_GROUPS} initial="shareholder" />
            </div>
          </div>
        </section>

        <section className="px-4 py-16 md:px-6">
          <div className="mx-auto flex max-w-4xl flex-col items-center gap-5 rounded-[2.5rem] bg-slate-900 px-6 py-12 text-center text-white">
            <h2 className="text-2xl font-black md:text-3xl">開始整理你的紀念品禮物卡</h2>
            <p className="text-sm text-slate-300">免費・免下載・Google 帳號登入</p>
            <LoginButton variant="light" />
            <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-bold text-[#5CF777] hover:underline">
              了解 ZJ Card 的所有功能 <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
