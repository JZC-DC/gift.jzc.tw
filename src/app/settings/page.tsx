"use client";

import { useAuthStore } from "@/store/useAuthStore";
import { useCardStore } from "@/store/useCardStore";
import { useRouter } from "next/navigation";
import { useState, useMemo, useRef, useEffect } from "react";
import { signOut } from "next-auth/react";
import { 
  ChevronLeft, LogOut, Trash2, Plus, Store, RotateCcw, 
  RefreshCw, ShieldCheck, ChevronRight, CheckCircle2, 
  Terminal, AlertTriangle, Zap, Trash, Lock, HeartHandshake,
  UserX, ShieldAlert, X, KeyRound
} from "lucide-react";
import { VERSION } from "@/constants/version";
import { writeDriveText, deleteOldRevisions } from "@/lib/driveFile";
import { resetCloudData } from "@/lib/resetSync";
import { clearDeviceKeys } from "@/lib/keyStore";
import { changeVaultPassword, encryptEnvelope, validatePassword, WrongPasswordError, MIN_PASSWORD_LENGTH } from "@/lib/vault";
import { useVaultStore } from "@/store/useVaultStore";

export default function SettingsPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { 
    cards, cloudFileIds, customMerchants, addCustomMerchant, 
    restoreFromTrash, deletePermanently, syncLogs, setCards 
  } = useCardStore();
  
  const [newMerchant, setNewMerchant] = useState("");
  const [showLogs, setShowLogs] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteInput, setDeleteInput] = useState("");
  const logEndRef = useRef<HTMLDivElement>(null);

  const trashCards = cards.filter(c => c.deletedAt !== null);
  const activeCards = cards.filter(c => c.deletedAt === null);

  useEffect(() => {
    if (showLogs) {
      logEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [syncLogs, showLogs]);

  /** 
   * v2.29.0 商家統計優化
   * 1. 確保 7-11 始終置頂
   * 2. 如果沒有 7-11 卡片，也顯示一個 0 元的 7-11
   */
  const merchantStats = useMemo(() => {
    const stats: Record<string, number> = { "7-11": 0 };
    
    activeCards.forEach(card => {
      stats[card.merchant] = (stats[card.merchant] || 0) + card.amount;
    });

    customMerchants.forEach(m => {
      if (!(m in stats)) stats[m] = 0;
    });

    return Object.entries(stats).sort(([nameA], [nameB]) => {
      if (nameA === "7-11") return -1;
      if (nameB === "7-11") return 1;
      return nameA.localeCompare(nameB);
    });
  }, [activeCards, customMerchants]);

  const totalBalance = useMemo(() => {
    return activeCards.reduce((sum, c) => sum + c.amount, 0);
  }, [activeCards]);

  const handleAddMerchant = () => {
    // v2.29.0 暫時鎖定
    return;
  };

  const handleLogout = async () => {
    // 登出時移除此裝置記住的資料金鑰，下次登入需重新輸入同步密碼
    await clearDeviceKeys();
    await signOut({ callbackUrl: "/" });
  };

  /**
   * 永久刪除帳號 (Delete Account)
   * 1. 刪除雲端檔案
   * 2. 清除本地所有資料
   * 3. 登出帳號
   */
  const handleDeleteAccount = async () => {
    if (deleteInput !== "DELETE") return;
    if (!user?.driveToken) {
      alert("⚠️ 登入逾期，請重新登入後再試。");
      return;
    }

    setIsDeletingAccount(true);
    try {
      // 1. 刪除雲端檔案 2. 清毀本地金鑰與資料
      await resetCloudData(user.driveToken, cloudFileIds);
      setCards([]);
      
      // 3. 登出並返回首頁
      await signOut({ callbackUrl: "/" });
    } catch (e: any) {
      alert("❌ 刪除失敗: " + e.message);
      setIsDeletingAccount(false);
    }
  };

  const handleResetCloudSync = async () => {
    if (!user?.driveToken) return;
    
    const confirmed = window.confirm(
      "⚠️ 警告：這將永久刪除雲端上的同步資料，並清空此設備的卡片。確定要重設嗎？"
    );
    if (!confirmed) return;

    setIsResetting(true);
    try {
      await resetCloudData(user.driveToken, cloudFileIds);
      setCards([]);
      
      alert("✅ 雲端資料已清空。即將重新整理頁面...");
      window.location.reload();
    } catch (e: any) {
      alert("❌ 重設失敗: " + e.message);
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-gray-50 flex flex-col font-sans text-gray-900 pb-12">
      <DeleteAccountModal 
        isOpen={showDeleteModal} 
        onClose={() => setShowDeleteModal(false)} 
        onConfirm={handleDeleteAccount}
        isDeleting={isDeletingAccount}
        input={deleteInput}
        setInput={setDeleteInput}
      />
      
      <div className="max-w-2xl mx-auto w-full sticky top-0 z-50">
        <header className="px-4 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-6 flex items-center gap-4 bg-gray-50/80 backdrop-blur-md">
          <button onClick={() => router.back()} className="p-2 -ml-2 text-gray-500 active:scale-95 transition-transform">
            <ChevronLeft size={28} />
          </button>
          <h1 className="text-xl font-black tracking-tight text-slate-800">設定中心</h1>
        </header>
      </div>

      <main className="p-4 flex flex-col gap-6">
        
        {/* 會員身分卡片 */}
        <section className="bg-white p-7 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col gap-5 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#34DA4F]/5 rounded-full blur-2xl -mr-8 -mt-8" />
          <div className="flex items-center gap-4 relative z-10">
             <div className="w-14 h-14 bg-[#34DA4F]/10 text-[#34DA4F] rounded-2xl flex items-center justify-center font-black text-xl border border-[#34DA4F]/10">
                {user?.email?.charAt(0).toUpperCase() || "U"}
             </div>
             <div>
               <h2 className="font-black text-lg text-slate-800">{user?.displayName || "Member"}</h2>
               <p className="text-xs text-slate-400 font-bold">{user?.email}</p>
             </div>
          </div>
          <div className="flex justify-between items-end pt-5 border-t border-slate-50 relative z-10">
             <div className="space-y-1">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-300">總資產估算</p>
                <p className="text-3xl font-black tracking-tighter text-slate-800">
                   <span className="text-sm font-black mr-1 text-[#34DA4F]">$</span>
                   {totalBalance.toLocaleString()}
                </p>
             </div>
             <div className="text-right">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-300">持有卡片</p>
                <p className="text-lg font-black text-slate-600">{activeCards.length} <span className="text-[10px] text-slate-300">張</span></p>
             </div>
          </div>
        </section>

        {/* 雲端同步狀態 (v2.24.0 重設工具整合版) */}
        <section className="bg-white p-7 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col gap-5 relative overflow-hidden">
           <div className="flex justify-between items-center z-10">
              <div className="space-y-1">
                 <h3 className="text-[10px] font-black text-[#34DA4F] uppercase tracking-[0.2em]">Synchronization</h3>
                 <div className="flex items-center gap-2">
                    <p className="text-xl font-black text-slate-800">帳號自動同步</p>
                 </div>
              </div>
              <div className="flex gap-2">
                 <div className="px-3 py-1.5 bg-[#34DA4F]/10 text-[#34DA4F] rounded-full border border-[#34DA4F]/10 flex items-center gap-1.5">
                    <CheckCircle2 size={14} />
                    <span className="text-[10px] font-black uppercase tracking-widest">正常運作</span>
                 </div>
                 <button 
                  onClick={() => setShowLogs(!showLogs)}
                  className="p-3 bg-slate-50 text-slate-400 rounded-2xl border border-slate-100 active:scale-95 transition-all"
                >
                  <Terminal size={18} />
                </button>
              </div>
           </div>

           {showLogs && (
             <div className="flex flex-col gap-3 animate-in fade-in slide-in-from-top-1 duration-200">
                <div className="bg-slate-900 rounded-2xl p-4 font-mono text-[10px] leading-relaxed max-h-[160px] overflow-y-auto custom-scrollbar">
                   {syncLogs.length === 0 ? (
                      <p className="text-slate-500 italic">連線中...</p>
                   ) : (
                      syncLogs.map((log, i) => (
                        <p key={i} className={log.includes("❌") || log.includes("🔥") ? "text-red-400" : log.includes("✅") ? "text-[#34DA4F]" : "text-slate-400"}>
                          {log}
                        </p>
                      ))
                   )}
                   <div ref={logEndRef} />
                </div>
                
                {/* 開發者測試工具：重設按鈕 */}
                <button 
                  onClick={handleResetCloudSync}
                  disabled={isResetting}
                  className="flex items-center justify-center gap-2 w-full py-4 bg-red-50 text-red-500 rounded-2xl border border-red-100 font-black text-xs uppercase tracking-widest active:scale-95 disabled:opacity-50 transition-all"
                >
                  {isResetting ? (
                    <RefreshCw size={14} className="animate-spin" />
                  ) : (
                    <Zap size={14} />
                  )}
                  重設雲端同步並清空資料
                </button>
             </div>
           )}

           <div className="flex items-start gap-2 bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <ShieldCheck size={16} className="text-[#34DA4F] shrink-0 mt-0.5" />
              <p className="text-[10px] text-slate-400 font-bold leading-normal italic">
                雲端資料以您的同步密碼加密，只有您能解開。如果您需要重新開始，請點選終端機圖示展開重設選項。
              </p>
           </div>
        </section>

        <SyncPasswordSection />

        {/* 商家管理 (v2.29.0 Lockdown) */}
        <section>
          <h3 className="text-xs font-black text-slate-400 mb-3 px-2 flex items-center gap-2 uppercase tracking-widest leading-none">
            <Store size={14} /> 商家餘額與管理
          </h3>
          <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col gap-6">
            <div className="relative group">
              <div className="flex gap-2 opacity-50 pointer-events-none grayscale">
                <input 
                  type="text" 
                  disabled
                  placeholder="自訂商家功能 (待開發)..." 
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-[1.2rem] px-4 py-3 text-sm font-bold outline-none"
                />
                <button 
                  disabled
                  className="bg-slate-800 text-[#34DA4F] px-5 rounded-[1.2rem] font-black flex items-center justify-center"
                >
                  <Plus size={20} />
                </button>
              </div>
              <div className="absolute inset-0 flex items-center justify-center">
                 <div className="bg-slate-900/80 backdrop-blur-sm px-4 py-2 rounded-xl border border-slate-700 flex items-center gap-2 shadow-2xl">
                    <Lock size={14} className="text-[#34DA4F]" />
                    <span className="text-[10px] font-black text-white uppercase tracking-widest">自訂商家功能待開發中</span>
                 </div>
              </div>
            </div>

            <div className="flex flex-col gap-2">
               {merchantStats.map(([name, amount]) => (
                  <div key={name} className={`flex justify-between items-center py-4 px-5 rounded-2xl border ${name === "7-11" ? "bg-slate-900 border-slate-900 shadow-lg" : "bg-slate-50/50 border-slate-50"}`}>
                     <span className={`font-black text-sm ${name === "7-11" ? "text-[#34DA4F]" : "text-slate-600"}`}>
                       {name} {name === "7-11" && " (主要)"}
                     </span>
                     <div className="flex items-center gap-1.5">
                        <span className={`text-[10px] font-black ${name === "7-11" ? "text-[#34DA4F]" : "text-[#34DA4F]/60"}`}>$</span>
                        <span className={`font-black text-base ${name === "7-11" ? "text-white" : "text-slate-800"}`}>{amount.toLocaleString()}</span>
                     </div>
                  </div>
               ))}
            </div>
          </div>
        </section>

        {/* 資源回收桶 */}
        <section>
          <h3 className="text-xs font-black text-slate-400 mb-3 px-2 flex items-center gap-2 uppercase tracking-widest">
            <Trash2 size={14} /> 已廢棄卡片
          </h3>
          <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col gap-4">
            {trashCards.length === 0 ? (
              <p className="text-slate-300 text-xs font-bold text-center py-4 uppercase tracking-widest leading-loose">回收桶空空如也</p>
            ) : (
              <div className="flex flex-col gap-3">
                {trashCards.map(card => (
                  <div key={card.id} className="flex justify-between items-center p-4 border border-slate-50 rounded-2xl bg-slate-50/50">
                    <div className="overflow-hidden">
                      <h4 className="font-black text-slate-700 truncate text-sm">{card.merchant} - ${card.amount}</h4>
                      <p className="text-[10px] text-slate-300 font-bold mt-1 truncate">{card.barcode}</p>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => restoreFromTrash(card.id)} className="p-2.5 bg-white rounded-xl text-slate-400 border border-slate-100 active:scale-90 transition-all"><RotateCcw size={16} /></button>
                      <button onClick={() => deletePermanently(card.id)} className="p-2.5 bg-red-50 text-red-500 rounded-xl border border-red-100 active:scale-90 transition-all"><Trash2 size={16} /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 支持開源專案 (Open Source Support) */}
        <section className="bg-slate-900 p-8 rounded-[2.5rem] shadow-2xl relative overflow-hidden group">
           {/* 背景動態飾點 */}
           <div className="absolute top-0 right-0 w-32 h-32 bg-[#34DA4F]/20 rounded-full blur-3xl -mr-8 -mt-8 animate-pulse" />
           <div className="absolute bottom-0 left-0 w-24 h-24 bg-[#34DA4F]/10 rounded-full blur-2xl -ml-6 -mb-6" />
           
           <div className="flex justify-between items-start relative z-10">
              <div className="space-y-1.5">
                 <div className="flex items-center gap-2">
                    <span className="w-2 h-2 bg-[#34DA4F] rounded-full animate-ping" />
                    <h3 className="text-[10px] font-black text-[#34DA4F] uppercase tracking-[0.3em]">Support Open Source</h3>
                 </div>
                 <p className="text-2xl font-black text-white tracking-tight">支持開源專案維護</p>
              </div>
              <div className="w-14 h-14 bg-white/5 border border-white/10 backdrop-blur-xl text-[#34DA4F] rounded-2xl flex items-center justify-center shadow-inner">
                 <HeartHandshake size={28} fill="currentColor" className="drop-shadow-[0_0_8px_rgba(52,218,79,0.5)]" />
              </div>
           </div>
           
           <p className="text-xs text-slate-400 font-bold leading-relaxed mt-4 relative z-10 text-pretty text-center md:text-left">
              ZJ Card 為公益開源專案。如果您覺得本程式對您有幫助，歡迎小額投幣支持開發者持續維護開發。
           </p>

           <a 
             href="https://ko-fi.com/jzc0220" 
             target="_blank" 
             rel="noopener noreferrer"
             className="w-full mt-6 bg-gradient-to-r from-pink-500 to-rose-600 text-white py-5 rounded-[1.8rem] font-black text-sm flex items-center justify-center gap-2 active:scale-95 transition-all shadow-[0_10px_30px_rgba(244,63,94,0.3)] hover:shadow-[0_15px_40px_rgba(244,63,94,0.4)]"
           >
             <Store size={18} className="text-white/80" />
             前往 Ko-fi 贊助我們
           </a>
        </section>

        <div className="flex flex-col gap-3">
           <button 
             onClick={() => router.push("/privacy")}
             className="w-full bg-white px-6 py-5 rounded-[2.2rem] border border-slate-100 shadow-sm flex justify-between items-center active:scale-[0.98] transition-all"
           >
              <div className="flex items-center gap-4">
                 <ShieldCheck size={20} className="text-[#34DA4F]" />
                 <span className="font-black text-sm text-slate-800">隱私權摘要與法律條款</span>
              </div>
              <ChevronRight size={20} className="text-slate-200" />
           </button>
           <button onClick={handleLogout} className="w-full bg-white text-slate-400 py-6 rounded-[2.2rem] font-black flex items-center justify-center gap-2 border border-slate-100 shadow-sm hover:text-red-500 hover:bg-red-50 hover:border-red-100 transition-all active:scale-[0.98]">
             <LogOut size={20} /> 登出目前帳號
           </button>
           <button 
             onClick={() => setShowDeleteModal(true)}
             className="w-full bg-red-50 text-red-500 py-5 rounded-[2.2rem] font-black flex items-center justify-center gap-2 border border-red-100 shadow-sm transition-all active:scale-[0.98] mt-4"
           >
             <UserX size={20} /> 永久刪除帳號與資料
           </button>
        </div>

        <div className="text-center opacity-20 mt-4">
           <p className="text-[10px] font-black tracking-[0.5em] uppercase leading-none">ZJ Card {VERSION}</p>
        </div>
      </main>
    </div>
  );
}

/** 刪除帳號確認彈窗 */
function DeleteAccountModal({ 
  isOpen, 
  onClose, 
  onConfirm, 
  isDeleting,
  input,
  setInput
}: any) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300">
       <div className="bg-white w-full max-w-sm rounded-[3rem] shadow-2xl border border-slate-100 overflow-hidden flex flex-col animate-in zoom-in-95 duration-300">
          <div className="p-8 pb-6 flex flex-col items-center text-center gap-4">
             <div className="w-16 h-16 bg-red-100 text-red-500 rounded-3xl flex items-center justify-center shadow-inner">
                <ShieldAlert size={32} />
             </div>
             <div className="space-y-2">
                <h2 className="text-xl font-black text-slate-800 tracking-tight">永久刪除帳號</h2>
                <p className="text-xs text-slate-400 font-bold leading-relaxed">
                   此操作將永久清除雲端與本地的所有卡片資訊，<span className="text-red-500">操作一旦執行即無法還原</span>。
                </p>
             </div>
          </div>

          <div className="px-8 pb-8 space-y-6">
             <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 space-y-3">
                <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest text-center">請在下方輸入字樣以確認</p>
                <p className="text-lg font-black text-slate-800 text-center tracking-[0.2em]">DELETE</p>
                <input 
                  type="text"
                  autoFocus
                  placeholder="請在此處輸入..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-center text-sm font-black text-red-500 outline-none focus:border-red-300 transition-all uppercase"
                />
             </div>

             <div className="space-y-3">
                <button 
                  onClick={onConfirm}
                  disabled={input !== "DELETE" || isDeleting}
                  className="w-full py-4 bg-red-500 text-white rounded-2xl font-black text-sm active:scale-95 disabled:opacity-30 disabled:grayscale transition-all shadow-lg shadow-red-200 flex items-center justify-center gap-2"
                >
                   {isDeleting ? (
                     <RefreshCw size={18} className="animate-spin" />
                   ) : (
                     <Trash size={18} />
                   )}
                   確認並執行刪除
                </button>
                <button 
                  onClick={onClose}
                  disabled={isDeleting}
                  className="w-full py-4 bg-slate-50 text-slate-400 rounded-2xl font-black text-sm active:scale-95 transition-all flex items-center justify-center gap-2"
                >
                   <X size={18} /> 取消返回
                </button>
             </div>

             <p className="text-[10px] text-slate-300 font-bold text-center italic leading-relaxed">
                * 註：若因帳號刪除導致禮物卡餘額遺失，開發者概不負責。
             </p>
          </div>
       </div>
    </div>
  );
}

/** 同步密碼管理：變更密碼、鎖定此裝置 */
function SyncPasswordSection() {
  const { user } = useAuthStore();
  const { cards, customMerchants, cloudFileIds, addSyncLog } = useCardStore();
  const { header, dek, setHeader } = useVaultStore();
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirmNext, setConfirmNext] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);

  const inputClass = "w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 text-sm font-bold outline-none focus:border-[#34DA4F] focus:bg-white transition-all";

  const handleChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!header || !dek || !user?.driveToken || !cloudFileIds.hidden) {
      setMessage({ type: "error", text: "同步尚未就緒，請稍後再試。" });
      return;
    }
    const err = validatePassword(next);
    if (err) return setMessage({ type: "error", text: err });
    if (next !== confirmNext) return setMessage({ type: "error", text: "兩次輸入的新密碼不一致" });

    setBusy(true);
    setMessage(null);
    try {
      const newHeader = await changeVaultPassword(header, current, next);
      const db = {
        version: 1,
        lastModified: Date.now(),
        cards: cards.map(({ isSynced: _, ...c }) => c) as any,
        customMerchants,
      };
      const body = await encryptEnvelope(db, dek, newHeader);
      await writeDriveText(user.driveToken, cloudFileIds.hidden, body, addSyncLog);
      if (cloudFileIds.visible) await writeDriveText(user.driveToken, cloudFileIds.visible, body).catch(() => {});
      setHeader(newHeader);
      // 移除以舊密碼包裝的歷史版本
      await deleteOldRevisions(user.driveToken, cloudFileIds.hidden, addSyncLog);
      if (cloudFileIds.visible) await deleteOldRevisions(user.driveToken, cloudFileIds.visible);
      addSyncLog("🔑 同步密碼已變更。");
      setCurrent("");
      setNext("");
      setConfirmNext("");
      setMessage({ type: "success", text: "同步密碼已變更。其他裝置下次解鎖時請使用新密碼。" });
    } catch (e: any) {
      setMessage({ type: "error", text: e instanceof WrongPasswordError ? "目前的同步密碼不正確" : `變更失敗：${e?.message || e}` });
    } finally {
      setBusy(false);
    }
  };

  const handleLockDevice = async () => {
    await clearDeviceKeys();
    window.location.reload();
  };

  return (
    <section>
      <h3 className="text-xs font-black text-slate-400 mb-3 px-2 flex items-center gap-2 uppercase tracking-widest leading-none">
        <KeyRound size={14} /> 同步密碼
      </h3>
      <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col gap-3">
        {!open ? (
          <button
            onClick={() => setOpen(true)}
            className="w-full flex justify-between items-center py-3 px-1 font-black text-sm text-slate-800"
          >
            變更同步密碼 <ChevronRight size={18} className="text-slate-300" />
          </button>
        ) : (
          <form onSubmit={handleChange} className="flex flex-col gap-3">
            <input type="password" autoComplete="current-password" placeholder="目前的同步密碼" value={current} onChange={(e) => setCurrent(e.target.value)} className={inputClass} />
            <input type="password" autoComplete="new-password" placeholder={`新的同步密碼（至少 ${MIN_PASSWORD_LENGTH} 個字元）`} value={next} onChange={(e) => setNext(e.target.value)} className={inputClass} />
            <input type="password" autoComplete="new-password" placeholder="再次輸入新的同步密碼" value={confirmNext} onChange={(e) => setConfirmNext(e.target.value)} className={inputClass} />
            <div className="flex gap-2">
              <button type="button" onClick={() => { setOpen(false); setMessage(null); }} className="flex-1 py-3.5 rounded-2xl bg-slate-50 border border-slate-100 text-xs font-black text-slate-500">
                取消
              </button>
              <button type="submit" disabled={busy || !current || !next} className="flex-1 py-3.5 rounded-2xl bg-slate-900 text-[#34DA4F] text-xs font-black disabled:opacity-40 flex items-center justify-center gap-2">
                {busy && <RefreshCw size={14} className="animate-spin" />} {busy ? "處理中..." : "確認變更"}
              </button>
            </div>
          </form>
        )}
        {message && (
          <p role="status" className={`text-xs font-black px-1 ${message.type === "error" ? "text-red-500" : "text-[#0EBE2C]"}`}>{message.text}</p>
        )}
        <div className="h-px bg-slate-50" />
        <button onClick={handleLockDevice} className="w-full flex justify-between items-center py-3 px-1 font-black text-sm text-slate-800">
          <span className="flex flex-col items-start">
            鎖定此裝置
            <span className="text-[10px] text-slate-400 font-bold mt-1">移除此裝置記住的金鑰，下次開啟需輸入同步密碼</span>
          </span>
          <Lock size={18} className="text-slate-300" />
        </button>
      </div>
    </section>
  );
}
