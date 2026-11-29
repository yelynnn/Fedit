import { useState, useEffect } from "react";
import cancel28Icon from "@/assets/etc/cancel28Icon.svg";
import forwardMedia20Icon from "@/assets/etc/forwardMedia20Icon.svg";
import FilterTabs from "./FilterModalTab";
import FilterCheckList from "./FilterCheckList";
import { useFilterStore } from "@/stores/FilterStore";

const TAB_LABELS = ["성별", "유형", "색상", "디테일", "패턴", "무드", "계절감"];

type Props = { onClose: () => void; initialTab?: string };

export default function SideFilterModal({ onClose, initialTab }: Props) {
  const [active, setActive] = useState<string>(initialTab ?? "성별");

  useEffect(() => {
    if (initialTab) setActive(initialTab);
  }, [initialTab]);
  const { resetFilter } = useFilterStore((state) => state);

  return (
    <section className="flex flex-col justify-between w-full h-full">
      <div className="flex flex-col flex-1 min-h-0 gap-4">
      {/* 제목 줄 — 좌우 20px, 20px·600·140%·-0.24px #0B0E0F. 닫기 40px(호버 0.05·누름 0.08, 둥글기 8px) */}
      <div className="flex items-center justify-between px-5">
        <h2 className="text-xl font-semibold leading-[1.4] tracking-[-0.24px] text-[#0B0E0F]">필터</h2>
        <button
          onClick={onClose}
          aria-label="닫기"
          className="flex items-center justify-center p-2 rounded-md size-10 hover:bg-[rgba(11,14,15,0.05)] active:bg-[rgba(11,14,15,0.08)]"
        >
          <img src={cancel28Icon} alt="" className="size-7 shrink-0" />
        </button>
      </div>

      <FilterTabs tabs={TAB_LABELS} active={active} onChange={setActive} />

      <div className="flex-1 min-h-0 px-5 overflow-y-auto">
        {active === "성별" && <FilterCheckList title="성별" />}
        {active === "유형" && <FilterCheckList title="유형" />}
        {active === "색상" && <FilterCheckList title="색상" />}
        {active === "디테일" && <FilterCheckList title="디테일" />}
        {active === "패턴" && <FilterCheckList title="패턴" />}
        {active === "무드" && <FilterCheckList title="무드" />}
        {active === "계절감" && <FilterCheckList title="계절감" />}
      </div>
      </div>

      {/* 하단 버튼 — 좌우 20px, 간격 4px. 주 버튼 46px #242628 16px·600 흰색, 보조 버튼 46px 아이콘 20px + #56585A */}
      <div className="flex flex-col items-center w-full gap-1 px-5 pt-2 bg-white">
        <button
          onClick={onClose}
          className="flex items-center justify-center w-full gap-1 px-3 py-2 text-base font-semibold leading-[1.5] tracking-[-0.08px] text-white rounded-md h-[46px] bg-fill-primary"
        >
          {/* 피그마 9534-79339 버튼 문구 */}
          확인
        </button>
        <button
          className="flex items-center justify-center w-full gap-1 px-3 py-2 h-[46px] text-base font-semibold leading-[1.5] tracking-[-0.08px] text-[#56585A]"
          onClick={() => resetFilter()}
        >
          <img src={forwardMedia20Icon} alt="" className="size-5 shrink-0" />
          선택 초기화하기
        </button>
      </div>
    </section>
  );
}
