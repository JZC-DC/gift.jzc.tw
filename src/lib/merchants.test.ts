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
  it("全家卡號與密碼都是 1 個英文字母 + 15 位數字", () => {
    // 以下皆為格式相同的假號碼
    const p = SCANNER_PROFILES["全家"];
    expect(p.readers).toEqual(["code_39_reader"]);
    expect(p.isDualModeDefault).toBe(true);
    expect(p.primaryValidator("E123456789012345")).toBe(true);
    expect(p.primaryValidator("E12345678901234-5")).toBe(false);
    expect(p.primaryValidator("E12345678901234")).toBe(false);
    expect(p.primaryValidator("1234567890123456")).toBe(false);
    expect(p.primaryValidator("e123456789012345")).toBe(false);
    expect(p.secondaryValidator("E987654321098765", "E123456789012345")).toBe(true);
    expect(p.secondaryValidator("E123456789012345", "E123456789012345")).toBe(false);
    expect(p.secondaryValidator("12345", "E123456789012345")).toBe(false);
  });
});

describe("全家與 7-11 掃描規則互不影響", () => {
  it("7-11 維持原本規則與 Quagga 引擎", () => {
    const p = SCANNER_PROFILES["7-11"];
    expect(p.readers).toEqual(["code_128_reader"]);
    expect(p.engine).toBeUndefined();
    expect(p.primaryValidator("1234567890123456")).toBe(true);
    expect(p.primaryValidator("E123456789012345")).toBe(false);
  });
  it("全家跟 7-11 同一個引擎，只有全家要求兩個條碼都掃到", () => {
    expect(Object.values(SCANNER_PROFILES).filter((p) => p.engine === "zxing")).toEqual([]);
    const flagged = Object.values(SCANNER_PROFILES).filter((p) => p.requireBoth).map((p) => p.id);
    expect(flagged).toEqual(["全家"]);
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
