import { useEffect, useMemo, useState } from "react";
import { Icon } from "@iconify/react";
import SubTitleBox from "@/components/main/SubTitleBox";
import FilterDropdown from "@/components/commerce/FilterDropdown";
import defaultImg from "@/assets/logo/defaultImg.svg";
// 데이터 — 백엔드 GET /commerce-trend(서버 수집기 /home/fedit/commerce_trend 의 최신 스냅샷).
// 플랫폼 판매 랭킹(가방·신발·액세서리 × 최근 7일·30일). 유형·색·소재는 수집기에서 분류해 온다.
import { GetCommerceTrend } from "@/apis/CommerceTrendAPI";

type Period = "7" | "30";
type Category = "가방" | "신발" | "잡화";

interface RankItem {
  platform: string;
  category: Category;
  period: Period;
  rank: number;
  id: string;
  brand: string;
  name: string;
  sub: string;
  type: string | null;
  detail: string | null;
  colors: string[];
  periodLabel?: string; // 실시간·일간처럼 7일·30일이 아닌 원래 기간(에이블리·지그재그)
  materialsDetail?: string[]; // 상세 상품정보고시 '소재'에서 뽑은 소재(29CM·W컨셉, 서버 fetch_material.py)
  materialRaw?: string; // 상세 고시 소재 원문(예: COW LEATHER, 울 70% 폴리에스터 30%)
  price: number | null;
  discount: number | null;
  likes: number | null;
  reviews: number | null;
  rating: number | null;
  thumbnail: string | null;
  url: string | null;
}

interface Snapshot {
  asOf: string;
  topN: number;
  items: RankItem[];
  searchVolume?: { asOf: string; byDetail: Record<string, number> };
}

// ── 같은 모델 묶기 ──────────────────────────────────────────────
// 'NOA MEDIUM 3COLORS'·'NOA LARGE 3COLORS', 색만 다른 같은 상품이 랭킹에 여러 줄로 올라오면 그 유형 점수가 부풀려진다.
// 브랜드 + 상품명에서 태그([단독]·(9차))·색·사이즈·옵션 수·품번을 뗀 이름이 같으면 한 모델로 보고,
// 가장 높은 순위 한 줄만 점수에 쓴다. 색은 각 옵션의 대표색을 모아 모델 하나가 1표를 나눠 갖는다.
const COLOR_WORDS =
  "블랙|화이트|아이보리|크림|베이지|브라운|카멜|그레이|차콜|네이비|블루|스카이블루|버건디|와인|레드|핑크|카키|올리브|그린|민트|옐로우|퍼플|라벤더|실버|골드|오렌지|초코|모카|코코아|체스넛|체스트넛|샌드|오트밀|멜란지|" +
  "black|white|ivory|cream|beige|brown|camel|tan|gr[ae]y|charcoal|navy|blue|sky|burgundy|wine|red|pink|khaki|olive|green|mint|yellow|butter|purple|lavender|silver|gold|orange|choco(late)?|mocha|cocoa|chestnut|sand|oat(meal)?|melange|ebony|plum|leopard";
const COLOR_RX = new RegExp(`(${COLOR_WORDS})`, "gi");
function modelKey(it: RankItem) {
  let n = (it.name || "").toLowerCase();
  n = n.replace(/\[[^\]]*\]|\([^)]*\)|【[^】]*】/g, " "); // [단독]·(9차)·(BLACK)
  n = n.replace(/\d+\s*(colou?rs?|컬러|색|pcs?|종)/g, " "); // 3COLORS·18컬러
  n = n.replace(COLOR_RX, " ");
  n = n.replace(/\b(small|medium|large|big|x?s|x?l|m)\b|스몰|미디엄|라지|빅/g, " "); // 사이즈
  n = n.replace(/\b[a-z]*\d{3,}[a-z0-9-]*\b/g, " "); // 품번(1174470-che, sd2520bk)
  n = n.replace(/[^가-힣a-z0-9]+/g, " ").trim();
  return `${it.platform}|${it.category}|${it.period}|${it.brand}|${n || it.id}`;
}
interface ModelItem extends RankItem {
  variants: number; // 묶인 옵션 수(1이면 단일 상품)
  options: RankItem[]; // 묶인 옵션들(순위순) — 색을 고르면 그 색 옵션의 사진·이름·순위로 보여 준다
  mk: string; // 기간을 뺀 모델 키 — 7일·30일 랭킹 사이에서 같은 모델인지 비교(신규 진입 판정)
}
function collapse(items: RankItem[]): ModelItem[] {
  const groups = new Map<string, RankItem[]>();
  for (const it of items) {
    const k = modelKey(it);
    groups.set(k, [...(groups.get(k) ?? []), it]);
  }
  return [...groups.values()].map((vs) => {
    const best = vs.reduce((a, b) => (b.rank < a.rank ? b : a));
    // 대표색: 상품마다 첫 번째 색 하나(이름·사진·W컨셉 색 옵션 모두 같은 기준). 옵션별 대표색을 모은다
    const mains = [...new Set(vs.map((v) => v.colors[0]).filter(Boolean))];
    return {
      ...best,
      colors: mains,
      likes: vs.some((v) => v.likes != null) ? Math.max(...vs.map((v) => v.likes ?? 0)) : null,
      materialsDetail: [...new Set(vs.flatMap((v) => v.materialsDetail ?? []))],
      variants: vs.length,
      options: [...vs].sort((a, b) => a.rank - b.rank),
      mk: modelKey(best).replace(`|${best.period}|`, "|"),
    };
  });
}
// API 로 받은 스냅샷을 화면에서 쓰는 모양으로 한 번 정리해 둔다(같은 모델 묶기·플랫폼 준비 여부·검색량).
// 아래 계산 함수들이 모듈 값으로 참조하므로, 화면(CommerceTrendView)은 initData 이후에만 그린다.
let DATA: Omit<Snapshot, "items"> & { items: ModelItem[] } = { asOf: "", topN: 100, items: [] };
// 세부 유형별 네이버 월간 검색량(트렌드지수와 같은 마피아넷 출처)
let SEARCH: Record<string, number> = {};
function initData(raw: Snapshot) {
  const g = new Map<string, RankItem[]>();
  for (const it of raw.items ?? []) {
    const k = `${it.platform}|${it.category}|${it.period}`;
    g.set(k, [...(g.get(k) ?? []), it]);
  }
  DATA = { ...raw, items: [...g.values()].flatMap((vs) => collapse(vs)) };
  SEARCH = DATA.searchVolume?.byDetail ?? {};
  const has = new Set(DATA.items.map((it) => it.platform));
  PLATFORMS = PLATFORM_KEYS.map((key) => ({ key, ready: has.has(key) }));
}

