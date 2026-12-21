import { useMemo, useState } from "react";
import Dropdown from "@/components/commerce/FilterDropdown";
import { Icon } from "@iconify/react";

// 아이템 피드 — 런웨이(SS27 컬렉션) + SPA 신상 잡화를 한 피드로 모아 보는 화면.
// 유형·색 이름은 커머스 트렌드 분류표(서버 commerce_trend/taxonomy.py)와 같은 실무 용어를 쓴다.
// 수집 개발 전이라 화면 구성을 보기 위한 예시 데이터만 넣어 뒀다(상품명·가격은 실제 수집 결과가 아님).

type Source = "런웨이" | "SPA";
type Category = "가방" | "신발" | "잡화";
interface FeedItem {
  id: number;
  source: Source;
  brand: string;
  category: Category;
  type: string;
  name: string;
  material: string;
  color: string;
  price?: number;
  status?: "new" | "low" | "re";
  show?: string;
}

const TYPES: Record<Category, string[]> = {
  가방: ["숄더백", "호보백", "토트백", "크로스백", "바게트백", "보울링백", "버킷백", "클러치백", "탑핸들백", "트렁크백", "백팩"],
  신발: ["발레리나 슈즈", "메리제인", "로퍼", "키튼힐", "슬링백", "뮬", "부츠", "스니커즈"],
  잡화: ["백참", "스카프", "목걸이", "버킷햇", "카드지갑"],
};
const CATEGORY_LABEL: Record<Category, string> = { 가방: "가방", 신발: "신발", 잡화: "액세서리" };
const CATEGORY_ICON: Record<Category, string> = {
  가방: "ph:handbag-simple-light",
  신발: "ph:high-heel-light",
  잡화: "ph:sunglasses-light",
};
const COLORS: Record<string, string> = {
  블랙: "#1C1B1E", 브라운: "#4A2E22", 버건디: "#6B1E2B", 레드: "#8E1B1F", 카멜: "#A9713D", 베이지: "#B89470",
  "옐로우": "#E6D38F", 아이보리: "#E9E2D3", 화이트: "#F1EFEA", 핑크: "#E8C7C8", 카키: "#5D6239",
  네이비: "#26304A", 그레이: "#8C8B90", 실버: "#BFC1C5", 골드: "#C9AD6A",
};
const LIGHT = new Set(["옐로우", "아이보리", "화이트", "핑크", "실버", "골드", "베이지"]);
const STATUS_LABEL = { new: "NEW", low: "품절임박", re: "재입고" } as const;
const STATUS_CLASS = { new: "text-status-success", low: "text-rising", re: "text-status-warning" } as const;

const R = (brand: string, category: Category, type: string, name: string, material: string, color: string, show: string) =>
  ({ source: "런웨이", brand, category, type, name, material, color, show }) as const;
const P = (brand: string, category: Category, type: string, name: string, material: string, color: string, price: number, status?: FeedItem["status"]) =>
  ({ source: "SPA", brand, category, type, name, material, color, price, status }) as const;

