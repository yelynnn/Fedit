import { useRef, useState, useMemo } from "react";
import RunwayContainer from "./RunwayContainer";
import { HScrollFabs } from "@/components/common/HScrollFab";
import { useHScroll } from "@/lib/useHScroll";

interface RunwayBoxProps {
  brands: any[];
  season: string;
}

function formatSeason(season: string): string {
  const year = season.slice(0, 4);
  const code = season.slice(4).toUpperCase();
  if (code === "FW") return `${year} F/W`;
  if (code === "SS") return `${year} S/S`;
  return season;
}

export default function RunwayBox({ brands, season }: RunwayBoxProps) {
  const [activeTab, setActiveTab] = useState(() => brands[0]?.id ?? "");
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  // 룩 이미지 목록 가로 스크롤 FAB
  const lookScroll = useHScroll([activeTab, isDetailOpen]);
  const paletteScroll = useHScroll([activeTab, isDetailOpen]);

  const currentBrandData = useMemo(() => {
    return brands.find((b) => b.id === activeTab) || brands[0];
  }, [activeTab, brands]);

  const handleTabClick = (id: string) => {
    setActiveTab(id);
    setIsDetailOpen(false); // 탭 전환 시 요약 페이지로 초기화

    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  if (!brands || brands.length === 0) return null;

  return (
    <div
      ref={scrollRef}
      className="w-full bg-white rounded-[24px] border border-line-divider scroll-mt-10"
    >
      {/* 상단 탭 내비게이션 */}
      <div className="flex gap-6 mt-4 px-8 border-b border-surface-base bg-white sticky top-0 z-10">
        {brands.map((brand) => (
          <button
            key={brand.id}
            onClick={() => handleTabClick(brand.id)}
            // Tab Item — 16px·600, 선택 #0B0E0F / 기본 #6F7173(피그마 5346-21261)
            className={`py-2 text-[16px] font-semibold leading-[1.5] tracking-[-0.08px] capitalize border-b-2 transition-all ${
              activeTab === brand.id
                ? "border-[#0B0E0F] text-[#0B0E0F]"
                : "border-transparent text-[#6F7173] hover:text-[#3D3F41]"
            }`}
          >
            {brand.name}
          </button>
        ))}
      </div>

      {/* 요약은 피그마처럼 좌우 48px·위아래 24px, 상세는 기존 32px */}
      <div className={isDetailOpen ? "p-8" : "px-12 py-6"}>
        {/* 상세 페이지가 열려있을 때: RunwayContainer만 표시 */}
        {isDetailOpen ? (
          <div className="duration-500 animate-in fade-in">
            {/* 닫기 버튼을 상단에 배치하여 유저가 쉽게 돌아갈 수 있게 함 */}

            <RunwayContainer data={currentBrandData} />
            <div className="flex mb-6">
              <button
                onClick={() => setIsDetailOpen(false)}
                // capsule button — "자세히 보기"와 같은 모양(높이 38px, 1px #E4E4E4, 16px·500 #3D3F41)
                className="mt-6 flex items-center justify-center w-full h-[38px] gap-2 px-3 py-2 bg-white border border-[#E4E4E4] rounded-full text-[16px] font-medium leading-[1.5] tracking-[-0.08px] text-[#3D3F41] transition-colors hover:bg-[rgba(11,14,15,0.05)]"
              >
                간단히 보기
              </button>
            </div>
          </div>
        ) : (
          /* 요약 — 피그마 5908-76896: 위(높이 224px, 간격 36px) 브랜드 요약 286px + 룩 이미지 / 아래 컬러·핵심 포인트 */
          <div className="flex flex-col gap-2 duration-500 animate-in fade-in">
            <div className="flex items-center w-full gap-9 h-[224px]">
              {/* 브랜드 요약 — 폭 286px, 간격 8px */}
              <div className="flex flex-col h-full gap-2 w-[286px] shrink-0">
                {/* 브랜드명(28px·600 #0B0E0F) + 시즌 태그(Tag · grey · sm), 높이 36px·간격 20px */}
                <div className="flex flex-wrap items-center h-9 gap-x-5 gap-y-2">
                  <h2 className="text-[28px] font-semibold leading-[1.36] tracking-[-0.616px] text-[#0B0E0F] whitespace-nowrap">
                    {currentBrandData.name}
                  </h2>
                  <span className="flex items-center justify-center gap-1 px-2 py-1 rounded-sm bg-[rgba(11,14,15,0.08)] text-[12px] font-semibold leading-[1.33] text-[#6F7173] whitespace-nowrap">
                    {formatSeason(season)}
                  </span>
                </div>
                {/* 설명 — 피그마 5908-77502: 14px·400 #3D3F41, 5줄까지 보이고 넘치면 끝에 말줄임(…)
                    전역 p 스타일이 display 를 덮어써 line-clamp 가 안 먹어서 직접 -webkit-box 를 지정한다 */}
                <div className="flex-1 min-h-0">
                  <p
                    className="overflow-hidden text-ellipsis text-[14px] font-normal leading-[1.43] tracking-[-0.07px] text-[#3D3F41] [word-break:break-word]"
                    style={{ display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: 5 }}
                  >
                    {currentBrandData.description}
                  </p>
                </div>
                {/* capsule button — 높이 38px, 여백 8px 12px, 1px #E4E4E4, 알약 모양, 16px·500 #3D3F41 */}
                <button
                  type="button"
                  onClick={() => setIsDetailOpen(true)}
                  className="flex items-center justify-center w-full h-[38px] gap-2 px-3 py-2 bg-white border border-[#E4E4E4] rounded-full text-[16px] font-medium leading-[1.5] tracking-[-0.08px] text-[#3D3F41] shrink-0 transition-colors hover:bg-[rgba(11,14,15,0.05)] active:bg-[rgba(11,14,15,0.08)]"
                >
                  자세히 보기
                </button>
              </div>

              {/* 룩 이미지 — 160px 칸, 간격 20px. 넘치면 좌우 FAB(흰색 페이드 없음) */}
              <div className="group/hscroll relative flex-1 min-w-0 h-full">
                <div ref={lookScroll.ref} className="flex items-start h-full gap-5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {currentBrandData.items?.map((item: any, i: number) => (
                    <div
                      key={i}
                      className="relative flex flex-col items-center gap-3 w-40 shrink-0"
                      onMouseEnter={() => setHoveredIdx(i)}
                      onMouseLeave={() => setHoveredIdx(null)}
                    >
                      {/* Image Button — 높이 168px, 1px #E4E4E4, 둥글기 12px, 호버 시 rgba(0,0,0,0.1) 덮개 */}
                      <div className="relative w-full overflow-hidden border border-[#E4E4E4] h-[168px] rounded-lg bg-[#F9FAFB]">
                        <img src={item.image_url} alt={item.name} className="object-cover w-full h-full" />
                        {/* 툴팁(상세 설명)이 있는 이미지만 호버 시 어둡게 */}
                        {hoveredIdx === i && String(item.detail ?? "").trim() !== "" && <div className="absolute inset-0 bg-[rgba(0,0,0,0.1)]" />}

                        {/* 설명(detail)이 비어 있으면 빈 말풍선을 띄우지 않는다 */}
                        {hoveredIdx === i && String(item.detail ?? "").trim() !== "" && (
                          <div className="absolute z-10 -translate-x-1/2 -translate-y-1/2 top-1/2 left-1/2 w-[150px]">
                            <div className="relative p-2 text-center text-white rounded-lg bg-black/70 backdrop-blur-md text-[12px] font-medium leading-[1.33]">
                              {item.detail}
                            </div>
                          </div>
                        )}
                      </div>
                      {/* 아이템명 — 14px·600 #242628, 가운데, 한 줄 말줄임 */}
                      <p
                        title={item.name}
                        className="w-full truncate text-center text-[14px] font-semibold leading-[1.43] tracking-[-0.07px] text-[#242628]"
                      >
                        {item.name}
                      </p>
                    </div>
                  ))}
                </div>
                {/* FAB — 이미지 박스(168px) 가운데 높이 */}
                <HScrollFabs canLeft={lookScroll.canLeft} canRight={lookScroll.canRight} onScroll={lookScroll.scroll} top="84px" label="룩" />
              </div>
            </div>

            {/* 아래 줄 — 간격 36px, 아래 정렬 */}
            <div className="flex items-end w-full gap-9">
              {/* Color Palette — 폭 286px, 제목·목록 간격 16px, 동그라미 44px(선·그림자 없음) + 14px·500 #242628 */}
              <div className="flex flex-col items-start gap-4 w-[286px] shrink-0">
                <p className="text-[14px] font-semibold leading-[1.43] tracking-[-0.07px] text-[#242628]">
                  Color Palette
                </p>
                <div className="group/hscroll relative w-full">
                <div ref={paletteScroll.ref} className="flex items-center gap-3 overflow-x-auto max-w-full [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {currentBrandData.point_color.map((color: any, i: number) => (
                    <div key={i} className="flex flex-col items-center justify-center gap-1 min-w-[55px] shrink-0">
                      <div className="rounded-full size-11 shrink-0" style={{ backgroundColor: color.hex }} />
                      <span className="text-[14px] font-medium leading-[1.43] tracking-[-0.07px] text-[#242628] whitespace-nowrap">
                        {color.name.split(" ")[0]}
                      </span>
                    </div>
                  ))}
                </div>
                {/* 가로 스크롤 FAB — 동그라미(44px) 가운데 높이 */}
                <HScrollFabs canLeft={paletteScroll.canLeft} canRight={paletteScroll.canRight} onScroll={paletteScroll.scroll} top="22px" label="색상" />
                </div>
              </div>
              {/* 핵심 포인트 — 제목·태그 간격 16px, Tag · blue · lg(#EAF2FE, 여백 2px 6px, 둥글기 4px, 4px 점 + 14px·600 #1A75FF), 간격 20px */}
              <div className="flex flex-col flex-1 min-w-0 gap-4">
                <p className="text-[14px] font-semibold leading-[1.43] tracking-[-0.07px] text-[#242628]">
                  핵심 포인트
                </p>
                <div className="flex flex-wrap items-start gap-5">
                  {currentBrandData.points?.map((p: string, i: number) => (
                    <span
                      key={i}
                      className="flex items-center justify-center gap-1 px-[6px] py-[2px] rounded-sm bg-[#EAF2FE] text-[14px] font-semibold leading-[1.43] tracking-[-0.07px] text-[#1A75FF]"
                    >
                      <span className="size-1 shrink-0 rounded-full bg-[#1A75FF]" />
                      {p}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
