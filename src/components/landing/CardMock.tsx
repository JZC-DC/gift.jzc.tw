/**
 * 官網示意用的卡片畫面 (純裝飾)。
 * 條碼為隨機線條圖樣，不對應任何真實卡號。
 */
function FakeBars({ seed }: { seed: number }) {
  const bars: { x: number; w: number }[] = [];
  let x = 0;
  let s = seed;
  while (x < 196) {
    s = (s * 9301 + 49297) % 233280;
    const w = 1 + (s % 3);
    bars.push({ x, w });
    x += w + 1 + ((s >> 3) % 3);
  }
  return (
    <svg viewBox="0 0 200 48" className="h-12 w-full" aria-hidden="true">
      {bars.map((b, i) => (
        <rect key={i} x={b.x} y={0} width={b.w} height={48} fill="#1e293b" />
      ))}
    </svg>
  );
}

export function MockCard({
  merchant,
  amount,
  seed,
  double = false,
  className = "",
}: {
  merchant: string;
  amount: number;
  seed: number;
  double?: boolean;
  className?: string;
}) {
  return (
    <div className={`relative overflow-hidden rounded-[2rem] border border-slate-100 bg-white p-5 shadow-[var(--card-shadow)] ${className}`}>
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.05]"
        style={{ backgroundImage: "radial-gradient(#34DA4F 1.2px, transparent 1.2px)", backgroundSize: "18px 18px" }}
      />
      <div className="relative text-center">
        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-300">{merchant}</p>
        <p className="mt-1 text-3xl font-black tracking-tighter text-slate-900">
          <span className="mr-0.5 text-base text-[#34DA4F]">$</span>
          {amount}
        </p>
      </div>
      <div className="relative my-4 h-px bg-slate-100" />
      <div className="relative space-y-3">
        <FakeBars seed={seed} />
        {double && <FakeBars seed={seed + 7} />}
        <p className="text-center text-[10px] font-bold tracking-widest text-slate-300">範例畫面 · 非真實卡號</p>
      </div>
    </div>
  );
}

export default function PhoneMock() {
  return (
    <div className="relative mx-auto w-[280px] md:w-[300px]" aria-label="ZJ Card 卡包畫面示意" role="img">
      <div className="absolute -inset-10 rounded-full bg-[#34DA4F]/20 blur-3xl" aria-hidden="true" />
      <div className="relative rounded-[3rem] border-[10px] border-slate-900 bg-slate-50 p-4 pb-6 shadow-2xl">
        <div className="mx-auto mb-4 h-5 w-24 rounded-full bg-slate-900" aria-hidden="true" />
        <div className="mb-3 flex items-center justify-between px-1">
          <p className="text-sm font-black text-slate-900">我的卡包</p>
          <p className="text-[10px] font-bold text-slate-400">12 張 · $1,850</p>
        </div>
        <div className="mb-4 flex gap-1.5 px-1 text-[10px] font-black">
          <span className="rounded-full bg-slate-900 px-2.5 py-1 text-white">全部</span>
          <span className="rounded-full bg-white px-2.5 py-1 text-slate-400">7-11</span>
          <span className="rounded-full bg-white px-2.5 py-1 text-slate-400">全家</span>
        </div>
        <MockCard merchant="7-11" amount={100} seed={42} />
        <div className="mt-3 h-10 rounded-t-[1.5rem] border border-b-0 border-slate-100 bg-white/70" aria-hidden="true" />
        <div className="mt-5 flex justify-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#34DA4F] text-2xl font-black text-white shadow-lg shadow-[#34DA4F]/40" aria-hidden="true">+</span>
        </div>
      </div>
    </div>
  );
}
