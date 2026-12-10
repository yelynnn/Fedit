import { Fragment, type ReactNode } from "react";
import { Icon } from "@iconify/react";
import {
  CATEGORY_COLOR,
  CATEGORY_LABEL,
  KEYWORD_GROUP_LABEL,
  MAGAZINES,
  type Brand,
  type Category,
  type Keyword,
  type KeywordGroup,
  type MagazineId,
  type MagazinePost,
} from "./mockData";
import { mentionCount, won } from "./utils";

// 콘텐츠 모니터링 화면 조각들 — 기획 아티팩트 "FEDIT 콘텐츠 모니터링" 레이아웃을 FEDIT 토큰으로 옮긴 것


// 공통 카드 — 흰 바탕, 1px line-alt, 둥글기 12px
export function Card({
  title,
  desc,
  right,
  children,
  className = "",
}: {
  title?: ReactNode;
  desc?: ReactNode;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`flex flex-col min-w-0 overflow-hidden bg-white border border-line-alt rounded-xl ${className}`}>
      {title && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-line-alt">
          <div className="min-w-0">
            <h2 className="typo-title-sm text-tx-strong">{title}</h2>
            {desc && <p className="mt-0.5 typo-body-xs text-tx-assistive">{desc}</p>}
          </div>
          {right}
        </div>
      )}
      {children}
    </section>
  );
}

