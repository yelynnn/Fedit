import { Icon } from "@iconify/react";
// 비교 추가 아이콘 — 피그마 add_300(20px, #3D3F41)
import add300Icon20 from "@/assets/etc/add300Icon20.svg";
import { useEffect, useState } from "react";
import { useFilterStore } from "@/stores/FilterStore";
import { useUIStore } from "@/stores/UIStore";
import BrandFilterModal from "../filter/BrandFilterModal";
import ExcelDownloadButton from "../filter/ExcelDownloadButton";
import { getPlatformBrandCounts } from "@/lib/platformBrandCounts";
import { useFeatureReleased } from "@/lib/features";
import { useProductStore } from "@/stores/ProductStore";
import SaveToBoardButton from "../product/SaveToBoardButton";
import { COMPARE_MAX, useCompareStore } from "@/stores/CompareStore";
import dashboardIcon from "@/assets/etc/dashboardIcon.svg";
import analysisIcon from "@/assets/etc/analysisIcon.svg";
import colorIcon from "@/assets/etc/colorIcon.svg";
import categoryIcon from "@/assets/etc/categoryIcon.svg";
import runwayIcon from "@/assets/etc/runwayIcon.svg";
import gridIcon from "@/assets/etc/gridIcon.svg";
import storeFilledIcon from "@/assets/etc/storeFilledIcon.svg";
import arrowBackIcon from "@/assets/etc/arrowBackIcon.svg";
import bookmarkIcon from "@/assets/etc/bookmarkIcon.svg";
import linkIcon from "@/assets/etc/linkIcon.svg";
import sep16Icon from "@/assets/etc/sep16Icon.svg";
import moreHorizIcon from "@/assets/etc/moreHorizIcon.svg";
import IconButton from "@/components/common/IconButton";
import RunwaySeasonSelect from "@/components/runway/RunwaySeasonSelect";
import { contentWidthFor } from "@/lib/contentWidth";

// 헤더 왼쪽 제목 아이콘 — 사이드바 메뉴 아이콘과 같은 이미지를 쓴다
const TAB_ICONS: Record<string, { src?: string; iconify?: string }> = {
  "실시간 랭킹": { src: dashboardIcon },
  "상품 분석": { src: analysisIcon },
  "색상 분석": { src: colorIcon },
  "유형 분석": { src: categoryIcon },
  "패션쇼 분석": { src: runwayIcon },
  "고객 분석": { iconify: "ph:users-three-fill" },
  "내 보드": { iconify: "lucide:layout-panel-left" },
};

// 헤더 오른쪽 버튼 공통 모양 — 높이 34px, 패딩 4px 8px, 아이콘·글씨 간격 6px,
// 둥글기 8px, 1px #E4E4E4 테두리, 흰 바탕, Body(md)/small(14px·500) #3D3F41
const HEADER_BUTTON =
  "flex h-[34px] shrink-0 cursor-pointer select-none items-center justify-center gap-[6px] rounded-md border border-[#E4E4E4] bg-white px-2 py-1 text-[14px] font-medium leading-[1.43] tracking-[-0.07px] text-[#3D3F41] transition-colors hover:bg-surface-base";
// 헤더 버튼 아이콘 크기(13.75 × 16.25, #3D3F41)
const HEADER_ICON = "h-[16.25px] w-[13.75px] shrink-0 text-[#3D3F41]";
// 저장됨·비교 추가됨 상태 — Fill/Primary/Normal 배경, Text/Normal/Inverse 글자, Body(md)/small
const HEADER_BUTTON_ACTIVE =
  "flex h-[34px] shrink-0 cursor-pointer select-none items-center justify-center gap-[6px] rounded-md border border-fill-primary bg-fill-primary px-2 py-1 text-[14px] font-medium leading-[1.43] tracking-[-0.07px] text-tx-inverse transition-colors hover:bg-fill-primary-hover";
const HEADER_ICON_ACTIVE = "h-4 w-4 shrink-0 text-tx-inverse";
// 1024px 이하(피그마 Header breakpoint=1024, 9587-77288): 상품 줄 버튼은 글씨 없이 34px 정사각 아이콘 버튼(아이콘 22px)
const COMPACT_BUTTON = "max-[1024px]:w-[34px] max-[1024px]:px-0 max-[1024px]:gap-0";
const COMPACT_ICON = "max-[1024px]:size-[22px]";
const COMPACT_LABEL = "max-[1024px]:hidden";

