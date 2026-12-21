import { Fragment, useRef, useState } from 'react';
import IconButton from "@/components/common/IconButton";
import Tag, { type TagColor } from "@/components/common/Tag";
import copy20Icon from "@/assets/etc/copy20Icon.svg";
import update20Icon from "@/assets/etc/update20Icon.svg";
import arrowRight24GrayIcon from "@/assets/etc/arrowRight24GrayIcon.svg";
import type { ReactNode } from 'react';
import { useProductStore } from '@/stores/ProductStore';
import type { AiV2, V2AttrAxes, V2Card, V2Data, V2ListRow, V2Option } from '@/types/chat';

// 챗봇 v2(parsed.v2) 렌더러 — 서버 테스트 페이지(fedi-chat-reference/index.html)의
// R.list / R.attrs / R.graph / R.ti / R.text / R.plan / R.clarify, ansHtml(),
// axes(), rowHtml() 구조와 CSS 값을 그대로 옮겼다. 주석의 .row/.ax 등은 원본 클래스명.

// ── 텍스트 ────────────────────────────────────────────────────────────

const decodeEntities = (s: string) =>
  s
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');

// <b> 만 허용하는 텍스트 렌더러. 그 외 태그는 제거하고(<br>은 줄바꿈),
// 결과는 React 텍스트 노드로만 만들어서 HTML이 실행될 여지가 없다.
function richText(src: string | null | undefined): ReactNode[] {
  if (!src) return [];
  const html = src.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  const nodes: ReactNode[] = [];
  let bold = false;
  html.split(/(<\/?b\s*>)/i).forEach((part, i) => {
    if (/^<b\s*>$/i.test(part)) {
      bold = true;
      return;
    }
    if (/^<\/b\s*>$/i.test(part)) {
      bold = false;
      return;
    }
    const text = decodeEntities(part.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, ''));
    if (!text) return;
    nodes.push(bold ? <strong key={i} className="font-semibold text-[var(--color-text-normal-strong)]">{text}</strong> : <Fragment key={i}>{text}</Fragment>);
  });
  return nodes;
}

const fmtWon = (v: number) => `₩${Math.round(v).toLocaleString('ko-KR')}`;
const isHttpUrl = (u?: string) => !!u && /^https?:\/\//i.test(u.trim());

// ── 아이콘(원본 ICON) ─────────────────────────────────────────────────

export const IconCheck = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#3FA36B" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="flex-none mt-[3px]">
    <path d="M5 12l5 5L20 7" />
  </svg>
);
const IconSpark = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="#999" className="flex-none">
    <path d="M12 2l2.2 6.3L21 10l-6.8 1.7L12 18l-2.2-6.3L3 10l6.8-1.7z" />
  </svg>
);

// 로딩 스피너(.spin)
export const Spin = () => (
  <span className="inline-block flex-none mt-[3px] w-3 h-3 rounded-full border-2 border-[#DDD] border-t-[#555] animate-spin" />
);

// ── 공통 조각 ─────────────────────────────────────────────────────────

// .lbl — 태그 컴포넌트(772:6955): '없음·불가'는 rising(빨강), '실시간'은 blue, '기준·추정' 등은 orange, 나머지 grey
function Lbl({ l }: { l: string }) {
  const color: TagColor = /없음|미지원|불가|실패/.test(l)
    ? 'rising'
    : /실시간/.test(l)
      ? 'blue'
      : /추정|가설|대체|되묻기|빈 결과|스냅샷|시계열|기준|집계/.test(l)
        ? 'orange'
        : 'grey';
  return <Tag color={color}>{l}</Tag>;
}

// .lg
function Legend({ items, dot = 'square' }: { items?: [string, string][]; dot?: 'square' | 'circle' }) {
  if (!items || items.length === 0) return null;
  return (
    <div className="flex items-center gap-3 typo-body-xs text-text-normal-alternative">
      {items.map(([c, t]) => (
        <span key={t} className="flex items-center gap-1.5 whitespace-nowrap">
          <i className={`inline-block size-3 shrink-0 ${dot === 'circle' ? 'rounded-full' : 'rounded-[2px]'}`} style={{ background: c }} />
          {t}
        </span>
      ))}
    </div>
  );
}

