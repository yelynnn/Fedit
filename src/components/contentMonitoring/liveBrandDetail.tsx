import { Card } from "./sections";
import { liveImg, brandProfile, type CountRow, type LiveAccount } from "./liveData";

// 색상 키워드 → 견본 색 (keywords.json color 그룹 이름 기준)
const COLOR_HEX: Record<string, string> = {
  블랙: "#1d1d1f", 화이트: "#ffffff", 오프화이트: "#f6f3ea", 아이보리: "#f3ecd9", 크림: "#efe4c8", 에크루: "#e6dcc3",
  오트밀: "#d9ccb4", 베이지: "#d8c3a0", 샌드: "#cdb68f", 카멜: "#b9874d", 브라운: "#7a4f32", 그레이: "#9a9a9a",
  "멜란지 그레이": "#b5b5b5", 차콜: "#3f4043", "세이지 그레이": "#a3ab9c", 네이비: "#1f2a44", 블루: "#2f5fb3",
  스카이블루: "#8ec5ec", 인디고: "#33407a", 카키: "#6b6a42", 올리브: "#706b35", 그린: "#2f7d4f", 민트: "#9fe0c8",
  버건디: "#6d1f2c", 레드: "#c8302e", 핑크: "#f2a7bd", 퍼플: "#6f4a9b", 라벤더: "#c3b4e6", 옐로우: "#f2cf3b",
  버터: "#f3e2a0", 머스터드: "#c99a2e", 오렌지: "#e8792b", 실버: "#c0c0c0", 골드: "#c9a44c",
};
const MIX_COLORS = ["#5b7cfa", "#22b8a6", "#f2994a", "#bb6bd9", "#eb5757", "#c4c4c4"];

const won = (v: number) => (v >= 10000 ? `${Math.round(v / 1000) / 10}만원` : `${v.toLocaleString("ko-KR")}원`);
const TH = "px-3 py-2.5 text-left typo-body-xs font-semibold text-tx-alt whitespace-nowrap border-b border-line-alt";
const TD = "px-3 py-2.5 typo-body-sm text-tx-default border-b border-line-alt align-middle";

