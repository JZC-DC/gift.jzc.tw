"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { ScannerProfile } from "@/constants/scannerProfiles";
import { pickCardAndPin, orderByCardPosition, type ZxingHit } from "@/lib/barcodeOrder";
import { startZxingCamera, maskCode, type ZxingCamera, type ZxingDebug } from "@/lib/zxingCamera";

export type ScanState = "idle" | "scanning-a" | "scanning-b" | "success" | "error" | "duplicate" | "loading" | "cooldown";

interface BarcodeData {
  primary: string | null;
  secondary: string | null;
}

export function useScanner(elementId: string, profile: ScannerProfile, debugMode = false) {
  const [scanState, setScanState] = useState<ScanState>("idle");
  const [data, setData] = useState<BarcodeData>({ primary: null, secondary: null });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDualMode, setIsDualMode] = useState(profile.isDualModeDefault);
  // v2.37.4 掃描除錯模式 (網址加 ?debug=1)：顯示相機實際讀到的內容
  const [debugInfo, setDebugInfo] = useState<ZxingDebug | null>(null);
  const debugModeRef = useRef(debugMode);
  debugModeRef.current = debugMode;
  const quaggaDebug = useRef<ZxingDebug>({ camera: "", zoom: "", frames: 0, msPerFrame: 0, lastSeen: [], bestPair: 0, error: null });
  
  const dataRef = useRef<BarcodeData>({ primary: null, secondary: null });
  const isInitializing = useRef(false);
  const isMounted = useRef(true);
  const isProcessing = useRef(false);
  const quaggaLibRef = useRef<any>(null);
  // v2.37.3 全家使用 zxing 掃描引擎
  const zxingRef = useRef<ZxingCamera | null>(null);

  const scanStateRef = useRef<ScanState>("idle");
  const isDualModeRef = useRef(profile.isDualModeDefault);
  const profileRef = useRef<ScannerProfile>(profile);

  // 同步 ref
  const setScanStateSync = useCallback((s: ScanState) => {
    scanStateRef.current = s;
    setScanState(s);
  }, []);

  const triggerVibrate = (pattern: number | number[]) => {
    if (typeof window !== "undefined" && typeof navigator !== "undefined" && navigator.vibrate) {
      navigator.vibrate(pattern);
    }
  };

  const getQuagga = useCallback(async () => {
    if (quaggaLibRef.current) return quaggaLibRef.current;
    if (typeof window === "undefined") return null;
    try {
      const M = await import("@ericblade/quagga2");
      quaggaLibRef.current = M.default;
      return M.default;
    } catch (e) {
      return null;
    }
  }, []);

  const stopScanning = useCallback(async () => {
    isProcessing.current = false;
    if (zxingRef.current) {
      zxingRef.current.stop();
      zxingRef.current = null;
      if (isMounted.current) setScanStateSync("idle");
      return;
    }
    const Quagga = quaggaLibRef.current;
    if (!Quagga) return;
    try {
      Quagga.offDetected();
      Quagga.offProcessed?.();
      await Quagga.stop();
      const container = document.getElementById(elementId);
      if (container) container.innerHTML = "";
    } catch (err) {}
    if (isMounted.current) setScanStateSync("idle");
  }, [elementId, setScanStateSync]);

  const resetData = useCallback(() => {
    dataRef.current = { primary: null, secondary: null };
    setData({ primary: null, secondary: null });
    setScanStateSync("scanning-a");
    isProcessing.current = false;
  }, [setScanStateSync]);

  const startCooldown = useCallback(() => {
    setScanStateSync("cooldown");
    setTimeout(() => {
      if (isMounted.current) {
        resetData();
      }
    }, 2500);
  }, [setScanStateSync, resetData]);

  // v2.37.5 全家 (Quagga)：Quagga2 的結果沒有 confidence，改以條碼規則把關。
  // 同一畫面讀到兩個 → 上面的是卡號；只讀到一個 → 先記住當卡號，等另一個 (密碼) 也讀到才記錄。
  const handleRequireBoth = (results: any[], profile: ScannerProfile) => {
    const seen: { code: string; y: number; line: { x: number; y: number }[]; direction?: number }[] = [];
    for (const r of results) {
      const code = r?.codeResult?.code;
      if (typeof code !== "string" || !profile.primaryValidator(code)) continue;
      if (seen.some((s) => s.code === code)) continue;
      const line = r.line as { x: number; y: number }[] | undefined;
      const y = line && line.length >= 2 ? (line[0].y + line[1].y) / 2 : 0;
      seen.push({ code, y, line: line ?? [], direction: r.codeResult.direction });
    }
    if (debugModeRef.current && seen.length > 0) {
      quaggaDebug.current.lastSeen = seen.map((s) => maskCode("Code39", s.code));
      quaggaDebug.current.bestPair = Math.max(quaggaDebug.current.bestPair, seen.length);
      setDebugInfo({ ...quaggaDebug.current });
    }
    if (seen.length === 0) return;

    const current = dataRef.current;
    let card: string | null = null;
    let pin: string | null = null;
    if (seen.length >= 2) {
      // 依讀取方向判斷卡片上方 (卡片倒拿也對)；判斷不出來才用畫面上下
      const [a, b] = orderByCardPosition(seen[0], seen[1]) ?? [...seen].sort((p, q) => p.y - q.y);
      card = a.code;
      pin = b.code;
    } else if (!current.primary) {
      isProcessing.current = true;
      triggerVibrate(60);
      dataRef.current = { primary: seen[0].code, secondary: null };
      setData({ ...dataRef.current });
      setScanStateSync("scanning-b");
      setTimeout(() => { if (isMounted.current) isProcessing.current = false; }, 800);
      return;
    } else if (profile.secondaryValidator(seen[0].code, current.primary)) {
      card = current.primary;
      pin = seen[0].code;
    }
    if (!card || !pin) return;
    isProcessing.current = true;
    triggerVibrate(profile.vibrationPattern);
    dataRef.current = { primary: card, secondary: pin };
    setData({ primary: card, secondary: pin });
    setScanStateSync("success");
    setTimeout(startCooldown, 50);
  };

  const handleDetected = useCallback((result: any) => {
    const currentScanState = scanStateRef.current;
    const currentIsDualMode = isDualModeRef.current;
    const currentProfile = profileRef.current;

    if (isProcessing.current || !isMounted.current) return;
    if (currentScanState === "cooldown" || currentScanState === "success") return;

    const results = Array.isArray(result) ? result : [result];
    if (results.length === 0) return;

    const currentData = dataRef.current;
    let foundPrimary: string | null = null;
    let foundSecondary: string | null = null;

    // v2.37.5 全家：跟 7-11 同一個引擎，只換條碼規則，卡號與密碼都要掃到才記錄
    if (currentProfile.requireBoth) {
      handleRequireBoth(results, currentProfile);
      return;
    }

    // v2.13.0 使用 Profile 進行動態識別
    for (const r of results) {
      if (r.codeResult.confidence < 0.6) continue;
      const text = r.codeResult.code as string;
      
      if (currentProfile.primaryValidator(text)) {
        foundPrimary = text;
      } else if (currentProfile.secondaryValidator(text, currentData.primary || "")) {
        foundSecondary = text;
      }
    }

    // 瞬發雙掃描 (如果 Profile 支援)
    if (currentIsDualMode && foundPrimary && foundSecondary && foundPrimary !== foundSecondary) {
      isProcessing.current = true;
      triggerVibrate(currentProfile.vibrationPattern);
      dataRef.current = { primary: foundPrimary, secondary: foundSecondary };
      setData({ primary: foundPrimary, secondary: foundSecondary });
      setScanStateSync("success");
      setTimeout(startCooldown, 50);
      return;
    }

    const firstMatch = results.find(r => r.codeResult.confidence >= 0.7);
    if (!firstMatch) return;
    const text = firstMatch.codeResult.code;

    if (!currentData.primary) {
      if (currentProfile.primaryValidator(text)) {
        isProcessing.current = true;
        triggerVibrate(60);
        currentData.primary = text;
        setData({ ...currentData });

        if (!currentIsDualMode) {
          setScanStateSync("success");
          setTimeout(startCooldown, 50);
        } else {
          setScanStateSync("scanning-b");
          setTimeout(() => { if (isMounted.current) isProcessing.current = false; }, 1500);
        }
      }
    } else if (currentIsDualMode && !currentData.secondary && currentProfile.secondaryValidator(text, currentData.primary)) {
      isProcessing.current = true;
      triggerVibrate(currentProfile.vibrationPattern);
      currentData.secondary = text;
      setData({ ...currentData });
      setScanStateSync("success");
      setTimeout(startCooldown, 50);
    }
  }, [setScanStateSync, startCooldown]);

  // v2.37.3 全家：同一畫面必須同時讀到卡號與密碼兩個條碼才記錄，不能只記錄其中一個
  const handleZxingHits = useCallback((hits: ZxingHit[]) => {
    if (isProcessing.current || !isMounted.current) return;
    const state = scanStateRef.current;
    if (state === "cooldown" || state === "success" || state === "loading") return;
    const profile = profileRef.current;
    const pair = pickCardAndPin(hits, profile.primaryValidator);
    if (pair) {
      isProcessing.current = true;
      triggerVibrate(profile.vibrationPattern);
      dataRef.current = { primary: pair.card, secondary: pair.pin };
      setData({ primary: pair.card, secondary: pair.pin });
      setScanStateSync("success");
      setTimeout(startCooldown, 50);
      return;
    }
    // 只讀到一個：提示讓另一個條碼也入鏡，但不記錄
    const one = hits.some((h) => profile.primaryValidator(h.text));
    if (one && state === "scanning-a") setScanStateSync("scanning-b");
  }, [setScanStateSync, startCooldown]);

  const startScanning = useCallback(async () => {
    if (isInitializing.current) return;
    isInitializing.current = true;

    const ExistingQuagga = quaggaLibRef.current;
    if (ExistingQuagga) {
      try {
        ExistingQuagga.offDetected();
        ExistingQuagga.offProcessed?.();
        await ExistingQuagga.stop();
        const container = document.getElementById(elementId);
        if (container) container.innerHTML = "";
      } catch (_) {}
    }

    setScanStateSync("loading");
    isProcessing.current = false;
    dataRef.current = { primary: null, secondary: null };
    setData({ primary: null, secondary: null });
    setErrorMsg(null);
    setDebugInfo(null);

    await new Promise(r => setTimeout(r, 300));

    try {
      if (!isMounted.current) return;

      if (profileRef.current.engine === "zxing") {
        zxingRef.current?.stop();
        const container = document.getElementById(elementId);
        if (!container) throw new Error("scanner container missing");
        setDebugInfo(null);
        const camera = await startZxingCamera(
          container,
          profileRef.current.zxingFormats ?? [],
          handleZxingHits,
          debugModeRef.current ? (d) => { if (isMounted.current) setDebugInfo(d); } : undefined,
        );
        if (!isMounted.current) { camera.stop(); return; }
        zxingRef.current = camera;
        setScanStateSync("scanning-a");
        return;
      }

      const Quagga = await getQuagga();
      if (!Quagga) throw new Error("Quagga unavailable");

      // v2.13.0 依據 Profile 動態配置 readers
      await Quagga.init({
        inputStream: {
          name: "LiveStream",
          type: "LiveStream",
          target: `#${elementId}`,
          constraints: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            facingMode: "environment",
          },
        },
        locator: {
          patchSize: "large",
          halfSample: true,
        },
        numOfWorkers: 2,
        decoder: {
          readers: profileRef.current.readers,
          multiple: true,
        },
        locate: true,
      });

      if (isMounted.current) {
        Quagga.start();
        Quagga.onDetected(handleDetected);
        if (debugModeRef.current) {
          quaggaDebug.current = { camera: "", zoom: "Quagga 引擎", frames: 0, msPerFrame: 0, lastSeen: [], bestPair: 0, error: null };
          let last = performance.now();
          Quagga.onProcessed(() => {
            const d = quaggaDebug.current;
            const now = performance.now();
            d.frames += 1;
            d.msPerFrame = Math.round(now - last);
            last = now;
            const v = document.querySelector(`#${elementId} video`) as HTMLVideoElement | null;
            if (v) d.camera = `${v.videoWidth}×${v.videoHeight}`;
            if (d.frames % 5 === 0 && isMounted.current) setDebugInfo({ ...d });
          });
        }
        setScanStateSync("scanning-a");
      }
    } catch (err: any) {
      console.error("Scanner init failed:", err);
      if (isMounted.current) {
        const msg = String(err?.message ?? err);
        setErrorMsg(msg.startsWith("掃描引擎載入失敗") ? msg : `相機啟動異常，請確認已授權相機權限 (${err?.name ?? "Error"}: ${msg})`);
        setScanStateSync("error");
      }
    } finally {
      isInitializing.current = false;
    }
  }, [elementId, handleDetected, handleZxingHits, getQuagga, setScanStateSync]);

  const skipSecondary = useCallback(() => {
    // v2.37.5 全家卡號與密碼都要掃到，不能跳過
    if (profileRef.current.requireBoth) return;
    if (dataRef.current.primary) {
      isProcessing.current = true;
      setScanStateSync("success");
      setTimeout(startCooldown, 50);
    }
  }, [setScanStateSync, startCooldown]);

  // 同步 refs
  useEffect(() => {
    isDualModeRef.current = isDualMode;
  }, [isDualMode]);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
      zxingRef.current?.stop();
      zxingRef.current = null;
      const Q = quaggaLibRef.current;
      if (Q) {
        try { Q.offDetected(); Q.offProcessed?.(); Q.stop(); } catch (_) {}
      }
    };
  }, []);

  return {
    scanState,
    data,
    errorMsg,
    debugInfo,
    isDualMode,
    setIsDualMode,
    startScanning,
    stopScanning,
    resetData,
    skipSecondary,
  };
}
