import { useFilterStore } from "@/stores/FilterStore";
import FilterChip from "./FilterChip";
import forwardMedia18Icon from "@/assets/etc/forwardMedia18Icon.svg";

type Props = {
  tabs: string[];
  active: string;
  onChange: (name: string) => void;
};

// 필터 모달 탭 + 선택된 칩 줄 (피그마 '세부 필터')
export default function FilterTabs({ tabs, active, onChange }: Props) {
  const { resetFilter, filterList } = useFilterStore((state) => state);
  return (
    <div className="flex flex-col w-full">
      {/* 탭 — 좌우 20px, 간격 24px, 16px·600. 선택 #0B0E0F + 아래 2px #3D3F41, 나머지 #6F7173 */}
      <div className="flex items-center gap-6 px-5">
        {tabs.map((label) => {
          const isActive = label === active;
          return (
            <button
              key={label}
              onClick={() => onChange(label)}
              className={[
                "flex shrink-0 items-center justify-center gap-1 pb-2 text-base font-semibold leading-[1.5] tracking-[-0.08px] whitespace-nowrap transition-colors",
                isActive
                  ? "border-b-2 border-tx-neutral text-[#0B0E0F]"
                  : "border-b-2 border-transparent text-tx-alt",
              ].join(" ")}
            >
              {label}
            </button>
          );
        })}
      </div>
      {/* 선택된 칩 줄 — #F9FAFB, 위아래 테두리 #E4E4E4, 여백 16/8px, 칩 간격 12px */}
      <section className="flex items-center justify-between w-full gap-3 px-4 py-2 border-y border-line-alt bg-fill-bg-strong">
        <div className="flex min-h-7 min-w-0 flex-1 items-center gap-3 overflow-x-auto flex-nowrap [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {filterList.map((filter) => (
            <div key={filter} className="shrink-0">
              <FilterChip filter={filter} tone="normal" />
            </div>
          ))}
        </div>
        {/* 초기화 — 12px·500 #242628 + 18px 아이콘, 간격 4px */}
        <button
          type="button"
          onClick={() => resetFilter()}
          className="flex h-[18px] shrink-0 items-center gap-1 rounded-full"
        >
          <span className="text-xs font-medium leading-[1.33] text-tx-default">초기화</span>
          <img src={forwardMedia18Icon} alt="" className="size-[18px] shrink-0" />
        </button>
      </section>
    </div>
  );
}
