import cancel20WhiteIcon from "@/assets/etc/cancel20WhiteIcon.svg";
import store28Icon from "@/assets/etc/store28Icon.svg";
import BoxButton from "@/components/common/BoxButton";
import Toast from "@/components/common/Toast";
import { Icon } from "@iconify/react";
import SearchBar from "@/components/common/SearchBar";
import Modal from "react-modal";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFilterStore } from "@/stores/FilterStore";
import { useUIStore } from "@/stores/UIStore";
import {
  useSubscriptionStore,
  getEffectivePlan,
  toBillingPlan, isNewTrial } from "@/stores/SubscriptionStore";
import { GetBrandList, GetBrandPicks, PutBrandPicks } from "@/apis/AnalysisAPI";
import { findTabForKeyword, useScrollActiveTabIntoView } from "@/lib/brandTabSearch";
import pointIcon from "@/assets/etc/pointIcon.svg";
import { INDEX_LETTERS, getIndexKey } from "@/lib/hangulIndex";
import { getBrandCap } from "@/lib/brandCap";
import { useUserStore } from "@/stores/UserStore";
import { updateMonitoredBrands } from "@/lib/analytics";

type ApiCategory = { label: string; brands: string[] };

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onComplete?: () => void;
  // "signup"(기본): 첫 결제 직후 빈 상태에서 새로 선택.
  // "change": 설정 화면에서 이미 저장된 픽을 불러와 수정.
  mode?: "signup" | "change";
  // true면 mode="change"로 불러온 기존 픽(originalPicksRef)을 뺄 수 없게
  // 막는다 — 설정 페이지의 "브랜드 추가하기"(자리가 남았을 때, 언제든
  // 가능)처럼 순수 추가만 허용하고 싶을 때 쓴다. "변경하기"(월 1회 제한이
  // 걸리는 실제 교체)에서는 false로 둬서 자유롭게 빼고 바꿀 수 있게 한다.
  lockExistingPicks?: boolean;
};

