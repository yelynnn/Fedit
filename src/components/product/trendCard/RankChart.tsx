import { useLayoutEffect, useRef, useState } from "react";
import type { TrendCardDto } from "@/types/Main";
import {
  availablePeriods,
  hasPriceHistory,
  isNewEntry,
  pointsIn,
  priceSegments,
  signedPct,
  weeksSinceFirstRank,
  won,
  yyyymmdd,
  type TrendPeriod,
} from "./trendCardModel";

/*
 * 피그마 Plot(680×202) 좌표를 그대로 쓴다. 가로만 상자 폭에 맞춰 늘고 준다.
 *  - 주 축: x0=60 ~ 오른쪽 끝-32
 *  - 랭킹: y 16(1위) ~ 134(아래 눈금)
 *  - 가격 레일: y 172(높이 8), 레일 글자 y 144
 */
const PLOT_H = 202;
const X0 = 60;
const RIGHT_PAD = 32;
const Y_TOP = 16;
const Y_BOTTOM = 134;
const RAIL_Y = 172;
const RAIL_LABEL_Y = 144;
const RED = "var(--color-rising)";
const LABEL = "typo-body-sm text-tx-alt";

function niceMax(maxRank: number) {
  for (const m of [100, 200, 300, 500, 1000]) if (maxRank <= m) return m;
  return Math.ceil(maxRank / 500) * 500;
}

function Hatch({ id }: { id: string }) {
  return (
    <pattern id={id} width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="12" height="12" fill="var(--color-line-subtle)" />
      <line x1="0" y1="0" x2="0" y2="12" stroke="#E4E4E4" strokeOpacity="0.5" />
    </pattern>
  );
}

