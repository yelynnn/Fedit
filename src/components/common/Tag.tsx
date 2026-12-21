import type { ReactNode } from "react";

// 피그마 Tag 컴포넌트(772:6955) — color × size × style
// - xs: 높이 20, 좌우 4·상하 2 / sm: 높이 24, 좌우 8·상하 4 — 글자 12·600, 둥글기 4
// - lg: 높이 24, 좌우 6·상하 2 — 글자 14(grey 는 500, 나머지 600)
// - guide: 둥근 알약 + 1px #9EC5FF 테두리

export type TagColor = "grey" | "blue" | "orange" | "violet" | "cyan" | "rising" | "falling" | "steady";

const COLOR: Record<TagColor, string> = {
  grey: "bg-fill-normal-interaction-pressed text-text-normal-alternative",
  blue: "bg-data-blue-lighten text-data-blue-default",
  orange: "bg-data-orange-lighten text-data-orange-default",
  violet: "bg-data-violet-lighten text-source-predicted-default",
  cyan: "bg-source-market-subtle text-source-market-default",
  rising: "bg-trend-rising-subtle text-trend-rising-default",
  falling: "bg-data-blue-lighten text-trend-falling-default",
  steady: "bg-trend-steady-subtle text-text-normal-alternative",
};

const SIZE = {
  xs: "h-5 px-1 py-0.5 typo-title-xs",
  sm: "h-6 px-2 py-1 typo-title-xs",
  lg: "h-6 px-1.5 py-0.5 typo-title-sm",
};

interface Props {
  children: ReactNode;
  color?: TagColor;
  size?: keyof typeof SIZE;
  guide?: boolean;
  className?: string;
  title?: string;
}

export default function Tag({ children, color = "grey", size = "sm", guide, className = "", title }: Props) {
  const tone = guide ? "bg-data-blue-lighten text-text-normal-alternative border border-data-blue-medium rounded-full" : `${COLOR[color]} rounded-sm`;
  // grey·lg 는 바탕 0.05, 글자 500 #3D3F41
  const greyLg = !guide && color === "grey" && size === "lg" ? "!bg-fill-normal-interaction-hover !text-text-normal-neutral !font-medium" : "";
  return (
    <span title={title} className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap ${SIZE[size]} ${tone} ${greyLg} ${className}`}>
      {children}
    </span>
  );
}
