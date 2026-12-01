"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { FakeBars } from "./CardMock";

/**
 * 首頁 Hero 的掃描動畫示範 (純示意)
 * 循環：對準 → 讀到卡號 → 讀到密碼 → 收進卡包 (張數與餘額增加)
 */
const DEMO_CARDS = [
  { merchant: "全家", amount: 100, seed: 11 },
  { merchant: "7-11", amount: 50, seed: 42 },
  { merchant: "全家", amount: 200, seed: 77 },
  { merchant: "7-11", amount: 100, seed: 23 },
];

export default function ScanDemo() {
  const [phase, setPhase] = useState(0); // 0 對準, 1 卡號, 2 密碼, 3 收進卡包
  const [index, setIndex] = useState(0);
  const [count, setCount] = useState(12);
  const [total, setTotal] = useState(1850);

  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPhase(2);
      return;
    }
    const t = setTimeout(() => {
      if (phase < 3) {
        if (phase === 2) {
          const card = DEMO_CARDS[index % DEMO_CARDS.length];
          setCount((c) => c + 1);
          setTotal((v) => v + card.amount);
        }
        setPhase(phase + 1);
      } else {
        setIndex((i) => i + 1);
        setPhase(0);
      }
    }, phase === 0 ? 1400 : phase === 3 ? 900 : 700);
    return () => clearTimeout(t);
  }, [phase, index]);

  const card = DEMO_CARDS[index % DEMO_CARDS.length];

  return (
    <div className="relative mx-auto w-[280px] md:w-[310px]" data-nosnippet role="img" aria-label="示意動畫：用手機掃描禮物卡背面條碼，卡號與密碼自動記錄後收進卡包">
      <div className="absolute -inset-12 rounded-full bg-[#34DA4F]/25 blur-3xl" aria-hidden="true" />
      <div className="relative rounded-[3rem] border-[10px] border-slate-900 bg-slate-900 shadow-2xl">
        {/* 相機畫面 */}
        <div className="relative h-[300px] overflow-hidden rounded-t-[2.3rem] bg-gradient-to-b from-slate-700 to-slate-800">
          <div className="absolute left-1/2 top-3 h-5 w-24 -translate-x-1/2 rounded-full bg-slate-900" />
          <p className="absolute left-0 right-0 top-11 text-center text-[11px] font-black tracking-widest text-white/60">
            {card.merchant} 模式 · ${card.amount}
          </p>

          <div key={index} className={`absolute left-1/2 top-[72px] w-[190px] -translate-x-1/2 ${phase === 3 ? "zj-fly" : "zj-pop"}`}>
            <div className="rounded-2xl bg-white p-3 shadow-xl">
              <div className={`rounded-md p-1 transition-colors ${phase >= 1 ? "bg-[#34DA4F]/20" : ""}`}>
                <FakeBars seed={card.seed} className="h-9" />
              </div>
              <div className={`mt-2 rounded-md p-1 transition-colors ${phase >= 2 ? "bg-[#34DA4F]/20" : ""}`}>
                <FakeBars seed={card.seed + 5} className="h-9" />
              </div>
              <p className="mt-1.5 text-center text-[9px] font-bold tracking-widest text-slate-300">範例 · 非真實卡號</p>
            </div>
          </div>

          {/* 取景框 */}
          <div className="pointer-events-none absolute left-1/2 top-[60px] h-[150px] w-[220px] -translate-x-1/2" aria-hidden="true">
            {["left-0 top-0 border-l-4 border-t-4 rounded-tl-2xl", "right-0 top-0 border-r-4 border-t-4 rounded-tr-2xl", "left-0 bottom-0 border-l-4 border-b-4 rounded-bl-2xl", "right-0 bottom-0 border-r-4 border-b-4 rounded-br-2xl"].map((c) => (
              <span key={c} className={`absolute h-7 w-7 border-[#5CF777] ${c}`} />
            ))}
            {phase < 3 && (
              <span className="zj-scanline absolute left-2 right-2 top-1 h-0.5 rounded-full bg-[#5CF777] shadow-[0_0_12px_#5CF777]" style={{ ["--scan-distance" as string]: "140px" }} />
            )}
          </div>

          {/* 狀態 */}
          <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-2 text-[11px] font-black">
            <span className={`flex items-center gap-1 rounded-full px-3 py-1 transition-all ${phase >= 1 ? "bg-[#34DA4F] text-white" : "bg-white/10 text-white/50"}`}>
              {phase >= 1 && <Check size={12} aria-hidden="true" />} 卡號
            </span>
            <span className={`flex items-center gap-1 rounded-full px-3 py-1 transition-all ${phase >= 2 ? "bg-[#34DA4F] text-white" : "bg-white/10 text-white/50"}`}>
              {phase >= 2 && <Check size={12} aria-hidden="true" />} 密碼
            </span>
          </div>
        </div>

        {/* 卡包 */}
        <div className="rounded-b-[2.3rem] bg-slate-50 px-5 pb-6 pt-4">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">我的卡包</p>
              <p key={count} className="zj-pop text-2xl font-black tracking-tight text-slate-900">
                <span className="text-sm text-[#34DA4F]">$</span>
                {total.toLocaleString()}
              </p>
            </div>
            <p className="rounded-full bg-white px-3 py-1 text-xs font-black text-slate-500 shadow-sm">{count} 張</p>
          </div>
          <div className="mt-3 flex gap-1.5">
            {Array.from({ length: 8 }).map((_, i) => (
              <span key={i} className={`h-8 flex-1 rounded-lg ${i < Math.min(8, count - 9) ? "bg-[#34DA4F]" : "bg-slate-200"} transition-colors`} />
            ))}
          </div>
          {phase === 3 && (
            <p className="zj-pop absolute bottom-24 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-900 px-4 py-2 text-xs font-black text-white shadow-xl">
              已加入卡包 +${card.amount}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