export default function InterestBrandModal({
  isOpen,
  onClose,
  onComplete,
  mode = "signup",
  lockExistingPicks = false,
}: Props) {
  const email = useUserStore((s) => s.email);
  const brandList = useFilterStore((s) => s.brandList);
  const addBrand = useFilterStore((s) => s.addBrand);
  const removeBrand = useFilterStore((s) => s.removeBrand);
  const resetBrand = useFilterStore((s) => s.resetBrand);
  const setBrandList = useFilterStore((s) => s.setBrandList);
  const setInterestBrandPicks = useFilterStore((s) => s.setInterestBrandPicks);
  const setLastBrandPicksSavedAt = useFilterStore(
    (s) => s.setLastBrandPicksSavedAt,
  );
  const setBrandPicksEditing = useUIStore((s) => s.setBrandPicksEditing);
  const subscription = useSubscriptionStore((s) => s.subscription);
  const currentPlan = toBillingPlan(getEffectivePlan(subscription));
  const isProPlan = currentPlan === "pro";
  const cap = getBrandCap(currentPlan, isNewTrial(subscription));

  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [activeTab, setActiveTab] = useState("");
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const listRef = useRef<HTMLDivElement>(null);
  // "change" 모드에서 처음 불러온 픽. 저장 시 이 목록을 그대로 포함하는
  // 순수 추가(제거/교체 없음)인지 판단해 월 1회 변경 제한 소진 여부를 정한다.
  const originalPicksRef = useRef<string[]>([]);

  // 이 모달이 열려있는 동안(온보딩용 전역 인스턴스든, 설정 페이지의 "변경하기"
  // 로컬 인스턴스든) brandList를 편집 중임을 전역에 알려서, 다른 곳의 서버 픽
  // 동기화가 편집 중인 값을 덮어쓰지 않게 한다.
  useEffect(() => {
    setBrandPicksEditing(isOpen);
    return () => setBrandPicksEditing(false);
  }, [isOpen, setBrandPicksEditing]);

  // 대시보드 브랜드 필터(전역 상태)를 재사용하다 보니, 예전에 걸어둔 필터가
  // 남아있으면 온보딩이 이미 선택된 것처럼 보일 수 있어 모달을 열 때마다 초기화한다.
  // "change" 모드는 처음부터 다시 고르는 게 아니라 기존에 저장해둔 픽을 불러와
  // 수정하는 화면이라, 리셋 대신 서버에 저장된 현재 픽으로 채운다.
  useEffect(() => {
    if (!isOpen) return;
    if (mode === "change") {
      GetBrandPicks()
        .then((picks) => {
          originalPicksRef.current = picks;
          setBrandList(picks);
        })
        .catch(() => resetBrand());
    } else {
      originalPicksRef.current = [];
      resetBrand();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, mode]);

  useEffect(() => {
    if (!isOpen) return;
    let ignore = false;
    (async () => {
      try {
        setLoading(true);
        setErr(null);
        const data = await GetBrandList();
        if (ignore) return;
        const allCats: ApiCategory[] = Array.isArray(data?.categories)
          ? data.categories
          : [];
        // 무신사 입점 브랜드는 관심 브랜드와 무관하게 기본으로 제공되므로
        // 여기서 따로 고를 필요가 없어 탭에서 제외한다.
        const cats = allCats.filter((c) => !c.label.includes("무신사"));
        setCategories(cats);
        if (cats.length > 0) setActiveTab(cats[0].label);
      } catch (e: any) {
        if (ignore) return;
        setErr(e?.message || "브랜드 목록을 불러오지 못했습니다.");
      } finally {
        if (!ignore) setLoading(false);
      }
    })();
    return () => {
      ignore = true;
    };
  }, [isOpen]);

  const sourceBrands = useMemo(() => {
    const cat = categories.find((c) => c.label === activeTab);
    const brands = cat?.brands ?? [];
    return [...brands].sort((a, b) => a.localeCompare(b, "ko"));
  }, [activeTab, categories]);

  const tabBarRef = useRef<HTMLDivElement>(null);
  useScrollActiveTabIntoView(tabBarRef, activeTab);

  const visibleBrands = useMemo(() => {
    const k = keyword.trim().toLowerCase();
    return k
      ? sourceBrands.filter((b) => b.toLowerCase().includes(k))
      : sourceBrands;
  }, [keyword, sourceBrands]);

  // 각 초성 그룹에서 처음 등장하는 브랜드에만 앵커를 달아 인덱스 클릭 시 스크롤 이동
  const anchorKeys = useMemo(() => {
    const seen = new Set<string>();
    const map = new Map<string, string>(); // brand -> letter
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

  const [activeLetter, setActiveLetter] = useState<string | null>(null);

  const jumpToLetter = (letter: string) => {
    if (!availableLetters.has(letter)) return;
    setActiveLetter(letter);
    const target = listRef.current?.querySelector(
      `[data-anchor-letter="${letter}"]`,
    );
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // 스크롤 위치에 따라 현재 보이는 구간의 초성을 자동으로 활성화
  // 피그마 스크롤바(9743-53866): 폭 12·흰 바탕·여백 2, 손잡이 폭 8·rgba(11,14,15,0.08)·둥글기 16
  const [thumb, setThumb] = useState<{ top: number; height: number } | null>(null);
  const updateThumb = (el: HTMLDivElement) => {
    const { scrollTop, scrollHeight, clientHeight } = el;
    if (scrollHeight <= clientHeight + 1) return setThumb(null);
    const track = clientHeight - 4;
    const height = Math.max(32, (clientHeight / scrollHeight) * track);
    setThumb({ height, top: (scrollTop / (scrollHeight - clientHeight)) * (track - height) });
  };
  const handleScroll = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    updateThumb(el);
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
    handleScroll();
  }, [visibleBrands, handleScroll]);

  const isFull = brandList.length >= cap;
  const remaining = cap - brandList.length;

  const isLockedBrand = (brand: string) =>
    lockExistingPicks && originalPicksRef.current.includes(brand);

  const toggleBrand = (brand: string) => {
    if (brandList.includes(brand)) {
      if (isLockedBrand(brand)) return;
      removeBrand(brand);
    } else if (useFilterStore.getState().brandList.length < cap) {
      // 연달아 빠르게 눌러도 상한을 넘지 않게, 렌더 전 값이 아니라 저장소의 현재 값으로 판단
      addBrand(brand);
    } else {
      // 피그마 9743-53867: 다 골랐는데 또 누르면 하단 토스트(체크 아이콘 없음) 3초
      if (capToastTimer.current) clearTimeout(capToastTimer.current);
      setCapToastKey((k) => k + 1);
      capToastTimer.current = setTimeout(() => setCapToastKey(0), 3000);
    }
  };
  const [capToastKey, setCapToastKey] = useState(0);
  const capToastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (capToastTimer.current) clearTimeout(capToastTimer.current);
  }, []);

  const [showStartConfirm, setShowStartConfirm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const nextCycleLabel = useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 1);
    return `${d.getMonth() + 1}월 ${d.getDate()}일`;
  }, []);

  const canSubmit = brandList.length > 0;

  const handleSubmit = () => {
    if (!canSubmit) return;
    setShowStartConfirm(true);
  };

  // 기존에 골라둔 브랜드를 그대로 두고 자리만 더 채운 경우(순수 추가)인지.
  const isPureAddition =
    mode === "change" &&
    originalPicksRef.current.every((b) => brandList.includes(b));
  // 이번 저장으로 상한(cap)을 다 채웠는지. 순수 추가라도 상한을 다 채우면
  // "다 골랐다"고 보고 이번 주기 변경 횟수를 소진한 것으로 친다 — 실제로
  // 빼거나 바꾼 경우도 당연히 소진한다. 자리가 남아있는 순수 추가만 언제든
  // 다시 할 수 있게 소진하지 않는다.
  const reachedCap = brandList.length >= cap;
  const consumesMonthlyChange = !isPureAddition || reachedCap;

  const handleConfirmStart = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      await PutBrandPicks(brandList);
      setInterestBrandPicks(brandList);
      updateMonitoredBrands(email, brandList);
      if (consumesMonthlyChange) {
        setLastBrandPicksSavedAt(new Date().toISOString());
      }
      setShowStartConfirm(false);
      onComplete?.();
      onClose();
    } catch (e: any) {
      alert(e?.message || "브랜드 저장에 실패했습니다.");
    } finally {
      setIsSaving(false);
    }
  };

  const parentSelector = useCallback(
    () => document.getElementById("modal-root") as HTMLElement,
    [],
  );

  // react-modal은 포털로 렌더링되는데, 포털 안 클릭 이벤트는 실제 DOM이 아니라
  // React 컴포넌트 트리를 따라 버블링된다. 이 모달을 설정 페이지 안에서 로컬로
  // 띄우는 경우, 오버레이(배경) 클릭이든 내부 콘텐츠 클릭이든 계속 위로 올라가
  // 설정 모달의 배경 클릭(닫기) 핸들러까지 닿아버려서, 브랜드 칩을 누르거나
  // 오버레이를 눌러 이 모달을 닫을 때 설정 모달까지 같이 닫히는 문제가 있었다.
  // Modal 전체(오버레이 포함)를 감싸서 전파를 여기서 끊는다.
  return (
    <div className="contents" onClick={(e) => e.stopPropagation()}>
      <Modal
        isOpen={isOpen}
        onRequestClose={onClose}
        ariaHideApp={false}
        parentSelector={parentSelector}
        overlayClassName="fixed inset-0 bg-scrim flex items-center justify-center z-[9999]"
        className="box-border flex h-[800px] max-h-[calc(100vh-48px)] w-[1120px] max-w-[calc(100vw-48px)] gap-9 rounded-2xl border border-line-normal-alternative bg-white p-9 shadow-[0_0_30px_0_rgba(0,0,0,0.04)] outline-none"
        shouldCloseOnOverlayClick
      >
        {/* 피그마 9743-53869: 좌우 476씩 간격 36. 좌: 헤더 → 24 → 선택 현황 → 24 → 버튼 */}
        <div className="flex h-full w-[476px] min-w-0 flex-shrink flex-col gap-6">
          <div className="flex flex-col items-start w-full gap-3">
            {/* 피그마 9743-53873: #242628·둥글기 8·여백 8/4, Title(sb)/small 흰색, 플랜명과 '플랜 설정' 사이 공백 두 칸 */}
            <span className="inline-flex items-center whitespace-pre rounded-md bg-fill-primary-normal px-2 py-1 typo-title-sm text-white">
              {mode === "change" ? "분석 브랜드 변경" : `${isProPlan ? "PRO" : "BASIC"}  플랜 설정`}
            </span>
            <h1 className="typo-headline text-text-normal-strong">
              관심 브랜드를 최대 {cap}개까지 선택해주세요
            </h1>
            {mode === "change" ? (
              <p className="typo-label-md text-text-normal-alternative">
                이번 주기에 분석할 브랜드를 최대 {cap}개까지 골라주세요.
                <br />
                저장하면 다음 결제일{" "}
                <b className="font-semibold text-text-normal-neutral">{nextCycleLabel}</b>
                까지 유지돼요.
              </p>
            ) : (
              <p className="typo-label-md text-text-normal-alternative">
                선택한 브랜드를 기준으로 트렌드와 분석을 보여드려요.
                <br />
                선택한 브랜드를 다른 브랜드로 바꾸는 건 다음 결제일(
                <b className="font-semibold text-text-normal-neutral">{nextCycleLabel}</b>
                )부터 가능하고, 추가 브랜드 선택은 언제든 할 수 있어요.
              </p>
            )}
          </div>

          {/* 피그마 9743-53670: #F9FAFB·1px #56585A·둥글기 12·여백 20, 개수 줄과 막대 간격 12, 막대와 칩 간격 32 */}
          {/* 아무것도 안 골랐을 때(9743-53877): 테두리·바탕·개수 줄 없이 아이콘 44 + 안내 문구(간격 16)만 */}
          <div
            className={`flex flex-1 flex-col overflow-hidden rounded-lg p-5 ${
              brandList.length > 0 ? "border border-line-normal-normal bg-fill-normal-strong" : ""
            }`}
          >
            {brandList.length > 0 && (
              <>
            {/* 9743-53672: 개수 원 24·#242628 + '/ N 선택' Title(sb)/medium #A1A3A5(간격 4), 오른쪽 Body(md)/xsmall #3D3F41 */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-fill-primary-normal typo-title-md text-white">
                  {brandList.length}
                </span>
                <span className="typo-title-md text-text-normal-assistive">
                  / {cap} 선택
                </span>
              </div>
              <span className="typo-body-xs text-text-normal-neutral">
                {isFull
                  ? "모두 선택했어요!"
                  : brandList.length > 0
                    ? `최대 ${remaining}개 더 선택할 수 있어요`
                    : "브랜드를 선택해주세요"}
              </span>
            </div>

            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-fill-normal-interaction-inactive">
              <div
                className="h-full rounded-full bg-fill-primary-normal transition-all"
                style={{
                  width: `${(brandList.length / cap) * 100}%`,
                }}
              />
            </div>

              </>
            )}

            <div
              className={
                brandList.length === 0
                  ? "flex flex-1 flex-col items-center justify-center gap-4"
                  : "flex-1 mt-8 overflow-y-auto"
              }
            >
              {brandList.length === 0 ? (
                <>
                  <img src={pointIcon} alt="" className="h-11 w-11" />
                  <p className="text-center typo-title-sm text-text-normal-alternative">
                    먼저, 우측패널에서
                    <br />
                    브랜드를 선택해주세요
                  </p>
                </>
              ) : (
                <div className="flex flex-wrap gap-3">
                  {brandList.map((brand) => {
                    const locked = isLockedBrand(brand);
                    return (
                      <button
                        key={brand}
                        type="button"
                        onClick={() => (locked ? undefined : removeBrand(brand))}
                        disabled={locked}
                        title={locked ? "이미 저장된 브랜드는 변경하기에서만 뺄 수 있어요" : undefined}
                        className={[
                          "inline-flex items-center gap-2 rounded-md px-4 py-2 typo-body-md",
                          locked
                            ? "cursor-default bg-[#3D3F41] text-white"
                            : "bg-fill-primary-interaction-hover text-white hover:bg-black",
                        ].join(" ")}
                      >
                        <span>{brand}</span>
                        {!locked && (
                          <img src={cancel20WhiteIcon} alt="" className="size-5 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col items-center flex-shrink-0 w-full gap-3">
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!canSubmit}
              className={[
                "flex h-[46px] w-full items-center justify-center gap-1 rounded-md px-3 py-2 typo-title-md transition-colors",
                canSubmit
                  ? "bg-fill-primary-interaction-hover text-tx-inverse hover:bg-black"
                  : "bg-[#F4F4F5] text-text-normal-assistive cursor-not-allowed",
              ].join(" ")}
            >
              {mode === "change"
                ? "이 구성으로 저장하기"
                : "이 브랜드로 FEDIT 시작하기"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="typo-title-md text-center text-[#56585A] hover:text-tx-neutral"
            >
              나중에 하기
            </button>
          </div>
        </div>

        {/* 우: 브랜드 탐색 */}
        <div className="flex flex-col flex-1 h-full overflow-hidden">
          <SearchBar
            value={keyword}
            onValueChange={(v) => {
              setKeyword(v);
              // 지금 탭에 없으면 그 브랜드가 있는 탭으로 옮긴다
              const tab = findTabForKeyword(categories, sourceBrands, v);
              if (tab) setActiveTab(tab);
            }}
            placeholder="브랜드를 검색하세요."
          />

          <div
            ref={tabBarRef}
            className="mt-3 flex items-center gap-6 overflow-x-auto whitespace-nowrap border-b border-line-normal-alternative"
          >
            {categories.map((c) => {
              const active = c.label === activeTab;
              return (
                <button
                  key={c.label}
                  data-tab={c.label}
                  onClick={() => setActiveTab(c.label)}
                  className={[
                    "pb-2.5 -mb-px shrink-0 typo-title-md transition-colors",
                    active
                      ? "text-text-normal-strong border-b-2 border-[#0B0E0F]"
                      : "text-text-normal-assistive border-b-2 border-transparent hover:text-text-normal-neutral",
                  ].join(" ")}
                >
                  {c.label}
                </button>
              );
            })}
          </div>

          <p className="mt-3 typo-body-sm text-text-normal-alternative">
            {visibleBrands.length}개
          </p>

          {/* 칩 목록(가로·세로 간격 12) → 12 → 자모 인덱스(24) → 2 → 스크롤바(12) */}
          <div className="mt-3 flex min-h-0 flex-1 gap-3">
            <div
              ref={listRef}
              onScroll={handleScroll}
              className="h-full min-w-0 flex-1 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {loading ? (
                <div className="py-10 text-center typo-label-sm text-text-normal-assistive">
                  불러오는 중…
                </div>
              ) : err ? (
                <div className="py-10 typo-label-sm text-center text-red-500">
                  {err}
                </div>
              ) : visibleBrands.length === 0 ? (
                <div className="py-10 text-center typo-label-sm text-text-normal-assistive">
                  검색 결과가 없어요.
                </div>
              ) : (
                <div className="flex flex-wrap content-start gap-3">
                  {visibleBrands.map((brand) => {
                    const selected = brandList.includes(brand);
                    const locked = selected && isLockedBrand(brand);
                    const letter = anchorKeys.get(brand);
                    return (
                      <button
                        key={brand}
                        type="button"
                        data-anchor-letter={letter ?? undefined}
                        onClick={() => toggleBrand(brand)}
                        disabled={locked}
                        aria-disabled={!selected && isFull}
                        title={locked ? "이미 저장된 브랜드는 변경하기에서만 뺄 수 있어요" : undefined}
                        className={[
                          "flex max-w-full items-center justify-center gap-2 rounded-md px-4 py-2 typo-body-md transition-colors",
                          selected
                            ? "bg-fill-primary-interaction-hover text-white"
                            : "border border-line-alt bg-fill-bg-strong text-tx-neutral hover:border-[#0B0E0F]",
                          !selected && isFull
                            ? "opacity-40"
                            : "",
                          locked ? "cursor-default" : "",
                        ].join(" ")}
                      >
                        {locked && (
                          <Icon icon="ph:check-bold" className="w-3.5 h-3.5 flex-shrink-0" />
                        )}
                        <span className="truncate">{brand}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 자모 인덱스(9743-53836): 세로 가운데, 간격 2, 글자 칸 24·Title(sb)/xsmall #6F7173, 현재 글자는 원형 rgba(11,14,15,0.08) */}
            <div className="flex h-full shrink-0 items-stretch gap-0.5">
            <div className="flex w-6 flex-col items-center justify-center gap-0.5">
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
                      "flex size-6 items-center justify-center rounded-full p-1 typo-title-xs transition-colors",
                      active
                        ? "bg-fill-normal-interaction-pressed text-text-normal-alternative"
                        : available
                          ? "text-text-normal-alternative hover:bg-fill-normal-interaction-hover"
                          : "text-[#BABCBE]",
                    ].join(" ")}
                  >
                    {letter}
                  </button>
                );
              })}
            </div>
            <div className="relative h-full w-3 bg-white p-0.5" aria-hidden>
              {thumb && (
                <div
                  className="absolute left-0.5 w-2 rounded-xl bg-fill-normal-interaction-pressed"
                  style={{ top: 2 + thumb.top, height: thumb.height }}
                />
              )}
            </div>
            </div>
          </div>
        </div>

        {capToastKey > 0 && (
          <Toast
            key={capToastKey}
            showIcon={false}
            position="pointer-events-none fixed bottom-6 left-1/2 -translate-x-1/2 z-[10001]"
          >
            {isProPlan ? "프로는" : "베이직은"} {cap}개까지 선택할 수 있어요
          </Toast>
        )}
        {showStartConfirm && (
          <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-scrim">
            {/* 피그마 9743-56993: 흰 바탕·둥글기 16·여백 24·간격 24, 그림자 Shadow/Modal(0 8 32 16%)
                아이콘 store 28 + #F4FFEE 상자(여백 8·둥글기 8), 제목 Title(sb)/xlarge #0B0E0F, 묶음 간격 12 */}
            <div className="border border-line-normal-alternative flex w-[420px] flex-col gap-6 rounded-2xl bg-white p-6 shadow-[0_8px_32px_0_rgba(0,0,0,0.16)]">
              <div className="flex w-full flex-col items-center gap-3">
                <span className="flex rounded-md bg-accent-brand-subtle p-2">
                  <img src={store28Icon} alt="" className="size-7 shrink-0" />
                </span>
                <h2 className="text-center typo-title-xl text-text-normal-strong">
                  {mode === "change"
                    ? `이 ${brandList.length}개 브랜드로 변경할까요?`
                    : `이 ${brandList.length}개 브랜드로 분석을 시작할까요?`}
                </h2>
              {/* 안내 상자: #F9FAFB·1px #F6F8FA·둥글기 12·여백 12/16, Body(md)/small #3D3F41, 날짜는 Title(sb)/small #0B0E0F */}
              <div className="w-full rounded-lg border border-line-normal-assistive bg-fill-normal-strong px-3 py-4 typo-body-sm text-text-normal-neutral">
                {isPureAddition && !reachedCap ? (
                  <>
                    기존에 고른 브랜드는 그대로 두고 브랜드만 추가돼요. 남은
                    자리는 이후에도 언제든 채울 수 있어요.
                  </>
                ) : isPureAddition ? (
                  <>
                    이제 최대 개수를 다 채웠어요. <b className="typo-title-sm text-text-normal-strong">{nextCycleLabel}</b>
                    까지 이 구성으로 분석하고, 브랜드 교체는 다음 결제일부터
                    가능해요.
                  </>
                ) : (
                  <>
                    저장하면 <b className="typo-title-sm text-text-normal-strong">{nextCycleLabel}(다음 결제일)</b>까지 이
                    구성으로 트렌드를 분석해요. 브랜드 교체는 {nextCycleLabel}부터, 추가 선택은 언제든 가능해요.
                  </>
                )}
              </div>
              </div>
              <div className="flex w-full gap-3">
                <BoxButton
                  kind="secondary"
                  size="xl"
                  className="flex-1"
                  onClick={() => setShowStartConfirm(false)}
                  disabled={isSaving}
                >
                  취소
                </BoxButton>
                <BoxButton kind="primary" size="xl" className="flex-1" onClick={handleConfirmStart} disabled={isSaving}>
                  {isSaving ? "저장 중..." : mode === "change" ? "변경하기" : "분석 시작하기"}
                </BoxButton>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
