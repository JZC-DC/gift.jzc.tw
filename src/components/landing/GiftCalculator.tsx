"use client";

import { useState } from "react";
import { clsx } from "clsx";
import { Timer, Wallet, Layers, Minus, Plus } from "lucide-react";

/**
 * 股東紀念品試算：拖曳張數、選面額，看總餘額與大約掃描時間
 * 掃描時間以每張約 5 秒估算，僅供參考。
 */
const FACES = [35, 50, 100, 200];
const SECONDS_PER_CARD = 5;

export default function GiftCalculator() {
  const [count, setCount] = useState(24);
  const [face, setFace] = useState(100);

  const total = count * face;
  const seconds = count * SECONDS_PER_CARD;
  const timeLabel = seconds < 60 ? `${seconds} 秒` : `${Math.ceil(seconds / 60)} 分鐘`;

  return (
    <div className="grid gap-6 rounded-[2.5rem] border border-slate-100 bg-white p-6 shadow-xl shadow-slate-200/60 md:grid-cols-[1fr_1.1fr] md:p-8">
      <div className="space-y-7">
        <div>
          <div className="flex items-baseline justify-between">
            <label htmlFor="zj-count" className="text-sm font-black text-slate-500">今年領到幾張紀念品卡？</label>
            <span className="text-3xl font-black text-slate-900">{count}<span className="ml-1 text-base text-slate-400">張</span></span>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <button
              onClick={() => setCount((c) => Math.max(1, c - 1))}
              aria-label="減少一張"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-600 active:scale-90"
            >
              <Minus size={18} aria-hidden="true" />
            </button>
            <input
              id="zj-count"
              type="range"
              min={1}
              max={60}
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="zj-range h-11 w-full accent-[#34DA4F]"
            />
            <button
              onClick={() => setCount((c) => Math.min(60, c + 1))}
              aria-label="增加一張"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-600 active:scale-90"
            >
              <Plus size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div>
          <p className="text-sm font-black text-slate-500">每張面額</p>
          <div className="mt-3 grid grid-cols-4 gap-2">
            {FACES.map((f) => (
              <button
                key={f}
                onClick={() => setFace(f)}
                aria-pressed={face === f}
                className={clsx(
                  "rounded-2xl py-3.5 text-base font-black transition-all active:scale-95",
                  face === f ? "bg-slate-900 text-white shadow-lg" : "bg-slate-50 text-slate-500 hover:bg-slate-100",
                )}
              >
                ${f}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-[#34DA4F]/10 p-3">
            <Wallet size={18} className="mx-auto text-[#0EBE2C]" aria-hidden="true" />
            <p className="mt-1 text-lg font-black text-slate-900">${total.toLocaleString()}</p>
            <p className="text-[10px] font-bold text-slate-400">總餘額</p>
          </div>
          <div className="rounded-2xl bg-sky-50 p-3">
            <Timer size={18} className="mx-auto text-sky-500" aria-hidden="true" />
            <p className="mt-1 text-lg font-black text-slate-900">約 {timeLabel}</p>
            <p className="text-[10px] font-bold text-slate-400">全部掃完</p>
          </div>
          <div className="rounded-2xl bg-amber-50 p-3">
            <Layers size={18} className="mx-auto text-amber-500" aria-hidden="true" />
            <p className="mt-1 text-lg font-black text-slate-900">0 張</p>
            <p className="text-[10px] font-bold text-slate-400">要帶出門</p>
          </div>
        </div>
        <p className="text-[11px] text-slate-400">掃描時間以每張約 {SECONDS_PER_CARD} 秒估算，實際依光線與手機而定。</p>
      </div>

      {/* 卡片格狀視覺 */}
      <div className="flex flex-col rounded-[2rem] bg-slate-50 p-5">
        <div className="flex items-center justify-between text-xs font-black text-slate-400">
          <span>ZJ Card 卡包</span>
          <span>{count} 張 · ${total.toLocaleString()}</span>
        </div>
        <div className="mt-4 grid flex-1 content-start grid-cols-8 gap-1.5 sm:grid-cols-10">
          {Array.from({ length: count }).map((_, i) => (
            <span
              key={i}
              className={clsx("zj-pop aspect-[3/2] rounded-[5px] shadow-sm", i % 3 === 1 ? "bg-sky-400" : "bg-[#34DA4F]")}
              style={{ animationDelay: `${Math.min(i, 30) * 12}ms` }}
              aria-hidden="true"
            />
          ))}
        </div>
        <div className="mt-4 flex gap-4 text-[10px] font-bold text-slate-400">
          <span className="flex items-center gap-1"><span className="h-2 w-3 rounded-sm bg-[#34DA4F]" /> 7-11</span>
          <span className="flex items-center gap-1"><span className="h-2 w-3 rounded-sm bg-sky-400" /> 全家（即將開放）</span>
          <span className="ml-auto">示意</span>
        </div>
      </div>
    </div>
  );
}
