import { useEffect, useRef, useState } from "react";
import { showToast } from "@/stores/ToastStore";
import { useSearchParams } from "react-router-dom";
import { RUNWAY_SEASONS, useRunwaySeasonStore } from "@/lib/runwaySeasons";
import arrowDropdown20Icon from "@/assets/etc/arrowDropdown20Icon.svg";

// 패션쇼 분석 헤더의 "시즌 선택" — 피그마 Header 정의서(9561-41648)의 dropdown(9571-55437)
// 폭 300px(최소 111px), 흰 바탕·1px #E4E4E4, 둥글기 8px, 여백 6px 12px(선 포함 높이 36px)
// "시즌 선택" 14px·500 #6F7173 — 간격 36px — 시즌 16px·600 #3D3F41, 오른쪽 20px 화살표
export default function RunwaySeasonSelect() {
  const [searchParams, setSearchParams] = useSearchParams();
  const current = useRunwaySeasonStore((s) => s.current);
  const value = searchParams.get("season") ?? current ?? RUNWAY_SEASONS[0].value;
  const selected = RUNWAY_SEASONS.find((s) => s.value === value) ?? RUNWAY_SEASONS[0];

  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex items-center justify-between w-[300px] min-w-[111px] h-9 px-3 py-[5px] bg-white border border-[#E4E4E4] rounded-md transition-colors hover:bg-[#F9FAFB]"
      >
        <span className="flex items-center gap-9 whitespace-nowrap">
          <span className="text-[14px] font-medium leading-[1.43] tracking-[-0.07px] text-[#6F7173]">시즌 선택</span>
          <span className="text-[16px] font-semibold leading-[1.5] tracking-[-0.08px] text-[#3D3F41]">
            {selected.label}
          </span>
        </span>
        <img
          src={arrowDropdown20Icon}
          alt=""
          className={`size-5 shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {/* 시즌 목록 — 흰 바탕·1px #E4E4E4·둥글기 12px·여백 4px, 줄 높이 36px·여백 8px·둥글기 8px */}
      {open && (
        <div
          role="listbox"
          className="absolute right-0 z-30 flex flex-col w-full p-1 mt-1 bg-white border border-[#E4E4E4] rounded-lg shadow-[0_4px_16px_0_rgba(0,0,0,0.08)] top-full"
        >
          {RUNWAY_SEASONS.map((season) => {
            const active = season.value === selected.value;
            return (
              <button
                key={season.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  setOpen(false);
                  if (active) return;
                  const next = new URLSearchParams(searchParams);
                  next.set("season", season.value);
                  setSearchParams(next);
                  showToast(`${season.label} 시즌으로 바꿨어요`);
                }}
                className={`flex items-center w-full h-9 p-2 text-left rounded-md text-[14px] leading-[1.43] tracking-[-0.07px] transition-colors hover:bg-[rgba(11,14,15,0.05)] active:bg-[rgba(11,14,15,0.08)] ${
                  active ? "font-semibold text-[#242628]" : "font-medium text-[#6F7173]"
                }`}
              >
                {season.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