/** 랭킹에서 고른 브랜드의 상세 — 캡션(같은 줄 속성)과 이미지 글자(OCR 상품 줄)에서 모은 정보 */
export function LiveBrandDetail({
  row,
  accounts,
  handles,
}: {
  row?: CountRow;
  accounts: Record<string, LiveAccount>;
  handles: string[];
}) {
  if (!row) return null;
  const prof = brandProfile(row.name, row.posts);
  const products = row.posts.flatMap((p) =>
    (p.ocrProducts ?? []).filter((x) => x.brand === row.name).map((x) => ({ ...x, post: p })),
  );
  // 유형 구성: 캡션 같은 줄 유형 + OCR 상품 유형
  const mix = new Map<string, number>();
  for (const [k, n] of prof.allItems) mix.set(k, (mix.get(k) ?? 0) + n);
  for (const x of products) for (const [g, k] of x.keywords ?? []) if (g === "item") mix.set(k, (mix.get(k) ?? 0) + 1);
  const mixTotal = [...mix.values()].reduce((a, b) => a + b, 0);
  const mixRows = [...mix.entries()].sort((a, b) => b[1] - a[1]);
  const mixTop = mixRows.slice(0, 5);
  const prices = products.map((x) => x.price_krw).filter((v): v is number => !!v).sort((a, b) => a - b);
  const en = handles[0] ? accounts[handles[0]]?.en : "";

  return (
    <Card>
      <div className="flex flex-wrap justify-between gap-4 px-5 py-4 border-b border-line-alt">
        <div>
          <h3 className="typo-title-lg text-tx-strong">{row.name}</h3>
          <p className="typo-body-xs text-tx-assistive">
            {en && <span className="mr-1.5">{en}</span>}
            {handles.map((h) => (
              <a key={h} href={`https://www.instagram.com/${h}/`} target="_blank" rel="noreferrer" className="mr-1.5 hover:underline">
                @{h}
              </a>
            ))}
          </p>
        </div>
        <div className="flex flex-wrap gap-5">
          {[
            ["언급 게시물", `${row.count}개`],
            ["언급 매거진", `${Object.keys(row.byMag).length}곳`],
            // 상품·가격은 찾은 경우에만
            ...(products.length ? [["소개된 상품", `${products.length}개`]] : []),
            ...(prices.length
              ? [["소개 가격대", prices.length > 1 ? `${won(prices[0])} ~ ${won(prices[prices.length - 1])}` : won(prices[0])]]
              : []),
          ].map(([l, v]) => (
            <div key={l} className="typo-body-xs text-tx-alt">
              {l}
              <b className="block tabular-nums typo-title-sm text-tx-strong">{v}</b>
            </div>
          ))}
        </div>
      </div>

      {/* 왼쪽: 유형 상위 5 가로 막대 / 오른쪽: 컬러·소재·디테일 — 값이 없는 항목은 칸째로 숨기고,
          전부 없으면 한 줄 안내만(12/18) */}
      {(() => {
        const traits = (
          [
            ["소재", prof.materials],
            ["디테일", prof.details],
          ] as [string, [string, number][]][]
        ).filter(([, vals]) => vals.length);
        const hasRight = prof.allColors.length > 0 || traits.length > 0;
        if (!mixTotal && !hasRight)
          return (
            <p className="px-5 py-3 border-b border-line-alt typo-body-xs text-tx-assistive">
              캡션·이미지에서 상품 유형·컬러·소재·디테일을 찾지 못했어요
            </p>
          );
        return (
          <div
            className={`grid gap-x-8 gap-y-4 px-5 py-4 border-b border-line-alt max-[900px]:grid-cols-1 ${
              mixTotal && hasRight ? "grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" : "grid-cols-1"
            }`}
          >
            {mixTotal > 0 && (
              <div className="flex flex-col gap-2">
                <p className="typo-body-xs font-semibold text-tx-alt">언급된 상품 유형</p>
                {mixTop.map(([k, n], i) => (
                  <div key={k} className="grid grid-cols-[88px_minmax(0,1fr)_36px] items-center gap-2 typo-body-xs">
                    <span className="truncate text-tx-default" title={k}>
                      {k}
                    </span>
                    <span className="h-2 overflow-hidden rounded-full bg-fill-bg-strong">
                      <span className="block h-full rounded-full" style={{ width: `${(n / mixTop[0][1]) * 100}%`, background: MIX_COLORS[i] }} />
                    </span>
                    <span className="text-right tabular-nums text-tx-alt">{Math.round((n / mixTotal) * 100)}%</span>
                  </div>
                ))}
              </div>
            )}
            {hasRight && (
              <div className="flex flex-col gap-3.5">
                {prof.allColors.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <p className="typo-body-xs font-semibold text-tx-alt">주요 컬러</p>
                    <div className="flex flex-wrap gap-x-3 gap-y-1.5">
                      {prof.allColors.slice(0, 6).map(([c]) => (
                        <span key={c} className="flex items-center gap-1.5 typo-body-xs text-tx-default">
                          <i className="rounded-full size-5 shrink-0 ring-1 ring-inset ring-black/10" style={{ background: COLOR_HEX[c] ?? "#ddd" }} />
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {traits.map(([label, vals]) => (
                  <div key={label} className="flex flex-col gap-2">
                    <p className="typo-body-xs font-semibold text-tx-alt">{label}</p>
                    <div className="flex flex-wrap gap-1">
                      {vals.map(([k]) => (
                        <span key={k} className="px-1.5 py-0.5 rounded bg-fill-bg-strong typo-label-sm text-tx-default">
                          {k}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })()}

      {products.length > 0 && (
        <div className="px-5 pt-4 pb-1">
          <p className="typo-body-xs font-semibold text-tx-alt">매거진 이미지에 소개된 상품</p>
        </div>
      )}
      {products.length > 0 && (
        <div className="overflow-auto max-h-[480px]">
          <table className="w-full border-collapse">
            <thead className="sticky top-0 bg-white">
              <tr>
                <th className={`${TH} pl-5`}>상품</th>
                <th className={TH}>유형</th>
                <th className={TH}>컬러·소재</th>
                <th className={`${TH} text-right`}>가격</th>
                <th className={`${TH} pr-5`}>매거진</th>
              </tr>
            </thead>
            <tbody>
              {products.map((x, i) => {
                const kws = x.keywords ?? [];
                const item = kws.find(([g]) => g === "item")?.[1];
                const attrs = [...kws.filter(([g]) => g === "color").map(([, k]) => k), ...(x.materials ?? [])].slice(0, 3);
                return (
                  <tr key={`${x.image}-${i}`}>
                    <td className={`${TD} pl-5`}>
                      <a href={x.post.permalink} target="_blank" rel="noreferrer" className="flex items-center gap-3 hover:underline">
                        {x.image && <img src={liveImg(x.image)} alt="" loading="lazy" className="object-cover rounded-md size-20 shrink-0 bg-fill-bg-strong" />}
                        <span className="line-clamp-2">{x.name || "(상품명 없음)"}</span>
                      </a>
                    </td>
                    <td className={TD}>{item ?? "–"}</td>
                    <td className={`${TD} text-tx-alt`}>{attrs.join(" · ") || "–"}</td>
                    <td className={`${TD} text-right tabular-nums whitespace-nowrap`}>{x.price_krw ? won(x.price_krw) : x.price || "–"}</td>
                    <td className={`${TD} pr-5 typo-body-xs text-tx-assistive whitespace-nowrap`}>@{x.post.mag}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

