// 콘텐츠 모니터링 실데이터(인스타 매거진 수집분).
// 서버: GET /content-monitoring/overview (관리자·crbl 계정) — 수집기 스냅샷 JSON, 응답 헤더 X-Image-Token 으로 이미지 서명 토큰.
// 로컬 개발: scripts/sync-cm-dev.sh 로 받아 둔 public/cm-dev 가 있으면 그걸 먼저 쓴다(없으면 서버 API).
import { useCallback, useEffect, useState } from "react";
import { axiosInstance } from "@/apis/AxiosInstance";

export type LiveMagazine = {
  username: string;
  name: string;
  followers: number | null;
  lastPostedAt: string | null;
  displayName?: string; // 인스타 프로필 이름 정리본
  picture?: string | null; // 프로필 사진(이미지 루트 기준 상대경로)
};

export type LiveAccount = { name: string; en: string }; // 언급 계정 → 브랜드 표시 이름

export type LivePost = {
  id: string;
  mag: string; // username
  postedAt: string; // KST ISO (분 단위)
  permalink: string;
  caption: string;
  hashtags: string[];
  mentions: string[];
  /** 언급 브랜드 이름 — @멘션 + 해시태그 + 캡션 본문 (서버 brands.py) */
  brands?: string[];
  /** 스타일링 목록 줄("Outer : stussy")에서 읽은 {브랜드: [품목]} */
  brandSlots?: Record<string, string[]>;
  /** 같은 줄·문장에 나온 브랜드별 속성 {브랜드: [[item|color|detail|material|slot, 이름]]} */
  brandAttrs?: Record<string, [string, string][]>;
  /** 이미지 글자(OCR)에서 찾은 상품 줄 */
  ocrProducts?: OcrProduct[];
  /** 캡션 속 원화 가격 */
  prices?: number[];
  images: string[]; // 이미지 루트 기준 상대경로
  keywords?: [string, string][]; // [group, name] — 캡션에서 찾은 유형·색상·디테일 (서버 keywords.json 사전)
  /** 패션 글 여부 — 사람이 확인한 값(서버 post_labels.json) 또는 분류기가 아니라고 본 false(fashion_clf.py). 있으면 아래 규칙보다 우선 */
  fashion?: boolean;
};

export type LiveOverview = {
  generatedAt: string;
  keywordGroups?: Record<string, string>; // { item: "유형", color: "색상", detail: "디테일" }
  magazines: LiveMagazine[];
  accounts?: Record<string, LiveAccount>;
  posts: LivePost[];
  /** 브랜드 국적 — KR 국내, JP 일본, ETC 해외, NOT 브랜드 아님(랭킹 제외). 없으면 미분류 (서버 brand_origin.json) */
  brandOrigin?: Record<string, BrandOrigin>;
};

export type BrandOrigin = "KR" | "JP" | "ETC" | "NOT";
export const ORIGIN_LABEL: Record<Exclude<BrandOrigin, "NOT">, string> = { KR: "국내", JP: "일본", ETC: "해외" };

// 이미지 주소 — 로컬 스냅샷이면 /cm-dev/images, 서버 데이터면 API 이미지 경로 + 서명 토큰
let imageSource: { base: string; token: string | null } = { base: "/cm-dev/images/", token: null };

export const liveImg = (path: string | null | undefined) =>
  path
    ? imageSource.base + path.split("/").map(encodeURIComponent).join("/") + (imageSource.token ? `?t=${encodeURIComponent(imageSource.token)}` : "")
    : "";

const isOverview = (d: unknown): d is LiveOverview => !!d && Array.isArray((d as LiveOverview).posts);

async function loadDevSnapshot(): Promise<LiveOverview | null> {
  if (!import.meta.env.DEV) return null;
  try {
    const r = await fetch("/cm-dev/overview.json", { cache: "no-store" });
    const d: unknown = r.ok ? await r.json() : null;
    return isOverview(d) ? d : null;
  } catch {
    return null;
  }
}

async function loadFromApi(): Promise<LiveOverview | null> {
  try {
    const res = await axiosInstance.get<LiveOverview>("/content-monitoring/overview");
    if (!isOverview(res.data)) return null;
    imageSource = {
      base: `${String(import.meta.env.VITE_API_BASE_URL ?? "").trim().replace(/\/+$/, "")}/content-monitoring/images/`,
      token: (res.headers["x-image-token"] as string | undefined) ?? null,
    };
    return res.data;
  } catch {
    return null;
  }
}

