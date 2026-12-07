// 콘텐츠 모니터링 예시 데이터 — 화면 설계용 가상 브랜드·수치·게시물(실제 수집 결과 아님).
// 실데이터 API가 생기면 이 파일 대신 응답을 같은 모양(타입)으로 넣는다.

export type MagazineId = "snitch" | "shh" | "six" | "bao";
export type Category = "outer" | "knit" | "pants" | "top";
export type KeywordGroup = "item" | "color" | "detail";

export type Magazine = {
  id: MagazineId;
  handle: string;
  desc: string;
  color: string; // 매거진 구분 색
  posts: number; // 수집 게시물 수
};

export type BrandProduct = {
  name: string;
  cat: Category;
  color: string;
  price: number;
  sizes: string;
  isNew: boolean;
};

// 실측(cm) — 상의: [어깨, 가슴단면, 총장, 소매] / 팬츠: [허리, -, 총장, -]
export type Fit = [number, number, number, number];

export type Brand = {
  name: string;
  en: string;
  mentions: Record<MagazineId, number>; // 이번 기간 매거진별 언급 수
  prev: number; // 직전 기간 언급 수(0이면 신규 등장)
  mainCat: Category;
  avgPrice: number;
  sizeSystem: string;
  newCount: number; // 최근 60일 신상품 수
  mix: Record<Category, number>; // 상품 유형 구성(%)
  colors: string[];
  fitName: string;
  fit: Record<Category, Fit>;
  products: BrandProduct[];
};

export type Keyword = {
  name: string;
  group: KeywordGroup;
  mentions: Record<MagazineId, number>;
  prev: number;
};

export type MagazinePost = {
  mag: MagazineId;
  date: string;
  title: string;
  brands: string[];
};

export const CATEGORY_LABEL: Record<Category, string> = {
  outer: "아우터",
  knit: "니트",
  pants: "팬츠",
  top: "셔츠·티",
};

export const CATEGORY_COLOR: Record<Category, string> = {
  outer: "var(--color-data-blue-default)",
  knit: "var(--color-data-violet-default)",
  pants: "var(--color-data-orange-default)",
  top: "var(--color-data-cyan-default)",
};

export const KEYWORD_GROUP_LABEL: Record<KeywordGroup, string> = {
  item: "유형",
  color: "색상",
  detail: "디테일",
};

export const MAGAZINES: Magazine[] = [
  { id: "snitch", handle: "@snitch.archive", desc: "아카이브 · 스트리트", color: "var(--color-data-blue-default)", posts: 38 },
  { id: "shh", handle: "@shhseoulmag", desc: "서울 로컬 · 디자이너", color: "var(--color-data-violet-default)", posts: 31 },
  { id: "six", handle: "@6s.edit", desc: "에디토리얼 · 스타일링", color: "var(--color-data-orange-default)", posts: 27 },
  { id: "bao", handle: "@magazinebao", desc: "패션 & 라이프스타일", color: "var(--color-data-cyan-default)", posts: 44 },
];

export const PERIODS = {
  "30": "2026.10.21 – 2026.11.20",
  "60": "2026.09.21 – 2026.11.20",
} as const;
export type PeriodKey = keyof typeof PERIODS;

const p = (name: string, cat: Category, color: string, price: number, sizes: string, isNew = false): BrandProduct => ({
  name,
  cat,
  color,
  price,
  sizes,
  isNew,
});

