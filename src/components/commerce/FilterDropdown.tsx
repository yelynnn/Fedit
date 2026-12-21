import { useEffect, useRef, useState } from "react";
import { Icon } from "@iconify/react";

// 여러 개 고르는 드롭다운(체크박스 목록, 그룹 머리글·개수 표시) — 잡화 트렌드의 아이템 피드·커머스 트렌드가 같이 쓴다
function FilterDropdown({
  label, groups, selected, onToggle, renderLabel, onClear,
}: {
  label: string;
  groups: { name?: string; items: { value: string; count: number }[] }[];
  selected: Set<string>;
  onToggle: (v: string) => void;
  renderLabel?: (v: string) => string;
  onClear?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`flex h-[34px] items-center gap-1.5 rounded-md border px-3 typo-body-sm transition-colors ${
          selected.size ? "border-fill-primary text-tx-strong" : "border-line-alt text-tx-neutral"
        } bg-white hover:bg-fill-bg-strong`}
      >
        {label}
        {selected.size > 0 && (
          <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-fill-primary px-1 typo-body-xs text-white">
            {selected.size}
          </span>
        )}
        <Icon icon={open ? "ph:caret-up" : "ph:caret-down"} className="size-3.5 text-icon-alt" />
      </button>
      {open && (
        <div className="absolute left-0 top-[calc(100%+6px)] z-30 flex max-h-80 min-w-[220px] flex-col overflow-y-auto rounded-lg border border-line-normal-alternative bg-white p-2 [filter:drop-shadow(0_8px_16px_rgba(0,0,0,0.16))]">
          {onClear && selected.size > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="self-end px-2 py-1 typo-body-xs text-tx-alt underline underline-offset-2 hover:text-tx-default"
            >
              선택 해제
            </button>
          )}
          {groups.map((g, gi) => (
            <div key={g.name ?? gi}>
              {g.name && <p className="px-2 pt-2 pb-1 typo-body-xs text-tx-assistive">{g.name}</p>}
              {g.items.map((o) => (
                <label
                  key={o.value}
                  className="flex h-9 cursor-pointer items-center gap-2 rounded-md px-2 typo-body-sm text-text-normal-normal hover:bg-fill-normal-interaction-hover"
                >
                  <input
                    type="checkbox"
                    checked={selected.has(o.value)}
                    onChange={() => onToggle(o.value)}
                    className="size-4 accent-[#242628]"
                  />
                  <span className="flex-1">{renderLabel ? renderLabel(o.value) : o.value}</span>
                  <span className="typo-body-xs text-tx-assistive">{o.count}</span>
                </label>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default FilterDropdown;
