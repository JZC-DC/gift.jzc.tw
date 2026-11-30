import { normalizeMerchant } from "@/constants/merchants";

interface SummaryCard {
  merchant: string;
  amount: number;
  deletedAt: number | null;
}

export const ALL_MERCHANTS = "全部";

/** 有效卡片中出現的商家，依張數多到少排序 */
export function activeMerchants(cards: SummaryCard[]): string[] {
  const counts = new Map<string, number>();
  cards.forEach((c) => {
    if (c.deletedAt !== null) return;
    const m = normalizeMerchant(c.merchant);
    counts.set(m, (counts.get(m) || 0) + 1);
  });
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([m]) => m);
}

/** 依商家篩選有效卡片 (ALL_MERCHANTS 代表全部)，依金額小到大排序 */
export function filterCards<T extends SummaryCard>(cards: T[], merchant: string): T[] {
  return cards
    .filter((c) => c.deletedAt === null)
    .filter((c) => merchant === ALL_MERCHANTS || normalizeMerchant(c.merchant) === merchant)
    .sort((a, b) => a.amount - b.amount);
}

export function summarize(cards: SummaryCard[]): { count: number; total: number } {
  return { count: cards.length, total: cards.reduce((sum, c) => sum + c.amount, 0) };
}

/** 解析使用者輸入的餘額：允許 0，拒絕負數、非數字與小數 */
export function parseBalance(input: string): number | null {
  const s = input.trim().replace(/[,$\s]/g, "");
  if (!/^\d+$/.test(s)) return null;
  const n = Number(s);
  return Number.isSafeInteger(n) ? n : null;
}
