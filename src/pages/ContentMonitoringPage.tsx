import { useMemo, useState } from "react";
import { Icon } from "@iconify/react";
import { LiveBrandDetail } from "../components/contentMonitoring/liveBrandDetail";
import {
  BRANDS,
  KEYWORDS,
  MAGAZINES,
  PERIODS,
  POSTS,
  type Category,
  type MagazineId,
  type PeriodKey,
} from "@/components/contentMonitoring/mockData";
import {
  BrandDetail,
  BrandRanking,
  FitCompare,
  KeywordCard,
  KpiRow,
  MagazineFilter,
  PipelineStrip,
  PostFeed,
  Segmented,
} from "@/components/contentMonitoring/sections";
import { mentionCount } from "@/components/contentMonitoring/utils";
import {
  keywordRows,
  type LivePost,
  keywordPick,
  keywordGroupsOf,
  isAdPost,
  isFashionPost,
  prevRanks,
  periodView,
  periodOptions,
  firstPostAt,
  seasonName,
  type Period,
  mentionRows,
  magazineProfiles,
  brandHandles,
  splitPosts,
  useLiveOverview,
  type LiveOverview,
} from "@/components/contentMonitoring/liveData";
import {
  LiveKeywordCard,
  LiveMagazineFilter,
  LiveMentionRanking,
  LiveMagazineProfiles,
  LivePostFeed,
  type OriginFilter,
} from "@/components/contentMonitoring/liveSections";

// 콘텐츠 모니터링 — 고객사 맞춤 메뉴(crbl.mify.im, lib/tenant.ts).
// FEDIT이 지정한 매거진 게시물에서 언급된 브랜드를 모으고, 그 브랜드몰의 신상품·실측을 붙여 본다.
// 로컬 개발 모드에서 실데이터(public/cm-dev, scripts/sync-cm-dev.sh)가 있으면 그걸로, 없으면 예시 데이터로 그린다.
export default function ContentMonitoringPage() {
  const { data, loading } = useLiveOverview();
  if (loading) return null;
  if (data) return <LiveContentMonitoring data={data} />;
  // 로컬 개발에서 데이터가 없으면 예시 화면, 실제 사이트에서는 안내만
  if (import.meta.env.DEV) return <MockContentMonitoring />;
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-32 text-center">
      <p className="typo-title-sm text-tx-strong">매거진 언급 현황을 준비하고 있어요</p>
      <p className="typo-body-sm text-tx-assistive">잠시 후 다시 확인해 주세요.</p>
    </div>
  );
}

