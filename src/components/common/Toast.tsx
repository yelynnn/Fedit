import type { ReactNode } from "react";
import check24WhiteIcon from "@/assets/etc/check24WhiteIcon.svg";

// Toast · 일반 — 피그마 7966-51286. 모든 토스트는 이 컴포넌트로 띄운다.
// 바탕 Overlay/Dim-Strong rgba(0,0,0,0.75), 둥글기 12, 안쪽 8, 최소 높이 56, 간격 12
// 글자 칸: 좌우 8·간격 10, 체크 아이콘 24(흰색) + 16px 600 흰색
// 버튼(선택): 바탕 rgba(255,255,255,0.25)·둥글기 8·안쪽 8, 16px 600 #CCFCA9
// 위치: 기본은 화면 하단 가운데(bottom 24). 다른 자리에 붙일 땐 position 으로 바꾼다.
type Props = {
  children: ReactNode;
  showIcon?: boolean;
  buttonText?: string;
  onButtonClick?: () => void;
  /** 위치 클래스 — 기본: 화면 하단 가운데 고정 */
  position?: string;
  className?: string;
};

export default function Toast({
  children,
  showIcon = true,
  buttonText,
  onButtonClick,
  position = "fixed bottom-6 left-1/2 -translate-x-1/2 z-[300]",
  className = "",
}: Props) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`${position} flex min-h-14 items-center justify-center gap-3 overflow-hidden rounded-lg bg-black/75 p-2 animate-in fade-in slide-in-from-bottom-2 duration-200 ${className}`}
    >
      <div className="flex items-center gap-[10px] px-2">
        {showIcon && <img src={check24WhiteIcon} alt="" className="size-6 shrink-0" />}
        <p className="whitespace-nowrap text-base font-semibold leading-[1.5] tracking-[-0.08px] text-white">{children}</p>
      </div>
      {buttonText && (
        <button
          type="button"
          onClick={onButtonClick}
          className="flex shrink-0 items-center justify-center rounded-md bg-white/25 p-2 text-base font-semibold leading-[1.5] tracking-[-0.08px] text-[#CCFCA9] whitespace-nowrap transition-colors hover:bg-white/35"
        >
          {buttonText}
        </button>
      )}
    </div>
  );
}
