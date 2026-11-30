import { describe, it, expect } from "vitest";
import { orderByCardPosition, upwardPosition } from "./barcodeOrder";

// 以合成圖片 (上方條碼 "top"、下方條碼 "bottom") 旋轉不同角度後，Quagga 實際回傳的掃描線與方向
const cases: { deg: number; top: [number, number, number, number, number]; bottom: [number, number, number, number, number] }[] = [
  { deg: 0, top: [340, 550, 1060, 550, 1], bottom: [340, 850, 1060, 850, 1] },
  { deg: 30, top: [393, 336, 1198, 779, 1], bottom: [218, 582, 1066, 1045, 1] },
  { deg: 90, top: [850, 1060, 850, 340, 1], bottom: [550, 1060, 550, 340, 1] },
  { deg: 120, top: [638, 1205, 1059, 393, 1], bottom: [361, 1070, 800, 210, 1] },
  { deg: 150, top: [396, 1070, 1199, 621, -1], bottom: [214, 808, 1069, 359, -1] },
  { deg: 180, top: [340, 850, 1060, 850, -1], bottom: [340, 550, 1060, 550, -1] },
  { deg: 240, top: [372, 435, 780, 1191, -1], bottom: [579, 221, 1030, 1074, -1] },
  { deg: 270, top: [550, 1060, 550, 340, -1], bottom: [850, 1060, 850, 340, -1] },
  { deg: 300, top: [338, 1006, 767, 197, -1], bottom: [606, 1192, 1033, 327, -1] },
  { deg: 350, top: [212, 610, 1085, 474, 1], bottom: [325, 886, 1180, 746, 1] },
];

const toDetected = (name: string, [x0, y0, x1, y1, direction]: [number, number, number, number, number]) => ({
  name, direction, line: [{ x: x0, y: y0 }, { x: x1, y: y1 }],
});

describe("orderByCardPosition", () => {
  it.each(cases)("卡片旋轉 $deg 度時仍能找出上方的卡號條碼", ({ top, bottom }) => {
    const a = toDetected("top", top);
    const b = toDetected("bottom", bottom);
    expect(orderByCardPosition(a, b)?.map((x) => x.name)).toEqual(["top", "bottom"]);
    expect(orderByCardPosition(b, a)?.map((x) => x.name)).toEqual(["top", "bottom"]);
  });

  it("缺少掃描線時無法判斷", () => {
    expect(upwardPosition({ line: [] })).toBeNull();
    expect(orderByCardPosition({ ...toDetected("x", cases[0].top), line: [] }, toDetected("y", cases[0].top))).toBeNull();
  });
});
