/**
 * ZJ Card 掃描器特徵檔 (Scanner Profiles)
 * 用於定義不同商家的條碼格式與識別邏輯
 */

export interface ScannerProfile {
  id: string;
  name: string;
  readers: string[];
  isDualModeDefault: boolean;
  // 卡號判定規則
  primaryValidator: (text: string) => boolean;
  // 密碼判定規則
  secondaryValidator: (text: string, primary: string) => boolean;
  vibrationPattern: number | number[];
  /**
   * v2.37.1 全家專用：卡號與密碼格式相同，同一畫面掃到兩個時依卡片方向判斷卡號，
   * 並在掃描結果沒有可信度欄位時視為可信 (由嚴格的格式驗證把關)。其他商家不啟用，掃描行為維持原樣。
   */
  sameFormatPair?: boolean;
  /** v2.37.2 全家專用：相機用較高解析度、定位不縮小取樣，讓細長的 Code 39 讀得出來 */
  highResolution?: boolean;
}

const FAMILYMART_CODE = /^[A-Z]\d{15}$/;

export const SCANNER_PROFILES: Record<string, ScannerProfile> = {
  "7-11": {
    id: "7-11",
    name: "7-11 商品卡",
    readers: ["code_128_reader"],
    isDualModeDefault: true,
    // 7-11 卡號固定為 16 位純數字
    primaryValidator: (text) => text.length === 16 && /^\d+$/.test(text),
    // 密碼只要不是卡號本人即可 (通常也是純數字或包含英文)
    secondaryValidator: (text, primary) => text !== primary && text.length >= 4,
    vibrationPattern: [60, 100, 60],
  },
  // v2.37.1 全家禮物卡：背面上下兩個 Code 39 條碼，格式都是「1 個英文字母 + 15 位數字」。
  // 上面的是卡號 (下方印的卡號去掉 - 就是條碼內容)，下面的是密碼，兩者格式相同，
  // 同一畫面掃到兩個時依卡片方向判斷 (見 lib/barcodeOrder.ts)。
  "全家": {
    id: "全家",
    name: "全家禮物卡",
    readers: ["code_39_reader"],
    isDualModeDefault: true,
    sameFormatPair: true,
    highResolution: true,
    primaryValidator: (text) => FAMILYMART_CODE.test(text),
    secondaryValidator: (text, primary) => text !== primary && FAMILYMART_CODE.test(text),
    vibrationPattern: [60, 100, 60],
  },
  "Generic": {
    id: "Generic",
    name: "通用模式",
    readers: ["code_128_reader", "ean_reader", "upc_reader"],
    isDualModeDefault: false,
    // 通用模式：長度大於 5 即視為有效條碼
    primaryValidator: (text) => text.length >= 5,
    secondaryValidator: (text, primary) => text !== primary && text.length >= 4,
    vibrationPattern: 60,
  }
};

/** 依商家代號取得掃描設定檔：沒有專屬規則的商家 (含自訂商家) 一律用通用模式 */
export function profileForMerchant(merchant: string): ScannerProfile {
  return SCANNER_PROFILES[merchant] ?? SCANNER_PROFILES["Generic"];
}
