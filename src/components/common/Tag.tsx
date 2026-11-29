import type { ReactNode } from "react";

// 피그마 Tag 컴포넌트(772:6955) — color × size × style
// - xs: 높이 20, 좌우 4·상하 2 / sm: 높이 24, 좌우 8·상하 4 — 글자 12·600, 둥글기 4
// - lg: 높이 24, 좌우 6·상하 2 — 글자 14(grey 는 500, 나머지 600)
// - guide: 둥근 알약 + 1px #9EC5FF 테두리

export type TagColor = "grey" | "blue" | "orange" | "violet" | "cyan" | "rising" | "falling" | "steady";

const COLOR: Record<TagColor, string> = {
  grey: "bg-[rgba(11,14,15,0.08)] text-[#6F7173]",
  blue: "bg-[#EAF2FE] text-[#1A75FF]",
  orange: "bg-[#FEF4E6] text-[#FF9200]",
  violet: "bg-[#F0ECFE] text-[#6541F2]",
  cyan: "bg-[#DEFAFF] text-[#006F82]",
  rising: "bg-[#FEECEC] text-[#FF4242]",
  falling: "bg-[#EAF2FE] text-[#0066FF]",
  steady: "bg-[#ECEEF0] text-[#6F7173]",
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
  const tone = guide ? "bg-[#EAF2FE] text-[#6F7173] border border-[#9EC5FF] rounded-full" : `${COLOR[color]} rounded-sm`;
  // grey·lg 는 바탕 0.05, 글자 500 #3D3F41
  const greyLg = !guide && color === "grey" && size === "lg" ? "!bg-[rgba(11,14,15,0.05)] !text-[#3D3F41] !font-medium" : "";
  return (
    <span title={title} className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap ${SIZE[size]} ${tone} ${greyLg} ${className}`}>
      {children}
    </span>
  );
}
