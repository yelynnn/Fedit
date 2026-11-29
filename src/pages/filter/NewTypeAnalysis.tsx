import NewTypeBox from "@/components/type/NewTypeBox";
import { MockNewTypeData } from "@/data/mock/MockNewTypeData";
import { useEffect, useState } from "react";
import { GetCategoryGraph } from "@/apis/AnalysisAPI";
import QuestionTooltip from "@/components/common/QuestionTooltip";
import { useFilterStore, useFilterStoreHydrated } from "@/stores/FilterStore";
import AnalysisDemoBanner from "@/components/common/AnalysisDemoBanner";
import { ANALYSIS_DEMO_BRANDS } from "@/lib/analysisDemo";
import OwnBrandInsights from "@/components/type/OwnBrandInsights";
import AnalysisSeasonSelect, {
  useStoredPeriod,
  useAnalysisPeriodEnabled,
  useAnalysisPeriodParams,
} from "@/components/filter/AnalysisSeasonSelect";

type TypeBlock = (typeof MockNewTypeData)[number];

// demo: 멤버십 전 고객의 예시 화면 — 필터 대신 예시 브랜드(ANALYSIS_DEMO_BRANDS)로 조회한다
function NewTypeAnalysis({ demo = false }: { demo?: boolean }) {
  const [blocks, setBlocks] = useState<TypeBlock[]>([]);
  // 처음엔 불러오는 중으로 시작 — 첫 조회 전 빈 화면 대신 스켈레톤
  const [loading, setLoading] = useState(true);
  // GetCategoryGraph는 브랜드 필터를 인자로 안 받고 useFilterStore.getState()로
  // 직접 읽는다. 이 effect는 원래 마운트 시 한 번만(deps=[]) 돌아서, 새로고침
  // 직후 localStorage 복원이 끝나기 전에 실행되면 brandList가 계속 빈
  // 값으로 조회돼버리고 이후에 복원이 끝나도 다시 불러오지 않았다 — 저장해둔
  // 브랜드 필터가 "유형 분석"에는 아예 반영 안 되는 상태로 계속 남는 버그.
  // brandList를 deps에 넣고 복원 완료까지 기다리도록 고친다.
  const { brandList } = useFilterStore();
  const isFilterHydrated = useFilterStoreHydrated();
  const [period, setPeriod] = useStoredPeriod("type");
  // 연도·시즌 선택과 자사 맞춤 분석은 관리자에게만 먼저 공개
  const periodEnabled = useAnalysisPeriodEnabled();
  const periodParams = useAnalysisPeriodParams(period);

  // 카드 목록은 카드 폭(340~400px)이 정해져 있어 화면 오른쪽 끝까지 차지 않는다.
  useEffect(() => {
    if (!isFilterHydrated && !demo) return;
    const load = async () => {
      try {
        setLoading(true);
        const res = await GetCategoryGraph(
          demo ? ANALYSIS_DEMO_BRANDS : undefined,
          periodParams,
        );

        const list = (
          Array.isArray(res)
            ? res
            : (res?.brands ?? res?.items ?? res?.data ?? [])
        ) as TypeBlock[];

        setBlocks(list);
      } catch {
        setBlocks([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [brandList, isFilterHydrated, demo, periodParams]);

  return (
    <div>
      {demo && (
        <div className="mb-6">
          <AnalysisDemoBanner brandNames={ANALYSIS_DEMO_BRANDS} />
        </div>
      )}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <header className="text-2xl font-semibold leading-9 text-tx-neutral">
            유형 분석
          </header>
          <QuestionTooltip
            label="유형 트렌드"
            infoText="상품 유형별 출시 비중과 최근 빠르게 증가한 실루엣을 확인하고, 시장에서 성장하고 있는 유형의 흐름을 남보다 먼저 잡아보세요."
          />
        </div>
        {/* 연도·시즌은 설명 문구 줄의 오른쪽 끝(아래 카드들이 화면 폭을 채우므로 끝이 맞는다) */}
        <div
          // 좁은 화면에서는 연도·시즌이 설명 아래 줄로 내려간다
          className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3"
        >
          <p className="text-base font-semibold leading-6 text-icon-neutral">
            최근 주목받는 상품 유형과 연관 키워드를 탐색해보세요.
          </p>
          {periodEnabled && (
            <AnalysisSeasonSelect value={period} onChange={setPeriod} strong />
          )}
        </div>
      </div>

      {!demo && periodEnabled && <OwnBrandInsights period={periodParams} />}

      <div
        // 표는 최소 340px — 한 줄에 들어가는 만큼 놓고 남는 폭은 고르게 나눠 오른쪽 빈 공간 없이 채운다
        // (노트북 2~3개, 큰 화면 4개 이상). 화면이 340px보다 좁으면 화면 폭에 맞춘다.
        className="grid gap-6 mt-8"
        style={{
          gridTemplateColumns: "repeat(auto-fill, minmax(min(340px, 100%), 1fr))",
        }}
      >
        {/* 불러오는 동안 — 유형 표(NewTypeBox) 모양 스켈레톤 3개 */}
        {loading && [0, 1, 2].map((i) => <TypeBoxSkeleton key={i} />)}
        {!loading && blocks.length === 0 && (
          <div className="px-1 text-sm text-gray-500">
            표시할 데이터가 없어요.
          </div>
        )}
        {!loading &&
          blocks.map((block) => <NewTypeBox key={block.brand} block={block} />)}
      </div>
    </div>
  );
}

// 유형 표 스켈레톤 — 브랜드·합계 줄 + 머리(#242628 자리) + 행 6개
function TypeBoxSkeleton() {
  const bar = "animate-pulse rounded-sm bg-[rgba(11,14,15,0.06)]";
  return (
    <div aria-hidden className="h-fit w-full min-w-0">
      <div className={`${bar} h-7 w-40`} />
      <section className="mt-5 w-full overflow-hidden rounded-xl border border-gray-200">
        <div className="h-9 animate-pulse bg-[rgba(11,14,15,0.12)]" />
        <div className="divide-y divide-gray-200">
          {[0, 1, 2, 3, 4, 5].map((r) => (
            <div key={r} className="flex items-center gap-3 bg-white px-4 py-3">
              <div className="flex flex-1 items-center gap-2">
                <div className="size-3 animate-pulse rounded-full bg-[rgba(11,14,15,0.06)]" />
                <div className={`${bar} h-4 w-20`} />
              </div>
              <div className="flex flex-1 justify-center">
                <div className={`${bar} h-4 w-10`} />
              </div>
              <div className="flex flex-1 justify-center">
                <div className={`${bar} h-4 w-12`} />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default NewTypeAnalysis;
