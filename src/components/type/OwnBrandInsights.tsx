import { useEffect, useLayoutEffect, useRef, useState } from "react";
import helpSmall20WhiteIcon from "@/assets/etc/helpSmall20WhiteIcon.svg";
import info22GrayIcon from "@/assets/etc/info22GrayIcon.svg";
import bubbleTailPinkIcon from "@/assets/etc/bubbleTailPinkIcon.svg";
import { useOwnBrandStore } from "@/stores/OwnBrandStore";
import { useUIStore } from "@/stores/UIStore";
import { useUserStore } from "@/stores/UserStore";
import {
  useSubscriptionStore,
  getEffectivePlan,
  toBillingPlan,
} from "@/stores/SubscriptionStore";
import {
  GetOwnBrandInsights,
  type OwnBrandInsights as Insights,
} from "@/apis/OwnBrandAPI";

// 유형 분석 상단의 '자사 맞춤 분석' (2026-11-17). 데이터는 GET /category/own-insights.
// 설정 > 관심 브랜드 설정에서 자사 브랜드를 지정한 경우에만 보여 준다.
//   - 키워드: 관심 브랜드의 분석 기간 상품에서 뽑은 키워드(속성+세부 유형, 최대 30개) 중 자사 상품에도 있는 비율
//   - 판매가: 큰 분류별 자사 판매가 중앙값과 시장 전체 중 그보다 싼 상품 비율(백분위). 연도·시즌 조건을 따른다.

type Period = { year?: string; season?: string };

const won = (n: number) => `₩${n.toLocaleString("ko-KR")}`;

// 툴팁(피그마 10352-32505 / 10352-32535): #242628·둥글기 8·여백 20/12·간격 4·그림자 0 4 16 10%, 폭 376.
// 머리 help_small 20 + 제목(간격 8), 본문 — 모두 Title(sb)/small 흰색. 피그마처럼 아이콘 위쪽에 뜬다.
const TOOLTIP_BOX =
  "z-50 flex flex-col gap-1 rounded-md bg-fill-primary-normal px-5 py-3 shadow-[0_4px_16px_0_rgba(0,0,0,0.1)]";

function InfoTooltip({ title, text }: { title: string; text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <span
      className="relative flex"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      tabIndex={0}
      aria-label={title}
    >
      <img
        src={info22GrayIcon}
        alt="도움말"
        className="size-[22px] shrink-0 cursor-default"
      />
      {open && (
        <span
          role="tooltip"
          className={`${TOOLTIP_BOX} absolute bottom-[calc(100%+8px)] left-[-62px] w-[376px] max-w-[calc(100vw-48px)]`}
        >
          <span className="flex items-center gap-2">
            <img
              src={helpSmall20WhiteIcon}
              alt=""
              className="size-5 shrink-0"
            />
            <span className="truncate typo-title-sm text-white">{title}</span>
          </span>
          <span className="typo-title-sm text-white [word-break:keep-all]">
            {text}
          </span>
        </span>
      )}
    </span>
  );
}

// 피그마 9261-45239 (유형 분석 · 자사 맞춤 분석 카드 두 장)
// 카드: 흰 바탕·1px #E4E4E4·둥글기 12·여백 20·간격 16. 제목 Title(sb)/medium #3D3F41 + Info 22(간격 4, 호버 시 도움말)
function Card({
  title,
  info,
  children,
}: {
  title: string;
  info: { title: string; text: string };
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-start min-w-0 gap-4 p-5 bg-white border rounded-lg border-line-normal-alternative">
      <div className="flex items-center gap-1">
        <h3 className="typo-title-md text-text-normal-neutral">{title}</h3>
        <InfoTooltip title={info.title} text={info.text} />
      </div>
      {children}
    </div>
  );
}

