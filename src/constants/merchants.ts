/**
 * 商家代號 (v2.36.0)
 * 卡片的 merchant 欄位一律存代號，避免「7-11」與「711」被當成兩家商家。
 * 之後新增商家時，在 MERCHANTS 加一筆即可。
 */

export interface Merchant {
  id: string;
  label: string;
  aliases: string[];
}

export const MERCHANTS: Merchant[] = [
  { id: "7-11", label: "7-11", aliases: ["711", "7-eleven", "7eleven", "7 eleven", "統一超商"] },
  { id: "全家", label: "全家", aliases: ["familymart", "family mart", "全家便利商店"] },
  { id: "萊爾富", label: "萊爾富", aliases: ["hi-life", "hilife", "hi life"] },
  { id: "OK", label: "OK", aliases: ["ok mart", "okmart", "ok超商"] },
];

const keyOf = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

/** 將任何寫法的商家名稱轉成固定代號；不認得的名稱原樣保留 (去頭尾空白) */
export function normalizeMerchant(name: string): string {
  const key = keyOf(name);
  const hit = MERCHANTS.find((m) => keyOf(m.id) === key || m.aliases.some((a) => keyOf(a) === key));
  return hit ? hit.id : name.trim();
}

export function merchantLabel(id: string): string {
  return MERCHANTS.find((m) => m.id === id)?.label ?? id;
}

/** 掃描頁內建的商家 (有專屬掃描規則)，依顯示順序 (v2.37.0) */
export const BUILTIN_SCAN_MERCHANTS = ["7-11", "全家"];

/** 掃描頁標示「即將開放」、暫時不能選的商家；重新開放時從這裡移除即可 (v2.43.2) */
export const COMING_SOON_SCAN_MERCHANTS = ["全家"];

/** 即將開放的商家，搶先測試名單內的帳號可以先用 (v2.44.0，名單見 lib/earlyAccess.ts) */
export function scanMerchantState(id: string, earlyAccess: boolean): "open" | "testing" | "soon" {
  if (!COMING_SOON_SCAN_MERCHANTS.includes(id)) return "open";
  return earlyAccess ? "testing" : "soon";
}

export const MAX_MERCHANT_NAME = 20;

/**
 * 整理使用者輸入的商家名稱 (v2.37.0)：去頭尾空白、合併連續空白、移除 < >、限制長度，
 * 並轉成固定代號。空字串回傳 null。
 */
export function cleanMerchantName(input: string): string | null {
  const s = input.replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, MAX_MERCHANT_NAME).trim();
  return s ? normalizeMerchant(s) : null;
}