const ITEMS: FeedItem[] = [
  R("Chanel", "가방", "숄더백", "트위드 체인 플랩", "트위드·램스킨", "아이보리", "Paris"),
  R("Dior", "가방", "탑핸들백", "레이디 스트럭처드", "카프스킨", "버건디", "Paris"),
  R("Louis Vuitton", "가방", "트렁크백", "미니 하드 트렁크", "모노그램 캔버스", "브라운", "Paris"),
  R("Prada", "가방", "바게트백", "롱 바게트", "나파 레더", "블랙", "Milan"),
  R("Miu Miu", "가방", "보울링백", "빈티지 보울링", "스웨이드", "브라운", "Paris"),
  R("Bottega Veneta", "가방", "호보백", "슬라우치 호보", "인트레치아토", "카멜", "Milan"),
  R("Loewe", "가방", "버킷백", "드로스트링 버킷", "카프스킨", "카키", "Paris"),
  R("Saint Laurent", "가방", "클러치백", "엔벨로프 클러치", "페이턴트", "블랙", "Paris"),
  R("Celine", "가방", "크로스백", "미니 메신저", "캔버스·카프", "베이지", "Paris"),
  R("The Row", "가방", "토트백", "소프트 토트", "스웨이드", "그레이", "Paris"),
  R("Miu Miu", "신발", "발레리나 슈즈", "새틴 발레리나", "새틴", "핑크", "Paris"),
  R("Prada", "신발", "키튼힐", "포인티드 키튼힐", "브러시드 레더", "화이트", "Milan"),
  R("Chanel", "신발", "슬링백", "투톤 슬링백", "램스킨", "아이보리", "Paris"),
  R("Loewe", "신발", "메리제인", "스퀘어토 메리제인", "카프스킨", "브라운", "Paris"),
  R("Saint Laurent", "신발", "부츠", "슬라우치 니하이 부츠", "스웨이드", "블랙", "Paris"),
  R("Miu Miu", "잡화", "백참", "레더 포브 백참", "레더·메탈", "카멜", "Paris"),
  R("Hermès", "잡화", "스카프", "실크 트윌 스카프", "실크", "카멜", "Paris"),
  R("Chanel", "잡화", "목걸이", "레이어드 진주 목걸이", "진주·메탈", "골드", "Paris"),
  P("COS", "가방", "호보백", "퀼티드 미니 호보", "나일론", "블랙", 89000, "new"),
  P("COS", "가방", "바게트백", "레더 이스트웨스트 백", "레더", "브라운", 159000, "new"),
  P("ZARA", "가방", "보울링백", "보울링 시티백", "인조 스웨이드", "브라운", 59900, "new"),
  P("ZARA", "가방", "숄더백", "메탈 디테일 숄더백", "인조 가죽", "버건디", 49900, "low"),
  P("ZARA", "가방", "버킷백", "크로셰 버킷백", "코튼", "아이보리", 45900, "re"),
  P("Mango", "가방", "호보백", "슬라우치 호보백", "인조 가죽", "카멜", 69900, "new"),
  P("Massimo Dutti", "가방", "탑핸들백", "나파 탑핸들 백", "나파 레더", "버건디", 199000, "new"),
  P("H&M", "가방", "보울링백", "미니 보울링백", "인조 가죽", "옐로우", 34900, "new"),
  P("Arket", "가방", "토트백", "캔버스 레더 트림 토트", "캔버스", "아이보리", 79000, "re"),
  P("COS", "신발", "로퍼", "레더 페니 로퍼", "레더", "브라운", 149000, "new"),
  P("ZARA", "신발", "메리제인", "스퀘어토 메리제인", "인조 가죽", "블랙", 59900, "new"),
  P("Mango", "신발", "슬링백", "키튼힐 슬링백", "레더", "아이보리", 89900),
  P("H&M", "신발", "발레리나 슈즈", "새틴 발레 플랫", "새틴", "핑크", 29900, "low"),
  P("Massimo Dutti", "신발", "부츠", "스웨이드 슬라우치 부츠", "스웨이드", "브라운", 329000, "new"),
  P("ZARA", "잡화", "백참", "레더 태슬 백참", "인조 가죽", "카멜", 19900, "new"),
  P("Arket", "잡화", "스카프", "실크 스퀘어 스카프", "실크", "버건디", 59000),
  P("H&M", "잡화", "목걸이", "진주 레이어드 목걸이", "플라스틱 진주", "골드", 19900, "re"),
].map((x, i) => ({ ...x, id: i }));

type FilterKey = "source" | "category" | "type" | "brand" | "color";
type Filters = Record<FilterKey, Set<string>>;
const emptyFilters = (): Filters => ({
  source: new Set(), category: new Set(), type: new Set(), brand: new Set(), color: new Set(),
});
const FIELD: Record<FilterKey, keyof FeedItem> = {
  source: "source", category: "category", type: "type", brand: "brand", color: "color",
};

