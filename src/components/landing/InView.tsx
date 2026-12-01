"use client";

import { useEffect, useRef, useState } from "react";

/**
 * 捲到畫面中央時加上 data-inview="true"，讓手機上不需滑鼠移過就能播放動畫
 * (搭配 Tailwind 的 group-data-[inview=true]: 變體使用)。
 */
export default function InView({
  as: Tag = "div",
  className,
  children,
  once = false,
}: {
  as?: "div" | "article" | "section" | "li";
  className?: string;
  children: React.ReactNode;
  once?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
        if (entry.isIntersecting && once) io.disconnect();
      },
      { rootMargin: "-30% 0px -30% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [once]);

  return (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    <Tag ref={ref as any} data-inview={inView} className={className}>
      {children}
    </Tag>
  );
}
