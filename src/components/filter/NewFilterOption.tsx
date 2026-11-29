import type { FilterTitle } from "@/types/Filter";
import FilterChip from "./FilterChip";
import arrowRightIcon from "@/assets/etc/arrowRightIcon.svg";

type Props = FilterTitle & {
  onOpen?: (section: string) => void;
};

// 필터 항목 — 선택 전엔 제목 + 둥근 화살표 버튼만, 선택하면 흰 배경에 칩 목록(간격 8px·12px)
function NewFilterOption({ filterName, filterList, onOpen }: Props) {
  const isSelected = filterList.length > 0;
  return (
    <div
      className={`flex flex-col w-full h-fit shrink-0 gap-1 p-2 ${isSelected ? "bg-white" : ""}`}
    >
      <div className="flex items-center justify-between w-full">
        <p className="text-sm font-semibold leading-[1.43] tracking-[-0.07px] text-tx-neutral">
          {filterName}
        </p>
        <button
          type="button"
          aria-label={`${filterName} 선택`}
          onClick={() => onOpen?.(filterName)}
          className="flex size-7 shrink-0 items-center justify-center rounded-full border border-line-alt bg-white p-1 transition-colors hover:bg-surface-base"
        >
          <img src={arrowRightIcon} alt="" className="size-5 shrink-0" />
        </button>
      </div>
      {isSelected && (
        <div className="flex flex-wrap gap-x-3 gap-y-2 w-full">
          {filterList.map((filter) => (
            <FilterChip key={filter} filter={filter} />
          ))}
        </div>
      )}
    </div>
  );
}

export default NewFilterOption;
