// 화면별 콘텐츠 폭 그룹 — 실제 폭·여백은 src/index.css 의 .content-frame[data-width] 가 정한다
// (컨플루언스 "FEDIT 반응형(콘텐츠 폭) 정의서")
export type ContentWidth = "read" | "card" | "product";

export function contentWidthFor(tab: string): ContentWidth {
  // 콘텐츠 모니터링도 상품 분석과 같은 좁은 좌우 여백·넓은 폭(케어라벨링 요청 12/17)
  if (tab === "상품 분석" || tab === "콘텐츠 모니터링") return "product"; // 상품 상세·상품 비교 포함
  if (tab === "유형 분석" || tab === "내 보드") return "card";
  return "read"; // 실시간 랭킹·색상 분석·패션쇼 분석·고객 분석
}
