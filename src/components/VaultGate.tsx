"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import { Eye, EyeOff, KeyRound, LogOut, RefreshCw, ShieldCheck, AlertTriangle } from "lucide-react";
import { useVaultStore } from "@/store/useVaultStore";
import { useAuthStore } from "@/store/useAuthStore";
import { useCardStore } from "@/store/useCardStore";
import { MIN_PASSWORD_LENGTH, validatePassword } from "@/lib/vault";
import { resetCloudData } from "@/lib/resetSync";
import { clearDeviceKeys } from "@/lib/keyStore";

/**
 * 同步密碼畫面
 * - needs-setup：首次使用或從舊版升級，設定同步密碼
 * - locked：此裝置尚未解鎖，輸入同步密碼
 */
export default function VaultGate() {
  const status = useVaultStore((s) => s.status);
  const user = useAuthStore((s) => s.user);

  if (!user || (status !== "needs-setup" && status !== "locked")) return null;

  return (
    <div className="fixed inset-0 z-[200] bg-slate-50 overflow-y-auto">
      <div className="min-h-full flex flex-col items-center justify-center px-6 pb-10 pt-[calc(2.5rem+env(safe-area-inset-top))]">
        <div className="w-full max-w-sm">
          {status === "needs-setup" ? <SetupForm /> : <UnlockForm />}
          <button
            onClick={async () => {
              await clearDeviceKeys();
              await signOut({ callbackUrl: "/" });
            }}
            className="mt-6 w-full flex items-center justify-center gap-2 text-xs font-black text-slate-400 hover:text-slate-700 py-3"
          >
            <LogOut size={14} /> 登出 {user.email}
          </button>
        </div>
      </div>
    </div>
  );
}

