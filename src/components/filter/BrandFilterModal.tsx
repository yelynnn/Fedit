import { Icon } from "@iconify/react";
import SearchBar from "@/components/common/SearchBar";
import forwardMedia20Icon from "@/assets/etc/forwardMedia20Icon.svg";
import Toast from "@/components/common/Toast";
import Modal from "react-modal";
import { useMemo, useState, useCallback, useEffect, useRef } from "react";
import { useFilterStore } from "@/stores/FilterStore";
import { useUIStore } from "@/stores/UIStore";
import {
  useSubscriptionStore,
  getEffectivePlan,
  toBillingPlan, isNewTrial } from "@/stores/SubscriptionStore";
import { GetBrandList, PostBrandApply } from "@/apis/AnalysisAPI";
import { findTabForKeyword, useScrollActiveTabIntoView } from "@/lib/brandTabSearch";
import { getBrandCap } from "@/lib/brandCap";
import { INDEX_LETTERS, getIndexKey } from "@/lib/hangulIndex";
import IconButton from "@/components/common/IconButton";
import cancel28Icon from "@/assets/etc/cancel28Icon.svg";
import arrowDown24Icon from "@/assets/etc/arrowDown24Icon.svg";
import checkboxBlankIcon from "@/assets/etc/checkboxBlankIcon.svg";
import checkboxCheckedIcon from "@/assets/etc/checkboxCheckedIcon.svg";

type ApiCategory = { label: string; brands: string[] };
type TabKey = "selected" | string;
// selection을 주면 전역 브랜드 필터(useFilterStore) 대신 그 값만 고치는 창으로 쓴다
// (예: 고객 분석의 "+ 브랜드"). 플랫폼 단위 "전체 선택"은 쓰지 않고 브랜드를 하나씩 담는다.
type Selection = {
  value: string[];
  onConfirm: (brands: string[]) => void;
  title?: string;
  /** 주면 이 브랜드만 고를 수 있게 카테고리 목록을 좁힌다(이미 담긴 브랜드는 "선택된 브랜드"에서 뺄 수 있다) */
  allowed?: string[];
  /** 검색창 아래 안내 한 줄 */
  notice?: string;
  /** 안내 줄 오른쪽 버튼(예: 고객 분석의 "리뷰 분석 신청") */
  noticeAction?: { label: string; onClick: () => void };
  /**
   * 검색 결과가 없을 때 "신규 브랜드 신청하기"(입점 신청) 대신 쓸 신청 버튼(예: 고객 분석의 리뷰 분석 신청).
   * onRequest 에는 허용 목록 밖에서 찾은 브랜드명(없으면 검색어)을 준다. requested 에 있으면 "신청함"으로 막는다.
   */
  missing?: { label: string; onRequest: (brand: string) => void; requested?: string[] };
  /** 한 번에 고를 수 있는 최대 개수(예: 고객 분석 5개) — 다 차면 나머지 칩을 잠그고 "전체 선택"은 숨긴다 */
  max?: number;
};
type Props = {
  isOpen: boolean;
  onClose: () => void;
  onSubmit?: () => void;
  selection?: Selection;
};

const NO_PLATFORMS: string[] = [];

// 무신사/29cm는 입점 브랜드가 100개 넘어서, 이 탭에서 "전체 선택"하면
// 브랜드명을 하나하나 담는 대신 플랫폼 코드 하나(selectedPlatforms)로
// 보낸다 — 개별 브랜드명을 다 나열하면 상품 목록 요청 헤더가 너무 커진다.
const PLATFORM_LABEL_TO_CODE: Record<string, string> = {
  무신사: "musinsa",
  "29cm": "29cm",
};
const PLATFORM_CODE_TO_LABEL: Record<string, string> = {
  musinsa: "무신사",
  "29cm": "29cm",
};

