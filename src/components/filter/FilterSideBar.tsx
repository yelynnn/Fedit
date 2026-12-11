import { useEffect, useState } from "react";
import { tenant, DEFAULT_MIN_FILTER_YEAR } from "@/lib/tenant";
import { useFilterStore } from "@/stores/FilterStore";
import arrowDown24Icon from "@/assets/etc/arrowDown24Icon.svg";
import resetIcon from "@/assets/etc/resetIcon.svg";
import NewFilterOption from "./NewFilterOption";
import useFilteredData from "@/lib/filteredData";
import { GetSeasonList } from "@/apis/AnalysisAPI";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// 연도·시즌 선택칸 — 피그마 5332-23540: 높이 34px, 흰 배경, 여백 8px(사방), 간격 4px, 가운데 정렬,
// 14px·600 #3D3F41, 화살표 24px(기본 화살표는 숨김)
const SELECT_TRIGGER =
  "flex-1 min-w-0 h-[34px] justify-center gap-1 rounded-none bg-white border-none p-2 typo-title-sm text-tx-neutral shadow-none focus:ring-0 data-[placeholder]:text-tx-neutral [&>svg]:hidden [&>span]:line-clamp-1";

// 연도 필터에 보여 줄 가장 이른 연도 — 고객사 설정이 있으면 그 값
const MIN_FILTER_YEAR = tenant.minFilterYear ?? DEFAULT_MIN_FILTER_YEAR;

function FilterSideBar({ onOpenFilter }: { onOpenFilter?: (tab: string) => void }) {
  const {
    resetFilter,
    selectedYear,
    selectedSeason,
    setSelectedYear,
    setSelectedSeason,
    resetSeason,
  } = useFilterStore();
  const data = useFilteredData();

  // /menu/season은 "23FW", "25SS"처럼 "YY" + "SS"/"FW" 시즌 코드를 준다.
  // 연도 선택지는 앞 2자리(YY)만 뽑아 "20YY"로 복원하고 중복 제거,
  // 최신 연도가 위로 오도록 내림차순 정렬한다.
  // 선택지는 MIN_FILTER_YEAR ~ 올해만 보여 준다. 오래된 시즌(01~19)은 상품이 거의 없고,
  // 내년 시즌 코드(예: 27SS 선판매)는 아직 고를 이유가 없어서 뺀다(2026-11-17).
  const [years, setYears] = useState<string[]>([]);
  useEffect(() => {
    let ignore = false;
    GetSeasonList().then((seasons) => {
      if (ignore) return;
      const thisYear = new Date().getFullYear();
      const uniqueYears = Array.from(
        new Set(seasons.map((s) => `20${s.slice(0, 2)}`)),
      )
        .filter((y) => Number(y) >= MIN_FILTER_YEAR && Number(y) <= thisYear)
        .sort((a, b) => Number(b) - Number(a));
      setYears(uniqueYears);
    });
    return () => {
      ignore = true;
    };
  }, []);

  return (
    <aside
      data-tour="filter-panel"
      // 패널 — 너비 210px, #F9FAFB, 테두리 #E4E4E4, 둥글기 12px, 여백 8px, 간격 12px
      className="flex flex-col gap-3 w-[210px] h-fit max-h-full min-h-0 p-2 bg-fill-bg-strong border border-line-alt rounded-lg"
    >
      {/* 연도·시즌 — 높이 34px 흰 칸 두 개, 간격 4px, 위쪽 모서리만 둥글게 */}
      <div className="flex w-full gap-1 overflow-hidden rounded-t-lg shrink-0">
        <Select
          value={selectedYear}
          onValueChange={(v) => setSelectedYear(v === "all" ? "" : v)}
        >
          <SelectTrigger className={SELECT_TRIGGER}>
            <SelectValue placeholder="년도" />
            <img src={arrowDown24Icon} alt="" className="size-6 shrink-0" />
          </SelectTrigger>
          <SelectContent className="rounded-xl border-line-divider">
            <SelectItem value="all">전체</SelectItem>
            {years.map((year) => (
              <SelectItem key={year} value={year}>
                {year}년
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={selectedSeason}
          onValueChange={(v) => setSelectedSeason(v === "all" ? "" : v)}
        >
          <SelectTrigger className={SELECT_TRIGGER}>
            <SelectValue placeholder="시즌" />
            <img src={arrowDown24Icon} alt="" className="size-6 shrink-0" />
          </SelectTrigger>
          <SelectContent className="rounded-xl border-line-divider">
            <SelectItem value="all">전체</SelectItem>
            <SelectItem value="SS">SS</SelectItem>
            <SelectItem value="FW">FW</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* 필터 항목 — 선택이 많아 길어지면 이 영역만 스크롤하고, 연도·시즌과 초기화 버튼은 늘 보인다 */}
      <div className="flex flex-col flex-1 min-h-0 gap-4 overflow-y-auto [scrollbar-width:thin]">
        <NewFilterOption
          filterName="성별"
          filterList={data.selectedGenders}
          onOpen={onOpenFilter}
        />
        <NewFilterOption
          filterName="유형"
          filterList={data.selectedCategories}
          onOpen={onOpenFilter}
        />
        <NewFilterOption
          filterName="색상"
          filterList={data.selectedColors}
          onOpen={onOpenFilter}
        />
        <NewFilterOption
          filterName="디테일"
          filterList={data.selectedDetails}
          onOpen={onOpenFilter}
        />
        <NewFilterOption
          filterName="패턴"
          filterList={data.selectedPatterns}
          onOpen={onOpenFilter}
        />
        <NewFilterOption
          filterName="무드"
          filterList={data.selectedMoods}
          onOpen={onOpenFilter}
        />
        {/* 계절감(봄·여름·가을·겨울) — 위 "시즌"(26SS 등 연도+시즌)과 다른 항목 */}
        <NewFilterOption
          filterName="계절감"
          filterList={data.selectedSeasonFeels}
          onOpen={onOpenFilter}
        />
      </div>

      <button
        onClick={() => {
          resetFilter();
          resetSeason();
        }}
        className="flex shrink-0 items-center justify-center gap-[6px] w-full h-[34px] px-2 py-1 bg-white rounded-md border border-line-alt text-tx-neutral typo-body-sm hover:bg-gray-50 active:scale-95 transition-all"
      >
        <img src={resetIcon} alt="" className="size-5 shrink-0" />
        <span>초기화</span>
      </button>
    </aside>
  );
}

export default FilterSideBar;
