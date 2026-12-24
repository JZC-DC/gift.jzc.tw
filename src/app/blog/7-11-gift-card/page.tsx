import type { Metadata } from "next";
import Link from "next/link";
import {
  Ban, Check, ChevronDown, Cigarette, CreditCard, Gamepad2, Headphones, IdCard, Infinity as InfinityIcon,
  Link2, KeyRound, MapPin, Maximize2, Package, Pencil, ReceiptText, ScanBarcode, ShieldAlert, Smartphone, Store, Ticket, X,
} from "lucide-react";
import SiteHeader from "@/components/landing/SiteHeader";
import SiteFooter from "@/components/landing/SiteFooter";
import LoginButton from "@/components/landing/LoginButton";
import MobileCTA from "@/components/landing/MobileCTA";
import JsonLd from "@/components/landing/JsonLd";
import { FakeBars } from "@/components/landing/CardMock";
import PostCard from "@/components/blog/PostCard";
import { CardToPhone } from "@/components/blog/CardArt";
import { BLOG_PATH, BLOG_TITLE, GIFT_CARD_711 as POST, GIFT_CARD_711_FAQ as FAQ, SHAREHOLDER_POST, formatDate } from "@/lib/blog";
import { AUTHOR_URL, SITE_URL } from "@/lib/site";

/** 7-11 商品卡放進手機教學 (v2.42.0) */

const URL = `${SITE_URL}${POST.path}`;
const SEO_TITLE = "7-11 商品卡可以存進 OPENPOINT 嗎？實體卡放進手機的方法";
const DESCRIPTION =
  "7-11 實體商品卡不能存進 OPENPOINT。用免費的 ZJ Card 掃描卡背條碼，就能把卡片存進手機，記下每張餘額。附操作步驟、餘額查詢方式和不能買的東西。";

export const metadata: Metadata = {
  title: { absolute: `${SEO_TITLE}｜ZJ Card 奇蹟卡` },
  description: DESCRIPTION,
  alternates: { canonical: POST.path },
  openGraph: {
    title: SEO_TITLE,
    description: DESCRIPTION,
    url: URL,
    type: "article",
    locale: "zh_TW",
    siteName: "ZJ Card 奇蹟卡",
    publishedTime: POST.published,
    modifiedTime: POST.updated,
  },
  twitter: { card: "summary_large_image", title: SEO_TITLE, description: DESCRIPTION },
};

const TOC = [
  { id: "openpoint", t: "能存進 OPENPOINT 嗎" },
  { id: "steps", t: "4 個步驟" },
  { id: "balance", t: "查餘額" },
  { id: "notes", t: "使用前要知道" },
  { id: "faq", t: "常見問題" },
];

const KINDS = [
  { icon: CreditCard, name: "實體商品卡", look: "塑膠或紙卡，背面有條碼", ok: false, use: "出示實體卡，或先用 ZJ Card 存成手機條碼", mine: true },
  { icon: Ticket, name: "數位商品禮券", look: "一組序號", ok: true, use: "在 OPENPOINT 輸入序號，結帳時出示條碼", mine: false },
  { icon: Link2, name: "虛擬商品卡", look: "簡訊裡的連結", ok: false, use: "打開簡訊連結，出示條碼", mine: false },
];

const STEPS = [
  { icon: Smartphone, name: "登入", text: "用手機瀏覽器打開 gift.jzc.tw，以 Google 帳號登入。" },
  { icon: Store, name: "選 7-11 和面額", text: "點掃描按鈕，選 7-11，再選或輸入卡片面額。" },
  { icon: ScanBarcode, name: "掃卡背條碼", text: "卡片放平，離鏡頭約 20 公分。同面額的卡可以一張接一張掃。" },
  { icon: Maximize2, name: "結帳時放大條碼", text: "點卡片右上角的放大按鈕，把螢幕調亮，交給店員刷。" },
];

const BALANCE = [
  { icon: ReceiptText, t: "看交易明細", d: "上次消費的明細，左下方有剩餘金額。" },
  { icon: Store, t: "問門市店員", d: "帶卡片到 7-11 門市，請店員查詢。" },
  { icon: Headphones, t: "打客服電話", d: "7-11 客服", tel: "0800-886-711" },
];

