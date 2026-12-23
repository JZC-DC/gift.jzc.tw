import type { Metadata } from "next";
import SiteHeader from "@/components/landing/SiteHeader";
import SiteFooter from "@/components/landing/SiteFooter";
import LoginButton from "@/components/landing/LoginButton";
import JsonLd from "@/components/landing/JsonLd";
import PostCard from "@/components/blog/PostCard";
import { BLOG_DESCRIPTION, BLOG_PATH, BLOG_TITLE, POSTS } from "@/lib/blog";
import { AUTHOR_URL, SITE_URL } from "@/lib/site";

const TITLE = `${BLOG_TITLE}｜ZJ Card 部落格`;
const OG_IMAGE = { url: "/opengraph-image.png", width: 1200, height: 630, alt: "ZJ Card 奇蹟卡：實體禮物卡一掃變成雲端卡包" };

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: BLOG_DESCRIPTION,
  alternates: { canonical: BLOG_PATH },
  openGraph: {
    title: TITLE,
    description: BLOG_DESCRIPTION,
    url: `${SITE_URL}${BLOG_PATH}`,
    type: "website",
    locale: "zh_TW",
    siteName: "ZJ Card 奇蹟卡",
    images: [OG_IMAGE],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: BLOG_DESCRIPTION, images: [OG_IMAGE] },
};

export default function BlogPage() {
  const [latest, ...rest] = POSTS;
  const ld = {
    "@context": "https://schema.org",
    "@type": "Blog",
    "@id": `${SITE_URL}${BLOG_PATH}#blog`,
    url: `${SITE_URL}${BLOG_PATH}`,
    name: TITLE,
    description: BLOG_DESCRIPTION,
    inLanguage: "zh-TW",
    publisher: { "@type": "Organization", name: "JZC Design", url: AUTHOR_URL },
    blogPost: POSTS.map((p) => ({
      "@type": "BlogPosting",
      headline: p.title,
      description: p.excerpt,
      url: `${SITE_URL}${p.path}`,
      datePublished: p.published,
      dateModified: p.updated,
    })),
  };

  return (
    <div className="flex min-h-[100dvh] flex-col bg-slate-50 text-slate-900">
      <JsonLd data={ld} />
      <SiteHeader />
      <main className="flex-1 overflow-x-hidden px-4 pb-20 pt-8 md:px-6 md:pt-16">
        <div className="mx-auto max-w-5xl">
          <h1 className="text-[2.4rem] font-black leading-[1.12] tracking-tight md:text-6xl">
            禮物卡
            <span className="text-[#0EBE2C]">使用教學</span>
          </h1>
          <p className="mt-4 max-w-xl leading-relaxed text-slate-600 md:text-lg">
            超商禮物卡怎麼用、餘額怎麼查、怎麼放進手機，一篇回答一個問題。
          </p>
          <div className="mt-8 space-y-5 md:mt-12 md:space-y-6">
            <PostCard post={latest} featured />
            {rest.map((p) => <PostCard key={p.path} post={p} />)}
          </div>
          <div className="mt-14 flex flex-col items-center gap-5 text-center">
            <p className="text-xl font-black">手上有禮物卡？現在就掃進手機</p>
            <LoginButton className="w-full sm:w-auto" />
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
