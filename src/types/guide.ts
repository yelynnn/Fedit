export type GuideCategory =
  | "시작하기"
  | "분석 기능 익히기"
  | "데이터 제대로 이해하기"
  | "FEDI AI"
  | "저장 및 계정";

export const GUIDE_CATEGORIES: GuideCategory[] = [
  "시작하기",
  "분석 기능 익히기",
  "데이터 제대로 이해하기",
  "FEDI AI",
  "저장 및 계정",
];

export type GuideBlock =
  | { type: "heading"; text: string }
  | { type: "paragraph"; text: string }
  | { type: "quote"; text: string }
  | { type: "list"; ordered?: boolean; items: string[] }
  /** compact: 칸 폭 균등·12px(행 펼치기 예시) / noteCol: 마지막 칸을 12px 보조 글씨로(용어 사전 '비고') */
  | { type: "table"; headers: string[]; rows: string[][]; compact?: boolean; noteCol?: boolean }
  /** icon: 앞에 20px 아이콘(error 주황 · lightbulb 초록) */
  | { type: "callout"; title?: string; text: string; icon?: "error" | "lightbulb" }
  /** 한 줄 요약 상자(예: '읽는 순서 ▸ …', '화면 구조 ▸ …') */
  | { type: "summary"; text: string }
  /** 제목 + 흐름 한 줄 카드 묶음(실전 활용 시나리오) */
  | { type: "cards"; items: { title: string; text: string }[] }
  | { type: "note"; text: string }
  | { type: "image"; src: string; alt?: string };

export interface GuideTopic {
  id: string;
  category: GuideCategory;
  title: string;
  /** 카드 그리드에 쓰이는 짧은 한 줄 설명 */
  desc: string;
  /** 상세 페이지 헤더(H1) 아래 표시되는 문장 */
  subtitle: string;
  blocks: GuideBlock[];
}
