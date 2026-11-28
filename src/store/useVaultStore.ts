import { create } from "zustand";
import type { VaultHeader } from "@/lib/vault";

/**
 * 保險箱狀態
 * - idle：尚未登入或尚未開始
 * - checking：讀取雲端資料、判斷是否需要密碼
 * - needs-setup：首次使用或舊版資料，需要設定同步密碼
 * - locked：雲端已是 v2 格式，此裝置需要輸入同步密碼
 * - ready：已解鎖，可正常同步
 */
export type VaultStatus = "idle" | "checking" | "needs-setup" | "locked" | "ready";

interface VaultStore {
  status: VaultStatus;
  header: VaultHeader | null;
  dek: CryptoKey | null;
  error: string | null;
  busy: boolean;
  /** 舊版資料遷移時，雲端已有的卡片數量 (顯示給使用者參考) */
  legacyCardCount: number;

  _resolver: ((password: string) => void) | null;

  setStatus: (status: VaultStatus) => void;
  /** 由同步流程呼叫：顯示密碼畫面並等待使用者輸入 */
  requestPassword: (mode: "needs-setup" | "locked", opts?: { error?: string | null; legacyCardCount?: number }) => Promise<string>;
  /** 由密碼畫面呼叫：送出密碼 */
  submitPassword: (password: string) => void;
  setReady: (header: VaultHeader, dek: CryptoKey) => void;
  setHeader: (header: VaultHeader) => void;
  reset: () => void;
}

export const useVaultStore = create<VaultStore>((set, get) => ({
  status: "idle",
  header: null,
  dek: null,
  error: null,
  busy: false,
  legacyCardCount: 0,
  _resolver: null,

  setStatus: (status) => set({ status }),

  requestPassword: (mode, opts) =>
    new Promise<string>((resolve) => {
      set({
        status: mode,
        error: opts?.error ?? null,
        legacyCardCount: opts?.legacyCardCount ?? get().legacyCardCount,
        busy: false,
        _resolver: resolve,
      });
    }),

  submitPassword: (password) => {
    const resolver = get()._resolver;
    if (!resolver) return;
    set({ busy: true, error: null, _resolver: null });
    resolver(password);
  },

  setReady: (header, dek) => set({ status: "ready", header, dek, error: null, busy: false, _resolver: null }),

  setHeader: (header) => set({ header }),

  reset: () => set({ status: "idle", header: null, dek: null, error: null, busy: false, legacyCardCount: 0, _resolver: null }),
}));
