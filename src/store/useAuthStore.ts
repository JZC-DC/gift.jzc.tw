import { create } from "zustand";

interface User {
  uid: string;
  email: string | null;
  displayName: string | null;
  driveToken?: string | null;
  /** v2.44.0 在搶先測試名單內，可以先用還沒開放的功能 */
  earlyAccess?: boolean;
}

interface AuthStore {
  user: User | null;
  loading: boolean;
  isSyncing: boolean;
  lastSync: number | null;
  syncError: boolean;
  /** v2.41.0 連不上網路，使用手機裡保存的卡片 */
  offline: boolean;
  
  setUser: (user: User | null) => void;
  setLoading: (loading: boolean) => void;
  setSyncStatus: (isSyncing: boolean, lastSync: number | null) => void;
  setSyncError: (error: boolean) => void;
  setOffline: (offline: boolean) => void;
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  loading: true,
  isSyncing: false,
  lastSync: null,
  syncError: false,
  offline: false,

  setUser: (user) => set({ user, loading: false }),
  setLoading: (loading) => set({ loading }),
  setSyncStatus: (isSyncing, lastSync) => set({ isSyncing, lastSync }),
  setSyncError: (error) => set({ syncError: error }),
  setOffline: (offline) => set({ offline }),
}));
