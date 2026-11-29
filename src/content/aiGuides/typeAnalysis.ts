import type { GuideTopic } from "@/types/guide";

const typeAnalysis: GuideTopic = {
  id: "type-analysis",
  category: "분석 기능 익히기",
  title: "유형 분석",
  desc: "카테고리·핏·소재 브랜드별 비교",
  subtitle: "주목받는 상품 '유형'(카테고리·핏·소재)과 연관 키워드를 브랜드별 비교",
  blocks: [
    { type: "quote", text: "주목받는 상품 ‘유형’(카테고리·핏·소재)과 연관 키워드를 브랜드별로 비교합니다. 진입: ‘유형 분석’. 전체 + 브랜드별 카드를 격자로 나열." },
    { type: "heading", text: "카드 구성" },
    {
      type: "list",
      items: [
        "헤더 — 브랜드명 | 전체 합계(총 SKU)",
        "색상 비중 바 — 상단 스택형 막대(카테고리 구성 비율), 호버 시 값 툴팁(예: 아우터 49)",
        "카테고리 표 — 카테고리 · 합계(SKU) · 비중 (예: 상의 66(24%) · 스커트 63(23%) · 재킷 59(21%))",
        "행 펼치기(>) — 핏·소재·기타 3열로 세부 속성 순위 표시",
        "우상단 Excel로 표 내보내기",
      ],
    },
    { type: "heading", text: "행 펼치기 예시 — 재킷 카테고리의 세부 속성 순위" },
    {
      type: "table",
      compact: true,
      headers: ["핏", "소재", "기타"],
      rows: [
        ["1위 루즈핏", "1위 면", "1위 프론트 슬릿"],
        ["2위 미디 기장", "2위 폴리에스터", "2위 드로우 스트링"],
        ["3위 맥시 기장", "3위 레이온", "3위 컷아웃 디자인"],
      ],
    },
    {
      type: "callout",
      title: "전체 vs 브랜드 대조로 읽기",
      text: "‘전체’ 카드로 시장 평균 유형 구성을 본 뒤, 특정 브랜드 카드와 대조해 어떤 카테고리·핏·소재에 치우쳐 있는지 확인하세요.",
    },
  ],
};

export default typeAnalysis;