const CATEGORIES: { key: Category; label: string }[] = [
  { key: "가방", label: "가방" },
  { key: "신발", label: "신발" },
  { key: "잡화", label: "액세서리" },
];
// 무신사는 서버 IP 차단으로 수집을 멈춰 둔 상태 — 자리만 두고 비활성
// 데이터에 그 플랫폼 상품이 있으면 '준비 완료'. 무신사(다른 수집)·지그재그·에이블리(수동 내보내기)는 들어오면 자동으로 켜진다
const PLATFORM_KEYS = ["29CM", "W컨셉", "무신사", "지그재그", "에이블리"];
let PLATFORMS: { key: string; ready: boolean }[] = PLATFORM_KEYS.map((key) => ({ key, ready: false }));
const PERIODS: { key: Period; label: string }[] = [
  { key: "7", label: "최근 7일" },
  { key: "30", label: "최근 30일" },
];

// 색 이름 → 화면 색(데이터 분류 기준과 같은 이름)
const SWATCH: Record<string, string> = {
  블랙: "#191919", 화이트: "#F5F5F0", 아이보리: "#ECE4D2", 베이지: "#D6C4A6", 브라운: "#785032", 카멜: "#B07C48",
  그레이: "#969696", 차콜: "#464648", 네이비: "#232D50", 블루: "#3C6EBE", 스카이블루: "#96BEE6", 버건디: "#6E1E2D",
  레드: "#BE2828", 핑크: "#E8AAB9", 카키: "#6E6E46", 그린: "#3C8250", 옐로우: "#EBCD5A", 퍼플: "#825AA0",
  실버: "#C3C5C8", 골드: "#C8AA64", 오렌지: "#E68232", 멀티: "conic-gradient(#BE2828,#EBCD5A,#3C8250,#3C6EBE,#825AA0,#BE2828)",
};
// 기본색(블랙·화이트 계열) — 트렌드 컬러에서 뺀다
const BASIC_COLORS = new Set(["블랙", "화이트", "아이보리"]);
const LIGHT = new Set(["화이트", "아이보리", "베이지", "실버", "옐로우", "스카이블루"]);

// 순위 가중 점수 — 1위 1점, N위 1/N점. 유형·색 단위로 더한다
const weight = (rank: number, n: number) => (n + 1 - rank) / n;

// 색은 상품 하나가 여러 색(W컨셉 색 옵션)이면 1을 색 수로 나눠 센다
// 유형은 세부 유형 단위로 바로 보여 준다(호보백·어그부츠 등). 규칙상 남은 "숄더백(기본)"·"부츠(기타)"는 "숄더백"·"부츠"로
const detailLabel = (d: string) => d.replace(/\((기본|기타)\)$/, "");

function score(items: RankItem[], key: "type" | "detail" | "color") {
  // 양말·스타킹처럼 뺀 상품이 있어도 순위는 플랫폼 원래 순위라, 개수 대신 수집 범위(상위 N)로 가중한다
  const n = DATA.topN || 100;
  const sums = new Map<string, { score: number; count: number }>();
  for (const it of items) {
    const keys = key === "color" ? it.colors : it[key] ? [it[key] as string] : [];
    for (const k of keys) {
      const cur = sums.get(k) ?? { score: 0, count: 0 };
      cur.score += weight(it.rank, n) / keys.length;
      cur.count += 1 / keys.length;
      sums.set(k, cur);
    }
  }
  return [...sums.entries()]
    .map(([name, v]) => ({ name, ...v }))
    .sort((a, b) => b.score - a.score);
}

// 순위(뜨는 유형·요약)에 올리는 최소 랭킹 상품 수
const MIN_RANKED = 3;

// 소재·디테일 키워드 — 상품명에 들어간 말로 판정(사진·상세 소재 정보는 아님)
// '퍼'·'울'·'털'은 앞 글자가 한글이 아닐 때(띄어쓰기·기호·맨 앞)나 정해진 말 뒤일 때만 본다 —
// 슬리'퍼'·로'퍼'·슈'퍼'브레이크, 겨'울'·물방'울'을 소재로 잘못 세지 않게(2026-12-01 점검)
const MATERIALS: { name: string; rx: RegExp }[] = [
  { name: "스웨이드", rx: /스웨이드|suede|누벅|nubuck/i },
  {
    name: "퍼·시어링",
    rx: /(?:^|[^가-힣]|페이크|에코|리얼|래빗|폭스|밍크|토끼|라쿤)퍼(?![프플펙즐])|(?:^|[^가-힣])털(?!실)|(?<![a-z])fur(?![a-z])|시어링|shearling|무톤|양털|뽀글|플리스|fleece|fluffy|fuzzy|퍼지(?!걸)/i,
  },
  { name: "레더", rx: /레더|leather|가죽/i },
  {
    name: "니트·울",
    rx: /니트|knit|(?:^|[^가-힣]|램스|메리노|버진)울(?![트산퉁프])|(?<![a-z])wool(?![a-z])|캐시미어|cashmere|앙고라|angora|알파카|alpaca|모헤어|mohair/i,
  },
  { name: "나일론", rx: /나일론|nylon/i },
  { name: "퀼팅·패딩", rx: /퀼팅|quilt|패딩|padded|padding|푸퍼|puffer/i },
  { name: "캔버스·데님", rx: /캔버스|canvas|데님|denim/i },
  // 코듀로이는 캔버스·데님과 다른 원단이라 따로(2026-12-01 사용자 지적)
  { name: "코듀로이", rx: /코듀로이|corduroy|코듀\s|cordu(?!roy)/i },
  { name: "벨벳·새틴", rx: /벨벳|velvet|새틴|satin|실크|silk/i },
  { name: "진주·비즈", rx: /진주|pearl|비즈|(?<![a-z])beads?(?![a-z])|큐빅|원석/i },
];
// 상품명 판정 + 상세 고시 소재(29CM·W컨셉)를 합친다 — 상품명에 소재가 없는 상품도 상세에 있으면 잡힌다
const materialsOf = (it: RankItem) => [
  ...new Set([...MATERIALS.filter((m) => m.rx.test(it.name)).map((m) => m.name), ...(it.materialsDetail ?? [])]),
];

// 가격대 구간 — 잡화 판매가 분포를 보기 좋은 단위
const PRICE_BANDS: { label: string; min: number; max: number }[] = [
  { label: "~3만", min: 0, max: 30000 },
  { label: "3~6만", min: 30000, max: 60000 },
  { label: "6~10만", min: 60000, max: 100000 },
  { label: "10~20만", min: 100000, max: 200000 },
  { label: "20만~", min: 200000, max: Infinity },
];
const inBand = (it: RankItem, label: string) => {
  const b = PRICE_BANDS.find((x) => x.label === label);
  const p = it.price ?? 0;
  return !!b && p > 0 && p >= b.min && p < b.max;
};
const median = (xs: number[]) => {
  const v = xs.filter((x) => x > 0).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : Math.round((v[m - 1] + v[m]) / 2);
};
const manwon = (n: number | null) =>
  n == null ? "-" : n >= 10000 ? `${(n / 10000).toFixed(n >= 100000 ? 0 : 1)}만 원` : `${n.toLocaleString("ko-KR")}원`;
