"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Image from "next/image";
import { clsx } from "clsx";
import { CreditCard, Maximize2, ScanLine, Settings } from "lucide-react";
import { FakeBars } from "./CardMock";

/**
 * 首頁 Hero 的手機示意 (純示意)
 * 實體卡從左側滑進手機，跨過手機邊框的部分就變成 App 裡的電子卡。
 * 實體卡與電子卡疊在同一個座標上，共用 --x 位移，所以條碼會剛好接在一起。
 * 自動循環播放，也可以直接拖曳卡片。
 */
const DEMO_CARDS = [
  { merchant: "7-11", amount: 100, seed: 42, skin: "from-orange-400 to-orange-600" },
  { merchant: "全家", amount: 200, seed: 77, skin: "from-sky-400 to-sky-600" },
  { merchant: "7-11", amount: 50, seed: 23, skin: "from-orange-400 to-orange-600" },
  { merchant: "全家", amount: 100, seed: 11, skin: "from-sky-400 to-sky-600" },
];

// 位移：0 = 完全收進手機，負值 = 還在手機左邊
const X_OUT = -330;
const X_HALF = -138;
const CARD_GAP = 252; // 前一張卡被新卡往右推的間距
const START = { count: 12, total: 1850 };

type Phase = "in" | "hold" | "through" | "stored" | "drag";
const DURATION: Record<Exclude<Phase, "drag">, number> = { in: 900, hold: 1100, through: 750, stored: 2300 };

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function Bars({ seed }: { seed: number }) {
  return (
    <>
      <FakeBars seed={seed} className="h-[42px]" />
      <FakeBars seed={seed + 5} className="mt-3 h-[26px]" />
    </>
  );
}

function DigitalCard({ card, open, transform }: { card: (typeof DEMO_CARDS)[number]; open: boolean; transform: string }) {
  const shown = clsx("transition-opacity duration-500", open ? "opacity-100" : "opacity-0");
  return (
    <div className="absolute left-[21px] top-[215px] h-[158px] w-[236px]" style={{ transform }}>
      <div className={clsx("zj-digital absolute inset-x-0 rounded-[22px] bg-white", open ? "-bottom-[62px] -top-[56px]" : "bottom-0 top-0")} />
      <p className={clsx("absolute inset-x-4 top-2.5 flex justify-between text-[13px] font-black text-slate-900 transition-opacity duration-200", open ? "opacity-0" : "opacity-100")}>
        <span>{card.merchant}</span>
        <span>${card.amount}</span>
      </p>
      <div className={clsx("absolute inset-x-0 -top-[40px] text-center", shown)}>
        <p className="text-[11px] font-bold text-slate-500">{card.merchant}</p>
        <p className="text-[32px] font-black leading-tight tracking-tight text-slate-900">
          <span className="mr-0.5 text-[16px] text-[#0EBE2C]">$</span>
          {card.amount}
        </p>
      </div>
      <Maximize2 size={14} className={clsx("absolute -top-[36px] right-4 text-slate-400", shown)} />
      <div className="absolute inset-x-0 bottom-0 top-[38px] px-5 pt-3">
        <Bars seed={card.seed} />
      </div>
      <p className={clsx("absolute inset-x-5 -bottom-[46px] rounded-[14px] bg-slate-100 py-2.5 text-center text-[10px] font-bold text-slate-500", shown)}>
        結帳時點一下放大
      </p>
    </div>
  );
}

