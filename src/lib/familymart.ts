/**
 * 全家禮物卡的條碼 (v2.45.0)
 *
 * 卡號與密碼都是 Code 39、「1 個英文字母 + 15 位數字」，只看格式分不出來。
 * 實卡觀察到卡號的最後一碼是檢查碼，密碼則不是，所以用檢查碼分辨。
 * 這不是全家公開的規格，密碼也有約 1/10 的機率碰巧符合，因此一定要兩條一起判斷，
 * 分不出來時交給使用者對照卡片選。
 */

const FAMILYMART_CODE = /^E\d{15}$/;

/** 最後一碼是否符合卡號的檢查碼：E 當 5，連同 14 位數字由右往左輪流乘 3、乘 1，加總的個位數 */
export function hasCardCheckDigit(code: string): boolean {
  if (!FAMILYMART_CODE.test(code)) return false;
  const digits = [5, ...Array.from(code.slice(1, -1), Number)].reverse();
  const sum = digits.reduce((total, d, i) => total + d * (i % 2 === 0 ? 3 : 1), 0);
  return sum % 10 === Number(code.slice(-1));
}

/** 分出卡號與密碼；兩條都符合或都不符合時回傳 null */
export function splitCardAndPin(a: string, b: string): { card: string; pin: string } | null {
  const aIsCard = hasCardCheckDigit(a);
  if (aIsCard === hasCardCheckDigit(b)) return null;
  return aIsCard ? { card: a, pin: b } : { card: b, pin: a };
}

/** 顯示用的卡號與密碼：以前存反的卡只在顯示時對調，不改存檔資料；分不出來就照存檔的順序 */
export function displayCodes(barcode: string, secondary?: string | null): { card: string; pin: string | null } {
  if (!secondary) return { card: barcode, pin: null };
  return splitCardAndPin(barcode, secondary) ?? { card: barcode, pin: secondary };
}

/** 卡片上印的卡號寫法：最後一碼前有「-」 */
export function printedCardNumber(code: string): string {
  return FAMILYMART_CODE.test(code) ? `${code.slice(0, -1)}-${code.slice(-1)}` : code;
}
