import { describe, it, expect } from "vitest";
import { displayCodes, hasCardCheckDigit, printedCardNumber, splitCardAndPin } from "./familymart";

// 假號碼。CARD 的檢查碼手算：數字 5,1,2,3,4,5,6,7,8,9,0,1,2,3,4 由右往左乘 3、1 交替，加總 122，個位數 2
const CARD = "E123456789012342";
const PIN = "E987654321098765";

describe("全家卡號與密碼", () => {
  it("檢查碼符合的才是卡號，錯一碼就不符合", () => {
    expect(hasCardCheckDigit(CARD)).toBe(true);
    expect(hasCardCheckDigit("E123456789012345")).toBe(false);
    expect(hasCardCheckDigit("E123456789012354")).toBe(false);
    expect(hasCardCheckDigit(PIN)).toBe(false);
    expect(hasCardCheckDigit("1234567890123456")).toBe(false);
  });
  it("不論先後都分得出來，都符合或都不符合則不猜", () => {
    expect(splitCardAndPin(CARD, PIN)).toEqual({ card: CARD, pin: PIN });
    expect(splitCardAndPin(PIN, CARD)).toEqual({ card: CARD, pin: PIN });
    expect(splitCardAndPin(CARD, CARD)).toBeNull();
    expect(splitCardAndPin(PIN, "E123456789012345")).toBeNull();
  });
  it("存反的卡顯示時對調，分不出來或只有一條時照原樣", () => {
    expect(displayCodes(PIN, CARD)).toEqual({ card: CARD, pin: PIN });
    expect(displayCodes(PIN, "E123456789012345")).toEqual({ card: PIN, pin: "E123456789012345" });
    expect(displayCodes(PIN, null)).toEqual({ card: PIN, pin: null });
  });
  it("卡號照卡片的寫法顯示", () => {
    expect(printedCardNumber(CARD)).toBe("E12345678901234-2");
  });
});
