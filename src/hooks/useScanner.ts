"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { ScannerProfile } from "@/constants/scannerProfiles";
import { orderByCardPosition } from "@/lib/barcodeOrder";

// Quagga2 的結果沒有 confidence 欄位 (v2.37.1)
// 全家 (sameFormatPair)：沒有時視為可信，由嚴格的格式驗證把關。
// 其他商家 (7-11、通用)：回傳 NaN，與原本 undefined 的比較結果完全相同，行為不變。
export const confidenceOf = (r: any, profile: ScannerProfile): number =>
  r?.codeResult?.confidence ?? (profile.sameFormatPair ? 1 : NaN);

export type ScanState = "idle" | "scanning-a" | "scanning-b" | "success" | "error" | "duplicate" | "loading" | "cooldown";

interface BarcodeData {
  primary: string | null;
  secondary: string | null;
}

export function useScanner(elementId: string, profile: ScannerProfile) {
  const [scanState, setScanState] = useState<ScanState>("idle");
  const [data, setData] = useState<BarcodeData>({ primary: null, secondary: null });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDualMode, setIsDualMode] = useState(profile.isDualModeDefault);
  
  const dataRef = useRef<BarcodeData>({ primary: null, secondary: null });
  const isInitializing = useRef(false);
  const isMounted = useRef(true);
  const isProcessing = useRef(false);
  const quaggaLibRef = useRef<any>(null);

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
    const Quagga = quaggaLibRef.current;
    if (!Quagga) return;
    try {
      Quagga.offDetected();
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

  const handleDetected = useCallback((result: any) => {
    const currentScanState = scanStateRef.current;
    const currentIsDualMode = isDualModeRef.current;
    const currentProfile = profileRef.current;

    if (isProcessing.current || !isMounted.current) return;
    if (currentScanState === "cooldown" || currentScanState === "success") return;

    const results = (Array.isArray(result) ? result : [result]).filter((r: any) => r?.codeResult?.code);
    if (results.length === 0) return;

    const currentData = dataRef.current;
    let foundPrimary: string | null = null;
    let foundSecondary: string | null = null;

    // v2.13.0 使用 Profile 進行動態識別
    for (const r of results) {
      if (confidenceOf(r, currentProfile) < 0.6) continue;
      const text = r.codeResult.code as string;
      
      if (currentProfile.primaryValidator(text)) {
        foundPrimary = text;
      } else if (currentProfile.secondaryValidator(text, currentData.primary || "")) {
        foundSecondary = text;
      }
    }

    // v2.37.1 卡號與密碼格式相同 (例如全家)：同一畫面有兩個不同的條碼時，依卡片方向決定哪個是卡號
    if (currentProfile.sameFormatPair && !currentData.primary) {
      const samePattern = results.filter((r: any) => confidenceOf(r, currentProfile) >= 0.6 && currentProfile.primaryValidator(r.codeResult.code));
      const distinct = samePattern.filter((r: any, i: number) => samePattern.findIndex((o: any) => o.codeResult.code === r.codeResult.code) === i);
      if (distinct.length === 2) {
        const ordered = orderByCardPosition(
          { ...distinct[0], direction: distinct[0].codeResult.direction },
          { ...distinct[1], direction: distinct[1].codeResult.direction },
        );
        if (ordered && currentProfile.secondaryValidator(ordered[1].codeResult.code, ordered[0].codeResult.code)) {
          foundPrimary = ordered[0].codeResult.code;
          foundSecondary = ordered[1].codeResult.code;
        }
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

    // v2.37.2 全家：已有卡號、等待密碼時，畫面裡常同時有卡號條碼 (兩者格式相同)，
    // 要在所有結果中找「不是卡號」的那一個，而不是只看第一個結果
    if (currentProfile.sameFormatPair && currentData.primary && !currentData.secondary) {
      if (!currentIsDualMode) return;
      const pin = results.find((r: any) =>
        confidenceOf(r, currentProfile) >= 0.6 && currentProfile.secondaryValidator(r.codeResult.code, currentData.primary as string));
      if (!pin) return;
      isProcessing.current = true;
      triggerVibrate(currentProfile.vibrationPattern);
      currentData.secondary = pin.codeResult.code;
      setData({ ...currentData });
      setScanStateSync("success");
      setTimeout(startCooldown, 50);
      return;
    }

    const firstMatch = results.find((r: any) => confidenceOf(r, currentProfile) >= 0.7);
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

  const startScanning = useCallback(async () => {
    if (isInitializing.current) return;
    isInitializing.current = true;

    const ExistingQuagga = quaggaLibRef.current;
    if (ExistingQuagga) {
      try {
        ExistingQuagga.offDetected();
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

    await new Promise(r => setTimeout(r, 300));

    try {
      if (!isMounted.current) return;

      const Quagga = await getQuagga();
      if (!Quagga) throw new Error("Quagga unavailable");

      // v2.13.0 依據 Profile 動態配置 readers
      await Quagga.init({
        inputStream: {
          name: "LiveStream",
          type: "LiveStream",
          target: `#${elementId}`,
          constraints: {
            width: { ideal: profileRef.current.highResolution ? 1920 : 1280 },
            height: { ideal: profileRef.current.highResolution ? 1080 : 720 },
            facingMode: "environment",
          },
        },
        // v2.37.2 全家的 Code 39 條碼又長又細，用較高解析度且不縮小取樣；其他商家維持原設定
        locator: profileRef.current.highResolution
          ? { patchSize: "medium", halfSample: false }
          : { patchSize: "large", halfSample: true },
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
        setScanStateSync("scanning-a");
      }
    } catch (err: any) {
      console.error("Scanner init failed:", err);
      if (isMounted.current) {
        setErrorMsg("相機啟動異常，請確認已授權相機權限");
        setScanStateSync("error");
      }
    } finally {
      isInitializing.current = false;
    }
  }, [elementId, handleDetected, getQuagga, setScanStateSync]);

  const skipSecondary = useCallback(() => {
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
      const Q = quaggaLibRef.current;
      if (Q) {
        try { Q.offDetected(); Q.stop(); } catch (_) {}
      }
    };
  }, []);

  return {
    scanState,
    data,
    errorMsg,
    isDualMode,
    setIsDualMode,
    startScanning,
    stopScanning,
    resetData,
    skipSecondary,
  };
}
