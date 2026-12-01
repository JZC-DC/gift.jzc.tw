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
   * v2.37.3 掃描引擎：預設 Quagga；全家改用 zxing (讀取 Code 39 的成功率較高)，
   * 並且同一畫面必須同時讀到卡號與密碼兩個條碼才記錄。
   */
  engine?: "zxing";
  /**
   * v2.37.5 全家：跟 7-11 用同一個引擎與流程，只換條碼規則；
   * 卡號與密碼兩個都要掃到才記錄 (不能跳過)，可以一次一個，也可以同時入鏡。
   */
  requireBoth?: boolean;
  /** zxing 要讀的條碼格式 */
  zxingFormats?: string[];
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
  // 依條碼的讀取方向判斷卡片上方，上面那個是卡號 (見 lib/barcodeOrder.ts)。
  "全家": {
    id: "全家",
    name: "全家禮物卡",
    readers: ["code_39_reader"],
    isDualModeDefault: true,
    // v2.37.5 依使用者要求改回跟 7-11 相同的掃描引擎 (Quagga) 與流程；?engine=zxing 可切回 zxing 比較
    requireBoth: true,
    zxingFormats: ["Code39"],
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
