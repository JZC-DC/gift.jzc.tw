import { Check } from "lucide-react";
import { FakeBars } from "@/components/landing/CardMock";

/** 部落格插圖 (純裝飾)：示意卡片，條碼為隨機線條，不對應真實卡號 */
export function PlasticCard({ label = "7-11", seed = 21, tone = "orange", className = "" }: {
  label?: string;
  seed?: number;
  tone?: "orange" | "sky";
  className?: string;
}) {
  const color = tone === "orange" ? "border-orange-200 bg-orange-50 text-orange-600" : "border-sky-200 bg-sky-50 text-sky-600";
  return (
    <div className={`flex aspect-[1.58] flex-col justify-between rounded-2xl border-2 p-[8%] shadow-lg ${color} ${className}`}>
      <p className="flex items-center justify-between text-xs font-black tracking-widest">
        {label}
        <span className="tracking-normal text-slate-400">背面</span>
      </p>
      <div className="rounded-md bg-white p-1.5">
        <FakeBars seed={seed} className="h-8 md:h-9" />
      </div>
    </div>
  );
}

export function Phone({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-[2rem] bg-slate-900 p-2 shadow-2xl shadow-slate-900/25 ${className}`}>
      <div className="relative h-full overflow-hidden rounded-[1.6rem] bg-white px-3 pb-4 pt-7">
        <span className="absolute left-1/2 top-2 h-2.5 w-12 -translate-x-1/2 rounded-full bg-slate-900" />
        {children}
      </div>
    </div>
  );
}

/** 實體卡 → 手機條碼 */
export function CardToPhone({ className = "" }: { className?: string }) {
  return (
    <div className={`relative mx-auto h-[250px] w-full max-w-[340px] ${className}`} aria-hidden="true" data-nosnippet>
      <PlasticCard className="absolute left-0 top-[84px] w-[60%] -rotate-[10deg]" />
      <Phone className="absolute right-[4%] top-0 h-[250px] w-[132px] rotate-[5deg]">
        <p className="text-center text-xs font-black text-slate-500">7-11</p>
        <p className="mt-0.5 text-center text-2xl font-black tracking-tighter text-slate-900">
          <span className="text-sm text-[#0EBE2C]">$</span>100
        </p>
        <FakeBars seed={21} className="mt-3 h-14" />
        <span className="mx-auto mt-4 flex h-9 w-9 items-center justify-center rounded-full bg-[#34DA4F] text-white">
          <Check size={20} strokeWidth={3.5} />
        </span>
      </Phone>
    </div>
  );
}

/** 一疊不同商家的卡 */
export function CardStack({ className = "" }: { className?: string }) {
  return (
    <div className={`relative mx-auto h-[250px] w-full max-w-[340px] ${className}`} aria-hidden="true" data-nosnippet>
      <PlasticCard label="全家" tone="sky" seed={5} className="absolute left-[2%] top-[22px] w-[60%] -rotate-[14deg]" />
      <PlasticCard label="7-11" seed={33} className="absolute right-[2%] top-[48px] w-[60%] rotate-[9deg]" />
      <PlasticCard label="全家" tone="sky" seed={57} className="absolute left-[18%] top-[104px] w-[60%] -rotate-[3deg]" />
    </div>
  );
}
