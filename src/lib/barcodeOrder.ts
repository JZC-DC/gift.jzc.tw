/**
 * 同一畫面掃到兩個格式相同的條碼時，判斷哪一個是卡號 (v2.37.1)
 *
 * 全家禮物卡背面有上下兩個格式相同的條碼，上面那個 (下方印有卡號文字) 才是卡號。
 * 不能只看螢幕上的上下，因為卡片可能倒著或側著拿；這裡依條碼的讀取方向推算卡片的「上方」：
 * 讀取方向逆時針轉 90 度就是卡片的上方，沿著上方位置較高的條碼就是卡號。
 * (v2.37.3 起改用 zxing，它回傳的位置已依條碼方向校正。)
 */

/** 螢幕座標 y 向下：讀取方向 (dx, dy) 逆時針轉 90 度 (dy, -dx) 就是卡片上方，回傳中心點沿上方的位置 */
function projectUp(cx: number, cy: number, dx: number, dy: number): number {
  return cx * dy - cy * dx;
}

/** zxing 回傳的條碼位置：topLeft → topRight 就是讀取方向 (已依條碼方向校正) */
export interface ZxingPosition {
  topLeft: { x: number; y: number };
  topRight: { x: number; y: number };
  bottomLeft: { x: number; y: number };
  bottomRight: { x: number; y: number };
}

export interface ZxingHit {
  text: string;
  position: ZxingPosition;
}

/**
 * v2.37.3 全家：同一畫面讀到的條碼中，找出「卡號 (上) + 密碼 (下)」一組。
 * 只接受格式正確、內容不同的兩個條碼；不足兩個時回傳 null，不會只記錄其中一個。
 */
export function pickCardAndPin(hits: ZxingHit[], isValid: (text: string) => boolean): { card: string; pin: string } | null {
  const seen = new Map<string, ZxingHit>();
  hits.forEach((h) => { if (isValid(h.text) && !seen.has(h.text)) seen.set(h.text, h); });
  if (seen.size !== 2) return null;
  const [a, b] = Array.from(seen.values());
  const up = (h: ZxingHit) => {
    const { topLeft: tl, topRight: tr, bottomLeft: bl, bottomRight: br } = h.position;
    const cx = (tl.x + tr.x + bl.x + br.x) / 4;
    const cy = (tl.y + tr.y + bl.y + br.y) / 4;
    return projectUp(cx, cy, tr.x - tl.x, tr.y - tl.y);
  };
  const ua = up(a);
  const ub = up(b);
  if (ua === ub) return null;
  return ua > ub ? { card: a.text, pin: b.text } : { card: b.text, pin: a.text };
}

// v2.37.5 全家改回 Quagga 引擎：依 Quagga 掃描線與讀取方向判斷卡片上方 (同 v2.37.1)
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