// 유형 하나의 가격·브랜드 요약 — 중위가, 평균 할인율, 상위 브랜드 비중(같은 모델은 하나로 센 기준)
function typeStats(items: RankItem[]) {
  const brands = new Map<string, number>();
  for (const it of items) if (it.brand) brands.set(it.brand, (brands.get(it.brand) ?? 0) + 1);
  const top = [...brands].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([name, n]) => ({ name, pct: Math.round((n / (items.length || 1)) * 100) }));
  const discounts = items.map((it) => it.discount ?? 0);
  const liked = items.filter((it) => it.likes != null);
  const reviewed = items.filter((it) => (it.reviews ?? 0) > 0);
  const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);
  return {
    bestRank: items.length ? Math.min(...items.map((it) => it.rank)) : 0,
    avgRank: avg(items.map((it) => it.rank)) ?? 0,
    avgLikes: liked.length ? avg(liked.map((it) => it.likes ?? 0)) : null, // 찜을 주지 않는 플랫폼은 null
    avgReviews: reviewed.length ? avg(reviewed.map((it) => it.reviews ?? 0)) : null,
    median: median(items.map((it) => it.price ?? 0)),
    discount: discounts.length ? Math.round(discounts.reduce((a, b) => a + b, 0) / discounts.length) : 0,
    topBrands: top,
    brandCount: brands.size,
  };
}

const won = (n: number | null) => (n ? `${n.toLocaleString("ko-KR")}원` : "");
const compact = (n: number | null) =>
  !n ? "0" : n >= 10000 ? `${(n / 10000).toFixed(n >= 100000 ? 0 : 1)}만` : n.toLocaleString("ko-KR");

function Swatch({ name, size = 12 }: { name: string; size?: number }) {
  const bg = SWATCH[name] ?? "#E4E4E4";
  return (
    <span
      className={`inline-block shrink-0 rounded-[3px] ${LIGHT.has(name) ? "ring-1 ring-inset ring-line-alt" : ""}`}
      style={{ width: size, height: size, background: bg }}
    />
  );
}

