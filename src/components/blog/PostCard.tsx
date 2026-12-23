import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { formatDate, type Post } from "@/lib/blog";
import { CardStack, CardToPhone } from "./CardArt";

/** 文章卡片：featured 為部落格首頁最上方的大卡 */
export default function PostCard({ post, featured = false }: { post: Post; featured?: boolean }) {
  const Art = post.cover === "card-stack" ? CardStack : CardToPhone;
  return (
    <article
      className={`group relative overflow-hidden rounded-[2rem] border border-slate-100 bg-white shadow-sm transition-all duration-300 md:hover:-translate-y-1 md:hover:shadow-xl ${
        featured ? "md:grid md:grid-cols-2" : "md:grid md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
      }`}
    >
      <div className={`flex items-center overflow-hidden px-6 pt-8 pb-6 ${post.cover === "card-stack" ? "bg-sky-50" : "bg-[#34DA4F]/10"}`}>
        <Art className={featured ? "" : "md:scale-90"} />
      </div>
      <div className="flex flex-col justify-center p-6 md:p-10">
        <p className="text-xs font-bold text-slate-500">
          <span className="font-black text-[#0B8F22]">{post.category}</span>
          <span className="mx-2" aria-hidden="true">·</span>
          <time dateTime={post.updated}>{formatDate(post.updated)}</time>
        </p>
        <h2 className={`mt-3 text-balance font-black leading-tight tracking-tight ${featured ? "text-[1.7rem] md:text-4xl" : "text-xl md:text-2xl"}`}>
          {/* 整張卡都能點 */}
          <Link href={post.path} className="after:absolute after:inset-0">{post.title}</Link>
        </h2>
        <p className="mt-3 leading-relaxed text-slate-600">{post.excerpt}</p>
        <p className="mt-5 inline-flex items-center gap-1.5 font-black text-[#0B8F22]" aria-hidden="true">
          閱讀教學 <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
        </p>
      </div>
    </article>
  );
}
