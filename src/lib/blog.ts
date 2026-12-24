import type { QA } from "@/lib/site";

/**
 * 部落格文章清單 (v2.42.0)
 * 新增文章：在 POSTS 最前面加一筆，並建立 src/app/blog/<slug>/page.tsx。
 * 部落格首頁、文章底部的延伸閱讀與 sitemap 都讀這份清單。
 */
export interface Post {
  /** 網址路徑 */
  path: string;
  title: string;
  /** 列表上的一句話介紹 */
  excerpt: string;
  category: string;
  published: string;
  updated: string;
  /** 列表封面圖樣 */
  cover: "card-to-phone" | "card-stack";
}

export const BLOG_PATH = "/blog";
export const BLOG_TITLE = "禮物卡使用教學";
export const BLOG_DESCRIPTION =
  "7-11 商品卡、全家禮物卡怎麼用、餘額怎麼查、怎麼放進手機？ZJ Card 部落格用圖解把超商禮物卡的常見問題講清楚。";

export const GIFT_CARD_711: Post = {
  path: "/blog/7-11-gift-card",
  title: "7-11 商品卡，怎麼放進手機？",
  excerpt: "實體商品卡不能存進 OPENPOINT。4 個步驟，把它變成手機裡的條碼。",
  category: "7-11 商品卡",
  published: "2026-12-23",
  updated: "2026-12-24",
  cover: "card-to-phone",
};

export const SHAREHOLDER_POST: Post = {
  path: "/shareholder-gift-cards",
  title: "股東紀念品禮物卡，怎麼轉成雲端版本？",
  excerpt: "零股領到一疊超商卡？6 個步驟一次掃完，自動加總餘額。",
  category: "股東紀念品",
  published: "2026-12-01",
  updated: "2026-12-01",
  cover: "card-stack",
};

export const POSTS: Post[] = [GIFT_CARD_711, SHAREHOLDER_POST];

export const formatDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `${y} 年 ${m} 月 ${d} 日`;
};

/** 7-11 商品卡教學：常見問題 (畫面與 FAQPage 結構化資料共用) */
export const GIFT_CARD_711_FAQ: QA[] = [
  {
    q: "商品卡和禮物卡是同一種東西嗎？",
    a: "7-11 官方的名稱是「商品卡」，很多人習慣叫它「禮物卡」。ZJ Card 裡選「7-11」就可以。",
  },
  {
    q: "存進 ZJ Card 後，實體卡還能用嗎？",
    a: "可以。ZJ Card 只是記下條碼，不會轉走餘額，也不會讓實體卡失效。兩邊用的是同一筆餘額，用實體卡消費後，記得回來改金額。",
  },
  {
    q: "存進手機後，實體卡可以丟掉嗎？",
    a: "先不要丟。請留到餘額用完，也確定不用退貨為止。退貨和換卡都需要實體卡，門市刷不了手機條碼時也能拿出來用。",
  },
  {
    q: "直接拍照存在相簿不行嗎？",
    a: "拍照可以當備份。卡片一多，照片不會告訴你哪張還有錢，也不會加總。ZJ Card 會重新產生清楚的條碼，並顯示總張數和總餘額。",
  },
  {
    q: "ZJ Card 的開發者看得到我的卡號嗎？",
    a: "看不到。資料先在你的手機上加密，再存進你自己的 Google Drive。ZJ Card 沒有存放卡片的資料庫。",
  },
];