export const BRANDS: Brand[] = [
  {
    name: "홀름 스튜디오",
    en: "HOLM STUDIO",
    mentions: { snitch: 5, shh: 4, six: 2, bao: 3 },
    prev: 6,
    mainCat: "outer",
    avgPrice: 289000,
    sizeSystem: "1 / 2 / 3",
    newCount: 24,
    mix: { outer: 45, knit: 20, pants: 20, top: 15 },
    colors: ["#2b2f2c", "#6b5a45", "#c9c2b4", "#3d4a5c"],
    fitName: "오버",
    fit: { outer: [54, 63, 76, 62], knit: [50, 58, 68, 61], pants: [38, 0, 104, 0], top: [48, 56, 74, 60] },
    products: [
      p("오버사이즈 발마칸 코트", "outer", "차콜", 429000, "1–3", true),
      p("덱 재킷 와이드", "outer", "브라운", 318000, "1–3", true),
      p("램스울 크루넥", "knit", "오트밀", 168000, "1–3"),
      p("투턱 울 트라우저", "pants", "그레이", 198000, "1–3"),
      p("울 블렌드 MA-1", "outer", "블랙", 298000, "1–3", true),
      p("레이어드 롱슬리브", "top", "화이트", 69000, "1–3"),
      p("브러시드 셔츠 재킷", "outer", "카키", 248000, "1–3", true),
      p("와이드 데님 원워시", "pants", "인디고", 178000, "1–3"),
    ],
  },
  {
    name: "오드먼트",
    en: "ODDMENT",
    mentions: { snitch: 3, shh: 0, six: 4, bao: 4 },
    prev: 3,
    mainCat: "knit",
    avgPrice: 154000,
    sizeSystem: "S / M / L",
    newCount: 18,
    mix: { outer: 15, knit: 45, pants: 15, top: 25 },
    colors: ["#7a3b2e", "#e6dfd2", "#2f3a2f", "#9a8f7e"],
    fitName: "세미오버",
    fit: { outer: [50, 60, 72, 63], knit: [56, 58, 64, 58], pants: [36, 0, 102, 0], top: [57, 59, 73, 61] },
    products: [
      p("모헤어 브러시 카디건", "knit", "러스트", 189000, "S–L", true),
      p("케이블 하프집업", "knit", "에크루", 176000, "S–L", true),
      p("코듀로이 셔츠", "top", "올리브", 139000, "S–L"),
      p("램스울 V넥 니트", "knit", "네이비", 158000, "S–L", true),
      p("피셔맨 니트", "knit", "아이보리", 198000, "S–L"),
      p("울 셔츠 재킷", "outer", "브라운", 268000, "S–L"),
    ],
  },
  {
    name: "파로 웍스",
    en: "FARO WORKS",
    mentions: { snitch: 4, shh: 3, six: 0, bao: 2 },
    prev: 9,
    mainCat: "outer",
    avgPrice: 342000,
    sizeSystem: "44 / 46 / 48 / 50",
    newCount: 12,
    mix: { outer: 55, knit: 5, pants: 30, top: 10 },
    colors: ["#1f2a36", "#4a5a3e", "#b8ad98"],
    fitName: "레귤러",
    fit: { outer: [48, 57, 71, 64], knit: [48, 56, 67, 62], pants: [34, 0, 103, 0], top: [46, 54, 73, 62] },
    products: [
      p("헌팅 재킷 왁스드", "outer", "네이비", 398000, "46–50", true),
      p("M-65 필드 재킷", "outer", "올리브", 356000, "46–50", true),
      p("파라슈트 카고 팬츠", "pants", "블랙", 214000, "44–50"),
      p("데크 재킷 N-1", "outer", "네이비", 412000, "46–50", true),
      p("퍼티그 셔츠", "top", "올리브", 148000, "46–50"),
      p("헤링본 워크 팬츠", "pants", "차콜", 198000, "44–50"),
    ],
  },
  {
    name: "루멘 아틀리에",
    en: "LUMEN ATELIER",
    mentions: { snitch: 0, shh: 5, six: 3, bao: 0 },
    prev: 0,
    mainCat: "top",
    avgPrice: 118000,
    sizeSystem: "F / L",
    newCount: 15,
    mix: { outer: 10, knit: 20, pants: 20, top: 50 },
    colors: ["#f0ece4", "#8aa0b4", "#2d2d2d"],
    fitName: "박시",
    fit: { outer: [52, 61, 74, 61], knit: [52, 58, 66, 60], pants: [37, 0, 101, 0], top: [60, 62, 76, 58] },
    products: [
      p("헤비웨이트 롱슬리브", "top", "화이트", 79000, "F–L", true),
      p("옥스퍼드 B.D 셔츠", "top", "스카이", 128000, "F–L", true),
      p("세미와이드 치노", "pants", "베이지", 149000, "F–L"),
      p("스트라이프 셔츠", "top", "블루", 118000, "F–L", true),
      p("하프집 스웻", "top", "그레이", 108000, "F–L"),
      p("라이트 블루종", "outer", "베이지", 238000, "F–L"),
    ],
  },
  {
    name: "나인스 로우",
    en: "NINTH ROW",
    mentions: { snitch: 2, shh: 2, six: 2, bao: 1 },
    prev: 4,
    mainCat: "pants",
    avgPrice: 176000,
    sizeSystem: "28–36",
    newCount: 21,
    mix: { outer: 20, knit: 10, pants: 50, top: 20 },
    colors: ["#3b4e6b", "#222222", "#8c8578"],
    fitName: "와이드",
    fit: { outer: [47, 59, 66, 64], knit: [49, 57, 66, 61], pants: [40, 0, 106, 0], top: [47, 55, 72, 61] },
    products: [
      p("셀비지 와이드 데님", "pants", "인디고", 189000, "28–36", true),
      p("원턱 퍼티그 팬츠", "pants", "카키", 164000, "28–36", true),
      p("데님 트러커", "outer", "인디고", 219000, "S–XL"),
      p("블랙 스트레이트 데님", "pants", "블랙", 179000, "28–36", true),
      p("데님 셔츠 웨스턴", "top", "인디고", 158000, "S–XL"),
      p("코듀로이 팬츠", "pants", "브라운", 159000, "28–36"),
    ],
  },
  {
    name: "매로우 클럽",
    en: "MARROW CLUB",
    mentions: { snitch: 3, shh: 0, six: 0, bao: 3 },
    prev: 0,
    mainCat: "top",
    avgPrice: 98000,
    sizeSystem: "M / L / XL",
    newCount: 30,
    mix: { outer: 15, knit: 10, pants: 15, top: 60 },
    colors: ["#111111", "#e9e6df", "#6e2a2a"],
    fitName: "오버",
    fit: { outer: [53, 62, 70, 63], knit: [51, 58, 67, 60], pants: [36, 0, 104, 0], top: [61, 60, 72, 60] },
    products: [
      p("그래픽 피그먼트 티", "top", "블랙", 59000, "M–XL", true),
      p("후드 스웻셔츠 기모", "top", "멜란지", 118000, "M–XL", true),
      p("나일론 트랙 재킷", "outer", "블랙", 168000, "M–XL"),
      p("로고 크루넥 스웻", "top", "그레이", 98000, "M–XL", true),
      p("푸퍼 숏 패딩", "outer", "블랙", 248000, "M–XL", true),
      p("스웻 팬츠", "pants", "멜란지", 89000, "M–XL"),
    ],
  },
  {
    name: "소원",
    en: "SOWON",
    mentions: { snitch: 0, shh: 3, six: 2, bao: 0 },
    prev: 2,
    mainCat: "knit",
    avgPrice: 212000,
    sizeSystem: "1 / 2",
    newCount: 9,
    mix: { outer: 25, knit: 50, pants: 15, top: 10 },
    colors: ["#c9b79a", "#4b4036", "#d8d4cc"],
    fitName: "레귤러",
    fit: { outer: [51, 58, 98, 62], knit: [53, 56, 65, 59], pants: [37, 0, 102, 0], top: [50, 56, 73, 60] },
    products: [
      p("캐시미어 블렌드 니트", "knit", "카멜", 248000, "1–2", true),
      p("울 니트 베스트", "knit", "모카", 172000, "1–2", true),
      p("싱글 코트", "outer", "카멜", 468000, "1–2"),
      p("알파카 카디건", "knit", "아이보리", 268000, "1–2", true),
      p("울 와이드 슬랙스", "pants", "차콜", 208000, "1–2"),
      p("니트 폴로", "knit", "브라운", 188000, "1–2"),
    ],
  },
];

