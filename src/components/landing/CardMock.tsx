/**
 * 官網示意用的卡片畫面 (純裝飾)。
 * 條碼為隨機線條圖樣，不對應任何真實卡號。
 */
export function FakeBars({ seed, className = "h-12" }: { seed: number; className?: string }) {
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
    <svg viewBox="0 0 200 48" preserveAspectRatio="none" className={`w-full ${className}`} aria-hidden="true">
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
        <p className="text-center text-[10px] font-bold tracking-widest text-slate-300" data-nosnippet>範例畫面 · 非真實卡號</p>
      </div>
    </div>
  );
}
