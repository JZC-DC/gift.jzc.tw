/**
 * v2.37.3 全家禮物卡專用的掃描引擎 (zxing-wasm)
 *
 * Quagga 對全家又長又細的 Code 39 條碼讀取率很低，常常只讀到上下兩個條碼的其中一個。
 * 這裡改用 zxing：自己開相機、每隔一小段時間把整張畫面交給 zxing，一次讀出畫面中所有條碼與位置。
 * wasm 檔放在本站 /zxing_reader.wasm，不從外部 CDN 下載 (符合 CSP)。
 */
import type { ZxingHit } from "./barcodeOrder";

type ReaderModule = typeof import("zxing-wasm/reader");

let modulePromise: Promise<ReaderModule> | null = null;

async function loadReader(): Promise<ReaderModule> {
  if (!modulePromise) {
    modulePromise = import("zxing-wasm/reader")
      .then(async (m) => {
        // v2.37.4 等 wasm 真的載入完成；失敗就直接報錯，不再每一幀默默失敗
        await m.prepareZXingModule({
          overrides: { locateFile: (path: string, prefix: string) => (path.endsWith(".wasm") ? "/zxing_reader.wasm" : prefix + path) },
          fireImmediately: true,
        });
        return m;
      })
      .catch((e) => {
        modulePromise = null;
        throw new Error(`掃描引擎載入失敗: ${e?.message ?? e}`);
      });
  }
  return modulePromise;
}

export interface ZxingCamera {
  stop: () => void;
}

/** v2.37.4 掃描除錯資訊：相機實際狀態與 zxing 每一幀讀到的東西 (條碼內容只顯示遮罩後的樣式) */
export interface ZxingDebug {
  camera: string;
  zoom: string;
  frames: number;
  msPerFrame: number;
  lastSeen: string[];
  bestPair: number;
  error: string | null;
}

/** 只顯示格式、長度與首字，例如 Code39 E•••• (16)，避免截圖外流卡號 */
export function maskCode(format: string, text: string): string {
  return `${format} ${text.slice(0, 1)}•••• (${text.length})`;
}

// 除錯模式額外辨識其他一維條碼，確認是不是格式不符
const DEBUG_EXTRA_FORMATS = ["AllLinear"];

const SCAN_INTERVAL_MS = 120;

export async function startZxingCamera(
  container: HTMLElement,
  formats: string[],
  onHits: (hits: ZxingHit[]) => void,
  onDebug?: (d: ZxingDebug) => void,
): Promise<ZxingCamera> {
  const reader = await loadReader();
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      facingMode: "environment",
      width: { ideal: 1920 },
      height: { ideal: 1080 },
      // 支援的裝置會持續自動對焦
      advanced: [{ focusMode: "continuous" } as MediaTrackConstraintSet],
    },
  });

  // iPhone 主鏡頭最近只能對焦到約 20 公分，卡片拿太近會糊掉；
  // 支援變焦的裝置放大 2 倍，讓卡片保持在能對焦的距離時條碼仍夠大
  const track = stream.getVideoTracks()[0];
  let zoomInfo = "不支援";
  try {
    const caps = (track?.getCapabilities?.() ?? {}) as MediaTrackCapabilities & { zoom?: { min: number; max: number } };
    if (caps.zoom) {
      zoomInfo = `可 ${caps.zoom.min}–${caps.zoom.max}`;
      if (caps.zoom.max >= 1.5) {
        await track.applyConstraints({ advanced: [{ zoom: Math.min(2, caps.zoom.max) } as MediaTrackConstraintSet] });
      }
      const cur = (track.getSettings() as MediaTrackSettings & { zoom?: number }).zoom;
      if (cur !== undefined) zoomInfo += `，目前 ${cur}`;
    }
  } catch (e: any) {
    zoomInfo += `，設定失敗 ${e?.message ?? e}`;
  }

  const video = document.createElement("video");
  video.setAttribute("playsinline", "true");
  video.muted = true;
  video.autoplay = true;
  video.srcObject = stream;
  video.style.width = "100%";
  video.style.height = "100%";
  video.style.objectFit = "cover";
  container.innerHTML = "";
  container.appendChild(video);
  await video.play().catch(() => {});

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const readFormats = onDebug ? [...formats, ...DEBUG_EXTRA_FORMATS] : formats;
  const debug: ZxingDebug = { camera: "", zoom: zoomInfo, frames: 0, msPerFrame: 0, lastSeen: [], bestPair: 0, error: null };

  const tick = async () => {
    if (stopped) return;
    try {
      const w = video.videoWidth;
      const h = video.videoHeight;
      if (ctx && w > 0 && h > 0) {
        if (canvas.width !== w) canvas.width = w;
        if (canvas.height !== h) canvas.height = h;
        ctx.drawImage(video, 0, 0, w, h);
        const t0 = performance.now();
        const results = await reader.readBarcodesFromImageData(ctx.getImageData(0, 0, w, h), {
          formats: readFormats as any,
          tryHarder: true,
          maxNumberOfSymbols: 4,
        });
        const valid = results.filter((r) => r.isValid);
        if (onDebug) {
          debug.camera = `${w}×${h}`;
          debug.frames += 1;
          debug.msPerFrame = Math.round(performance.now() - t0);
          if (valid.length > 0) debug.lastSeen = valid.map((r) => maskCode(r.format, r.text));
          debug.bestPair = Math.max(debug.bestPair, valid.length);
          debug.error = null;
          onDebug({ ...debug });
        }
        if (!stopped) {
          onHits(valid.map((r) => ({ text: r.text, position: r.position })));
        }
      }
    } catch (e: any) {
      console.error("[Scanner] zxing 讀取失敗:", e);
      if (onDebug) onDebug({ ...debug, error: String(e?.message ?? e) });
    }
    if (!stopped) timer = setTimeout(tick, SCAN_INTERVAL_MS);
  };
  timer = setTimeout(tick, SCAN_INTERVAL_MS);

  return {
    stop: () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      stream.getTracks().forEach((t) => t.stop());
      video.srcObject = null;
      container.innerHTML = "";
    },
  };
}