const k = (name: string, group: KeywordGroup, snitch: number, shh: number, six: number, bao: number, prev: number): Keyword => ({
  name,
  group,
  mentions: { snitch, shh, six, bao },
  prev,
});

export const KEYWORDS: Keyword[] = [
  k("MA-1", "item", 9, 6, 2, 14, 12),
  k("덱 자켓", "item", 6, 3, 2, 8, 4),
  k("스웨이드", "item", 4, 6, 3, 5, 9),
  k("코듀로이", "item", 2, 4, 3, 2, 8),
  k("셀비지 데님", "item", 5, 2, 0, 2, 11),
  k("올리브", "color", 5, 3, 1, 7, 7),
  k("브라운", "color", 3, 5, 3, 2, 14),
  k("블랙", "color", 4, 3, 2, 3, 11),
  k("세이지 그레이", "color", 1, 2, 0, 5, 0),
  k("보아·퍼 카라", "detail", 7, 5, 3, 12, 6),
  k("크롭 기장", "detail", 8, 7, 2, 5, 15),
  k("탈부착 후드", "detail", 4, 3, 1, 7, 6),
  k("퀼팅 안감", "detail", 3, 3, 1, 3, 5),
];

export const POSTS: MagazinePost[] = [
  { mag: "bao", date: "2026.11.18", title: "이번 주 에디터 픽 · 겨울 아우터 7선", brands: ["홀름 스튜디오", "파로 웍스", "소원"] },
  { mag: "snitch", date: "2026.11.16", title: "ARCHIVE NO.112 — 왁스드 재킷 레이어링", brands: ["파로 웍스", "나인스 로우"] },
  { mag: "shh", date: "2026.11.14", title: "성수 쇼룸 방문기 · 새 시즌 니트", brands: ["루멘 아틀리에", "소원"] },
  { mag: "six", date: "2026.11.12", title: "셔츠 하나로 3가지 룩", brands: ["오드먼트", "루멘 아틀리에"] },
  { mag: "bao", date: "2026.11.09", title: "20대 후반 남자 옷장 기본템", brands: ["매로우 클럽", "홀름 스튜디오"] },
  { mag: "snitch", date: "2026.11.05", title: "데님 셀비지 디테일 비교", brands: ["나인스 로우", "매로우 클럽"] },
  { mag: "six", date: "2026.11.01", title: "브라운 톤 스타일링", brands: ["오드먼트", "홀름 스튜디오"] },
  { mag: "shh", date: "2026.10.28", title: "신진 디자이너 인터뷰", brands: ["홀름 스튜디오"] },
];