// 진행 막대: 높이 12·#E4E4E4 위에 #9EC5FF, 양 끝 둥글게
function Bar({ pct }: { pct: number }) {
  return (
    <div className="h-3 w-full min-w-0 overflow-hidden rounded-full bg-fill-normal-interaction-inactive">
      <div
        className="h-full rounded-full bg-[#9EC5FF]"
        style={{ width: `${Math.max(0, Math.min(100, pct))}%` }}
      />
    </div>
  );
}

// 키워드 칩(피그마 9261-45246, Tag violet sm): 한 줄에 들어가는 만큼만 보이고 나머지는 '+N'.
// '+N'을 누르면 툴팁으로 나머지 키워드를 보여 준다(바깥 클릭·Esc로 닫힘).
const CHIP =
  "flex items-center justify-center px-2 py-1 rounded-[4px] bg-data-violet-lighten typo-title-xs text-source-predicted-default whitespace-nowrap";
const GAP = 8;

function KeywordChips({ keywords }: { keywords: string[] }) {
  const [open, setOpen] = useState(false);
  const [fit, setFit] = useState(keywords.length);
  const wrapRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    const measure = measureRef.current;
    if (!wrap || !measure) return;
    const calc = () => {
      const width = wrap.clientWidth;
      const els = Array.from(measure.children) as HTMLElement[];
      const chipW = els.slice(0, keywords.length).map((e) => e.offsetWidth);
      const plusW = els[keywords.length]?.offsetWidth ?? 32;
      const total = chipW.reduce((sum, w, i) => sum + w + (i ? GAP : 0), 0);
      if (total <= width) return setFit(keywords.length);
      // '+N' 칩 자리를 남기고 한 줄에 들어가는 개수
      let used = plusW;
      let n = 0;
      for (const w of chipW) {
        if (used + GAP + w > width) break;
        used += GAP + w;
        n += 1;
      }
      setFit(Math.max(1, n));
    };
    calc();
    const ro = new ResizeObserver(calc);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [keywords]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!moreRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const hidden = keywords.slice(fit);
  return (
    <div ref={wrapRef} className="relative w-full">
      {/* 폭 계산용(보이지 않음) */}
      <div
        ref={measureRef}
        aria-hidden
        className="pointer-events-none invisible absolute left-0 top-0 flex gap-2"
      >
        {keywords.map((k) => (
          <span key={k} className={CHIP}>
            {k}
          </span>
        ))}
        <span className={CHIP}>+{keywords.length}</span>
      </div>
      <div className="flex items-start w-full gap-2">
        {keywords.slice(0, fit).map((k) => (
          <span key={k} className={CHIP}>
            {k}
          </span>
        ))}
        {hidden.length > 0 && (
          <span ref={moreRef} className="relative flex">
            <button
              type="button"
              className={`${CHIP} hover:bg-[#E4DCFD]`}
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-label={`나머지 키워드 ${hidden.length}개 보기`}
            >
              +{hidden.length}
            </button>
            {open && (
              <span
                role="tooltip"
                className={`${TOOLTIP_BOX} absolute right-0 top-[calc(100%+8px)] w-max max-w-[320px]`}
              >
                <span className="typo-title-sm text-white">
                  나머지 키워드 {hidden.length}개
                </span>
                <span className="flex flex-wrap gap-x-3 gap-y-1">
                  {hidden.map((k) => (
                    <span
                      key={k}
                      className="typo-body-sm text-white/80 whitespace-nowrap"
                    >
                      {k}
                    </span>
                  ))}
                </span>
              </span>
            )}
          </span>
        )}
      </div>
    </div>
  );
}

