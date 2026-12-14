import type {
  TrendCardDto,
  TrendCardPoint,
  TrendCardZone,
} from "@/types/Main";

/** 기간 토글 — 피그마 4주/8주/12주 */
export type TrendPeriod = 4 | 8 | 12;
export const PERIODS: TrendPeriod[] = [4, 8, 12];

/**
 * 데이터가 닿는 기간만 고를 수 있게 한다 — 가장 오래된 랭킹이 4주 안이면 4주만,
 * 8주 안이면 4·8주, 그보다 오래되면 4·8·12주.
 */
export function availablePeriods(card: TrendCardDto): TrendPeriod[] {
  const oldest = Math.max(0, ...card.series.filter((p) => p.rank != null).map((p) => p.week));
  return PERIODS.filter((_, i) => i === 0 || oldest > PERIODS[i - 1]);
}

/** 기본 기간: 8주(피그마 기본), 8주가 없으면 4주 */
export function defaultPeriod(card: TrendCardDto): TrendPeriod {
  const av = availablePeriods(card);
  return av.includes(8) ? 8 : av[av.length - 1];
}

export type Tone = "rising" | "falling" | "steady";

export const ZONE_LABELS: { zone: TrendCardZone; label: string }[] = [
  { zone: "falling_fast", label: "급락" },
  { zone: "falling", label: "하락" },
  { zone: "steady", label: "유지" },
  { zone: "rising", label: "상승" },
  { zone: "rising_fast", label: "급상승" },
];

export function zoneTone(zone: TrendCardZone | null): Tone {
  if (zone === "rising" || zone === "rising_fast") return "rising";
  if (zone === "falling" || zone === "falling_fast") return "falling";
  return "steady";
}

/** 평균 대비 뱃지 — ±5% 안쪽은 보합 */
export function pctTone(pct: number | null | undefined): Tone {
  if (pct == null || Math.abs(pct) < 5) return "steady";
  return pct > 0 ? "rising" : "falling";
}

export const fmt = (n: number) => n.toLocaleString("ko-KR");
export const won = (n: number) => `${fmt(n)}원`;
/** 피그마는 음수에 유니코드 마이너스(−)를 쓴다 */
export const signed = (n: number) => (n > 0 ? `+${fmt(n)}` : n < 0 ? `−${fmt(-n)}` : "0");
export const signedPct = (n: number) => `${signed(n)}%`;

/** 기간 안의 점들(오래된 주 → 이번 주) */
export function pointsIn(card: TrendCardDto, period: TrendPeriod): TrendCardPoint[] {
  return card.series
    .filter((p) => p.week <= period)
    .sort((a, b) => b.week - a.week);
}

function firstLast<K extends "rank" | "price" | "likes" | "reviews">(
  pts: TrendCardPoint[],
  key: K,
): [number, number] | null {
  const vals = pts.filter((p) => p[key] != null);
  if (vals.length === 0) return null;
  return [vals[0][key] as number, vals[vals.length - 1][key] as number];
}

/** 첫 랭킹이 이 기간 안이면 신규 진입 */
export function isNewEntry(card: TrendCardDto, period: TrendPeriod): boolean {
  const w = weeksSinceFirstRank(card);
  // 기간 맨 앞 주에 처음 잡힌 건 수집 시작과 겹쳐 신규인지 알 수 없다 — 기간 안쪽에서 처음 잡혔을 때만
  return w != null && w > 0 && w < period;
}

export function weeksSinceFirstRank(card: TrendCardDto): number | null {
  if (!card.first_ranked_date) return null;
  const days =
    (new Date(card.as_of).getTime() - new Date(card.first_ranked_date).getTime()) /
    86_400_000;
  return Math.round(days / 7);
}

/** "관측 N주" — 첫 랭킹 주부터 이번 주까지(양 끝 포함), 기간을 넘지 않게 */
export function observedWeeks(card: TrendCardDto, period: TrendPeriod): number {
  const w = weeksSinceFirstRank(card);
  return w == null ? period : Math.min(period, w + 1);
}

