import { useEffect, useState } from "react";
import { GetSizeChart, type SizeChart } from "@/apis/AnalysisAPI";

// 상품 실측표 — 쇼핑몰 상세의 '실측 사이즈' 표처럼 행 = 사이즈, 열 = 부위(총장·어깨너비·가슴단면 …).
// 실측이 없거나 불러오지 못하면 아무것도 그리지 않는다.
const TH = "px-3 py-2.5 text-center typo-body-xs font-semibold text-tx-alt whitespace-nowrap border-b border-line-alt bg-fill-bg-strong";
const TD = "px-3 py-2.5 text-center whitespace-nowrap typo-body-sm text-tx-default border-b border-line-alt tabular-nums";

export default function SizeChartBox({ itemcode }: { itemcode: string }) {
  const [chart, setChart] = useState<SizeChart | null>(null);

  useEffect(() => {
    let alive = true;
    setChart(null);
    if (!itemcode) return;
    GetSizeChart({ itemcode })
      .then((d) => alive && setChart(d))
      .catch(() => alive && setChart(null));
    return () => {
      alive = false;
    };
  }, [itemcode]);

  if (!chart || chart.sizes.length === 0 || chart.rows.length === 0) return null;

  const hasFlat = chart.rows.some((r) => r.label.endsWith("단면"));

  return (
    <div className="flex flex-col w-full gap-3 mb-4">
      <div className="flex items-end justify-between">
        <span className="typo-title-sm text-tx-default">실측 사이즈</span>
        <span className="typo-label-xs text-tx-assistive">단위: {chart.unit}</span>
      </div>
      <div className="overflow-x-auto border rounded-lg border-line-alt">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={`${TH} text-left pl-4`}>사이즈</th>
              {chart.rows.map((r) => (
                <th key={r.part} className={TH}>
                  {r.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {chart.sizes.map((size, i) => (
              <tr key={size} className="last:[&>td]:border-b-0 hover:bg-fill-hover">
                <td className={`${TD} text-left pl-4 typo-title-xs text-tx-strong`}>{size}</td>
                {chart.rows.map((r) => (
                  <td key={r.part} className={TD}>
                    {r.values[i] ?? <span className="text-tx-assistive">-</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="typo-label-xs text-tx-assistive">
        {hasFlat && "단면은 옷을 펼쳐 놓고 잰 한쪽 너비예요. "}
        측정 방법에 따라 1~3cm 오차가 있을 수 있어요.
      </p>
    </div>
  );
}