// .card + .ch
function Card({ title, right, children }: { title?: ReactNode; right?: ReactNode; children: ReactNode }) {
  return (
    // Chart 카드 — 피그마 9666-79985: 흰 바탕·1px #E4E4E4·둥글기 12·안쪽 16, 머리와 내용 간격 14
    <div className="flex flex-col gap-3.5 rounded-lg border border-line-normal-alternative bg-white p-4">
      {(title || right) && (
        <div className="flex items-center justify-between gap-2">
          <div className="typo-title-sm text-text-normal-strong">{title}</div>
          {right}
        </div>
      )}
      <div>{children}</div>
    </div>
  );
}

// .tx
function Tx({ text, bullets, after, className = '' }: { text?: string; bullets?: string[]; after?: string; className?: string }) {
  if (!text && !(bullets && bullets.length) && !after) return null;
  return (
    <div className={`typo-body-md text-text-normal-normal [word-break:keep-all] ${className}`}>
      {richText(text)}
      {bullets && bullets.length > 0 && (
        <ul className="mt-1.5 ml-4 p-0 list-disc">
          {bullets.map((b, i) => (
            <li key={i} className="my-[3px]">
              {richText(b)}
            </li>
          ))}
        </ul>
      )}
      {after && <p className="mt-2">{richText(after)}</p>}
    </div>
  );
}

// .note
function Note({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-1.5 typo-body-md text-text-normal-alternative">
      <IconSpark />
      <span>{children}</span>
    </div>
  );
}

