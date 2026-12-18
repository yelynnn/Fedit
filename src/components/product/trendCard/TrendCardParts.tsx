import type { ReactNode } from "react";
import musinsaIcon from "@/assets/brand/musinsaIcon.png";
import wconceptIcon from "@/assets/brand/wconceptIcon.png";
import type { TrendCardZone } from "@/types/Main";
import { TONE_BG, TONE_TEXT, ZONE_LABELS, type Tone } from "./trendCardModel";

/* 피그마 트렌드 토큰. medium 은 토큰 파일에 없어 값으로 둔다(trend/rising/medium #ff8c8c) */
const TONE_SUBTLE: Record<Tone, string> = {
  rising: "bg-rising-bg",
  falling: "bg-falling-bg",
  steady: "bg-steady-bg",
};
const TONE_MEDIUM: Record<Tone, string> = {
  rising: "bg-[#ff8c8c]",
  falling: "bg-[#9ec5ff]",
  steady: "bg-[#babcbe]",
};

export function InfoIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden className="shrink-0">
      <path
        d="M18.8876 11C18.8876 6.6438 15.3562 3.1124 11 3.1124C6.6438 3.1124 3.1124 6.6438 3.1124 11C3.1124 15.3562 6.6438 18.8876 11 18.8876C15.3562 18.8876 18.8876 15.3562 18.8876 11ZM20.1667 11C20.1667 16.0626 16.0626 20.1667 11 20.1667C5.93739 20.1667 1.83333 16.0626 1.83333 11C1.83333 5.93739 5.93739 1.83333 11 1.83333C16.0626 1.83333 20.1667 5.93739 20.1667 11Z"
        fill="#A1A3A5"
      />
      <path
        d="M10.3605 14.4109V11C10.3605 10.6468 10.6468 10.3605 11 10.3605C11.3532 10.3605 11.6395 10.6468 11.6395 11V14.4109C11.6395 14.7641 11.3532 15.0504 11 15.0504C10.6468 15.0504 10.3605 14.7641 10.3605 14.4109Z"
        fill="#A1A3A5"
      />
      <path
        d="M11.0083 6.94961C11.3615 6.94961 11.6479 7.23594 11.6479 7.58915C11.6479 7.94235 11.3615 8.22868 11.0083 8.22868H11C10.6468 8.22868 10.3605 7.94235 10.3605 7.58915C10.3605 7.23594 10.6468 6.94961 11 6.94961H11.0083Z"
        fill="#A1A3A5"
      />
    </svg>
  );
}

function PlatformLogo({ platform }: { platform: string | null }) {
  const box =
    "relative flex items-center justify-center size-[22px] shrink-0 overflow-hidden rounded-[4px] border border-line-alt";
  if (platform === "무신사")
    return (
      <span className={box}>
        <img src={musinsaIcon} alt="무신사" className="absolute inset-0 size-full object-cover" />
      </span>
    );
  if (platform === "wconcept")
    return (
      <span className={box}>
        <img src={wconceptIcon} alt="W컨셉" className="absolute inset-0 size-full object-cover" />
      </span>
    );
  if (platform === "29cm")
    return (
      <span className={`${box} bg-black text-white text-[9px] font-bold leading-none`}>29</span>
    );
  return null;
}

/** 헤더 오른쪽 소스 칩: [로고] 관측 8주 · 상의 카테고리 내 */
export function SourceChip({
  platform,
  left,
  right,
}: {
  platform: string | null;
  left?: string;
  right: string;
}) {
  const logo = platform === "무신사" || platform === "wconcept" || platform === "29cm";
  return (
    <div
      className={`flex h-[30px] shrink-0 items-center gap-1.5 overflow-clip rounded-[8px] bg-steady-bg py-1 pr-2.5 ${logo ? "pl-1" : "pl-2.5"}`}
    >
      {logo ? <PlatformLogo platform={platform} /> : <span className="size-[5px] shrink-0 rounded-full bg-tx-alt" />}
      {left && (
        <>
          <span className="typo-body-xs whitespace-nowrap text-tx-neutral">{left}</span>
          <span className="size-[6px] shrink-0 rounded-full bg-fill-pressed" />
        </>
      )}
      <span className="typo-body-xs whitespace-nowrap text-tx-neutral">{right}</span>
    </div>
  );
}