function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: T; label: string; disabled?: boolean }[];
  value: T;
  onChange: (v: T) => void;
}) {
  // RankBox 카테고리 토글과 같은 알약형 세그먼트
  return (
    <div className="flex items-center gap-[4px] p-1 bg-fill-bg-strong border border-line-alt rounded-full">
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          disabled={o.disabled}
          onClick={() => onChange(o.key)}
          className={`flex justify-center items-center px-5 py-1 rounded-full typo-body-sm transition-colors ${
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

// 플랫폼 한 칸 — 유형·색 선택은 칸마다 따로 둔다(29CM에서 고른 색이 W컨셉에 번지지 않게)
// 관심지수(0–100) = 판매 랭킹 50% + 찜 30% + 검색량 20%. 세 값은 각각 그 랭킹 안에서 1위를 1로 맞춘다(찜이 없으면 판매 71% + 검색 29%)
interface Interest {
  index: number; // 관심지수(0–100)
  sales: number; // 그중 판매 랭킹 몫
  likes: number; // 찜 몫(찜이 없는 플랫폼은 0)
  search: number; // 검색량 몫
}
function interest(items: RankItem[]): Map<string, Interest> {
  const n = DATA.topN || 100;
  const m = new Map<string, { sales: number; likes: number }>();
  for (const it of items) {
    if (!it.detail) continue;
    const cur = m.get(it.detail) ?? { sales: 0, likes: 0 };
    cur.sales += weight(it.rank, n);
    cur.likes += it.likes ?? 0;
    m.set(it.detail, cur);
  }
  const vals = [...m.values()];
  const maxS = Math.max(...vals.map((v) => v.sales), 1e-9);
  const maxL = Math.max(...vals.map((v) => v.likes), 1);
  const maxQ = Math.max(...[...m.keys()].map((k) => SEARCH[k] ?? 0), 1);
  // 찜 수가 없는 플랫폼(무신사·지그재그·에이블리)은 판매 50 : 검색 20 비율 그대로 100점 만점으로 다시 맞춘다
  const hasLikes = items.some((it) => (it.likes ?? 0) > 0);
  const [ws, wl, wq] = hasLikes ? [50, 30, 20] : [50 / 0.7, 0, 20 / 0.7];
  return new Map(
    [...m].map(([k, v]) => {
      const sales = ws * (v.sales / maxS);
      const likes = wl * (v.likes / maxL);
      const search = wq * ((SEARCH[k] ?? 0) / maxQ);
      return [k, { index: Math.round(sales + likes + search), sales: Math.round(sales), likes: Math.round(likes), search: Math.round(search) }];
    }),
  );
}

// 증감 — 최근 7일 판매 랭킹 비중이 최근 30일보다 얼마나 늘었나(%). 30일 랭킹에 없던 유형은 NEW, 변화 없음은 '-' 
// 판매 랭킹 비중 — 유형별 순위 가중 점수 ÷ 전체. 증감은 이 값으로 본다
// (관심지수는 1위를 기준으로 맞춘 점수라 1위는 늘 비슷해 0%로 고정되고, 찜·검색량은 기간마다 같은 값이라서)
function salesShare(items: RankItem[]) {
  const sc = score(items, "detail");
  const tot = sc.reduce((a, t) => a + t.score, 0) || 1;
  return new Map(sc.map((t) => [t.name, t.score / tot]));
}

// noBase: 그 플랫폼에 30일 랭킹 자체가 없으면(실시간만 있는 에이블리·지그재그) 비교 불가라 '-'
function Delta({ now, base, noBase }: { now?: number; base?: number; noBase?: boolean }) {
  if (!now || noBase) return <span className="text-tx-assistive">-</span>;
  if (!base) return <span className="text-rising">NEW</span>;
  const d = Math.round(((now - base) / base) * 100);
  if (d === 0) return <span className="text-tx-assistive">-</span>;
  return <span className={d > 0 ? "text-rising" : "text-falling"}>{d > 0 ? "▲" : "▼"}{Math.abs(d)}%</span>;
}

function PlatformColumn({
  platform,
  items,
  items7,
  items30,
  minCount,
  noData,
  newKeys,
}: {
  newKeys: Set<string> | null; // 최근 7일에만 있는(30일 랭킹에 없던) 모델 키. 비교할 30일 데이터가 없으면 null
  platform: string;
  items: ModelItem[];
  items7: RankItem[];
  items30: RankItem[];
  minCount: number;
  noData?: boolean;
}) {
  const [typeFilter, setTypeFilter] = useState<string | null>(null);
  const [colorFilter, setColorFilter] = useState<string | null>(null);
  const [priceFilter, setPriceFilter] = useState<string | null>(null);
  const [newOnly, setNewOnly] = useState(false);
  const isNew = (it: ModelItem) => !!newKeys && newKeys.has(it.mk);
  const toggleType = (t: string) => setTypeFilter((cur) => (cur === t ? null : t));
  const toggleColor = (c: string) => setColorFilter((cur) => (cur === c ? null : c));
  const idx = interest(items);
  // 랭킹 상품이 너무 적은 유형은 검색량 몫만으로 순위에 올라와서(예: 캐리어 2개) 순위에서 뺀다. 세부 유형을 직접 골랐으면 모두 보여 준다
  const counts = items.reduce<Record<string, number>>((m, it) => (it.detail ? ((m[it.detail] = (m[it.detail] ?? 0) + 1), m) : m), {});
  const types = [...idx]
    .map(([name, v]) => ({ name, ...v }))
    .filter((t) => (counts[t.name] ?? 0) >= minCount)
    .sort((a, b) => b.index - a.index);
  // 색은 비중(개수) 순 — 막대·칩 순서가 % 순서와 맞게
  const colors = score(items, "color").sort((a, b) => b.count - a.count);
  const share7 = salesShare(items7);
  const share30 = salesShare(items30);
  const colorTotal = colors.reduce((a, c) => a + c.count, 0) || 1;
  // 칸 안 조건(유형·색·가격대)까지 건 목록 — 신규 진입 수도 이 조건 안에서 센다
  const conditioned = items.filter(
    (it) =>
      (!typeFilter || it.detail === typeFilter) &&
      (!colorFilter || it.colors.includes(colorFilter)) &&
      (!priceFilter || inBand(it, priceFilter)),
  );
  const newCount = newKeys ? conditioned.filter(isNew).length : 0;
  const filtered = newOnly ? conditioned.filter(isNew) : conditioned;
  if (items.length === 0)
    return (
      <div className="flex flex-col min-w-0 bg-white border border-line-alt rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-line-alt">
          <h3 className="typo-title-lg text-tx-strong">{platform}</h3>
          <span className="typo-body-xs text-tx-assistive">판매 랭킹 기준 · 0개</span>
        </div>
        <p className="flex items-center justify-center flex-1 px-6 py-16 text-center typo-body-sm text-tx-assistive">
          {noData ? `${platform}는 이 기간 랭킹이 아직 없어요.` : `고른 세부 유형이 이 기간 ${platform} 판매 랭킹에 없어요.`}
        </p>
      </div>
    );
  return (
    <div className="flex flex-col min-w-0 bg-white border border-line-alt rounded-xl overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-line-alt">
        <h3 className="typo-title-lg text-tx-strong">{platform}</h3>
        <span className="typo-body-xs text-tx-assistive">
          {items[0]?.periodLabel ? `${items[0].periodLabel} 랭킹` : "판매 랭킹 기준"} · 상품 {items.length}개
        </span>
      </div>

      {/* 뜨는 유형 */}
      <div className="px-5 py-4 border-b border-line-alt">
        <div className="flex items-center justify-between mb-3">
          <h4 className="typo-title-sm text-tx-alt">뜨는 유형 TOP 5</h4>
          <span className="typo-body-xs text-tx-assistive">관심지수 · 증감(판매 비중, 7일 vs 30일)</span>
        </div>
        <ul className="flex flex-col gap-1">
          {types.slice(0, 5).map((t, i) => {
            const active = typeFilter === t.name;
            return (
              <li key={t.name} className="relative group">
                <button
                  type="button"
                  onClick={() => toggleType(t.name)}
                  className={`grid w-full grid-cols-[18px_120px_1fr_28px_52px] items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors ${
                    active ? "bg-brand-subtle" : "hover:bg-fill-hover"
                  }`}
                >
                  <span className="typo-body-xs text-tx-assistive">{i + 1}</span>
                  <span className={`truncate typo-body-sm ${active ? "text-tx-strong font-semibold" : "text-tx-default"}`}>
                    {detailLabel(t.name)}
                    <span className="ml-1 typo-body-xs font-normal text-tx-assistive">{counts[t.name]}</span>
                  </span>
                  <span className="h-2 overflow-hidden rounded-full bg-fill-bg-strong">
                    <span
                      className="block h-full rounded-full"
                      style={{
                        width: `${t.index}%`,
                        background: active ? "var(--color-fill-primary-normal)" : "var(--color-data-blue-default)",
                      }}
                    />
                  </span>
                  <span className="text-right typo-body-sm text-tx-default tabular-nums">{t.index}</span>
                  <span className="text-right typo-body-xs tabular-nums">
                    <Delta now={share7.get(t.name)} base={share30.get(t.name)} noBase={items30.length === 0} />
                  </span>
                </button>
                {/* 유형 상세 — 마우스를 올리면 점수 대신 실제 값(상품 수·순위·찜·리뷰·검색량·가격·브랜드)을 보여 준다 */}
                {(() => {
                  const its = items.filter((it) => it.detail === t.name);
                  const st = typeStats(its);
                  const row = (label: string, value: string) => (
                    <p className="flex justify-between gap-3">
                      <span className="shrink-0 text-tx-alt">{label}</span>
                      <span className="truncate text-right tabular-nums text-tx-default">{value}</span>
                    </p>
                  );
                  return (
                    <div className="pointer-events-none absolute left-8 top-full z-20 mt-1 hidden w-[250px] flex-col gap-1 rounded-lg border border-line-normal-alternative bg-white p-3 typo-body-xs [filter:drop-shadow(0_8px_16px_rgba(0,0,0,0.12))] group-hover:flex">
                      <p className="mb-0.5 typo-title-xs text-tx-strong">{detailLabel(t.name)}</p>
                      {row("랭킹 상품", `${its.length}개 · 최고 ${st.bestRank}위 · 평균 ${st.avgRank}위`)}
                      {row("평균 찜 수", st.avgLikes == null ? "제공 안 됨" : `${st.avgLikes.toLocaleString("ko-KR")}`)}
                      {st.avgReviews != null && row("평균 리뷰 수", `${st.avgReviews.toLocaleString("ko-KR")}`)}
                      {row("월간 검색량", `${(SEARCH[t.name] ?? 0).toLocaleString("ko-KR")}회`)}
                      {row("중위가 · 평균 할인", `${manwon(st.median)} · ${st.discount}%`)}
                      <div className="pt-1.5 mt-0.5 border-t border-line-alt">
                        {row("상위 브랜드", st.topBrands.map((x) => `${x.name} ${x.pct}%`).join(", ") || "-")}
                      </div>
                    </div>
                  );
                })()}
              </li>
            );
          })}
        </ul>
      </div>

      {/* 인기 색상 */}
      <div className="px-5 py-4 border-b border-line-alt">
        <h4 className="mb-3 typo-title-sm text-tx-alt">인기 색상</h4>
        <div className="flex h-4 gap-[2px] mb-3 overflow-hidden rounded-full">
          {/* 막대는 상위 10색 + 나머지(기타). 색 칸을 누르면 그 색 상품만 본다 */}
          {[
            ...colors.slice(0, 10),
            { name: "기타", count: colors.slice(10).reduce((a, c) => a + c.count, 0), score: 0 },
          ]
            .filter((c) => c.count > 0)
            .map((c) => {
              const isEtc = c.name === "기타";
              const on = colorFilter === c.name;
              const dim = colorFilter !== null && !on;
              return (
                <button
                  key={c.name}
                  type="button"
                  disabled={isEtc}
                  onClick={() => toggleColor(c.name)}
                  title={`${c.name} ${Math.round((c.count / colorTotal) * 100)}%`}
                  aria-label={`${c.name} 상품 보기`}
                  className={`h-full min-w-[3px] transition-opacity ${isEtc ? "cursor-default" : "cursor-pointer hover:opacity-80"} ${dim ? "opacity-30" : ""}`}
                  style={{
                    width: `${(c.count / colorTotal) * 100}%`,
                    background: isEtc
                      ? "var(--color-fill-normal-interaction-inactive)"
                      : (SWATCH[c.name] ?? "#E4E4E4").startsWith("conic")
                        ? "linear-gradient(90deg,#BE2828,#EBCD5A,#3C8250,#3C6EBE,#825AA0)"
                        : SWATCH[c.name] ?? "#E4E4E4",
                    boxShadow: LIGHT.has(c.name) ? "inset 0 0 0 1px var(--color-line-normal-alternative)" : undefined,
                  }}
                />
              );
            })}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {colors.slice(0, 5).map((c) => {
            const active = colorFilter === c.name;
            return (
              <button
                key={c.name}
                type="button"
                onClick={() => toggleColor(c.name)}
                className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 typo-body-xs transition-colors ${
                  active
                    ? "border-fill-primary bg-fill-primary text-white"
                    : "border-line-alt bg-white text-tx-neutral hover:bg-fill-bg-strong"
                }`}
              >
                <Swatch name={c.name} size={10} />
                {c.name}
                <span className={active ? "text-white/80" : "text-tx-assistive"}>
                  {Math.round((c.count / colorTotal) * 100)}%
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 가격대 — 랭킹 상품 판매가 분포(같은 모델은 하나로). 유형을 고르면 그 유형 안에서. 막대를 누르면 그 가격대 상품만 */}
      {(() => {
        const base = typeFilter ? items.filter((it) => it.detail === typeFilter) : items;
        const priced = base.filter((it) => (it.price ?? 0) > 0);
        const bands = PRICE_BANDS.map((b) => ({ label: b.label, n: priced.filter((it) => inBand(it, b.label)).length }));
        const maxN = Math.max(...bands.map((b) => b.n), 1);
        const st = typeStats(base);
        return (
          <div className="px-5 py-4 border-b border-line-alt">
            <div className="flex items-center justify-between mb-3">
              <h4 className="typo-title-sm text-tx-alt">
                가격대{typeFilter && <span className="ml-1.5 text-tx-default">· {detailLabel(typeFilter)}</span>}
              </h4>
              <span className="typo-body-xs text-tx-assistive">
                중위가 {manwon(st.median)} · 평균 할인 {st.discount}%
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {bands.map((b) => {
                const on = priceFilter === b.label;
                const dim = priceFilter !== null && !on;
                return (
                  <button
                    key={b.label}
                    type="button"
                    disabled={b.n === 0}
                    onClick={() => setPriceFilter((cur) => (cur === b.label ? null : b.label))}
                    aria-label={`${b.label}원 상품 보기`}
                    className={`group/band flex flex-col items-center justify-end h-[84px] gap-1 rounded-md pt-1 transition-colors ${
                      b.n === 0 ? "cursor-default" : "hover:bg-fill-hover"
                    } ${dim ? "opacity-40" : ""}`}
                  >
                    <span className={`typo-body-xs tabular-nums ${on ? "text-tx-strong font-semibold" : "text-tx-assistive"}`}>
                      {priced.length ? Math.round((b.n / priced.length) * 100) : 0}%
                    </span>
                    <span
                      className="w-[80%] rounded-t-[3px]"
                      style={{
                        height: `${(b.n / maxN) * 40}px`,
                        background: on ? "var(--color-fill-primary-normal)" : "var(--color-data-blue-medium)",
                      }}
                    />
                    <span className={`typo-body-xs ${on ? "text-tx-strong font-semibold" : "text-tx-alt"}`}>{b.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* 인기 상품 */}
      <div className="flex flex-col flex-1 px-5 py-4">
        <div className="flex items-center justify-between mb-3">
          <h4 className="typo-title-sm text-tx-alt">
            인기 상품
            {(typeFilter || colorFilter || priceFilter) && (
              <span className="ml-1.5 text-tx-default">
                · {[typeFilter && detailLabel(typeFilter), colorFilter, priceFilter && `${priceFilter}원`].filter(Boolean).join(" · ")}
              </span>
            )}
            {(typeFilter || colorFilter || priceFilter) && (
              <button
                type="button"
                onClick={() => {
                  setTypeFilter(null);
                  setColorFilter(null);
                  setPriceFilter(null);
                }}
                className="ml-2 typo-body-xs text-tx-assistive underline underline-offset-2 hover:text-tx-neutral"
              >
                전체 보기
              </button>
            )}
          </h4>
          <span className="flex items-center gap-2 typo-body-xs text-tx-assistive">
            {/* 신규 진입 — 최근 7일 랭킹에만 있는 모델(30일 랭킹 데이터가 있을 때만) */}
            {newKeys && (newCount > 0 || newOnly) && (
              <button
                type="button"
                onClick={() => setNewOnly((v) => !v)}
                className={`rounded-full border px-2 py-0.5 transition-colors ${
                  newOnly ? "border-rising bg-rising-bg text-rising" : "border-line-alt text-tx-alt hover:bg-fill-bg-strong"
                }`}
              >
                신규 진입 {newCount}
              </button>
            )}
            {filtered.length}개
          </span>
        </div>
        {filtered.length === 0 ? (
          <p className="py-8 text-center typo-body-sm text-tx-assistive">
            이 조건의 상품이 {platform} 랭킹에 없어요.
          </p>
        ) : (
          <ul className="flex flex-col gap-3 h-[420px] overflow-y-auto pr-1 [scrollbar-width:thin]">
            {filtered.map((m) => {
              // 색을 고른 상태면, 같은 모델 옵션 중 그 색이 대표색인 옵션(가장 높은 순위)의 사진·이름·가격·링크로 보여 준다
              const it: RankItem = (colorFilter && m.options?.find((o) => o.colors[0] === colorFilter)) || m;
              return (
              <li key={`${m.platform}-${m.id}`}>
                <a
                  href={it.url ?? undefined}
                  target="_blank"
                  rel="noreferrer"
                  className="grid grid-cols-[56px_1fr] items-center gap-3 rounded-md transition-colors hover:bg-fill-hover"
                >
                  <div className="relative size-14 overflow-hidden rounded-[4px] border border-line-subtle bg-fill-bg-strong">
                    <img
                      src={it.thumbnail || defaultImg}
                      alt=""
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.currentTarget.src = defaultImg;
                      }}
                      className="object-cover size-full"
                    />
                    <span className="absolute left-0 top-0 flex h-[19px] min-w-[19px] items-center justify-center bg-fill-primary-normal px-1 typo-body-xs text-white">
                      {it.rank}
                    </span>
                    {isNew(m) && (
                      <span className="absolute bottom-0 left-0 right-0 bg-rising py-px text-center text-[10px] font-semibold leading-[14px] text-white">
                        NEW
                      </span>
                    )}
                  </div>
                  <div className="flex flex-col min-w-0 gap-0.5">
                    <span className="truncate typo-body-xs text-tx-alt">{it.brand}</span>
                    <span className="truncate typo-title-sm text-tx-neutral">
                      {it.name}
                      {m.variants > 1 && (
                        <span className="ml-1 typo-body-xs font-normal text-tx-assistive">외 옵션 {m.variants - 1}개</span>
                      )}
                    </span>
                    <span className="flex items-center gap-2 typo-body-xs text-tx-alt">
                      {it.discount ? <span className="text-rising">{Math.round(it.discount)}%</span> : null}
                      <span className="text-tx-default">{won(it.price)}</span>
                      {/* 찜 수를 주지 않는 플랫폼(무신사 등)은 찜 대신 리뷰 수를 보여 준다 */}
                      {it.likes != null ? (
                        <span className="flex items-center gap-0.5">
                          <Icon icon="ph:heart" className="size-3" />
                          {compact(it.likes)}
                        </span>
                      ) : it.reviews ? (
                        <span>리뷰 {compact(it.reviews)}</span>
                      ) : null}
                      {it.detail && <span className="truncate">{detailLabel(it.detail)}</span>}
                      {m.colors.length > 0 && (
                        <span className="flex items-center gap-1">
                          {m.colors.slice(0, 4).map((c) => (
                            <Swatch key={c} name={c} size={9} />
                          ))}
                          {colorFilter && m.colors.length > 1 ? `${colorFilter} 외 ${m.colors.length - 1}색` : m.colors.length === 1 ? m.colors[0] : `${m.colors.length}색`}
                        </span>
                      )}
                    </span>
                  </div>
                </a>
              </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

const VIEW_KEY = "commerce-trend:view";
function loadView(): { category: Category; period: Period; platforms: string[]; details: string[]; mats: string[] } {
  const fallback = { category: "가방" as Category, period: "7" as Period, platforms: [] as string[], details: [] as string[], mats: [] as string[] };
  try {
    const v = JSON.parse(localStorage.getItem(VIEW_KEY) || "null");
    if (!v) return fallback;
    return {
      category: CATEGORIES.some((c) => c.key === v.category) ? v.category : fallback.category,
      period: v.period === "30" ? "30" : "7",
      platforms: Array.isArray(v.platforms) ? v.platforms.filter((p: string) => PLATFORMS.some((x) => x.key === p && x.ready)) : [],
      // 저장해 둔 세부 유형이 지금 그 분류 데이터에 없으면(분류표 변경 등) 버린다
      details: Array.isArray(v.details)
        ? v.details.filter((d: string) => DATA.items.some((it) => it.category === v.category && it.detail === d))
        : [],
      mats: Array.isArray(v.mats) ? v.mats.filter((m: string) => MATERIALS.some((x) => x.name === m)) : [],
    };
  } catch {
    return fallback;
  }
}

function CommerceTrendView() {
  // 새로고침해도 보던 분류·기간·플랫폼·세부 유형·소재 필터가 남게 브라우저에 기억해 둔다(저장이 막혀 있으면 기본값으로)
  const saved = useMemo(loadView, []);
  const [category, setCategory] = useState<Category>(saved.category);
  const [period, setPeriod] = useState<Period>(saved.period);
  const [platforms, setPlatforms] = useState<Set<string>>(new Set(saved.platforms));
  // 세부 유형 필터(여러 개) — 고르면 순위·색·상품·요약을 모두 그 유형들 안에서만 계산한다. 비우면 전체
  const [details, setDetails] = useState<Set<string>>(new Set(saved.details));
  const changeCategory = (c: Category) => {
    setCategory(c);
    setDetails(new Set());
    setMats(new Set());
  };
  const toggleDetail = (d: string) =>
    setDetails((prev) => {
      const next = new Set(prev);
      if (next.has(d)) next.delete(d);
      else next.add(d);
      return next;
    });
  // 소재 필터(여러 개) — 고른 소재 중 하나라도 상품명에 있으면 남긴다. 세부 유형 필터와 함께 걸린다
  const [mats, setMats] = useState<Set<string>>(new Set(saved.mats));
  useEffect(() => {
    try {
      localStorage.setItem(
        VIEW_KEY,
        JSON.stringify({ category, period, platforms: [...platforms], details: [...details], mats: [...mats] }),
      );
    } catch {
      /* 저장 불가(시크릿 모드 등) — 무시 */
    }
  }, [category, period, platforms, details, mats]);
  const toggleMat = (m: string) =>
    setMats((prev) => {
      const next = new Set(prev);
      if (next.has(m)) next.delete(m);
      else next.add(m);
      return next;
    });
  const inDetail = (it: RankItem) =>
    (details.size === 0 || (!!it.detail && details.has(it.detail))) &&
    (mats.size === 0 || materialsOf(it).some((m) => mats.has(m)));
  const detailKey = [...details].sort().join("|") + "#" + [...mats].sort().join("|");
  // 소재 드롭다운 목록 — 이 분류·기간 랭킹에 실제로 나온 소재만(개수는 플랫폼 합)
  const matItems = useMemo(() => {
    const c = new Map<string, number>();
    for (const it of DATA.items) {
      if (it.category !== category || it.period !== period) continue;
      for (const m of materialsOf(it)) c.set(m, (c.get(m) ?? 0) + 1);
    }
    return MATERIALS.map((m) => ({ value: m.name, count: c.get(m.name) ?? 0 })).filter((m) => m.count > 0);
  }, [category, period]);
  // 드롭다운 목록 — 이 분류·기간에 실제로 나온 세부 유형만, 유형별로 묶어서(개수는 두 플랫폼 랭킹 합)
  const detailGroups = useMemo(() => {
    const g = new Map<string, Map<string, number>>();
    for (const it of DATA.items) {
      if (it.category !== category || it.period !== period || !it.type || !it.detail) continue;
      const m = g.get(it.type) ?? new Map<string, number>();
      m.set(it.detail, (m.get(it.detail) ?? 0) + 1);
      g.set(it.type, m);
    }
    return [...g]
      .map(([name, m]) => ({ name, total: [...m.values()].reduce((a, b) => a + b, 0), items: [...m].map(([value, count]) => ({ value, count })).sort((a, b) => b.count - a.count) }))
      .sort((a, b) => b.total - a.total);
  }, [category, period]);
  const togglePlatform = (p: string) => {
    setPlatforms((prev) => {
      const next = new Set(prev);
      if (next.has(p)) next.delete(p);
      else next.add(p);
      return next;
    });
  };

  const byPlatform = useMemo(() => {
    const out: Record<string, ModelItem[]> = {};
    for (const p of PLATFORMS) {
      out[p.key] = DATA.items
        .filter((it) => it.platform === p.key && it.category === category && it.period === period && inDetail(it))
        .sort((a, b) => a.rank - b.rank);
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, period, detailKey]);

  // 하나도 안 고르면 전체(준비된 플랫폼 모두)
  const shown = PLATFORMS.filter((p) => p.ready && (platforms.size === 0 || platforms.has(p.key)));

  // 요약 — 고른 플랫폼들의 평균
  //  · 공통 1위 유형: 플랫폼별 관심지수의 평균
  //  · 가장 많이 오른 유형: 같은 날 수집한 최근 7일 관심지수 vs 최근 30일 관심지수(플랫폼 평균)
  //  · 색: 플랫폼별 대표색 비중의 평균 — 트렌드 컬러(블랙·화이트 계열 제외 상위 3)와 기본색 1위
  const summary = useMemo(() => {
    const keys = shown.map((p) => p.key);
    const pick = (plat: string, per: Period) =>
      DATA.items.filter((it) => it.platform === plat && it.category === category && it.period === per && inDetail(it));
    const avg = (m: Map<string, number>) => new Map([...m].map(([k, v]) => [k, v / (keys.length || 1)]));
    // 플랫폼별 관심지수 — 평균은 그 유형이 있는 플랫폼끼리만 낸다(없는 플랫폼을 0으로 넣으면 값이 반토막 난다)
    const minCount = details.size || mats.size ? 1 : MIN_RANKED;
    const perPlat = (per: Period | null) =>
      keys.map((k) => {
        const its = per ? pick(k, per) : byPlatform[k];
        const cnt = its.reduce<Record<string, number>>((m, it) => (it.detail ? ((m[it.detail] = (m[it.detail] ?? 0) + 1), m) : m), {});
        return new Map([...interest(its)].filter(([name]) => (cnt[name] ?? 0) >= minCount).map(([name, v]) => [name, v.index]));
      });
    const sumIdx = (per: Period | null) => {
      const m = new Map<string, number[]>();
      for (const idx of perPlat(per)) for (const [name, v] of idx) m.set(name, [...(m.get(name) ?? []), v]);
      return new Map([...m].map(([k, vs]) => [k, vs.reduce((a, b) => a + b, 0) / vs.length]));
    };
    // '공통 1위'는 2개 플랫폼 이상에 있는 유형 중에서 고른다(한 플랫폼에만 있는 유형이 평균 덕에 1위가 되지 않게)
    const presence = new Map<string, number>();
    for (const idx of perPlat(null)) for (const name of idx.keys()) presence.set(name, (presence.get(name) ?? 0) + 1);
    const need = Math.min(2, keys.filter((k) => byPlatform[k].length > 0).length);
    const topType = [...sumIdx(null)].filter(([k]) => (presence.get(k) ?? 0) >= need).sort((a, b) => b[1] - a[1])[0];
    // 증감은 7일·30일 랭킹에 모두 있는 플랫폼끼리 비교해 평균. 30일 관심지수 10 미만은 작은 변화로도 크게 튀어서 뺀다
    // 증감은 판매 랭킹 비중(7일 vs 30일)으로 — 칸의 ▲▼와 같은 기준. 30일 비중 3% 미만은 작은 변화로 크게 튀어서 뺀다
    const shareOf = (per: Period) =>
      keys.map((k) => {
        const its = pick(k, per);
        const cnt = its.reduce<Record<string, number>>((m, it) => (it.detail ? ((m[it.detail] = (m[it.detail] ?? 0) + 1), m) : m), {});
        return new Map([...salesShare(its)].filter(([name]) => (cnt[name] ?? 0) >= minCount));
      });
    const p7 = shareOf("7");
    const p30 = shareOf("30");
    const deltas = new Map<string, number[]>();
    p7.forEach((sh7, i) => {
      for (const [name, v] of sh7) {
        const base = p30[i].get(name);
        if (base === undefined || base < 0.03) continue;
        deltas.set(name, [...(deltas.get(name) ?? []), ((v - base) / base) * 100]);
      }
    });
    const rise = [...deltas]
      .map(([k, ds]) => [k, ds.reduce((a, b) => a + b, 0) / ds.length] as const)
      .sort((a, b) => b[1] - a[1])[0];
    const colors = new Map<string, number>();
    for (const k of keys) {
      const sc = score(byPlatform[k], "color");
      const tot = sc.reduce((a, c) => a + c.count, 0) || 1;
      for (const c of sc) colors.set(c.name, (colors.get(c.name) ?? 0) + c.count / tot);
    }
    const colorRank = [...avg(colors)].sort((a, b) => b[1] - a[1]);
    const topColor = colorRank[0];
    // 트렌드 컬러 — 블랙·화이트 계열(블랙·화이트·아이보리)을 뺀 상위 색. '1위 색상'이 늘 블랙이라 실제 색 흐름은 여기서 본다
    const trendColors = colorRank.filter(([c]) => !BASIC_COLORS.has(c) && c !== "멀티").slice(0, 3);
    return {
      trendColors: trendColors.map(([c, v]) => ({ name: c, pct: Math.round(v * 100) })),
      topType: topType ? detailLabel(topType[0]) : undefined,
      topIndex: topType ? Math.round(topType[1]) : 0,
      rise: rise && rise[1] > 0 ? { name: detailLabel(rise[0]), pct: Math.round(rise[1]) } : null,
      topColor: topColor?.[0],
      topColorPct: topColor ? Math.round(topColor[1] * 100) : 0,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [byPlatform, platforms, category, detailKey]);

  const catLabel = CATEGORIES.find((c) => c.key === category)?.label ?? category;

  return (
    <div className="flex flex-col w-full gap-6">
      <section className="w-full">
        {/* 제목 줄 — 오른쪽에 기간 토글 */}
        <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
          <SubTitleBox
            title={`플랫폼 ${catLabel} 트렌드`}
            label="플랫폼 랭킹"
            infoText="플랫폼 판매 랭킹·찜·검색량으로 유형별 관심도를 계산했어요."
          />
          <Segmented options={PERIODS} value={period} onChange={(v) => setPeriod(v)} />
        </div>

        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => changeCategory(c.key)}
                className={`flex h-[38px] justify-center items-center px-3 py-2 rounded-md typo-body-md transition-colors ${
                  category === c.key
                    ? "bg-fill-primary text-white"
                    : "bg-white text-tx-neutral border border-line-alt hover:bg-fill-bg-strong"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <FilterDropdown
              label="세부 유형"
              groups={detailGroups.map((g) => ({ name: g.name, items: g.items }))}
              selected={details}
              onToggle={toggleDetail}
              renderLabel={detailLabel}
              onClear={() => setDetails(new Set())}
            />
            <FilterDropdown
              label="소재"
              groups={[{ items: matItems }]}
              selected={mats}
              onToggle={toggleMat}
              onClear={() => setMats(new Set())}
            />
            <span className="w-px h-5 mx-1 bg-line-alt" />
            <span className="typo-label-sm text-tx-alt">플랫폼</span>
            {PLATFORMS.map((p) => {
              const on = p.ready && platforms.has(p.key);
              return (
                <button
                  key={p.key}
                  type="button"
                  disabled={!p.ready}
                  onClick={() => togglePlatform(p.key)}
                  title={p.ready ? undefined : "수집 준비 중이에요"}
                  className={`flex h-[34px] items-center gap-1.5 rounded-full border px-3 typo-body-sm transition-colors ${
                    !p.ready
                      ? "border-line-alt bg-fill-bg-strong text-tx-assistive cursor-not-allowed"
                      : on
                        ? "border-fill-primary bg-fill-primary text-white"
                        : "border-line-alt bg-white text-tx-neutral hover:bg-fill-bg-strong"
                  }`}
                >
                  {on && <Icon icon="ph:check-bold" className="size-3.5" />}
                  {p.key}
                  {!p.ready && <span className="typo-body-xs">준비 중</span>}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 요약 */}
      <section className="grid grid-cols-3 gap-4">
        <div className="flex flex-col gap-1 p-5 bg-white border border-line-alt rounded-xl">
          <span className="typo-body-sm text-tx-alt">
            {shown.length > 1 ? "커머스 공통 " : `${shown[0]?.key ?? ""} `}1위 {catLabel} 유형
          </span>
          <span className="typo-title-xl text-tx-strong">{summary.topType ?? "-"}</span>
          <span className="typo-body-xs text-tx-assistive">{shown.length > 1 ? "평균 " : ""}관심지수 {summary.topIndex}</span>
        </div>
        <div className="flex flex-col gap-1 p-5 bg-white border border-line-alt rounded-xl">
          <span className="typo-body-sm text-tx-alt">가장 많이 오른 유형</span>
          <span className="flex items-center gap-2 typo-title-xl text-tx-strong">
            {summary.rise ? (
              <>
                {summary.rise.name}
                <span className="text-rising">▲{summary.rise.pct}%</span>
              </>
            ) : (
              "-"
            )}
          </span>
          <span className="typo-body-xs text-tx-assistive">판매 랭킹 비중, 최근 30일 대비</span>
        </div>
        <div className="flex flex-col gap-1 p-5 bg-white border border-line-alt rounded-xl">
          <span className="typo-body-sm text-tx-alt">트렌드 컬러 · 블랙·화이트 계열 제외</span>
          <span className="flex items-center gap-3 typo-title-xl text-tx-strong">
            {summary.trendColors.length
              ? summary.trendColors.map((c, i) => (
                  <span key={c.name} className={`flex items-center gap-1.5 ${i ? "typo-title-md text-tx-neutral" : ""}`}>
                    <Swatch name={c.name} size={i ? 12 : 18} />
                    {c.name}
                  </span>
                ))
              : "-"}
          </span>
          <span className="typo-body-xs text-tx-assistive">
            {summary.trendColors[0] ? `${summary.trendColors[0].name} ${summary.trendColors[0].pct}% · ` : ""}
            기본색 1위 {summary.topColor ?? "-"} {summary.topColorPct}%
          </span>
        </div>
      </section>

      {/* 플랫폼별 칸 */}
      <section className={`grid gap-5 ${shown.length === 1 ? "grid-cols-1" : shown.length === 2 ? "grid-cols-2" : "grid-cols-3"}`}>
        {shown.map((p) => (
          // 분류·기간이 바뀌면 칸의 선택을 새로 시작한다
          <PlatformColumn
            key={`${p.key}-${category}-${period}-${detailKey}`}
            platform={p.key}
            items={byPlatform[p.key]}
            newKeys={(() => {
              // 최근 7일 화면에서만, 그 플랫폼에 30일 랭킹이 있을 때만 신규 진입을 판정한다
              if (period !== "7") return null;
              const k30 = new Set(DATA.items.filter((it) => it.platform === p.key && it.category === category && it.period === "30").map((it) => it.mk)); // 신규 판정은 필터와 무관하게 30일 전체와 비교
              if (!k30.size) return null;
              return new Set(byPlatform[p.key].filter((it) => !k30.has(it.mk)).map((it) => it.mk));
            })()}
            minCount={details.size || mats.size ? 1 : MIN_RANKED}
            noData={!DATA.items.some((it) => it.platform === p.key && it.category === category && it.period === period)}
            items7={DATA.items.filter((it) => it.platform === p.key && it.category === category && it.period === "7" && inDetail(it))}
            items30={DATA.items.filter((it) => it.platform === p.key && it.category === category && it.period === "30" && inDetail(it))}
          />
        ))}
      </section>

      <p className="typo-body-xs text-tx-assistive">
        유형·색상은 상품명과 플랫폼 분류로 자동 분류했어요. 분류되지 않은 상품은 점수에서 빠져요. 지난 기간 대비 증감은 랭킹이 쌓이면 보여 드려요.
      </p>
    </div>
  );
}

// 잡화 트렌드 — 지금은 커머스 트렌드(플랫폼 판매 랭킹) 화면만 보여 준다.
// 아이템 피드(런웨이·SPA 신상) 디자인은 components/commerce/ItemFeedView.tsx 에 남겨 두었다 — 수집이 붙으면 탭으로 다시 연결.
function CommerceTrendPage() {
  const [state, setState] = useState<"loading" | "ready" | "empty" | "error">("loading");
  useEffect(() => {
    let alive = true;
    GetCommerceTrend()
      .then((raw: Snapshot) => {
        if (!alive) return;
        if (!raw?.items?.length) return setState("empty");
        initData(raw);
        setState("ready");
      })
      .catch((e) => alive && setState(e?.response?.status === 404 ? "empty" : "error"));
    return () => {
      alive = false;
    };
  }, []);
  if (state === "ready") return <CommerceTrendView />;
  return (
    <div className="py-24 text-center typo-body-sm text-tx-assistive">
      {state === "loading"
        ? "잡화 트렌드를 불러오는 중이에요…"
        : state === "empty"
          ? "아직 잡화 트렌드 데이터가 없어요."
          : "잡화 트렌드를 불러오지 못했어요. 잠시 후 다시 시도해 주세요."}
    </div>
  );
}

export default CommerceTrendPage;
