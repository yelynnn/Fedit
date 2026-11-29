import type { FilterChipProps } from "../../types/Filter";
import { useFilterStore } from "../../stores/FilterStore";
import cancelSmallIcon from "@/assets/etc/cancelSmallIcon.svg";

// 선택된 필터 칩 — #F7FBFF, 테두리 #F6F8FA, 둥글기 4px, 여백 8/4px, 14px·600 #3D3F41
function FilterChip({
  filter,
  tone = "neutral",
}: FilterChipProps & { tone?: "neutral" | "normal" }) {
  const { removeFilter } = useFilterStore((state) => state);

  return (
    <div className="flex items-center justify-center gap-2 overflow-hidden rounded-sm border border-[#F6F8FA] bg-[#F7FBFF] px-2 py-1">
      {/* 왼쪽 필터 패널은 #3D3F41, 필터 모달 안은 #242628(Text/Normal/Normal) */}
      <span className={`text-sm font-semibold leading-[1.43] tracking-[-0.07px] whitespace-nowrap ${tone === "normal" ? "text-tx-default" : "text-tx-neutral"}`}>
        {filter}
      </span>
      <button
        type="button"
        aria-label={`${filter} 빼기`}
        onClick={() => removeFilter(filter)}
        className="flex shrink-0 items-center rounded-sm bg-[rgba(11,14,15,0.05)] hover:bg-[rgba(11,14,15,0.08)]"
      >
        <img src={cancelSmallIcon} alt="" className="size-[18px]" />
      </button>
    </div>
  );
}

export default FilterChip;
