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
