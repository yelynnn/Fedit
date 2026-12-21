import arrowDown24Icon from "@/assets/etc/arrowDown24Icon.svg";

// 가로 스크롤 목록의 좌우 FAB — 상태는 @/lib/useHScroll 에서 받는다.
// 사용하는 쪽에서 호버 기준 프레임에 "group/hscroll" 클래스를 붙인다.
type FabProps = {
  canLeft: boolean;
  canRight: boolean;
  onScroll: (dir: 1 | -1) => void;
  /** FAB 세로 중심 위치(기본: 목록 가운데) */
  top?: string;
  label?: string;
};

// 기본은 숨김 — 감싼 프레임(group/hscroll)에 마우스를 올리거나 키보드 포커스가 들어오면 보인다
const FAB =
  "pointer-events-none opacity-0 group-hover/hscroll:pointer-events-auto group-hover/hscroll:opacity-100 group-focus-within/hscroll:pointer-events-auto group-focus-within/hscroll:opacity-100 transition-opacity absolute z-10 flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-line-normal-alternative bg-white p-2 shadow-[0_2px_8px_0_rgba(0,0,0,0.08)] hover:bg-fill-normal-strong";

export function HScrollFabs({ canLeft, canRight, onScroll, top = "50%", label = "항목" }: FabProps) {
  return (
    <>
      {canLeft && (
        <button type="button" onClick={() => onScroll(-1)} aria-label={`이전 ${label} 보기`} className={`${FAB} left-2`} style={{ top }}>
          <img src={arrowDown24Icon} alt="" className="size-6 rotate-90" />
        </button>
      )}
      {canRight && (
        <button type="button" onClick={() => onScroll(1)} aria-label={`다음 ${label} 보기`} className={`${FAB} right-2`} style={{ top }}>
          <img src={arrowDown24Icon} alt="" className="size-6 -rotate-90" />
        </button>
      )}
    </>
  );
}
