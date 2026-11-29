import { useToastStore } from "@/stores/ToastStore";
import Toast from "./Toast";

// 전역 토스트(showToast) — 화면 하단 가운데
export default function ToastHost() {
  const message = useToastStore((s) => s.message);
  const key = useToastStore((s) => s.key);
  if (!message) return null;
  return (
    <Toast key={key} position="pointer-events-none fixed bottom-6 left-1/2 -translate-x-1/2 z-[300]">
      {message}
    </Toast>
  );
}