function PasswordInput({
  value,
  onChange,
  placeholder,
  autoComplete,
  autoFocus,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  autoComplete: string;
  autoFocus?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input
        type={visible ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        autoFocus={autoFocus}
        className="w-full bg-white border border-slate-200 rounded-2xl pl-4 pr-12 py-4 text-base font-bold outline-none focus:border-[#34DA4F] focus:ring-4 focus:ring-[#34DA4F]/10 transition-all"
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "隱藏密碼" : "顯示密碼"}
        className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-slate-300 hover:text-slate-600"
      >
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

function Header({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center text-center mb-8">
      <div className="w-16 h-16 rounded-[1.6rem] bg-[#34DA4F]/10 text-[#34DA4F] flex items-center justify-center mb-5 border border-[#34DA4F]/10">
        {icon}
      </div>
      <h1 className="text-2xl font-black tracking-tight text-slate-900">{title}</h1>
      <div className="text-sm text-slate-500 font-bold leading-relaxed mt-3">{children}</div>
    </div>
  );
}

function ErrorText({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-xs font-black text-red-500 px-1">
      {message}
    </p>
  );
}

function SubmitButton({ busy, disabled, busyText, children }: { busy: boolean; disabled?: boolean; busyText: string; children: React.ReactNode }) {
  return (
    <button
      type="submit"
      disabled={busy || disabled}
      className="w-full bg-gradient-to-b from-[#5CF777] via-[#34DA4F] to-[#0EBE2C] text-white font-black rounded-2xl py-4 flex items-center justify-center gap-2 shadow-xl shadow-[#34DA4F]/20 active:scale-95 transition-all disabled:opacity-50 disabled:active:scale-100"
    >
      {busy ? (
        <>
          <RefreshCw size={16} className="animate-spin" /> {busyText}
        </>
      ) : (
        children
      )}
    </button>
  );
}

function SetupForm() {
  const { submitPassword, busy, error, legacyCardCount } = useVaultStore();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [acknowledged, setAcknowledged] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validatePassword(password);
    if (err) return setLocalError(err);
    if (password !== confirm) return setLocalError("兩次輸入的同步密碼不一致");
    if (!acknowledged) return setLocalError("請先勾選確認您已了解密碼無法找回");
    setLocalError(null);
    submitPassword(password);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Header icon={<ShieldCheck size={30} />} title="設定同步密碼">
        為了讓雲端上的卡片只有您能解開，請設定一組同步密碼。
        {legacyCardCount > 0 && (
          <span className="block mt-2 text-slate-700">
            您雲端上的 {legacyCardCount} 張卡片會在設定後，自動以新密碼重新加密。
          </span>
        )}
      </Header>

      <PasswordInput value={password} onChange={setPassword} placeholder={`同步密碼（至少 ${MIN_PASSWORD_LENGTH} 個字元）`} autoComplete="new-password" autoFocus />
      <PasswordInput value={confirm} onChange={setConfirm} placeholder="再次輸入同步密碼" autoComplete="new-password" />

      <div className="flex gap-3 bg-amber-50 border border-amber-100 rounded-2xl p-4">
        <AlertTriangle size={18} className="text-amber-500 shrink-0 mt-0.5" />
        <p className="text-xs text-amber-700 font-bold leading-relaxed">
          同步密碼不會上傳，開發者也無法替您找回。忘記密碼時只能清空雲端資料重新開始，請務必牢記或存放在密碼管理工具中。
        </p>
      </div>

      <label className="flex items-center gap-3 px-1 text-xs font-black text-slate-600 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={acknowledged}
          onChange={(e) => setAcknowledged(e.target.checked)}
          className="w-4 h-4 accent-[#34DA4F]"
        />
        我已了解同步密碼無法找回
      </label>

      <ErrorText message={localError || error} />

      <SubmitButton busy={busy} busyText="加密中...">
        <ShieldCheck size={18} /> 啟用加密保護
      </SubmitButton>

      <p className="text-[11px] text-slate-400 font-bold text-center leading-relaxed">
        在其他裝置登入時，輸入同一組同步密碼即可解鎖。
      </p>
    </form>
  );
}

function UnlockForm() {
  const { submitPassword, busy, error } = useVaultStore();
  const user = useAuthStore((s) => s.user);
  const cloudFileIds = useCardStore((s) => s.cloudFileIds);
  const [password, setPassword] = useState("");
  const [showReset, setShowReset] = useState(false);
  const [resetInput, setResetInput] = useState("");
  const [resetting, setResetting] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return;
    submitPassword(password);
  };

  const handleReset = async () => {
    if (resetInput !== "RESET" || !user?.driveToken) return;
    setResetting(true);
    setResetError(null);
    try {
      await resetCloudData(user.driveToken, cloudFileIds);
      window.location.reload();
    } catch (e: any) {
      setResetError(`重設失敗：${e?.message || e}`);
      setResetting(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Header icon={<KeyRound size={30} />} title="輸入同步密碼">
          這台裝置需要同步密碼，才能解開您雲端上的卡片。
        </Header>

        <PasswordInput value={password} onChange={setPassword} placeholder="同步密碼" autoComplete="current-password" autoFocus />

        <ErrorText message={error} />

        <SubmitButton busy={busy} disabled={!password} busyText="解鎖中...">
          <KeyRound size={18} /> 解鎖
        </SubmitButton>
      </form>

      {!showReset ? (
        <button onClick={() => setShowReset(true)} className="text-xs font-black text-slate-400 hover:text-slate-700 py-2">
          忘記同步密碼？
        </button>
      ) : (
        <div className="flex flex-col gap-3 bg-red-50 border border-red-100 rounded-2xl p-4">
          <p className="text-xs text-red-600 font-bold leading-relaxed">
            沒有同步密碼就無法解開資料。您可以清空雲端同步資料並重新開始，所有已存的卡片將會永久刪除且無法復原。
            如確定要重設，請輸入 <span className="font-black">RESET</span>。
          </p>
          <input
            value={resetInput}
            onChange={(e) => setResetInput(e.target.value)}
            placeholder="RESET"
            autoCapitalize="characters"
            className="w-full bg-white border border-red-200 rounded-xl px-4 py-3 text-sm font-black outline-none"
          />
          <ErrorText message={resetError} />
          <div className="flex gap-2">
            <button
              onClick={() => {
                setShowReset(false);
                setResetInput("");
              }}
              className="flex-1 py-3 rounded-xl bg-white border border-slate-200 text-xs font-black text-slate-500"
            >
              取消
            </button>
            <button
              onClick={handleReset}
              disabled={resetInput !== "RESET" || resetting}
              className="flex-1 py-3 rounded-xl bg-red-500 text-white text-xs font-black disabled:opacity-40"
            >
              {resetting ? "重設中..." : "清空並重新開始"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
