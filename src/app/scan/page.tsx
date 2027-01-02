"use client";

import { useEffect, useState, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useScanner } from "@/hooks/useScanner";
import ScannerOverlay from "@/components/ScannerOverlay";
import { useAuthStore } from "@/store/useAuthStore";
import { useCardStore } from "@/store/useCardStore";
import { ScanLine, ChevronLeft } from "lucide-react";
import { profileForMerchant } from "@/constants/scannerProfiles";
import { printedCardNumber } from "@/lib/familymart";
import { BUILTIN_SCAN_MERCHANTS, merchantLabel, scanMerchantState } from "@/constants/merchants";

const QUICK_AMOUNTS = [35, 50, 100, 200];

export default function ScanPage() {
  const router = useRouter();
  const { addCard, cards } = useCardStore();
  const earlyAccess = useAuthStore((state) => state.user?.earlyAccess === true);

  const [isReadyToScan, setIsReadyToScan] = useState(false);
  const [merchant, setMerchant] = useState("7-11");
  const [amount, setAmount] = useState<number | "">("");

  // v2.38.0 只保留 7-11 與全家兩個商家 (自訂商家功能先移除)
  const merchantOptions = BUILTIN_SCAN_MERCHANTS;

  // v2.13.0 根據商家選擇動態決定掃描設定檔 (自訂商家使用通用模式)
  // v2.37.5 全家預設跟 7-11 同一個引擎；網址加 ?engine=zxing 可切換成 zxing 引擎比較
  const [zxingOverride, setZxingOverride] = useState(false);
  useEffect(() => {
    setZxingOverride(new URLSearchParams(window.location.search).get("engine") === "zxing");
  }, []);
  const activeProfile = useMemo(() => {
    const p = profileForMerchant(merchant);
    return zxingOverride && p.zxingFormats ? { ...p, engine: "zxing" as const } : p;
  }, [merchant, zxingOverride]);
  const lockDual = activeProfile.engine === "zxing" || !!activeProfile.requireBoth;

  // v2.37.4 網址加 ?debug=1 開啟掃描除錯資訊
  const [debugMode, setDebugMode] = useState(false);
  useEffect(() => {
    setDebugMode(new URLSearchParams(window.location.search).get("debug") === "1");
  }, []);

  const { 
    debugInfo,
    startScanning, 
    stopScanning, 
    scanState, 
    data, 
    errorMsg, 
    isDualMode, 
    setIsDualMode, 
    skipSecondary,
    chooseCard,
    resetData
  } = useScanner("reader-video", activeProfile, debugMode);
  
  // v2.29.0 初始化模式偏好：預設為開啟 (dual)
  useEffect(() => {
    const savedMode = localStorage.getItem("sgcm-scan-mode");
    if (savedMode === "single") {
      setIsDualMode(false);
    } else {
      // 預設 (null) 或手動設定為 dual 均開啟
      setIsDualMode(true);
    }
  }, [setIsDualMode]);

  const handleStart = () => {
    if (!amount || Number(amount) <= 0) {
      alert("請輸入正確的面額！");
      return;
    }
    setIsReadyToScan(true);
  };

  const handleMerchantChange = (m: string) => {
    setMerchant(m);
    // 7-11、全家的卡片都有卡號與密碼兩個條碼，預設開啟雙條碼
    if (profileForMerchant(m).isDualModeDefault) {
      setIsDualMode(true);
    }
  };

  const toggleDualMode = () => {
    const nextMode = !isDualMode;
    setIsDualMode(nextMode);
    localStorage.setItem("sgcm-scan-mode", nextMode ? "dual" : "single");
  };

  useEffect(() => {
    if (isReadyToScan) {
      startScanning();
    } else {
      stopScanning();
    }
    return () => { stopScanning(); };
  }, [isReadyToScan, startScanning, stopScanning]);

  const [sessionStartTime] = useState(Date.now());
  const lastScannedId = useRef<string | null>(null);

  const sessionCards = useMemo(() => {
    return cards
      .filter(c => c.createdAt >= sessionStartTime && !c.deletedAt)
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [cards, sessionStartTime]);

  useEffect(() => {
    if (scanState === "success" || scanState === "cooldown") {
      if (!data.primary) return;
      
      // 商家在按下「啟動相機掃描」時已整理成代號
      const cleanMerchant = merchant;

      const generateId = () => {
        if (typeof window !== "undefined" && window.crypto?.randomUUID) {
          return window.crypto.randomUUID();
        }
        return Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
      };

      const newId = generateId();
      if (lastScannedId.current === data.primary) return;
      lastScannedId.current = data.primary;

      const newCard = {
        id: newId,
        merchant: cleanMerchant,
        name: cleanMerchant === "7-11" ? "7-11 商品卡" : `${merchantLabel(cleanMerchant)} 禮物卡`,
        barcode: data.primary || "",
        secondaryBarcode: data.secondary || null,
        amount: Number(amount),
        createdAt: Date.now(),
        deletedAt: null,
        status: "Active" as any,
        isSynced: false
      };

      addCard(newCard);
    } else if (scanState === "scanning-a" || scanState === "idle") {
      lastScannedId.current = null;
    }
  }, [scanState, addCard, data, merchant, amount]);

  const handleFinish = () => {
    stopScanning();
    router.push("/dashboard");
  };

  const handleClose = () => {
    if (isReadyToScan) {
      setIsReadyToScan(false); 
    } else {
      router.back();
    }
  };

  if (!isReadyToScan) {
    return (
      <div className="min-h-[100dvh] bg-slate-50 flex flex-col items-center justify-center px-6 pb-6 pt-[calc(1.5rem+env(safe-area-inset-top))] text-slate-900 font-sans">
         <div className="w-full max-w-sm flex flex-col gap-8 relative">
            <div className="absolute top-[-15%] left-[-15%] w-[50vw] h-[50vw] bg-[#34DA4F]/10 rounded-full blur-[80px] pointer-events-none" />

            <button onClick={() => router.back()} className="self-start text-slate-300 hover:text-slate-900 transition-all p-2 -ml-2 z-10">
              <ChevronLeft size={32} />
            </button>
            
            <div className="text-left z-10">
              <h1 className="text-4xl font-black tracking-tight text-slate-900">批量掃描</h1>
              <p className="text-sm text-[#34DA4F] mt-2 font-black uppercase tracking-[0.4em]">Setup Session</p>
            </div>

            <div className="space-y-6 z-10">
              <div className="flex flex-col gap-3">
                <div className="flex justify-between items-center px-1">
                   <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">選擇存檔商家</label>
                   <span className="text-[9px] text-[#34DA4F] font-black">{activeProfile.id === "Generic" ? "通用模式" : `${activeProfile.name}模式`}</span>
                </div>
                <div className="flex gap-2 overflow-x-auto pb-4 pt-1 scrollbar-hide snap-x">
                  {merchantOptions.map((m) => {
                    const state = scanMerchantState(m, earlyAccess);
                    const comingSoon = state === "soon";
                    return (
                      <button
                        key={m}
                        onClick={() => handleMerchantChange(m)}
                        disabled={comingSoon}
                        className={`shrink-0 px-6 py-4 rounded-[1.5rem] font-black transition-all snap-start border-2 text-sm ${merchant === m ? 'bg-slate-900 text-[#34DA4F] border-slate-900 shadow-xl' : comingSoon ? 'bg-slate-100 text-slate-500 border-slate-100 cursor-not-allowed' : 'bg-white text-slate-400 border-slate-100'}`}
                      >
                        {merchantLabel(m)}
                        {comingSoon && <span className="ml-2 text-xs font-bold">即將開放</span>}
                        {state === "testing" && <span className="ml-2 text-xs font-bold">測試中</span>}
                      </button>
                    );
                  })}

                </div>
              </div>

              <div className="flex flex-col gap-3">
                 <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">卡片面額 (金額)</label>
                 <div className="relative">
                    <span className="absolute left-6 top-1/2 -translate-y-1/2 text-2xl font-black text-[#34DA4F]">$</span>
                    <input 
                      type="number" 
                      placeholder="500" 
                      value={amount}
                      onChange={(e) => setAmount(e.target.value === "" ? "" : Number(e.target.value))}
                      className="w-full bg-white border-2 border-slate-100 rounded-[2rem] pl-12 pr-6 py-6 text-5xl font-black text-slate-900 outline-none focus:border-[#34DA4F] transition-all shadow-sm placeholder:text-slate-50"
                    />
                 </div>
                 {/* v2.36.0 面額快選 */}
                 <div className="flex gap-2">
                   {QUICK_AMOUNTS.map((v) => (
                     <button
                       key={v}
                       onClick={() => setAmount(v)}
                       className={`flex-1 py-2.5 rounded-full text-xs font-black transition-all active:scale-95 border ${amount === v ? 'bg-slate-900 text-[#34DA4F] border-slate-900' : 'bg-white text-slate-400 border-slate-100'}`}
                     >
                       {v}
                     </button>
                   ))}
                 </div>
              </div>

              <div className="bg-white p-6 rounded-[2rem] shadow-[0_10px_40px_-10px_rgba(52,199,89,0.1)] border border-slate-100">
                 <div className="items-center justify-between flex">
                    <div>
                       <h3 className="font-black text-slate-800 text-sm">智慧雙條碼模式</h3>
                       <p className="text-[10px] text-slate-400 mt-1 font-bold italic">
                          {activeProfile.engine === "zxing" ? "卡號與密碼一次掃進去，卡片離鏡頭約 20 公分" : activeProfile.requireBoth ? "卡號與密碼都要掃到才會記錄" : activeProfile.id === "Generic" ? "自訂掃描模式" : "自動識別卡號與密碼"}
                       </p>
                    </div>
                    {/* v2.37.3 全家一定要掃卡號與密碼，開關固定開啟 */}
                    <button 
                      onClick={toggleDualMode}
                      disabled={lockDual}
                      className={`w-14 h-8 rounded-full transition-all relative disabled:opacity-60 ${isDualMode || lockDual ? 'bg-[#34DA4F]' : 'bg-slate-200'}`}
                    >
                       <div className={`absolute top-1 left-1 w-6 h-6 bg-white rounded-full transition-transform shadow-md ${isDualMode || lockDual ? 'translate-x-6' : 'translate-x-0'}`} />
                    </button>
                 </div>
              </div>
            </div>

            <button 
              onClick={handleStart}
              className="w-full mt-4 bg-gradient-to-b from-[#5CF777] via-[#34DA4F] to-[#0EBE2C] text-white font-black rounded-full py-6 flex items-center justify-center gap-4 transition-all active:scale-95 shadow-2xl shadow-[#34DA4F]/30 z-10 text-xl uppercase tracking-widest"
            >
              <ScanLine size={32} /> 啟動相機掃描
            </button>

         </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col overflow-hidden">
       <div id="reader-video" className="absolute inset-0 w-full h-full object-cover"></div>
       <ScannerOverlay 
         scanState={scanState} 
         onClose={handleClose} 
         onSkipSecondary={skipSecondary} 
         onFinish={handleFinish}
         amount={amount}
         sessionCards={sessionCards}
         pairMode={activeProfile.engine === "zxing"}
         hideSkip={!!activeProfile.requireBoth}
       />
       {debugMode && (
         <div className="absolute left-2 right-2 top-24 z-[65] pointer-events-none rounded-xl bg-black/75 p-3 font-mono text-[11px] leading-5 text-[#34DA4F]">
           <div>除錯 v2.37.5｜商家 {merchant}｜引擎 {activeProfile.engine ?? "quagga"}｜狀態 {scanState}</div>
           {debugInfo ? (
             <>
               <div>相機 {debugInfo.camera || "尚無畫面"}｜變焦 {debugInfo.zoom}</div>
               <div>已分析 {debugInfo.frames} 張｜每張 {debugInfo.msPerFrame} ms｜最多同時讀到 {debugInfo.bestPair} 個</div>
               <div>最近讀到：{debugInfo.lastSeen.length ? debugInfo.lastSeen.join("、") : "（還沒讀到任何條碼）"}</div>
               {debugInfo.error && <div className="text-red-400">錯誤：{debugInfo.error}</div>}
             </>
           ) : (
             <div>{activeProfile.engine === "zxing" ? "掃描引擎啟動中…" : "相機啟動中…"}</div>
           )}
           {errorMsg && <div className="text-red-400">{errorMsg}</div>}
         </div>
       )}
       {/* v2.45.0 全家：檢查碼分不出卡號與密碼時，請使用者對照卡片選一次 */}
       {scanState === "choose-card" && data.primary && data.secondary && (
          <div className="absolute inset-0 z-[70] bg-slate-900/95 flex flex-col items-center justify-center p-6 text-center">
             <h2 className="text-white text-2xl font-black">哪一個是卡片上印的號碼？</h2>
             <p className="text-slate-300 text-sm mt-3 leading-relaxed">請對照卡片背面，選出印在條碼旁邊的那一串。</p>
             <div className="flex flex-col w-full gap-3 mt-8 max-w-sm">
               {[data.primary, data.secondary].map((code) => (
                 <button
                   key={code}
                   onClick={() => chooseCard(code)}
                   className="w-full bg-white text-slate-900 font-black py-5 rounded-3xl text-lg tabular-nums active:scale-95 transition-all"
                 >
                   {printedCardNumber(code)}
                 </button>
               ))}
               <button onClick={resetData} className="w-full bg-white/10 text-slate-200 font-bold py-4 rounded-3xl active:scale-95 transition-all">
                 都不是，重新掃描
               </button>
             </div>
          </div>
       )}
       {scanState === "error" && (
          <div className="absolute inset-0 z-[70] bg-slate-900 flex flex-col items-center justify-center p-8 text-center">
             <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mb-6">
               <ScanLine size={40} className="text-red-500" />
             </div>
             <h2 className="text-white text-2xl font-black mb-2">相機啟動失敗</h2>
             <p className="text-slate-400 text-sm max-w-[240px]">請確認已授權相機權限並重新嘗試</p>
             {debugMode && errorMsg && <p className="text-red-400 text-xs mt-3 break-all">{errorMsg}</p>}
             <div className="flex flex-col w-full gap-4 mt-8 max-w-xs">
               <button 
                 onClick={() => startScanning()}
                 className="w-full bg-[#34DA4F] text-white font-black py-5 rounded-3xl shadow-xl shadow-[#34DA4F]/20"
               >
                 嘗試重啟相機
               </button>
               <button 
                 onClick={handleClose}
                 className="w-full bg-white/10 text-slate-400 font-bold py-4 rounded-3xl"
               >
                 取消並返回
               </button>
             </div>
          </div>
       )}
    </div>
  );
}