// 둥근 세그먼트 버튼(잡화 트렌드 기간 선택과 같은 모양)
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { key: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex items-center gap-[4px] p-1 bg-fill-bg-strong border border-line-alt rounded-full">
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          aria-pressed={value === o.key}
          onClick={() => onChange(o.key)}
          className={`flex items-center justify-center px-4 py-1 rounded-full typo-body-sm transition-colors ${
            value === o.key
              ? "bg-white text-tx-strong font-semibold border border-line-alt"
              : "text-tx-alt hover:text-tx-default"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

// 변화 표시 — 신규 / +n / -n
export function ChangePill({ now, prev }: { now: number; prev: number }) {
  if (prev === 0)
    return <span className="px-2 py-0.5 rounded-full typo-label-sm bg-data-pink/10 text-data-pink">신규</span>;
  const d = now - prev;
  if (d > 0) return <span className="px-2 py-0.5 rounded-full typo-label-sm bg-rising-bg text-rising">+{d}</span>;
  if (d === 0) return <span className="px-2 typo-label-sm text-tx-assistive">–</span>;
  return <span className="px-2 py-0.5 rounded-full typo-label-sm bg-fill-bg-strong text-tx-alt">{d}</span>;
}

// ── 모니터링 매거진(FEDIT 지정, 켜고 끄기만 가능) ──
export function MagazineFilter({ on, toggle }: { on: Set<MagazineId>; toggle: (id: MagazineId) => void }) {
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-3 px-5 py-4">
        <div className="flex items-center gap-2 mr-2">
          <span className="typo-title-xs text-tx-strong">모니터링 매거진</span>
          <span
            title="매거진 목록은 FEDIT 운영팀이 관리합니다. 화면에서는 켜고 끄기만 할 수 있어요."
            className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-fill-bg-strong typo-body-xs text-tx-alt"
          >
            <Icon icon="ph:lock-simple-fill" className="size-3" />
            FEDIT 지정
          </span>
        </div>
        {MAGAZINES.map((m) => {
          const active = on.has(m.id);
          return (
            <button
              key={m.id}
              type="button"
              aria-pressed={active}
              onClick={() => toggle(m.id)}
              title={m.desc}
              className={`flex items-center gap-2 h-9 px-3 rounded-lg border transition-colors ${
                active ? "border-line-alt bg-white hover:bg-fill-hover" : "border-dashed border-line-alt bg-white opacity-45"
              }`}
            >
              <span className="rounded-full size-2.5 shrink-0" style={{ background: m.color }} />
              <span className="typo-body-sm text-tx-strong">{m.handle}</span>
              <span className="tabular-nums typo-body-xs text-tx-alt">{m.posts}</span>
            </button>
          );
        })}
      </div>
    </Card>
  );
}

// ── 수집 단계 안내 ──
const PIPELINE = [
  ["매거진 게시물 수집", "지정 매거진 계정의 게시물·캡션·태그"],
  ["브랜드 언급 추출", "@태그, 캡션 속 브랜드명, 이미지 크레딧"],
  ["브랜드몰 크롤링", "신상품, 카테고리, 컬러, 가격"],
  ["실측 사이즈 파싱", "상세페이지 사이즈표 → cm 단위로 정리"],
];

export function PipelineStrip() {
  return (
    <Card>
      <div className="grid grid-cols-4">
        {PIPELINE.map(([t, d], i) => (
          <div key={t} className={`px-5 py-4 ${i < PIPELINE.length - 1 ? "border-r border-line-alt" : ""}`}>
            <p className="typo-title-xs text-tx-strong">
              <span className="mr-1 tabular-nums text-tx-assistive">{i + 1}</span>
              {t}
            </p>
            <p className="mt-0.5 typo-body-xs text-tx-assistive">{d}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

// ── 요약 숫자 4개 ──
export function KpiRow({ items }: { items: { label: string; value: number; unit: string; note: ReactNode }[] }) {
  return (
    <div className={`grid gap-3 ${items.length <= 2 ? "grid-cols-2" : "grid-cols-4 max-[1100px]:grid-cols-2"}`}>
      {items.map((k) => (
        <div key={k.label} className="flex flex-col gap-1 p-5 bg-white border border-line-alt rounded-xl">
          <span className="typo-body-xs text-tx-alt">{k.label}</span>
          <span className="tabular-nums typo-title-xl text-tx-strong">
            {k.value.toLocaleString("ko-KR")}
            <span className="ml-0.5 typo-body-sm text-tx-assistive">{k.unit}</span>
          </span>
          <span className="typo-body-xs text-tx-assistive">{k.note}</span>
        </div>
      ))}
    </div>
  );
}

// ── 자주 언급되는 키워드(유형·색상·디테일 각 5개) ──
export function KeywordCard({ keywords, on }: { keywords: Keyword[]; on: Set<MagazineId> }) {
  const groups = Object.keys(KEYWORD_GROUP_LABEL) as KeywordGroup[];
  return (
    <Card title="자주 언급되는 키워드" desc="선택한 매거진 게시물의 캡션·태그 기준, 직전 기간 대비 순위 변화">
      <div className="grid grid-cols-3">
        {groups.map((g, gi) => {
          const inGroup = keywords.filter((k) => k.group === g);
          const now = inGroup
            .map((k) => ({ k, c: mentionCount(k.mentions, on) }))
            .filter((x) => x.c > 0)
            .sort((a, b) => b.c - a.c)
            .slice(0, 5);
          const prevRank = inGroup.filter((k) => k.prev > 0).sort((a, b) => b.prev - a.prev);
          return (
            <div key={g} className={`pb-2 min-w-0 ${gi < groups.length - 1 ? "border-r border-line-alt" : ""}`}>
              <p className="px-5 pt-4 pb-2 typo-title-xs text-tx-strong">{KEYWORD_GROUP_LABEL[g]}</p>
              {now.length === 0 && <p className="px-5 py-2 typo-body-xs text-tx-assistive">이 기간 언급 없음</p>}
              {now.map(({ k, c }, i) => {
                const before = prevRank.indexOf(k) + 1;
                const move = k.prev === 0 ? "new" : before - (i + 1);
                return (
                  <div key={k.name} className="grid grid-cols-[18px_minmax(0,1fr)_40px_32px] items-center gap-2 px-5 py-[7px] hover:bg-fill-hover">
                    <span className="tabular-nums typo-body-xs text-tx-assistive">{i + 1}</span>
                    <span className="truncate typo-body-sm text-tx-strong">{k.name}</span>
                    <span className="text-right tabular-nums typo-body-xs text-tx-alt">{c}회</span>
                    <span className="text-right typo-body-xs tabular-nums">
                      {move === "new" ? (
                        <span className="font-semibold text-data-pink">NEW</span>
                      ) : move > 0 ? (
                        <span className="text-rising" title="직전 대비 순위 상승">▲</span>
                      ) : move < 0 ? (
                        <span className="text-falling" title="직전 대비 순위 하락">▼</span>
                      ) : (
                        <span className="text-tx-assistive" title="순위 변동 없음">–</span>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

// ── 언급 브랜드 랭킹(행을 누르면 대표 상품 펼침) ──
const TH = "px-3 py-2.5 text-left typo-body-xs font-semibold text-tx-alt whitespace-nowrap border-b border-line-alt";
const TD = "px-3 py-3 whitespace-nowrap typo-body-sm text-tx-default border-b border-line-alt align-middle";

export function BrandRanking({
  rows,
  on,
  open,
  onToggle,
}: {
  rows: { b: Brand; c: number }[];
  on: Set<MagazineId>;
  open: string | null;
  onToggle: (name: string) => void;
}) {
  const max = rows[0]?.c ?? 1;
  return (
    <Card title="언급 브랜드 랭킹" desc="브랜드를 누르면 브랜드몰에서 가져온 대표 상품이 바로 아래에 펼쳐져요.">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={`${TH} pl-5`}>#</th>
              <th className={TH}>브랜드</th>
              <th className={TH}>언급 매거진</th>
              <th className={`${TH} text-right`}>언급 수</th>
              <th className={TH}>변화</th>
              <th className={TH}>주력 카테고리</th>
              <th className={`${TH} text-right`}>평균가</th>
              <th className={TH}>사이즈 체계</th>
              <th className={`${TH} text-right pr-5`}>신상품(60일)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ b, c }, i) => {
              const isOpen = open === b.name;
              return (
                <Fragment key={b.name}>
                  <tr
                    tabIndex={0}
                    aria-expanded={isOpen}
                    onClick={() => onToggle(b.name)}
                    onKeyDown={(e) => e.key === "Enter" && onToggle(b.name)}
                    className={`cursor-pointer transition-colors ${isOpen ? "bg-brand-subtle" : "hover:bg-fill-hover"}`}
                  >
                    <td className={`${TD} pl-5 tabular-nums text-tx-alt`}>
                      <Icon
                        icon="ph:caret-right-bold"
                        className={`inline mr-1 size-3 transition-transform ${isOpen ? "rotate-90 text-tx-strong" : "text-tx-assistive"}`}
                      />
                      {i + 1}
                    </td>
                    <td className={TD}>
                      <p className="typo-title-xs text-tx-strong">{b.name}</p>
                      <p className="typo-body-xs text-tx-assistive">{b.en}</p>
                    </td>
                    <td className={TD}>
                      <div className="flex gap-1">
                        {MAGAZINES.map((m) => (
                          <i
                            key={m.id}
                            title={`${m.handle} ${b.mentions[m.id]}회`}
                            className="rounded-full size-2.5 bg-line-alt"
                            style={b.mentions[m.id] && on.has(m.id) ? { background: m.color } : undefined}
                          />
                        ))}
                      </div>
                    </td>
                    <td className={`${TD} text-right tabular-nums`}>
                      <span
                        className="inline-block h-1.5 mr-2 align-middle rounded-full bg-fill-primary"
                        style={{ width: Math.round((c / max) * 48) }}
                      />
                      {c}
                    </td>
                    <td className={TD}>
                      <ChangePill now={c} prev={b.prev} />
                    </td>
                    <td className={TD}>{CATEGORY_LABEL[b.mainCat]}</td>
                    <td className={`${TD} text-right tabular-nums`}>{won(b.avgPrice)}</td>
                    <td className={`${TD} tabular-nums`}>{b.sizeSystem}</td>
                    <td className={`${TD} text-right tabular-nums pr-5`}>{b.newCount}</td>
                  </tr>
                  {isOpen && (
                    <tr>
                      <td colSpan={9} className="p-5 border-b border-line-alt bg-surface-base">
                        <BrandProducts b={b} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

// 상품 카드 실측 4칸 — 상의는 어깨·가슴·총장·소매, 팬츠는 허리·밑위·총장·밑단
const measuresOf = (b: Brand, cat: Category): [string, number | string][] => {
  const f = b.fit[cat];
  return cat === "pants"
    ? [["허리", f[0]], ["밑위", 31], ["총장", f[2]], ["밑단", 22]]
    : [["어깨", f[0]], ["가슴", f[1]], ["총장", f[2]], ["소매", f[3]]];
};

function BrandProducts({ b }: { b: Brand }) {
  const items = b.products.slice(0, 8);
  const counts = items.reduce<Partial<Record<Category, number>>>((acc, p) => ({ ...acc, [p.cat]: (acc[p.cat] ?? 0) + 1 }), {});
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="typo-title-xs text-tx-strong">
          {b.name} 브랜드몰 대표 상품 {items.length}개
        </p>
        <p className="typo-body-xs text-tx-assistive">
          {Object.entries(counts)
            .map(([k, v]) => `${CATEGORY_LABEL[k as Category]} ${v}`)
            .join(" · ")}{" "}
          · 실측은 L(또는 중간 사이즈) 기준, cm
        </p>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-3">
        {items.map((p, i) => {
          const c = b.colors[i % b.colors.length];
          return (
            <article key={p.name} className="flex flex-col overflow-hidden bg-white border border-line-alt rounded-lg">
              {/* 상품 이미지 자리 — 실데이터에선 브랜드몰 대표 이미지 */}
              <div
                className="relative flex items-start justify-between p-2 aspect-[3/4]"
                style={{ background: `linear-gradient(160deg, ${c}, color-mix(in srgb, ${c} 70%, #888))` }}
              >
                <span className="px-1.5 py-0.5 rounded bg-white typo-label-sm text-tx-strong">{CATEGORY_LABEL[p.cat]}</span>
                {p.isNew && (
                  <span className="px-1.5 py-0.5 rounded bg-white typo-label-sm text-data-pink">NEW</span>
                )}
              </div>
              <div className="flex flex-col gap-1.5 px-3 pt-2.5 pb-3">
                <p className="typo-title-xs text-tx-strong leading-snug">{p.name}</p>
                <p className="tabular-nums typo-body-sm text-tx-default">{won(p.price)}</p>
                <p className="typo-body-xs text-tx-assistive">
                  {p.color} · <span className="tabular-nums">{p.sizes}</span>
                </p>
                <div className="grid grid-cols-4 gap-0.5 pt-2 mt-0.5 text-center border-t border-line-alt">
                  {measuresOf(b, p.cat).map(([l, v]) => (
                    <div key={l} className="typo-body-xs text-tx-assistive">
                      {l}
                      <b className="block tabular-nums typo-body-sm text-tx-strong">{v}</b>
                    </div>
                  ))}
                </div>
                <p className="typo-body-xs text-tx-assistive">출처: 브랜드몰 상세페이지 사이즈표</p>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

// ── 선택 브랜드 상세 ──
export function BrandDetail({ b }: { b: Brand }) {
  const f = b.fit[b.mainCat];
  const labels = b.sizeSystem.includes("/") ? b.sizeSystem.split("/").map((s) => s.trim()) : ["S", "M", "L", "XL"];
  const mid = Math.floor((labels.length - 1) / 2) + (labels.length > 2 ? 1 : 0);
  const v = (x: number, step: number, d: number) => (x ? (x + d * step).toFixed(1) : "–");
  return (
    <Card>
      <div className="flex flex-wrap justify-between gap-4 px-5 py-4 border-b border-line-alt">
        <div>
          <h3 className="typo-title-lg text-tx-strong">{b.name}</h3>
          <p className="typo-body-xs text-tx-assistive">{b.en} · 브랜드몰 상세페이지 기준</p>
        </div>
        <div className="flex flex-wrap gap-5">
          {[
            ["평균가", won(b.avgPrice)],
            ["사이즈 체계", b.sizeSystem],
            ["기본 핏", b.fitName],
          ].map(([l, val]) => (
            <div key={l} className="typo-body-xs text-tx-alt">
              {l}
              <b className="block tabular-nums typo-title-sm text-tx-strong">{val}</b>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2.5 px-5 py-4 border-b border-line-alt">
        <p className="typo-body-xs font-semibold text-tx-alt">상품 유형 구성</p>
        <div className="flex h-2.5 overflow-hidden rounded-full bg-fill-bg-strong">
          {(Object.entries(b.mix) as [Category, number][]).map(([k, v]) => (
            <span key={k} className="h-full" style={{ width: `${v}%`, background: CATEGORY_COLOR[k] }} />
          ))}
        </div>
        <div className="flex flex-wrap gap-3 typo-body-xs text-tx-alt">
          {(Object.entries(b.mix) as [Category, number][]).map(([k, v]) => (
            <span key={k} className="flex items-center gap-1.5">
              <i className="rounded-sm size-2.5" style={{ background: CATEGORY_COLOR[k] }} />
              {CATEGORY_LABEL[k]} <span className="tabular-nums">{v}%</span>
            </span>
          ))}
        </div>
        <p className="mt-1 typo-body-xs font-semibold text-tx-alt">주요 컬러</p>
        <div className="flex flex-wrap gap-1.5">
          {b.colors.map((c) => (
            <span key={c} className="border rounded size-5 border-line-alt" style={{ background: c }} />
          ))}
        </div>
      </div>

      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th className={`${TH} pl-5`}>신상품</th>
            <th className={TH}>유형</th>
            <th className={TH}>컬러</th>
            <th className={`${TH} text-right`}>가격</th>
            <th className={`${TH} pr-5`}>사이즈</th>
          </tr>
        </thead>
        <tbody>
          {b.products
            .filter((p) => p.isNew)
            .slice(0, 4)
            .map((p) => (
              <tr key={p.name}>
                <td className={`${TD} pl-5`}>{p.name}</td>
                <td className={TD}>{CATEGORY_LABEL[p.cat]}</td>
                <td className={TD}>{p.color}</td>
                <td className={`${TD} text-right tabular-nums`}>{won(p.price)}</td>
                <td className={`${TD} pr-5 tabular-nums text-tx-assistive`}>{p.sizes}</td>
              </tr>
            ))}
        </tbody>
      </table>

      <div className="px-5 pt-4 pb-2">
        <p className="typo-title-xs text-tx-strong">대표 {CATEGORY_LABEL[b.mainCat]} 실측 (cm)</p>
        <p className="typo-body-xs text-tx-assistive">상세페이지 사이즈표에서 자동 추출, 단면 기준</p>
      </div>
      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th className={`${TH} pl-5`}>사이즈</th>
            <th className={`${TH} text-right`}>어깨</th>
            <th className={`${TH} text-right`}>가슴단면</th>
            <th className={`${TH} text-right`}>총장</th>
            <th className={`${TH} text-right pr-5`}>소매</th>
          </tr>
        </thead>
        <tbody>
          {labels.slice(0, 5).map((s, i) => {
            const d = i - mid;
            return (
              <tr key={s}>
                <td className={`${TD} pl-5 tabular-nums`}>{s}</td>
                <td className={`${TD} text-right tabular-nums`}>{v(f[0], 1.5, d)}</td>
                <td className={`${TD} text-right tabular-nums`}>{v(f[1], 2, d)}</td>
                <td className={`${TD} text-right tabular-nums`}>{v(f[2], 1.5, d)}</td>
                <td className={`${TD} text-right tabular-nums pr-5`}>{v(f[3], 1, d)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="px-5 py-3 typo-body-xs text-tx-assistive">
        리뷰를 연동하면 “소매 시보리 텐션이 강한 편”, “어깨가 넓어 드롭숄더로 떨어짐” 같은 착용 정보도 함께 붙일 수 있어요.
      </p>
    </Card>
  );
}

// ── 실측 비교(가슴단면 × 총장 산점도, 점 크기 = 어깨) ──
const CMP_CATS: Category[] = ["outer", "knit", "top"];

export function FitCompare({
  brands,
  selected,
  cat,
  setCat,
}: {
  brands: Brand[];
  selected: string;
  cat: Category;
  setCat: (c: Category) => void;
}) {
  const W = 440, H = 300, ml = 44, mr = 16, mt = 14, mb = 36;
  const xs = brands.map((b) => b.fit[cat][1]);
  const ys = brands.map((b) => b.fit[cat][2]);
  const x0 = Math.floor(Math.min(...xs) / 2) * 2 - 2, x1 = Math.ceil(Math.max(...xs) / 2) * 2 + 2;
  const y0 = Math.floor(Math.min(...ys) / 4) * 4 - 4, y1 = Math.ceil(Math.max(...ys) / 4) * 4 + 4;
  const sx = (v: number) => ml + ((v - x0) / (x1 - x0)) * (W - ml - mr);
  const sy = (v: number) => H - mb - ((v - y0) / (y1 - y0)) * (H - mt - mb);
  const xstep = x1 - x0 > 16 ? 4 : 2, ystep = y1 - y0 > 24 ? 8 : 4;
  const xt: number[] = [], yt: number[] = [];
  for (let v = x0; v <= x1; v += xstep) xt.push(v);
  for (let v = y0; v <= y1; v += ystep) yt.push(v);

  return (
    <Card
      title={`실측 비교 · ${CATEGORY_LABEL[cat]} L 기준`}
      desc="언급 브랜드의 가슴단면과 총장(cm). 점 크기는 어깨 너비예요."
      right={
        <Segmented
          label="카테고리"
          value={cat}
          onChange={setCat}
          options={CMP_CATS.map((c) => ({ key: c, label: CATEGORY_LABEL[c] }))}
        />
      }
    >
      <div className="px-5 pt-3 pb-4">
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="브랜드별 가슴단면 대비 총장 산점도">
          {xt.map((v) => (
            <g key={`x${v}`}>
              <line x1={sx(v)} x2={sx(v)} y1={mt} y2={H - mb} stroke="var(--color-line-alt)" />
              <text x={sx(v)} y={H - mb + 16} textAnchor="middle" className="fill-tx-assistive text-[11px] tabular-nums">{v}</text>
            </g>
          ))}
          {yt.map((v) => (
            <g key={`y${v}`}>
              <line x1={ml} x2={W - mr} y1={sy(v)} y2={sy(v)} stroke="var(--color-line-alt)" />
              <text x={ml - 8} y={sy(v) + 4} textAnchor="end" className="fill-tx-assistive text-[11px] tabular-nums">{v}</text>
            </g>
          ))}
          <text x={(ml + W - mr) / 2} y={H - 4} textAnchor="middle" className="fill-tx-assistive text-[11px]">가슴단면 (cm)</text>
          <text
            x={12}
            y={(mt + H - mb) / 2}
            textAnchor="middle"
            transform={`rotate(-90 12 ${(mt + H - mb) / 2})`}
            className="fill-tx-assistive text-[11px]"
          >
            총장 (cm)
          </text>
          {brands.map((b) => {
            const f = b.fit[cat];
            const isSel = b.name === selected;
            const r = Math.max(4, 3 + (f[0] - 44) * 0.6);
            return (
              <g key={b.name}>
                <circle
                  cx={sx(f[1])}
                  cy={sy(f[2])}
                  r={r}
                  fill={isSel ? "var(--color-fill-primary)" : "var(--color-icon-alt)"}
                  fillOpacity={isSel ? 0.9 : 0.35}
                />
                <text
                  x={sx(f[1]) + r + 4}
                  y={sy(f[2]) + 4}
                  className={`text-[11px] ${isSel ? "fill-tx-strong font-semibold" : "fill-tx-assistive"}`}
                >
                  {b.name}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="overflow-x-auto border-t border-line-alt">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={`${TH} pl-5`}>브랜드</th>
              <th className={TH}>대표 상품</th>
              <th className={`${TH} text-right`}>어깨</th>
              <th className={`${TH} text-right`}>가슴단면</th>
              <th className={`${TH} text-right`}>총장</th>
              <th className={`${TH} text-right`}>소매</th>
              <th className={`${TH} pr-5`}>핏</th>
            </tr>
          </thead>
          <tbody>
            {brands.map((b) => {
              const f = b.fit[cat];
              const prod = b.products.find((x) => x.cat === cat);
              return (
                <tr key={b.name} className={b.name === selected ? "bg-brand-subtle" : ""}>
                  <td className={`${TD} pl-5 font-semibold text-tx-strong`}>{b.name}</td>
                  <td className={TD}>{prod ? prod.name : <span className="text-tx-assistive">해당 유형 상품 없음</span>}</td>
                  {f.map((x, i) => (
                    <td key={i} className={`${TD} text-right tabular-nums`}>{x}</td>
                  ))}
                  <td className={`${TD} pr-5`}>{b.fitName}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

// ── 최근 매거진 게시물 ──
export function PostFeed({ posts }: { posts: MagazinePost[] }) {
  const mags = Object.fromEntries(MAGAZINES.map((m) => [m.id, m]));
  return (
    <Card title="최근 매거진 게시물" desc="게시물에서 찾은 브랜드를 칩으로 보여 줘요.">
      <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3 p-5">
        {posts.map((p) => (
          <article key={`${p.mag}-${p.date}`} className="flex flex-col overflow-hidden border border-line-alt rounded-lg">
            {/* 게시물 이미지 자리 */}
            <div className="relative flex items-end p-2.5 aspect-[4/5] bg-fill-bg-strong">
              <div className="absolute inset-0 opacity-60 bg-[repeating-linear-gradient(135deg,transparent_0_14px,var(--color-line-alt)_14px_15px)]" />
              <span className="relative typo-body-xs text-tx-assistive">게시물 이미지</span>
            </div>
            <div className="flex flex-col gap-1.5 px-3 py-2.5">
              <div className="flex justify-between typo-body-xs">
                <span className="font-semibold" style={{ color: mags[p.mag].color }}>
                  {mags[p.mag].handle}
                </span>
                <span className="tabular-nums text-tx-assistive">{p.date}</span>
              </div>
              <p className="typo-body-sm text-tx-strong">{p.title}</p>
              <div className="flex flex-wrap gap-1">
                {p.brands.map((name) => (
                  <span key={name} className="px-1.5 py-0.5 rounded bg-brand-subtle typo-label-sm text-tx-strong">
                    {name}
                  </span>
                ))}
              </div>
            </div>
          </article>
        ))}
        {posts.length === 0 && <p className="py-8 typo-body-sm text-tx-assistive">선택한 매거진의 게시물이 없어요.</p>}
      </div>
    </Card>
  );
}