function KeywordCoverageCard({
  data,
  onPickBrands,
}: {
  data: NonNullable<Insights["keyword"]>;
  onPickBrands: () => void;
}) {
  const pct =
    data.total > 0 ? Math.round((data.covered / data.total) * 100) : 0;
  const noPicks = data.pickBrands === 0;
  return (
    <Card
      title="트렌드 키워드 반영률"
      info={{
        title: "트렌드 키워드 반영률이란?",
        text: "관심 브랜드의 상품에서 분석 기간 동안 뽑은 트렌드 키워드 중, 내 브랜드의 상품에서도 확인되는 키워드의 비율입니다. (반영 키워드 수 ÷ 관심 브랜드 키워드 수 × 100)",
      }}
    >
      {noPicks ? (
        // 관심 브랜드를 안 골랐으면 비교할 키워드가 없다 — 선택 안내
        <div className="flex flex-col items-start w-full gap-3">
          <p className="typo-body-sm text-text-normal-alternative [word-break:keep-all]">
            관심 브랜드를 선택하면, 관심 브랜드 상품의 트렌드 키워드가 내
            브랜드에 얼마나 반영됐는지 볼 수 있어요.
          </p>
          <button
            type="button"
            onClick={onPickBrands}
            className="h-8 px-3 typo-title-sm text-white rounded-md shrink-0 bg-fill-primary"
          >
            관심 브랜드 선택하기
          </button>
        </div>
      ) : data.total === 0 ? (
        <p className="typo-body-xs text-text-normal-assistive">
          이 기간에 관심 브랜드 상품에서 뽑을 키워드가 없어요.
        </p>
      ) : (
        <>
          {/* 숫자 줄(Display + 설명 Body(md)/small #6F7173, 간격 12) → 12 → 진행 막대 */}
          <div className="flex flex-col w-full gap-3">
            <div className="flex items-center w-full gap-3">
              <p className="flex-1 min-w-0 typo-display text-text-normal-strong">
                {pct}%
              </p>
              <p className="shrink-0 typo-body-sm text-text-normal-alternative">
                관심 브랜드 키워드 {data.total}개 중 {data.covered}개 반영
              </p>
            </div>
            <Bar pct={pct} />
          </div>
          {/* 말풍선(#FFF4F8·둥글기 8·여백 12·간격 8) + 위쪽 꼬리 */}
          {data.missingKeywords.length > 0 && (
            <div className="flex flex-col w-full">
              <img
                src={bubbleTailPinkIcon}
                alt=""
                className="-mb-2.5 h-[22px] w-[68px] shrink-0"
              />
              <div className="flex flex-col w-full gap-2 p-3 rounded-md bg-data-pink-assistive">
                <p className="typo-body-xs text-text-normal-alternative">
                  관심 브랜드엔 있고 내 브랜드엔 없는 키워드
                </p>
                <KeywordChips keywords={data.missingKeywords} />
              </div>
            </div>
          )}
        </>
      )}
    </Card>
  );
}

