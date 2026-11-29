import { create } from "zustand";

// 패션쇼 분석 시즌 목록 — 최신 시즌이 위로. 시즌을 고르지 않고 들어오면 데이터가 있는 가장 최신 시즌을 보여준다
// (2027SS 처럼 목록에 먼저 올려 둔 시즌은 데이터가 들어오면 자동으로 기본이 된다).
export const RUNWAY_SEASONS = [
  { label: "2027 Spring/Summer", value: "2027SS" },
  { label: "2026 Fall/Winter", value: "2026FW" },
  { label: "2026 Spring/Summer", value: "2026SS" },
  { label: "2025 Spring/Summer", value: "2025SS" },
];

// 지금 화면에 보이는 시즌 — 패션쇼 페이지가 정하고(데이터 없는 시즌 건너뛰기 포함) 헤더의 시즌 선택이 읽는다
export const useRunwaySeasonStore = create<{
  current: string | null;
  setCurrent: (value: string | null) => void;
}>((set) => ({
  current: null,
  setCurrent: (value) => set({ current: value }),
}));