export function CardHead({ chip }: { chip: ReactNode }) {
  return (
    <div className="flex w-full items-center justify-between overflow-clip">
      <div className="flex shrink-0 items-center gap-[5px] overflow-clip">
        <span className="typo-title-md whitespace-nowrap text-tx-neutral">트렌드 지수</span>
        <InfoIcon />
      </div>
      {chip}
    </div>
  );
}

/** 점수 옆 뱃지 — 바깥 14px 원 안에 6px 점 */
export function StatusBadge({ tone, children, muted }: { tone: Tone; children: ReactNode; muted?: boolean }) {
  return (
    <div
      className={`flex shrink-0 items-center gap-2 overflow-clip rounded-full px-2 py-1 ${muted ? "bg-fill-bg-strong" : TONE_SUBTLE[tone]}`}
    >
      <span
        className={`flex size-[14px] items-center justify-center rounded-full ${muted ? "bg-tx-alt" : TONE_MEDIUM[tone]}`}
      >
        <span className={`size-[6px] rounded-full ${muted ? "bg-tx-alt" : TONE_BG[tone]}`} />
      </span>
      <span className="typo-body-sm flex items-center gap-1 whitespace-nowrap">{children}</span>
    </div>
  );
}

/** 통합 지수 5구간 밴드 — 활성 구간만 트렌드 색 */
export function ZoneBand({ zone, tone }: { zone: TrendCardZone; tone: Tone }) {
  return (
    <div className="flex w-[307px] shrink-0 flex-col items-center justify-end gap-2">
      <div className="flex h-[22px] w-full items-center gap-[2px] overflow-clip rounded-[4px] bg-white">
        {ZONE_LABELS.map((z, i) => (
          <div
            key={z.zone}
            className={`h-full min-w-px flex-1 ${z.zone === zone ? TONE_BG[tone] : "bg-fill-inactive"} ${i === 2 || i === 3 ? "border-r border-fill-bg-strong" : ""}`}
          />
        ))}
      </div>
      <div className="flex w-full items-center gap-[2px]">
        {ZONE_LABELS.map((z) => (
          <div key={z.zone} className="flex min-w-px flex-1 items-center justify-center overflow-clip">
            <span
              className={`typo-body-sm whitespace-nowrap ${z.zone === zone ? TONE_TEXT[tone] : "text-tx-assistive"}`}
            >
              {z.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** 랭킹·가격·찜·리뷰 타일 */
export function Tile({
  label,
  value,
  delta,
  deltaClass,
  sub,
}: {
  label: string;
  value: string;
  delta?: string | null;
  deltaClass?: string;
  sub: ReactNode;
}) {
  return (
    <div className="flex min-w-px flex-1 flex-col items-start gap-1 self-stretch overflow-clip rounded-[12px] border border-line-alt bg-fill-bg-strong p-3 whitespace-nowrap">
      <span className="typo-title-sm text-tx-alt">{label}</span>
      <div className="flex items-center gap-[6px] overflow-clip">
        <span className="typo-title-md text-tx-default">{value}</span>
        {delta && <span className={`typo-body-sm ${deltaClass ?? "text-tx-alt"}`}>{delta}</span>}
      </div>
      <span className="typo-body-sm text-tx-alt">{sub}</span>
    </div>
  );
}

/** 차트 상자(흰 배경, 테두리) — 제목 줄 + 내용 */
export function ChartBox({ title, right, children }: { title: string; right: string; children: ReactNode }) {
  return (
    <div className="relative flex w-full flex-col items-start gap-4 overflow-clip rounded-[12px] border border-line-alt bg-fill-bg p-4">
      <div className="flex w-full items-center justify-between overflow-clip whitespace-nowrap">
        <span className="typo-title-sm text-tx-neutral">{title}</span>
        <span className="typo-body-sm text-tx-alt">{right}</span>
      </div>
      {children}
    </div>
  );
}