// .opts / .opt — Box Buttons · tertiary · sm(높이 28, 좌우 8·상하 4, 둥글기 8, 바탕 rgba(11,14,15,0.05), Title(sb)/xsmall #3D3F41)
function Options({ options, onSend, disabled }: { options?: V2Option[]; onSend?: (t: string) => void; disabled?: boolean }) {
  if (!options || options.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={`${o.label}-${o.send}`}
          type="button"
          onClick={() => onSend?.(o.send || o.label)}
          disabled={disabled || !onSend}
          className="flex h-7 items-center rounded-md bg-fill-normal-interaction-hover px-2 py-1 typo-title-xs text-text-normal-neutral transition-colors hover:bg-fill-normal-interaction-pressed disabled:cursor-not-allowed disabled:opacity-40"
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

// Empty result — 피그마 10003-22985: #F9FAFB 바탕·1px #E4E4E4·둥글기 12·여백 16·간격 8,
// 제목 Title(sb)/small #0B0E0F, 안내 Body(md)/small #6F7173, 아래 Box Buttons(대안 질문)
function EmptyResult({
  message,
  options,
  onSend,
  disabled,
}: {
  message?: string | null;
  options?: V2Option[];
  onSend?: (t: string) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex w-full flex-col items-start gap-2 rounded-lg border border-line-normal-alternative bg-fill-normal-strong p-4">
      <p className="typo-title-sm text-text-normal-strong">조건에 맞는 데이터가 없어요</p>
      {message && <p className="whitespace-pre-line typo-body-sm text-text-normal-alternative [word-break:keep-all]">{richText(message)}</p>}
      <Options options={options} onSend={onSend} disabled={disabled} />
    </div>
  );
}

// 상품 이미지 — 외부 CDN(무신사·29CM)이라 referrer를 보내지 않고, 실패하면
// 체크무늬 자리표시(.th/.imgs img 배경)만 남긴다.
function Thumb({ src, className }: { src?: string; className: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={`${className} overflow-hidden bg-[repeating-conic-gradient(#DADADA_0_25%,#F2F2F2_0_50%)] bg-[length:8px_8px]`}>
      {src && !failed && (
        <img
          src={src}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          className="block w-full h-full object-cover"
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}

// .car + .imgs — 이미지 가로 넘김(‹ › 버튼 + 스와이프)
function ImageCarousel({ cards }: { cards: V2Card[] }) {
  const ref = useRef<HTMLDivElement>(null);
  if (cards.length === 0) return null;
  const scroll = (dir: 1 | -1) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' });
  };
  const navCls =
    'absolute top-[34px] z-[1] w-[26px] h-[26px] rounded-full border border-[#E6E6E6] bg-white shadow-[0_1px_4px_rgba(0,0,0,0.12)] grid place-items-center typo-label-sm';
  return (
    <div className="relative">
      <button type="button" aria-label="이전" onClick={() => scroll(-1)} className={`${navCls} -left-1.5`}>
        ‹
      </button>
      <div ref={ref} className="flex gap-2 overflow-x-auto pt-0.5 pb-1.5 snap-x snap-mandatory hide-scrollbar">
        {cards.map((c, i) => {
          const body = (
            <>
              <Thumb src={c.img} className="w-24 h-[120px] rounded-[9px]" />
              {(c.cap ?? c.nm) && (
                <figcaption className="typo-label-xs text-text-normal-alternative mt-[3px] whitespace-nowrap overflow-hidden text-ellipsis">
                  {c.cap ?? c.nm}
                </figcaption>
              )}
              {c.sub && <div className="typo-title-xs text-trend-rising-default">{c.sub}</div>}
            </>
          );
          return (
            <figure key={`${c.url ?? c.img}-${i}`} className="m-0 flex-none w-24 snap-start">
              {isHttpUrl(c.url) ? (
                <a href={c.url} target="_blank" rel="noopener noreferrer" className="text-inherit no-underline">
                  {body}
                </a>
              ) : (
                body
              )}
            </figure>
          );
        })}
      </div>
      <button type="button" aria-label="다음" onClick={() => scroll(1)} className={`${navCls} -right-1.5`}>
        ›
      </button>
    </div>
  );
}

// ── axes() — attrs 본문과 list/ti 의 breakdown(compact) ──────────────

const AXCOL: Record<string, string> = {
  fit: '#6366F1',
  length: '#0EA5A4',
  sleeve_len: '#0EA5A4',
  neckline: '#A78BFA',
  pattern: '#F59E0B',
  detail: '#FF4242',
  material_vlm: '#6F7173',
  l2: '#111',
};

function Axes({ bd, compact }: { bd?: V2AttrAxes | null; compact?: boolean }) {
  if (!bd || !bd.axes || bd.axes.length === 0) return null;
  const n = bd.n != null ? bd.n.toLocaleString('ko-KR') : '';
  // 속성 비율 표 — 구분선은 축(핏·넥라인·패턴) 묶음 사이에만 1px #F6F8FA(행마다 긋지 않는다, 디자이너 요청).
  // 글자는 토큰만(최소 12px): 항목 Body(md)/small, 수치 Title(sb)/small, 보조 Body(md)/xsmall
  return (
    <div className={compact ? 'mt-3 flex flex-col gap-4' : 'flex flex-col gap-4'}>
      {compact && (
        <div className="flex flex-col gap-0.5">
          <span className="typo-title-sm text-text-normal-strong">잘나가는 속성</span>
          <span className="typo-body-xs text-text-normal-alternative">
            잘 팔리는 상위 {bd.top_n}개 중 비율 (괄호: 전체 {n}개 중 비율)
          </span>
        </div>
      )}
      {bd.axes.map((a, ai) => (
        <div key={`${a.axis}-${ai}`} className={ai > 0 ? 'border-t border-line-normal-assistive pt-4' : ''}>
          <div className="flex items-center justify-between gap-3 pb-1">
            <span className="typo-title-sm text-text-normal-strong">{a.label ?? a.axis}</span>
            <span className="typo-body-xs text-text-normal-alternative">잘 팔리는 쪽 비율 · 전체 대비</span>
          </div>
          {a.rows.slice(0, compact ? 4 : 6).map((r) => {
            // 상승 ≥1.3 Trend/Rising #FF4242 ▲ · 하락 ≤0.7 Trend/Falling #0066FF ▼ · 그 사이는 보합(부호 없음)
            const up = r.lift != null && r.lift >= 1.3;
            const down = r.lift != null && r.lift > 0 && r.lift <= 0.7;
            const liftCls = up ? 'text-trend-rising-default' : down ? 'text-trend-falling-default' : 'text-text-normal-alternative';
            return (
              <div
                key={r.v}
                title={
                  r.common
                    ? `대부분 상품에 붙는 태그(전체 ${r.share_all}%) — 변별력 낮음`
                    : `전체 ${r.share_all}% → 인기군 ${r.share_top}%`
                }
                className={`grid grid-cols-[minmax(72px,120px)_minmax(0,1fr)_96px_56px] items-center gap-3 py-1.5 ${
                  r.common ? 'opacity-50' : ''
                }`}
              >
                <div className="flex min-w-0 items-center gap-1">
                  <span className="truncate typo-body-sm text-text-normal-strong">{r.v}</span>
                  {r.common && <Tag size="xs">흔함</Tag>}
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-surface-basement">
                  <i
                    className="block h-full rounded-full"
                    style={{ width: `${Math.min(100, r.share_top)}%`, background: AXCOL[a.axis ?? ''] ?? '#888' }}
                  />
                </div>
                <div className="whitespace-nowrap text-right" title={`전체 ${r.share_all}%`}>
                  <span className="typo-title-sm text-text-normal-strong">{r.share_top}%</span>
                  <span className="typo-body-xs text-text-normal-assistive"> ({r.share_all}%)</span>
                </div>
                <div className={`whitespace-nowrap text-right typo-title-xs ${liftCls}`}>
                  {r.lift ? `${up ? '▲ ' : down ? '▼ ' : ''}${r.lift}배` : '-'}
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

// ── rowHtml() — list 상품 행 ──────────────────────────────────────────

function Row({ r }: { r: V2ListRow }) {
  // rank row — 피그마 9999-25241: 좌우 16·상하 8, 간격 12 / 이미지 48(둥글기 2, 순위 태그 19) /
  // 이름 16·500 #0B0E0F + 보조 12·500 #6F7173 / 지표 3칸 오른쪽 정렬 14(첫 칸 600 상승색)
  const setModalProductId = useProductStore((s) => s.setModalProductId);
  const nameCls = 'text-inherit no-underline hover:underline';
  const m1Down = /^[-−]/.test(String(r.m1 ?? '').trim());
  return (
    // 좁은 칸(챗봇 패널 등, 표 폭 560 미만)에서는 지표를 이름 아래 한 줄로 내린다 — 이름이 잘리지 않게
    <div className="flex items-start gap-3 px-4 py-2 @[560px]/rank:items-center">
      <div className="relative size-12 shrink-0 overflow-hidden rounded-[2px] border border-line-normal-assistive">
        <Thumb src={r.img} className="size-full" />
        {r.rank != null && (
          <span className="absolute -left-px -top-px grid size-[19px] place-items-center bg-fill-primary-normal typo-label-xs text-white">
            {r.rank}
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2 @[560px]/rank:flex-row @[560px]/rank:items-center @[560px]/rank:gap-3">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 font-medium">
        <div className="truncate typo-body-md text-text-normal-strong">
          {/* itemcode가 있으면 우리 상품 상세(모달), 없으면 원문 새 탭 */}
          {r.itemcode ? (
            <button
              type="button"
              onClick={() => setModalProductId(r.itemcode!)}
              className={`${nameCls} block w-full truncate text-left`}
            >
              {r.nm}
            </button>
          ) : isHttpUrl(r.url) ? (
            <a href={r.url} target="_blank" rel="noopener noreferrer" className={nameCls}>
              {r.nm}
            </a>
          ) : (
            r.nm
          )}
        </div>
        {r.sb && <div className="truncate typo-body-xs text-text-normal-alternative">{r.sb}</div>}
        {r.tags && r.tags.length > 0 && (
          <div className="mt-0.5 flex flex-wrap gap-1">
            {r.tags.map((t) => (
              <Tag key={t} size="xs">
                {t}
              </Tag>
            ))}
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 typo-label-sm @[560px]/rank:shrink-0 @[560px]/rank:flex-nowrap @[560px]/rank:gap-2 @[560px]/rank:text-right">
        <div className={`whitespace-nowrap font-semibold @[560px]/rank:min-w-16 ${m1Down ? 'text-text-normal-neutral' : 'text-trend-rising-default'}`}>{r.m1}</div>
        <div className="whitespace-nowrap font-medium text-text-normal-neutral @[560px]/rank:min-w-20">{r.m2}</div>
        <div className="whitespace-nowrap font-medium text-text-normal-neutral @[560px]/rank:min-w-16">{r.m3}</div>
      </div>
      </div>
    </div>
  );
}

// ── R.* — 형식별 본문 ─────────────────────────────────────────────────

interface BodyProps {
  data: V2Data;
  onSend?: (text: string) => void;
  sendDisabled?: boolean;
}

function ListBody({ data }: BodyProps) {
  // Chart · Ranking list — 피그마 9999-25241: 흰 바탕·1px #E4E4E4·둥글기 12, 최대 480(넘치면 스크롤)
  // 머리: 배경 #F9FAFB, 좌우 16·상하 12, 제목 14·600 #6F7173 — 순위표는 범례(랭킹·좋아요 점)를 두지 않는다(디자이너 요청)
  const extra = (data.tiles && data.tiles.length > 0) || (data.breakdown?.axes?.length ?? 0) > 0;
  return (
    <div className="@container/rank flex max-h-[480px] w-full flex-col overflow-hidden rounded-lg border border-line-normal-alternative bg-white">
      {data.title && (
        <div className="flex shrink-0 items-center justify-between gap-3 bg-fill-normal-strong px-4 py-3">
          <div className="min-w-0 truncate typo-title-sm text-text-normal-alternative">
            {data.title}
          </div>
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto">
        {(data.rows ?? []).map((r, i) => (
          <Row key={`${r.itemcode ?? r.url ?? r.nm}-${i}`} r={r} />
        ))}
        {extra && (
          <div className="px-4 pb-4 pt-6">
            {data.tiles && data.tiles.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {data.tiles.map((t) => (
                  <div key={t.k} className="rounded-md bg-fill-normal-strong px-3 py-2">
                    <div className="typo-body-xs text-text-normal-alternative">{t.k}</div>
                    <div className="mt-0.5 typo-title-sm text-text-normal-strong">{t.v}</div>
                  </div>
                ))}
              </div>
            )}
            <Axes bd={data.breakdown} compact />
          </div>
        )}
      </div>
    </div>
  );
}

function GraphBody({ data }: BodyProps) {
  // 피그마 Data/Blue/Default · Data/Violet/Default 기본값
  const colA = data.legend?.[0]?.[0] ?? '#1A75FF';
  const colB = data.legend?.[1]?.[0] ?? '#9E86FC';
  return (
    <>
      <Card title={data.title} right={<Legend items={data.legend} />}>
        {(data.rows ?? []).map((r, i) => (
          <div
            key={`${r.l}-${i}`}
            title={`${r.pa ?? ''} vs ${r.pb ?? ''}`}
            className={`flex items-center gap-3 ${i > 0 ? 'mt-3.5' : ''}`}
          >
            <div className="w-[140px] max-w-[30%] shrink-0 truncate typo-body-sm text-text-normal-strong">{r.l}</div>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <div className="h-2.5 overflow-hidden rounded-full bg-surface-basement">
                <i className="block h-full rounded-full" style={{ width: `${r.a ?? 0}%`, background: colA }} />
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-surface-basement">
                <i className="block h-full rounded-full" style={{ width: `${r.b ?? 0}%`, background: colB }} />
              </div>
            </div>
            {/* 상승은 색만이 아니라 ▲ 부호도 함께(RAG 규격 접근성) */}
            <div className={`w-16 shrink-0 text-right typo-title-sm ${r.hot ? 'text-trend-rising-default' : 'text-text-normal-alternative'}`}>
              {r.hot && <span aria-label="상승">▲ </span>}
              {r.v}
            </div>
          </div>
        ))}
        {data.priority && data.priority.length > 0 && (
          // 표 아래 요약 카드 — 표와 간격 24로 여유 있게(디자이너 요청). 1순위만 1px #0B0E0F 테두리
          <div className="mt-6 grid grid-cols-3 gap-2">
            {data.priority.map((p) => (
              <div
                key={p.n}
                className={`flex flex-col gap-0.5 rounded-lg bg-fill-normal-strong p-3 ${p.n === 1 ? 'border border-[#0B0E0F]' : 'border border-transparent'}`}
              >
                <span className="typo-body-xs text-text-normal-assistive">{p.n}순위</span>
                <span className="typo-title-sm text-text-normal-strong">{p.t}</span>
                {p.sub && <span className="typo-body-xs text-text-normal-alternative">{p.sub}</span>}
              </div>
            ))}
          </div>
        )}
      </Card>
      {data.foot && <Tx text={data.foot} />}
    </>
  );
}

function AttrsBody({ data }: BodyProps) {
  const n = data.n != null ? data.n.toLocaleString('ko-KR') : '';
  return (
    <Card
      title={
        <span className="flex flex-col gap-0.5">
          <span>{`${data.cond ?? ''} · 속성별 인기 순위`}</span>
          <span className="typo-body-xs text-text-normal-alternative">
            잘 팔리는 상위 {data.top_n}개 중 비율 (괄호: {data.cond} 전체 {n}개 중)
          </span>
        </span>
      }
    >
      <Axes bd={data} />
    </Card>
  );
}

function TiBody({ data }: BodyProps) {
  // cards가 없으면 imgs/captions로 그린다
  const cards: V2Card[] =
    data.cards && data.cards.length > 0
      ? data.cards
      : (data.imgs ?? []).map((img, i) => ({ img, cap: data.captions?.[i] ?? '' }));
  return (
    <>
      <Tx text={data.text} bullets={data.bullets} />
      <ImageCarousel cards={cards} />
      {data.note && <Note>{data.note}</Note>}
      {data.breakdown?.axes && data.breakdown.axes.length > 0 && (
        <Card>
          <Axes bd={data.breakdown} compact />
        </Card>
      )}
    </>
  );
}

function TextBody({ data, onSend, sendDisabled }: BodyProps) {
  return (
    <>
      <Tx text={data.text} bullets={data.bullets} after={data.after} />
      <Options options={data.options} onSend={onSend} disabled={sendDisabled} />
    </>
  );
}

function PlanBody({ data }: BodyProps) {
  const ours = data.ours;
  const oursText = ours?.brand
    ? ` · 자사 ${ours.brand}: ${(ours.types ?? []).map(([t, p]) => `${t} ${p}%`).join(' · ')}${
        ours.price_lo != null && ours.price_hi != null
          ? ` / 가격대 ${fmtWon(ours.price_lo)}~${fmtWon(ours.price_hi)}`
          : ''
      }`
    : '';
  return (
    <>
      {(data.basis || oursText) && (
        <Note>
          {data.basis}
          {oursText}
        </Note>
      )}
      {(data.items ?? []).map((it, i) => (
        <div key={`${it.type}-${i}`} className="flex flex-col gap-2 rounded-lg border border-line-normal-alternative bg-white p-4">
          <div className="flex items-baseline gap-2 flex-wrap">
            <b className="typo-title-md text-text-normal-strong">
              {i + 1}. {it.type}
            </b>
            {it.move && (
              <Tag color={it.move === '강화' ? 'blue' : 'violet'}>
                자사 {it.move}
                {it.ours ? ` (${it.ours}%)` : ''}
              </Tag>
            )}
            {it.level && (
              <Tag color="orange">{it.level === '뚜렷' ? '잘 팔리는 쪽에 뚜렷' : '참고'}</Tag>
            )}
            <span className="typo-label-xs text-text-normal-alternative">
              잘 팔리는 상품의 {it.share_top}% · 전체 {it.share_all}% ({it.lift}배)
            </span>
          </div>
          {it.attrs && it.attrs.length > 0 && (
            <div className="flex gap-[5px] flex-wrap">
              {it.attrs.map((a) => (
                <Tag key={`${a.axis}-${a.value}`} color="grey" size="lg">
                  {a.axis} <b className="font-semibold">{a.value}</b> {a.share_top}%
                  {a.standout && (
                    <>
                      {' · '}
                      <small className="typo-title-sm text-trend-rising-default">
                        {a.standout.v} {a.standout.lift}배{a.standout.level === '참고' ? '(참고)' : ''}
                      </small>
                    </>
                  )}
                </Tag>
              ))}
            </div>
          )}
          {it.price && (
            <div className="typo-label-xs">
              인기 가격대{' '}
              <b className="font-semibold">
                {fmtWon(it.price.lo)} ~ {fmtWon(it.price.hi)}
              </b>{' '}
              (중앙 {fmtWon(it.price.med)})
            </div>
          )}
          <ImageCarousel cards={it.cards ?? []} />
        </div>
      ))}
    </>
  );
}

function Body({ format, ...props }: BodyProps & { format?: string }) {
  switch (format) {
    case 'list':
      return <ListBody {...props} />;
    case 'graph':
      return <GraphBody {...props} />;
    case 'attrs':
      return <AttrsBody {...props} />;
    case 'ti':
      return <TiBody {...props} />;
    case 'plan':
      return <PlanBody {...props} />;
    case 'clarify':
      return <Options options={props.data.options} onSend={props.onSend} disabled={props.sendDisabled} />;
    default:
      return <TextBody {...props} />;
  }
}

function AnswerActions({
  rootRef,
  onRegen,
  regenDisabled,
}: {
  rootRef: React.RefObject<HTMLDivElement | null>;
  onRegen?: () => void;
  regenDisabled?: boolean;
}) {
  return (
    <div className="flex items-center gap-2">
      <IconButton
        icon={copy20Icon}
        label="복사"
        tooltip="복사"
        size="sm"
        onClick={() => {
          const text = rootRef.current?.innerText;
          if (text) navigator.clipboard?.writeText(text).catch(() => {});
        }}
      />
      {onRegen && <IconButton icon={update20Icon} label="다시 생성" tooltip="다시 생성" size="sm" disabled={regenDisabled} onClick={onRegen} />}
    </div>
  );
}

// ── 답변 전체(.bot) ───────────────────────────────────────────────────

interface Props {
  v2: AiV2;
  onSend?: (text: string) => void;
  sendDisabled?: boolean;
  // 다시 생성(.acts regen) — 이 답변을 만든 질문을 다시 보낸다
  question?: string;
}

export default function AgentV2Answer({ v2, onSend, sendDisabled, question }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [stepsOpen, setStepsOpen] = useState(false); // 진행 단계는 기본 접힘
  const a = v2.answer;
  const steps = v2.steps ?? [];
  // FEDIT 데이터를 쓰지 않은 답변(일반 지식·안내 문구)은 근거 줄과 태그('일반 지식 · FEDIT 데이터 아님' 등)를 보이지 않는다
  const noDataAnswer =
    !v2.data?.rows?.length &&
    (v2.intent === 'knowledge' ||
      // 되묻기(조건 확인) 답변도 아직 조회 전이라 데이터가 없다
      v2.format === 'clarify' ||
      (v2.labels ?? []).some((l) => /FEDIT 데이터 아님|되묻기/.test(l)) ||
      /FEDIT 데이터 아님|조회 기능 범위 밖/.test(Array.isArray(v2.evidence) ? v2.evidence.join(' ') : (v2.evidence ?? '')));
  // 일반 지식 답변처럼 본문(data.text)이 결론과 같은 글이면 두 번 보이지 않게 본문 쪽을 뺀다
  const norm = (t?: string | null) => (t ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, '');
  const leadText = norm(a?.summary ?? v2.headline);
  const bodyData =
    v2.data && leadText && norm(v2.data.text) === leadText ? { ...v2.data, text: undefined } : v2.data;
  // 빈 결과(수집 범위 밖·조건에 맞는 데이터 없음) — 결론 대신 Empty result 카드로 안내
  const isEmpty =
    (v2.labels ?? []).some((l) => /빈 결과/.test(l)) || (a?.answer_type === 'unsupported' && !v2.data?.rows?.length);

  return (
    // 답변 블록 — 피그마 9666-80065: 폭 채우기, 최대 800, 항목 간격 8
    <div ref={rootRef} className="flex w-full max-w-[800px] flex-col gap-2 text-[var(--color-text-normal-strong)]">
      {/* .steps — "N개의 단계" 접기 + 체크 목록 */}
      {steps.length > 0 && (
        // Reasoning steps — 피그마 9666-79985: 'N개의 단계' 14px 500 #A1A3A5 + 화살표 24(펼치면 아래), 간격 4
        <div>
          <button
            type="button"
            onClick={() => setStepsOpen((v) => !v)}
            aria-expanded={stepsOpen}
            className="flex items-center gap-1 typo-body-sm text-text-normal-assistive hover:text-text-normal-alternative"
          >
            {steps.length}개의 단계
            <img src={arrowRight24GrayIcon} alt="" className={`size-6 shrink-0 transition-transform ${stepsOpen ? 'rotate-90' : ''}`} />
          </button>
          {stepsOpen && (
            <ol className="mt-2 flex flex-col gap-1.5 typo-body-xs text-text-normal-alternative">
              {steps.map((s, i) => (
                <li key={i} className="flex gap-1.5 items-start">
                  <IconCheck />
                  <span>{s}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}

      {/* 자유 텍스트 슬롯 — 컨플루언스 'FEDI_RAG_마크다운' 규격(.chat-body / .bubble-bot)
          결론(Title sb/medium 16·600 Strong) · 본문 리스트(Body md/medium 16·500 Neutral) ·
          보완 제안(본문) · 모름/주의(blockquote.warning: 14·500, System/Warning 좌측 바, Surface/Basement) */}
      {isEmpty ? (
        <EmptyResult
          message={[a?.summary ?? v2.headline, a?.unknown].filter(Boolean).join('\n')}
          options={v2.data?.options}
          onSend={onSend}
          disabled={sendDisabled}
        />
      ) : a?.summary ? (
        <div className="bubble-bot">
          <div className="chat-body">
            <p className="conclusion">{richText(a.summary)}</p>
            {a.points && a.points.length > 0 && (
              <ul>
                {a.points.map((p, i) => (
                  <li key={i}>{richText(p)}</li>
                ))}
              </ul>
            )}
            {a.action && (
              <p>
                <strong>제안</strong> {richText(a.action)}
              </p>
            )}
            {a.unknown && <blockquote className="warning">{richText(a.unknown)}</blockquote>}
            {/* 일반 지식·용어 설명 — 데이터와 구분되는 보조 설명(인용 스타일) */}
            {v2.knowledge?.text && v2.intent !== 'knowledge' && (
              <blockquote>
                <strong>{v2.knowledge.label}</strong> {richText(v2.knowledge.text)}
              </blockquote>
            )}
          </div>
        </div>
      ) : (
        v2.headline && (
          <div className="chat-body">
            <p className="conclusion">{richText(v2.headline)}</p>
          </div>
        )
      )}

      {/* 기준 줄 — 기준 시점(※ …) 한 줄과 '최근 수집 기준' 같은 태그를 가로로 나란히(넘치면 줄바꿈).
          글자는 Body(md)/xsmall #6F7173 — 본문보다 작은 보조 정보 */}
      {!isEmpty && ((!noDataAnswer && (v2.labels?.length ?? 0) > 0) || a?.caveat) && (
        <div className="flex flex-wrap items-center gap-2">
          {a?.caveat && (
            <span className="typo-body-xs text-text-normal-alternative [word-break:keep-all]">※ {richText(a.caveat)}</span>
          )}
          {!noDataAnswer &&
            (v2.labels ?? []).map((l) => (
              <Lbl key={l} l={l} />
            ))}
        </div>
      )}

      {bodyData && !(isEmpty && !bodyData.rows?.length) && (
        <Body format={v2.format} data={bodyData} onSend={onSend} sendDisabled={sendDisabled} />
      )}

      {/* res.extra — 추가 조건 결과 */}
      {(v2.extra ?? []).map((x, i) => (
        <Fragment key={i}>
          <div className="border-t border-dashed border-[#DDD] my-1" />
          <div className="typo-title-md text-text-normal-strong">
            {x.cond_label ?? ''} · {(x.headline ?? '').replace(/<[^>]+>/g, '')}
          </div>
          {x.data && <Body format={x.format} data={x.data} onSend={onSend} sendDisabled={sendDisabled} />}
        </Fragment>
      ))}

      {/* 근거 줄 — 본문 아래 hr 다음 blockquote(Body md/xsmall 12·500, Text/Normal/Alternative, Line/Normal/Neutral 좌측 바) */}
      {v2.evidence && !noDataAnswer && (
        <div className="chat-body">
          <hr />
          <blockquote>
            <strong>근거</strong> {Array.isArray(v2.evidence) ? v2.evidence.join(' · ') : v2.evidence}
          </blockquote>
        </div>
      )}

      {/* Answer actions — 피그마 9666-79985: Icon Button 28(원, 아이콘 20 #6F7173) 간격 8 — 복사 · 다시 생성(좋아요·아쉬워요 반응은 쓰지 않는다) */}
      <AnswerActions rootRef={rootRef} onRegen={question && onSend ? () => onSend(question) : undefined} regenDisabled={sendDisabled} />

      {/* .rel — 연관 질문 한 줄 */}
      {v2.related?.q && (
        <div className="mt-1 rounded-lg bg-fill-normal-strong px-4 py-3 typo-body-md text-text-normal-normal">
          <button
            type="button"
            disabled={sendDisabled || !onSend}
            onClick={() => onSend?.(v2.related!.q)}
            className="text-left text-text-normal-alternative hover:underline disabled:no-underline"
          >
            “{v2.related.q}”
          </button>
          {v2.related.a && <div className="mt-1 font-semibold text-text-normal-strong">{v2.related.a}</div>}
        </div>
      )}
    </div>
  );
}