export function useLiveOverview(): { data: LiveOverview | null; loading: boolean } {
  const [data, setData] = useState<LiveOverview | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    (async () => {
      const d = (await loadDevSnapshot()) ?? (await loadFromApi());
      if (!alive) return;
      setData(d);
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, []);
  return { data, loading };
}

// ── 집계 ──
// 광고 표기 해시태그 — 키워드 순위에서는 빼고 따로 센다
export const AD_TAGS = new Set(["광고", "제작지원", "협찬", "제품제공", "유료광고", "ad", "AD", "sponsored", "paidpartnership"]);

// 광고·협찬 게시물(#광고 #제작지원 #제품제공 #협찬 …) — 고객사 요청으로 화면 전체에서 뺀다(2026-12-15)
const AD_POST_TAG = /^(광고|ad|ads|sponsored|협찬|유료광고|유료광고포함|제작지원|제품제공|제품협찬|유료파트너십|paidpartnership)$/i;
export const isAdPost = (p: LivePost) => p.hashtags.some((h) => AD_POST_TAG.test(h));

// 패션 게시물만 올리는 매거진 — 거르지 않는다. 캡션이 짧은 패션 글('영감 덩어리', '알아두면 좋은')을
// 판정이 놓치기 때문(12/17 확인: 이 5곳에서 빠지던 13개 중 11개가 패션 글). 새 매거진은 기본으로 거른다
export const FASHION_ONLY_MAGAZINES = new Set(["snitch.archive", "closet_hang_out", "finders.kr", "magazinebao", "thebl__ank"]);

// 그 밖의 매거진(종합·라이프스타일, 패션 중심 + 문화)은 패션과 무관한 게시물(연예·스포츠·시사 뉴스, 맛집, 뷰티 등)을 뺀다.
// 패션 근거가 하나라도 있으면 남긴다: 국적이 분류된 패션 브랜드 / 이미지 속 상품 / 유형·소재·디테일 키워드 / 패션 단어.
//  · 브랜드는 KR·JP·ETC 로 분류된 것만 — 계정 태그에서 잡힌 이름('타이거즈', 연예인·카페 계정)은 근거가 못 된다
//  · 가격만으로는 남기지 않는다 — 기부금·환율·티켓값이 가격으로 잡힌다
//  · 뉴스에도 흔한 단어(착용·디자이너·향수·무신사·29CM·KREAM)는 근거로 쓰지 않는다 — '앞치마를 착용', 'G마켓과 무신사'
// 2026-12 스냅샷: 규칙만으로는 광고 제외 3,020개 중 1,513개 — 이 1,513개는 12/17 사람이 확인해 1,216개만 남김(post_labels.json)(12/17 연예·스포츠·여행 글 규칙 추가 전 1,671개)
const FASHION_WORDS =
  /코디|착장|스타일링|룩북|[가-힣]{1,4}룩(?![가-힣])|패션|의류|옷차림|옷장|옷잘|컬렉션|런웨이|패션위크|신발|스니커즈|가방|주얼리|액세서리|선글라스|아우터|자켓|재킷|코트|니트|셔츠|팬츠|스커트|원피스|outfit|ootd|fashion|runway|lookbook|styling/i;
const FASHION_ORIGIN = new Set<BrandOrigin>(["KR", "JP", "ETC"]);
// 연예·스포츠·여행·맛집 글 — 옷 단어('드레스를 입은', '코트 위')만으로는 남기지 않는다(12/17 피드백).
// 이런 글은 강한 근거(분류된 패션 브랜드 / 이미지 속 상품 / 코디·착장·패션 같은 단어 / 패션 키워드 3개 이상)가 있어야 남는다.
// 패션 전문 매거진에도 적용한다('삿포로 가기 전에 참고하세요').
const OFF_TOPIC =
  /티저|드라마|영화|예능|가요|시상식|콘서트|컴백|앨범|뮤직비디오|팬미팅|출연|캐스팅|방송|시사회|감독|배우|선수|경기|우승|상금|대회|토너먼트|결혼|웨딩|공식 인스타그램|변신|여행|가기 전|맛집|카페|호텔|숙소|관광/;
const STRONG_FASHION_WORDS = /코디|착장|스타일링|룩북|패션|옷차림|컬렉션|런웨이|outfit|ootd|fashion|lookbook|styling/i;
// 제목(앞 100자)이 술집·디저트·서점·헤어·가구 글이면 더 엄격하게 — 샤넬 '컬렉션'이 지나가듯 나오거나
// 헤어 '스타일링'이 나와도 남기지 않는다('서울 느좋 맛좋 술집', '박소담의 책방', '앞머리/깐머', '미스치프 휠 체어').
// 남기는 근거: 이미지 속 상품 / 패션 키워드 2개 이상 / 옷 단어 2개 이상 / 편집샵·쇼룸 / 코디·착장·룩 / 분류 브랜드 + 유형 키워드
const NON_FASHION_TITLE = /술집|이자카야|와인바|요리주점|맛집|카페|디저트|서점|책방|앞머리|헤어스타일|덮머|깐머|의자|체어|가구/;
const SHOP_WORDS = /편집샵|빈티지샵|셀렉트샵|쇼룸|옷가게|플래그십/;
const OUTFIT_WORDS = /코디|착장|룩북|패션|옷차림|런웨이|outfit|ootd|fashion|lookbook|[가-힣]{1,3}룩(?![가-힣])/i;
const FASHION_WORDS_ALL = new RegExp(FASHION_WORDS.source, "gi");
export function isFashionPost(p: LivePost, origin: Record<string, BrandOrigin> = {}): boolean {
  // 제목·첫 이미지로 직접 확인한 게시물은 그 판단을 따른다(12/17). 아래 규칙은 아직 확인 전인 새 게시물용
  if (typeof p.fashion === "boolean") return p.fashion;
  const text = `${p.caption ?? ""} ${p.hashtags.join(" ")}`;
  const hasBrand = (p.brands ?? []).some((b) => FASHION_ORIGIN.has(origin[b]));
  const hasOcr = !!p.ocrProducts?.length;
  const kwCount = new Set((p.keywords ?? []).filter(([g]) => g === "item" || g === "material" || g === "detail").map(([, k]) => k)).size;
  if (NON_FASHION_TITLE.test((p.caption ?? "").slice(0, 100))) {
    const wordCount = new Set(text.match(FASHION_WORDS_ALL) ?? []).size;
    const hasItem = (p.keywords ?? []).some(([g]) => g === "item");
    if (!(hasOcr || kwCount >= 2 || wordCount >= 2 || SHOP_WORDS.test(text) || OUTFIT_WORDS.test(text) || (hasBrand && hasItem))) return false;
  }
  if (OFF_TOPIC.test(text) && !(hasBrand || hasOcr || STRONG_FASHION_WORDS.test(text) || kwCount >= 3)) return false;
  if (FASHION_ONLY_MAGAZINES.has(p.mag)) return true;
  if (hasBrand || hasOcr || kwCount > 0) return true;
  return FASHION_WORDS.test(text);
}

// 키워드 그룹 — 스냅샷에 소재가 빠져 있어도 화면에는 유형·색상·디테일·소재·인기 키워드 순으로
export const KEYWORD_GROUPS: [string, string][] = [
  ["item", "유형"],
  ["color", "색상"],
  ["detail", "디테일"],
  ["material", "소재"],
  ["topic", "인기 키워드"],
];
export const keywordGroupsOf = (fromData?: Record<string, string>): [string, string][] => {
  const extra = Object.entries(fromData ?? {}).filter(([g]) => !KEYWORD_GROUPS.some(([k]) => k === g));
  return [...KEYWORD_GROUPS.map(([g, l]): [string, string] => [g, fromData?.[g] ?? l]), ...extra];
};

const DAY = 24 * 60 * 60 * 1000;

/** 이번 기간 [from, to], 비교 기간 [prevFrom, prevTo) */
export type Window = { from: Date; to: Date; prevFrom: Date; prevTo: Date };

export function makeWindow(days: number, now = new Date()): Window {
  const to = now;
  const from = new Date(to.getTime() - days * DAY);
  const prevFrom = new Date(from.getTime() - days * DAY);
  return { from, to, prevFrom, prevTo: from };
}

// ── 기간: 최근 N일 · 월별 · 시즌(봄 3~5월, 여름 6~8월, 가을 9~11월, 겨울 12~2월) ──
// 진행 중인 달·시즌은 직전 달·시즌의 '같은 기간'(시작일부터 같은 일수)과 비교한다
export type Period = { kind: "days"; days: number } | { kind: "month"; key: string } | { kind: "season"; key: string };
export type PeriodView = Window & {
  label: string; // "12월 (15일까지)", "2026/27 겨울"
  prevLabel: string; // "11월 같은 기간", "10월", "직전 30일"
  range: string; // "2026.12.01 – 2026.12.15"
  days: number;
  compare: boolean; // 비교 기간에 수집 데이터가 있는지
  startsLate: boolean; // 기간 시작이 수집 시작보다 앞섬(앞부분 데이터 없음)
};

const SEASONS = ["봄", "여름", "가을", "겨울"] as const;
const SEASON_START = [3, 6, 9, 12]; // 시작 월
// KST 자정 기준 날짜
const kstDate = (y: number, m: number) => {
  const yy = y + Math.floor((m - 1) / 12);
  const mm = ((((m - 1) % 12) + 12) % 12) + 1;
  return new Date(`${yy}-${String(mm).padStart(2, "0")}-01T00:00:00+09:00`);
};
const kstYM = (d: Date) => {
  const k = new Date(d.getTime() + 9 * 3600 * 1000);
  return { y: k.getUTCFullYear(), m: k.getUTCMonth() + 1 };
};
export const monthKey = (d: Date) => {
  const { y, m } = kstYM(d);
  return `${y}-${String(m).padStart(2, "0")}`;
};
// 시즌 키 "2026-3" = 2026년 겨울(2026.12~2027.02). 1·2월은 전년도 겨울
export const seasonKey = (d: Date) => {
  const { y, m } = kstYM(d);
  const i = m >= 12 ? 3 : m >= 9 ? 2 : m >= 6 ? 1 : m >= 3 ? 0 : 3;
  return `${m <= 2 ? y - 1 : y}-${i}`;
};
const seasonStart = (key: string) => {
  const [y, i] = key.split("-").map(Number);
  return kstDate(y, SEASON_START[i]);
};
export const seasonName = (key: string) => {
  const [y, i] = key.split("-").map(Number);
  return i === 3 ? `${y}/${String((y + 1) % 100).padStart(2, "0")} 겨울` : `${y} ${SEASONS[i]}`;
};
const monthName = (key: string) => `${Number(key.slice(5))}월`;

// 데이터가 있는 달·시즌 목록(오래된 순) — 첫 게시물부터 오늘까지
export function periodOptions(dataStart: Date, now = new Date()) {
  const months: string[] = [];
  for (let d = kstDate(kstYM(dataStart).y, kstYM(dataStart).m); d <= now; d = kstDate(kstYM(d).y, kstYM(d).m + 1)) months.push(monthKey(d));
  const seasons = [...new Set(months.map((k) => seasonKey(kstDate(Number(k.slice(0, 4)), Number(k.slice(5))))))];
  return { months, seasons };
}

export function periodView(p: Period, dataStart: Date | null, now = new Date()): PeriodView {
  const fmt = (d: Date) => {
    const k = new Date(d.getTime() + 9 * 3600 * 1000); // KST 날짜
    return `${k.getUTCFullYear()}.${String(k.getUTCMonth() + 1).padStart(2, "0")}.${String(k.getUTCDate()).padStart(2, "0")}`;
  };
  let w: Window;
  let label: string;
  let prevLabel: string;
  if (p.kind === "days") {
    w = makeWindow(p.days, now);
    label = `최근 ${p.days}일`;
    prevLabel = `직전 ${p.days}일`;
  } else {
    const isMonth = p.kind === "month";
    const from = isMonth ? kstDate(Number(p.key.slice(0, 4)), Number(p.key.slice(5))) : seasonStart(p.key);
    const step = isMonth ? 1 : 3;
    const { y, m } = kstYM(from);
    const end = kstDate(y, m + step);
    const prevFrom = kstDate(y, m - step);
    const partial = now < end;
    const to = partial ? now : new Date(end.getTime() - 1);
    const prevTo = partial ? new Date(prevFrom.getTime() + (to.getTime() - from.getTime())) : from;
    const prevName = isMonth ? monthName(monthKey(prevFrom)) : seasonName(seasonKey(prevFrom));
    const name = isMonth ? monthName(p.key) : seasonName(p.key);
    w = { from, to, prevFrom, prevTo };
    label = partial ? `${name} (${kstYM(to).m}월 ${new Date(to.getTime() + 9 * 3600 * 1000).getUTCDate()}일까지)` : name;
    prevLabel = partial ? `${prevName} 같은 기간` : prevName;
  }
  // 수집 시작일보다 앞선 기간은 수집 시작일부터 센다(예: 2026 가을 = 10.11~11.30)
  const shown = dataStart && dataStart > w.from ? dataStart : w.from;
  const days = Math.max(1, Math.round((w.to.getTime() - shown.getTime()) / DAY));
  return {
    ...w,
    label,
    prevLabel,
    range: `${fmt(shown)} – ${fmt(w.to)}`,
    startsLate: shown !== w.from,
    days,
    // 비교 기간이 수집 시작보다 앞이면(그 이전 기록이 없으면) 비교하지 않는다
    compare: !!dataStart && dataStart.getTime() <= w.prevFrom.getTime() + DAY,
  };
}

const ts = (p: LivePost) => new Date(p.postedAt + "+09:00").getTime();

export function splitPosts(posts: LivePost[], w: Window, on: Set<string>) {
  const cur: LivePost[] = [];
  const prev: LivePost[] = [];
  for (const p of posts) {
    if (!on.has(p.mag)) continue;
    const t = ts(p);
    if (t >= w.from.getTime() && t <= w.to.getTime()) cur.push(p);
    else if (t >= w.prevFrom.getTime() && t < w.prevTo.getTime()) prev.push(p);
  }
  return { cur, prev };
}

export const firstPostAt = (posts: LivePost[]) =>
  posts.length ? new Date(Math.min(...posts.map(ts))) : null;
// 마지막 게시물 시각 = 데이터의 끝. 스냅샷 generatedAt 은 내보낸 시각이라 수집 시각과 다를 수 있다
export const lastPostAt = (posts: LivePost[]) =>
  posts.length ? new Date(Math.max(...posts.map(ts))) : null;

export type CountRow = { name: string; count: number; prev: number; byMag: Record<string, number>; posts: LivePost[] };

function countBy(cur: LivePost[], prev: LivePost[], pick: (p: LivePost) => string[]): CountRow[] {
  const rows = new Map<string, CountRow>();
  for (const p of cur) {
    for (const name of new Set(pick(p))) {
      const r = rows.get(name) ?? { name, count: 0, prev: 0, byMag: {}, posts: [] };
      r.count += 1;
      r.byMag[p.mag] = (r.byMag[p.mag] ?? 0) + 1;
      r.posts.push(p);
      rows.set(name, r);
    }
  }
  const prevCount = new Map<string, number>();
  for (const p of prev) for (const name of new Set(pick(p))) prevCount.set(name, (prevCount.get(name) ?? 0) + 1);
  for (const r of rows.values()) r.prev = prevCount.get(r.name) ?? 0;
  return [...rows.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

// 직전 기간 순위(1부터). 없으면 0
export function prevRanks(prev: LivePost[], pick: (p: LivePost) => string[]): Map<string, number> {
  const rows = countBy(prev, [], pick);
  return new Map(rows.map((r, i) => [r.name, i + 1]));
}

// 언급 브랜드 — 매거진 계정끼리의 언급은 빼고, 같은 브랜드 이름의 계정(예: SUBU 한국·일본)은 하나로 합친다
export const brandKey = (handle: string, accounts: Record<string, LiveAccount>) => accounts[handle]?.name || handle;

export function brandHandles(posts: LivePost[], accounts: Record<string, LiveAccount>): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const p of posts)
    for (const m of p.mentions) {
      const k = brandKey(m, accounts);
      const hs = out.get(k) ?? [];
      if (!hs.includes(m)) out.set(k, [...hs, m]);
    }
  return out;
}

export const mentionRows = (cur: LivePost[], prev: LivePost[], magNames: Set<string>, accounts: Record<string, LiveAccount> = {}) =>
  countBy(cur, prev, (p) => p.brands ?? p.mentions.filter((m) => !magNames.has(m)).map((m) => brandKey(m, accounts)));

// 해시태그 — 대소문자 차이는 합친다(첫 표기 유지), 광고 표기는 뺀다
export const hashtagRows = (cur: LivePost[], prev: LivePost[]) =>
  countBy(cur, prev, (p) => p.hashtags.filter((h) => !AD_TAGS.has(h)).map((h) => h.toLowerCase()));

// 유형·색상·디테일 키워드 — 게시물 수 기준
export const keywordPick = (group: string) => (p: LivePost) => (p.keywords ?? []).filter(([g]) => g === group).map(([, n]) => n);
// 인기 키워드(topic)는 자동 추출이라, 한 매거진의 반복 문구가 올라오지 않게 2곳 이상에서 나온 것만
export const keywordRows = (cur: LivePost[], prev: LivePost[], group: string) => {
  const rows = countBy(cur, prev, keywordPick(group));
  return group === "topic" ? rows.filter((r) => Object.keys(r.byMag).length >= 2) : rows;
};

// 요즘 뜨는 키워드 — 직전 기간보다 늘어난 것만, 증가율 순. 너무 흔한 말(블랙·화이트)은 뺀다.
// 적은 수로 증가율이 튀지 않게 (이번+1)/(직전+1) 로 비교하고, 이번 기간 MIN_RISING 회 이상만.
export const RISING_SKIP = new Set(["블랙", "화이트"]);
export const MIN_RISING = 3;
export const risingScore = (r: CountRow) => (r.count + 1) / (r.prev + 1);
export const isRising = (r: CountRow) => r.count >= MIN_RISING && r.count > r.prev && !RISING_SKIP.has(r.name);
// 오른 키워드를 증가율 순으로 먼저, 칸이 남으면 많이 언급된 순으로 채운다 (rows 는 이미 언급 수 순)
export const risingRows = (rows: CountRow[], top = 10) => {
  const up = rows.filter(isRising).sort((a, b) => risingScore(b) - risingScore(a) || b.count - a.count);
  const fill = rows.filter((r) => !isRising(r) && !RISING_SKIP.has(r.name)).slice(0, Math.max(0, top - up.length));
  return up.concat(fill);
};

export const adRows = (cur: LivePost[], prev: LivePost[]) => countBy(cur, prev, (p) => p.hashtags.filter((h) => AD_TAGS.has(h)));

export const fmtDate = (d: Date) =>
  `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;

// 캡션 첫 줄(해시태그·멘션 줄 제외)을 제목처럼
export function captionTitle(caption: string): string {
  const line = caption
    .split("\n")
    .map((s) => s.trim())
    .find((s) => s && !s.startsWith("#") && !s.startsWith("@"));
  if (!line) return "(캡션 없음)";
  return line.length > 60 ? line.slice(0, 60) + "…" : line;
}

const MAG_COLORS = [
  "var(--color-data-blue-default)",
  "var(--color-data-violet-default)",
  "var(--color-data-orange-default)",
  "var(--color-data-cyan-default)",
  "var(--color-data-pink-default)",
  "var(--color-data-red-default)",
];
export const magColor = (i: number) => MAG_COLORS[i % MAG_COLORS.length];

// ── 브랜드 프로필(언급 게시물 기반 추정) ──
// 여러 브랜드가 함께 나온 게시물은 브랜드 수로 나눠 센다(3개 넘으면 키워드는 안 셈). 스타일링 줄 품목은 그대로 1.
export const MENTION_CONTEXTS: [string, RegExp][] = [
  ["협업", /협업|콜라보|컬래버|collab/i],
  ["발매·출시", /발매|출시|런칭|론칭|드롭|release|launch/i],
  ["팝업·매장", /팝업|플래그십|스토어|매장|오픈/i],
  ["세일", /세일|할인|블프|블랙\s?프라이데이|쿠폰|\bsale\b/i],
  ["스타일링", /코디|스타일링|착용|룩북|lookbook/i],
];
export type OcrProduct = {
  image?: string;
  brand?: string | null;
  brand_raw?: string | null;
  name?: string | null;
  price?: string | null;
  price_krw?: number | null;
  keywords?: [string, string][];
  materials?: string[];
  sizes?: string[];
};
export type BrandProfile = {
  allItems: [string, number][];
  allColors: [string, number][];
  category?: string;
  material?: string;
  items: [string, number][];
  colors: [string, number][];
  materials: [string, number][];
  details: [string, number][];
  contexts: [string, number][];
  coBrands: [string, number][];
  people: [string, number][];
  lastAt?: string;
};
const ranked = (m: Map<string, number>, min = 1, n = 5): [string, number][] =>
  [...m.entries()]
    .filter(([, v]) => v >= min)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n);
const bump = (m: Map<string, number>, k: string, v = 1) => m.set(k, (m.get(k) ?? 0) + v);

// 속성은 서버가 같은 줄·문장에서 브랜드와 묶은 것(brandAttrs)만 쓴다 — 게시물 전체 키워드를 나눠 갖지 않음
export function brandProfile(name: string, posts: LivePost[]): BrandProfile {
  const g: Record<string, Map<string, number>> = {
    item: new Map(), color: new Map(), detail: new Map(), material: new Map(), slot: new Map(),
  };
  const ctx = new Map<string, number>();
  const co = new Map<string, number>();
  const ppl = new Map<string, number>();
  let lastAt: string | undefined;
  for (const p of posts) {
    if (!lastAt || p.postedAt > lastAt) lastAt = p.postedAt;
    for (const [grp, k] of p.brandAttrs?.[name] ?? []) if (g[grp]) bump(g[grp], k);
    const text = `${p.caption ?? ""} ${p.hashtags.join(" ")}`;
    for (const [label, re] of MENTION_CONTEXTS)
      if (re.test(text) || (label === "스타일링" && p.brandSlots?.[name]?.length)) bump(ctx, label);
    for (const b of p.brands ?? []) if (b !== name) bump(co, b);
    for (const [grp, k] of p.keywords ?? []) if (grp === "topic" && k.startsWith("@")) bump(ppl, k);
  }
  const items = ranked(g.item, 1, 3);
  const materials = ranked(g.material, 1, 3);
  return {
    allItems: ranked(g.item, 1, 50),
    allColors: ranked(g.color, 1, 10),
    category: items[0]?.[0] ?? ranked(g.slot, 1, 1)[0]?.[0],
    material: materials[0]?.[0],
    items,
    colors: ranked(g.color, 1, 3),
    materials,
    details: ranked(g.detail, 1, 3),
    contexts: ranked(ctx, 1, 6),
    coBrands: ranked(co, 1, 5),
    people: ranked(ppl, 1, 5),
    lastAt,
  };
}

// ── 매거진별 성향 — 매거진마다 주로 소개하는 브랜드·국적·상품 유형·가격대 ──
// 가격은 캡션·이미지(OCR)에 원화 가격이 적힌 패션 게시물에서만(5천~500만 원). 기부금·상금 같은 숫자를 줄이려고 브랜드·상품·유형이 있는 게시물만 쓴다
export const PRICE_MIN_N = 5; // 이보다 적으면 가격대를 말하지 않음
export type MagazineProfile = {
  mag: string;
  posts: number;
  brandPosts: number;
  brands: [string, number][];
  origins: Record<Exclude<BrandOrigin, "NOT">, number>;
  items: [string, number][];
  prices: number[]; // 오름차순
};
const quantile = (xs: number[], q: number) => {
  if (!xs.length) return 0;
  const i = (xs.length - 1) * q;
  const lo = Math.floor(i);
  return xs[lo] + (xs[Math.min(lo + 1, xs.length - 1)] - xs[lo]) * (i - lo);
};
export const priceStats = (xs: number[]) => ({ median: quantile(xs, 0.5), p25: quantile(xs, 0.25), p75: quantile(xs, 0.75) });

export function magazineProfiles(
  posts: LivePost[],
  magNames: Set<string>,
  accounts: Record<string, LiveAccount>,
  origin: Record<string, BrandOrigin>,
): MagazineProfile[] {
  const byMag = new Map<string, LivePost[]>();
  for (const p of posts) byMag.set(p.mag, [...(byMag.get(p.mag) ?? []), p]);
  return [...byMag.entries()]
    .map(([mag, ps]) => {
      const brands = new Map<string, number>();
      const items = new Map<string, number>();
      const origins = { KR: 0, JP: 0, ETC: 0 };
      const prices: number[] = [];
      let brandPosts = 0;
      for (const p of ps) {
        const bs = [...new Set(p.brands ?? p.mentions.filter((m) => !magNames.has(m)).map((m) => brandKey(m, accounts)))].filter(
          (b) => origin[b] !== "NOT",
        );
        if (bs.length) brandPosts += 1;
        for (const b of bs) {
          bump(brands, b);
          const o = origin[b];
          if (o && o !== "NOT") origins[o] += 1;
        }
        const its = new Set([
          ...(p.keywords ?? []).filter(([g]) => g === "item").map(([, n]) => n),
          ...(p.ocrProducts ?? []).flatMap((o) => (o.keywords ?? []).filter(([g]) => g === "item").map(([, n]) => n)),
        ]);
        for (const it of its) bump(items, it);
        if (bs.length || its.size || p.ocrProducts?.length)
          for (const x of [...(p.prices ?? []), ...(p.ocrProducts ?? []).map((o) => o.price_krw ?? 0)])
            if (x >= 5000 && x <= 5_000_000) prices.push(x);
      }
      return {
        mag,
        posts: ps.length,
        brandPosts,
        // 한 번 나온 브랜드는 그 매거진의 '주로 소개하는' 브랜드라 보기 어려워 2회 이상만
        brands: ranked(brands, 2, 4),
        origins,
        items: ranked(items, 2, 3),
        prices: prices.sort((a, b) => a - b),
      };
    })
    .sort((a, b) => b.posts - a.posts);
}

// ── 게시물 👍/👎 — "패션 글로 도움이 되나요?" (12/17). 서버 content_monitoring.post_feedback 에 저장하고,
// 수집기 export 가 읽어 패션 글 판정·분류기 학습에 쓴다. 👎 게시물은 다음 데이터 갱신 때 화면에서 빠진다.
// 서버를 못 쓰는 로컬 미리보기에서는 브라우저(localStorage)에만 둔다.
export type PostFeedback = "like" | "dislike";
const FEEDBACK_KEY = "cm-post-feedback";
let feedbackStore: Record<string, PostFeedback> = {};
let feedbackLoaded = false;
const feedbackListeners = new Set<() => void>();
const emitFeedback = () => feedbackListeners.forEach((f) => f());
const saveLocalFeedback = () => {
  try {
    localStorage.setItem(FEEDBACK_KEY, JSON.stringify(feedbackStore));
  } catch {
    /* 저장 못 해도 화면은 그대로 */
  }
};
async function loadFeedback() {
  if (feedbackLoaded) return;
  feedbackLoaded = true;
  try {
    feedbackStore = JSON.parse(localStorage.getItem(FEEDBACK_KEY) ?? "{}") as Record<string, PostFeedback>;
  } catch {
    feedbackStore = {};
  }
  if (imageSource.token !== null) {
    try {
      const res = await axiosInstance.get<Record<string, PostFeedback>>("/content-monitoring/feedback");
      feedbackStore = res.data ?? {};
      saveLocalFeedback();
    } catch {
      /* 서버 실패 시 브라우저 값 유지 */
    }
  }
  emitFeedback();
}

export function usePostFeedback(): [Record<string, PostFeedback>, (postId: string, value: PostFeedback | null) => void] {
  const [, setTick] = useState(0);
  useEffect(() => {
    const f = () => setTick((n) => n + 1);
    feedbackListeners.add(f);
    void loadFeedback();
    return () => {
      feedbackListeners.delete(f);
    };
  }, []);
  const set = useCallback((postId: string, value: PostFeedback | null) => {
    const prev = feedbackStore[postId];
    const next = { ...feedbackStore };
    if (value) next[postId] = value;
    else delete next[postId];
    feedbackStore = next;
    saveLocalFeedback();
    emitFeedback();
    if (imageSource.token === null) return; // 로컬 미리보기
    axiosInstance.put(`/content-monitoring/posts/${encodeURIComponent(postId)}/feedback`, { value }).catch(() => {
      // 실패하면 되돌린다
      const back = { ...feedbackStore };
      if (prev) back[postId] = prev;
      else delete back[postId];
      feedbackStore = back;
      saveLocalFeedback();
      emitFeedback();
    });
  }, []);
  return [feedbackStore, set];
}
