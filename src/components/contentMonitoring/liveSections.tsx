import { Fragment, useCallback, useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@iconify/react";
import { Card } from "./sections";
import IconButton from "@/components/common/IconButton";
import thumbUp20Icon from "@/assets/etc/thumbUp20Icon.svg";
import thumbDown20Icon from "@/assets/etc/thumbDown20Icon.svg";
import { ORIGIN_LABEL, type BrandOrigin, type MagazineProfile, PRICE_MIN_N, priceStats, liveImg, RISING_SKIP, captionTitle, isRising, risingRows, magColor, usePostFeedback, type CountRow, type LiveAccount, type LiveMagazine, type LivePost } from "./liveData";

// 콘텐츠 모니터링 — 실데이터(인스타 매거진 수집분)용 화면 조각. 모양은 sections.tsx 의 예시 화면을 따른다.

const handle = (u: string) => `@${u}`;

// ── 모니터링 매거진(FEDIT 지정, 골라 보기만) — 왼쪽 사이드 목록 ──
export function LiveMagazineFilter({
  magazines,
  counts,
  on,
  toggle,
  onAll,
}: {
  magazines: LiveMagazine[];
  counts: Record<string, number>;
  on: Set<string>;
  toggle: (u: string) => void;
  onAll: () => void;
}) {
  const all = magazines.every((m) => on.has(m.username));
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const idx = Object.fromEntries(magazines.map((m, i) => [m.username, i]));
  // 게시물 많은 순, 아직 수집 전(0개)은 맨 아래
  const sorted = [...magazines].sort((a, b) => (counts[b.username] ?? 0) - (counts[a.username] ?? 0));
  const row = "flex items-center w-full gap-2.5 px-2.5 py-1.5 rounded-lg text-left transition-colors";
  return (
    <aside className="flex flex-col gap-1 p-3 bg-white border rounded-xl border-line-alt">
      <div className="flex items-center justify-between gap-2 px-2 pt-1 pb-2">
        <span className="typo-title-xs text-tx-alt">모니터링 매거진</span>
        <span
          title="매거진 목록은 FEDIT 운영팀이 관리합니다. 화면에서는 골라 보기만 할 수 있어요."
          className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-fill-bg-strong typo-label-sm text-tx-alt"
        >
          <Icon icon="ph:lock-simple-fill" className="size-3" />
          FEDIT 지정
        </span>
      </div>
      <div className="flex flex-col gap-1 max-h-[420px] overflow-y-auto -mr-1.5 pr-1.5">
      <button type="button" aria-pressed={all} onClick={onAll} className={`${row} ${all ? "bg-brand-subtle" : "hover:bg-fill-hover"}`}>
        <span className="flex items-center justify-center rounded-full size-6 shrink-0 bg-fill-bg-strong">
          <Icon icon="ph:squares-four-fill" className="size-3.5 text-tx-alt" />
        </span>
        <span className="flex-1 min-w-0 typo-title-xs text-tx-strong">
          전체 <span className="font-normal typo-body-xs text-tx-assistive">{magazines.length}곳</span>
        </span>
        <span className="tabular-nums typo-body-sm text-tx-alt">{total}</span>
      </button>
      {sorted.map((m) => {
        const active = !all && on.has(m.username);
        const n = counts[m.username] ?? 0;
        return (
          <button
            key={m.username}
            type="button"
            aria-pressed={active}
            onClick={() => toggle(m.username)}
            title={`${m.displayName || m.name || m.username}${m.followers ? ` · 팔로워 ${m.followers.toLocaleString("ko-KR")}` : ""}${
              n === 0 ? " · 아직 수집된 게시물 없음" : ""
            }`}
            className={`${row} ${active ? "bg-brand-subtle" : "hover:bg-fill-hover"} ${!all && !active ? "opacity-50" : ""}`}
          >
            {m.picture ? (
              <MagLogo src={liveImg(m.picture)} alt={m.displayName || m.username} overlap={false} small />
            ) : (
              <span className="flex items-center justify-center size-6 shrink-0">
                <span className="rounded-full size-2.5" style={{ background: magColor(idx[m.username] ?? 0) }} />
              </span>
            )}
            <span className={`flex-1 min-w-0 truncate typo-body-sm font-semibold ${n ? "text-tx-strong" : "text-tx-assistive"}`}>
              {m.displayName || handle(m.username)}
            </span>
            <span className={`tabular-nums typo-body-sm ${n ? "text-tx-alt" : "text-tx-assistive"}`}>{n}</span>
          </button>
        );
      })}
      </div>
    </aside>
  );
}

// ── 키워드(그룹별 상위 N) ──
const KEYWORD_TOP = 10;
const pct = (r: CountRow) => Math.round((r.count / r.prev - 1) * 100);
const magCount = (r: CountRow) => Object.keys(r.byMag).length;

// 기본은 많이 언급된 순 + 직전 30일 순위 대비 ▲▼, '급상승' 탭은 증가율 순(남는 칸은 언급 순)
// 줄에는 순위·키워드·순위 변화만 둔다(5칸이라 숫자까지 넣으면 꽉 낌, 12/17). 언급 게시물 수·매거진 수는
// 키워드를 누르면 펼쳐지는 게시물 위에 크게 보여 준다(마우스를 올리면 설명에도 나옴)
export function LiveKeywordCard({
  groups,
  compare = true,
  magIndex,
  curLabel = "최근 30일",
  prevLabel = "직전 30일",
}: {
  groups: { key: string; label: string; hint?: string; rows: CountRow[]; prevRank: Map<string, number>; prefix?: string }[];
  /** false: 비교할 직전 기간 데이터가 없음(60일 보기) — 언급 순만, ▲▼·급상승 없이 */
  compare?: boolean;
  magIndex: Record<string, number>;
  /** 이번 기간·비교 기간 이름 — "11월", "10월" / "최근 30일", "직전 30일" */
  curLabel?: string;
  prevLabel?: string;
}) {
  const [modeRaw, setMode] = useState<"top" | "rising">("top");
  const mode = compare ? modeRaw : "top";
  const [picked, setPicked] = useState<{ group: string; name: string } | null>(null);
  const tab = (m: "top" | "rising", label: string) => (
    <button
      type="button"
      aria-pressed={mode === m}
      onClick={() => setMode(m)}
      className={`px-3 py-1 rounded-md typo-body-xs ${mode === m ? "bg-white text-tx-strong font-semibold shadow-sm" : "text-tx-alt"}`}
    >
      {label}
    </button>
  );
  const pickedGroup = picked && groups.find((g) => g.key === picked.group);
  const pickedRow = pickedGroup?.rows.find((r) => r.name === picked?.name);
  return (
    <Card
      title="자주 언급되는 키워드"
      desc={
        (!compare
          ? `${curLabel} 언급 순`
          : mode === "top"
          ? `${curLabel} 언급 순 · ▲▼는 ${prevLabel} 순위 대비`
          : `${prevLabel}보다 많이 늘어난 순`) + " · 키워드에 마우스를 올리면 언급 수, 누르면 게시물을 볼 수 있어요"
      }
      right={
        compare && (
        <div className="flex p-0.5 rounded-lg bg-fill-bg-strong">
          {tab("top", "많이 언급")}
          {tab("rising", "급상승")}
        </div>
        )
      }
    >
      <div className="grid grid-cols-[repeat(auto-fill,minmax(196px,1fr))]">
        {groups.map((g) => {
          const base = g.rows.filter((r) => !RISING_SKIP.has(r.name));
          // 직전 30일 순위 — 같은 목록(블랙·화이트 뺀) 안에서 직전 언급 수 순. 직전 기간에만 있던 키워드도 g.prevRank 로 반영
          const prevOrder = [...g.prevRank.entries()]
            .filter(([n]) => !RISING_SKIP.has(n))
            .sort((a, b) => a[1] - b[1])
            .map(([n]) => n);
          const prevPos = new Map(prevOrder.map((n, k) => [n, k + 1]));
          const rows = (mode === "top" ? base : risingRows(base, KEYWORD_TOP)).slice(0, KEYWORD_TOP);
          return (
            <div key={g.key} className="pb-2 min-w-0 border-b border-r border-line-alt">
              <p className="px-4 pt-4 pb-2 typo-title-xs text-tx-strong">
                {g.label}
                {g.hint && <span className="ml-1.5 font-normal typo-body-xs text-tx-assistive">{g.hint}</span>}
              </p>
              {rows.length === 0 && <p className="px-5 py-2 typo-body-xs text-tx-assistive">이 기간 언급 없음</p>}
              {rows.map((r, i) => {
                const before = prevPos.get(r.name) ?? 0;
                const move = before === 0 ? 0 : before - (i + 1);
                const fillRow = mode === "rising" && !isRising(r);
                const active = picked?.group === g.key && picked.name === r.name;
                return (
                  <button
                    type="button"
                    key={r.name}
                    aria-pressed={active}
                    onClick={() => setPicked(active ? null : { group: g.key, name: r.name })}
                    className={`group relative grid w-full text-left grid-cols-[16px_minmax(0,1fr)_auto] items-center gap-1.5 px-4 py-[7px] ${
                      active ? "bg-brand-subtle" : "hover:bg-fill-hover"
                    } ${fillRow && i > 0 && isRising(rows[i - 1]) ? "border-t border-dashed border-line-alt" : ""}`}
                  >
                    {/* 호버하면 바로 뜨는 말풍선 — 언급 게시물·매거진 수(급상승은 직전→이번도). 줄 아래에 띄우되,
                        카드가 overflow-hidden 이라 맨 아래 두 줄은 잘리지 않게 위로 */}
                    <span className={`pointer-events-none absolute left-3 z-20 hidden ${
                      i >= rows.length - 2 ? "bottom-full mb-0.5" : "top-full mt-0.5"
                    } whitespace-nowrap rounded-lg bg-black/70 px-2.5 py-1.5 typo-body-xs text-white shadow-xl backdrop-blur-md group-hover:block`}>
                      언급 게시물 <b className="tabular-nums">{r.count.toLocaleString("ko-KR")}개</b> · 매거진{" "}
                      <b className="tabular-nums">{magCount(r)}곳</b>
                      {compare && mode === "rising" && (
                        <span className="block mt-0.5 text-white/70 tabular-nums">
                          {prevLabel} {r.prev}개 → 이번 {r.count}개
                        </span>
                      )}
                    </span>
                    <span className="tabular-nums typo-body-xs text-tx-assistive">{i + 1}</span>
                    <span className={`truncate typo-body-sm ${active ? "font-semibold text-tx-strong" : "text-tx-strong"}`}>
                      {g.prefix}
                      {r.name}
                    </span>
                    {/* 비교 기간이 없을 때만 숫자(언급 게시물 수)를 둔다 — 순위 변화가 없어 빈 칸이 되므로 */}
                    {!compare && <span className="text-right tabular-nums typo-body-xs text-tx-alt whitespace-nowrap">{r.count}</span>}
                    {compare && (
                    <span className="text-right typo-body-xs tabular-nums">
                      {mode === "top" ? (
                        before === 0 ? (
                          <span className="font-semibold text-data-pink">NEW</span>
                        ) : move > 0 ? (
                          <span className="text-rising">▲{move}</span>
                        ) : move < 0 ? (
                          <span className="text-falling">▼{-move}</span>
                        ) : (
                          <span className="text-tx-assistive">–</span>
                        )
                      ) : fillRow ? (
                        <span className="text-tx-assistive">{r.prev === 0 || r.count === r.prev ? "–" : `${pct(r)}%`}</span>
                      ) : r.prev === 0 ? (
                        <span className="font-semibold text-data-pink">NEW</span>
                      ) : (
                        <span className="font-semibold text-rising">+{pct(r)}%</span>
                      )}
                    </span>
                    )}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
      {pickedGroup && pickedRow && (
        <div className="p-5 border-t border-line-alt bg-surface-base">
          {/* 키워드 이름(윗줄)과 숫자 상자(아랫줄)를 나눠 높이 어긋남 없이 구분 */}
          <div className="flex items-center justify-between gap-3 mb-3">
            <p className="typo-title-sm text-tx-strong">
              <span className="mr-1.5 font-normal typo-body-sm text-tx-alt">{pickedGroup.label}</span>
              {pickedGroup.prefix}
              {pickedRow.name}
            </p>
            <button
              type="button"
              aria-label="닫기"
              onClick={() => setPicked(null)}
              className="p-1 rounded-md text-tx-alt hover:bg-fill-hover"
            >
              <Icon icon="ph:x-bold" className="size-4" />
            </button>
          </div>
          {/* 언급 게시물·매거진 수 — 키워드 줄에서 뺀 숫자를 여기서 크게 */}
          <div className="flex flex-wrap gap-2 mb-4">
            {[
              ["언급 게시물", `${pickedRow.count.toLocaleString("ko-KR")}개`],
              ["언급 매거진", `${magCount(pickedRow)}곳`],
            ].map(([l, v]) => (
              <div key={l} className="min-w-32 px-4 py-3 bg-white border rounded-xl border-line-alt">
                <p className="typo-body-xs text-tx-alt">{l}</p>
                <b className="block mt-0.5 tabular-nums typo-title-sm text-tx-strong">{v}</b>
              </div>
            ))}
          </div>
          <PostGrid
            key={`${pickedGroup.key}:${pickedRow.name}`}
            posts={[...pickedRow.posts].sort((a, b) => b.postedAt.localeCompare(a.postedAt))}
            magIndex={magIndex}
            compact
            rows={2}
          />
        </div>
      )}
    </Card>
  );
}

// ── 언급 계정 랭킹(행을 누르면 언급한 게시물이 펼쳐짐) ──
const TH = "px-3 py-2.5 text-left typo-body-xs font-semibold text-tx-alt whitespace-nowrap border-b border-line-alt";
const TD = "px-3 py-3 whitespace-nowrap typo-body-sm text-tx-default border-b border-line-alt align-middle";

// 매거진 프로필 사진(원형) — 최대 3개 겹쳐 보이고 나머지는 +N
// 로고 가장자리가 거의 흰색이면(흰 배경 로고) 연회색 테두리를 둘러 배경과 구분한다
const whiteEdgeCache = new Map<string, boolean>();
function isWhiteEdge(img: HTMLImageElement): boolean {
  try {
    const n = 16;
    const cv = document.createElement("canvas");
    cv.width = cv.height = n;
    const ctx = cv.getContext("2d");
    if (!ctx) return false;
    ctx.drawImage(img, 0, 0, n, n);
    const d = ctx.getImageData(0, 0, n, n).data;
    let light = 0;
    let total = 0;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        // 원 안쪽 가장자리 띠만 본다 (사각형 모서리는 원 밖이라 안 보임)
        const r = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2);
        if (r < 0.75 || r > 1) continue;
        const k = (y * n + x) * 4;
        total += 1;
        if (Math.min(d[k], d[k + 1], d[k + 2]) > 232) light += 1;
      }
    return total > 0 && light / total > 0.6;
  } catch {
    return false;
  }
}

function MagLogo({ src, alt, overlap, small = false, title }: { src: string; alt: string; overlap: boolean; small?: boolean; title?: string }) {
  const [white, setWhite] = useState(() => whiteEdgeCache.get(src) ?? false);
  return (
    <img
      src={src}
      alt={alt}
      title={title}
      crossOrigin="anonymous" // 서버 이미지(다른 도메인)도 캔버스로 가장자리 색을 읽을 수 있게
      onLoad={(e) => {
        if (whiteEdgeCache.has(src)) return;
        const v = isWhiteEdge(e.currentTarget);
        whiteEdgeCache.set(src, v);
        setWhite(v);
      }}
      className={`${small ? "size-6" : "size-7"} shrink-0 rounded-full object-cover bg-fill-bg-strong ${white ? "border border-gray-200" : ""} ${overlap ? "-ml-2" : ""}`}
    />
  );
}

function MagazineAvatars({ mags, magazines, magIndex, byMag }: {
  mags: string[];
  magazines: Record<string, LiveMagazine>;
  magIndex: Record<string, number>;
  byMag: Record<string, number>;
}) {
  const sorted = [...mags].sort((a, b) => (byMag[b] ?? 0) - (byMag[a] ?? 0));
  const shown = sorted.slice(0, 5);
  const more = sorted.length - shown.length;
  return (
    <div className="flex items-center">
      {shown.map((m, i) => {
        const pic = magazines[m]?.picture;
        return pic ? (
          <MagLogo
            key={m}
            src={liveImg(pic)}
            alt={magazines[m]?.displayName || m}
            overlap={i > 0}
            title={`${magazines[m]?.displayName || handle(m)} · ${byMag[m]}회`}
          />
        ) : (
          <span
            key={m}
            className={`flex items-center justify-center rounded-full size-7 shrink-0 text-white typo-label-sm ${i ? "-ml-2" : ""}`}
            style={{ background: magColor(magIndex[m] ?? 0) }}
            title={`${magazines[m]?.displayName || handle(m)} · ${byMag[m]}회`}
          >
            {(magazines[m]?.displayName || m).slice(0, 1).toUpperCase()}
          </span>
        );
      })}
      {more > 0 && (
        <span
          className="ml-1.5 tabular-nums typo-body-xs text-tx-alt"
          title={sorted
            .slice(shown.length)
            .map((m) => `${magazines[m]?.displayName || handle(m)} · ${byMag[m]}회`)
            .join("\n")}
        >
          +{more}
        </span>
      )}
    </div>
  );
}

// 직전 기간 대비 언급 수 변화 — ▲n / ▼n / NEW / –
function ChangeArrow({ now, prev, prevLabel }: { now: number; prev: number; prevLabel: string }) {
  const t = `${prevLabel} ${prev}회`;
  if (prev === 0) return <span className="font-semibold typo-body-sm text-data-pink" title={t}>NEW</span>;
  const d = now - prev;
  if (d > 0) return <span className="tabular-nums typo-body-sm text-rising" title={t}>▲{d}</span>;
  if (d < 0) return <span className="tabular-nums typo-body-sm text-falling" title={t}>▼{-d}</span>;
  return <span className="typo-body-sm text-tx-assistive" title={t}>–</span>;
}

export type OriginFilter = "all" | "KR" | "JP" | "ETC";
const ORIGIN_TABS: [OriginFilter, string][] = [
  ["all", "전체"],
  ["KR", "국내"],
  ["JP", "일본"],
  ["ETC", "해외"],
];

const TOP_DEFAULT = 10;
const MIN_MORE = 3;

export function LiveMentionRanking({
  rows,
  magIndex,
  magazines,
  accounts,
  handlesOf,
  open,
  onToggle,
  compare = true,
  prevLabel = "직전 30일",
  origin = {},
  originFilter = "all",
  onOriginFilter,
}: {
  rows: CountRow[];
  magIndex: Record<string, number>;
  magazines: Record<string, LiveMagazine>;
  accounts: Record<string, LiveAccount>;
  handlesOf: Map<string, string[]>;
  open: string | null;
  onToggle: (name: string) => void;
  /** false: 직전 기간 데이터 없음(60일 보기) — 변화 열 숨김 */
  compare?: boolean;
  prevLabel?: string;
  /** 브랜드 국적(국내·일본·해외) — 필터 버튼과 이름 옆 표시 */
  origin?: Record<string, BrandOrigin>;
  originFilter?: OriginFilter;
  onOriginFilter?: (v: OriginFilter) => void;
}) {
  const cols = 5;
  // 상위 10개는 항상, 그 아래는 3회 이상 언급된 브랜드까지 (더 아래는 한두 게시물 운이라 순위 의미가 약함)
  // 표는 10줄 남짓 높이로 두고 안에서 세로 스크롤
  const shown = rows.filter((r, i) => i < TOP_DEFAULT || r.count >= MIN_MORE);
  return (
    <Card
      title="브랜드 랭킹"
      desc={`브랜드를 누르면 바로 아래에 언급한 게시물이 펼쳐져요.${compare ? ` ▲▼는 ${prevLabel} 언급 수 대비예요.` : ""}`}
      right={
        onOriginFilter && (
          <div className="flex p-0.5 rounded-lg bg-fill-bg-strong" role="group" aria-label="브랜드 국적">
            {ORIGIN_TABS.map(([k, label]) => (
              <button
                key={k}
                type="button"
                aria-pressed={originFilter === k}
                onClick={() => onOriginFilter(k)}
                className={`px-3 py-1 rounded-md typo-body-xs ${originFilter === k ? "bg-white text-tx-strong font-semibold shadow-sm" : "text-tx-alt"}`}
              >
                {label}
              </button>
            ))}
          </div>
        )
      }
    >
      <div className="overflow-auto max-h-[640px]">
        {/* 순위(#) 열은 좁게, 브랜드는 조금 넓게(34%), 국가·언급 매거진·언급 게시물은 남은 폭을 똑같이 */}
        <table className="w-full border-collapse table-fixed">
          <thead className="sticky top-0 z-10 bg-white">
            <tr>
              <th className={`${TH} pl-5 w-16`}>#</th>
              <th className={`${TH} w-[34%]`}>브랜드</th>
              <th className={TH}>국가</th>
              <th className={TH}>언급 매거진</th>
              {/* TH 의 text-left 와 겹치지 않게 정렬 클래스만 따로 */}
              <th className={`${TH.replace("text-left", "text-center")} pr-5`}>언급 게시물</th>

            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={cols} className="py-8 text-center typo-body-sm text-tx-assistive">
                  {originFilter === "all" ? "이 기간 캡션에서 찾은 브랜드가 없어요." : "이 기간 언급된 브랜드 중 해당 국적 브랜드가 없어요."}
                </td>
              </tr>
            )}
            {shown.map((r, i) => {
              const isOpen = open === r.name;
              const mags = Object.keys(r.byMag);
              return (
                <Fragment key={r.name}>
                  <tr
                    tabIndex={0}
                    aria-expanded={isOpen}
                    onClick={() => onToggle(r.name)}
                    onKeyDown={(e) => e.key === "Enter" && onToggle(r.name)}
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
                      {(() => {
                        const hs = handlesOf.get(r.name) ?? [];
                        const en = hs[0] ? accounts[hs[0]]?.en : "";
                        return (
                          <>
                            <p className="typo-title-xs text-tx-strong">
                              {hs[0] === r.name && !accounts[r.name] ? handle(r.name) : r.name}
                            </p>
                            <p className="typo-body-xs text-tx-assistive">
                              {en && <span className="mr-1.5">{en}</span>}
                              {hs.map((h) => (
                                <a
                                  key={h}
                                  href={`https://www.instagram.com/${h}/`}
                                  target="_blank"
                                  rel="noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  className="mr-1.5 hover:underline"
                                >
                                  {handle(h)}
                                </a>
                              ))}
                            </p>
                          </>
                        );
                      })()}
                    </td>
                    {/* 국가 — 국내·일본·해외 (서버 brand_origin.json 수동 분류). 미분류는 – */}
                    <td className={`${TD} whitespace-nowrap typo-body-sm text-tx-alt`}>
                      {origin[r.name] && origin[r.name] !== "NOT" ? ORIGIN_LABEL[origin[r.name] as Exclude<BrandOrigin, "NOT">] : "–"}
                    </td>
                    <td className={TD}>
                      <MagazineAvatars mags={mags} magazines={magazines} magIndex={magIndex} byMag={r.byMag} />
                    </td>
                    <td className={`${TD} text-center pr-5`}>
                      {/* 숫자는 가운데 기준 왼쪽 칸, 변화 화살표는 오른쪽 칸 — 숫자 자리가 흔들리지 않게 */}
                      <span className="inline-grid grid-cols-[40px_44px] items-center gap-3">
                        <span className="text-right tabular-nums">{r.count}</span>
                        <span className="text-left">{compare && <ChangeArrow now={r.count} prev={r.prev} prevLabel={prevLabel} />}</span>
                      </span>
                    </td>
                  </tr>
                  {isOpen && (
                    <tr>
                      <td colSpan={cols} className="p-5 border-b border-line-alt bg-surface-base">
                        <PostGrid posts={r.posts} magIndex={magIndex} highlight={handlesOf.get(r.name)?.[0]} highlightBrand={r.name} compact />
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

// ── 게시물 카드 그리드 ──
// 카드 칩에서 뺄 광고·협찬 표기 해시태그 (캡션 안 표시는 그대로)
const AD_TAG = /^(광고|ad|ads|sponsored|협찬|유료광고|유료광고포함|제작지원|제품제공|제품협찬|pr|유료파트너십|paidpartnership)$/i;
const shownTags = (tags: string[]) => tags.filter((h) => !AD_TAG.test(h)).slice(0, 4);

function PostGrid({
  posts,
  magIndex,
  highlight,
  compact = false,
  rows = compact ? 1 : 3,
  highlightBrand,
}: {
  posts: LivePost[];
  magIndex: Record<string, number>;
  highlight?: string;
  /** 칩에서 강조할 브랜드 이름(랭킹에서 펼친 브랜드) */
  highlightBrand?: string;
  compact?: boolean;
  /** 한 화면에 보여줄 줄 수 — 한 줄 칸 수(화면 너비에 따라 변함) × 줄 수씩 ‹ › 로 넘긴다 */
  rows?: number;
}) {
  const [openAt, setOpenAt] = useState<number | null>(null);
  const [feedback, setFeedback] = usePostFeedback();
  const [cols, setCols] = useState(compact ? 6 : 5);
  const [grid, setGrid] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!grid) return;
    const measure = () => {
      const n = getComputedStyle(grid).gridTemplateColumns.split(" ").filter(Boolean).length;
      if (n > 0) setCols(n);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(grid);
    return () => ro.disconnect();
  }, [grid]);
  const pageSize = cols * rows;
  // 첫 게시물 위치를 기억 — 화면 너비가 바뀌어 한 페이지 개수가 달라져도 보던 게시물 근처에 머문다
  const [anchor, setAnchor] = useState(0);
  const pages = Math.max(1, Math.ceil(posts.length / pageSize));
  const page = Math.min(Math.floor(anchor / pageSize), pages - 1); // 매거진 필터로 게시물이 줄어도 범위 안으로
  const start = page * pageSize;
  const setPage = (n: number) => setAnchor(n * pageSize);
  const openPost = (i: number) => {
    setOpenAt(i);
    setAnchor(i); // 크게 보기에서 넘기면 목록 페이지도 따라간다
  };
  const pagerBtn =
    "flex items-center justify-center size-8 rounded-full border border-line-alt bg-white text-tx-strong hover:border-line-default disabled:opacity-30 disabled:hover:border-line-alt";
  return (
    <>
    <div ref={setGrid} className={`grid gap-3 ${compact ? "grid-cols-[repeat(auto-fill,minmax(150px,1fr))]" : "grid-cols-[repeat(auto-fill,minmax(180px,1fr))]"}`}>
      {posts.slice(start, start + pageSize).map((p, idx) => {
        const fb = feedback[p.id];
        return (
        <div key={p.id} className="flex flex-col overflow-hidden bg-white border rounded-lg border-line-alt hover:border-line-default">
        <button
          type="button"
          onClick={() => openPost(start + idx)}
          className={`flex flex-col flex-1 text-left ${fb === "dislike" ? "opacity-40" : ""}`}
        >
          <div className="relative aspect-[4/5] bg-fill-bg-strong">
            {p.images[0] && (
              <img src={liveImg(p.images[0])} alt="" loading="lazy" className="absolute inset-0 object-cover w-full h-full" />
            )}
            {p.images.length > 1 && (
              <span className="absolute top-2 right-2 flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-black/55 typo-label-sm text-white">
                <Icon icon="ph:copy-simple-fill" className="size-3" />
                {p.images.length}
              </span>
            )}
          </div>
          <div className="flex flex-col gap-1.5 px-3 py-2.5">
            <div className="flex justify-between gap-2 typo-body-xs">
              <span className="font-semibold truncate" style={{ color: magColor(magIndex[p.mag] ?? 0) }}>
                {handle(p.mag)}
              </span>
              <span className="tabular-nums text-tx-assistive shrink-0">{p.postedAt.slice(0, 10).replaceAll("-", ".")}</span>
            </div>
            <p className="typo-body-sm text-tx-strong line-clamp-2">{captionTitle(p.caption)}</p>
            {/* 칩은 짧게: 브랜드 2개까지 + 나머지 수. 브랜드가 없으면 해시태그 2개. 전체는 크게 보기에서 */}
            {(() => {
              const bs = p.brands ?? [];
              const chips = bs.length ? bs.slice(0, 2) : shownTags(p.hashtags).slice(0, 2).map((h) => `#${h}`);
              const more = bs.length > 2 ? bs.length - 2 : 0;
              if (!chips.length) return null;
              return (
                <div className="flex flex-wrap gap-1">
                  {chips.map((c) => (
                    <span
                      key={c}
                      title={c}
                      className={`max-w-[120px] truncate px-1.5 py-px rounded typo-body-xs ${
                        c === highlightBrand
                          ? "bg-fill-primary text-white"
                          : c.startsWith("#")
                            ? "bg-fill-bg-strong text-tx-alt"
                            : "bg-brand-subtle text-tx-strong"
                      }`}
                    >
                      {c}
                    </span>
                  ))}
                  {more > 0 && <span className="px-0.5 py-px typo-body-xs text-tx-assistive">+{more}</span>}
                </div>
              );
            })()}
          </div>
        </button>
        {/* 👍/👎 — 상품 상세 '도움이 되셨나요?' 와 같은 모양. 👎 는 흐리게 두고 다음 데이터 갱신 때 빠진다(카드가 갑자기 사라지지 않게) */}
        <div className="flex items-center justify-between gap-1 px-3 pb-2 mt-auto">
          <span className="truncate typo-body-xs text-tx-assistive">{fb === "dislike" ? "다음 갱신 때 빠져요" : fb === "like" ? "도움이 됐어요" : "도움이 됐나요?"}</span>
          <div className="flex gap-1 shrink-0">
            <IconButton
              icon={thumbUp20Icon}
              label="도움이 됐어요"
              size="sm"
              shape="circle"
              className="transition-all! duration-150 active:scale-90"
              pressed={fb === "like"}
              iconColor={fb === "like" ? "#242628" : undefined}
              onClick={() => setFeedback(p.id, fb === "like" ? null : "like")}
            />
            <IconButton
              icon={thumbDown20Icon}
              label="패션 글이 아니에요"
              size="sm"
              shape="circle"
              className="transition-all! duration-150 active:scale-90"
              pressed={fb === "dislike"}
              iconColor={fb === "dislike" ? "#242628" : undefined}
              onClick={() => setFeedback(p.id, fb === "dislike" ? null : "dislike")}
            />
          </div>
        </div>
        </div>
        );
      })}
    </div>
    {pages > 1 && (
      <div className="flex items-center justify-center gap-3 mt-4">
        <button type="button" aria-label="이전 게시물" className={pagerBtn} disabled={page === 0} onClick={() => setPage(page - 1)}>
          <Icon icon="ph:caret-left-bold" className="size-4" />
        </button>
        <span className="tabular-nums typo-body-sm text-tx-alt">
          <b className="text-tx-strong">{page + 1}</b> / {pages}
        </span>
        <button type="button" aria-label="다음 게시물" className={pagerBtn} disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>
          <Icon icon="ph:caret-right-bold" className="size-4" />
        </button>
      </div>
    )}
    {openAt !== null && posts[openAt] && (
      <PostViewer
        posts={posts}
        index={openAt}
        onIndex={openPost}
        onClose={() => setOpenAt(null)}
        magIndex={magIndex}
        highlight={highlight}
      />
    )}
    </>
  );
}

// 캡션 안의 #해시태그는 색만, 찾은 계정(@계정·계정명)은 인스타 링크로 — 칩을 따로 두지 않아 중복이 없다
const TOKEN_RE = /(#[0-9A-Za-z가-힣_]+)|(@?[A-Za-z0-9][A-Za-z0-9._]{1,29})/g;

function CaptionText({ caption, mentions, highlight }: { caption: string; mentions: string[]; highlight?: string }) {
  const found = new Set(mentions);
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of caption.matchAll(TOKEN_RE)) {
    const [tok, tag] = m;
    const at = m.index ?? 0;
    const name = tag ? "" : tok.replace(/^@/, "").replace(/\.+$/, "").toLowerCase();
    if (!tag && !found.has(name)) continue;
    if (at > last) out.push(caption.slice(last, at));
    if (tag) {
      out.push(
        <span key={at} className="text-data-blue">
          {tok}
        </span>,
      );
    } else {
      const shown = tok.replace(/\.+$/, "");
      out.push(
        <a
          key={at}
          href={`https://www.instagram.com/${name}/`}
          target="_blank"
          rel="noreferrer"
          className={`font-semibold hover:underline ${name === highlight ? "px-1 rounded bg-fill-primary text-white" : "text-brand"}`}
        >
          {shown}
        </a>,
      );
      if (shown.length < tok.length) out.push(tok.slice(shown.length));
    }
    last = at + tok.length;
  }
  out.push(caption.slice(last));
  return <>{out}</>;
}

// ── 게시물 크게 보기: 가운데 모달, ←/→ 로 이미지 넘김, Esc 로 닫기 ──
function PostViewer({
  posts,
  index,
  onIndex,
  onClose,
  magIndex,
  highlight,
}: {
  posts: LivePost[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
  magIndex: Record<string, number>;
  highlight?: string;
}) {
  const p = posts[index];
  const [img, setImg] = useState(0);
  useEffect(() => setImg(0), [p.id]);
  const n = p.images.length;
  const prev = useCallback(() => setImg((i) => Math.max(0, i - 1)), []);
  const next = useCallback(() => setImg((i) => Math.min(n - 1, i + 1)), [n]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") prev();
      else if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose, prev, next]);

  // 다음 장 미리 받아 두기
  useEffect(() => {
    if (img + 1 < n) new Image().src = liveImg(p.images[img + 1]);
  }, [img, n, p.images]);

  const arrow = "absolute top-1/2 -translate-y-1/2 flex items-center justify-center size-10 rounded-full bg-white/90 text-tx-strong shadow hover:bg-white disabled:opacity-0";
  return createPortal(
    <div className="fixed inset-0 z-[1000] flex items-center justify-center p-6 bg-black/70" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className="relative flex max-h-[92vh] w-full max-w-[1080px] overflow-hidden bg-white rounded-xl max-[900px]:flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 이미지 */}
        <div className="relative flex items-center justify-center flex-1 min-w-0 bg-black">
          {n > 0 ? (
            <img
              key={p.images[img]}
              src={liveImg(p.images[img])}
              alt={`${img + 1}/${n}`}
              className="max-h-[92vh] max-w-full object-contain max-[900px]:max-h-[60vh]"
            />
          ) : (
            <span className="p-10 typo-body-sm text-white/70">이미지 없음</span>
          )}
          {n > 1 && (
            <>
              <button type="button" aria-label="이전 이미지" onClick={prev} disabled={img === 0} className={`${arrow} left-3`}>
                <Icon icon="ph:caret-left-bold" className="size-5" />
              </button>
              <button type="button" aria-label="다음 이미지" onClick={next} disabled={img === n - 1} className={`${arrow} right-3`}>
                <Icon icon="ph:caret-right-bold" className="size-5" />
              </button>
              <div className="absolute flex gap-1.5 -translate-x-1/2 bottom-3 left-1/2">
                {p.images.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={`${i + 1}번째 이미지`}
                    onClick={() => setImg(i)}
                    className={`size-1.5 rounded-full ${i === img ? "bg-white" : "bg-white/40"}`}
                  />
                ))}
              </div>
              <span className="absolute px-2 py-0.5 rounded-full top-3 left-3 bg-black/55 tabular-nums typo-label-sm text-white">
                {img + 1} / {n}
              </span>
            </>
          )}
        </div>

        {/* 정보 */}
        <aside className="flex flex-col w-[340px] shrink-0 min-h-0 border-l border-line-alt max-[900px]:w-full max-[900px]:border-l-0 max-[900px]:border-t">
          <div className="flex items-center justify-between gap-2 px-5 py-4 border-b border-line-alt">
            <div className="min-w-0">
              <p className="font-semibold truncate typo-body-sm" style={{ color: magColor(magIndex[p.mag] ?? 0) }}>
                {handle(p.mag)}
              </p>
              <p className="tabular-nums typo-body-xs text-tx-assistive">{p.postedAt.replace("T", " ").replaceAll("-", ".")}</p>
            </div>
            <button type="button" aria-label="닫기" onClick={onClose} className="p-1 rounded-md text-tx-alt hover:bg-fill-hover">
              <Icon icon="ph:x-bold" className="size-5" />
            </button>
          </div>
          <div className="flex-1 min-h-0 px-5 py-4 overflow-y-auto">
            <p className="whitespace-pre-line break-words typo-body-sm text-tx-default">
              {p.caption ? <CaptionText caption={p.caption} mentions={p.mentions} highlight={highlight} /> : "(캡션 없음)"}
            </p>
          </div>
          <div className="flex items-center justify-between gap-2 px-5 py-3 border-t border-line-alt">
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => onIndex(index - 1)}
                disabled={index === 0}
                className="px-2 py-1 rounded-md typo-body-xs text-tx-alt hover:bg-fill-hover disabled:opacity-30"
              >
                ‹ 이전 게시물
              </button>
              <button
                type="button"
                onClick={() => onIndex(index + 1)}
                disabled={index === posts.length - 1}
                className="px-2 py-1 rounded-md typo-body-xs text-tx-alt hover:bg-fill-hover disabled:opacity-30"
              >
                다음 게시물 ›
              </button>
            </div>
            <a
              href={p.permalink}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 typo-body-xs text-tx-alt hover:text-tx-strong"
            >
              인스타 원본
              <Icon icon="ph:arrow-square-out" className="size-3.5" />
            </a>
          </div>
        </aside>
      </div>
    </div>,
    document.body,
  );
}

// ── 최근 매거진 게시물 ──
export function LivePostFeed({ posts, magIndex }: { posts: LivePost[]; magIndex: Record<string, number> }) {
  return (
    <Card title="최근 매거진 게시물" desc={`전체 ${posts.length}개 · 최신순`}>
      <div className="p-5">
        {posts.length ? (
          <PostGrid posts={posts} magIndex={magIndex} />
        ) : (
          <p className="py-8 typo-body-sm text-tx-assistive">선택한 매거진의 게시물이 없어요.</p>
        )}
      </div>
    </Card>
  );
}

// ── 매거진별 성향 — 협력사 마케팅 채널 고를 때 보는 표 ──
const ORIGIN_COLOR: Record<Exclude<BrandOrigin, "NOT">, string> = {
  KR: "var(--color-data-blue-default)",
  JP: "var(--color-data-orange-default)",
  ETC: "var(--color-data-violet-default)",
};
const won = (x: number) => (x >= 10000 ? `${Math.round(x / 1000) / 10}만` : `${Math.round(x / 1000)}천`);

export function LiveMagazineProfiles({
  rows,
  magazines,
  onPick,
}: {
  rows: MagazineProfile[];
  magazines: Record<string, LiveMagazine>;
  /** 매거진 이름을 누르면 왼쪽 필터를 그 매거진만으로 */
  onPick?: (mag: string) => void;
}) {
  const chip = "inline-flex items-center px-2 py-0.5 rounded-md bg-fill-bg-strong typo-body-xs text-tx-default";
  return (
    <Card
      title="매거진별 성향"
      desc={`매거진마다 자주 소개하는 브랜드·상품 유형·가격대예요. 브랜드·유형은 2회 이상 나온 것만, 가격대는 캡션·이미지에 가격이 적힌 게시물이 ${PRICE_MIN_N}건 이상일 때만 보여 줘요.`}
      right={
        <div className="flex items-center gap-3 typo-body-xs text-tx-alt">
          {(Object.keys(ORIGIN_COLOR) as (keyof typeof ORIGIN_COLOR)[]).map((k) => (
            <span key={k} className="flex items-center gap-1">
              <span className="rounded-sm size-2.5" style={{ background: ORIGIN_COLOR[k] }} />
              {ORIGIN_LABEL[k]}
            </span>
          ))}
        </div>
      }
    >
      <div className="overflow-auto max-h-[640px]">
        <table className="w-full border-collapse">
          <thead className="sticky top-0 z-10 bg-white">
            <tr>
              <th className={`${TH} pl-5`}>매거진</th>
              <th className={TH.replace("text-left", "text-right")}>게시물</th>
              <th className={TH}>주요 브랜드</th>
              <th className={TH}>브랜드 국적</th>
              <th className={TH}>주요 유형</th>
              <th className={`${TH} pr-5`}>가격대</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="py-8 text-center typo-body-sm text-tx-assistive">
                  이 기간 게시물이 없어요.
                </td>
              </tr>
            )}
            {rows.map((r) => {
              const m = magazines[r.mag];
              const oTotal = r.origins.KR + r.origins.JP + r.origins.ETC;
              const ps = r.prices.length >= PRICE_MIN_N ? priceStats(r.prices) : null;
              return (
                <tr key={r.mag} className="hover:bg-fill-hover">
                  <td className={`${TD} pl-5`}>
                    <button
                      type="button"
                      onClick={() => onPick?.(r.mag)}
                      title="이 매거진만 보기"
                      className="flex items-center gap-2 text-left"
                    >
                      {m?.picture && <MagLogo src={liveImg(m.picture)} alt={m.displayName || r.mag} overlap={false} small />}
                      <span>
                        <span className="block typo-title-xs text-tx-strong">{m?.displayName || handle(r.mag)}</span>
                        {m?.followers ? (
                          <span className="block typo-body-xs text-tx-assistive">팔로워 {m.followers.toLocaleString("ko-KR")}</span>
                        ) : null}
                      </span>
                    </button>
                  </td>
                  <td className={`${TD} text-right tabular-nums`}>
                    {r.posts}
                    <span className="block typo-body-xs text-tx-assistive">브랜드 {r.brandPosts}</span>
                  </td>
                  <td className={`${TD} whitespace-normal`}>
                    <div className="flex flex-wrap gap-1 max-w-[260px]">
                      {r.brands.length ? (
                        r.brands.map(([b, n]) => (
                          <span key={b} className={chip}>
                            {b}
                            <span className="ml-1 tabular-nums text-tx-assistive">{n}</span>
                          </span>
                        ))
                      ) : (
                        <span className="typo-body-xs text-tx-assistive">반복 소개 브랜드 없음</span>
                      )}
                    </div>
                  </td>
                  <td className={TD}>
                    {oTotal ? (
                      <div
                        className="w-[120px]"
                        title={(Object.keys(ORIGIN_COLOR) as (keyof typeof ORIGIN_COLOR)[])
                          .map((k) => `${ORIGIN_LABEL[k]} ${Math.round((r.origins[k] / oTotal) * 100)}%`)
                          .join(" · ")}
                      >
                        <div className="flex h-2 overflow-hidden rounded-full bg-fill-bg-strong">
                          {(Object.keys(ORIGIN_COLOR) as (keyof typeof ORIGIN_COLOR)[]).map((k) =>
                            r.origins[k] ? (
                              <span key={k} style={{ width: `${(r.origins[k] / oTotal) * 100}%`, background: ORIGIN_COLOR[k] }} />
                            ) : null,
                          )}
                        </div>
                        <p className="mt-1 tabular-nums typo-body-xs text-tx-alt">
                          국내 {Math.round((r.origins.KR / oTotal) * 100)}%
                          <span className="text-tx-assistive"> · 언급 {oTotal}</span>
                        </p>
                      </div>
                    ) : (
                      <span className="typo-body-xs text-tx-assistive">–</span>
                    )}
                  </td>
                  <td className={`${TD} whitespace-normal`}>
                    <div className="flex flex-wrap gap-1 max-w-[200px]">
                      {r.items.length ? (
                        r.items.map(([it, n]) => (
                          <span key={it} className={chip}>
                            {it}
                            <span className="ml-1 tabular-nums text-tx-assistive">{n}</span>
                          </span>
                        ))
                      ) : (
                        <span className="typo-body-xs text-tx-assistive">–</span>
                      )}
                    </div>
                  </td>
                  <td className={`${TD} pr-5 tabular-nums`}>
                    {ps ? (
                      <>
                        <span className="typo-title-xs text-tx-strong">{won(ps.p25)}~{won(ps.p75)}원</span>
                        <span className="block typo-body-xs text-tx-assistive">
                          중간 {won(ps.median)}원 · {r.prices.length}건
                        </span>
                      </>
                    ) : (
                      <span className="typo-body-xs text-tx-assistive">
                        가격 표기 적음{r.prices.length ? ` (${r.prices.length}건)` : ""}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
