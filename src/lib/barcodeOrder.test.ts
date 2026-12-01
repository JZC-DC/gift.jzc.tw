import { describe, it, expect } from "vitest";
import { pickCardAndPin, orderByCardPosition, type ZxingHit } from "./barcodeOrder";

// 假號碼：上方 (卡號) 與下方 (密碼)，格式與全家禮物卡相同
const CARD = "E111111111111111";
const PIN = "E999999999999999";
const valid = (t: string) => /^[A-Z]\d{15}$/.test(t);

type Quad = [number, number][];
const hit = (text: string, [tl, tr, br, bl]: Quad): ZxingHit => ({
  text,
  position: {
    topLeft: { x: tl[0], y: tl[1] }, topRight: { x: tr[0], y: tr[1] },
    bottomRight: { x: br[0], y: br[1] }, bottomLeft: { x: bl[0], y: bl[1] },
  },
});

// 合成卡片旋轉不同角度後，zxing 實際回傳的位置
const cases: { deg: number; card: Quad; pin: Quad }[] = [
  { deg: 0, card: [[480, 316], [1436, 316], [1436, 487], [480, 487]], pin: [[480, 592], [1436, 592], [1436, 764], [480, 764]] },
  { deg: 5, card: [[494, 358], [1454, 358], [1446, 446], [486, 446]], pin: [[470, 633], [1429, 633], [1422, 720], [462, 720]] },
  { deg: 90, card: [[1182, 60], [1182, 1016], [1013, 1016], [1013, 60]], pin: [[907, 60], [907, 1016], [735, 1016], [735, 60]] },
  { deg: 175, card: [[1449, 633], [490, 633], [497, 720], [1457, 720]], pin: [[1425, 358], [465, 358], [473, 446], [1433, 446]] },
  { deg: 180, card: [[1439, 592], [483, 592], [483, 764], [1439, 764]], pin: [[1439, 316], [483, 316], [483, 487], [1439, 487]] },
  { deg: 270, card: [[907, 1019], [907, 63], [735, 63], [735, 1019]], pin: [[1182, 1019], [1182, 63], [1013, 63], [1013, 1019]] },
  { deg: 355, card: [[462, 358], [1422, 358], [1429, 446], [470, 446]], pin: [[486, 633], [1446, 633], [1453, 722], [494, 722]] },
];

describe("pickCardAndPin", () => {
  it.each(cases)("卡片旋轉 $deg 度時，上方的是卡號、下方的是密碼", ({ card, pin }) => {
    expect(pickCardAndPin([hit(CARD, card), hit(PIN, pin)], valid)).toEqual({ card: CARD, pin: PIN });
    expect(pickCardAndPin([hit(PIN, pin), hit(CARD, card)], valid)).toEqual({ card: CARD, pin: PIN });
  });

  it("只讀到一個條碼時不記錄", () => {
    expect(pickCardAndPin([hit(CARD, cases[0].card)], valid)).toBeNull();
    expect(pickCardAndPin([hit(CARD, cases[0].card), hit(CARD, cases[0].card)], valid)).toBeNull();
  });

  it("格式不對的條碼不算", () => {
    expect(pickCardAndPin([hit(CARD, cases[0].card), hit("12345", cases[0].pin)], valid)).toBeNull();
  });
});

describe("orderByCardPosition (Quagga)", () => {
  const ln = (y: number, dir = 1) => ({ line: [{ x: 100, y }, { x: 900, y }], direction: dir });
  it("正拿：上面的是卡號", () => {
    const [card] = orderByCardPosition({ ...ln(300), id: "card" }, { ...ln(600), id: "pin" })!;
    expect(card.id).toBe("card");
  });
  it("倒拿 (反向讀取)：畫面下面的才是卡號", () => {
    const [card] = orderByCardPosition({ ...ln(300, -1), id: "pin" }, { ...ln(600, -1), id: "card" })!;
    expect(card.id).toBe("card");
  });
});