const NOTES = [
  { icon: InfinityIcon, t: "沒有使用期限", d: "可以分次用到餘額歸零，也可以一次用好幾張，但不能把餘額合併到同一張卡。" },
  { icon: MapPin, t: "只能在台灣的 7-11 門市用", d: "不適用星巴克、康是美等關係企業。" },
  { icon: KeyRound, t: "卡號等同現金", d: "不要把條碼截圖傳給不信任的人。" },
];

const DISCLAIMER = [
  "ZJ Card 由 JZC Design 獨立開發，不是 7-11 的官方服務，與統一超商沒有合作或隸屬關係。",
  "ZJ Card 只幫你記錄條碼和餘額，不能取代實體商品卡。門市能不能刷手機條碼，以現場為準。",
  "ZJ Card 顯示的餘額由你自己輸入，實際餘額以 7-11 的紀錄為準。",
  "因丟棄或遺失實體卡、餘額記錯，或門市無法刷手機條碼造成的損失，ZJ Card 不負賠償責任。",
  "本文整理自公開資料與實際使用經驗，規則可能變動，請以 7-11 最新公告為準。",
];

const CANNOT_BUY = [
  { icon: Cigarette, t: "菸品" },
  { icon: Gamepad2, t: "遊戲點數卡" },
  { icon: Package, t: "宅急便" },
  { icon: ReceiptText, t: "代收代售" },
];

const H2 = "text-balance text-[1.7rem] font-black leading-tight tracking-tight md:text-4xl";

/** 步驟旁的小插圖 */
function StepArt({ i }: { i: number }) {
  if (i === 0) {
    return <span className="rounded-full bg-slate-100 px-4 py-2 text-sm font-black text-slate-700">gift.jzc.tw</span>;
  }
  if (i === 1) {
    return (
      <span className="flex gap-1.5">
        {[50, 100, 200].map((n) => (
          <span key={n} className={`rounded-lg px-3 py-2 text-xs font-black ${n === 100 ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-500"}`}>${n}</span>
        ))}
      </span>
    );
  }
  if (i === 2) {
    return (
      <span className="relative block w-32 overflow-hidden rounded-lg bg-white p-2 ring-2 ring-[#34DA4F] [--scan-distance:34px]">
        <FakeBars seed={21} className="h-9" />
        <span className="zj-scanline absolute inset-x-1 top-2 h-0.5 bg-[#34DA4F] shadow-[0_0_8px_#34DA4F]" />
      </span>
    );
  }
  return (
    <span className="block w-36 rounded-xl bg-white p-3 shadow-lg ring-1 ring-slate-100">
      <FakeBars seed={21} className="h-12" />
    </span>
  );
}