function PricePositionCard({ prices }: { prices: Insights["prices"] }) {
  return (
    <Card
      title="카테고리별 가격 포지션"
      info={{
        title: "카테고리별 가격 포지션이란?",
        text: "동일 카테고리에서 시장 전체 상품의 가격 분포를 기준으로, 내 브랜드의 평균 판매가가 어느 수준에 위치하는지 보여줍니다.",
      }}
    >
      {prices.length === 0 ? (
        <p className="typo-body-xs text-text-normal-assistive">
          이 기간에 비교할 우리 상품이 없어요.
        </p>
      ) : (
        // 피그마 10618-47616: 왼쪽(빈칸 48 · 24 · 저가/중가/고가 막대) → 12 → 오른쪽 '내 브랜드 평균 판매가' 104 왼쪽 정렬. 머리줄 → 8 → 행들(간격 12)
        <div className="flex flex-col w-full gap-2">
          <div className="flex items-center w-full gap-3 typo-body-xs text-text-normal-alternative">
            <div className="flex flex-1 min-w-0 gap-6">
              <span className="w-12 shrink-0" />
              <div className="flex flex-1 min-w-0">
                <span className="flex-1">저가</span>
                <span className="flex-1 text-center">중가</span>
                <span className="flex-1 text-right">고가</span>
              </div>
            </div>
            <span className="w-[104px] shrink-0">내 브랜드 평균 판매가</span>
          </div>
          <div className="flex flex-col w-full gap-3">
            {prices.map((p) => (
              <div key={p.type} className="flex items-center w-full gap-3">
                <div className="flex items-center flex-1 min-w-0 gap-6">
                  <span className="w-12 truncate shrink-0 typo-body-xs text-text-normal-alternative">
                    {p.type}
                  </span>
                  <div className="flex-1 min-w-0">
                    <Bar pct={p.percentile} />
                  </div>
                </div>
                <span className="w-[104px] shrink-0 typo-body-xs text-text-normal-neutral">
                  {won(p.price)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}

/** 자사 브랜드를 지정했으면 맞춤 분석 두 개, 아니면 지정 안내 한 줄. period: 유형 분석의 연도·시즌 */
export default function OwnBrandInsights({ period }: { period: Period }) {
  const { ownBrand, loaded, load } = useOwnBrandStore();
  // 자사 브랜드는 Basic·Pro(관심 브랜드 안에서)·Enterprise·관리자만 지정할 수 있다 — 그 밖에는 안내도 띄우지 않는다
  const subscription = useSubscriptionStore((s) => s.subscription);
  const isAdmin = useUserStore((s) => s.admin);
  const plan = toBillingPlan(getEffectivePlan(subscription));
  const canUseOwnBrand =
    isAdmin || plan === "basic" || plan === "pro" || plan === "enterprise";
  const openSettingsModal = useUIStore((s) => s.openSettingsModal);
  const [data, setData] = useState<Insights | null>(null);

  useEffect(() => {
    load();
  }, [load]);

  const periodKey = `${period.year ?? ""}|${period.season ?? ""}`;
  useEffect(() => {
    if (!ownBrand) {
      setData(null);
      return;
    }
    let ignore = false;
    GetOwnBrandInsights(period)
      .then((res) => !ignore && setData(res))
      .catch(() => !ignore && setData(null));
    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ownBrand, periodKey]);

  if (!loaded || !canUseOwnBrand) return null;

  if (!ownBrand) {
    return (
      // 내용 길이만큼만 — 큰 화면에서 줄이 끝까지 늘어나지 않게
      <div className="inline-flex items-center gap-6 py-2 pl-4 pr-2 mt-6 rounded-lg bg-data-blue-lighten max-w-full">
        <p className="typo-body-sm text-tx-neutral [word-break:keep-all]">
          자사 브랜드를 지정하면 유형별로 우리 상품과 시장을 비교해 볼 수
          있어요.
        </p>
        <button
          type="button"
          onClick={() => openSettingsModal("관심브랜드")}
          className="h-8 px-3 typo-title-sm text-white rounded-md shrink-0 bg-fill-primary"
        >
          자사 브랜드 지정하기
        </button>
      </div>
    );
  }

  return (
    <div className="mt-6">
      <div className="flex items-center gap-2 mb-3">
        <span className="typo-title-md text-tx-neutral">
          {ownBrand} 맞춤 분석
        </span>
      </div>
      {!data ? (
        <div className="h-40 rounded-[12px] bg-surface-base animate-pulse" />
      ) : (
        // 화면 폭을 채운다 — 넓으면 두 카드를 나란히(같은 폭), 좁아서 340px 아래로 내려가면 한 줄에 하나
        <div
          className="grid items-stretch gap-6"
          style={{
            gridTemplateColumns:
              "repeat(auto-fit, minmax(min(340px, 100%), 1fr))",
          }}
        >
          {data.keyword && (
            <KeywordCoverageCard
              data={data.keyword}
              onPickBrands={() => openSettingsModal("관심브랜드")}
            />
          )}
          <PricePositionCard prices={data.prices} />
        </div>
      )}
    </div>
  );
}
