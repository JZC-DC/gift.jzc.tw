import { describe, it, expect } from "vitest";
import { activeMerchants, filterCards, summarize, parseBalance, ALL_MERCHANTS } from "./cardSummary";
import { normalizeMerchant } from "@/constants/merchants";

const card = (merchant: string, amount: number, deleted = false) => ({
  merchant, amount, deletedAt: deleted ? 1 : null,
});

describe("normalizeMerchant", () => {
  it("把各種寫法對應到同一個代號", () => {
    expect(normalizeMerchant("711")).toBe("7-11");
    expect(normalizeMerchant(" 7-Eleven ")).toBe("7-11");
    expect(normalizeMerchant("FamilyMart")).toBe("全家");
    expect(normalizeMerchant("Hi-Life")).toBe("萊爾富");
  });
  it("不認得的商家原樣保留", () => {
    expect(normalizeMerchant(" 星巴克 ")).toBe("星巴克");
  });
});

describe("activeMerchants / filterCards / summarize", () => {
  const cards = [card("7-11", 500), card("711", 100), card("全家", 300), card("全家", 999, true)];

  it("忽略垃圾桶內的卡片，並合併同商家不同寫法", () => {
    expect(activeMerchants(cards)).toEqual(["7-11", "全家"]);
  });
  it("依商家篩選並依金額排序", () => {
    expect(filterCards(cards, "7-11").map((c) => c.amount)).toEqual([100, 500]);
    expect(filterCards(cards, ALL_MERCHANTS).map((c) => c.amount)).toEqual([100, 300, 500]);
  });
  it("計算張數與餘額", () => {
    expect(summarize(filterCards(cards, ALL_MERCHANTS))).toEqual({ count: 3, total: 900 });
    expect(summarize(filterCards(cards, "全家"))).toEqual({ count: 1, total: 300 });
  });
});

describe("parseBalance", () => {
  it("接受整數與 0", () => {
    expect(parseBalance("380")).toBe(380);
    expect(parseBalance("$1,000")).toBe(1000);
    expect(parseBalance("0")).toBe(0);
  });
  it("拒絕無效輸入", () => {
    expect(parseBalance("")).toBeNull();
    expect(parseBalance("-5")).toBeNull();
    expect(parseBalance("12.5")).toBeNull();
    expect(parseBalance("abc")).toBeNull();
  });
});
