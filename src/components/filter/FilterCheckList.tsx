import checkboxBlankIcon from "@/assets/etc/checkboxBlankIcon.svg";
import checkboxCheckedIcon from "@/assets/etc/checkboxCheckedIcon.svg";
import check16WhiteIcon from "@/assets/etc/check16WhiteIcon.svg";
import check16DarkIcon from "@/assets/etc/check16DarkIcon.svg";
import { useState, useEffect } from "react";
import { useFilterStore } from "@/stores/FilterStore";
import { GenderCategories, ColorCategories } from "@/data/FilterCategories";
import {
  GetPatternList,
  GetDetailList,
  GetMoodList,
  GetSeasonFeelList,
} from "@/apis/AnalysisAPI";
import TypeFilterPanel from "./TypeFilterPanel";

// 밝은 색 위에는 진한 체크, 어두운 색 위에는 흰 체크
const isLightColor = (hex: string) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return true;
  const n = parseInt(m[1], 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.7;
};

// Check Menu(md) — 체크박스 24px + 16px·500 글자, 간격 8px. 선택 시 글자 #0B0E0F, 아니면 #3D3F41
function CheckMenu({
  label,
  checked,
  onToggle,
}: {
  label: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="flex items-center gap-2 text-left cursor-pointer"
    >
      <img
        src={checked ? checkboxCheckedIcon : checkboxBlankIcon}
        alt=""
        className="size-6 shrink-0"
      />
      <span
        className={`text-base font-medium leading-[1.5] tracking-[-0.08px] ${checked ? "text-[#0B0E0F]" : "text-tx-neutral"}`}
      >
        {label}
      </span>
    </button>
  );
}

type Props = {
  title: "성별" | "유형" | "색상" | "디테일" | "패턴" | "무드" | "계절감";
};

export default function FilterCheckList({ title }: Props) {
  const { filterList, addFilter, removeFilter } = useFilterStore((s) => s);
  const [patternList, setPatternList] = useState<string[]>([]);
  const [detailList, setDetailList] = useState<string[]>([]);
  const [moodList, setMoodList] = useState<string[]>([]);
  const [seasonFeelList, setSeasonFeelList] = useState<string[]>([]);

  useEffect(() => {
    if (title === "패턴") GetPatternList().then(setPatternList);
    if (title === "디테일") GetDetailList().then(setDetailList);
    if (title === "무드") GetMoodList().then(setMoodList);
    if (title === "계절감") GetSeasonFeelList().then(setSeasonFeelList);
  }, [title]);

  const toggle = (value: string) => {
    if (filterList.includes(value)) removeFilter(value);
    else addFilter(value);
  };

  // 두 열 배치 — 피그마처럼 왼쪽 열을 위에서부터 먼저 채운다(왼쪽 열 234px, 세로 간격 16px)
  const gridCls = "grid grid-flow-col grid-cols-[234px_1fr] gap-y-4";
  const rowsFor = (n: number) => ({
    gridTemplateRows: `repeat(${Math.max(1, Math.ceil(n / 2))}, auto)`,
  });

  if (title === "성별") {
    return (
      <ul className={gridCls} style={rowsFor(GenderCategories.length)}>
        {GenderCategories.map((g) => (
          <li key={g}>
            <CheckMenu
              label={g}
              checked={filterList.includes(g)}
              onToggle={() => toggle(g)}
            />
          </li>
        ))}
      </ul>
    );
  }

  if (title === "유형") {
    return <TypeFilterPanel />;
  }

  if (title === "색상") {
    return (
      <ul className={gridCls} style={rowsFor(ColorCategories.length)}>
        {ColorCategories.map((c) => {
          const checked = filterList.includes(c.label);
          return (
            <li key={c.label}>
              {/* Check Menu(색상) — 24px 원, 테두리 #E4E4E4, 선택 시 가운데 16px 체크 */}
              <button
                type="button"
                onClick={() => toggle(c.label)}
                className="flex items-center gap-2 text-left cursor-pointer"
              >
                <span
                  className="relative shrink-0 overflow-hidden border rounded-full size-6 border-line-alt"
                  style={
                    c.value === "rainbow"
                      ? { background: "linear-gradient(180deg, #FF0000, #FF7F00, #FFFF00, #00CC44, #2563EB, #8B00FF)" }
                      : { backgroundColor: c.value }
                  }
                >
                  {checked && (
                    <img
                      src={c.value !== "rainbow" && isLightColor(c.value) ? check16DarkIcon : check16WhiteIcon}
                      alt=""
                      className="absolute left-[3px] top-[3px] size-4"
                    />
                  )}
                </span>
                <span
                  className={`text-base font-medium leading-[1.5] tracking-[-0.08px] ${checked ? "text-[#0B0E0F]" : "text-tx-neutral"}`}
                >
                  {c.label}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    );
  }

  // 디테일·패턴·무드·계절감은 메뉴 API에서 받은 순서 그대로 체크 목록으로 보여준다
  const apiData =
    title === "디테일"
      ? detailList
      : title === "무드"
        ? moodList
        : title === "계절감"
          ? seasonFeelList
          : patternList;
  return (
    <ul className={gridCls} style={rowsFor(apiData.length)}>
      {apiData.map((v) => (
        <li key={v}>
          <CheckMenu
            label={v}
            checked={filterList.includes(v)}
            onToggle={() => toggle(v)}
          />
        </li>
      ))}
    </ul>
  );
}
