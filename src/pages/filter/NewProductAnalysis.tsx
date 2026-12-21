import FilterSideBar from "@/components/filter/FilterSideBar";
import { useCompareStore } from "@/stores/CompareStore";
import ProductBox from "@/components/product/ProductBox";
import ProductDetailContent from "@/components/product/ProductDetailContent";
import { useProductStore } from "@/stores/ProductStore";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import Modal from "react-modal";
import SideFilterModal from "@/components/filter/SideFilterModal";
import useFilteredData from "@/lib/filteredData";
import { useFilterStore, useFilterStoreHydrated } from "@/stores/FilterStore";
import {
  useSubscriptionStore,
  isBasicPlan,
  getEffectivePlan,
  isLockedPlan,
  toBillingPlan,
  isNewTrial,
} from "@/stores/SubscriptionStore";
import { getBrandCap } from "@/lib/brandCap";
import BoxButton from "@/components/common/BoxButton";
import { useUIStore } from "@/stores/UIStore";
import errorIcon from "@/assets/etc/error.svg";
import SubscriptionLockOverlay from "@/components/common/SubscriptionLockOverlay";

import { GetProductList } from "@/apis/AnalysisAPI";
import type { ApiDetail } from "@/types/Product";
import { trackFeatureViewed, trackProductsLoaded } from "@/lib/analytics";

