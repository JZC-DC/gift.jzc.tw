import { describe, it, expect, beforeEach } from "vitest";
import { cleanMerchantName } from "@/constants/merchants";
import { SCANNER_PROFILES, profileForMerchant } from "@/constants/scannerProfiles";
import { useCardStore, MERCHANTS_SYNC_ID } from "@/store/useCardStore";

describe("cleanMerchantName", () => {
  it("整理空白、移除 < > 並限制 20 字", () => {
    expect(cleanMerchantName("  星巴克  ")).toBe("星巴克");
    expect(cleanMerchantName("路易  莎")).toBe("路易 莎");
    expect(cleanMerchantName("<b>寶雅</b>")).toBe("b寶雅/b");
    expect(cleanMerchantName("a".repeat(30))).toBe("a".repeat(20));
  });
  it("空白名稱回傳 null", () => {
    expect(cleanMerchantName("   ")).toBeNull();
    expect(cleanMerchantName("<>")).toBeNull();
  });
  it("已知商家轉成代號", () => {
    expect(cleanMerchantName("FamilyMart")).toBe("全家");
    expect(cleanMerchantName("711")).toBe("7-11");
  });
});

describe("profileForMerchant", () => {
  it("7-11、全家使用專屬規則，其他商家用通用模式", () => {
    expect(profileForMerchant("7-11").id).toBe("7-11");
    expect(profileForMerchant("全家").id).toBe("全家");
    expect(profileForMerchant("星巴克").id).toBe("Generic");
  });
  it("全家卡號需為 10 碼以上英數字", () => {
    const p = SCANNER_PROFILES["全家"];
    expect(p.primaryValidator("1234567890123456")).toBe(true);
    expect(p.primaryValidator("FM12345678")).toBe(true);
    expect(p.primaryValidator("123456789")).toBe(false);
    expect(p.primaryValidator("12345-67890")).toBe(false);
    expect(p.secondaryValidator("1234", "FM12345678")).toBe(true);
    expect(p.secondaryValidator("FM12345678", "FM12345678")).toBe(false);
  });
});

describe("createCustomMerchant", () => {
  beforeEach(() => useCardStore.setState({ customMerchants: [], syncQueue: [] }));

  it("新增商家並排入雲端同步", () => {
    expect(useCardStore.getState().createCustomMerchant(" 星巴克 ")).toBe("星巴克");
    const { customMerchants, syncQueue } = useCardStore.getState();
    expect(customMerchants).toEqual(["星巴克"]);
    expect(syncQueue).toEqual([MERCHANTS_SYNC_ID]);
  });
  it("重複或內建商家不會再新增", () => {
    const { createCustomMerchant } = useCardStore.getState();
    createCustomMerchant("星巴克");
    expect(createCustomMerchant("星巴克")).toBe("星巴克");
    expect(createCustomMerchant("FamilyMart")).toBe("全家");
    expect(createCustomMerchant("7-Eleven")).toBe("7-11");
    expect(useCardStore.getState().customMerchants).toEqual(["星巴克"]);
  });
  it("空白名稱回傳 null", () => {
    expect(useCardStore.getState().createCustomMerchant("  ")).toBeNull();
    expect(useCardStore.getState().customMerchants).toEqual([]);
  });
});
