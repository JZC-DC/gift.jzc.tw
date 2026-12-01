"use client";

import { useEffect, useRef, useState } from "react";
import { clsx } from "clsx";

/**
 * 「以前 / 現在」切換：散落的實體卡 → 整齊的雲端卡包
 * 同一組卡片在兩種狀態間移動，捲動到畫面時自動播放一次。
 */
const CARDS = [
  { m: "7-11", a: 100, color: "bg-orange-50 border-orange-200", tag: "text-orange-500" },
  { m: "全家", a: 200, color: "bg-sky-50 border-sky-200", tag: "text-sky-500" },
  { m: "7-11", a: 50, color: "bg-orange-50 border-orange-200", tag: "text-orange-500" },
  { m: "全家", a: 35, color: "bg-sky-50 border-sky-200", tag: "text-sky-500" },
  { m: "7-11", a: 100, color: "bg-orange-50 border-orange-200", tag: "text-orange-500" },
  { m: "全家", a: 100, color: "bg-sky-50 border-sky-200", tag: "text-sky-500" },
];

// 散落位置 (百分比) 與角度
const SCATTER = [
  { x: 4, y: 10, r: -14 },
  { x: 48, y: 2, r: 9 },
  { x: 22, y: 38, r: 22 },
  { x: 60, y: 44, r: -8 },
  { x: 2, y: 62, r: 6 },
  { x: 38, y: 66, r: -20 },
];

export default function BeforeAfter() {
  const [after, setAfter] = useState(false);
  const [touched, setTouched] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || touched) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          const t = setTimeout(() => setAfter(true), 1200);
          io.disconnect();
          return () => clearTimeout(t);
        }
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [touched]);

  const total = CARDS.reduce((s, c) => s + c.a, 0);
  const choose = (v: boolean) => {
    setTouched(true);
    setAfter(v);
    try {
      navigator.vibrate?.(10);
    } catch {}
  };

  // 手機左右滑動切換：往左滑看「現在」，往右滑回「以前」
  const startX = useRef<number | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    startX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (startX.current === null) return;
    const dx = e.changedTouches[0].clientX - startX.current;
    startX.current = null;
    if (Math.abs(dx) < 40) return;
    choose(dx < 0);
  };

  return (
    <div ref={ref} className="mx-auto max-w-3xl">
      <div className="mx-auto flex w-fit rounded-full bg-white p-1.5 shadow-sm ring-1 ring-slate-100" role="tablist" aria-label="切換以前與現在">
        {[
          { v: false, label: "以前：一疊實體卡" },
          { v: true, label: "現在：ZJ Card" },
        ].map((o) => (
          <button
            key={o.label}
            role="tab"
            aria-selected={after === o.v}
            onClick={() => choose(o.v)}
            className={clsx(
              "rounded-full px-4 py-2.5 text-sm font-black transition-all md:px-6",
              after === o.v ? "bg-slate-900 text-white shadow" : "text-slate-400 hover:text-slate-700",
            )}
          >
            {o.label}
          </button>
        ))}
      </div>

      <div
        className="relative mt-8 h-[340px] touch-pan-y select-none overflow-hidden rounded-[2.5rem] border border-slate-100 bg-white shadow-sm md:h-[380px]"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        onClick={() => choose(!after)}
      >
        {/* 標題列 */}
        <div className={clsx("absolute left-0 right-0 top-0 flex items-center justify-between px-6 pt-5 transition-opacity duration-500", after ? "opacity-100" : "opacity-0")}>
          <p className="text-sm font-black text-slate-900">我的卡包</p>
          <p className="text-sm font-black text-slate-500">
            6 張 · <span className="text-[#0EBE2C]">${total}</span>
          </p>
        </div>
        <p className={clsx("absolute left-0 right-0 top-5 text-center text-sm font-black text-slate-400 transition-opacity duration-500", after ? "opacity-0" : "opacity-100")}>
          抽屜裡的禮物卡……哪張還有錢？
        </p>

        {CARDS.map((c, i) => {
          const s = SCATTER[i];
          const col = i % 2;
          const row = Math.floor(i / 2);
          const style = after
            ? { left: `calc(${col * 50}% + ${col === 0 ? 20 : 6}px)`, top: `${64 + row * 92}px`, transform: "rotate(0deg)", width: "calc(50% - 26px)" }
            : { left: `${s.x}%`, top: `${s.y + 12}%`, transform: `rotate(${s.r}deg)`, width: "38%" };
          return (
            <div
              key={i}
              className={clsx("absolute flex h-[76px] items-center justify-between rounded-2xl border-2 px-4 shadow-md transition-all duration-700 ease-out", c.color)}
              style={{ ...style, transitionDelay: `${i * 60}ms` }}
            >
              <span className={clsx("text-xs font-black tracking-widest", c.tag)}>{c.m}</span>
              <span className="text-xl font-black text-slate-900">{after ? `$${c.a}` : "$?"}</span>
            </div>
          );
        })}
      </div>

      <div className="mt-6 grid grid-cols-3 gap-3 text-center">
        {[
          { a: "容易遺失", b: "雲端備份" },
          { a: "忘記餘額", b: "總餘額自動加總" },
          { a: "找半天", b: "依商家分類" },
        ].map((t) => (
          <div key={t.a} className="rounded-2xl bg-white px-2 py-3 text-xs font-black shadow-sm ring-1 ring-slate-100 md:text-sm">
            <span className={clsx("transition-colors", after ? "text-[#0EBE2C]" : "text-rose-400")}>{after ? t.b : t.a}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
