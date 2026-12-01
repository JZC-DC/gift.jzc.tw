import { Smartphone, Lock, HardDrive, UserX, KeyRound } from "lucide-react";

/** 資料流向圖：手機加密 → 你的 Google Drive 隱藏資料夾；開發者伺服器不經手 */
export default function SecurityFlow() {
  return (
    <div className="relative rounded-[2.5rem] bg-slate-900 p-6 text-white md:p-10">
      <div className="grid items-center gap-4 md:grid-cols-[1fr_1.2fr_1fr] md:gap-0">
        {/* 手機 */}
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="relative flex h-20 w-20 items-center justify-center rounded-3xl bg-white/10">
            <Smartphone size={36} aria-hidden="true" />
            <span className="absolute -bottom-2 -right-2 flex h-9 w-9 items-center justify-center rounded-full bg-[#34DA4F] text-white shadow-lg">
              <Lock size={16} aria-hidden="true" />
            </span>
          </span>
          <p className="font-black">你的手機</p>
          <p className="text-xs text-slate-400">先用 AES-256-GCM 加密</p>
        </div>

        {/* 管線 */}
        <div className="relative mx-auto h-16 w-1 md:h-1 md:w-full" aria-hidden="true">
          <div className="absolute inset-0 rounded-full bg-gradient-to-b from-[#34DA4F] to-[#5CF777] opacity-40 md:bg-gradient-to-r" />
          <span className="zj-packet-y absolute -left-[7px] flex h-4 w-4 items-center justify-center rounded-full bg-[#5CF777] shadow-[0_0_14px_#5CF777] md:hidden" />
          <span className="zj-packet absolute -top-[7px] hidden h-4 w-4 -translate-x-1/2 rounded-full bg-[#5CF777] shadow-[0_0_14px_#5CF777] md:block" />
          <span className="absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-[calc(100%+12px)] whitespace-nowrap rounded-full bg-white/10 px-3 py-1 text-[11px] font-black text-[#5CF777] md:block">
            🔒 加密後才上傳
          </span>
        </div>

        {/* Drive */}
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="relative flex h-20 w-20 items-center justify-center rounded-3xl bg-white/10">
            <HardDrive size={36} aria-hidden="true" />
            <span className="absolute -bottom-2 -right-2 flex h-9 w-9 items-center justify-center rounded-full bg-amber-400 text-slate-900 shadow-lg">
              <KeyRound size={16} aria-hidden="true" />
            </span>
          </span>
          <p className="font-black">你的 Google Drive</p>
          <p className="text-xs text-slate-400">隱藏應用程式資料夾＋專屬隨機金鑰</p>
        </div>
      </div>

      <div className="mx-auto mt-8 flex max-w-md items-center gap-4 rounded-2xl border border-dashed border-rose-400/40 bg-rose-500/10 p-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-300">
          <UserX size={22} aria-hidden="true" />
        </span>
        <div>
          <p className="font-black text-rose-200">ZJ Card 開發者：看不到</p>
          <p className="text-xs text-rose-200/70">沒有自己的資料庫，不經手卡片、密碼與個資</p>
        </div>
      </div>
    </div>
  );
}
