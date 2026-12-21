import arrowDown24Icon from "@/assets/etc/arrowDown24Icon.svg";
import TypeBarChart from "./TypeBarChart";
import { TYPE_COLORS } from "@/lib/typeColors";
import type { BrandTypeBlock, TypeRow } from "@/types/Filter";
import React from "react";
import KeyWordBox from "./KeyWordBox";

type Props = {
  block: BrandTypeBlock;
};

const COLORS = TYPE_COLORS;

function formatRatio(r?: string | number) {
  if (r === undefined || r === null) return "0%";
  if (typeof r === "number") return `${Math.round(r * 100)}%`;
  return r.includes("%") ? r : `${r}%`;
}

function NewTypeBox({ block }: Props) {
  const [openMap, setOpenMap] = React.useState<Record<string, boolean>>({});

  const toggleRow = (key: string) =>
    setOpenMap((m) => ({ ...m, [key]: !m[key] }));

  const rows = block.rows ?? [];

  // 폭은 부모 그리드 칸에 맞춘다(유형 분석 그리드가 화면 폭에 맞춰 칸 수를 정한다)
  return (
    // 피그마 7262-72409 — 머리·막대(간격 12) / 표(간격 24)
    <div className="flex h-fit w-full min-w-0 flex-col gap-6">
      <div className="flex w-full flex-col gap-3">
        {/* 브랜드 16px 600 #0B0E0F | 16px 세로선 | 합계 16px 600 #0B0E0F + '전체 합계' 12px 600 #242628 */}
        <div className="flex w-full items-center gap-3">
          <p className="min-w-0 truncate typo-title-md text-text-normal-strong">
            {block.brand}
          </p>
          <span className="h-4 w-px shrink-0 bg-fill-normal-interaction-inactive" />
          <div className="flex shrink-0 items-center gap-2 whitespace-nowrap font-semibold">
            <span className="typo-title-md text-text-normal-strong">
              {block.total?.toLocaleString?.() ?? block.total}
            </span>
            <span className="typo-title-xs text-text-normal-normal">전체 합계</span>
          </div>
        </div>
        <TypeBarChart data={block.rows} />
      </div>
      {/* 표 — 바깥 테두리·둥글기 없음. 머리: #F9FAFB·위아래 1px #E4E4E4·좌우 20 위아래 8, 12px 600 #3D3F41 */}
      <section className="w-full overflow-hidden bg-white">
        <div className="flex items-center justify-between border-y border-line-normal-alternative bg-fill-normal-strong px-5 py-2 typo-title-xs text-text-normal-neutral">
          <span className="flex-1">카테고리</span>
          <span className="flex-1">합계(SKU)</span>
          <span className="w-[56px] shrink-0 text-left">비중</span>
          <span className="w-[22px] shrink-0" />
        </div>
        {/* 유형분석 Item — 피그마 1081-12896 */}
        <div>
          {rows.map((row: TypeRow, idx) => {
            const color = COLORS[idx % COLORS.length];
            const opened = !!openMap[row.category];
            const expandable = row.category !== "전체";

            return (
              <div key={row.category}>
                {/* 행 — 흰 바탕·아래 1px #E4E4E4·좌우 20 위아래 12, 14px 600
                    색 칩 12(흰 테두리 2) + 카테고리 #242628(간격 8) / SKU #242628 / 비중 #3D3F41 + 화살표 22(간격 12) */}
                <div
                  role={expandable ? "button" : undefined}
                  tabIndex={expandable ? 0 : undefined}
                  aria-expanded={expandable ? opened : undefined}
                  onClick={expandable ? () => toggleRow(row.category) : undefined}
                  onKeyDown={
                    expandable
                      ? (e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            toggleRow(row.category);
                          }
                        }
                      : undefined
                  }
                  className={`flex items-center justify-between border-b border-line-normal-alternative bg-white px-5 py-3 typo-title-sm ${
                    expandable ? "cursor-pointer" : ""
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <span
                      className="size-3 shrink-0 rounded-full border-2 border-white"
                      style={{ backgroundColor: color }}
                    />
                    <span className="min-w-0 flex-1 truncate text-text-normal-normal" title={row.category}>
                      {row.category}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1 text-text-normal-normal">
                    {row.count?.toLocaleString?.() ?? row.count}
                  </div>
                  {/* 머리줄과 같은 칸 — 비중 56(왼쪽 정렬) + 화살표 22. 숫자 길이(9% / 24%)와 상관없이 열이 맞는다 */}
                  <div className="flex shrink-0 items-center">
                    <span className="w-[56px] shrink-0 whitespace-nowrap text-left text-text-normal-neutral">
                      {formatRatio(row.ratio)}
                    </span>
                    {expandable ? (
                      <img
                        src={arrowDown24Icon}
                        alt=""
                        className={`size-[22px] shrink-0 transition-transform duration-200 ${opened ? "rotate-180" : ""}`}
                      />
                    ) : (
                      <span className="size-[22px] shrink-0" />
                    )}
                  </div>
                </div>

                {opened && (
                  <KeyWordBox
                    fit={row.fit}
                    material={row.material}
                    etc={row.etc}
                  />
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export default NewTypeBox;