function NewProductAnalysis() {
  const {
    selectedProductId,
    setSelectedProductId,
    setResultLists,
    resultLists,
  } = useProductStore((s) => s);

  const [isFilterOpen, setFilterOpen] = useState(false);
  const [filterInitialTab, setFilterInitialTab] = useState("성별");
  const [selectedProduct, setSelectedProduct] = useState<ApiDetail | null>(
    null,
  );

  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [isFetching, setIsFetching] = useState(false);
  // 첫 조회(또는 필터 변경 후 재조회)가 끝났는지 — 끝나기 전엔 스켈레톤, 끝났는데 비었으면 안내 문구
  const [hasLoaded, setHasLoaded] = useState(false);
  const [isResetting, setIsResetting] = useState(true);
  const isFetchingRef = useRef(false);
  // 필터가 바뀌어 처음부터 다시 불러올 때(cursor=null) 쓰는, "지금 유효한
  // 요청"을 가리키는 컨트롤러. 새로고침 직후처럼 필터 스토어가 아직
  // 복원되기 전에 빈 필터로 한 번, 복원된 뒤 올바른 필터로 또 한 번 요청이
  // 나갈 수 있는데, 이전 요청을 취소해서 늦게 도착한 빈 필터 응답이 올바른
  // 필터 응답을 덮어쓰지 못하게 한다.
  const fetchAbortRef = useRef<AbortController | null>(null);
  // 이 탭 뷰(마운트)당 feature_viewed(product_count 포함)를 딱 한 번만
  // 보내기 위한 플래그 — 필터를 바꿔서 다시 불러올 때마다 또 보내면
  // "화면 조회" 지표가 아니라 "필터 변경" 지표가 돼버린다.
  const hasTrackedViewRef = useRef(false);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const clickedItemRef = useRef<string | null>(null);
  const itemButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const sectionRef = useRef<HTMLElement | null>(null);

  const isDetailOpen = !!selectedProductId;
  // 비교 바가 접혀 왼쪽 아래 카드로 떠 있는지(CompareBar 의 isThin 과 같은 조건)
  const compareCount = useCompareStore((s) => s.items.length);
  const compareCollapsed = useCompareStore((s) => s.barCollapsed);
  const compareEmptyOpen = useCompareStore((s) => s.barEmptyOpen);
  const compareCardFloating = compareCount === 0 ? !compareEmptyOpen : compareCollapsed;
  const {
    selectedColors,
    selectedGenders,
    selectedCategories,
    selectedDetails,
    selectedPatterns,
    selectedSeasons,
    selectedMoods,
    selectedSeasonFeels,
  } = useFilteredData();
  const { brandList, platformList } = useFilterStore();
  // localStorage 복원(zustand persist)이 끝나기 전에는 필터가 전부 빈
  // 값이라, 이 값이 true가 되기 전엔 조회 자체를 미룬다 — 안 그러면
  // 새로고침 직후 필터 없는 결과가 잠깐 나왔다가 필터링된 결과로 바뀌는
  // 깜빡임(+그 사이의 낭비되는 API 호출)이 생긴다.
  const isFilterHydrated = useFilterStoreHydrated();
  const interestBrandPicks = useFilterStore((s) => s.interestBrandPicks);
  const { subscription, loaded: subscriptionLoaded } = useSubscriptionStore(
    (s) => s,
  );
  const isLocked =
    subscriptionLoaded && isLockedPlan(getEffectivePlan(subscription));
  const openSettingsModal = useUIStore((s) => s.openSettingsModal);
  // 개발 중 실제 basic 플랜 없이도 배너를 확인하기 위한 디버그 강제 노출: /?showBrandModal=1
  const isDevBannerForce =
    import.meta.env.DEV &&
    new URLSearchParams(window.location.search).get("showBrandModal") === "1";
  // Basic·Pro 플랜인데 저장된 관심 브랜드를 하나도 고르지 않았으면 항상 노출.
  // (지금 화면에서 필터링 중인 brandList가 아니라 저장된 픽 기준으로 판단 —
  // 안 그러면 일부만 보려고 체크를 풀었을 때도 배너가 다시 뜬다. 일부만
  // 고른 상태는 그대로 분석에 쓰이므로 배너를 띄우지 않는다.)
  // 요금제 판정은 구독 상태까지 본 값으로 한다 — 체험 미시작·만료 계정도
  // plan 값은 "basic"으로 와서, plan만 보면 관심 브랜드 설정이 없는 계정에
  // 이 배너가 떠서 "브랜드 선택하기"가 빈 설정 화면으로 갔다.
  const effectivePlan = getEffectivePlan(subscription);
  const brandCap = getBrandCap(toBillingPlan(effectivePlan), isNewTrial(subscription));
  const showBrandNotice =
    (isDevBannerForce ||
      isBasicPlan(effectivePlan === "none" || effectivePlan === "expired" ? undefined : effectivePlan) ||
      effectivePlan === "pro") &&
    interestBrandPicks.length === 0;

  const fetchData = useCallback(
    async (cursor: string | null = null) => {
      // 무한스크롤(다음 페이지, cursor 있음)만 겹쳐 호출을 막는다. 처음부터
      // 다시 불러오는 경우(cursor=null, 필터 변경)는 진행 중이던 이전
      // 요청을 취소하고 새 요청을 최신 것으로 확정한다.
      if (cursor != null && isFetchingRef.current) return;

      fetchAbortRef.current?.abort();
      const controller = new AbortController();
      fetchAbortRef.current = controller;

      try {
        isFetchingRef.current = true;
        setIsFetching(true);
        if (!cursor) setIsResetting(true);
        const data = await GetProductList({
          brandList,
          platformList,
          selectedColors,
          selectedGenders,
          selectedCategories,
          selectedDetails,
          selectedPatterns,
          selectedSeasons,
          selectedMoods,
          selectedSeasonFeels,
          cursor,
          signal: controller.signal,
        });

        // 그 사이 더 최신 요청이 시작됐으면(=이 요청은 이미 취소됨) 응답이
        // 늦게 도착해도 반영하지 않는다.
        if (fetchAbortRef.current !== controller) return;

        const newList = Array.isArray(data?.items) ? data.items : [];
        // 처음 로드·스크롤 추가 로드·필터 변경 재조회 모두, 이번 회차에 새로
        // 불러온 개수만 보낸다(합계 = 불러와 본 상품 수).
        if (newList.length > 0) {
          trackProductsLoaded("product_analysis", newList.length, {
            brandList,
          });
        }

        if (!cursor) {
          setResultLists(newList);
          if (!hasTrackedViewRef.current) {
            hasTrackedViewRef.current = true;
            trackFeatureViewed("상품 분석", brandList, newList.length);
          }
        } else {
          setResultLists((prev) => [...prev, ...newList]);
        }

        setNextCursor(data?.nextCursor || null);
      } catch {
        // 무시: 취소됐거나 실패한 요청 — 목록은 비워두지 않고 이전 상태 유지
      } finally {
        // 이 요청이 여전히 "현재 요청"일 때만 로딩 상태를 내린다 — 취소된
        // 이전 요청의 finally가 최신 요청의 진행 중 상태를 덮어쓰지 않게.
        if (fetchAbortRef.current === controller) {
          isFetchingRef.current = false;
          setIsFetching(false);
          setIsResetting(false);
          setHasLoaded(true);
        }
      }
    },
    [
      brandList,
      platformList,
      selectedColors,
      selectedGenders,
      selectedCategories,
      selectedDetails,
      selectedPatterns,
      selectedSeasons,
      selectedMoods,
      selectedSeasonFeels,
      setResultLists,
    ],
  );

  useEffect(() => {
    setSelectedProductId(null);
  }, [setSelectedProductId]);

  // 상세 닫힐 때 클릭했던 상품이 보이도록 스크롤 복원.
  // scrollIntoView는 바깥 레이아웃(overflow-hidden 영역·main)까지 같이 밀어서
  // 필터·헤더 쪽이 잘린 채 고정됐다 — 목록의 스크롤 영역 안에서만 옮긴다.
  useLayoutEffect(() => {
    if (isDetailOpen || !clickedItemRef.current) return;
    const el = itemButtonRefs.current[clickedItemRef.current!];
    const section = sectionRef.current;
    if (!el || !section) return;
    // 상품에서 가장 가까운, 실제로 스크롤되는 영역(목록 안쪽 → section 순)
    let scroller: HTMLElement | null = el.parentElement;
    while (
      scroller &&
      scroller !== section &&
      scroller.scrollHeight <= scroller.clientHeight
    ) {
      scroller = scroller.parentElement;
    }
    const target = scroller ?? section;
    const offset =
      el.getBoundingClientRect().top -
      target.getBoundingClientRect().top -
      (target.clientHeight - el.offsetHeight) / 2;
    target.scrollTop += offset;
  }, [isDetailOpen]);

  // brandList 등은 상위(구독/관심 브랜드 로딩, 상세 필터 목록 로딩)가 끝날
  // 때마다 내용은 그대로인데 배열 참조만 새로 만들어지는 경우가 있다(예:
  // GetDetailList/GetPatternList 응답이 늦게 도착해 selectedDetails/
  // selectedPatterns가 빈 배열인 채로 참조만 바뀌는 경우). 참조가 아니라
  // 실제 값이 바뀌었을 때만 다시 불러오도록 내용 기준 키로 한 번 걸러서
  // 같은 조건으로 상품 목록 API가 중복 호출되지 않게 한다.
  const fetchKey = JSON.stringify([
    brandList,
    platformList,
    selectedColors,
    selectedGenders,
    selectedCategories,
    selectedDetails,
    selectedPatterns,
    selectedSeasons,
    selectedMoods,
    selectedSeasonFeels,
  ]);
  const lastFetchKeyRef = useRef<string | null>(null);

  useEffect(() => {
    // 필터 스토어 복원 전이면 fetchKey가 아직 빈 필터 기준이라 조회를
    // 미룬다 — 복원되면 fetchKey가 바뀌면서 이 effect가 다시 돈다.
    if (!isFilterHydrated) return;
    if (lastFetchKeyRef.current === fetchKey) return;
    lastFetchKeyRef.current = fetchKey;
    setNextCursor(null);
    fetchData(null);
  }, [isFilterHydrated, fetchKey, fetchData]);

  useEffect(() => {
    if (!nextCursor) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !isFetchingRef.current) {
          fetchData(nextCursor);
        }
      },
      {
        rootMargin: "200px",
        threshold: 0,
      },
    );

    const currentTarget = loadMoreRef.current;
    if (currentTarget) {
      observer.observe(currentTarget);
    }

    return () => {
      if (currentTarget) {
        observer.unobserve(currentTarget);
      }
      observer.disconnect();
    };
  }, [nextCursor, fetchData]);

  return (
    <div className="flex h-full gap-5 overflow-hidden">
      {/* 위 24px — 목록은 스크롤 안쪽에 여백을 둬서 스크롤하면 헤더 바로 아래까지 올라간다 */}
      {/* 필터 패널은 화면 높이 안에 들어오게(위아래 24px) — 넘치면 패널 안에서 스크롤.
          왼쪽 아래에 접힌 비교 카드(74px, 아래 16px)가 떠 있을 땐 그만큼 더 띄워 초기화 버튼을 가리지 않게 한다 */}
      <div className={`flex flex-col h-full pt-6 shrink-0 ${compareCardFloating ? "pb-[114px]" : "pb-6"}`}>
        <FilterSideBar
          onOpenFilter={(tab) => {
            setFilterInitialTab(tab);
            setFilterOpen(true);
          }}
        />
      </div>
      <div
        className={[
          "flex h-full flex-col gap-3 overflow-hidden",
          isDetailOpen ? "w-[220px] shrink-0" : "flex-1 min-w-0",
        ].join(" ")}
      >
        {showBrandNotice && !isDetailOpen && (
          // 피그마 9743-49318: #EAF2FE·둥글기 12·여백 8·간격 8, 글자 묶음 좌우 4(아이콘 20 + Title(sb)/small #3D3F41), 버튼 Box Buttons primary md
          <div
            data-tour="brand-banner"
            className="mt-6 flex w-[calc(100%-20px)] flex-shrink-0 items-center justify-center gap-2 rounded-lg bg-data-blue-lighten p-2"
          >
            <div className="flex min-w-0 flex-1 items-center gap-2 px-1">
              <img src={errorIcon} alt="" className="size-5 shrink-0" />
              <span className="min-w-0 flex-1 truncate typo-title-sm text-text-normal-neutral">
                아직 브랜드를 고르지 않았어요. 지금은 무신사 기본 데이터를 보고 있어요. 관심 브랜드 {brandCap}개를 고르면
                분석이 더 정확해져요.
              </span>
            </div>
            <BoxButton kind="primary" size="md" className="shrink-0" onClick={() => openSettingsModal("관심브랜드")}>
              브랜드 선택하기
            </BoxButton>
          </div>
        )}
        <section
          ref={sectionRef}
          className={`relative h-full flex-1 min-h-0 hide-scrollbar ${isLocked ? "overflow-hidden" : "overflow-auto"}`}
        >
          {isLocked && <SubscriptionLockOverlay />}
          <div
            className={[
              isDetailOpen
                ? "flex flex-col overflow-y-auto hide-scrollbar"
                : "flex flex-wrap overflow-y-auto hide-scrollbar",
              showBrandNotice && !isDetailOpen ? "pb-6" : "py-6",
              isLocked ? "pointer-events-none select-none" : "",
            ].join(" ")}
            style={
              isLocked ? { opacity: 0.5, filter: "blur(1.75px)" } : undefined
            }
          >
            {/* 처음·필터 변경 후 불러오는 동안 — 상품 카드 모양 스켈레톤 */}
            {isResetting && !isLocked && (
              <ProductSkeletonList count={isDetailOpen ? 3 : 12} />
            )}

            {/* 불러왔는데 조건에 맞는 상품이 없을 때 */}
            {hasLoaded && !isFetching && !isResetting && resultLists.length === 0 && (
              <div className="flex w-full flex-col items-center justify-center gap-2 py-24 text-center">
                <p className="typo-title-md text-text-normal-neutral">
                  조건에 맞는 상품이 없어요
                </p>
                <p className="typo-body-sm text-text-normal-alternative">
                  왼쪽 필터에서 조건을 줄이거나 바꿔 보세요.
                </p>
              </div>
            )}

            {!isResetting && resultLists.map((product, index) => (
              <button
                key={product.itemcode}
                ref={(el) => {
                  itemButtonRefs.current[product.itemcode] = el;
                }}
                data-tour={index === 0 ? "first-product-card" : undefined}
                onClick={() => {
                  clickedItemRef.current = product.itemcode;
                  setSelectedProductId(product.itemcode);
                  setSelectedProduct(product);
                }}
                className="text-left"
              >
                <ProductBox product={product} />
              </button>
            ))}

            {!isFetching && nextCursor && resultLists.length > 0 && (
              <div ref={loadMoreRef} className="w-full h-10" />
            )}

            {/* 다음 페이지(무한 스크롤) 불러오는 중 — 카드 스켈레톤 한 줄 */}
            {isFetching && !isResetting && resultLists.length > 0 && (
              <ProductSkeletonList count={isDetailOpen ? 1 : 4} />
            )}
          </div>
        </section>
      </div>

      {isDetailOpen && (
        // 테두리를 실선(1px)으로 둔다 — 그림자만 쓰면 화면 높이를 꽉 채운 박스의
        // 위아래 그림자가 바깥 영역에 잘려 가로선이 흐리게 보였다.
        // 그림자는 빼고(피그마 9855-23006), 둥글기 16px·테두리 #E4E4E4 만 남긴다
        <aside className="flex-1 min-w-0 mt-6 h-[calc(100%-24px)] px-5 py-8 overflow-y-auto bg-white hide-scrollbar rounded-xl border border-line-alt">
          <ProductDetailContent product={selectedProduct} />
        </aside>
      )}
      <Modal
        isOpen={isFilterOpen}
        onRequestClose={() => setFilterOpen(false)}
        overlayClassName="fixed inset-0 bg-scrim flex items-center justify-center z-[100]"
        // 테두리 1px #E4E4E4(피그마 안쪽 선 = border-box 테두리). inset 그림자로 그리면 칩 줄 배경(#F9FAFB)이
        // 그 위를 덮어 좌우 선이 끊겨 보여서 실제 테두리로 그린다. 그림자 Shadow/Modal 0 0 30 4%
        className="box-border flex flex-col py-5 bg-white border border-line-normal-alternative shadow-[0_0_30px_0_rgba(0,0,0,0.04)] outline-none w-125 h-138 rounded-xl overflow-hidden"
      >
        <SideFilterModal
          onClose={() => setFilterOpen(false)}
          initialTab={filterInitialTab}
        />
      </Modal>
    </div>
  );
}

// 상품 카드(ProductBox 220×370) 모양 스켈레톤 — 이미지 220 + 브랜드·상품명·가격·태그 자리
function ProductSkeletonList({ count }: { count: number }) {
  const bar = "animate-pulse rounded-sm bg-[rgba(11,14,15,0.06)]";
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          aria-hidden
          className="flex h-[370px] w-55 flex-col overflow-hidden border border-surface-base bg-white"
        >
          <div className="h-[220px] w-full shrink-0 animate-pulse bg-[rgba(11,14,15,0.06)]" />
          <div className="flex w-full flex-col gap-3 px-3 pb-4 pt-2">
            <div className={`${bar} h-4 w-24`} />
            <div className={`${bar} h-4 w-full`} />
            <div className={`${bar} h-5 w-20`} />
            <div className="flex gap-1">
              <div className={`${bar} h-5 w-12`} />
              <div className={`${bar} h-5 w-12`} />
            </div>
          </div>
        </div>
      ))}
    </>
  );
}

export default NewProductAnalysis;
