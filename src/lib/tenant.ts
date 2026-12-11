// 고객사 맞춤 화면(테넌트) — 같은 코드·같은 Vercel 프로젝트를 쓰고, 접속 도메인으로
// 어떤 메뉴를 어떤 이름으로 보여 줄지만 바꾼다. 새 고객사는 TENANTS에 한 줄 추가하고
// Vercel 프로젝트에 도메인(예: xxx.mify.im)을 붙이면 된다.
//
// 메뉴 키는 내부 이름(예: "상품 분석")을 그대로 쓰고, 화면에 보이는 이름만 labels로 바꾼다.
// (selectedTab·분석 이벤트·엑셀 파일명 등은 내부 이름 기준이라 바꾸지 않는다)

export type TenantId = "fedit" | "crbl";

type TenantConfig = {
  id: TenantId;
  // 이 고객사에서 보여 줄 메뉴(내부 이름) — null이면 기본 FEDIT 메뉴 전부
  tabs: string[] | null;
  // 화면에 보이는 메뉴 이름 바꾸기 — 내부 이름 → 표시 이름
  labels: Record<string, string>;
  // 처음 들어왔을 때·허용되지 않은 메뉴가 저장돼 있을 때 열 메뉴
  defaultTab: string;
  // 상품 분석 연도 필터에 보여 줄 가장 이른 연도 — 없으면 기본값(2020).
  // 고객사 데이터에 없는 오래된 연도를 감추는 데 쓴다.
  minFilterYear?: number;
};

// 연도 필터 기본 최소 연도
export const DEFAULT_MIN_FILTER_YEAR = 2020;

// 특정 고객사에서만 켜는 메뉴 — 기본 FEDIT(fedit.mify.im)에는 안 보인다
export const TENANT_ONLY_TABS = new Set<string>(["콘텐츠 모니터링"]);

const TENANTS: Record<TenantId, TenantConfig> = {
  fedit: {
    id: "fedit",
    tabs: null,
    labels: {},
    defaultTab: "실시간 랭킹",
  },
  // 케어라벨링 고객사 — crbl.mify.im. 상품 분석 + 콘텐츠 모니터링 2개 화면 + 내 보드
  // (상품 상세의 "내 보드에 저장"은 보이는데 저장한 걸 볼 우측 상단 내 보드 버튼이 없어서 추가 — 사이드바 메뉴는 아님)
  crbl: {
    id: "crbl",
    tabs: ["상품 분석", "콘텐츠 모니터링", "내 보드"],
    labels: {},
    defaultTab: "상품 분석",
    // 케어라벨링 레퍼런스 상품은 2025·2026 시즌뿐이라(2026-12-11 기준) 그 이전 연도는 숨긴다
    minFilterYear: 2025,
  },
};

// 도메인 → 고객사
const HOST_TENANTS: Record<string, TenantId> = {
  "crbl.mify.im": "crbl",
};

const OVERRIDE_KEY = "fedit-tenant-override";

// 로컬 개발·Vercel 미리보기에서는 ?tenant=crbl 로 고객사 화면을 확인할 수 있다
// (?tenant=fedit 으로 되돌림). 실제 고객 도메인에서는 쓰지 않는다.
const canOverride = (host: string) =>
  import.meta.env.DEV || host === "localhost" || host.endsWith(".vercel.app");

function resolveTenantId(): TenantId {
  if (typeof window === "undefined") return "fedit";
  const host = window.location.hostname;
  if (canOverride(host)) {
    const param = new URLSearchParams(window.location.search).get("tenant");
    if (param && param in TENANTS) sessionStorage.setItem(OVERRIDE_KEY, param);
    const saved = sessionStorage.getItem(OVERRIDE_KEY);
    if (saved && saved in TENANTS) return saved as TenantId;
  }
  return HOST_TENANTS[host] ?? "fedit";
}

// 도메인은 페이지가 떠 있는 동안 바뀌지 않으니 한 번만 정한다
export const tenant: TenantConfig = TENANTS[resolveTenantId()];

// 이 고객사에서 보여 줄 메뉴인지
export const isTenantTab = (tab: string) =>
  tenant.tabs ? tenant.tabs.includes(tab) : !TENANT_ONLY_TABS.has(tab);

// 화면에 보일 메뉴 이름
export const tabLabel = (tab: string) => tenant.labels[tab] ?? tab;
