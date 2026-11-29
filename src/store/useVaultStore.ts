import { create } from "zustand";

/**
 * 資料金鑰狀態
 * - idle：尚未登入
 * - checking：正在取得金鑰
 * - ready：已取得金鑰，可讀寫加密資料
 */
export type VaultStatus = "idle" | "checking" | "ready";

interface VaultStore {
  status: VaultStatus;
  dek: CryptoKey | null;
  setStatus: (status: VaultStatus) => void;
  setReady: (dek: CryptoKey) => void;
  reset: () => void;
}

export const useVaultStore = create<VaultStore>((set) => ({
  status: "idle",
  dek: null,
  setStatus: (status) => set({ status }),
  setReady: (dek) => set({ status: "ready", dek }),
  reset: () => set({ status: "idle", dek: null }),
}));