function Chip({ label, count, active, onClick }: { label: string; count?: number; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-[34px] items-center gap-1.5 rounded-full border px-3 typo-body-sm transition-colors ${
        active ? "border-fill-primary bg-fill-primary text-white" : "border-line-alt bg-white text-tx-neutral hover:bg-fill-bg-strong"
      }`}
    >
      {label}
      {count !== undefined && <span className={active ? "text-white/70" : "text-tx-assistive"}>{count}</span>}
    </button>
  );
}

function ItemFeedView() {
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [sort, setSort] = useState<"new" | "brand" | "price">("new");
  const [saved, setSaved] = useState<Set<number>>(new Set());

  const toggle = (key: FilterKey, v: string) =>
    setFilters((prev) => {
      const next = { ...prev, [key]: new Set(prev[key]) };
      if (next[key].has(v)) next[key].delete(v);
      else next[key].add(v);
      // 분류를 바꾸면 그 분류에 없는 유형은 뺀다
      if (key === "category") {
        const cats = next.category.size ? [...next.category] : (Object.keys(TYPES) as Category[]);
        next.type = new Set([...next.type].filter((t) => cats.some((c) => TYPES[c as Category].includes(t))));
      }
      return next;
    });

  // 같은 줄 안은 "또는", 줄끼리는 "그리고". 개수는 자기 줄을 뺀 나머지 조건 기준
  const match = (it: FeedItem, skip?: FilterKey) =>
    (Object.keys(FIELD) as FilterKey[]).every(
      (k) => k === skip || !filters[k].size || filters[k].has(String(it[FIELD[k]])),
    );
  const counts = (key: FilterKey) =>
    ITEMS.filter((it) => match(it, key)).reduce<Record<string, number>>((m, it) => {
      const v = String(it[FIELD[key]]);
      m[v] = (m[v] ?? 0) + 1;
      return m;
    }, {});

  const list = useMemo(() => {
    const out = ITEMS.filter((it) => match(it));
    if (sort === "brand") out.sort((a, b) => a.brand.localeCompare(b.brand));
    else if (sort === "price") out.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
    else out.sort((a, b) => b.id - a.id);
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, sort]);

  const srcCount = counts("source");
  const catCount = counts("category");
  const typeCount = counts("type");
  const brandCount = counts("brand");
  const colorCount = counts("color");
  const cats = filters.category.size ? ([...filters.category] as Category[]) : (Object.keys(TYPES) as Category[]);
  const brandsOf = (s: Source) => [...new Set(ITEMS.filter((it) => it.source === s).map((it) => it.brand))].sort();
  const active = (Object.keys(FIELD) as FilterKey[]).flatMap((k) => [...filters[k]].map((v) => [k, v] as const));
  const dist = Object.entries(
    list.reduce<Record<string, number>>((m, it) => ((m[it.type] = (m[it.type] ?? 0) + 1), m), {}),
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);

  return (
    <div className="flex flex-col w-full gap-5">
      {/* 필터 */}
      <div className="flex flex-col gap-3 p-4 bg-white border border-line-alt rounded-xl">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex items-center gap-2">
            <span className="w-10 typo-label-sm text-tx-alt">구분</span>
            {(["런웨이", "SPA"] as Source[]).map((s) => (
              <Chip key={s} label={s} count={srcCount[s] ?? 0} active={filters.source.has(s)} onClick={() => toggle("source", s)} />
            ))}
          </div>
          <span className="w-px h-5 bg-line-alt" />
          <div className="flex items-center gap-2">
            <span className="w-10 typo-label-sm text-tx-alt">분류</span>
            {(Object.keys(TYPES) as Category[]).map((c) => (
              <Chip key={c} label={CATEGORY_LABEL[c]} count={catCount[c] ?? 0} active={filters.category.has(c)} onClick={() => toggle("category", c)} />
            ))}
          </div>
          <span className="w-px h-5 bg-line-alt" />
          <Dropdown
            label="유형"
            groups={cats.map((c) => ({ name: CATEGORY_LABEL[c], items: TYPES[c].map((t) => ({ value: t, count: typeCount[t] ?? 0 })) }))}
            selected={filters.type}
            onToggle={(v) => toggle("type", v)}
          />
          <Dropdown
            label="브랜드"
            groups={(["런웨이", "SPA"] as Source[]).map((s) => ({
              name: s === "런웨이" ? "럭셔리 (런웨이)" : "SPA",
              items: brandsOf(s).map((b) => ({ value: b, count: brandCount[b] ?? 0 })),
            }))}
            selected={filters.brand}
            onToggle={(v) => toggle("brand", v)}
          />
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as typeof sort)}
            aria-label="정렬"
            className="ml-auto h-[34px] rounded-md border border-line-alt bg-white px-2 typo-body-sm text-tx-neutral"
          >
            <option value="new">최신 수집순</option>
            <option value="brand">브랜드순</option>
            <option value="price">가격 낮은순</option>
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-10 typo-label-sm text-tx-alt">컬러</span>
          {Object.entries(COLORS).map(([n, hex]) => {
            const on = filters.color.has(n);
            return (
              <button
                key={n}
                type="button"
                title={`${n} ${colorCount[n] ?? 0}개`}
                aria-label={n}
                onClick={() => toggle("color", n)}
                className={`size-[26px] rounded-full border border-line-alt transition-shadow ${on ? "ring-2 ring-fill-primary ring-offset-2" : ""}`}
                style={{ background: hex }}
              />
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2 min-h-[28px] typo-body-sm text-tx-alt">
          {active.length ? (
            <>
              <span>적용된 필터</span>
              {active.map(([k, v]) => (
                <button
                  key={`${k}-${v}`}
                  type="button"
                  onClick={() => toggle(k, v)}
                  className="flex items-center gap-1 rounded-full border border-line-alt bg-fill-bg-strong px-3 py-0.5 text-tx-default hover:bg-fill-bg"
                >
                  {k === "category" ? CATEGORY_LABEL[v as Category] : v}
                  <Icon icon="ph:x" className="size-3.5 text-icon-alt" />
                </button>
              ))}
              <button
                type="button"
                onClick={() => setFilters(emptyFilters())}
                className="px-1 typo-title-xs text-tx-neutral underline underline-offset-2"
              >
                전체 해제
              </button>
            </>
          ) : (
            <span>여러 개를 고를 수 있어요. 같은 줄 안에서는 "또는", 줄끼리는 "그리고"로 묶여요.</span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 px-4 py-3 rounded-lg bg-fill-bg-strong typo-body-sm text-tx-alt">
        <Icon icon="ph:info" className="size-4 shrink-0 text-icon-alt" />
        아이템 피드는 개발 중이에요. 화면 구성을 보기 위한 예시 데이터라 상품명·가격은 실제 수집 결과가 아니에요.
      </div>

      {/* 결과 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="typo-body-md text-tx-neutral">
          <span className="typo-title-md text-tx-strong">{list.length}</span>개 아이템
        </p>
        <div className="flex flex-wrap gap-1.5">
          {dist.map(([t, n]) => (
            <span key={t} className="rounded border border-line-alt bg-white px-2 py-0.5 typo-body-xs text-tx-alt">
              {t} <span className="text-tx-default">{n}</span>
            </span>
          ))}
        </div>
      </div>

      {list.length === 0 ? (
        <div className="py-16 text-center border border-dashed rounded-xl border-line-alt typo-body-sm text-tx-assistive">
          조건에 맞는 아이템이 없어요. 필터를 몇 개 해제해 보세요.
        </div>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-4">
          {list.map((it) => {
            const hex = COLORS[it.color] ?? "#E4E4E4";
            const isSaved = saved.has(it.id);
            return (
              <article key={it.id} className="flex flex-col min-w-0 overflow-hidden bg-white border border-line-alt rounded-xl">
                <div className="relative grid aspect-[4/5] place-items-center" style={{ background: hex }}>
                  <Icon
                    icon={CATEGORY_ICON[it.category]}
                    className={`size-[46%] ${LIGHT.has(it.color) ? "text-text-normal-normal/70" : "text-white/80"}`}
                  />
                  <span
                    className={`absolute left-2 top-2 rounded px-1.5 py-0.5 typo-body-xs font-semibold tracking-wide ${
                      it.source === "런웨이" ? "bg-fill-primary-normal text-white" : "bg-white text-text-normal-normal"
                    }`}
                  >
                    {it.source === "런웨이" ? "RUNWAY" : "SPA"}
                  </span>
                  {it.status && (
                    <span className={`absolute bottom-2 left-2 rounded bg-white px-1.5 py-0.5 typo-body-xs font-semibold ${STATUS_CLASS[it.status]}`}>
                      {STATUS_LABEL[it.status]}
                    </span>
                  )}
                  <button
                    type="button"
                    aria-label="저장"
                    aria-pressed={isSaved}
                    onClick={() =>
                      setSaved((prev) => {
                        const next = new Set(prev);
                        if (next.has(it.id)) next.delete(it.id);
                        else next.add(it.id);
                        return next;
                      })
                    }
                    className="absolute grid bg-white rounded-full right-2 top-2 size-8 place-items-center"
                  >
                    <Icon icon={isSaved ? "ph:heart-fill" : "ph:heart"} className={`size-4 ${isSaved ? "text-rising" : "text-icon-alt"}`} />
                  </button>
                </div>
                <div className="flex flex-col flex-1 gap-0.5 p-3">
                  <span className="truncate typo-title-sm text-tx-strong">{it.brand}</span>
                  <span className="truncate typo-body-sm text-tx-neutral">{it.name}</span>
                  <span className="flex items-center gap-1.5 truncate typo-body-xs text-tx-alt">
                    <span
                      className={`inline-block size-2.5 shrink-0 rounded-full ${LIGHT.has(it.color) ? "ring-1 ring-inset ring-line-alt" : ""}`}
                      style={{ background: hex }}
                    />
                    {it.material} · {it.color}
                  </span>
                  <div className="flex items-center justify-between gap-2 pt-2 mt-auto">
                    <span className={it.price ? "typo-title-xs text-tx-default" : "typo-body-xs text-tx-alt"}>
                      {it.price ? `${it.price.toLocaleString("ko-KR")}원` : `SS27 ${it.show}`}
                    </span>
                    <span className="rounded border border-line-alt px-1.5 typo-body-xs text-tx-alt">{it.type}</span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ItemFeedView;
