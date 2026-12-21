import { useState } from "react";
import starFilledIcon from "@/assets/etc/starFilledIcon.svg";
import arrowDownSmallIcon from "@/assets/etc/arrowDownSmallIcon.svg";
import { GetColorRelatedProducts, type ColorProductItem } from "@/apis/ColorAPI";
import RelatedItemModal from "./RelatedItemModal";
import { useFilterStore } from "@/stores/FilterStore";

interface BrandDetail {
  brandName: string;
  percent: number;
  itemCount: number;
}

export interface TrendColorData {
  rank: number;
  colorName: string;
  colorHex: string;
  score: number;
  growthRate: number;
  competitorCount: number;
  averagePercent: number;
  totalItemCount: number;
  brands: BrandDetail[];
  isTotal?: boolean;
}

interface Props {
  data: TrendColorData;
  /** 신규 주목 색상의 시즌 조건 — 관련 상품도 같은 조건으로 조회한다 */
  period?: { year?: string; season?: string };
}

const TrendColorBox = ({ data, period }: Props) => {
  // 브랜드 목록은 기본으로 펼쳐 둔다
  const [isExpanded, setIsExpanded] = useState(true);
  const { brandList } = useFilterStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [modalItems, setModalItems] = useState<ColorProductItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const handleRelatedItemClick = async (brandName: string) => {
    // "전체"/"ALL" 행은 사용자가 선택한 모든 브랜드를 brand 파라미터로 반복해
    // 보낸다(color/product?brand=A&brand=B&color_hex=...). 그 외에는 해당
    // 브랜드 하나만. hex는 이 박스(=해당 색상)의 colorHex를 그대로 쓴다.
    const isAll =
      brandName === "전체" || brandName.toUpperCase() === "ALL";
    const brandParam: string | string[] =
      isAll && brandList.length > 0 ? brandList : brandName;
    if (!data.colorHex) return;

    setModalItems([]);
    setModalOpen(true);
    setIsLoading(true);
    try {
      const items = await GetColorRelatedProducts({
        brand: brandParam,
        color_hex: data.colorHex,
        year: period?.year,
        season: period?.season,
      });
      setModalItems(items);
    } catch {
      setModalItems([]);
    } finally {
      setIsLoading(false);
    }
  };

  const hasScore = typeof data.score === "number" && data.score > 0;
  const growth = Math.round(data.growthRate ?? 0);

  return (
    <>
    {/* 카드 — #F9FAFB, 테두리 #E4E4E4, 둥글기 12px. 전체 브랜드 기준(isTotal) 카드는 보라 테두리 — 선택한 브랜드에서 4개를 못 채워 전체 브랜드에서 찾은 색 */}
    <div
      className={`flex w-full flex-col overflow-hidden rounded-lg border ${
        data.isTotal ? "border-[#9E86FC] bg-data-violet-assistive" : "border-line-alt bg-fill-bg-strong"
      }`}
    >
      {/* 1. 요약 — 순위 · 색상명 · 성장 가속도 · 동시 출시 태그 */}
      <div className="flex w-full flex-col gap-3 p-4">
        <div className="flex w-full items-center gap-2">
          <span className="flex shrink-0 items-center justify-center rounded-md bg-fill-normal-interaction-hover px-[11px] py-[3px] typo-body-md text-tx-default">
            {data.rank}
          </span>
          <h3 className="min-w-0 flex-1 truncate typo-title-md text-tx-default">
            {data.colorName}
          </h3>
          {data.isTotal && (
            <span className="flex shrink-0 items-center gap-1 rounded-full bg-data-violet-lighten px-2 py-1">
              <img src={starFilledIcon} alt="" className="size-[18px] shrink-0" />
              <span className="typo-title-xs text-[#9E86FC] whitespace-nowrap">
                전체 브랜드 기준
              </span>
            </span>
          )}
        </div>
        <div className="flex w-full flex-col items-start gap-2">
          {growth !== 0 && (
            <div className="flex flex-wrap items-center gap-1 typo-body-sm whitespace-nowrap">
              <span className="text-tx-alt">성장 가속도</span>
              <span className={growth > 0 ? "text-trend-rising-default" : "text-data-blue"}>
                {growth > 0 ? "+" : ""}
                {growth}%
              </span>
            </div>
          )}
          <span className="rounded-sm bg-falling-bg px-2 py-1 typo-title-xs text-data-blue whitespace-nowrap">
            {data.competitorCount}개 이상 경쟁사에서 동시 출시
          </span>
        </div>
      </div>

      {/* 2. 상세 — 평균 비중 · 점수, 브랜드 목록(기본 펼침, 4개 넘으면 안에서 스크롤) */}
      <div className="flex w-full flex-col gap-3 border-t border-line-alt p-4">
        <div className="flex w-full items-start gap-3 typo-title-md whitespace-nowrap">
          <div className="flex min-w-0 flex-1 items-center gap-2 text-tx-default">
            <span>평균 비중</span>
            <span>{data.averagePercent}%</span>
          </div>
          {hasScore ? (
            <div className="flex shrink-0 items-start gap-1 text-tx-default">
              <span>{data.score}</span>
              <span>점</span>
            </div>
          ) : (
            <span className="shrink-0 text-tx-assistive">점수 준비중</span>
          )}
        </div>

        <div className="flex w-full flex-col gap-2">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex w-fit items-center gap-1 focus:outline-none"
          >
            <span className="typo-body-xs text-tx-alt">
              총 {data.totalItemCount}개의 아이템 출시
            </span>
            <img
              src={arrowDownSmallIcon}
              alt=""
              className={`size-[18px] shrink-0 transition-transform duration-300 ${isExpanded ? "" : "-rotate-90"}`}
            />
          </button>
          {isExpanded && (
            // 브랜드 행 높이 62px × 4 + 간격 2px × 3 = 254px 까지 보이고 그 뒤는 스크롤
            <div className="flex max-h-[254px] w-full flex-col gap-[2px] overflow-y-auto rounded-lg">
              {data.brands.map((brand, idx) => (
                <div
                  key={`${brand.brandName}-${idx}`}
                  className="flex w-full shrink-0 items-center justify-between border border-line-normal-assistive bg-white px-4 py-3"
                >
                  <div className="flex min-w-0 flex-col items-start gap-[2px] whitespace-nowrap">
                    <div className="flex items-center gap-2 typo-title-sm text-tx-neutral">
                      <span className="truncate">{brand.brandName}</span>
                      <span>{brand.percent}%</span>
                    </div>
                    <span className="typo-body-xs text-tx-assistive">
                      {brand.itemCount}개 아이템
                    </span>
                  </div>
                  <button
                    onClick={() => handleRelatedItemClick(brand.brandName)}
                    className="flex h-7 shrink-0 items-center justify-center gap-1 rounded-md px-2 py-1 bg-fill-normal-interaction-hover text-text-normal-neutral typo-title-xs hover:bg-fill-normal-interaction-pressed transition-colors"
                  >
                    관련 아이템
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
    <RelatedItemModal
      isOpen={modalOpen}
      onClose={() => setModalOpen(false)}
      items={modalItems}
      isLoading={isLoading}
    />
    </>
  );
};

export default TrendColorBox;