// ── 실데이터 화면 ──
function LiveContentMonitoring({ data: raw }: { data: LiveOverview }) {
  const origin = useMemo(() => raw.brandOrigin ?? {}, [raw]);
  // 패션과 무관한 게시물(연예·스포츠·시사 뉴스 등)은 기본으로 빼고 본다 — 토글로 다시 포함
  const [fashionOnly, setFashionOnly] = useState(true);
  // 광고·협찬 표기(#광고 #제작지원 #제품제공 …) 게시물은 화면 어디에서도 세거나 보여 주지 않는다
  const data = useMemo(
    () => ({ ...raw, posts: raw.posts.filter((p) => !isAdPost(p) && (!fashionOnly || isFashionPost(p, origin))) }),
    [raw, fashionOnly, origin],
  );
  const [originFilter, setOriginFilter] = useState<OriginFilter>("all");
  // 기간: 최근 30·60일, 월별(키워드 월간 흐름), 시즌(봄·여름·가을·겨울 브랜드 랭킹)
  // 비교 기간에 수집 기록이 없으면(예: 60일, 첫 달) ▲▼·급상승 없이 언급 순만
  const dataStart = useMemo(() => firstPostAt(data.posts), [data]);
  const opts = useMemo(() => (dataStart ? periodOptions(dataStart) : { months: [], seasons: [] }), [dataStart]);
  const [period, setPeriod] = useState<Period>({ kind: "days", days: 30 });
  const pv = useMemo(() => periodView(period, dataStart), [period, dataStart]);
  const compare = pv.compare;
  const periodTab = period.kind === "days" ? String(period.days) : period.kind;
  const [on, setOn] = useState<Set<string>>(
    () => new Set(data.magazines.map((m) => m.username)),
  );
  const [open, setOpen] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null); // 랭킹에서 누른 브랜드 → 아래 상세

  // 전체 보기에서 매거진을 누르면 그 매거진만, 그다음부터는 누를 때마다 더하고 빼기. 다 빼면 다시 전체
  const toggleMag = (u: string) =>
    setOn((prev) => {
      if (prev.size === data.magazines.length) return new Set([u]);
      const next = new Set(prev);
      if (next.has(u)) next.delete(u);
      else next.add(u);
      return next.size ? next : new Set(data.magazines.map((m) => m.username));
    });
  const showAll = () => setOn(new Set(data.magazines.map((m) => m.username)));

  const magIndex = useMemo(
    () => Object.fromEntries(data.magazines.map((m, i) => [m.username, i])),
    [data],
  );
  const magByName = useMemo(
    () => Object.fromEntries(data.magazines.map((m) => [m.username, m])),
    [data],
  );
  const magNames = useMemo(
    () => new Set(data.magazines.map((m) => m.username)),
    [data],
  );
  const w = pv;
  const allOn = useMemo(
    () => new Set(data.magazines.map((m) => m.username)),
    [data],
  );
  // 매거진 칩의 숫자는 필터와 상관없이 기간 내 게시물 수
  const magCounts = useMemo(() => {
    const { cur } = splitPosts(data.posts, w, allOn);
    return cur.reduce<Record<string, number>>(
      (acc, p) => ({ ...acc, [p.mag]: (acc[p.mag] ?? 0) + 1 }),
      {},
    );
  }, [data, w, allOn]);
  const { cur, prev } = useMemo(() => {
    const r = splitPosts(data.posts, w, on);
    return compare ? r : { cur: r.cur, prev: [] as LivePost[] };
  }, [data, w, on, compare]);
  const accounts = useMemo(() => data.accounts ?? {}, [data]);
  // 브랜드 아님(NOT)은 늘 빼고, 국적 필터를 고르면 그 국적만
  const mentionsAll = useMemo(
    () => mentionRows(cur, prev, magNames, accounts).filter((r) => origin[r.name] !== "NOT"),
    [cur, prev, magNames, accounts, origin],
  );
  const mentions = useMemo(
    () => (originFilter === "all" ? mentionsAll : mentionsAll.filter((r) => origin[r.name] === originFilter)),
    [mentionsAll, originFilter, origin],
  );
  // 매거진별 성향 — 국적 필터와 상관없이 그 매거진의 전체 브랜드로
  const magProfiles = useMemo(
    () => magazineProfiles(cur, magNames, accounts, origin),
    [cur, magNames, accounts, origin],
  );
  const handlesOf = useMemo(
    () => brandHandles(data.posts, accounts),
    [data, accounts],
  );

  const kpis = [
    {
      label: "수집 게시물",
      value: cur.length,
      unit: "개",
      note: (() => {
        const mags = new Set(cur.map((p) => p.mag)).size;
        if (!compare)
          return `매거진 ${mags}곳 · 하루 평균 ${Math.round(cur.length / pv.days)}개`;
        const d = cur.length - prev.length;
        return (
          <>
            매거진 {mags}곳 · {pv.prevLabel} 대비{" "}
            <b className="text-tx-strong">
              {d > 0 ? "+" : ""}
              {d.toLocaleString("ko-KR")}개
            </b>
          </>
        );
      })(),
    },
    {
      label: "언급 브랜드",
      value: mentionsAll.length,
      unit: "곳",
      note: !compare ? (
        `${pv.label} 동안 언급된 브랜드`
      ) : (
        <>
          이 중{" "}
          <b className="text-tx-strong">
            {mentionsAll.filter((r) => r.prev === 0).length}곳
          </b>{" "}
          신규 등장
        </>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-5 pb-10">

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="typo-title-xl text-tx-strong">매거진 언급 현황</h1>
          <p className="mt-1 tabular-nums typo-body-sm text-tx-assistive">
            {pv.label} · {pv.range}
            {!compare && period.kind !== "days" && <span className="ml-1.5">· 이전 기간 수집 기록이 부족해 증감 비교 없이 보여요</span>}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <label
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-line-alt bg-white typo-body-sm text-tx-default cursor-pointer select-none"
            title="연예·스포츠·시사 뉴스처럼 브랜드·패션 키워드·상품·가격이 하나도 없는 게시물을 뺍니다"
          >
            <input type="checkbox" className="accent-[var(--color-fill-primary)]" checked={fashionOnly} onChange={(e) => setFashionOnly(e.target.checked)} />
            패션 게시물만
          </label>
          {period.kind !== "days" && (
            <Segmented
              label={period.kind === "month" ? "월" : "시즌"}
              value={period.key}
              onChange={(key) => setPeriod({ kind: period.kind, key })}
              options={(period.kind === "month" ? opts.months : opts.seasons).map((k) => ({
                key: k,
                label: period.kind === "month" ? `${Number(k.slice(5))}월` : seasonName(k),
              }))}
            />
          )}
          <Segmented
            label="기간"
            value={periodTab}
            onChange={(v) =>
              setPeriod(
                v === "month"
                  ? { kind: "month", key: opts.months[opts.months.length - 1] }
                  : v === "season"
                  ? { kind: "season", key: opts.seasons[opts.seasons.length - 1] }
                  : { kind: "days", days: Number(v) },
              )
            }
            options={[
              { key: "30", label: "30일" },
              { key: "60", label: "60일" },
              ...(opts.months.length ? [{ key: "month", label: "월별" }] : []),
              ...(opts.seasons.length ? [{ key: "season", label: "시즌" }] : []),
            ]}
          />
        </div>
      </div>

      <div className="grid grid-cols-[260px_minmax(0,1fr)] items-start gap-5 max-[1100px]:grid-cols-1">
        <div className="sticky top-4 max-[1100px]:static">
          <LiveMagazineFilter
            magazines={data.magazines.filter((m) => magCounts[m.username])} // 이 기간 게시물 없는 매거진은 숨김
            counts={magCounts}
            on={on}
            toggle={toggleMag}
            onAll={showAll}
          />
        </div>
        <div className="flex flex-col min-w-0 gap-5">
          <KpiRow items={kpis} />
          <LiveKeywordCard
            groups={keywordGroupsOf(data.keywordGroups).map(([g, label]) => ({
              key: g,
              label,
              rows: keywordRows(cur, prev, g),
              prevRank: prevRanks(prev, keywordPick(g)),
            }))}
            compare={compare}
            magIndex={magIndex}
            curLabel={pv.label}
            prevLabel={pv.prevLabel}
          />
          <LiveMentionRanking
            rows={mentions}
            magIndex={magIndex}
            magazines={magByName}
            accounts={accounts}
            handlesOf={handlesOf}
            open={open}
            onToggle={(n) => {
              setOpen((c) => (c === n ? null : n));
              setPicked(n);
            }}
            compare={compare}
            prevLabel={pv.prevLabel}
            origin={origin}
            originFilter={originFilter}
            onOriginFilter={(v) => {
              setOriginFilter(v);
              setOpen(null);
              setPicked(null);
            }}
          />

          <LiveBrandDetail
            row={mentions.find((r) => r.name === picked) ?? mentions[0]}
            accounts={accounts}
            handles={handlesOf.get(picked ?? mentions[0]?.name ?? "") ?? []}
          />

          <LiveMagazineProfiles
            rows={magProfiles}
            magazines={magByName}
            onPick={(u) => setOn(new Set([u]))}
          />

          <LivePostFeed posts={cur} magIndex={magIndex} />
        </div>
      </div>
    </div>
  );
}

// ── 예시 데이터 화면(실데이터가 없을 때) ──
function MockContentMonitoring() {
  const [period, setPeriod] = useState<PeriodKey>("60");
  const [on, setOn] = useState<Set<MagazineId>>(
    () => new Set(MAGAZINES.map((m) => m.id)),
  );
  const [open, setOpen] = useState<string | null>(null);
  const [selected, setSelected] = useState<string>(BRANDS[0].name);
  const [cat, setCat] = useState<Category>("outer");

  // 매거진은 최소 1곳은 켜 둔다
  const toggleMag = (id: MagazineId) =>
    setOn((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        if (next.size > 1) next.delete(id);
      } else next.add(id);
      return next;
    });

  const rows = useMemo(
    () =>
      BRANDS.map((b) => ({ b, c: mentionCount(b.mentions, on) }))
        .filter((x) => x.c > 0)
        .sort((a, b) => b.c - a.c),
    [on],
  );
  const activeBrands = rows.map((r) => r.b);
  // 선택한 브랜드가 매거진 필터로 빠지면 1위 브랜드를 보여 준다
  const detail =
    activeBrands.find((b) => b.name === selected) ?? activeBrands[0];

  const kpis = [
    {
      label: "수집 게시물",
      value: MAGAZINES.filter((m) => on.has(m.id)).reduce(
        (s, m) => s + m.posts,
        0,
      ),
      unit: "개",
      note: `매거진 ${on.size}곳`,
    },
    {
      label: "언급 브랜드",
      value: rows.length,
      unit: "곳",
      note: (
        <>
          이 중{" "}
          <b className="text-tx-strong">
            {rows.filter((r) => r.b.prev === 0).length}곳
          </b>{" "}
          신규 등장
        </>
      ),
    },
    {
      label: "브랜드 언급",
      value: rows.reduce((s, r) => s + r.c, 0),
      unit: "회",
      note: "태그·캡션·크레딧 합산",
    },
    {
      label: "실측 수집 상품",
      value: rows.reduce((s, r) => s + r.b.newCount, 0),
      unit: "개",
      note: "사이즈표 정리 완료",
    },
  ];

  return (
    <div className="flex flex-col gap-5 pb-10">
      {/* 디자인 단계 안내 — 실데이터 연결 후 지운다 */}
      <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#FFF6E5] typo-body-xs text-tx-default">
        <Icon
          icon="ph:info-fill"
          className="size-4 shrink-0 text-system-warning"
        />
        예시 화면이에요. 브랜드명·수치·게시물은 모두 화면 설계용 가상
        데이터예요.
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="typo-title-xl text-tx-strong">
            매거진 언급 브랜드 현황
          </h1>
          <p className="mt-1 tabular-nums typo-body-sm text-tx-assistive">
            수집 기간 {PERIODS[period]} · 남성 타깃
          </p>
        </div>
        <Segmented
          label="기간"
          value={period}
          onChange={setPeriod}
          options={[
            { key: "30", label: "30일" },
            { key: "60", label: "60일" },
          ]}
        />
      </div>

      <MagazineFilter on={on} toggle={toggleMag} />
      <PipelineStrip />
      <KpiRow items={kpis} />
      <KeywordCard keywords={KEYWORDS} on={on} />
      <BrandRanking
        rows={rows}
        on={on}
        open={open}
        onToggle={(name) => {
          setOpen((cur) => (cur === name ? null : name));
          setSelected(name);
        }}
      />

      {detail && (
        <div className="grid grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-4 max-[1100px]:grid-cols-1">
          <BrandDetail b={detail} />
          <FitCompare
            brands={activeBrands}
            selected={detail.name}
            cat={cat}
            setCat={setCat}
          />
        </div>
      )}

      <PostFeed posts={POSTS.filter((p) => on.has(p.mag))} />
    </div>
  );
}