export default function RankChart({
  card,
  period,
  onPeriod,
}: {
  card: TrendCardDto;
  period: TrendPeriod;
  onPeriod: (p: TrendPeriod) => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(680);
  const [hover, setHover] = useState<number | null>(null);

  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(360, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const x1 = w - RIGHT_PAD;
  const xOf = (week: number) => X0 + ((period - week) / period) * (x1 - X0);
  const pts = pointsIn(card, period);
  const ranked = pts.filter((p) => p.rank != null);
  const yMax = niceMax(Math.max(100, ...ranked.map((p) => p.rank!)));
  const yOf = (rank: number) => Y_TOP + ((rank - 1) / (yMax - 1)) * (Y_BOTTOM - Y_TOP);

  const firstWeek = weeksSinceFirstRank(card);
  const newEntry = isNewEntry(card, period);
  const showRecentBand = !newEntry && period > 4;
  const dotsAll = period !== 8; // 피그마: 4주·12주는 모든 관측점, 8주는 사건·현재만

  const segs = priceSegments(card, period);
  const history = hasPriceHistory(card, period);
  const eventWeeks = new Set(segs.slice(1).map((s) => s.fromWeek));
  const current = ranked[ranked.length - 1];
  const first = ranked[0];
  const hovered = hover == null ? null : ranked.find((p) => p.week === hover) ?? null;

  const linePath = ranked
    .map((p, i) => `${i === 0 ? "M" : "L"}${xOf(p.week)},${yOf(p.rank!)}`)
    .join(" ");

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    let best: number | null = null;
    let bestD = 24;
    for (const p of ranked) {
      const d = Math.abs(xOf(p.week) - x);
      if (d < bestD) {
        bestD = d;
        best = p.week;
      }
    }
    setHover(best);
  };

  const axisWeeks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(period * (1 - f)));

  return (
    <>
      <div ref={boxRef} className="flex w-full flex-col items-start gap-[10px]">
        <div
          className="relative w-full shrink-0"
          style={{ height: PLOT_H }}
          onMouseMove={onMove}
          onMouseLeave={() => setHover(null)}
        >
          {/* 호버 열 */}
          {hovered && (
            <div
              className="absolute bg-fill-hover"
              style={{ left: xOf(hovered.week) - 18, top: Y_TOP, width: 36, height: 164 }}
            />
          )}
          <svg className="absolute inset-0 overflow-visible" width={w} height={PLOT_H}>
            <defs>
              <Hatch id="trend-hatch" />
            </defs>
            {showRecentBand && (
              <rect x={xOf(4)} y={Y_TOP} width={x1 - xOf(4)} height={Y_BOTTOM - Y_TOP} fill="url(#trend-hatch)" />
            )}
            {newEntry && (
              <rect x={X0} y={Y_TOP} width={xOf(firstWeek!) - X0} height={Y_BOTTOM - Y_TOP} fill="url(#trend-hatch)" />
            )}
            <line x1={X0} x2={x1} y1={Y_TOP} y2={Y_TOP} stroke="var(--color-line-alt)" />
            <line x1={X0} x2={x1} y1={Y_BOTTOM} y2={Y_BOTTOM} stroke="var(--color-line-alt)" />
            {/* 가격이 바뀐 주 — 점선 */}
            {[...eventWeeks].map((wk) => {
              const r = ranked.find((p) => p.week === wk);
              return (
                <line
                  key={`ev${wk}`}
                  x1={xOf(wk)}
                  x2={xOf(wk)}
                  y1={r ? yOf(r.rank!) + 4 : Y_TOP}
                  y2={164.5}
                  stroke="#BABCBE"
                  strokeOpacity={0.75}
                  strokeWidth={1.5}
                  strokeDasharray="4.1 4.1"
                />
              );
            })}
            {hovered && !eventWeeks.has(hovered.week) && (
              <line
                x1={xOf(hovered.week)}
                x2={xOf(hovered.week)}
                y1={yOf(hovered.rank!) + 4}
                y2={164.5}
                stroke="#BABCBE"
                strokeOpacity={0.75}
                strokeWidth={1.5}
                strokeDasharray="4.1 4.1"
              />
            )}
            {current && <circle cx={xOf(current.week)} cy={yOf(current.rank!)} r={11} fill={RED} opacity={0.14} />}
            {ranked.length > 1 && <path d={linePath} fill="none" stroke={RED} strokeWidth={2} strokeLinejoin="round" />}
            {ranked.slice(0, -1).map((p) =>
              dotsAll || eventWeeks.has(p.week) || hovered?.week === p.week || (newEntry && p === first) ? (
                <circle key={`d${p.week}`} cx={xOf(p.week)} cy={yOf(p.rank!)} r={3} fill="white" stroke={RED} strokeWidth={2} />
              ) : null,
            )}
            {current && <circle cx={xOf(current.week)} cy={yOf(current.rank!)} r={4.5} fill={RED} />}

            {/* 가격 레일 */}
            {segs.length >= 2 &&
              segs.map((s, i) => {
                // 이번 주에 바뀐 가격도 보이게 최소 8px
                const from = i === 0 ? Math.min(xOf(s.fromWeek), X0) : Math.min(xOf(s.fromWeek), x1 - 8);
                const to = i === segs.length - 1 ? x1 : xOf(segs[i + 1].fromWeek) - 3;
                const fill =
                  s.changePct == null
                    ? "var(--color-line-alt)"
                    : s.changePct > 0
                      ? "var(--color-rising)"
                      : "var(--color-falling)";
                return <rect key={`r${i}`} x={from} y={RAIL_Y} width={Math.max(0, to - from)} height={8} rx={4} fill={fill} />;
              })}
            {segs.length === 1 && history && !newEntry && (
              <>
                <line x1={X0 + 3.5} x2={x1 - 3.5} y1={176} y2={176} stroke="var(--color-steady)" strokeWidth={3} strokeLinecap="round" strokeDasharray="2 10" />
                <line x1={X0} x2={X0} y1={170} y2={182} stroke="var(--color-steady)" strokeWidth={2.5} strokeLinejoin="round" />
                <line x1={x1} x2={x1} y1={170} y2={182} stroke="var(--color-steady)" strokeWidth={2.5} strokeLinejoin="round" />
              </>
            )}
            {newEntry && segs.length <= 1 && (
              <>
                <line x1={X0} x2={xOf(firstWeek!) - 6} y1={176} y2={176} stroke="#BABCBE" strokeOpacity={0.6} strokeWidth={2} strokeDasharray="4.94 4.94" />
                {segs.length === 1 && (
                  <rect x={xOf(firstWeek!)} y={RAIL_Y} width={x1 - xOf(firstWeek!)} height={8} rx={4} fill="var(--color-line-neutral)" />
                )}
              </>
            )}
            {!history && !newEntry && (
              <line x1={X0} x2={x1} y1={176} y2={176} stroke="#BABCBE" strokeOpacity={0.6} strokeWidth={2} strokeDasharray="4.94 4.94" />
            )}
          </svg>

          {/* 축 글자 */}
          <span className={`${LABEL} absolute w-[50px] -translate-x-full text-right`} style={{ left: 50, top: 6 }}>
            1위
          </span>
          <span className={`${LABEL} absolute w-[50px] -translate-x-full text-right`} style={{ left: 50, top: 124 }}>
            {yMax}위
          </span>
          <span className={`${LABEL} absolute w-[50px] -translate-x-full text-right`} style={{ left: 50, top: 166 }}>
            가격
          </span>
          {showRecentBand && (
            <span className={`${LABEL} absolute whitespace-nowrap`} style={{ left: xOf(4) + 8, top: 22 }}>
              최근 4주
            </span>
          )}
          {newEntry && xOf(firstWeek!) - X0 >= 56 && (
            <span className={`${LABEL} absolute whitespace-nowrap`} style={{ left: X0 + 8, top: 22 }}>
              관측 전
            </span>
          )}

          {/* 점 라벨 */}
          {current && (
            <PointLabel x={xOf(current.week)} y={yOf(current.rank!) - 27} className="text-rising">
              {current.rank}위
            </PointLabel>
          )}
          {first && first !== current && (dotsAll || newEntry) && !eventWeeks.has(first.week) && (
            newEntry ? (
              <PointLabel x={xOf(first.week)} y={yOf(first.rank!) + 15} className="text-tx-neutral">
                신규 진입
              </PointLabel>
            ) : (
              <PointLabel x={xOf(first.week)} y={yOf(first.rank!) - 27} className="text-rising" alignLeft={first.week === period}>
                {first.rank}위
              </PointLabel>
            )
          )}
          {[...eventWeeks].map((wk) => {
            const r = ranked.find((p) => p.week === wk);
            return r && r !== current ? (
              <PointLabel key={`el${wk}`} x={xOf(wk)} y={yOf(r.rank!) - 27} className="text-tx-neutral">
                {r.rank}위
              </PointLabel>
            ) : null;
          })}

          {/* 가격 글자 */}
          {segs.length >= 2 &&
            segs.map((s, i) =>
              i === 0 ? (
                <span key={`pl${i}`} className="typo-body-sm absolute whitespace-nowrap text-tx-neutral" style={{ left: Math.min(xOf(s.fromWeek), X0), top: RAIL_LABEL_Y }}>
                  {won(s.price)}
                </span>
              ) : (
                <span
                  key={`pl${i}`}
                  className={`typo-title-sm absolute whitespace-pre ${s.changePct! > 0 ? "text-rising" : "text-falling"} ${xOf(s.fromWeek) + 130 > x1 ? "-translate-x-full" : ""}`}
                  // 오른쪽 끝 가까이에서 바뀐 가격은 글자를 레일 끝에 맞춰 왼쪽으로 붙인다
                  style={{ left: xOf(s.fromWeek) + 130 > x1 ? x1 : xOf(s.fromWeek) + 4, top: RAIL_LABEL_Y }}
                >
                  {`${won(s.price)}  ${signedPct(s.changePct!)}`}
                </span>
              ),
            )}
          {segs.length === 1 && history && !newEntry && (
            <>
              <span className="typo-title-sm absolute whitespace-nowrap text-steady" style={{ left: X0, top: RAIL_LABEL_Y }}>
                {won(segs[0].price)}
              </span>
              <span
                className="typo-title-sm absolute -translate-x-full whitespace-nowrap rounded-full bg-steady-bg px-2 py-[2px] text-steady"
                style={{ left: x1, top: 142 }}
              >
                {period}주 변동 없음
              </span>
            </>
          )}
          {newEntry && segs.length === 1 && (
            <span className="typo-body-sm absolute whitespace-pre text-tx-neutral" style={{ left: xOf(firstWeek!), top: RAIL_LABEL_Y }}>
              {`${won(segs[0].price)}  진입가`}
            </span>
          )}
          {!history && !newEntry && (
            <>
              {card.price != null && (
                <span className="typo-body-sm absolute whitespace-nowrap text-tx-neutral" style={{ left: X0, top: RAIL_LABEL_Y }}>
                  {won(card.price)}
                </span>
              )}
              <span
                className="typo-title-sm absolute -translate-x-full whitespace-nowrap rounded-full bg-steady-bg px-2 py-[2px] text-steady"
                style={{ left: x1, top: 142 }}
              >
                가격 이력 수집 중
              </span>
            </>
          )}

          {/* 툴팁 */}
          {hovered && hovered !== current && (
            <div
              className="pointer-events-none absolute z-10 flex w-[158px] items-center justify-between rounded-[8px] bg-dim-strong px-5 py-2 shadow-[0px_4px_16px_0px_#0000001a]"
              style={{ left: xOf(hovered.week) - 79, top: yOf(hovered.rank!) - 50 }}
            >
              <span className="typo-body-xs text-tx-inverse">{yyyymmdd(hovered.date)}</span>
              <span className="typo-title-sm text-tx-inverse">{hovered.rank}위</span>
            </div>
          )}
        </div>

        {/* X 축 */}
        <div className="typo-body-sm relative h-5 w-full text-center text-tx-alt">
          {axisWeeks.map((wk) => (
            <span key={wk} className="absolute top-0 w-[70px] -translate-x-1/2" style={{ left: xOf(wk) }}>
              {wk === 0 ? "이번 주" : `${wk}주 전`}
            </span>
          ))}
        </div>
      </div>

      {/* 기간 칩 + 범례 */}
      <div className="flex w-full items-center justify-between">
        <div className="flex items-center overflow-clip rounded-[8px]">
          {availablePeriods(card).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onPeriod(p)}
              className={`typo-title-sm flex h-7 w-[54px] items-center justify-center rounded-[8px] px-2 py-1 ${p === period ? "bg-fill-pressed text-tx-default" : "text-tx-alt"}`}
            >
              {p}주
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 overflow-clip">
          <Legend swatch="h-[2px] bg-rising" label="랭킹" />
          {history && (
            <>
              <Legend swatch="h-[6px] bg-rising" label="가격 인상" />
              <Legend swatch="h-[6px] bg-falling" label="가격 인하" />
            </>
          )}
        </div>
      </div>
    </>
  );
}

function PointLabel({
  x,
  y,
  className,
  alignLeft,
  children,
}: {
  x: number;
  y: number;
  className: string;
  alignLeft?: boolean;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`typo-title-sm absolute flex items-center overflow-clip whitespace-nowrap rounded-[4px] bg-fill-bg px-[5px] ${alignLeft ? "" : "-translate-x-1/2"} ${className}`}
      style={{ left: alignLeft ? x - 5 : x, top: y }}
    >
      {children}
    </span>
  );
}

function Legend({ swatch, label }: { swatch: string; label: string }) {
  return (
    <div className="flex items-center gap-[5px] overflow-clip">
      <span className={`w-[14px] shrink-0 rounded-[3px] ${swatch}`} />
      <span className="typo-body-xs whitespace-nowrap text-tx-alt">{label}</span>
    </div>
  );
}
