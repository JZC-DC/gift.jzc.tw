(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { useScanner } from "./useScanner";
import { SCANNER_PROFILES } from "@/constants/scannerProfiles";
import type { ZxingHit } from "@/lib/barcodeOrder";

const mocks = vi.hoisted(() => ({
  quaggaConfig: null as any,
  quaggaInit: 0,
  detected: null as null | ((r: any) => void),
  onHits: null as null | ((h: ZxingHit[]) => void),
  zxingFormats: null as string[] | null,
  zxingStopped: 0,
}));
vi.mock("@ericblade/quagga2", () => ({
  default: {
    init: async (cfg: any) => { mocks.quaggaConfig = cfg; mocks.quaggaInit++; },
    start: () => {},
    stop: async () => {},
    onDetected: (cb: (r: any) => void) => { mocks.detected = cb; },
    offDetected: () => {},
    onProcessed: () => {},
    offProcessed: () => {},
  },
}));
vi.mock("@/lib/zxingCamera", () => ({
  maskCode: (f: string, t: string) => `${f} ${t[0]}`,
  startZxingCamera: async (_el: HTMLElement, formats: string[], onHits: (h: ZxingHit[]) => void) => {
    mocks.zxingFormats = formats;
    mocks.onHits = onHits;
    return { stop: () => { mocks.zxingStopped++; } };
  },
}));

// 假號碼，格式與全家禮物卡相同；CARD 的最後一碼符合卡號檢查碼，PIN 不符合
const CARD = "E123456789012342";
const PIN = "E987654321098765";
const at = (text: string, y: number): ZxingHit => ({
  text,
  position: { topLeft: { x: 100, y }, topRight: { x: 900, y }, bottomRight: { x: 900, y: y + 80 }, bottomLeft: { x: 100, y: y + 80 } },
});

// Quagga2 的結果：沒有 confidence 欄位，line 是掃描線 (y 越小越上面)
const q = (code: string, y: number) => ({ codeResult: { code, format: "code_39" }, line: [{ x: 100, y }, { x: 900, y }] });

let api: ReturnType<typeof useScanner>;
function Harness({ id }: { id: string }) {
  api = useScanner("reader", SCANNER_PROFILES[id]);
  return null;
}

async function mount(id: string) {
  const container = document.createElement("div");
  const reader = document.createElement("div");
  reader.id = "reader";
  document.body.append(container, reader);
  const root = createRoot(container);
  await act(async () => { root.render(<Harness id={id} />); });
  await act(async () => {
    const p = api.startScanning();
    await vi.advanceTimersByTimeAsync(400);
    await p;
  });
  return { root, cleanup: () => { act(() => root.unmount()); container.remove(); reader.remove(); } };
}

describe("useScanner", () => {
  let env: { root: Root; cleanup: () => void };
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    mocks.quaggaInit = 0;
    mocks.onHits = null;
  });
  afterEach(() => {
    env?.cleanup();
    vi.useRealTimers();
  });

  it("全家跟 7-11 用同一個 Quagga 引擎與設定，只換成 Code 39", async () => {
    env = await mount("全家");
    expect(mocks.onHits).toBeNull();
    expect(mocks.quaggaConfig.decoder.readers).toEqual(["code_39_reader"]);
    expect(mocks.quaggaConfig.locator).toEqual({ patchSize: "large", halfSample: true });
    expect(mocks.quaggaConfig.inputStream.constraints.width.ideal).toBe(1280);
    expect(api.scanState).toBe("scanning-a");
  });

  it("全家先掃卡號、再掃密碼，兩個都到才記錄", async () => {
    env = await mount("全家");
    await act(async () => { mocks.detected!([q(CARD, 300)]); });
    expect(api.scanState).toBe("scanning-b");
    expect(api.data).toEqual({ primary: CARD, secondary: null });
    // 卡號條碼還在畫面裡，不會被當成密碼
    await act(async () => { await vi.advanceTimersByTimeAsync(900); mocks.detected!([q(CARD, 300)]); });
    expect(api.scanState).toBe("scanning-b");
    await act(async () => { mocks.detected!([q(CARD, 300), q(PIN, 600)]); });
    expect(api.data).toEqual({ primary: CARD, secondary: PIN });
    expect(api.scanState).toBe("success");
  });

  it("全家先單獨掃到密碼，也不會把密碼存成卡號", async () => {
    env = await mount("全家");
    await act(async () => { mocks.detected!([q(PIN, 600)]); });
    expect(api.scanState).toBe("scanning-b");
    await act(async () => { await vi.advanceTimersByTimeAsync(900); mocks.detected!([q(CARD, 300)]); });
    expect(api.data).toEqual({ primary: CARD, secondary: PIN });
    expect(api.scanState).toBe("success");
  });

  it("全家同一畫面讀到兩個時，不管位置都用檢查碼分辨", async () => {
    env = await mount("全家");
    await act(async () => { mocks.detected!([q(PIN, 300), q(CARD, 600)]); });
    expect(api.data).toEqual({ primary: CARD, secondary: PIN });
  });

  it("全家畫面裡超過兩個條碼時先不記錄", async () => {
    env = await mount("全家");
    await act(async () => { mocks.detected!([q(CARD, 300), q(PIN, 600), q("E555555555555555", 900)]); });
    expect(api.scanState).toBe("scanning-a");
  });

  it("全家檢查碼分不出來時由使用者選，選之前不記錄也不再掃", async () => {
    env = await mount("全家");
    const OTHER = "E123456789012345"; // 也不符合檢查碼
    await act(async () => { mocks.detected!([q(PIN, 300), q(OTHER, 600)]); });
    expect(api.scanState).toBe("choose-card");
    await act(async () => { await vi.advanceTimersByTimeAsync(5000); mocks.detected!([q(CARD, 300), q(PIN, 600)]); });
    expect(api.scanState).toBe("choose-card");
    await act(async () => { api.chooseCard(OTHER); });
    expect(api.scanState).toBe("success");
    expect(api.data).toEqual({ primary: OTHER, secondary: PIN });
  });

  it("全家不能跳過密碼，格式不符的條碼不記錄", async () => {
    env = await mount("全家");
    await act(async () => { mocks.detected!([q("1234567890123456", 300)]); });
    expect(api.scanState).toBe("scanning-a");
    await act(async () => { mocks.detected!([q(CARD, 300)]); });
    await act(async () => { api.skipSecondary(); });
    expect(api.scanState).toBe("scanning-b");
    expect(api.data.secondary).toBeNull();
  });

  it("7-11 照原本的規則分辨：16 位數字是卡號，另一條是密碼", async () => {
    env = await mount("7-11");
    const hit = (code: string) => ({ codeResult: { code, format: "code_128", confidence: 0.9 } });
    await act(async () => { mocks.detected!([hit("87654321"), hit("1234567890123456")]); });
    expect(api.data).toEqual({ primary: "1234567890123456", secondary: "87654321" });
    expect(api.scanState).toBe("success");
  });

  it("7-11 維持原本的 Quagga 設定", async () => {
    env = await mount("7-11");
    expect(mocks.onHits).toBeNull();
    expect(mocks.quaggaConfig.decoder.readers).toEqual(["code_128_reader"]);
    expect(mocks.quaggaConfig.locator).toEqual({ patchSize: "large", halfSample: true });
    expect(mocks.quaggaConfig.inputStream.constraints.width.ideal).toBe(1280);
  });
});
