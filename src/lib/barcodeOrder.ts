/**
 * 同一畫面掃到兩個格式相同的條碼時，判斷哪一個是卡號 (v2.37.1)
 *
 * 全家禮物卡背面有上下兩個格式相同的條碼，上面那個 (下方印有卡號文字) 才是卡號。
 * 不能只看螢幕上的上下，因為卡片可能倒著或側著拿；這裡依條碼的讀取方向推算卡片的「上方」：
 * 讀取方向逆時針轉 90 度就是卡片的上方，沿著上方位置較高的條碼就是卡號。
 */

export interface DetectedLine {
  /** Quagga 回傳的掃描線端點 */
  line: { x: number; y: number }[];
  /** Quagga codeResult.direction：1 為正向讀取，-1 為反向 */
  direction?: number;
}

/**
 * 條碼沿卡片「上方」的位置 (數值越大越上面)。
 * Quagga 的掃描線端點順序是固定的 (陡的線由上往下、平的線由左往右)，再乘上 direction 才是真正的讀取方向。
 */
export function upwardPosition({ line, direction }: DetectedLine): number | null {
  if (!line || line.length < 2) return null;
  const [p0, p1] = line;
  let dx = p1.x - p0.x;
  let dy = p1.y - p0.y;
  const steep = Math.abs(dy) > Math.abs(dx);
  if ((steep && dy < 0) || (!steep && dx < 0)) { dx = -dx; dy = -dy; }
  const dir = direction === -1 ? -1 : 1;
  dx *= dir; dy *= dir;
  // 螢幕座標 y 向下：讀取方向 (dx, dy) 逆時針轉 90 度為 (dy, -dx)
  const cx = (p0.x + p1.x) / 2;
  const cy = (p0.y + p1.y) / 2;
  return cx * dy - cy * dx;
}

/** 依卡片方向排序兩個條碼，回傳 [卡號, 密碼]；無法判斷時回傳 null */
export function orderByCardPosition<T extends DetectedLine>(a: T, b: T): [T, T] | null {
  const pa = upwardPosition(a);
  const pb = upwardPosition(b);
  if (pa === null || pb === null || pa === pb) return null;
  return pa > pb ? [a, b] : [b, a];
}