export default function ScanDemo() {
  const root = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [stored, setStored] = useState(false);
  const [wallet, setWallet] = useState(START);

  // 動畫狀態放在 ref，逐格更新時不重新渲染
  const anim = useRef({ phase: "hold" as Phase, t0: 0, from: X_HALF, x: X_HALF, index: 0, grabX: 0, scale: 1 });

  const place = (x: number) => {
    anim.current.x = x;
    root.current?.style.setProperty("--x", `${x}px`);
  };
  const go = (phase: Phase) => {
    const a = anim.current;
    a.phase = phase;
    a.from = a.x;
    a.t0 = performance.now();
  };
  const store = () => {
    const card = DEMO_CARDS[anim.current.index % DEMO_CARDS.length];
    place(0);
    setStored(true);
    setWallet((w) => ({ count: w.count + 1, total: w.total + card.amount }));
    go("stored");
  };

  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const a = anim.current;
      if (a.phase === "drag") return;
      const t = Math.min(1, Math.max(0, (now - a.t0) / DURATION[a.phase]));
      if (a.phase === "in") place(a.from + (X_HALF - a.from) * easeOut(t));
      if (a.phase === "through") place(a.from * (1 - easeInOut(t)));
      if (t < 1) return;
      if (a.phase === "in") go("hold");
      else if (a.phase === "hold") go("through");
      else if (a.phase === "through") store();
      else {
        // 換下一張：剛收好的卡變成「前一張」，留在原位等新卡推開
        a.index += 1;
        flushSync(() => {
          setIndex(a.index);
          setStored(false);
          if (a.index % DEMO_CARDS.length === 0) setWallet(START);
        });
        place(X_OUT);
        go("in");
      }
    };

    // 只有出現在畫面上時才播放
    const io = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      if (!entry.isIntersecting) return;
      if (anim.current.phase !== "drag") go(anim.current.phase);
      raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const a = anim.current;
    if (a.phase === "stored") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    // 外層用 scale 縮放，拖曳距離要換算回卡片自己的座標
    const holder = root.current?.parentElement;
    a.scale = (holder && parseFloat(getComputedStyle(holder).scale)) || 1;
    a.grabX = e.clientX / a.scale - a.x;
    a.phase = "drag";
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const a = anim.current;
    if (a.phase !== "drag") return;
    place(Math.min(0, Math.max(X_OUT, e.clientX / a.scale - a.grabX)));
  };
  const onPointerUp = () => {
    const a = anim.current;
    if (a.phase !== "drag") return;
    if (a.x > -40) store();
    else go(a.x > X_HALF - 20 ? "through" : "in");
  };

  const card = DEMO_CARDS[index % DEMO_CARDS.length];
  const previous = DEMO_CARDS[(index + DEMO_CARDS.length - 1) % DEMO_CARDS.length];

  return (
    <div
      ref={root}
      className="zj-stage relative h-[640px] w-[300px] select-none"
      style={{ ["--x" as string]: `${X_HALF}px` }}
      data-nosnippet
      role="img"
      aria-label="示意動畫：實體禮物卡滑進手機後，變成 ZJ Card 卡包裡的電子卡，張數與總餘額自動增加"
    >
      {/* 手機落在底色上的影子 */}
      <div className="zj-phone-shadow absolute inset-x-3 bottom-0 top-8 rounded-[54px]" />

      {/* 實體卡：在手機後面 */}
      <div
        className="absolute left-[32px] top-[226px] h-[158px] w-[236px] cursor-grab touch-pan-y active:cursor-grabbing"
        style={{ transform: "translateX(var(--x))", opacity: `calc((var(--x) / 1px + ${-X_OUT}) / 60)`, visibility: stored ? "hidden" : "visible" }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div className={clsx("zj-plastic absolute inset-0 rounded-[14px] bg-gradient-to-br", card.skin)}>
          <p className="absolute left-4 top-2.5 text-[13px] font-black text-white">{card.merchant} 禮物卡</p>
          <p className="absolute right-4 top-2.5 text-[13px] font-black text-white">${card.amount}</p>
          <div className="absolute inset-x-0 bottom-0 top-[38px] rounded-b-[14px] bg-[#fffdf8] px-5 pt-3">
            <Bars seed={card.seed} />
            <p className="mt-1.5 text-center text-[9px] font-bold text-slate-500">範例，非真實卡號</p>
          </div>
        </div>
      </div>

      {/* 手機 */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <span className="zj-key absolute -left-[2px] top-[118px] h-[24px] w-[4px] rounded-l-[2px]" />
        <span className="zj-key absolute -left-[2px] top-[164px] h-[46px] w-[4px] rounded-l-[2px]" />
        <span className="zj-key absolute -left-[2px] top-[400px] h-[46px] w-[4px] rounded-l-[2px]" />
        <span className="zj-key absolute -right-[2px] top-[186px] h-[74px] w-[4px] rounded-r-[2px]" />
        <div className="zj-frame absolute inset-0 rounded-[52px]" />
        <div className="absolute inset-[4px] rounded-[48px] bg-black" />

        <div className="absolute inset-[11px] overflow-hidden rounded-[41px] bg-slate-50">
          <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-[#34DA4F]/20 to-transparent" />

          {/* 狀態列 */}
          <div className="absolute inset-x-0 top-[13px] flex items-center justify-between px-7 text-[12px] font-bold text-slate-900">
            <span>9:41</span>
            <span className="flex h-[10px] w-[21px] items-center rounded-[3px] border border-slate-900/50 p-[1.5px]">
              <span className="h-full w-[80%] rounded-[1px] bg-slate-900" />
            </span>
          </div>
          <span className="absolute left-1/2 top-[10px] h-[24px] w-[80px] -translate-x-1/2 rounded-full bg-black">
            <span className="zj-lens absolute right-[7px] top-[7px] h-[10px] w-[10px] rounded-full" />
          </span>

          {/* App 頁首 */}
          <div className="absolute inset-x-5 top-[50px] flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Image src="/logo.png" alt="" width={48} height={48} className="h-6 w-6" priority />
              <span className="text-[14px] font-black tracking-tight text-slate-900">ZJ Card</span>
            </span>
            <span className="flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[9px] font-bold text-slate-500 shadow-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-[#34DA4F]" /> 已同步
            </span>
          </div>

          {/* 總餘額 */}
          <div className="absolute inset-x-0 top-[88px] text-center">
            <p className="text-[34px] font-black leading-none tracking-tight text-slate-900 tabular-nums">
              <span className="mr-0.5 text-[18px] text-[#0EBE2C]">$</span>
              {wallet.total.toLocaleString()}
            </p>
            <p className="mt-1.5 text-[11px] font-bold text-slate-500 tabular-nums">{wallet.count} 張禮物卡</p>
          </div>

          {/* 電子卡：和實體卡同一個座標，收進來後展開成 App 的卡片 */}
          <DigitalCard card={previous} open transform={`translateX(max(0px, calc(var(--x) + ${CARD_GAP}px)))`} />
          <DigitalCard key={index} card={card} open={stored} transform="translateX(var(--x))" />

          {/* 底部導覽列 */}
          <div className="absolute inset-x-0 bottom-0 flex h-[84px] items-start justify-between border-t border-slate-100 bg-white px-11 pt-4">
            <CreditCard size={24} className="text-[#0EBE2C]" />
            <span className="-mt-9 flex h-[52px] w-[52px] items-center justify-center rounded-full border-4 border-white bg-gradient-to-b from-[#5CF777] via-[#34DA4F] to-[#0EBE2C] text-white shadow-lg shadow-[#0EBE2C]/25">
              <ScanLine size={22} />
            </span>
            <Settings size={24} className="text-slate-300" />
          </div>

          <div className="zj-glare absolute inset-0" />
        </div>
      </div>
    </div>
  );
}
