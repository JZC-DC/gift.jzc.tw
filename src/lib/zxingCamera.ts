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
    modulePromise = import("zxing-wasm/reader").then(async (m) => {
      m.prepareZXingModule({
        overrides: { locateFile: (path: string, prefix: string) => (path.endsWith(".wasm") ? "/zxing_reader.wasm" : prefix + path) },
        fireImmediately: true,
      });
      return m;
    });
  }
  return modulePromise;
}

export interface ZxingCamera {
  stop: () => void;
}

const SCAN_INTERVAL_MS = 120;

export async function startZxingCamera(
  container: HTMLElement,
  formats: string[],
  onHits: (hits: ZxingHit[]) => void,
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
  try {
    const caps = (track?.getCapabilities?.() ?? {}) as MediaTrackCapabilities & { zoom?: { min: number; max: number } };
    if (caps.zoom && caps.zoom.max >= 1.5) {
      await track.applyConstraints({ advanced: [{ zoom: Math.min(2, caps.zoom.max) } as MediaTrackConstraintSet] });
    }
  } catch {}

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

  const tick = async () => {
    if (stopped) return;
    try {
      const w = video.videoWidth;
      const h = video.videoHeight;
      if (ctx && w > 0 && h > 0) {
        if (canvas.width !== w) canvas.width = w;
        if (canvas.height !== h) canvas.height = h;
        ctx.drawImage(video, 0, 0, w, h);
        const results = await reader.readBarcodesFromImageData(ctx.getImageData(0, 0, w, h), {
          formats: formats as any,
          tryHarder: true,
          maxNumberOfSymbols: 4,
        });
        if (!stopped) {
          onHits(results.filter((r) => r.isValid).map((r) => ({ text: r.text, position: r.position })));
        }
      }
    } catch (e) {
      console.error("[Scanner] zxing 讀取失敗:", e);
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
