import { useEffect, useRef, useState } from "react";

import ColorTreeMap from "@/components/color/ColorTreeMap";
import ColorBar from "@/components/color/ColorBar";
import QuestionTooltip from "@/components/common/QuestionTooltip";
import BrandCompareModal from "@/components/filter/BrandCompareModal";
import TrendColorBox, {
  type TrendColorData,
} from "@/components/color/TrendColorBox";
import { useFilterStore, useFilterStoreHydrated } from "@/stores/FilterStore";
import { GetColorGraph, GetTrendColor } from "@/apis/ColorAPI";
import AnalysisDemoBanner from "@/components/common/AnalysisDemoBanner";
import { ANALYSIS_DEMO_BRANDS } from "@/lib/analysisDemo";
import type { BrandColorData, TrendColorItem } from "@/apis/ColorAPI";
import { useOwnBrandStore } from "@/stores/OwnBrandStore";
import blockIcon from "@/assets/etc/blockIcon.svg";
import listIcon from "@/assets/etc/listIcon.svg";
import add24Icon from "@/assets/etc/add24Icon.svg";
import AnalysisSeasonSelect, {
  useStoredPeriod,
  readStored,
  writeStored,
  useAnalysisPeriodEnabled,
  useAnalysisPeriodParams,
} from "@/components/filter/AnalysisSeasonSelect";

const toTrendColorData = (item: TrendColorItem): TrendColorData => ({
  rank: item.rank,
  colorName: item.color_name,
  colorHex: item.color_hex,
  score: item.score,
  growthRate: item.growth_rate,
  competitorCount: item.competitor_count,
  averagePercent: item.average_percent,
  totalItemCount: item.total_item_count,
  isTotal: item.is_total,
  brands: item.brands.map((b) => ({
    brandName: b.brand_name,
    percent: b.percent,
    itemCount: b.item_count,
  })),
});

const COMPARE_KEY = "fedit-color-compare-brands";

type TreeMapEntry = {
  brand: string;
  data: { name: string; size: number; fill: string }[];
};

// 예시 화면의 "신규 주목 색상" — 예시 브랜드는 최근 증가율 조건을 못 넘어 API 가 비어 올 수 있어서 예시(목) 데이터로 채운다.
// 이 카드는 비중은 작아도 여러 브랜드가 동시에 새로 내기 시작한 급상승 색이라, 그런 모양(소량·높은 증가율)으로 만든다.
const demoBrands = (rows: [string, number, number][]) =>
  rows.map(([brandName, percent, itemCount]) => ({ brandName, percent, itemCount }));
const DEMO_TREND_COLORS: TrendColorData[] = [
  {
    rank: 1, colorName: "버터 옐로우", colorHex: "#F1DE9C", score: 94, growthRate: 186, competitorCount: 4,
    averagePercent: 4, totalItemCount: 61,
    brands: demoBrands([["COS", 6, 21], ["ZARA", 5, 18], ["H&M", 3, 14], ["마시모두띠", 2, 8]]),
  },
  {
    rank: 2, colorName: "체리 레드", colorHex: "#8B1E2D", score: 89, growthRate: 142, competitorCount: 4,
    averagePercent: 3, totalItemCount: 47,
    brands: demoBrands([["ZARA", 5, 17], ["마시모두띠", 3, 12], ["H&M", 2, 11], ["COS", 2, 7]]),
  },
  {
    rank: 3, colorName: "세이지 그린", colorHex: "#9FAF8C", score: 83, growthRate: 117, competitorCount: 3,
    averagePercent: 3, totalItemCount: 33,
    brands: demoBrands([["COS", 4, 14], ["마시모두띠", 3, 11], ["H&M", 2, 8]]),
  },
  {
    rank: 4, colorName: "아이시 블루", colorHex: "#BCD6E8", score: 78, growthRate: 96, competitorCount: 3,
    averagePercent: 2, totalItemCount: 26,
    brands: demoBrands([["H&M", 3, 12], ["ZARA", 2, 9], ["COS", 1, 5]]),
  },
];

const toTreeMapEntry = (brandData: BrandColorData): TreeMapEntry => ({
  brand: brandData.brand === "ALL" ? "전체" : brandData.brand,
  data: brandData.colors.map((c) => ({
    name: c.name,
    size: c.value,
    fill: c.color,
  })),
});

