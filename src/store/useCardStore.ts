import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { encryptText, decryptText } from "@/lib/crypto";
import { encryptLocal, decryptLocal, isLocalEncrypted } from "@/lib/vault";
import { useVaultStore } from "./useVaultStore";
import { useAuthStore } from "./useAuthStore";
import { BUILTIN_SCAN_MERCHANTS, cleanMerchantName } from "@/constants/merchants";

/** 同步佇列中代表「商家清單有變更」的項目 (不是卡片 id) */
export const MERCHANTS_SYNC_ID = "__custom_merchants__";

export type CardStatus = "Active" | "Trashed" | "Empty";

export interface Card {
  id: string;
  merchant: string;
  name: string;
  barcode: string;
  secondaryBarcode: string | null;
  amount: number;
  createdAt: number;
  deletedAt: number | null;
  status: CardStatus;
  isSynced?: boolean;
}

interface CardStore {
  cards: Card[];
  isInitialized: boolean;
  customMerchants: string[];
  cloudFileIds: { visible: string | null; hidden: string | null; key: string | null };
  
  // v2.12.0 極速閃電佇列
  syncQueue: string[];
  isGlobalSyncing: boolean;

  // v2.19.0 同步日誌偵測
  syncLogs: string[];
  
  addCard: (newCard: Card) => boolean;
  setCards: (cards: Card[]) => void;
  moveToTrash: (id: string) => void;
  updateAmount: (id: string, amount: number) => void;
  restoreFromTrash: (id: string) => void;
  deletePermanently: (id: string) => void;
  addCustomMerchant: (merchant: string) => void;
  createCustomMerchant: (name: string) => string | null;
  markCardSynced: (id: string, isSynced: boolean) => void;
  setGlobalSyncing: (isSyncing: boolean) => void;
  removeFromQueue: (ids: string[]) => void;
  finishInitialization: () => void;
  setCloudFileIds: (ids: { visible: string | null; hidden: string | null; key: string | null }) => void;
  addSyncLog: (msg: string) => void;
}

// 本機快取寫入序號 (v2.36.1)
let localWriteSeq = 0;

