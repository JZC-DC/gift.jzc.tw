"use client";

import { useEffect, useState } from "react";
import { clsx } from "clsx";
import LoginButton from "./LoginButton";

/**
 * 手機底部固定登入列：捲過開場區塊後出現，到頁尾大按鈕時收起。桌機不顯示。
 */
export default function MobileCTA({ showAfterId, hideAtId }: { showAfterId: string; hideAtId: string }) {
  const [pastHero, setPastHero] = useState(false);
  const [atEnd, setAtEnd] = useState(false);

  useEffect(() => {
    const hero = document.getElementById(showAfterId);
    const end = document.getElementById(hideAtId);
    const ios: IntersectionObserver[] = [];
    if (hero) {
      const io = new IntersectionObserver(([e]) => setPastHero(!e.isIntersecting && e.boundingClientRect.top < 0));
      io.observe(hero);
      ios.push(io);
    }
    if (end) {
      const io = new IntersectionObserver(([e]) => setAtEnd(e.isIntersecting));
      io.observe(end);
      ios.push(io);
    }
    return () => ios.forEach((io) => io.disconnect());
  }, [showAfterId, hideAtId]);

  const visible = pastHero && !atEnd;

  return (
    <div
      className={clsx(
        "fixed inset-x-0 bottom-0 z-50 border-t border-slate-100 bg-white/90 px-4 pt-3 backdrop-blur-xl transition-transform duration-300 md:hidden",
        "pb-[calc(0.75rem+env(safe-area-inset-bottom))]",
        visible ? "translate-y-0" : "translate-y-full",
      )}
      inert={!visible}
    >
      <LoginButton className="w-full py-3.5" />
    </div>
  );
}
