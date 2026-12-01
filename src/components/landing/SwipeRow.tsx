"use client";

import { Children, useEffect, useRef, useState } from "react";
import { clsx } from "clsx";

/**
 * 手機：左右滑動的卡片列 (scroll-snap) 加上頁點；桌機 (md 以上)：交給 desktopClassName 排成格狀。
 */
export default function SwipeRow({
  children,
  desktopClassName,
  label,
}: {
  children: React.ReactNode;
  desktopClassName: string;
  label: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const items = Children.toArray(children);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onScroll = () => {
      const kids = Array.from(el.children) as HTMLElement[];
      const center = el.scrollLeft + el.clientWidth / 2;
      let best = 0;
      let bestDist = Infinity;
      kids.forEach((k, i) => {
        const d = Math.abs(k.offsetLeft + k.offsetWidth / 2 - center);
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      });
      setActive(best);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  const go = (i: number) => {
    const el = ref.current;
    const kid = el?.children[i] as HTMLElement | undefined;
    if (el && kid) el.scrollTo({ left: kid.offsetLeft - (el.clientWidth - kid.offsetWidth) / 2, behavior: "smooth" });
  };

  return (
    <div>
      <div
        ref={ref}
        aria-label={label}
        className={clsx(
          "-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          "[&>*]:w-[82%] [&>*]:shrink-0 [&>*]:snap-center",
          "md:mx-0 md:overflow-visible md:px-0 md:pb-0 md:[&>*]:w-auto",
          desktopClassName,
        )}
      >
        {children}
      </div>
      <div className="mt-4 flex justify-center gap-2 md:hidden" role="tablist" aria-label={`${label}頁點`}>
        {items.map((_, i) => (
          <button
            key={i}
            role="tab"
            aria-selected={active === i}
            aria-label={`第 ${i + 1} 張`}
            onClick={() => go(i)}
            className={clsx("h-2.5 rounded-full transition-all", active === i ? "w-6 bg-[#34DA4F]" : "w-2.5 bg-slate-300")}
          />
        ))}
      </div>
    </div>
  );
}
