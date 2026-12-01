"use client";

import { useState } from "react";
import { clsx } from "clsx";
import { ChevronDown, Sparkles, Smartphone, Gift, ShieldCheck } from "lucide-react";
import type { QAGroup } from "@/lib/site";

const ICONS: Record<string, typeof Sparkles> = {
  basic: Sparkles,
  usage: Smartphone,
  shareholder: Gift,
  security: ShieldCheck,
};

/**
 * 分類常見問題：所有答案都在 HTML 裡 (只用 CSS 隱藏)，搜尋引擎與 AI 都讀得到。
 */
export default function FaqTabs({ groups, initial }: { groups: QAGroup[]; initial?: string }) {
  const [active, setActive] = useState(initial ?? groups[0].id);

  return (
    <div>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 md:mx-0 md:justify-center md:px-0" role="tablist" aria-label="常見問題分類">
        {groups.map((g) => {
          const Icon = ICONS[g.id] ?? Sparkles;
          return (
            <button
              key={g.id}
              role="tab"
              aria-selected={active === g.id}
              aria-controls={`faq-${g.id}`}
              onClick={() => setActive(g.id)}
              className={clsx(
                "flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-black transition-all",
                active === g.id ? "bg-slate-900 text-white shadow-lg" : "bg-white text-slate-500 ring-1 ring-slate-100 hover:text-slate-900",
              )}
            >
              <Icon size={16} aria-hidden="true" /> {g.label}
              <span className={clsx("rounded-full px-1.5 text-[10px]", active === g.id ? "bg-white/20" : "bg-slate-100")}>{g.items.length}</span>
            </button>
          );
        })}
      </div>

      {groups.map((g) => (
        <div key={g.id} id={`faq-${g.id}`} role="tabpanel" className={clsx("mt-6 space-y-3", active === g.id ? "block" : "hidden")}>
          <h3 className="sr-only">{g.label}</h3>
          {g.items.map((f, i) => (
            <details key={f.q} className="group rounded-3xl border border-slate-100 bg-white p-5 transition-shadow open:shadow-md md:p-6" open={i === 0}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
                <span className="flex items-center gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#34DA4F]/10 text-xs font-black text-[#0EBE2C]">Q</span>
                  <h4 className="text-base font-black">{f.q}</h4>
                </span>
                <ChevronDown size={20} className="shrink-0 text-slate-400 transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <p className="mt-3 pl-10 text-sm leading-relaxed text-slate-600">{f.a}</p>
            </details>
          ))}
        </div>
      ))}
    </div>
  );
}
