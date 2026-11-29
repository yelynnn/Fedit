import { useState } from "react";
import { Icon } from "@iconify/react";
import vogueIcon from "../../assets/magazine/vogue.png";
import elleIcon from "../../assets/magazine/elle.png";
import wIcon from "../../assets/brand/W.png";
import bazaarIcon from "../../assets/magazine/bazaar.svg";

// 매거진 아이콘 매핑 (소문자 키로 통일)
const MAGAZINE_ICONS: Record<string, string> = {
  vogue: vogueIcon,
  "vogue korea": vogueIcon,
  elle: elleIcon,
  "elle korea": elleIcon,
  w: wIcon,
  "w korea": wIcon,
  "harper's bazaar": bazaarIcon,
  "harper's bazaar korea": bazaarIcon,
  bazaar: bazaarIcon,
};

// 프롭 타입 정의
interface RunwayContainerProps {
  data: {
    brand: string;
    insight: string;
    magazine: Array<{ name: string; magazine_url: string }>;
    point_color: Array<{ name: string; hex: string }>;
    color_insight: string;
    texture: Array<{ image_url: string; name: string; detail: string }>;
    apply_point: string[];
    items: Array<{
      image_url: string | string[];
      name: string;
      detail: string;
    }>;
  };
}

export default function RunwayContainer({ data }: RunwayContainerProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  // 데이터가 없을 경우를 대비한 방어 코드
  if (!data) return null;

  return (
    <div className="bg-white font-sans text-tx-default">
      {/* 헤더 섹션 */}
      <header className="flex items-start justify-between mb-6">
        <div>
          <div className="flex items-center gap-3 mb-1">
            {/* 20px·600 #0B0E0F, 줄높이 140%, 자간 -1.2% */}
            <h1 className="text-[20px] font-semibold leading-[1.4] tracking-[-0.24px] text-[#0B0E0F]">
              {data.brand === "all" ? "" : data.brand} 전반적 분석
            </h1>
            {/* Tag · grey · sm — rgba(11,14,15,0.08), 여백 4px 8px, 둥글기 4px, 12px·600 #6F7173 */}
            <span className="flex items-center justify-center px-2 py-1 rounded-sm bg-[rgba(11,14,15,0.08)] text-[12px] font-semibold leading-[1.33] text-[#6F7173]">
              시즌 분석
            </span>
          </div>
        </div>
        {/* 매거진 로고 — 피그마 5908-75207: 36×36, 간격 4px, 1px #BABCBE, 둥글기 8px */}
        <div className="flex items-start gap-1">
          {data.magazine.map((m, i) => {
            // 소문자로 변환하여 매핑값 확인
            const nameLower = m.name.toLowerCase();
            const iconPath =
              MAGAZINE_ICONS[nameLower] ??
              Object.entries(MAGAZINE_ICONS).find(([key]) =>
                nameLower.startsWith(key),
              )?.[1];

            return (
              <a
                key={i}
                href={m.magazine_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center overflow-hidden bg-white border rounded-md size-9 shrink-0 border-[#BABCBE]"
              >
                {iconPath ? (
                  <img
                    src={iconPath}
                    alt={m.name}
                    className="object-contain w-full h-full"
                  />
                ) : (
                  <span className="text-[10px] font-semibold uppercase text-tx-neutral">
                    {m.name.substring(0, 1)}
                  </span>
                )}
              </a>
            );
          })}
        </div>
      </header>

      {/* 시즌 인사이트 섹션 */}
      <section className="bg-[#FBFAFF] border border-[#F0ECFE] rounded-xl p-5 mb-5">
        <div className="flex items-center gap-1 mb-3">
          <Icon icon="ph:lightbulb-fill" className="text-data-violet w-5 h-5" />
          <span className="text-[16px] font-semibold leading-[1.5] tracking-[-0.08px] text-[#0B0E0F]">시즌 인사이트</span>
        </div>
        <p className="text-[16px] font-semibold leading-[1.5] tracking-[-0.08px] text-[#242628]">
          {data.insight}
        </p>
      </section>

      {/* 분석 그리드 섹션 */}
      <div className="grid grid-cols-2 gap-5 mb-10">
        <div className="border border-line-divider rounded-xl p-4">
          <h3 className="mb-5 text-[16px] font-semibold leading-[1.5] tracking-[-0.08px] text-[#0B0E0F]">대표 포인트 컬러</h3>
          <div className="flex gap-4 mb-6 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {data.point_color.map((color, i) => (
              <div
                key={i}
                className="flex flex-col items-center flex-shrink-0 gap-2"
              >
                <div
                  className="w-12 h-12 border rounded-full border-black/5"
                  style={{ backgroundColor: color.hex }}
                />
                <span className="text-[14px] font-medium leading-[1.43] tracking-[-0.07px] text-[#242628] whitespace-nowrap">
                  {color.name}
                </span>
              </div>
            ))}
          </div>
          <div className="w-full h-[1px] bg-line-alt mb-5" />

          <div className="flex items-center gap-2 rounded-lg">
            <Icon
              icon="prime:arrow-circle-right"
              className="w-10 h-10 text-[#3E7EFF]"
            />
            <span className="text-[16px] font-semibold leading-[1.5] tracking-[-0.08px] text-[#0B0E0F]">
              {data.color_insight}
            </span>
          </div>
        </div>

        {/* 주요 소재 & 텍스쳐 */}
        <div className="border border-line-divider rounded-xl p-4">
          <h3 className="mb-3 text-[16px] font-semibold leading-[1.5] tracking-[-0.08px] text-[#0B0E0F]">주요 소재 & 텍스쳐</h3>
          <div className="flex gap-4 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {data.texture.map((t, i) => (
              <div key={i} className="flex flex-col items-center gap-2 w-30 ">
                <div className="flex items-center justify-center h-9">
                  {/* Tag · blue · lg — #EAF2FE, 여백 2px 6px, 둥글기 4px, 14px·600 #1A75FF */}
                  <span className="w-fit px-[6px] py-[2px] rounded-sm bg-[#EAF2FE] text-center text-[14px] font-semibold leading-[1.43] tracking-[-0.07px] text-[#1A75FF]">
                    {t.name}
                  </span>
                </div>
                <img
                  src={t.image_url}
                  className="object-cover bg-gray-100 rounded-lg h-25 w-25 aspect-square"
                  alt={t.name}
                />
                <span className="text-center break-keep text-[14px] font-semibold leading-[1.43] tracking-[-0.07px] text-[#242628]">
                  {t.detail}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 실무 적용 포인트 */}
      <section className="mb-5">
        <h3 className="mb-3 text-[16px] font-semibold leading-[1.5] tracking-[-0.08px] text-[#0B0E0F]">실무 적용 포인트</h3>
        <div className="flex flex-col border border-line-divider rounded-xl px-3 bg-white">
          {data.apply_point.map((point, i) => (
            <div
              key={i}
              className="flex items-center gap-4 py-3 border-b border-surface-base last:border-none"
            >
              <Icon
                icon="ph:check-bold"
                className="text-tx-alt w-4 h-4 flex-shrink-0"
              />
              <span className="text-[16px] font-medium leading-[1.5] tracking-[-0.08px] text-[#0B0E0F]">
                {point}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* 주요 아이템 & 디테일 (호버 기능 포함) */}
      <section>
        <h3 className="mb-3 text-[16px] font-semibold leading-[1.5] tracking-[-0.08px] text-[#0B0E0F]">주요 아이템 & 디테일</h3>
        <div className="grid grid-cols-6 gap-5">
          {data.items
            .flatMap((item) =>
              (Array.isArray(item.image_url)
                ? item.image_url
                : [item.image_url]
              ).map((url) => ({
                ...item,
                image_url: url,
              })),
            )
            .map((item, i) => (
              <div
                key={i}
                className="relative flex flex-col gap-3 group"
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                <div className="relative overflow-visible">
                  <img
                    src={item.image_url}
                    className="w-full aspect-[3/4] object-cover rounded-xl bg-gray-100 transition-transform duration-300 group-hover:brightness-90"
                    alt={item.name}
                  />

                  {/* 설명(detail)이 비어 있으면 빈 말풍선을 띄우지 않는다 */}
                  {hoveredIdx === i && String(item.detail ?? "").trim() !== "" && (
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[180px]">
                      <div className="relative p-2 text-center text-white rounded-lg bg-black/70 backdrop-blur-md shadow-xl text-[12px] font-medium leading-[1.33]">
                        {item.detail}
                        <div className="absolute w-2 h-2 rotate-45 -translate-x-1/2 -bottom-1 left-1/2 bg-black/70" />
                      </div>
                    </div>
                  )}
                </div>
                <p className="text-center line-clamp-2 text-[14px] font-semibold leading-[1.43] tracking-[-0.07px] text-[#242628]">
                  {item.name}
                </p>
              </div>
            ))}
        </div>
      </section>
    </div>
  );
}
