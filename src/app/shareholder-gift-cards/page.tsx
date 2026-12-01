import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, ChevronDown, AlertCircle } from "lucide-react";
import SiteHeader from "@/components/landing/SiteHeader";
import SiteFooter from "@/components/landing/SiteFooter";
import LoginButton from "@/components/landing/LoginButton";
import JsonLd from "@/components/landing/JsonLd";
import { SITE_URL, SITE_NAME_ZH, SHAREHOLDER_FAQ, SHAREHOLDER_STEPS, AUTHOR_URL } from "@/lib/site";

/**
 * 股東紀念品禮物卡轉雲端教學 (v2.39.0)
 * 鎖定「股東紀念品 / 股東會紀念品 禮物卡 電子化」等搜尋與 AI 問答情境。
 */

const PATH = "/shareholder-gift-cards";
const TITLE = "股東紀念品禮物卡怎麼轉成雲端版本？7-11、全家禮物卡數位化教學";
const DESCRIPTION =
  "股東會紀念品領到一疊 7-11、全家禮物卡？用免費的 ZJ Card 掃描卡片背面條碼，6 個步驟把紀念品禮物卡轉成手機裡的雲端版本，自動統計張數與總餘額，結帳直接出示條碼。";
const UPDATED = "2026-12-01";

export const metadata: Metadata = {
  title: { absolute: `${TITLE}｜ZJ Card` },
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
    siteName: "ZJ Card",
    images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: "ZJ Card 奇蹟卡：實體禮物卡一掃變成雲端卡包" }],
  },
};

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
        datePublished: UPDATED,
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
        description: "使用免費的 ZJ Card 掃描 7-11、全家禮物卡背面條碼，把股東會紀念品禮物卡存到手機並同步到 Google Drive。",
        totalTime: "PT5M",
        estimatedCost: { "@type": "MonetaryAmount", currency: "TWD", value: "0" },
        supply: [{ "@type": "HowToSupply", name: "7-11 或全家的實體禮物卡" }],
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

      <main className="flex-1">
        <article className="mx-auto max-w-3xl px-4 py-12 md:px-6 md:py-16">
          <nav aria-label="麵包屑" className="text-xs font-bold text-slate-400">
            <Link href="/" className="hover:text-slate-700">ZJ Card</Link>
            <span className="mx-2">/</span>
            <span className="text-slate-600">股東紀念品禮物卡轉雲端</span>
          </nav>

          <header className="mt-6 space-y-5">
            <h1 className="text-3xl font-black leading-tight tracking-tight md:text-5xl">
              股東紀念品禮物卡，怎麼轉成雲端版本？
            </h1>
            <p className="text-sm font-bold text-slate-400">
              <time dateTime={UPDATED}>更新於 2026 年 12 月 1 日</time> · JZC Design
            </p>
          </header>

          {/* 摘要：給讀者與 AI 的直接答案 */}
          <section className="mt-8 rounded-[2rem] border border-[#34DA4F]/20 bg-[#34DA4F]/5 p-6 md:p-8" aria-labelledby="tldr">
            <h2 id="tldr" className="text-sm font-black uppercase tracking-[0.2em] text-[#0EBE2C]">重點摘要</h2>
            <p className="mt-3 leading-loose text-slate-700">
              股東會紀念品如果是 <strong>7-11 禮物卡</strong>或<strong>全家禮物卡</strong>，可以用免費的
              <strong> ZJ Card 奇蹟卡</strong>（gift.jzc.tw）自己轉成雲端版本：用 Google 帳號登入，選商家與面額，用手機相機掃描卡片背面的條碼，卡號與密碼就會存進手機並加密同步到你的 Google Drive。結帳時出示手機上的條碼即可，不必隨身帶一疊實體卡。整個過程每張卡只要幾秒，不需安裝 App、完全免費。
            </p>
          </section>

          <div className="mt-12 space-y-12">
            <section aria-labelledby="why">
              <h2 id="why" className="text-2xl font-black tracking-tight">為什麼要把股東紀念品禮物卡轉成雲端版本？</h2>
              <p className="mt-4 leading-loose text-slate-600">
                台灣不少上市櫃公司的股東會紀念品是超商禮物卡，面額多在幾十元到一兩百元之間。如果持有多家公司的零股並委託代領，一個股東會季節下來，手邊可能累積數十張卡片。實體卡常見的困擾有：
              </p>
              <ul className="mt-4 space-y-2 text-slate-600">
                {[
                  "卡片小又多，放在皮夾或抽屜裡容易遺失、忘記使用",
                  "每張卡用掉一部分後，很難記得剩多少餘額",
                  "結帳時要從一疊卡中找出還有餘額的那張",
                  "7-11 與全家的卡混在一起，到了店裡才發現帶錯卡",
                ].map((t) => (
                  <li key={t} className="flex items-start gap-2">
                    <Check size={18} className="mt-1 shrink-0 text-[#34DA4F]" aria-hidden="true" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 leading-loose text-slate-600">
                把紀念品禮物卡轉成雲端版本後，所有卡片集中在手機裡，依商家分類、自動加總總餘額，出門不用再帶著實體卡。
              </p>
            </section>

            <section aria-labelledby="steps">
              <h2 id="steps" className="text-2xl font-black tracking-tight">6 個步驟：股東紀念品禮物卡轉雲端教學</h2>
              <ol className="mt-6 space-y-4">
                {SHAREHOLDER_STEPS.map((s, i) => (
                  <li key={s.name} id={`step-${i + 1}`} className="flex gap-4 rounded-[2rem] border border-slate-100 bg-white p-6 shadow-sm scroll-mt-20">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-sm font-black text-[#5CF777]">
                      {i + 1}
                    </span>
                    <div>
                      <h3 className="font-black">{s.name}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{s.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            <section aria-labelledby="tips">
              <h2 id="tips" className="text-2xl font-black tracking-tight">掃描小技巧</h2>
              <ul className="mt-4 space-y-3 text-slate-600">
                <li className="leading-relaxed"><strong className="text-slate-900">光線充足、卡片放平：</strong>條碼反光或彎曲時不易辨識，平放在桌上掃描最穩定。</li>
                <li className="leading-relaxed"><strong className="text-slate-900">距離約 20 公分：</strong>太近手機無法對焦，條碼佔畫面寬度一半左右最好。</li>
                <li className="leading-relaxed"><strong className="text-slate-900">全家卡兩個條碼一起入鏡：</strong>全家禮物卡背面上下各有一個條碼（卡號與密碼），兩個都入鏡時 ZJ Card 會自動分辨，上方的是卡號。</li>
                <li className="leading-relaxed"><strong className="text-slate-900">先分面額再掃：</strong>同一面額的卡連續掃完，再切換面額，就不用每張重選。</li>
              </ul>
            </section>

            <section aria-labelledby="note" className="rounded-[2rem] bg-amber-50 p-6 text-amber-900">
              <h2 id="note" className="flex items-center gap-2 font-black">
                <AlertCircle size={20} aria-hidden="true" /> 使用前請注意
              </h2>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed">
                <li>ZJ Card 不是 7-11 或全家的官方服務，禮物卡的使用規則、效期與餘額以發卡公司公告為準。</li>
                <li>ZJ Card 記錄的餘額是你輸入的數字，不會連線查詢官方餘額，用卡後記得更新。</li>
                <li>建議保留實體卡到餘額用完，以備店員要求出示或需要查詢時使用。</li>
                <li>卡號與密碼等同現金，請勿把截圖傳給不信任的人。</li>
              </ul>
            </section>

            <section aria-labelledby="faq">
              <h2 id="faq" className="text-2xl font-black tracking-tight">股東紀念品禮物卡常見問題</h2>
              <div className="mt-6 space-y-3">
                {SHAREHOLDER_FAQ.map((f) => (
                  <details key={f.q} className="group rounded-3xl border border-slate-100 bg-white p-6">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-black [&::-webkit-details-marker]:hidden">
                      <h3 className="text-base">{f.q}</h3>
                      <ChevronDown size={20} className="shrink-0 text-slate-400 transition-transform group-open:rotate-180" aria-hidden="true" />
                    </summary>
                    <p className="mt-3 text-sm leading-relaxed text-slate-600">{f.a}</p>
                  </details>
                ))}
              </div>
            </section>
          </div>

          <section className="mt-14 flex flex-col items-center gap-5 rounded-[2.5rem] bg-slate-900 px-6 py-12 text-center text-white">
            <h2 className="text-2xl font-black md:text-3xl">開始整理你的紀念品禮物卡</h2>
            <p className="max-w-md text-sm text-slate-300">免費、免下載。用 Google 帳號登入後，點下方的掃描按鈕就能開始。</p>
            <LoginButton variant="light" />
            <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-bold text-[#5CF777] hover:underline">
              了解 ZJ Card 的所有功能 <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </section>
        </article>
      </main>

      <SiteFooter />
    </div>
  );
}
