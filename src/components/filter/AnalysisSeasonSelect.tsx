import { useEffect, useMemo, useState } from "react";
import { tenant, DEFAULT_MIN_FILTER_YEAR } from "@/lib/tenant";
import { GetSeasonList } from "@/apis/AnalysisAPI";
import { showToast } from "@/stores/ToastStore";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// 유형 분석·색상 분석 상단의 연도·시즌 선택 (2026-11-17).
// 고르지 않으면 칸에는 '연도', '시즌' 안내 글씨만 보이고, 결과는 최신 시즌(올해 + 지금 계절)으로 나온다.
// 흰 화면에서 잘 보이도록 칸은 회색으로 채운다.
// 시즌은 상품 계절감(봄·여름·가을·겨울, VLM·규칙 판단)을 쓴다. SS/FW 시즌 코드는 플랫폼마다 붙이는 기준이
// 달라 26SS 에 코트·패딩이 섞이는 등 실제 옷과 안 맞아서 쓰지 않는다. 계절감이 여러 개인 상품은 각 시즌에 다 들어간다.
// 연도 필터에 보여 줄 가장 이른 연도 — 고객사 설정이 있으면 그 값
const MIN_YEAR = tenant.minFilterYear ?? DEFAULT_MIN_FILTER_YEAR;
const ALL = "all";

export const SEASON_OPTIONS = ["봄", "여름", "가을", "겨울"] as const;
export type SeasonFeel = (typeof SEASON_OPTIONS)[number];

/** year/season: "all" = 전체를 직접 고름 */
export type AnalysisPeriod = { year: string; season: string };

/** 지금 계절: 3~5월 봄, 6~8월 여름, 9~11월 가을, 12~2월 겨울 */
export const currentSeason = (d = new Date()): SeasonFeel => {
  const m = d.getMonth() + 1;
  if (m >= 3 && m <= 5) return "봄";
  if (m >= 6 && m <= 8) return "여름";
  if (m >= 9 && m <= 11) return "가을";
  return "겨울";
};

/** 처음 화면: 아무것도 고르지 않은 상태 — 칸에는 '연도', '시즌' 안내 글씨만 보인다 */
export const EMPTY_ANALYSIS_PERIOD: AnalysisPeriod = { year: "", season: "" };

/**
 * API 로 보낼 조건.
 * - 둘 다 안 골랐으면 아무것도 보내지 않는다 → 백엔드가 최신 시즌(올해 + 지금 계절, 한국 시간)으로 준다.
 * - 하나라도 골랐으면 고르지 않은 쪽·'전체'는 "all"(조건 없음)로 보낸다.
 */
export const toPeriodParams = ({
  year,
  season,
}: AnalysisPeriod): { year?: string; season?: string } => {
  if (!year && !season) return {};
  return {
    year: year && year !== ALL ? year : ALL,
    season: season && season !== ALL ? season : ALL,
  };
};

/**
 * 연도·시즌 선택은 모든 계정에 공개(2026-11-17). 예전 관리자 한정 공개 때 쓰던 훅 이름을 그대로 둔다.
 */
export const useAnalysisPeriodEnabled = () => true;

export const useAnalysisPeriodParams = (period: AnalysisPeriod) => {
  const enabled = useAnalysisPeriodEnabled();
  return useMemo(
    () => (enabled ? toPeriodParams(period) : { year: ALL, season: ALL }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [enabled, period.year, period.season],
  );
};

/** 브라우저에 저장하는 화면 상태(새로고침해도 유지). 저장소를 못 쓰는 환경이면 조용히 무시한다 */
export const readStored = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

export const writeStored = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 저장 실패는 무시(사생활 보호 모드 등)
  }
};

/** 화면별 연도·시즌 선택을 새로고침해도 유지한다(key: 화면 이름) */
export const useStoredPeriod = (key: string) => {
  const storageKey = `fedit-analysis-period:${key}`;
  const [period, setPeriod] = useState<AnalysisPeriod>(() =>
    readStored<AnalysisPeriod>(storageKey, EMPTY_ANALYSIS_PERIOD),
  );
  useEffect(() => {
    writeStored(storageKey, period);
  }, [storageKey, period]);
  return [period, setPeriod] as const;
};

function AnalysisSeasonSelect({
  value,
  onChange,
  strong = false,
}: {
  value: AnalysisPeriod;
  onChange: (v: AnalysisPeriod) => void;
  /** 주변에 회색 요소가 없는 화면(유형 분석)용 — 회색 칸에 얇은 회색 테두리를 둘러 칸이 구분되게 한다 */
  strong?: boolean;
}) {
  const fill = strong
    ? "bg-surface-base shadow-none !border !border-solid !border-line-alt hover:bg-line-alt/60"
    : "bg-surface-base shadow-none hover:bg-line-alt/60";
  const [years, setYears] = useState<string[]>([]);
  // 바꾸면 하단 토스트로 어떤 기간으로 바뀌었는지 알려 준다(피그마 Toast 7966-51286)
  const change = (next: AnalysisPeriod) => {
    if (next.year === value.year && next.season === value.season) return;
    onChange(next);
    const y = !next.year ? "" : next.year === ALL ? "전체 연도" : `${next.year}년`;
    const s = !next.season ? "" : next.season === ALL ? "전체 시즌" : next.season;
    const label = [y, s].filter(Boolean).join(" ");
    showToast(`${label} 기준으로 바꿨어요`);
  };
  useEffect(() => {
    let ignore = false;
    GetSeasonList().then((seasons) => {
      if (ignore) return;
      const thisYear = new Date().getFullYear();
      setYears(
        Array.from(new Set(seasons.map((s) => `20${s.slice(0, 2)}`)))
          .filter((y) => Number(y) >= MIN_YEAR && Number(y) <= thisYear)
          .sort((a, b) => Number(b) - Number(a)),
      );
    });
    return () => {
      ignore = true;
    };
  }, []);

  return (
    // 제목 줄 오른쪽에 붙인다 — 바깥 박스 없이 회색으로 채운 선택 칸 두 개
    <div className="flex gap-2 shrink-0">
      <Select value={value.year || undefined} onValueChange={(v) => change({ ...value, year: v })}>
        <SelectTrigger className={`w-32 h-10 gap-2 px-3 ${fill} rounded-lg border-none typo-title-sm text-tx-neutral transition-all focus:ring-0 [&>span]:font-semibold`}>
          <span className="flex-1 text-left">
            <SelectValue placeholder="연도" />
          </span>
        </SelectTrigger>
        <SelectContent className="rounded-xl border-line-divider">
          <SelectItem value={ALL}>전체</SelectItem>
          {years.map((y) => (
            <SelectItem key={y} value={y}>
              {y}년
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={value.season || undefined} onValueChange={(v) => change({ ...value, season: v })}>
        <SelectTrigger className={`w-32 h-10 gap-2 px-3 ${fill} rounded-lg border-none typo-title-sm text-tx-neutral transition-all focus:ring-0 [&>span]:font-semibold`}>
          <span className="flex-1 text-left">
            <SelectValue placeholder="시즌" />
          </span>
        </SelectTrigger>
        <SelectContent className="rounded-xl border-line-divider">
          <SelectItem value={ALL}>전체</SelectItem>
          {SEASON_OPTIONS.map((s) => (
            <SelectItem key={s} value={s}>
              {s}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export default AnalysisSeasonSelect;