export const useCardStore = create<CardStore>()(
  persist(
    (set, get) => ({
      cards: [],
      isInitialized: false,
      customMerchants: [],
      syncQueue: [],
      isGlobalSyncing: false,
      cloudFileIds: { visible: null, hidden: null, key: null },
      syncLogs: [],

      addSyncLog: (msg) => {
        const timestamp = new Date().toLocaleTimeString('zh-TW', { hour12: false });
        set((state) => ({ 
          syncLogs: [`[${timestamp}] ${msg}`, ...state.syncLogs].slice(0, 50) 
        }));
      },

      setCloudFileIds: (ids) => set({ cloudFileIds: ids }),

      finishInitialization: () => set({ isInitialized: true }),

      setGlobalSyncing: (isSyncing) => set({ isGlobalSyncing: isSyncing }),

      removeFromQueue: (ids) => set((state) => ({
        syncQueue: state.syncQueue.filter(id => !ids.includes(id))
      })),

      addCard: (newCard) => {
        const { cards } = get();
        const isDuplicate = cards.some(c => c.barcode === newCard.barcode);
        if (isDuplicate) {
          alert("⚠️ 此卡片早已被掃描存檔，請更換下一張！");
          return false;
        }

        const cardWithStatus = { ...newCard, status: "Active" as CardStatus, isSynced: false };
        set((state) => ({ 
          cards: [...state.cards, cardWithStatus],
          syncQueue: [...state.syncQueue, newCard.id]
        }));
        return true;
      },

      moveToTrash: (id) => {
        set((state) => ({
          cards: state.cards.map(c => 
            c.id === id ? { ...c, deletedAt: Date.now(), status: "Trashed" as CardStatus, isSynced: false } : c
          ),
          syncQueue: Array.from(new Set([...state.syncQueue, id]))
        }));
      },

      // v2.36.0 更新餘額
      updateAmount: (id, amount) => {
        set((state) => ({
          cards: state.cards.map(c =>
            c.id === id ? { ...c, amount, isSynced: false } : c
          ),
          syncQueue: Array.from(new Set([...state.syncQueue, id]))
        }));
      },

      restoreFromTrash: (id) => {
        set((state) => ({
          cards: state.cards.map(c => 
            c.id === id ? { ...c, deletedAt: null, status: "Active" as CardStatus, isSynced: false } : c
          ),
          syncQueue: Array.from(new Set([...state.syncQueue, id]))
        }));
      },

      deletePermanently: (id) => {
        set((state) => ({
          cards: state.cards.filter(c => c.id !== id),
          syncQueue: state.syncQueue.filter(qid => qid !== id)
        }));
      },

      addCustomMerchant: (merchant) => {
        set((state) => {
          if (state.customMerchants.includes(merchant)) return state;
          return { customMerchants: [...state.customMerchants, merchant] };
        });
      },

      // v2.37.0 使用者新增自訂商家：整理名稱、去重並排入雲端同步。回傳商家代號 (名稱無效時為 null)
      createCustomMerchant: (name) => {
        const id = cleanMerchantName(name);
        if (!id) return null;
        if (BUILTIN_SCAN_MERCHANTS.includes(id) || get().customMerchants.includes(id)) return id;
        set((state) => ({
          customMerchants: [...state.customMerchants, id],
          syncQueue: Array.from(new Set([...state.syncQueue, MERCHANTS_SYNC_ID])),
        }));
        return id;
      },

      markCardSynced: (id, isSynced) => {
        set((state) => ({
          cards: state.cards.map(c => c.id === id ? { ...c, isSynced } : c)
        }));
      },

      setCards: (cards) => set({ cards }),
    }),
    {
      name: "sgcm-cards-v1",
      storage: createJSONStorage(() => ({
        getItem: async (name) => {
          const value = localStorage.getItem(name);
          if (!value) return null;
          try {
            // v2.35.0 新格式：需先取得資料金鑰
            if (isLocalEncrypted(value)) {
              const dek = useVaultStore.getState().dek;
              if (!dek) return null;
              return await decryptLocal(value, dek);
            }
            // 舊版格式：僅供遷移讀取，下次寫入時會改以保險箱金鑰加密
            if (!value.includes(".")) return value;
            const uid = useAuthStore.getState().user?.uid;
            if (!uid) return null;
            return await decryptText(value, uid);
          } catch (e) {
            console.error("[Storage] 本地解密失敗:", e);
            return null;
          }
        },
        setItem: async (name, value) => {
          const dek = useVaultStore.getState().dek;
          // 加密是非同步的：較早的寫入 (例如還沒有新金鑰時的舊格式) 可能比較晚的寫入更慢完成，
          // 只讓最後一次寫入落地，避免舊資料或舊格式蓋掉新的
          const seq = ++localWriteSeq;
          try {
            if (!dek) {
              // 尚未取得新金鑰 (例如雲端同步失敗)：沿用舊格式保存，避免新增的卡片遺失；
              // 但絕不把已升級的新格式資料降級
              const existing = localStorage.getItem(name);
              if (existing && isLocalEncrypted(existing)) return;
              const uid = useAuthStore.getState().user?.uid;
              if (!uid) return;
              const legacy = await encryptText(value, uid);
              if (seq !== localWriteSeq) return;
              const latest = localStorage.getItem(name);
              if (latest && isLocalEncrypted(latest)) return;
              localStorage.setItem(name, legacy);
              return;
            }
            const encrypted = await encryptLocal(value, dek);
            if (seq !== localWriteSeq) return;
            localStorage.setItem(name, encrypted);
          } catch (e) {
            console.error("[Storage] 本地加密失敗:", e);
          }
        },
        removeItem: async (name) => localStorage.removeItem(name),
      })),
      partialize: (state) => ({
        cards: state.cards,
        customMerchants: state.customMerchants,
      }),
    }
  )
);