export default function GiftCard711Page() {
  const org = { "@type": "Organization", name: "JZC Design", url: AUTHOR_URL, logo: { "@type": "ImageObject", url: `${SITE_URL}/logo.png` } };
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "ZJ Card", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: BLOG_TITLE, item: `${SITE_URL}${BLOG_PATH}` },
          { "@type": "ListItem", position: 3, name: POST.category, item: URL },
        ],
      },
      {
        "@type": "BlogPosting",
        headline: SEO_TITLE,
        description: DESCRIPTION,
        inLanguage: "zh-TW",
        datePublished: POST.published,
        dateModified: POST.updated,
        mainEntityOfPage: URL,
        image: `${URL}/opengraph-image.png`,
        author: org,
        publisher: org,
        isPartOf: { "@id": `${SITE_URL}${BLOG_PATH}#blog` },
        about: ["7-11 商品卡", "7-11 禮物卡", "OPENPOINT"],
      },
      {
        "@type": "FAQPage",
        mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      },
    ],
  };

  return (
    <div className="flex min-h-[100dvh] flex-col bg-slate-50 text-slate-900">
      <JsonLd data={ld} />
      <SiteHeader />

      <main className="flex-1 overflow-x-hidden">
        <article>
          {/* 開場 */}
          <header id="hero" className="relative px-4 md:px-6">
            <div className="pointer-events-none absolute right-[-10%] top-[-20%] h-[50vw] w-[50vw] rounded-full bg-[#34DA4F]/10 blur-[100px]" aria-hidden="true" />
            <div className="relative mx-auto grid max-w-5xl items-center gap-8 pb-10 pt-6 md:grid-cols-[1.2fr_1fr] md:gap-12 md:pb-16 md:pt-14">
              <div>
                <nav aria-label="麵包屑" className="text-sm font-bold text-slate-500">
                  <Link href="/" className="inline-block py-2 hover:text-slate-900">ZJ Card</Link>
                  <span className="mx-2" aria-hidden="true">/</span>
                  <Link href={BLOG_PATH} className="inline-block py-2 hover:text-slate-900">{BLOG_TITLE}</Link>
                </nav>
                <h1 className="mt-3 text-[2.4rem] font-black leading-[1.12] tracking-tight md:text-6xl">
                  7-11 商品卡，
                  <br />
                  <span className="text-[#0EBE2C]">怎麼放進手機？</span>
                </h1>
                <p className="mt-4 text-sm font-bold text-slate-500">
                  <time dateTime={POST.updated}>更新於 {formatDate(POST.updated)}</time> · JZC Design
                </p>
              </div>
              <CardToPhone />
            </div>
          </header>

          <div className="relative px-4 md:px-6">
            <div className="mx-auto max-w-5xl">
            {/* 直接答案 */}
            <div className="rounded-[2rem] bg-slate-900 p-6 text-white md:p-10">
              <p className="text-sm font-black text-[#5CF777]">一句話答案</p>
              <p className="mt-3 text-lg font-bold leading-relaxed md:text-2xl md:leading-relaxed">
                7-11 實體商品卡不能存進 OPENPOINT，但可以用 ZJ Card 放進手機。打開 gift.jzc.tw，掃描卡片背面的條碼就會存好。
              </p>
              <p className="mt-3 leading-relaxed text-slate-300">結帳時放大條碼給店員刷。ZJ Card 免費，也不用下載 App。</p>
              <p className="mt-4 flex items-start gap-2 text-sm font-bold leading-relaxed text-[#5CF777]">
                <Check size={18} strokeWidth={3} className="mt-0.5 shrink-0" aria-hidden="true" />
                實際在 7-11 門市試過，用手機條碼結帳成功。
              </p>
              <LoginButton variant="light" className="mt-6 w-full sm:w-auto" />
            </div>

            {/* 保留實體卡 */}
            <div role="note" className="mt-4 flex gap-4 rounded-[2rem] bg-amber-100 p-6 text-amber-950 md:items-center md:px-10">
              <IdCard size={32} className="shrink-0 text-amber-700" aria-hidden="true" />
              <div>
                <p className="text-lg font-black"><span className="inline-block">存進手機後，</span><span className="inline-block">實體商品卡先不要丟</span></p>
                <p className="mt-1 text-pretty leading-relaxed">
                  請留到餘額用完，也確定不用退貨為止。退貨和換卡都需要實體卡，門市刷不了手機條碼時也能拿出來用。
                </p>
              </div>
            </div>

            {/* 目錄 */}
            <nav aria-label="本頁目錄" className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0 [&::-webkit-scrollbar]:hidden">
              {TOC.map((x) => (
                <a key={x.id} href={`#${x.id}`} className="shrink-0 rounded-full bg-white px-4 py-3 text-sm font-black text-slate-600 ring-1 ring-slate-200 hover:text-slate-900">
                  {x.t}
                </a>
              ))}
            </nav>
            </div>
          </div>

          {/* 三種卡 */}
          <section id="openpoint" aria-labelledby="openpoint-h" className="scroll-mt-20 px-4 py-14 md:px-6 md:py-20">
            <div className="mx-auto max-w-5xl">
              <h2 id="openpoint-h" className={H2}>可以存進 OPENPOINT 嗎？</h2>
              <p className="mt-3 text-slate-600 md:text-lg">要看你拿到的是哪一種。名字很像，用法不一樣。</p>
              <ul className="mt-8 grid gap-4 md:grid-cols-3">
                {KINDS.map(({ icon: Icon, name, look, ok, use, mine }) => (
                  <li key={name} className={`rounded-[2rem] bg-white p-6 ${mine ? "ring-2 ring-[#34DA4F]" : "ring-1 ring-slate-100"}`}>
                    <div className="flex items-center gap-4">
                      <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${mine ? "bg-orange-50 text-orange-500" : "bg-slate-100 text-slate-500"}`}>
                        <Icon size={28} aria-hidden="true" />
                      </span>
                      <div>
                        <h3 className="text-lg font-black">{name}</h3>
                        <p className="text-sm text-slate-500">{look}</p>
                      </div>
                    </div>
                    <p className={`mt-5 flex items-center gap-2 font-black ${ok ? "text-[#0B8F22]" : "text-rose-600"}`}>
                      {ok ? <Check size={20} strokeWidth={3} aria-hidden="true" /> : <X size={20} strokeWidth={3} aria-hidden="true" />}
                      {ok ? "可以存進 OPENPOINT" : "不能存進 OPENPOINT"}
                    </p>
                    <p className="mt-2 text-pretty leading-relaxed text-slate-600">{use}</p>
                  </li>
                ))}
              </ul>
              <p className="mt-5 text-sm leading-relaxed text-slate-500">
                實體商品卡的結果為 2026 年 12 月確認。如果你拿到的是數位商品禮券，直接用 OPENPOINT 就好，不需要 ZJ Card。
              </p>
            </div>
          </section>

          {/* 步驟 */}
          <section id="steps" aria-labelledby="steps-h" className="scroll-mt-16 bg-white px-4 py-14 md:px-6 md:py-20">
            <div className="mx-auto max-w-3xl">
              <h2 id="steps-h" className={H2}>4 個步驟，把商品卡存進手機</h2>
              <ol className="relative mt-10 space-y-10">
                {STEPS.map(({ icon: Icon, name, text }, i) => (
                  <li key={name} className="relative flex gap-5">
                    {i < STEPS.length - 1 && <span className="absolute -bottom-10 left-7 top-14 w-1 -translate-x-1/2 bg-[#34DA4F]/30" aria-hidden="true" />}
                    <span className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-[#5CF777]">
                      <Icon size={26} aria-hidden="true" />
                      <span className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#34DA4F] text-xs font-black text-slate-900">{i + 1}</span>
                    </span>
                    <div className="flex-1 md:flex md:items-center md:justify-between md:gap-8">
                      <div>
                        <h3 className="text-xl font-black">{name}</h3>
                        <p className="mt-1.5 text-pretty leading-relaxed text-slate-600">{text}</p>
                      </div>
                      <div className="mt-4 flex shrink-0 md:mt-0 md:w-40 md:justify-end" aria-hidden="true" data-nosnippet>
                        <StepArt i={i} />
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
              <p className="mt-10 flex gap-3 rounded-3xl bg-[#34DA4F]/10 p-5 leading-relaxed text-slate-700">
                <Pencil size={20} className="mt-1 shrink-0 text-[#0B8F22]" aria-hidden="true" />
                刷完看一下交易明細上的餘額，再點卡片上的金額改成新的數字。
              </p>
            </div>
          </section>

          {/* 餘額 */}
          <section id="balance" aria-labelledby="balance-h" className="scroll-mt-16 px-4 py-14 md:px-6 md:py-20">
            <div className="mx-auto max-w-5xl">
              <h2 id="balance-h" className={H2}>餘額怎麼查？</h2>
              <p className="mt-3 max-w-2xl leading-relaxed text-slate-600 md:text-lg">
                ZJ Card 不會連線查詢官方餘額，顯示的是你自己輸入的數字。要核對實際餘額，有三個方法：
              </p>
              <ul className="mt-8 divide-y divide-slate-100 rounded-[2rem] bg-white px-6 ring-1 ring-slate-100 md:grid md:grid-cols-3 md:divide-x md:divide-y-0 md:px-0">
                {BALANCE.map(({ icon: Icon, t, d, tel }) => (
                  <li key={t} className="flex items-start gap-4 py-6 md:flex-col md:p-8">
                    <Icon size={28} className="mt-0.5 shrink-0 text-[#0EBE2C]" aria-hidden="true" />
                    <div>
                      <h3 className="text-lg font-black">{t}</h3>
                      <p className="mt-1 text-pretty leading-relaxed text-slate-600">{d}</p>
                      {tel && <a href={`tel:${tel.replace(/-/g, "")}`} className="inline-block py-2 text-xl font-black text-slate-900 underline decoration-[#34DA4F] decoration-2 underline-offset-4">{tel}</a>}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* 注意事項 */}
          <section id="notes" aria-labelledby="notes-h" className="scroll-mt-16 bg-white px-4 py-14 md:px-6 md:py-20">
            <div className="mx-auto max-w-5xl">
              <h2 id="notes-h" className={H2}>使用前要知道</h2>
              <div className="mt-8 grid gap-10 md:grid-cols-[1.4fr_1fr] md:gap-14">
                <ul className="space-y-7">
                  {NOTES.map(({ icon: Icon, t, d }) => (
                    <li key={t} className="flex gap-4">
                      <Icon size={24} className="mt-0.5 shrink-0 text-slate-400" aria-hidden="true" />
                      <div>
                        <h3 className="text-lg font-black">{t}</h3>
                        <p className="mt-1 text-pretty leading-relaxed text-slate-600">{d}</p>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="h-fit rounded-[2rem] bg-rose-50 p-6 md:p-8">
                  <h3 className="flex items-center gap-2 text-lg font-black text-rose-700">
                    <Ban size={22} aria-hidden="true" /> 這些東西不能買
                  </h3>
                  <ul className="mt-5 grid grid-cols-2 gap-3">
                    {CANNOT_BUY.map(({ icon: Icon, t }) => (
                      <li key={t} className="rounded-2xl bg-white p-4 text-center font-black text-slate-700">
                        <Icon size={28} className="mx-auto mb-2 text-rose-400" aria-hidden="true" />
                        {t}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <p className="mt-10 text-sm leading-relaxed text-slate-500">
                使用規則整理自{" "}
                <a href="https://www.7-11.com.tw/service/card.aspx" target="_blank" rel="noopener noreferrer" className="font-bold text-slate-700 underline underline-offset-4">7-11 商品卡官方頁</a>
                ，如有變動以 7-11 公告為準。
              </p>
            </div>
          </section>

          {/* 常見問題 */}
          <section id="faq" aria-labelledby="faq-h" className="scroll-mt-16 px-4 py-14 md:px-6 md:py-20">
            <div className="mx-auto max-w-3xl">
              <h2 id="faq-h" className={H2}>常見問題</h2>
              <div className="mt-8 space-y-3">
                {FAQ.map((f, i) => (
                  <details key={f.q} open={i === 0} className="group rounded-3xl border border-slate-100 bg-white p-5 open:shadow-md md:p-6">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
                      <h3 className="font-black">{f.q}</h3>
                      <ChevronDown size={20} className="shrink-0 text-slate-400 transition-transform group-open:rotate-180" aria-hidden="true" />
                    </summary>
                    <p className="mt-3 text-pretty leading-relaxed text-slate-600">{f.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>

          {/* 免責聲明 */}
          <section aria-labelledby="disclaimer-h" className="px-4 pb-14 md:px-6 md:pb-20">
            <div className="mx-auto max-w-3xl rounded-[2rem] bg-white p-6 ring-1 ring-slate-200 md:p-8">
              <h2 id="disclaimer-h" className="flex items-center gap-2 text-lg font-black">
                <ShieldAlert size={22} className="text-slate-500" aria-hidden="true" /> 免責聲明
              </h2>
              <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-600 marker:text-slate-300">
                {DISCLAIMER.map((d) => <li key={d}>{d}</li>)}
              </ul>
              <p className="mt-4 text-sm text-slate-600">
                完整條款請看<Link href="/privacy" className="font-bold text-slate-700 underline underline-offset-4">隱私權政策與使用者條款</Link>。
              </p>
            </div>
          </section>
        </article>

        {/* 結尾 */}
        <section id="final-cta" className="px-4 md:px-6">
          <div className="mx-auto flex max-w-5xl flex-col items-center gap-6 rounded-[2.5rem] bg-gradient-to-br from-[#5CF777] to-[#34DA4F] px-6 py-12 text-center md:py-14">
            <h2 className="text-[1.55rem] font-black leading-tight tracking-tight md:text-4xl">
              <span className="inline-block">把抽屜裡的</span>
              <span className="inline-block">商品卡掃進手機，</span>
              <br />
              下次去 7-11 就記得用
            </h2>
            <LoginButton className="w-full sm:w-auto" />
          </div>
        </section>

        <aside aria-labelledby="more" className="px-4 py-14 md:px-6 md:py-20">
          <div className="mx-auto max-w-5xl">
            <h2 id="more" className="mb-6 text-xl font-black">接著看</h2>
            <PostCard post={SHAREHOLDER_POST} />
          </div>
        </aside>
      </main>

      <SiteFooter />
      <MobileCTA showAfterId="hero" hideAtId="final-cta" />
    </div>
  );
}