export default function NewHeader() {
  const { isBrandFilterModalOpen, openBrandFilterModal, closeBrandFilterModal, showNotice } =
    useUIStore((s) => s);
  const { selectedTab, setSelectedTab } = useFilterStore((s) => s);
  const isReleased = useFeatureReleased();
  const brandList = useFilterStore((s) => s.brandList);
  const platformList = useFilterStore((s) => s.platformList);

  // platformList에는 플랫폼 코드만 담겨 있어서(예: "musinsa" 1개), 실제로
  // 몇 개 브랜드를 뜻하는지는 카테고리별 브랜드 개수를 따로 조회해야 안다.
  const [platformBrandCounts, setPlatformBrandCounts] = useState<
    Record<string, number>
  >({});
  useEffect(() => {
    getPlatformBrandCounts().then(setPlatformBrandCounts).catch(() => {});
  }, []);
  const selectedBrandCount =
    brandList.length +
    platformList.reduce((sum, code) => sum + (platformBrandCounts[code] ?? 0), 0);

  const tabIcon = TAB_ICONS[selectedTab] ?? TAB_ICONS["실시간 랭킹"];

  // 상품 분석에서 상품을 열었으면 "상품 분석 > 아우터 > 자켓 > 상품명" 경로를
  // 보여준다. 상세가 불러온 정보가 우선이고, 아직 불러오는 중이면 목록에 있던
  // 같은 상품 정보로 먼저 채운다.
  const selectedProductId = useProductStore((s) => s.selectedProductId);
  const setSelectedProductId = useProductStore((s) => s.setSelectedProductId);
  const productMeta = useProductStore((s) => s.selectedProductMeta);
  const resultLists = useProductStore((s) => s.resultLists);
  // 상품 비교 화면(상품 분석 안의 페이지)이면 경로가 "상품 분석 > 상품 비교"
  const comparePageOpen = useCompareStore((s) => s.pageOpen);
  const closeComparePage = useCompareStore((s) => s.closePage);
  const isComparePage = selectedTab === "상품 분석" && comparePageOpen;
  const isProductDetail = selectedTab === "상품 분석" && !!selectedProductId && !isComparePage;
  const compareItems = useCompareStore((s) => s.items);
  const addCompare = useCompareStore((s) => s.add);
  const removeCompare = useCompareStore((s) => s.remove);
  const clearCompare = useCompareStore((s) => s.clear);
  const isInCompare = compareItems.some((i) => i.itemcode === selectedProductId);
  const breadcrumb = (() => {
    if (!isProductDetail) return [];
    if (productMeta?.itemcode === selectedProductId) {
      return [productMeta.mainCategory, productMeta.category, productMeta.name];
    }
    const row = resultLists.find((p) => p.itemcode === selectedProductId);
    return row
      ? [row.categories?.[0]?.main_category, row.categories?.[0]?.category, row.product_name]
      : [];
  })()
    // 빈 값과 바로 앞과 같은 이름(대분류 = 소분류)은 건너뛴다
    .filter((v, i, arr): v is string => !!v && v !== arr[i - 1]);

  return (
    // 피그마 Header 정의서(9561-41648): 아래 선 — 기본·비교 #F6F8FA, 상품 상세 #E4E4E4
    <header
      className={`sticky top-0 z-20 w-full bg-white border-b content-container ${
        isProductDetail ? "border-[#E4E4E4]" : "border-[#F6F8FA]"
      }`}
    >
    {/* 위 줄 — 높이 50px(여백 8px + 34px). 좌우 폭·여백은 아래 콘텐츠와 같은 .content-frame
        (반응형 정의서: 1200 그룹 64/40/24/20, 상품 그룹 24/20/16/16) */}
    <div
      className={`content-frame flex items-center justify-between h-[50px] ${
        isComparePage || isProductDetail ? "gap-3" : ""
      }`}
      data-width={contentWidthFor(selectedTab)}
    >
      {/* 좌측 — 현재 메뉴 아이콘 + 이름, 상품 상세면 경로, 비교 화면이면 ← 상품 비교 n개 아이템 */}
      {isComparePage ? (
        // 비교 헤더(9834-26617) — ← · 상품 비교(16px·600) · n개 아이템(14px·500 #A1A3A5), 간격 8px
        <div className="flex items-center min-w-0 gap-2 mr-6">
          {/* Icon Button · secondary · box · md */}
          <IconButton
            icon={arrowBackIcon}
            label="상품 목록으로"
            variant="secondary"
            shape="box"
            size="md"
            onClick={closeComparePage}
          />
          <span className="text-[16px] font-semibold leading-[1.5] tracking-[-0.08px] text-[#242628]">
            상품 비교
          </span>
          <span className="text-[14px] font-medium leading-[1.43] tracking-[-0.07px] text-tx-assistive">
            {compareItems.length}개 아이템
          </span>
        </div>
      ) : isProductDetail ? (
        // 상품 상세 헤더(9999-37505) — ← · 경로(간격 2px): 상품 분석 / ⋯ / 소분류 / 상품명
        <div className="flex items-center flex-1 min-w-0 gap-3">
          {/* Icon Button · secondary · box · md — 누르면 상세를 닫고 목록으로 */}
          <IconButton
            icon={arrowBackIcon}
            label="상품 목록으로"
            variant="secondary"
            shape="box"
            size="md"
            onClick={() => setSelectedProductId(null)}
          />
          <nav className="flex items-center flex-1 min-w-0 gap-[2px]">
            {(() => {
              // Crumb — 높이 28px, 좌우 8px, 둥글기 8px, 14px·600 #6F7173 / 현재 #0B0E0F
              const CRUMB =
                "flex items-center h-7 px-2 rounded-md text-[14px] font-semibold leading-[1.43] tracking-[-0.07px] whitespace-nowrap";
              const sep = <img src={sep16Icon} alt="" className="size-4 shrink-0" />;
              const current = breadcrumb[breadcrumb.length - 1];
              const parent = breadcrumb.length > 1 ? breadcrumb[breadcrumb.length - 2] : undefined;
              // 대분류처럼 사이에 낀 경로는 ⋯ 로 접는다(마우스를 올리면 이름이 보인다)
              const hidden = breadcrumb.slice(0, Math.max(0, breadcrumb.length - 2));
              return (
                <>
                  <button
                    type="button"
                    onClick={() => setSelectedProductId(null)}
                    className={`${CRUMB} shrink-0 text-[#6F7173] hover:bg-[rgba(11,14,15,0.05)]`}
                  >
                    상품 분석
                  </button>
                  {hidden.length > 0 && (
                    <>
                      {sep}
                      <span
                        title={hidden.join(" / ")}
                        className="flex items-center justify-center p-1 rounded-full size-7 shrink-0"
                      >
                        <img src={moreHorizIcon} alt="" className="size-5" />
                      </span>
                    </>
                  )}
                  {parent && (
                    <>
                      {sep}
                      <span className={`${CRUMB} shrink-0 text-[#6F7173]`}>{parent}</span>
                    </>
                  )}
                  {current && (
                    <>
                      {sep}
                      <span title={current} className={`${CRUMB} min-w-0 max-[1024px]:max-w-[240px] text-[#0B0E0F]`}>
                        <span className="truncate">{current}</span>
                      </span>
                    </>
                  )}
                </>
              );
            })()}
          </nav>
        </div>
      ) : (
      <div className="flex items-center gap-2">
        {/* 24×24 아이콘 칸 가운데에 그림 18.001×19.001px — 원본 비율이 달라도 칸 안에 맞춘다 */}
        <span className="flex items-center justify-center w-6 h-6 shrink-0">
          {tabIcon.src ? (
            <img src={tabIcon.src} alt="" className="h-[19.001px] w-[18.001px] object-contain" />
          ) : (
            <Icon icon={tabIcon.iconify!} className="h-[19.001px] w-[18.001px] text-tx-neutral" />
          )}
        </span>
        {/* Title(sb)/medium — 16px·600·150%·-0.08px, #242628 */}
        <span className="text-[16px] font-semibold leading-[1.5] tracking-[-0.08px] text-[#242628]">
          {selectedTab || "실시간 랭킹"}
        </span>
      </div>
      )}

      {/* 우측 — Excel(상품 분석만) 또는 비교 초기화(비교 화면) · 내 보드 · 관심 브랜드 */}
      <div className="flex items-center flex-shrink-0 gap-2">
        {selectedTab === "상품 분석" && !isComparePage && <ExcelDownloadButton />}
        {isComparePage && (
          // 비교함을 비우고 상품 목록으로 돌아간다
          <button
            type="button"
            onClick={() => {
              clearCompare();
              closeComparePage();
              showNotice("비교함을 비웠어요");
            }}
            className={HEADER_BUTTON}
          >
            <Icon icon="ph:arrow-counter-clockwise" className={HEADER_ICON} />
            비교 초기화
          </button>
        )}

        {/* 패션쇼 분석 — 헤더 오른쪽에 시즌 선택(버튼들과 간격 8px) */}
        {selectedTab === "패션쇼 분석" && <RunwaySeasonSelect />}

        {isReleased("내 보드") && (
          <button
            type="button"
            data-tour="my-board-button"
            onClick={() => setSelectedTab("내 보드")}
            className={HEADER_BUTTON}
          >
            <img src={gridIcon} alt="" className="size-5 shrink-0" />
            내 보드
          </button>
        )}

        <button
          type="button"
          data-tour="brand-chip"
          onClick={openBrandFilterModal}
          className="flex h-[34px] shrink-0 cursor-pointer select-none items-center justify-center gap-1 rounded-md border border-[#E4E4E4] bg-white py-[2px] pl-[2px] pr-1 text-[14px] font-semibold leading-[1.43] tracking-[-0.07px] text-[#3D3F41] transition-colors hover:bg-surface-base"
        >
          {/* 초록 아이콘 박스 — 패딩 4px, 둥글기 8px, #E8FFD8 */}
          <span className="flex items-center p-1 rounded-md bg-[#E8FFD8]">
            <img src={storeFilledIcon} alt="" className="size-[22px] shrink-0" />
          </span>
          {/* 1024px 이하에서는 아이콘 + 개수만 */}
          <span className={COMPACT_LABEL}>관심 브랜드</span>
          {/* 지금 선택된 브랜드 개수(플랫폼 전체 선택은 그 플랫폼 브랜드 수로 계산)
              — 높이·최소 너비 20px, 패딩 4px, #242628, 숫자 10px·500 흰색 */}
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#242628] p-1 text-center text-[10px] font-medium leading-[1.33] text-white">
            {selectedBrandCount}
          </span>
        </button>
      </div>

    </div>

      {/* 상품 상세 줄 — 상품 정보 + 통합 지수 + 내 보드에 저장 · 비교 추가 · 공유 */}
      {isProductDetail && productMeta?.itemcode === selectedProductId && (
        // Item bar / 상품(2단) — 높이 56px, 위아래 8px, 간격 12px, 좌우는 위 줄과 같은 상품 그룹 폭·여백
        // overflow 를 자르지 않는다 — 내 보드에 저장 드롭다운이 줄 아래로 펼쳐져야 해서
        <div className="flex items-center self-stretch gap-3 py-2 content-frame h-14" data-width="product">
          {/* 첫 글자 배지 — 폭 32px, 여백 6px, #242628 바탕·1px #E4E4E4, 둥글기 8px, 14px·600 흰색 */}
          <span className="flex flex-col items-center justify-center shrink-0 w-8 p-[6px] overflow-hidden rounded-md bg-[#242628] border border-[#E4E4E4] text-center text-[14px] font-semibold leading-[1.43] tracking-[-0.07px] text-white">
            {(productMeta.name || productMeta.brand || "").slice(0, 1)}
          </span>
          {/* 제목 — 브랜드 · 분류(12px·500 #6F7173, 4px 점) / 상품명(14px·600 #3D3F41), 간격 1px */}
          <div className="flex flex-col flex-1 min-w-0 gap-px overflow-hidden">
            <div className="flex items-center min-w-0 gap-1 text-[12px] font-medium leading-[1.33] text-[#6F7173]">
              {[productMeta.brand, productMeta.category ?? productMeta.mainCategory]
                .filter(Boolean)
                .map((t, i) => (
                  <span key={`${t}-${i}`} className="flex items-center gap-1 whitespace-nowrap">
                    {i > 0 && <span className="size-1 shrink-0 rounded-full bg-[rgba(11,14,15,0.08)]" />}
                    {t}
                  </span>
                ))}
            </div>
            <p className="truncate text-[14px] font-semibold leading-[1.43] tracking-[-0.07px] text-[#3D3F41]">
              {productMeta.name}
            </p>
          </div>

          {/* Tag · rising · sm — #FEECEC 바탕, 여백 4px 8px, 둥글기 4px, 12px·600 #FF4242 / 버튼들 간격 8px */}
          <div className="flex items-center flex-shrink-0 gap-2">
            {productMeta.trendScore != null && (
              <span className="mr-1 flex items-center justify-center rounded-sm bg-[#FEECEC] px-2 py-1 text-[12px] font-semibold leading-[1.33] text-[#FF4242] whitespace-nowrap">
                통합 지수 {Math.round(productMeta.trendScore)}점
                {productMeta.trendBand ? ` · ${productMeta.trendBand}` : ""}
              </span>
            )}
            <SaveToBoardButton
              key={productMeta.itemcode}
              itemcode={productMeta.itemcode}
              brand={productMeta.brand}
              category={productMeta.mainCategory ?? productMeta.category}
              imageUrl={productMeta.imageUrl}
              className={`${HEADER_BUTTON} ${COMPACT_BUTTON}`}
              iconClassName={`size-5 shrink-0 ${COMPACT_ICON}`}
              iconSrc={bookmarkIcon}
              activeClassName={`${HEADER_BUTTON_ACTIVE} ${COMPACT_BUTTON}`}
              activeIconClassName={HEADER_ICON_ACTIVE}
              labelClassName={COMPACT_LABEL}
            />
            {/* 비교 담기(최대 4개) — 이미 담긴 상품이면 다시 누를 때 빠진다 */}
            <button
              type="button"
              onClick={() => {
                if (isInCompare) {
                  removeCompare(productMeta.itemcode);
                  return;
                }
                const result = addCompare({
                  itemcode: productMeta.itemcode,
                  brand: productMeta.brand,
                  product_name: productMeta.name,
                  thumbnail: productMeta.imageUrl,
                });
                if (result === "full") {
                  showNotice(`최대 ${COMPARE_MAX}개까지 비교할 수 있어요`);
                }
              }}
              aria-label={isInCompare ? "비교 추가됨" : "비교 추가"}
              title={isInCompare ? "비교 추가됨" : "비교 추가"}
              className={`${isInCompare ? HEADER_BUTTON_ACTIVE : HEADER_BUTTON} ${COMPACT_BUTTON}`}
            >
              {isInCompare ? (
                <Icon icon="ph:check-bold" className={HEADER_ICON_ACTIVE} />
              ) : (
                <img src={add300Icon20} alt="" className={`size-5 shrink-0 ${COMPACT_ICON}`} />
              )}
              <span className={COMPACT_LABEL}>{isInCompare ? "비교 추가됨" : "비교 추가"}</span>
            </button>
            {/* 이 상품을 바로 여는 링크(/?product=상품코드)를 복사한다 */}
            <button
              type="button"
              onClick={async () => {
                const url = `${window.location.origin}/?product=${encodeURIComponent(productMeta.itemcode)}`;
                try {
                  await navigator.clipboard.writeText(url);
                  showNotice("상품 링크를 복사했어요.");
                } catch {
                  showNotice("링크를 복사하지 못했어요.");
                }
              }}
              aria-label="공유"
              title="공유"
              className={`${HEADER_BUTTON} ${COMPACT_BUTTON}`}
            >
              <img src={linkIcon} alt="" className={`size-5 shrink-0 ${COMPACT_ICON}`} />
              <span className={COMPACT_LABEL}>공유</span>
            </button>
          </div>
        </div>
      )}

      <BrandFilterModal
        isOpen={isBrandFilterModalOpen}
        onClose={closeBrandFilterModal}
        onSubmit={closeBrandFilterModal}
      />
    </header>
  );
}
