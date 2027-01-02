import { useState, useRef, useEffect, memo } from "react";
import { parseBalance } from "@/lib/cardSummary";
import { merchantLabel } from "@/constants/merchants";
import Barcode from "react-barcode";
import { Maximize2, X } from "lucide-react";
import FamilyMartBarcode from "@/components/FamilyMartBarcode";
import { useAuthStore } from "@/store/useAuthStore";
import { displayCodes } from "@/lib/familymart";

// v2.40.1 條碼比畫面寬時等比例縮小，不會被切掉 (全家的條碼比 7-11 長)
const BARCODE_FIT = "max-w-full h-auto";

interface GiftCardProps {
  card: {
    id: string;
    merchant: string;
    amount: number;
    barcode: string;
    secondaryBarcode?: string | null;
  };
  onDelete: (id: string) => void;
  onUpdateAmount: (id: string, amount: number) => void;
}

const GiftCard = memo(({ card, onDelete, onUpdateAmount }: GiftCardProps) => {
  const [isFull, setIsFull] = useState(false);
  // v2.36.0 點金額直接改餘額
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState("");
  // v2.45.0 全家的條碼是 Code 39，與 7-11 (Code 128) 分開顯示；先只給搶先測試帳號，其他人維持原樣
  const earlyAccess = useAuthStore((state) => state.user?.earlyAccess === true);
  const family = earlyAccess && card.merchant === "全家" ? displayCodes(card.barcode, card.secondaryBarcode) : null;
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing) inputRef.current?.select();
  }, [isEditing]);

  const startEdit = () => {
    setDraft(String(card.amount));
    setIsEditing(true);
  };

  const commitEdit = () => {
    if (!isEditing) return;
    setIsEditing(false);
    const next = parseBalance(draft);
    if (next === null || next === card.amount) return;
    if (next === 0) {
      if (confirm("餘額已用完，要把這張卡片移到垃圾桶嗎？")) onDelete(card.id);
      return;
    }
    onUpdateAmount(card.id, next);
  };

  return (
    <>
      {/* ... previous content preserved ... */}
      <div className="relative shrink-0 w-[82vw] max-w-[320px] bg-white rounded-[2.5rem] shadow-[var(--card-shadow)] overflow-hidden flex flex-col items-center p-7 border border-slate-100 snap-center transition-all">
        
        {/* 科技背景紋理 - FaceTime Green 版 */}
        <div className="absolute inset-0 pointer-events-none opacity-[0.04]" 
             style={{ backgroundImage: 'radial-gradient(#34DA4F 1.2px, transparent 1.2px)', backgroundSize: '20px 20px' }} />

        {/* 右上角放大按鈕 */}
        <button 
          onClick={() => setIsFull(true)}
          className="absolute top-6 right-6 p-2 bg-slate-50 text-slate-400 rounded-xl active:scale-90 transition-all z-20 border border-slate-100 shadow-sm"
        >
           <Maximize2 size={18} />
        </button>

        {/* 商家與面額 */}
        <div className="w-full text-center space-y-1 mb-5 relative z-10">
          <h3 className="text-xs font-black text-slate-300 tracking-[0.2em] uppercase">{merchantLabel(card.merchant)}</h3>
          <div className="flex items-center justify-center gap-0.5 h-10">
            <span className="text-lg font-black text-[#34DA4F]">$</span>
            {isEditing ? (
              <input
                ref={inputRef}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                aria-label="更新餘額"
                value={draft}
                onChange={(e) => setDraft(e.target.value.replace(/[^\d]/g, ""))}
                onBlur={commitEdit}
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.currentTarget.blur();
                  if (e.key === "Escape") setIsEditing(false);
                }}
                style={{ width: `${Math.max(draft.length, 1) + 0.5}ch` }}
                className="text-4xl font-black text-slate-900 tracking-tighter text-center bg-transparent outline-none border-b-2 border-[#34DA4F]"
              />
            ) : (
              <button
                onClick={startEdit}
                aria-label="點擊更新餘額"
                className="text-4xl font-black text-slate-900 tracking-tighter active:scale-95 transition-all"
              >
                {card.amount}
              </button>
            )}
          </div>
        </div>

        <div className="w-full h-[1px] bg-slate-50 mb-6 relative" />

        {/* 條碼顯示區 - 直接在背景上，對等化與最大化 */}
        {family ? (
          <div className="w-full flex flex-col gap-6 items-center relative z-10">
            <FamilyMartBarcode card={family.card} pin={family.pin} />
            <p className="text-sm font-bold text-slate-500">結帳時請按右上角放大</p>
          </div>
        ) : (
        <div className="w-full flex flex-col gap-8 items-center overflow-hidden relative z-10">
          {/* 條碼 1 */}
          <div className="w-full h-24 flex items-center justify-center">
            <Barcode 
              value={card.barcode} 
              className={BARCODE_FIT}
              width={1.8} 
              height={80} 
              fontSize={12}
              margin={0}
              background="transparent"
              fontOptions="bold"
              lineColor="#1e293b"
            />
          </div>

          {/* 條碼 2 (如果有) */}
          {card.secondaryBarcode && (
            <div className="w-full h-24 flex items-center justify-center">
              <Barcode 
                value={card.secondaryBarcode} 
                className={BARCODE_FIT}
                width={1.8} 
                height={80} 
                fontSize={12}
                margin={0}
                background="transparent"
                fontOptions="bold"
                lineColor="#1e293b"
              />
            </div>
          )}
        </div>
        )}

        {/* 功能按鈕 */}
        <div className="mt-8 w-full relative z-20">
          <button
            onClick={(e) => {
              e.stopPropagation();
              if (confirm("這張卡片已耗盡餘額並要移至垃圾桶嗎？")) {
                onDelete(card.id);
              }
            }}
            className="w-full py-4 bg-slate-50 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-[1.5rem] font-black transition-all text-[10px] tracking-[0.1em] uppercase border border-slate-100 active:scale-95"
          >
            已無餘額 / 刪除卡片
          </button>
        </div>
      </div>

      {/* v2.45.0 全家全螢幕：Code 39 比較長，轉成橫向才夠寬 */}
      {isFull && family && (
        <div className="fixed inset-0 z-[100] bg-white overflow-hidden animate-in fade-in duration-300">
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 portrait:rotate-90 portrait:w-[100dvh] portrait:h-[100dvw] landscape:w-[100dvw] landscape:h-[100dvh] flex flex-col justify-center gap-3 px-12 py-3">
            <div className="flex items-center justify-between">
              <p className="text-lg font-black text-slate-900">{merchantLabel(card.merchant)} ${card.amount}</p>
              <button
                onClick={() => setIsFull(false)}
                aria-label="關閉"
                className="p-2.5 bg-slate-100 text-slate-600 rounded-full active:scale-90"
              >
                <X size={24} />
              </button>
            </div>
            <FamilyMartBarcode card={family.card} pin={family.pin} large />
          </div>
        </div>
      )}

      {/* 全螢幕放大 Modal */}
      {isFull && !family && (
        <div className="fixed inset-0 z-[100] bg-white flex flex-col items-center justify-center p-6 animate-in fade-in zoom-in duration-300">
           <button 
             onClick={() => setIsFull(false)}
             className="absolute top-10 right-8 p-4 bg-slate-100 text-slate-600 rounded-full active:scale-90 z-[110]"
           >
              <X size={32} />
           </button>
           
           <div className="w-full max-w-md text-center space-y-2 mb-12">
              <p className="text-[#34DA4F] font-black tracking-[0.5em] uppercase text-xs">Full Screen Scan</p>
              <h2 className="text-4xl font-black text-slate-900">{merchantLabel(card.merchant)}</h2>
              <p className="text-2xl font-black text-slate-400">${card.amount}</p>
           </div>
           
           <div className="w-full flex flex-col gap-12 items-center">
              <Barcode value={card.barcode} className={BARCODE_FIT} width={2.8} height={160} fontSize={16} margin={10} fontOptions="bold" />
              
              {card.secondaryBarcode && (
                <Barcode value={card.secondaryBarcode} className={BARCODE_FIT} width={2.8} height={160} fontSize={16} margin={10} fontOptions="bold" />
              )}
           </div>
           
           <p className="mt-16 text-slate-300 font-bold text-sm tracking-tighter">請向店員出示此畫面進行掃描</p>
        </div>
      )}
    </>
  );
});

export default GiftCard;
