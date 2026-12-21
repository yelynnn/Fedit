import check20DarkIcon from "@/assets/etc/check20DarkIcon.svg";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@iconify/react";
import vogueIcon from "../../assets/magazine/vogue.png";
import elleIcon from "../../assets/magazine/elle.png";
import wIcon from "../../assets/brand/W.png";
import bazaarIcon from "../../assets/magazine/bazaar.svg";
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

// 피그마 5908-75207: 매거진 로고 28×28·1px #BABCBE·둥글기 8, 8px씩 겹쳐 쌓기
const MAG_BOX =
  "relative flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-md border border-line-normal-neutral bg-white";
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
    <div ref={rootRef} className="relative flex h-7 shrink-0 items-start pr-2">
      {shown.map((m, i) => {
        const icon = magazineIconOf(m.name);
        return (
          // 호버해도 움직이지 않고, 아래에 매거진 이름만 띄운다(툴팁: rgba(0,0,0,0.75)·둥글기 8·여백 8/4·Body(md)/xsmall 흰색)
          <span key={i} className="group/mag relative -mr-2 shrink-0" style={{ zIndex: i }}>
            <a
              href={m.magazine_url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={m.name}
              className={MAG_BOX}
            >
              {icon ? (
                <img src={icon} alt="" className="size-full object-cover" />
              ) : (
                <span className="typo-title-xs uppercase text-text-normal-neutral">{m.name.substring(0, 1)}</span>
              )}
            </a>
            <span className="pointer-events-none absolute left-1/2 top-[calc(100%+6px)] z-30 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-overlay-dim-strong px-2 py-1 typo-body-xs text-white group-hover/mag:block">
              {m.name}
            </span>
          </span>
        );
      })}
      {rest.length > 0 && (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={`매거진 ${rest.length}개 더 보기`}
          aria-expanded={open}
          className={`${MAG_BOX} -mr-2 bg-white`}
          style={{ zIndex: shown.length }}
        >
          <span className="absolute inset-0 bg-fill-normal-interaction-hover" />
          <img src={kebab28Icon} alt="" className="relative size-6 rotate-90" />
        </button>
      )}
      {open && rest.length > 0 && (
        <div className="absolute right-0 top-[calc(100%+8px)] z-30 flex w-[220px] flex-col rounded-lg border border-line-normal-alternative bg-white p-1 shadow-[0_8px_32px_0_rgba(0,0,0,0.16)]">
          {rest.map((m, i) => {
            const icon = magazineIconOf(m.name);
            return (
              <a
                key={i}
                href={m.magazine_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-9 items-center gap-2 rounded-md p-2 typo-body-sm text-text-normal-normal hover:bg-fill-normal-interaction-hover"
              >
                <span className="flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-sm border border-line-normal-neutral bg-white">
                  {icon ? (
                    <img src={icon} alt="" className="size-full object-cover" />
                  ) : (
                    <span className="typo-title-xs uppercase">{m.name.substring(0, 1)}</span>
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
      {/* 피그마 5908-75202: 제목 줄 → 8 → (부제가 있을 때만 부제 → 8) → 시즌 인사이트. 부제 데이터가 없어 자리를 비우지 않고 내용 높이만큼 */}
      <header className="flex items-center justify-between mb-2">
        <div>
          <div className="flex items-center gap-3">
            {/* 20px·600 #0B0E0F, 줄높이 140%, 자간 -1.2% */}
            <h1 className="typo-title-xl text-text-normal-strong">
              {data.brand === "all" ? "" : data.brand} 전반적 분석
            </h1>
            {/* Tag · blue · guide(피그마 7262-73830) — #EAF2FE·1px #9EC5FF·알약 모양, 여백 4px 8px, Title(sb)/xsmall #6F7173 */}
            <span className="flex items-center justify-center px-2 py-1 rounded-full border border-data-blue-medium bg-data-blue-lighten typo-title-xs text-text-normal-alternative">
              시즌 분석
            </span>
          </div>
        </div>
        {/* 매거진 로고 — 피그마 5908-75207: 28×28, 8px씩 겹쳐 쌓기, 1px #BABCBE·둥글기 8 (그림자 없음)
            4개까지 보이고, 더 있으면 마지막에 더보기(케밥 28, 바탕 rgba(11,14,15,0.05)) → 나머지 목록 */}
        <MagazineStack magazines={data.magazine} />
      </header>

      {/* 시즌 인사이트 섹션 */}
      {/* 시즌 인사이트 — #FBFAFF·1px #F0ECFE·둥글기 12·여백 20·간격 12, 전구 24 + 제목(간격 4) */}
      <section className="bg-data-violet-assistive border border-data-violet-lighten rounded-lg p-5 mb-5">
        <div className="flex items-center gap-1 mb-3">
          <Icon icon="ph:lightbulb-fill" className="text-data-violet size-6" />
          <span className="typo-title-md text-text-normal-strong">시즌 인사이트</span>
        </div>
        {/* 인사이트 본문 — Body(md)/medium #242628 */}
        <p className="typo-body-md text-text-normal-normal">
          {data.insight}
        </p>
      </section>

      {/* 분석 그리드 섹션 */}
      {/* 피그마 5908-75222 — 두 카드 간격 24, 카드: 흰 바탕·1px #E4E4E4·둥글기 12·여백 16 */}
      <div className="grid grid-cols-2 gap-6 mb-10">
        {/* 대표 포인트 컬러(피그마 5908-75223) — 제목 → 16 → 색 → 16 → 구분선 → 16 → 설명 줄 */}
        <div className="group/hscroll flex flex-col gap-4 rounded-lg border border-line-normal-alternative bg-white p-4">
          <h3 className="typo-title-md text-text-normal-strong">대표 포인트 컬러</h3>
          <div className="relative">
          {/* 색 동그라미 50 + 이름 Body(md)/small #242628(간격 8), 항목 간격 24, 그림자 Shadow/Card */}
          <div
            ref={colorScroll.ref}
            className="flex gap-6 overflow-x-auto drop-shadow-[0_2px_3px_rgba(0,0,0,0.06)] [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          >
            {data.point_color.map((color, i) => (
              <div
                key={i}
                className="flex flex-col items-center flex-shrink-0 gap-2"
              >
                <div
                  className="size-[50px] shrink-0 rounded-full"
                  style={{ backgroundColor: color.hex }}
                />
                <span className="typo-body-sm text-text-normal-normal whitespace-nowrap">
                  {color.name}
                </span>
              </div>
            ))}
          </div>
          {/* 가로 스크롤 FAB — 원형 스와치(50px) 가운데 높이 */}
          <HScrollFabs canLeft={colorScroll.canLeft} canRight={colorScroll.canRight} onScroll={colorScroll.scroll} top="25px" label="색상" />
          </div>
          <div className="w-full h-px bg-fill-normal-interaction-inactive" />

          {/* 설명 줄 — 아이콘 없이 Body(md)/medium 16px·500 #0B0E0F */}
          <p className="typo-body-md text-text-normal-strong [word-break:keep-all]">{data.color_insight}</p>
        </div>

        {/* 주요 소재 & 텍스쳐 */}
        <div className="group/hscroll flex flex-col gap-4 rounded-lg border border-line-normal-alternative bg-white p-4">
          <h3 className="typo-title-md text-text-normal-strong">주요 소재 & 텍스쳐</h3>
          {/* 피그마 5908-74850 — 항목 사이 24·위 정렬, 항목 안 간격 8·왼쪽 정렬
              Tag · blue · lg(#EAF2FE·2px 6px·둥글기 4·14px 600 #1A75FF) / 이미지 88·1px #E4E4E4·둥글기 12 / 이름 Title(sb)/small #242628 한 줄 말줄임(피그마 5908-75222) */}
          <div className="relative">
          <div ref={textureScroll.ref} className="flex items-start gap-6 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {data.texture.map((t, i) => (
              <div key={i} className="flex min-w-[88px] max-w-[160px] shrink-0 flex-col items-start gap-2">
                <span className="flex max-w-full items-center justify-center gap-1 rounded-sm bg-data-blue-lighten px-[6px] py-[2px] typo-title-sm text-data-blue-default whitespace-nowrap">
                  <span className="truncate">{t.name}</span>
                </span>
                <img
                  src={t.image_url}
                  className="size-[88px] shrink-0 rounded-lg border border-line-normal-alternative bg-fill-normal-strong object-cover"
                  alt={t.name}
                />
                <span className="w-full truncate typo-title-sm text-text-normal-normal" title={t.detail}>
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
      {/* 실무 적용 포인트 — 피그마 5908-75271: 제목 Title(sb)/medium #0B0E0F, 간격 12
          표: 흰 바탕·1px #E4E4E4·둥글기 12 / 행: 안쪽 12·간격 12·아래 구분선 1px #E4E4E4, 연두 상자 체크 + Body(md)/medium #0B0E0F */}
      <section className="mb-5 flex flex-col gap-3">
        <h3 className="typo-title-md text-text-normal-strong">실무 적용 포인트</h3>
        <div className="flex w-full flex-col overflow-hidden rounded-lg border border-line-normal-alternative bg-white">
          {data.apply_point.map((point, i) => (
            <div
              key={i}
              className="flex w-full items-center gap-3 border-b border-line-normal-alternative p-3 last:border-b-0"
            >
              {/* 피그마 5908-75271: 체크 20(#3D3F41)을 #E8FFD8 상자(여백 2·둥글기 4)에 */}
              <span className="flex shrink-0 rounded-[4px] bg-accent-brand-subtle-hover p-0.5">
                <img src={check20DarkIcon} alt="" className="size-5 shrink-0" />
              </span>
              <span className="min-w-0 typo-body-md text-text-normal-strong [word-break:keep-all]">
                {point}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* 주요 아이템 & 디테일 (호버 기능 포함) */}
      <section>
        <h3 className="mb-3 typo-title-md text-text-normal-strong">주요 아이템 & 디테일</h3>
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
                      <div className="relative p-2 text-center text-white rounded-lg bg-black/70 backdrop-blur-md shadow-xl typo-body-xs">
                        {item.detail}
                        <div className="absolute w-2 h-2 rotate-45 -translate-x-1/2 -bottom-1 left-1/2 bg-black/70" />
                      </div>
                    </div>
                  )}
                </div>
                <p className="text-center line-clamp-2 typo-title-sm text-text-normal-normal">
                  {item.name}
                </p>
              </div>
            ))}
        </div>
      </section>
    </div>
  );
}