// 색상 비중 비교 스켈레톤 — 카드 2개(전체·내 브랜드) 자리. 블록형은 366px 카드, 리스트형은 행 5개
function ColorCompareSkeleton({ viewMode }: { viewMode: "grid" | "list" }) {
  const bar = "animate-pulse rounded-md bg-[rgba(11,14,15,0.06)]";
  return (
    <div className="flex w-full items-start gap-5" aria-busy="true" aria-label="색상 비중 불러오는 중">
      {[0, 1].map((i) =>
        viewMode === "grid" ? (
          <div key={i} className="flex h-[366px] min-w-0 flex-1 flex-col gap-4 rounded-lg border border-[#E4E4E4] bg-white p-4">
            <div className={`${bar} h-6 w-32`} />
            <div className="grid min-h-0 flex-1 grid-cols-[3fr_2fr_2fr] gap-1">
              <div className={`${bar} rounded-none rounded-l-lg`} />
              <div className="flex flex-col gap-1">
                <div className={`${bar} flex-[3] rounded-none`} />
                <div className={`${bar} flex-[2] rounded-none`} />
              </div>
              <div className="flex flex-col gap-1">
                <div className={`${bar} flex-[2] rounded-none rounded-tr-lg`} />
                <div className={`${bar} flex-[3] rounded-none rounded-br-lg`} />
              </div>
            </div>
          </div>
        ) : (
          <div key={i} className="flex min-w-0 flex-1 flex-col gap-4 rounded-lg border border-[#F6F8FA] bg-[#F9FAFB] p-4">
            <div className={`${bar} h-6 w-32`} />
            <div className="flex flex-col gap-2">
              {[0, 1, 2, 3, 4].map((r) => (
                <div key={r} className="flex h-12 items-center justify-between rounded-lg border border-[#E4E4E4] bg-white px-3">
                  <div className="flex items-center gap-3">
                    <div className="size-5 animate-pulse rounded-full bg-[rgba(11,14,15,0.06)]" />
                    <div className={`${bar} h-4 w-16`} />
                  </div>
                  <div className={`${bar} h-7 w-[120px]`} />
                </div>
              ))}
            </div>
          </div>
        ),
      )}
    </div>
  );
}

