import type { ButtonHTMLAttributes, ReactNode } from "react";

// 피그마 Box Buttons 컴포넌트(type × size × state) — 9743-50244 등
// - primary:   #242628 → 호버 #0B0E0F, 글자 흰색 / 사용 불가 #F6F8FA·#A1A3A5
// - secondary: 흰 바탕 + 1px #E4E4E4 → 호버 rgba(11,14,15,0.08) → 누름 0.08 + 테두리 #BABCBE, 글자 #3D3F41 / 사용 불가 #E4E4E4·#A1A3A5
// - tertiary:  rgba(11,14,15,0.05) → 누름 0.08, 글자 #3D3F41 / 사용 불가 #E4E4E4·#A1A3A5
// - size: sm 28(여백 8/4, Title(sb)/xsmall) · md 34(여백 8/4, Body(md)/small) · lg 40(여백 12/8, Body(md)/medium) · xl 46(여백 12/8, Title(sb)/medium)
// - 둥글기 8, 아이콘과 글자 간격 4(xl) / 6(sm·md)

type Kind = "primary" | "secondary" | "tertiary";
type Size = "sm" | "md" | "lg" | "xl";

const SIZE: Record<Size, string> = {
  sm: "h-7 gap-1.5 px-2 py-1 typo-title-xs",
  md: "h-[34px] gap-1.5 px-2 py-1 typo-body-sm",
  lg: "h-10 gap-1.5 px-3 py-2 typo-body-md",
  xl: "h-[46px] gap-1 px-3 py-2 typo-title-md",
};

const KIND: Record<Kind, string> = {
  primary:
    "bg-fill-primary-normal text-white hover:bg-fill-primary-interaction-hover active:bg-fill-primary-normal disabled:bg-surface-basement disabled:text-text-normal-assistive",
  secondary:
    "border border-line-normal-alternative bg-white text-text-normal-neutral hover:bg-fill-normal-interaction-pressed active:border-line-normal-neutral disabled:border-line-normal-alternative disabled:bg-fill-normal-interaction-inactive disabled:text-text-normal-assistive",
  tertiary:
    "bg-fill-normal-interaction-hover text-text-normal-neutral hover:bg-fill-normal-interaction-hover active:bg-fill-normal-interaction-pressed disabled:bg-fill-normal-interaction-inactive disabled:text-text-normal-assistive",
};

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  kind?: Kind;
  size?: Size;
  children: ReactNode;
}

export default function BoxButton({ kind = "secondary", size = "md", className = "", type = "button", children, ...rest }: Props) {
  return (
    <button
      type={type}
      className={`inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-md transition-colors disabled:cursor-not-allowed ${SIZE[size]} ${KIND[kind]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
