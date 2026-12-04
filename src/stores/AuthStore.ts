import { create } from "zustand";

interface AuthStore {
  isSessionExpired: boolean;
  /** 다른 곳에서 로그인되어 접속이 끊긴 경우(서버 401 code SESSION_REPLACED) */
  isSessionReplaced: boolean;
  setSessionExpired: (value: boolean, replaced?: boolean) => void;
}

export const useAuthStore = create<AuthStore>((set) => ({
  isSessionExpired: false,
  isSessionReplaced: false,
  // 한 번 "다른 곳 로그인"으로 끊겼으면, 뒤따르는 일반 401 이 그 안내를 덮지 않게 한다
  setSessionExpired: (value, replaced = false) =>
    set((st) => ({ isSessionExpired: value, isSessionReplaced: value && (replaced || st.isSessionReplaced) })),
}));
