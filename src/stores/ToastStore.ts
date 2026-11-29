import { create } from "zustand";

// 화면 하단 가운데 토스트(피그마 Toast 7966-51286) — 한 번에 하나, 3초 뒤 사라진다
type ToastState = {
  message: string | null;
  key: number;
  show: (message: string) => void;
  hide: () => void;
};

let timer: ReturnType<typeof setTimeout> | null = null;

export const useToastStore = create<ToastState>((set) => ({
  message: null,
  key: 0,
  show: (message) => {
    if (timer) clearTimeout(timer);
    set((s) => ({ message, key: s.key + 1 }));
    timer = setTimeout(() => set({ message: null }), 3000);
  },
  hide: () => {
    if (timer) clearTimeout(timer);
    set({ message: null });
  },
}));

export const showToast = (message: string) => useToastStore.getState().show(message);
