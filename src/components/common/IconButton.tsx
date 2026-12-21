import type { ButtonHTMLAttributes } from "react";

// 피그마 Icon Button 컴포넌트(type × shape × size × state) — 코드에서는 type 을 variant 로 받는다
// - tertiary: 바탕 없음 → 호버 rgba(11,14,15,0.05) → 누름 0.08, 아이콘 #6F7173(사용 불가 #BABCBE)
// - secondary: 흰 바탕 + 1px #E4E4E4 → 호버 0.05 → 누름 0.08, 사용 불가 바탕 #E4E4E4
// - size: sm 28px(아이콘 20) · md 34px(아이콘 24) · lg 40px(아이콘 28)
// - shape: circle(sm은 동그라미, md·lg 는 둥글기 8px) · box(둥글기 8px)
// 아이콘은 그림 모양만 쓰고 색은 상태에 따라 칠한다(마스크).

type Size = "sm" | "md" | "lg";

const SIZE: Record<Size, { box: string; icon: string }> = {
  sm: { box: "size-7 p-1", icon: "size-5" },
  md: { box: "size-[34px] p-1", icon: "size-6" },
  lg: { box: "size-10 p-2", icon: "size-7" },
};

interface Props extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  icon: string;
  label: string;
  variant?: "tertiary" | "secondary";
  shape?: "circle" | "box";
  size?: Size;
  // 메뉴가 열려 있는 등 눌린 상태를 유지할 때
  pressed?: boolean;
  // 아이콘 색을 정의서와 다르게 써야 할 때만(기본 #6F7173)
  iconColor?: string;
  // 호버 툴팁(피그마 10209-49059): 버튼 위 6px, rgba(0,0,0,0.75)·둥글기 8·좌우 8 상하 4, Body(md)/xsmall 흰색, 아래 꼬리 8×5
  tooltip?: string;
  // 툴팁 위치 — 기본은 버튼 위. 패널 머리처럼 위가 잘리는 곳은 'bottom'(꼬리가 위를 향함)
  tooltipSide?: "top" | "bottom";
}

export default function IconButton({
  icon,
  label,
  variant = "tertiary",
  shape = "circle",
  size = "md",
  pressed = false,
  iconColor,
  disabled,
  className = "",
  tooltip,
  tooltipSide = "top",
  ...rest
}: Props) {
  // 아이콘: secondary · box · md 는 22px, secondary 의 md·lg 는 #3D3F41(누름 #242628), 나머지는 #6F7173
  const iconSize = variant === "secondary" && shape === "box" && size === "md" ? "size-[22px]" : SIZE[size].icon;
  // iconColor 는 "#242628" 같은 색값도 받는다 — 클래스 자리에 색값이 들어가면 아이콘이 투명해지던 문제(눌러도 회색 원만 보임)
  const hexColor = iconColor?.startsWith("#") ? iconColor : undefined;
  const color = hexColor
    ? ""
    : (iconColor ??
      (variant === "secondary" && size !== "sm" ? (pressed ? "bg-fill-primary-normal" : "bg-[#3D3F41]") : "bg-[#6F7173]"));
  const radius = shape === "circle" && (size === "sm" || variant === "secondary") ? "rounded-full" : "rounded-md";
  const surface =
    variant === "secondary"
      ? disabled
        ? "bg-fill-normal-interaction-inactive border border-line-normal-assistive"
        : `border border-line-normal-alternative ${pressed ? "bg-fill-normal-interaction-pressed" : "bg-white hover:bg-fill-normal-interaction-hover active:bg-fill-normal-interaction-pressed"}`
      : disabled
        ? ""
        : pressed
          ? "bg-fill-normal-interaction-pressed"
          : "hover:bg-fill-normal-interaction-hover active:bg-fill-normal-interaction-pressed";
  const button = (
    <button
      type="button"
      aria-label={label}
      title={tooltip ? undefined : label}
      disabled={disabled}
      className={`flex items-center justify-center shrink-0 overflow-hidden transition-colors disabled:cursor-default ${SIZE[size].box} ${radius} ${surface} ${className}`}
      {...rest}
    >
      <span
        aria-hidden
        className={`shrink-0 ${iconSize} ${disabled ? "bg-[#BABCBE]" : color}`}
        style={{
          ...(hexColor && !disabled ? { backgroundColor: hexColor } : {}),
          maskImage: `url("${icon}")`,
          WebkitMaskImage: `url("${icon}")`,
          maskSize: "100% 100%",
          WebkitMaskSize: "100% 100%",
        }}
      />
    </button>
  );
  if (!tooltip) return button;
  return (
    <span className="group/tip relative inline-flex shrink-0">
      {button}
      <span
        role="tooltip"
        className={`pointer-events-none absolute left-1/2 z-50 flex -translate-x-1/2 items-center ${
          tooltipSide === "bottom" ? "top-full mt-1.5 flex-col-reverse" : "bottom-full mb-1.5 flex-col"
        } opacity-0 drop-shadow-[0_4px_16px_rgba(0,0,0,0.1)] transition-opacity duration-150 group-hover/tip:opacity-100 group-has-[:focus-visible]/tip:opacity-100`}
      >
        <span className="whitespace-nowrap rounded-md bg-black/75 px-2 py-1 typo-body-xs text-white">{tooltip}</span>
        <svg
          width="8"
          height="5"
          viewBox="0 0 8 5"
          aria-hidden
          className={`shrink-0 ${tooltipSide === "bottom" ? "rotate-180" : ""}`}
        >
          <path d="M4 5L0 0L8 0Z" fill="black" fillOpacity="0.75" />
        </svg>
      </span>
    </span>
  );
}
