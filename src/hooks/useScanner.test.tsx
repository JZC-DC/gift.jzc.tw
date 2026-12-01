(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { useScanner } from "./useScanner";
import { SCANNER_PROFILES } from "@/constants/scannerProfiles";

// 模擬 Quagga：記下 onDetected 的處理函式與 init 設定
const quagga = vi.hoisted(() => ({
  handler: null as null | ((r: any) => void),
  config: null as any,
}));
vi.mock("@ericblade/quagga2", () => ({
  default: {
    init: async (cfg: any) => { quagga.config = cfg; },
    start: () => {},
    stop: async () => {},
    onDetected: (h: any) => { quagga.handler = h; },
    offDetected: () => {},
  },
}));

// 假號碼，格式與全家禮物卡相同
const CARD = "E123456789012345";
const PIN = "E987654321098765";
const hit = (code: string, y: number) => ({
  codeResult: { code, direction: 1 },
  line: [{ x: 100, y }, { x: 900, y }],
});

let api: ReturnType<typeof useScanner>;
function Harness({ id }: { id: string }) {
  api = useScanner("reader", SCANNER_PROFILES[id]);
  return null;
}

describe("useScanner (全家)", () => {
  let root: Root;
  let container: HTMLDivElement;

  beforeEach(async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root.render(<Harness id="全家" />); });
    await act(async () => {
      const p = api.startScanning();
      await vi.advanceTimersByTimeAsync(400);
      await p;
    });
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.useRealTimers();
  });

  it("全家使用高解析度、只讀 Code 39", () => {
    expect(quagga.config.decoder.readers).toEqual(["code_39_reader"]);
    expect(quagga.config.locator.halfSample).toBe(false);
    expect(quagga.config.inputStream.constraints.width.ideal).toBe(1920);
  });

  it("先掃到卡號，等待密碼時畫面同時有卡號與密碼，仍能記錄密碼", async () => {
    await act(async () => { quagga.handler!([hit(CARD, 300)]); });
    expect(api.scanState).toBe("scanning-b");
    await act(async () => { await vi.advanceTimersByTimeAsync(1600); });
    // 卡號排在第一個，原本只看第一個結果就會卡在等待密碼
    await act(async () => { quagga.handler!([hit(CARD, 300), hit(PIN, 600)]); });
    expect(api.data).toEqual({ primary: CARD, secondary: PIN });
    expect(api.scanState).toBe("success");
  });

  it("同一畫面同時掃到兩個時，依卡片方向分出卡號與密碼", async () => {
    await act(async () => { quagga.handler!([hit(PIN, 600), hit(CARD, 300)]); });
    expect(api.data).toEqual({ primary: CARD, secondary: PIN });
  });
});

describe("useScanner (7-11 設定不變)", () => {
  it("7-11 維持原本的解析度與定位設定", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const container = document.createElement("div");
    const root = createRoot(container);
    await act(async () => { root.render(<Harness id="7-11" />); });
    await act(async () => {
      const p = api.startScanning();
      await vi.advanceTimersByTimeAsync(400);
      await p;
    });
    expect(quagga.config.decoder.readers).toEqual(["code_128_reader"]);
    expect(quagga.config.locator).toEqual({ patchSize: "large", halfSample: true });
    expect(quagga.config.inputStream.constraints.width.ideal).toBe(1280);
    act(() => root.unmount());
    vi.useRealTimers();
  });
});