export default function BrandFilterModal({ isOpen, onClose, onSubmit, selection }: Props) {
  const controlled = !!selection;
  const storeBrandList = useFilterStore((s) => s.brandList);
  const storePlatformList = useFilterStore((s) => s.platformList);
  const storeSetPlatformList = useFilterStore((s) => s.setPlatformList);
  const storeResetPlatform = useFilterStore((s) => s.resetPlatform);
  const interestBrandPicks = useFilterStore((s) => s.interestBrandPicks);
  const storeAddBrand = useFilterStore((s) => s.addBrand);
  const storeResetBrand = useFilterStore((s) => s.resetBrand);
  const storeRemoveBrand = useFilterStore((s) => s.removeBrand);

  // selection 모드 — 창을 열 때 받은 값으로 시작해서 확인을 누를 때만 돌려준다
  const [draft, setDraft] = useState<string[]>([]);
  useEffect(() => {
    if (isOpen && selection) setDraft(selection.value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);
  const brandList = controlled ? draft : storeBrandList;
  const platformList = controlled ? NO_PLATFORMS : storePlatformList;
  const setPlatformList = controlled ? () => {} : storeSetPlatformList;
  const resetPlatform = controlled ? () => {} : storeResetPlatform;
  const maxPick = selection?.max;
  const capReached = controlled && !!maxPick && draft.length >= maxPick;
  const addBrand = controlled
    ? (b: string) =>
        setDraft((d) => (d.includes(b) || (maxPick && d.length >= maxPick) ? d : [...d, b]))
    : storeAddBrand;
  const removeBrand = controlled
    ? (b: string) => setDraft((d) => d.filter((x) => x !== b))
    : storeRemoveBrand;
  const resetBrand = controlled ? () => setDraft([]) : storeResetBrand;
  const { subscription } = useSubscriptionStore((s) => s);
  const currentPlan = toBillingPlan(getEffectivePlan(subscription));
  const isBasic = currentPlan === "basic";
  const isFree = currentPlan === "free";
  // 무료체험을 아직 시작하지 않은 고객 — 멤버십 안내 대신 무료체험 시작으로 이어 준다
  const trialNotStarted = getEffectivePlan(subscription) === "none";
  const openTrialModal = useUIStore((s) => s.openTrialModal);
  const isPro = currentPlan === "pro";
  const brandCap = getBrandCap(currentPlan, isNewTrial(subscription));
  const [rawCategories, setCategories] = useState<ApiCategory[]>([]);
  const allowed = selection?.allowed;
  // selection.allowed 가 있으면 허용 브랜드만 남기고, 비는 카테고리 탭은 뺀다
  const categories = useMemo<ApiCategory[]>(() => {
    if (!allowed) return rawCategories;
    const ok = new Set(allowed);
    return rawCategories
      .map((c) => ({ ...c, brands: c.brands.filter((b) => ok.has(b)) }))
      .filter((c) => c.brands.length > 0);
  }, [rawCategories, allowed]);
  const [activeTab, setActiveTab] = useState<TabKey>("selected");
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [isApplyingBrand, setIsApplyingBrand] = useState(false);
  const [showApplyConfirm, setShowApplyConfirm] = useState(false);
  const [applyErrorMessage, setApplyErrorMessage] = useState<string | null>(
    null,
  );
  const [showApplyToast, setShowApplyToast] = useState(false);
  const applyToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isHovering, setIsHovering] = useState(false);
  const [showLeft, setShowLeft] = useState(false);
  const [showRight, setShowRight] = useState(false);
  const [hoverSide, setHoverSide] = useState<"left" | "right" | null>(null);

  const updateScrollButtons = () => {
    const el = scrollRef.current;
    if (!el) return;

    const canScrollLeft = el.scrollLeft > 0;
    const canScrollRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;

    setShowLeft(canScrollLeft);
    setShowRight(canScrollRight);
  };

  const scrollLeftFn = () => {
    scrollRef.current?.scrollBy({ left: -150, behavior: "smooth" });
    setTimeout(updateScrollButtons, 250);
  };

  const scrollRightFn = () => {
    scrollRef.current?.scrollBy({ left: 150, behavior: "smooth" });
    setTimeout(updateScrollButtons, 250);
  };

  const onMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const half = rect.width / 2;
    if (x < half) setHoverSide("left");
    else setHoverSide("right");
  };

  useEffect(() => {
    let ignore = false;
    const fetch = async () => {
      try {
        setLoading(true);
        setErr(null);
        const data = await GetBrandList();
        if (ignore) return;
        const cats = Array.isArray(data?.categories) ? data.categories : [];
        setCategories(cats);
        if (cats.length > 0) setActiveTab(cats[0].label);
      } catch (e: any) {
        if (ignore) return;
        setErr(e?.message || "브랜드 목록을 불러오지 못했습니다.");
      } finally {
        if (!ignore) setLoading(false);
      }
    };
    fetch();
    return () => {
      ignore = true;
    };
  }, [isOpen]);

  const tabItems = useMemo<{ key: TabKey; label: string }[]>(
    () => [
      { key: "selected", label: "선택된 브랜드" },
      ...categories.map((c) => ({ key: c.label, label: `${c.label}` })),
    ],
    [categories],
  );

  const sourceBrands = useMemo<string[]>(() => {
    if (activeTab === "selected") return brandList;
    const cat = categories.find((c) => c.label === activeTab);
    return cat?.brands ?? [];
  }, [activeTab, brandList, categories]);

  useScrollActiveTabIntoView(scrollRef, activeTab);

  // 좁힌 목록에 지금 탭이 없으면(첫 탭이 비어 빠졌을 때 등) 남은 첫 탭으로
  useEffect(() => {
    if (activeTab === "selected" || categories.some((c) => c.label === activeTab)) return;
    setActiveTab(categories[0]?.label ?? "selected");
  }, [categories, activeTab]);

  const activePlatformCode = PLATFORM_LABEL_TO_CODE[activeTab];
  const isPlatformFullySelected =
    !!activePlatformCode && platformList.includes(activePlatformCode);
  const platformBrandCount = (code: string) =>
    categories.find((c) => PLATFORM_LABEL_TO_CODE[c.label] === code)?.brands
      .length ?? 0;
  const totalSelectedCount =
    brandList.length +
    platformList.reduce((sum, code) => sum + platformBrandCount(code), 0);

  // Basic·Pro 플랜은 관심 브랜드(개수 상한만 다름)만 이용 가능하다. 무료
  // 플랜은 없어졌고, 체험 미시작·만료 계정은 관심 브랜드를 고를 수 없어서
  // (interestBrandPicks가 항상 비어) 아래 isBrandDisabled에서 전부 잠긴다 —
  // 이때 서버는 맛보기 범위(샤넬)만 준다. 모든 카테고리 탭에서 관심 브랜드
  // 외에는 새로 추가하지 못하게 막고, "선택된 브랜드" 탭만 예외(이미 골라둔
  // 것 해제는 허용).
  const isRestrictedTab = (isBasic || isFree || isPro) && activeTab !== "selected";

  const visibleBrands = useMemo(() => {
    const k = keyword.trim().toLowerCase();
    const filtered = k
      ? sourceBrands.filter((b) => b.toLowerCase().includes(k))
      : sourceBrands;
    if (!isRestrictedTab) return filtered;
    // 제한된 탭에서는 선택 가능한(관심 브랜드) 칩을 앞쪽으로 모아 보여준다.
    const selectable = filtered.filter((b) => interestBrandPicks.includes(b));
    const locked = filtered.filter((b) => !interestBrandPicks.includes(b));
    return [...selectable, ...locked];
  }, [keyword, sourceBrands, isRestrictedTab, interestBrandPicks]);

  // 우측 초성 인덱스 — 각 초성 그룹에서 처음 등장하는 브랜드에만 앵커를 달아
  // 인덱스 클릭 시 스크롤 이동, 스크롤 위치에 따라 현재 구간 자동 활성화
  const brandListScrollRef = useRef<HTMLDivElement>(null);
  const [activeLetter, setActiveLetter] = useState<string | null>(null);

  const anchorKeys = useMemo(() => {
    const seen = new Set<string>();
    const map = new Map<string, string>();
    visibleBrands.forEach((b) => {
      const key = getIndexKey(b);
      if (!seen.has(key)) {
        seen.add(key);
        map.set(b, key);
      }
    });
    return map;
  }, [visibleBrands]);

  const availableLetters = useMemo(
    () => new Set(Array.from(anchorKeys.values())),
    [anchorKeys],
  );

  const jumpToLetter = (letter: string) => {
    if (!availableLetters.has(letter)) return;
    setActiveLetter(letter);
    const target = brandListScrollRef.current?.querySelector(
      `[data-anchor-letter="${letter}"]`,
    );
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleBrandListScroll = useCallback(() => {
    const el = brandListScrollRef.current;
    if (!el) return;
    const containerTop = el.getBoundingClientRect().top;
    const anchors = Array.from(
      el.querySelectorAll<HTMLElement>("[data-anchor-letter]"),
    );
    let current: string | undefined;
    for (const node of anchors) {
      const top = node.getBoundingClientRect().top - containerTop;
      if (top <= 12) {
        current = node.dataset.anchorLetter;
      } else {
        break;
      }
    }
    if (current) setActiveLetter(current);
  }, []);

  useEffect(() => {
    handleBrandListScroll();
  }, [visibleBrands, handleBrandListScroll]);

  // 허용 여부는 지금 필터링 중인 brandList가 아니라, 저장된 관심 브랜드
  // (interestBrandPicks) 기준으로 판단해야 한다. brandList로 판단하면
  // 그중 일부만 보려고 체크를 풀었을 때 그 브랜드가 잠겨서 다시 못 고르게 된다.
  const isBrandDisabled = (brand: string) =>
    isRestrictedTab && !interestBrandPicks.includes(brand);

  // 제한된 탭(Basic/Free/Pro)에서는 관심 브랜드로 고른 것만 실제로 선택
  // 가능하니, "전체 선택"도 그중 선택 가능한 것만 기준으로 판단한다 —
  // 안 그러면 잠긴 브랜드 때문에 다 골라도 체크박스가 영원히 안 켜진다.
  const selectableVisibleBrands = useMemo(
    () =>
      isRestrictedTab
        ? visibleBrands.filter((b) => interestBrandPicks.includes(b))
        : visibleBrands,
    [isRestrictedTab, visibleBrands, interestBrandPicks],
  );

  const allVisibleChecked = useMemo(() => {
    if (isPlatformFullySelected) return true;
    return (
      selectableVisibleBrands.length > 0 &&
      selectableVisibleBrands.every((b) => brandList.includes(b))
    );
  }, [selectableVisibleBrands, brandList, isPlatformFullySelected]);

  const toggleAllVisible = () => {
    // 무신사/29cm 탭에서 검색 중이 아니면 "전체 선택"을 플랫폼 단위로
    // 처리한다 — 브랜드 100개 넘게 개별로 담으면 상품 목록 요청 헤더가
    // 너무 커진다. 다만 제한된 탭에서는 플랫폼 전체를 통째로 담아버리면
    // 관심 브랜드가 아닌 것까지 다 선택돼버리니, 이 지름길은 쓰지 않고
    // 아래 개별 선택 로직(잠긴 브랜드는 자동으로 건너뜀)으로 처리한다.
    if (!controlled && !isRestrictedTab && activePlatformCode && keyword.trim() === "") {
      if (isPlatformFullySelected) {
        setPlatformList(platformList.filter((p) => p !== activePlatformCode));
      } else {
        sourceBrands.forEach((b) => brandList.includes(b) && removeBrand(b));
        setPlatformList([...platformList, activePlatformCode]);
      }
      return;
    }
    if (allVisibleChecked) {
      visibleBrands.forEach((b) => brandList.includes(b) && removeBrand(b));
    } else {
      visibleBrands.forEach(
        (b) => !brandList.includes(b) && !isBrandDisabled(b) && addBrand(b),
      );
    }
  };

  const toggleOne = (brand: string) => {
    if (isBrandDisabled(brand)) return;
    if (isPlatformFullySelected && activePlatformCode) {
      // 플랫폼 통째로 선택된 상태에서 하나만 해제 — 플랫폼 선택을 풀고
      // 나머지 브랜드들은 개별로 다시 채워 넣는다.
      setPlatformList(platformList.filter((p) => p !== activePlatformCode));
      sourceBrands.forEach((b) => {
        if (b !== brand) addBrand(b);
      });
      return;
    }
    if (brandList.includes(brand)) removeBrand(brand);
    else addBrand(brand);
  };

  const parentSelector = useCallback(
    () => document.getElementById("modal-root") as HTMLElement,
    [],
  );

  useEffect(() => {
    return () => {
      if (applyToastTimerRef.current) clearTimeout(applyToastTimerRef.current);
    };
  }, []);

  const handleApplyBrandClick = () => {
    if (!keyword.trim() || isApplyingBrand) return;
    if (isFree) {
      if (trialNotStarted) {
        onClose();
        openTrialModal();
        return;
      }
      alert(
        "멤버십을 시작하면 이용할 수 있는 기능이에요.",
      );
      return;
    }
    setShowApplyConfirm(true);
  };

  const handleConfirmApplyBrand = async () => {
    const brand = keyword.trim();
    if (!brand || isApplyingBrand) return;
    setIsApplyingBrand(true);
    try {
      await PostBrandApply(brand);
      if (applyToastTimerRef.current) clearTimeout(applyToastTimerRef.current);
      setShowApplyToast(true);
      applyToastTimerRef.current = setTimeout(
        () => setShowApplyToast(false),
        3000,
      );
      setShowApplyConfirm(false);
    } catch (error: any) {
      setShowApplyConfirm(false);
      setApplyErrorMessage(error?.message || "입점 신청에 실패했습니다.");
    } finally {
      setIsApplyingBrand(false);
    }
  };

  const Chip = ({
    brand,
    checked,
    disabled,
    anchorLetter,
    onClick,
    hint,
  }: {
    brand: string;
    checked?: boolean;
    disabled?: boolean;
    anchorLetter?: string;
    onClick?: () => void;
    /** 잠긴 이유(기본 문구 대신) */
    hint?: string;
  }) => (
    <button
      type="button"
      data-anchor-letter={anchorLetter ?? undefined}
      onClick={onClick}
      disabled={disabled}
      title={
        disabled
          ? hint ?? (isFree
            ? trialNotStarted
              ? "무료체험을 시작하면 관심 브랜드를 골라 볼 수 있어요"
              : "멤버십을 시작하면 관심 브랜드를 골라 볼 수 있어요"
            : `관심 브랜드(최대 ${brandCap}개)만 이용할 수 있어요`)
          : undefined
      }
      // Chips(피그마 9534-76171) — 좌우 16 위아래 8·둥글기 8·16px 500, 글자는 자르지 않는다(줄바꿈·말줄임 없음)
      // 기본 #F9FAFB + 1px #E4E4E4 #3D3F41 / 호버 rgba(11,14,15,0.05) / 누름 0.08 / 선택 #0B0E0F·흰 글자(투명 테두리로 크기 유지)
      className={`inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md border px-4 py-2 text-[16px] font-medium leading-[1.5] tracking-[-0.08px] transition-colors ${
        checked
          ? "border-transparent bg-[#0B0E0F] text-white"
          : disabled
            ? "cursor-not-allowed border-[#E4E4E4] bg-[#F9FAFB] text-[#3D3F41] opacity-40"
            : "border-[#E4E4E4] bg-[#F9FAFB] text-[#3D3F41] hover:bg-[rgba(11,14,15,0.05)] active:bg-[rgba(11,14,15,0.08)]"
      }`}
    >
      {brand}
    </button>
  );

  return (
    <Modal
      isOpen={isOpen}
      onRequestClose={onClose}
      ariaHideApp={false}
      parentSelector={parentSelector}
      overlayClassName="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999]"
      className="box-border flex h-[740px] w-[720px] flex-col items-stretch gap-4 rounded-xl border border-line-alt bg-white p-6 shadow-[0_0_30px_0_rgba(0,0,0,0.04)] outline-none"
      shouldCloseOnOverlayClick
    >
      <div className="flex items-center justify-between">
        <h2 className="text-[20px] font-semibold leading-[1.4] tracking-[-0.24px] text-[#0B0E0F]">{selection?.title ?? "브랜드 필터"}</h2>
        {/* Icon Button lg 40(아이콘 28) — 호버 rgba(11,14,15,0.05) */}
        <IconButton icon={cancel28Icon} label="닫기" shape="box" size="lg" onClick={onClose} className="shrink-0" />
      </div>

      {/* Bars lg — 높이 48·안쪽 12·1px #E4E4E4·둥글기 8, 16px 500(안내 #A1A3A5), 검색 아이콘 24 */}
      <SearchBar
        height={48}
        value={keyword}
        onValueChange={(v) => {
          setKeyword(v);
          // 지금 탭에 없으면 그 브랜드가 있는 탭으로 옮긴다
          const tab = findTabForKeyword(categories, sourceBrands, v);
          if (tab) setActiveTab(tab);
        }}
        placeholder="브랜드를 입력하세요."
      />

      {keyword.trim() !== "" && visibleBrands.length === 0 && selection?.missing && (
        <MissingBrandRow
          brand={missingBrandName(rawCategories, keyword)}
          missing={selection.missing}
        />
      )}

      {keyword.trim() !== "" && visibleBrands.length === 0 && !selection?.missing && (
        <div className="flex items-center justify-between w-full gap-4 p-3 rounded-lg bg-fill-bg-strong">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-icon-neutral">
              검색 결과
            </span>
            <span className="text-sm font-medium text-tx-neutral">
              해당 브랜드가 없어요.
            </span>
          </div>
          <button
            type="button"
            onClick={handleApplyBrandClick}
            disabled={isApplyingBrand}
            className="self-end flex-shrink-0 flex items-center gap-1.5 px-2 py-1 bg-white border border-line-divider rounded-md shadow-sm hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Icon
              icon="solar:shop-2-linear"
              className="w-4 h-4 text-tx-neutral"
            />
            <span className="text-xs font-semibold text-tx-neutral">
              {isApplyingBrand ? "신청 중..." : "신규 브랜드 신청하기"}
            </span>
          </button>
        </div>
      )}

      <div className="relative">
        <div
          className="relative"
          onMouseEnter={() => {
            setIsHovering(true);
            updateScrollButtons();
          }}
          onMouseLeave={() => {
            setIsHovering(false);
            setHoverSide(null);
          }}
          onMouseMove={onMouseMove}
        >
          <div
            ref={scrollRef}
            // Tab — 간격 24, 항목 아래 8·16px 600(기본 #6F7173 / 선택 #0B0E0F + 아래 2px #3D3F41), 아래 구분선 없음
            className="flex items-center gap-6 overflow-x-auto whitespace-nowrap scroll-smooth"
            style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            onScroll={updateScrollButtons}
          >
            {tabItems.map(({ key, label }) => {
              const active = key === activeTab;
              return (
                <button
                  key={key}
                  data-tab={key}
                  onClick={() => setActiveTab(key)}
                  className={[
                    "shrink-0 border-b-2 pb-2 text-[16px] font-semibold leading-[1.5] tracking-[-0.08px] transition-colors",
                    active
                      ? "border-[#3D3F41] text-[#0B0E0F]"
                      : "border-transparent text-[#6F7173] hover:text-[#3D3F41]",
                  ].join(" ")}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* 탭 넘김 — Icon Button 40(흰 바탕·1px #E4E4E4·둥글기 8·그림자 0 2 8 rgba(0,0,0,0.08), arrow 28)
              + 탭 쪽으로 흰색 → 투명 그라데이션 120px */}
          {isHovering && hoverSide === "left" && showLeft && (
            <>
              <div className="pointer-events-none absolute left-0 top-0 z-[5] h-8 w-[120px] bg-gradient-to-r from-white to-white/0" />
              <button
                type="button"
                onClick={scrollLeftFn}
                aria-label="이전 탭"
                className="absolute left-0 top-0 z-10 flex size-10 items-center justify-center rounded-md border border-[#E4E4E4] bg-white p-1 shadow-[0_2px_8px_0_rgba(0,0,0,0.08)] hover:bg-[#F9FAFB]"
              >
                <img src={arrowDown24Icon} alt="" className="size-7 rotate-90" />
              </button>
            </>
          )}

          {isHovering && hoverSide === "right" && showRight && (
            <>
              <div className="pointer-events-none absolute right-0 top-0 z-[5] h-8 w-[120px] bg-gradient-to-l from-white to-white/0" />
              <button
                type="button"
                onClick={scrollRightFn}
                aria-label="다음 탭"
                className="absolute right-0 top-0 z-10 flex size-10 items-center justify-center rounded-md border border-[#E4E4E4] bg-white p-1 shadow-[0_2px_8px_0_rgba(0,0,0,0.08)] hover:bg-[#F9FAFB]"
              >
                <img src={arrowDown24Icon} alt="" className="size-7 -rotate-90" />
              </button>
            </>
          )}
        </div>
      </div>

      {(selection?.notice || selection?.noticeAction) && (
        <div className="-mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[13px] leading-[1.6] text-tx-alt">
          {selection?.notice && <p>{selection.notice}</p>}
          {selection?.noticeAction && (
            <button
              type="button"
              onClick={selection.noticeAction.onClick}
              className="shrink-0 font-semibold text-tx-neutral underline underline-offset-2"
            >
              {selection.noticeAction.label}
            </button>
          )}
        </div>
      )}

      {/* 고객 분석(selection)은 위 안내 줄이 범위를 설명해서 요금제 안내는 뺀다 */}
      {isRestrictedTab && !selection && (
        trialNotStarted ? (
          <div className="flex items-center justify-between gap-3 rounded-lg bg-[#EAF2FE] px-3 py-2.5">
            <p className="flex items-center gap-1.5 text-[13px] text-tx-neutral">
              <Icon icon="ph:info" className="w-4 h-4 flex-shrink-0" />
              5일 무료체험을 시작하고 관심 브랜드를 고르면 해당 브랜드를 볼 수 있어요.
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                openTrialModal();
              }}
              className="shrink-0 rounded-md bg-fill-primary px-3 py-1.5 text-[13px] font-semibold text-tx-inverse hover:opacity-90"
            >
              무료체험 시작하기
            </button>
          </div>
        ) : (
          <p className="flex items-center gap-1 text-xs text-icon-alt">
            <Icon icon="ph:info" className="w-3.5 h-3.5 flex-shrink-0" />
            {isFree
              ? "멤버십을 시작하고 관심 브랜드를 고르면 해당 브랜드를 볼 수 있어요."
              : `${isPro ? "Pro 플랜은" : isNewTrial(subscription) ? "무료체험은" : "Basic 플랜은"} 관심 브랜드(최대 ${brandCap}개)만 이용할 수 있어요.`}
          </p>
        )
      )}

      {/* 개수 줄 — 14px 500 #6F7173, 간격 12 / 전체 선택: 체크박스 24 + 14px 500 #6F7173(간격 8) */}
      <div className="flex items-center justify-between gap-3 text-[14px] font-medium leading-[1.43] tracking-[-0.07px] text-[#6F7173]">
        <div className="min-w-0 flex-1">
          {maxPick ? `${totalSelectedCount} / ${maxPick}개` : `${totalSelectedCount}개`}
          {maxPick && (
            <span className="ml-2">한 번에 최대 {maxPick}개까지 고를 수 있어요</span>
          )}
        </div>
        {!maxPick && (
        <button
          type="button"
          onClick={toggleAllVisible}
          disabled={selectableVisibleBrands.length === 0}
          aria-pressed={allVisibleChecked}
          className="inline-flex shrink-0 cursor-pointer select-none items-center gap-2 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <img src={allVisibleChecked ? checkboxCheckedIcon : checkboxBlankIcon} alt="" className="size-6 shrink-0" />
          <span className="whitespace-nowrap">브랜드 전체 선택하기</span>
        </button>
        )}
      </div>

      <div className="relative flex-1 min-h-0 overflow-hidden">
        {loading ? (
          <div className="py-8 text-sm text-center text-icon-neutral">
            불러오는 중…
          </div>
        ) : err ? (
          <div className="py-8 text-sm text-center text-red-500">{err}</div>
        ) : (
          <>
            <div
              ref={brandListScrollRef}
              onScroll={handleBrandListScroll}
              // 목록 오른쪽에 자모 인덱스(24) + 간격 2 + 스크롤바(12) 자리 — 목록과 인덱스 사이 12
              className="h-full overflow-y-auto pr-[50px] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-3 [&::-webkit-scrollbar-thumb]:rounded-xl [&::-webkit-scrollbar-thumb]:border-2 [&::-webkit-scrollbar-thumb]:border-solid [&::-webkit-scrollbar-thumb]:border-white [&::-webkit-scrollbar-thumb]:bg-[rgba(11,14,15,0.08)]"
            >
              <div className="flex flex-wrap content-start gap-3">
                {activeTab === "selected" &&
                  platformList.map((code) => (
                    <button
                      key={`platform-${code}`}
                      type="button"
                      onClick={() =>
                        setPlatformList(platformList.filter((p) => p !== code))
                      }
                      className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md border border-transparent bg-[#0B0E0F] px-4 py-2 text-[16px] font-medium leading-[1.5] tracking-[-0.08px] text-white"
                    >
                      {PLATFORM_CODE_TO_LABEL[code] ?? code} 전체
                    </button>
                  ))}
                {visibleBrands.map((brand) => {
                  const capped = capReached && !brandList.includes(brand);
                  const disabled = isBrandDisabled(brand) || capped;
                  // 잠긴 칩은 플랫폼 기본값(무신사 전체 등)에 포함돼 있어도
                  // "선택됨"으로 보여주지 않는다 — 실제로는 브랜드 하나하나를
                  // 고른 게 아니라 플랫폼 단위로 백엔드에 보내는 것이라,
                  // 개별 브랜드가 선택된 것처럼 보이면 관심 브랜드를 다
                  // 고른 것으로 오해할 수 있다.
                  const checked =
                    !disabled &&
                    (isPlatformFullySelected || brandList.includes(brand));
                  return (
                    <Chip
                      key={brand}
                      brand={brand}
                      checked={checked}
                      disabled={disabled}
                      hint={capped ? `한 번에 최대 ${maxPick}개까지 고를 수 있어요` : undefined}
                      anchorLetter={anchorKeys.get(brand)}
                      onClick={() => toggleOne(brand)}
                    />
                  );
                })}
                {/* 빈 상태 — 피그마 9534-76157: 위 150 띄우고 가운데, 20px 600 #6F7173 */}
                {visibleBrands.length === 0 && platformList.length === 0 && (
                  <div className="flex w-full justify-center pt-[150px] text-center text-[20px] font-semibold leading-[1.4] tracking-[-0.24px] text-[#6F7173]">
                    {activeTab === "selected"
                      ? "선택된 브랜드가 없어요"
                      : "검색 결과가 없어요"}
                  </div>
                )}
              </div>
            </div>

            {/* 자모 인덱스 — 스크롤바가 글자보다 오른쪽에 오도록 리스트 위에 오버레이로 배치 */}
            {/* 자모 인덱스 — 폭 24·간격 2, 12px 600 #6F7173(위아래 4), 지금 위치는 24 원 rgba(11,14,15,0.08) */}
            <div className="pointer-events-none absolute inset-y-0 right-[14px] flex w-6 flex-col items-center justify-center gap-0.5">
              {INDEX_LETTERS.map((letter) => {
                const available = availableLetters.has(letter);
                const active = activeLetter === letter;
                return (
                  <button
                    key={letter}
                    type="button"
                    onClick={() => jumpToLetter(letter)}
                    disabled={!available}
                    className={[
                      "pointer-events-auto flex size-6 items-center justify-center rounded-full p-1 text-[12px] font-semibold leading-[1.33] transition-colors",
                      active
                        ? "bg-[rgba(11,14,15,0.08)] text-[#6F7173]"
                        : available
                          ? "text-[#6F7173] hover:bg-[rgba(11,14,15,0.05)]"
                          : "text-[#BABCBE]",
                    ].join(" ")}
                  >
                    {letter}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Modal button/2/Vertical — 피그마 9534-76156: 간격 4
          주 버튼 높이 46·좌우 12 위아래 8·둥글기 8, #242628 + 16px 600 흰색(비활성 #F6F8FA / #A1A3A5)
          '선택 초기화하기' 높이 46·forward_media 20 + 16px 600 #56585A(간격 4) */}
      <div className="flex w-full shrink-0 flex-col items-center gap-1 bg-white">
        <button
          type="button"
          onClick={selection ? () => selection.onConfirm(draft) : onSubmit}
          disabled={totalSelectedCount === 0}
          className={`flex h-[46px] w-full items-center justify-center gap-1 rounded-md px-3 py-2 text-[16px] font-semibold leading-[1.5] tracking-[-0.08px] whitespace-nowrap transition-colors ${
            totalSelectedCount === 0
              ? "cursor-not-allowed bg-[#F6F8FA] text-[#A1A3A5]"
              : "bg-[#242628] text-white hover:bg-[#0B0E0F]"
          }`}
        >
          {totalSelectedCount}개의 브랜드 확인
        </button>
        <button
          type="button"
          onClick={() => {
            resetBrand();
            resetPlatform();
          }}
          className="flex h-[46px] w-full items-center justify-center gap-1 px-3 py-2 text-center text-[16px] font-semibold leading-[1.5] tracking-[-0.08px] text-[#56585A]"
        >
          <img src={forwardMedia20Icon} alt="" className="size-5 shrink-0" />
          선택 초기화하기
        </button>
      </div>

      {showApplyConfirm && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/50">
          <div className="flex w-[480px] flex-col items-center gap-5 rounded-2xl bg-white p-8 shadow-[0_8px_32px_0_rgba(0,0,0,0.16)]">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EFFBF3]">
              <Icon
                icon="solar:shop-2-linear"
                className="w-5 h-5 text-tx-strong"
              />
            </div>
            <h2 className="text-center text-[18px] font-semibold leading-[144%] tracking-[-0.09px] text-tx-strong">
              "{keyword.trim()}" 브랜드를 신청할까요?
            </h2>
            <div className="w-full rounded-xl bg-fill-bg-strong p-4 text-[14px] leading-[150%] text-tx-neutral">
              입력하신 브랜드명이 맞는지 다시 한번 확인해주세요. 신청 후에는
              취소할 수 없고, 신청일로부터 3일 내로 반영해드릴게요.
            </div>
            <div className="flex w-full gap-3">
              <button
                type="button"
                onClick={() => setShowApplyConfirm(false)}
                disabled={isApplyingBrand}
                className="h-[46px] flex-1 rounded-md border border-[#E4E4E4] type-title-medium text-tx-neutral hover:bg-fill-bg-strong disabled:cursor-not-allowed"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleConfirmApplyBrand}
                disabled={isApplyingBrand}
                className="h-[46px] flex-1 rounded-md bg-fill-primary type-title-medium text-tx-inverse disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isApplyingBrand ? "신청 중..." : "신청하기"}
              </button>
            </div>
          </div>
        </div>
      )}

      {applyErrorMessage && (
        <div className="fixed inset-0 z-[10001] flex items-center justify-center bg-black/50">
          <div className="flex w-[480px] flex-col items-center gap-5 rounded-2xl bg-white p-8 shadow-[0_8px_32px_0_rgba(0,0,0,0.16)]">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FDECEC]">
              <Icon
                icon="ph:warning-circle-fill"
                className="w-5 h-5 text-status-error"
              />
            </div>
            <p className="text-center text-[16px] font-semibold leading-[150%] text-tx-strong">
              {applyErrorMessage}
            </p>
            <button
              type="button"
              onClick={() => setApplyErrorMessage(null)}
              className="h-[46px] w-full rounded-md bg-fill-primary type-title-medium text-tx-inverse"
            >
              확인
            </button>
          </div>
        </div>
      )}

      {showApplyToast && (
        <Toast position="fixed bottom-6 left-1/2 -translate-x-1/2 z-[10000]">
          입점 신청이 완료됐어요. 신청 후 3일 내로 반영해드릴게요.
        </Toast>
      )}
    </Modal>
  );
}

/** 허용 목록 밖 브랜드 중 검색어와 같은(없으면 하나뿐인) 브랜드명, 그것도 없으면 검색어 그대로 */
function missingBrandName(categories: ApiCategory[], keyword: string) {
  const k = keyword.trim().toLowerCase();
  const all = [...new Set(categories.flatMap((c) => c.brands))];
  const exact = all.find((b) => b.toLowerCase() === k);
  if (exact) return exact;
  const partial = all.filter((b) => b.toLowerCase().includes(k));
  return partial.length === 1 ? partial[0] : keyword.trim();
}

function MissingBrandRow({
  brand,
  missing,
}: {
  brand: string;
  missing: NonNullable<Selection["missing"]>;
}) {
  const requested = missing.requested?.some((b) => b.toLowerCase() === brand.toLowerCase()) ?? false;
  return (
    <div className="flex items-center justify-between w-full gap-4 p-3 rounded-lg bg-fill-bg-strong">
      <div className="flex flex-col min-w-0 gap-1">
        <span className="text-xs font-semibold text-icon-neutral">검색 결과</span>
        <span className="text-sm font-medium text-tx-neutral break-keep">
          찾는 브랜드가 없나요? <b className="font-semibold">{brand}</b>
        </span>
      </div>
      {requested ? (
        <span className="self-end flex-shrink-0 px-2 py-1 text-xs font-semibold text-tx-assistive">신청함</span>
      ) : (
        <button
          type="button"
          onClick={() => missing.onRequest(brand)}
          className="self-end flex-shrink-0 flex items-center gap-1.5 px-2 py-1 bg-white border border-line-divider rounded-lg shadow-sm hover:bg-gray-50 transition-colors"
        >
          <Icon icon="ph:chat-circle-text" className="w-4 h-4 text-tx-neutral" />
          <span className="text-xs font-semibold text-tx-neutral">{missing.label}</span>
        </button>
      )}
    </div>
  );
}
