import { useEffect, useRef, useState } from "react";
import { Icon } from "@iconify/react";
import vogueIcon from "../../assets/magazine/vogue.png";
import elleIcon from "../../assets/magazine/elle.png";
import wIcon from "../../assets/brand/W.png";
import bazaarIcon from "../../assets/magazine/bazaar.svg";
import arrowCircleRight24Icon from "@/assets/etc/arrowCircleRight24Icon.svg";
import check20GrayIcon from "@/assets/etc/check20GrayIcon.svg";
import kebab28Icon from "@/assets/etc/kebab28Icon.svg";
import { HScrollFabs } from "@/components/common/HScrollFab";
import { useHScroll } from "@/lib/useHScroll";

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

const magazineIconOf = (name: string) => {
  const nameLower = name.toLowerCase();
  return (
    MAGAZINE_ICONS[nameLower] ??
    Object.entries(MAGAZINE_ICONS).find(([key]) => nameLower.startsWith(key))?.[1]
  );
};

const MAG_BOX =
  "relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-md border border-[#BABCBE] bg-white";
const MAG_VISIBLE = 4;

function MagazineStack({ magazines }: { magazines: Array<{ name: string; magazine_url: string }> }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const shown = magazines.slice(0, MAG_VISIBLE);
  const rest = magazines.slice(MAG_VISIBLE);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  if (magazines.length === 0) return null;

  return (
    <div ref={rootRef} className="relative flex h-9 shrink-0 items-start pr-[10px]">
      {shown.map((m, i) => {
        const icon = magazineIconOf(m.name);
        return (
          <a
            key={i}
            href={m.magazine_url}
            target="_blank"
            rel="noopener noreferrer"
            title={m.name}
            aria-label={m.name}
            className={`${MAG_BOX} -mr-[10px] transition-transform hover:z-10 hover:-translate-y-0.5`}
            style={{ zIndex: i }}
          >
            {icon ? (
              <img src={icon} alt="" className="size-full object-cover" />
            ) : (
              <span className="text-[12px] font-semibold uppercase text-[#3D3F41]">{m.name.substring(0, 1)}</span>
            )}
          </a>
        );
      })}
      {rest.length > 0 && (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={`매거진 ${rest.length}개 더 보기`}
          aria-expanded={open}
          className={`${MAG_BOX} -mr-[10px] w-auto bg-white p-1`}
          style={{ zIndex: shown.length }}
        >
          <span className="absolute inset-0 bg-[rgba(11,14,15,0.05)]" />
          <img src={kebab28Icon} alt="" className="relative size-7 rotate-90" />
        </button>
      )}
      {open && rest.length > 0 && (
        <div className="absolute right-0 top-[calc(100%+8px)] z-30 flex w-[220px] flex-col rounded-lg border border-[#E4E4E4] bg-white p-1 shadow-[0_8px_32px_0_rgba(0,0,0,0.16)]">
          {rest.map((m, i) => {
            const icon = magazineIconOf(m.name);
            return (
              <a
                key={i}
                href={m.magazine_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-9 items-center gap-2 rounded-md p-2 text-[14px] font-medium leading-[1.43] tracking-[-0.07px] text-[#242628] hover:bg-[rgba(11,14,15,0.05)]"
              >
                <span className="flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-sm border border-[#BABCBE] bg-white">
                  {icon ? (
                    <img src={icon} alt="" className="size-full object-cover" />
                  ) : (
                    <span className="text-[10px] font-semibold uppercase">{m.name.substring(0, 1)}</span>
                  )}
                </span>
                <span className="truncate">{m.name}</span>
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}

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

  // 대표 포인트 컬러 — 가로로 넘칠 때만 좌우 FAB 를 띄운다
  const colorScroll = useHScroll([data?.point_color]);
  const textureScroll = useHScroll([data?.texture]);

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
        {/* 매거진 로고 — 피그마 5908-74656: 36×36 겹쳐 쌓기(-10px), 1px #BABCBE·둥글기 8 (그림자 없음)
            4개까지 보이고, 더 있으면 마지막에 더보기(가로 케밥 28, 바탕 rgba(11,14,15,0.05)) → 나머지 목록 */}
        <MagazineStack magazines={data.magazine} />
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
        <div className="group/hscroll border border-line-divider rounded-xl p-4">
          <h3 className="mb-5 text-[16px] font-semibold leading-[1.5] tracking-[-0.08px] text-[#0B0E0F]">대표 포인트 컬러</h3>
          <div className="relative mb-6">
          <div
            ref={colorScroll.ref}
            className="flex gap-4 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          >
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
          {/* 가로 스크롤 FAB — 원형 스와치(48px) 가운데 높이 */}
          <HScrollFabs canLeft={colorScroll.canLeft} canRight={colorScroll.canRight} onScroll={colorScroll.scroll} top="24px" label="색상" />
          </div>
          <div className="w-full h-[1px] bg-line-alt mb-5" />

          {/* 피그마 5908-74843 — arrow_circle_right 24(#1A75FF) + 16px 600 #0B0E0F, 간격 8, 위 정렬 */}
          <div className="flex items-start gap-2">
            <img src={arrowCircleRight24Icon} alt="" className="size-6 shrink-0" />
            <span className="min-w-0 flex-1 text-[16px] font-semibold leading-[1.5] tracking-[-0.08px] text-[#0B0E0F] [word-break:keep-all]">
              {data.color_insight}
            </span>
          </div>
        </div>

        {/* 주요 소재 & 텍스쳐 */}
        <div className="group/hscroll border border-line-divider rounded-xl p-4">
          <h3 className="mb-3 text-[16px] font-semibold leading-[1.5] tracking-[-0.08px] text-[#0B0E0F]">주요 소재 & 텍스쳐</h3>
          {/* 피그마 5908-74850 — 항목 사이 24·위 정렬, 항목 안 간격 8·왼쪽 정렬
              Tag · blue · lg(#EAF2FE·2px 6px·둥글기 4·14px 600 #1A75FF) / 이미지 88·1px #E4E4E4·둥글기 12 / 이름 14px 600 #242628 (줄바꿈해서 전부 보임) */}
          <div className="relative">
          <div ref={textureScroll.ref} className="flex items-start gap-6 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {data.texture.map((t, i) => (
              <div key={i} className="flex min-w-[88px] max-w-[160px] shrink-0 flex-col items-start gap-2">
                <span className="flex max-w-full items-center justify-center gap-1 rounded-sm bg-[#EAF2FE] px-[6px] py-[2px] text-[14px] font-semibold leading-[1.43] tracking-[-0.07px] text-[#1A75FF] whitespace-nowrap">
                  <span className="truncate">{t.name}</span>
                </span>
                <img
                  src={t.image_url}
                  className="size-[88px] shrink-0 rounded-lg border border-[#E4E4E4] bg-[#F9FAFB] object-cover"
                  alt={t.name}
                />
                <span className="w-full break-keep text-[14px] font-semibold leading-[1.43] tracking-[-0.07px] text-[#242628]">
                  {t.detail}
                </span>
              </div>
            ))}
          </div>
          {/* 가로 스크롤 FAB — 이미지(88px) 가운데 높이(태그 24 + 간격 8 + 44) */}
          <HScrollFabs canLeft={textureScroll.canLeft} canRight={textureScroll.canRight} onScroll={textureScroll.scroll} top="76px" label="소재" />
          </div>
        </div>
      </div>

      {/* 실무 적용 포인트 */}
      {/* 실무 적용 포인트 — 피그마 5908-74883: 제목 16px 600 #242628, 간격 12
          표: 흰 바탕·1px #E4E4E4·둥글기 12 / 행: 안쪽 12·간격 12·아래 구분선 1px #E4E4E4, 체크 20(#6F7173) + 16px 500 #0B0E0F */}
      <section className="mb-5 flex flex-col gap-3">
        <h3 className="text-[16px] font-semibold leading-[1.5] tracking-[-0.08px] text-[#242628]">실무 적용 포인트</h3>
        <div className="flex w-full flex-col overflow-hidden rounded-lg border border-[#E4E4E4] bg-white">
          {data.apply_point.map((point, i) => (
            <div
              key={i}
              className="flex w-full items-center gap-3 border-b border-[#E4E4E4] p-3 last:border-b-0"
            >
              <img src={check20GrayIcon} alt="" className="size-5 shrink-0" />
              <span className="min-w-0 text-[16px] font-medium leading-[1.5] tracking-[-0.08px] text-[#0B0E0F] [word-break:keep-all]">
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
                    className={`w-full aspect-[3/4] object-cover rounded-xl bg-gray-100 transition-[filter] duration-300 ${String(item.detail ?? "").trim() !== "" ? "group-hover:brightness-90" : ""}`}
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