export type RankStat = {
  rank: number;
  /** 기간 처음 대비 오른 계단(+면 상승) */
  change: number | null;
  newEntry: boolean;
};

export function rankStat(card: TrendCardDto, period: TrendPeriod): RankStat | null {
  const pts = pointsIn(card, period);
  const fl = firstLast(pts, "rank");
  if (!fl) return null;
  const newEntry = isNewEntry(card, period);
  const observed = pts.filter((p) => p.rank != null).length;
  return {
    rank: fl[1],
    change: newEntry || observed < 2 ? null : fl[0] - fl[1],
    newEntry,
  };
}

export type PriceSegment = {
  /** 이 가격이 시작된 주(기간 안 첫 주면 기간 시작) */
  fromWeek: number;
  toWeek: number;
  price: number;
  /** 직전 구간 대비 % (첫 구간은 null) */
  changePct: number | null;
};

/** 가격이 바뀐 지점으로 끊은 구간. 관측 가격이 하나뿐이면 구간 1개 */
export function priceSegments(card: TrendCardDto, period: TrendPeriod): PriceSegment[] {
  const pts = pointsIn(card, period).filter((p) => p.price != null);
  const segs: PriceSegment[] = [];
  for (const p of pts) {
    const last = segs[segs.length - 1];
    if (!last) {
      segs.push({ fromWeek: p.week, toWeek: 0, price: p.price!, changePct: null });
    } else if (p.price !== last.price) {
      last.toWeek = p.week;
      segs.push({
        fromWeek: p.week,
        toWeek: 0,
        price: p.price!,
        changePct: Math.round(((p.price! - last.price) / last.price) * 100),
      });
    }
  }
  return segs;
}

/** 가격 이력이 있다 = 서로 다른 주 두 번 이상 가격을 쟀다 */
export function hasPriceHistory(card: TrendCardDto, period: TrendPeriod): boolean {
  return pointsIn(card, period).filter((p) => p.price != null).length >= 2;
}

export function delta(
  card: TrendCardDto,
  period: TrendPeriod,
  key: "likes" | "reviews",
): number | null {
  const fl = firstLast(pointsIn(card, period), key);
  if (!fl) return null;
  const observed = pointsIn(card, period).filter((p) => p[key] != null).length;
  return observed < 2 ? null : fl[1] - fl[0];
}

export function mmdd(date: string | null): string {
  if (!date) return "";
  const [, m, d] = date.split("-");
  return `${m}.${d}`;
}

export function yyyymmdd(date: string | null): string {
  return date ? date.replaceAll("-", ".") : "";
}

/** 트렌드 색 클래스 */
export const TONE_TEXT: Record<Tone, string> = {
  rising: "text-rising",
  falling: "text-falling",
  steady: "text-steady",
};
export const TONE_BG: Record<Tone, string> = {
  rising: "bg-rising",
  falling: "bg-falling",
  steady: "bg-steady",
};

export function deltaClassOf(n: number | null | undefined, invert = false): string {
  if (n == null || n === 0) return TONE_TEXT.steady;
  const up = invert ? n < 0 : n > 0;
  return up ? TONE_TEXT.rising : TONE_TEXT.falling;
}


/** "상위 N%"가 50%를 넘으면 "하위 M%"로 바꿔 읽기 쉽게 한다 (상위 83% → 하위 17%) */
export function rankPct(topPct: number): string {
  if (topPct <= 50) return `상위 ${topPct}%`;
  return `하위 ${Math.max(1, 100 - topPct)}%`;
}

/** 가격 레일 위치(0~100): 평균이 50, 최저(min)~평균은 0~50, 평균~최고(max)는 50~100 */
export function railPct(price: number, min: number, mean: number, max: number): number {
  let pct: number;
  if (price <= mean) pct = mean > min ? (50 * (price - min)) / (mean - min) : 50;
  else pct = max > mean ? 50 + (50 * (price - mean)) / (max - mean) : 50;
  return Math.min(100, Math.max(0, Math.round(pct * 10) / 10));
}
