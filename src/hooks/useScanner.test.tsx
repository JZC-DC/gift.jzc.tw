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
  onHits: null as null | ((h: ZxingHit[]) => void),
  zxingFormats: null as string[] | null,
  zxingStopped: 0,
}));
vi.mock("@ericblade/quagga2", () => ({
  default: {
    init: async (cfg: any) => { mocks.quaggaConfig = cfg; mocks.quaggaInit++; },
    start: () => {},
    stop: async () => {},
    onDetected: () => {},
    offDetected: () => {},
  },
}));
vi.mock("@/lib/zxingCamera", () => ({
  startZxingCamera: async (_el: HTMLElement, formats: string[], onHits: (h: ZxingHit[]) => void) => {
    mocks.zxingFormats = formats;
    mocks.onHits = onHits;
    return { stop: () => { mocks.zxingStopped++; } };
  },
}));

// 假號碼，格式與全家禮物卡相同
const CARD = "E123456789012345";
const PIN = "E987654321098765";
const at = (text: string, y: number): ZxingHit => ({
  text,
  position: { topLeft: { x: 100, y }, topRight: { x: 900, y }, bottomRight: { x: 900, y: y + 80 }, bottomLeft: { x: 100, y: y + 80 } },
});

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

  it("全家使用 zxing 讀 Code 39，不啟動 Quagga", async () => {
    env = await mount("全家");
    expect(mocks.zxingFormats).toEqual(["Code39"]);
    expect(mocks.quaggaInit).toBe(0);
    expect(api.scanState).toBe("scanning-a");
  });

  it("全家只讀到一個條碼時不記錄，提示讓另一個入鏡", async () => {
    env = await mount("全家");
    await act(async () => { mocks.onHits!([at(CARD, 300)]); });
    expect(api.scanState).toBe("scanning-b");
    expect(api.data).toEqual({ primary: null, secondary: null });
  });

  it("全家兩個條碼都讀到才記錄，並分出卡號與密碼", async () => {
    env = await mount("全家");
    await act(async () => { mocks.onHits!([at(PIN, 600), at(CARD, 300)]); });
    expect(api.data).toEqual({ primary: CARD, secondary: PIN });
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