// demo: 멤버십 전 고객의 예시 화면 — 필터 대신 예시 브랜드(ANALYSIS_DEMO_BRANDS)로 조회하고 브랜드 추가는 숨긴다
function NewColorAnalysis({ demo = false }: { demo?: boolean }) {
  const { brandList: filterBrands } = useFilterStore();
  const brandList = demo ? ANALYSIS_DEMO_BRANDS : filterBrands;
  // localStorage 복원 전엔 brandList가 빈 배열이라, 실제 저장된 브랜드
  // 필터로 바뀌기 전에 "전체 브랜드" 조회가 한 번 먼저 나가는 걸 막는다.
  const isFilterHydrated = useFilterStoreHydrated();
  const [isCompareModalOpen, setCompareModalOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [period, setPeriod] = useStoredPeriod("color");
  // 연도·시즌 선택은 관리자에게만 먼저 공개 — 그 밖에는 전체 기간
  const periodEnabled = useAnalysisPeriodEnabled();
  const periodParams = useAnalysisPeriodParams(period);

  const [allBrandData, setAllBrandData] = useState<TreeMapEntry[]>([]);
  const [displayTreeMapBrands, setDisplayTreeMapBrands] = useState<
    TreeMapEntry[]
  >([]);
  const [trendColors, setTrendColors] = useState<TrendColorData[]>([]);
  // 색상 비중 그래프 첫 조회 중 — 카드가 아직 없을 때 스켈레톤을 보여준다
  const [graphLoading, setGraphLoading] = useState(true);
  // 기본 화면 = 전체 브랜드 색상 + 내 브랜드(설정에서 고른 자사 브랜드). 예시 화면에는 없다
  const { ownBrand, loaded: ownBrandLoaded, load: loadOwnBrand } = useOwnBrandStore();
  const [ownEntry, setOwnEntry] = useState<TreeMapEntry | null>(null);
  const [isAddHovered, setIsAddHovered] = useState(false);
  // 마지막으로 그래프를 불러온 브랜드 필터 — 연도·시즌만 바뀐 재조회인지 구분한다
  const lastBrandsKey = useRef<string | null>(null);

  // 추가한 비교 브랜드는 새로고침해도 유지(예시 화면 제외)
  useEffect(() => {
    if (demo || lastBrandsKey.current === null) return;
    writeStored(
      COMPARE_KEY,
      displayTreeMapBrands.map((b) => b.brand).filter((name) => name !== "전체"),
    );
  }, [displayTreeMapBrands, demo]);

  useEffect(() => {
    if (!isFilterHydrated && !demo) return;
    const load = async () => {
      setGraphLoading(true);
      try {
        const res = await GetColorGraph(
          demo ? ANALYSIS_DEMO_BRANDS : undefined,
          periodParams,
        );
        const mapped = Array.isArray(res?.brands)
          ? res.brands.map(toTreeMapEntry)
          : [];
        setAllBrandData(mapped);

        const initial = mapped.find((b) => b.brand === "전체") ?? mapped[0];
        // 예시 화면은 브랜드 2개를 골라 비교하는 실제 사용 모습으로 — 전체 옆에 예시 브랜드 앞의 2개를 붙인다
        const demoPair = demo
          ? ANALYSIS_DEMO_BRANDS.map((name) => mapped.find((b) => b.brand === name))
              .filter((b): b is TreeMapEntry => !!b && b.data.length > 0)
              .slice(0, 2)
          : [];
        if (!initial) return;
        // 연도·시즌만 바뀐 재조회면 지금 띄워 둔 비교 브랜드는 그대로 두고 데이터만 새 기간 값으로 바꾼다.
        // (전에는 매번 '전체'만 남기고 초기화돼, 추가한 브랜드가 사라졌다)
        // 브랜드 필터 자체가 바뀌었으면 예전처럼 '전체'부터 다시
        const brandsKey = brandList.join("|");
        const firstLoad = lastBrandsKey.current === null;
        const brandsChanged = !firstLoad && lastBrandsKey.current !== brandsKey;
        lastBrandsKey.current = brandsKey;
        setDisplayTreeMapBrands((prev) => {
          if (firstLoad && !demo) {
            // 새로고침 직후: 저장해 둔 비교 브랜드(현재 필터에 있는 것만)를 다시 띄운다
            const saved = readStored<string[]>(COMPARE_KEY, [])
              .map((name) => mapped.find((b) => b.brand === name))
              .filter((b): b is TreeMapEntry => !!b)
              .slice(0, 2);
            return [initial, ...saved];
          }
          if (prev.length === 0 || brandsChanged) return [initial, ...demoPair];
          return prev.map(
            (shown) =>
              mapped.find((b) => b.brand === shown.brand) ??
              (shown.brand === "전체" ? initial : { brand: shown.brand, data: [] }),
          );
        });
      } catch {
        // 색상 그래프 로드 실패 시 빈 배열 유지
      } finally {
        setGraphLoading(false);
      }
    };
    load();
  }, [brandList, isFilterHydrated, demo, periodParams]);

  useEffect(() => {
    if (!isFilterHydrated && !demo) return;
    const load = async () => {
      try {
        const res = await GetTrendColor(
          demo ? ANALYSIS_DEMO_BRANDS : undefined,
          // 연도는 빼고 시즌만 — 안 골랐으면 지금 계절, '전체'면 조건 없음
          periodParams.season,
        );
        setTrendColors(
          Array.isArray(res?.trend_color)
            ? res.trend_color.map(toTrendColorData)
            : [],
        );
      } catch {
        // 트렌드 색상 로드 실패 시 빈 배열 유지
      }
    };
    load();
  }, [brandList, isFilterHydrated, demo, periodParams]);

  useEffect(() => {
    if (!demo && !ownBrandLoaded) loadOwnBrand();
  }, [demo, ownBrandLoaded, loadOwnBrand]);

  // 내 브랜드 색상 — 관심 브랜드 조회 결과에 있으면 그대로, 없으면 따로 불러온다
  useEffect(() => {
    if (demo || !ownBrand) {
      setOwnEntry(null);
      return;
    }
    const found = allBrandData.find((b) => b.brand === ownBrand);
    if (found) {
      setOwnEntry(found);
      return;
    }
    let cancelled = false;
    GetColorGraph([ownBrand], periodParams)
      .then((res) => {
        if (cancelled) return;
        const entry = Array.isArray(res?.brands)
          ? res.brands.map(toTreeMapEntry).find((b) => b.brand === ownBrand)
          : undefined;
        setOwnEntry(entry ?? { brand: ownBrand, data: [] });
      })
      .catch(() => {
        if (!cancelled) setOwnEntry({ brand: ownBrand, data: [] });
      });
    return () => {
      cancelled = true;
    };
  }, [demo, ownBrand, allBrandData, periodParams]);

  // 화면에 그릴 카드 — 전체, 내 브랜드, 그다음 추가한 경쟁사(내 브랜드와 겹치면 뺀다)
  const shownBlocks: { entry: TreeMapEntry; isOwn: boolean }[] = displayTreeMapBrands
    .filter((b) => !(ownEntry && b.brand === ownEntry.brand))
    .map((entry) => ({ entry, isOwn: false }));
  if (ownEntry) shownBlocks.splice(Math.min(1, shownBlocks.length), 0, { entry: ownEntry, isOwn: true });
  const blockTitle = (brand: string, isOwn: boolean) =>
    isOwn ? "내 브랜드" : brand === "전체" ? "전체 브랜드 색상" : brand;

  const handleCompareSubmit = (brands: string[]) => {
    brands.forEach((brandName) => {
      if (displayTreeMapBrands.length >= 3) return;
      if (displayTreeMapBrands.some((d) => d.brand === brandName)) return;
      const entry = allBrandData.find((b) => b.brand === brandName) ?? {
        brand: brandName,
        data: [],
      };
      setDisplayTreeMapBrands((prev) => [...prev, entry]);
    });
  };

  const handleRemoveTreeMap = (brandName: string) => {
    if (displayTreeMapBrands.length <= 1) return;
    setDisplayTreeMapBrands((prev) =>
      prev.filter((b) => b.brand !== brandName),
    );
  };

  return (
    <div>
      {demo && (
        <div className="mt-2">
          <AnalysisDemoBanner brandNames={ANALYSIS_DEMO_BRANDS} />
        </div>
      )}
      {/* <div className="flex items-center justify-between w-full px-3 py-2 border rounded-lg cursor-pointer bg-surface-base border-surface-base">
        <div className="flex items-center gap-9">
          <span className="text-sm font-medium text-tx-alt">시즌선택</span>
          <span className="text-base font-semibold text-tx-neutral">
            2025 Spring/Summer
          </span>
        </div>
        <Icon icon="ph:caret-down-bold" className="w-4 h-4 text-icon-neutral" />
      </div> */}
      <div className="flex items-end justify-between gap-2 mt-2 mb-5">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            {/* Headline — 24px·600·133%·-0.48px, #0B0E0F */}
            <header className="text-[24px] font-semibold leading-[1.33] tracking-[-0.48px] text-[#0B0E0F]">
              색상 비중 비교
            </header>
            <QuestionTooltip
              label="브랜드별 인기 색상"
              infoText="최대 2개 브랜드를 선택해 각 브랜드에서 가장 많이 출시한 상위 5개 색상의 비중과 관련 상품을 비교해 볼 수 있어요."
            />
          </div>
          <p className="text-base font-medium leading-[1.5] tracking-[-0.08px] text-tx-alt">
            세부 톤까지 확장된 색상 흐름을 브랜드 단위로 확인해보세요.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
        {periodEnabled && (
          <AnalysisSeasonSelect value={period} onChange={setPeriod} />
        )}
        {/* 뷰 전환 버튼 그룹 */}
        <div className="flex items-start gap-1 border rounded-md bg-fill-bg-strong border-[#F6F8FA] shrink-0">
          <button
            onClick={() => setViewMode("grid")}
            aria-label="블록형으로 보기"
            className={`flex size-[34px] items-center justify-center rounded-md border p-1 transition-all ${viewMode === "grid" ? "bg-white border-line-alt" : "border-transparent"}`}
          >
            <img src={blockIcon} alt="" className="size-[22px] shrink-0" />
          </button>
          <button
            onClick={() => setViewMode("list")}
            aria-label="리스트형으로 보기"
            className={`flex size-[34px] items-center justify-center rounded-md border p-1 transition-all ${viewMode === "list" ? "bg-white border-line-alt" : "border-transparent"}`}
          >
            <img src={listIcon} alt="" className="size-6 shrink-0" />
          </button>
        </div>
        </div>
      </div>
      {/* 그래프 영역: viewMode에 따라 TreeMap 또는 ColorBar를 보여줌 */}
      {(graphLoading || (!isFilterHydrated && !demo)) && displayTreeMapBrands.length === 0 ? (
        <ColorCompareSkeleton viewMode={viewMode} />
      ) : brandList.length === 0 ? (
        <div className="flex items-center justify-center w-full border h-91 bg-surface-base border-surface-base rounded-xl">
          <p className="text-base font-medium text-icon-neutral">
            브랜드를 선택해주세요
          </p>
        </div>
      ) : (
        // 피그마 5643-30571 — 블록이 3개 이상이면 2열로 줄바꿈(가로·세로 간격 20), 추가(+) 버튼은 마지막 블록 옆(폭 40)
        <div
          className={`w-full gap-5 transition-all duration-500 ${
            shownBlocks.length >= 3 ? "grid grid-cols-2" : "flex items-start"
          }`}
        >
          {shownBlocks.map(({ entry: block, isOwn }) => (
            <div
              key={`${isOwn ? "own" : "cmp"}-${block.brand}`}
              className={shownBlocks.length >= 3 ? "min-w-0" : "flex-1 min-w-0"}
            >
              {viewMode === "grid" ? (
                <ColorTreeMap
                  title={blockTitle(block.brand, isOwn)}
                  subtitle={isOwn ? block.brand : undefined}
                  data={block.data}
                  onClose={
                    block.brand !== "전체" && !isOwn
                      ? () => handleRemoveTreeMap(block.brand)
                      : undefined
                  }
                />
              ) : (
                <ColorBar
                  title={
                    isOwn
                      ? "내 브랜드"
                      : block.brand === "전체"
                        ? "전체 브랜드 색상 분석"
                        : block.brand
                  }
                  // "전체" 블록은 브랜드명이 없으니, 사용자가 선택한 모든
                  // 브랜드(brandList)를 brand=A&brand=B... 로 반복 전송한다.
                  brand={block.brand === "전체" ? brandList : block.brand}
                  data={block.data}
                  onClose={
                    block.brand !== "전체" && !isOwn
                      ? () => handleRemoveTreeMap(block.brand)
                      : undefined
                  }
                  period={periodParams}
                />
              )}
            </div>
          ))}

          {/* 브랜드 추가 버튼 — 너비 40px, #F9FAFB, 테두리 #E4E4E4, 둥글기 8px. 호버 시 툴팁 */}
          {!demo && displayTreeMapBrands.length < 3 && (
            <div
              className={`relative shrink-0 ${
                shownBlocks.length >= 3
                  ? "w-10 justify-self-start self-stretch"
                  : viewMode === "list"
                    ? "self-stretch"
                    : ""
              }`}
            >
              <button
                onClick={() => setCompareModalOpen(true)}
                onMouseEnter={() => setIsAddHovered(true)}
                onMouseLeave={() => setIsAddHovered(false)}
                aria-label="비교 분석 대상 브랜드 추가하기"
                className={`flex ${viewMode === "list" || shownBlocks.length >= 3 ? "h-full" : "h-[366px]"} w-10 flex-col items-center justify-center rounded-md border border-line-alt bg-fill-bg-strong transition-colors hover:bg-surface-base`}
              >
                <img src={add24Icon} alt="" className="size-6 shrink-0" />
              </button>
              {isAddHovered && (
                <div className="pointer-events-none absolute bottom-[calc(50%+20px)] left-1/2 z-50 flex -translate-x-1/2 flex-col items-center drop-shadow-[0_4px_8px_rgba(0,0,0,0.1)]">
                  <div className="rounded-md bg-black/75 px-2 py-1 text-center text-xs font-medium leading-[1.33] text-white whitespace-nowrap">
                    비교 분석 대상
                    <br />
                    브랜드 추가하기
                  </div>
                  <div className="h-[5px] w-2 bg-black/75 [clip-path:polygon(0_0,100%_0,50%_100%)]" />
                </div>
              )}
            </div>
          )}
        </div>
      )}
      <div className="flex flex-col gap-2 mt-14 mb-4">
        <div className="flex items-center gap-2">
          <header className="text-[24px] font-semibold leading-[1.33] tracking-[-0.48px] text-[#0B0E0F]">
            신규 주목 색상
          </header>
          <QuestionTooltip
            label="트렌드 색상"
            infoText="선택한 경쟁사 브랜드의 최근 3개월 출시 증가율과 동시 채택 여부를 분석해 새롭게 주목받는 색상을 보여드려요. 분석 대상이 없으면 전체 브랜드를 기준으로 제공해요."
          />
        </div>
        <p className="text-base font-medium leading-[1.5] tracking-[-0.08px] text-tx-alt">
          모든 경쟁사가 소량으로 동시 출시 중인 유행 색상입니다.
        </p>
      </div>
      <div className="grid items-start grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {(demo && trendColors.length === 0 ? DEMO_TREND_COLORS : trendColors).map((item) => (
          <TrendColorBox
            key={item.rank}
            data={item}
            period={{ season: periodParams.season }}
          />
        ))}
      </div>
      <BrandCompareModal
        isOpen={isCompareModalOpen}
        onClose={() => setCompareModalOpen(false)}
        onSubmit={handleCompareSubmit}
        alreadyAdded={[
          ...displayTreeMapBrands.map((b) => b.brand),
          ...(ownEntry ? [ownEntry.brand] : []),
        ]}
      />
    </div>
  );
}

export default NewColorAnalysis;
