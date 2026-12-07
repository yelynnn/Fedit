import { useMemo, useState } from "react";
import { Icon } from "@iconify/react";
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

// 콘텐츠 모니터링 — 고객사 맞춤 메뉴(crbl.mify.im, lib/tenant.ts).
// FEDIT이 지정한 매거진 게시물에서 언급된 브랜드를 모으고, 그 브랜드몰의 신상품·실측을 붙여 본다.
// 지금은 디자인 단계라 예시 데이터(components/contentMonitoring/mockData.ts)로 그린다.
export default function ContentMonitoringPage() {
  const [period, setPeriod] = useState<PeriodKey>("60");
  const [on, setOn] = useState<Set<MagazineId>>(() => new Set(MAGAZINES.map((m) => m.id)));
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
  const detail = activeBrands.find((b) => b.name === selected) ?? activeBrands[0];

  const kpis = [
    {
      label: "수집 게시물",
      value: MAGAZINES.filter((m) => on.has(m.id)).reduce((s, m) => s + m.posts, 0),
      unit: "개",
      note: `매거진 ${on.size}곳`,
    },
    {
      label: "언급 브랜드",
      value: rows.length,
      unit: "곳",
      note: (
        <>
          이 중 <b className="text-tx-strong">{rows.filter((r) => r.b.prev === 0).length}곳</b> 신규 등장
        </>
      ),
    },
    { label: "브랜드 언급", value: rows.reduce((s, r) => s + r.c, 0), unit: "회", note: "태그·캡션·크레딧 합산" },
    { label: "실측 수집 상품", value: rows.reduce((s, r) => s + r.b.newCount, 0), unit: "개", note: "사이즈표 정리 완료" },
  ];

  return (
    <div className="flex flex-col gap-5 pb-10">
      {/* 디자인 단계 안내 — 실데이터 연결 후 지운다 */}
      <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#FFF6E5] typo-body-xs text-tx-default">
        <Icon icon="ph:info-fill" className="size-4 shrink-0 text-system-warning" />
        예시 화면이에요. 브랜드명·수치·게시물은 모두 화면 설계용 가상 데이터예요.
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="typo-title-xl text-tx-strong">매거진 언급 브랜드 현황</h1>
          <p className="mt-1 tabular-nums typo-body-sm text-tx-assistive">수집 기간 {PERIODS[period]} · 남성 타깃</p>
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
          <FitCompare brands={activeBrands} selected={detail.name} cat={cat} setCat={setCat} />
        </div>
      )}

      <PostFeed posts={POSTS.filter((p) => on.has(p.mag))} />
    </div>
  );
}
