import { TYPE_COLORS } from "@/lib/typeColors";
import { useCallback, useMemo, useRef, useState } from "react";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  type ChartOptions,
  type ChartData,
} from "chart.js";

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip, Legend);

type RawRow = {
  category: string;
  count: number;
  ratio?: string | number;
};

const COLORS = TYPE_COLORS;
// 폭은 부모(유형 분석 카드)에 맞춰 늘고 준다 — 높이만 고정
const HEIGHT = 39;
const RADIUS = 8;

function normalize(rows: RawRow[]) {
  const hasAllRatio = rows.every((r) => r.ratio !== undefined);
  if (hasAllRatio) {
    return rows.map((r) => ({
      ...r,
      ratioNum:
        typeof r.ratio === "string"
          ? parseFloat(r.ratio.replace("%", "")) / 100
          : Number(r.ratio ?? 0),
    }));
  }
  const total = rows.reduce((s, r) => s + (r.count || 0), 0) || 1;
  return rows.map((r) => ({
    ...r,
    ratioNum: (r.count || 0) / total,
  }));
}

function CustomTooltip({
  category,
  count,
  color,
  x,
  y,
}: {
  category: string;
  count: number;
  color: string;
  x: number;
  y: number;
}) {
  return (
    // Tooltip · type-analysis(피그마 1110-8747) — rgba(0,0,0,0.75)·둥글기 8·좌우 20 위아래 8·폭 158, 그림자 0 4 16 rgba(0,0,0,0.1)
    // 색 칩 12 + 이름 12px 500 흰색(간격 8) / 값 14px 600 흰색
    <div
      className="pointer-events-none absolute z-20 flex w-[158px] items-center justify-between gap-2 rounded-md bg-black/75 px-5 py-2 shadow-[0_4px_16px_0_rgba(0,0,0,0.1)]"
      style={{ left: x, top: y, transform: "translate(-50%, -120%)" }}
    >
      <div className="flex min-w-0 items-center gap-2">
        <span className="size-3 shrink-0 rounded-full" style={{ backgroundColor: color }} />
        <span className="truncate text-[12px] font-medium leading-[1.33] text-white">{category}</span>
      </div>
      <div className="shrink-0 text-[14px] font-semibold leading-[1.43] tracking-[-0.07px] text-white">{count}</div>
    </div>
  );
}

export default function TypeBarChart({ data }: { data: RawRow[] }) {
  const rows = useMemo(() => normalize(data).slice(0, 5), [data]);
  const lastIdx = rows.length - 1;

  const [tooltip, setTooltip] = useState<{
    category: string;
    count: number;
    color: string;
    x: number;
    y: number;
  } | null>(null);

  const lastTooltipRef = useRef<string>("null");

  const chartData: ChartData<"bar"> = useMemo(
    () => ({
      labels: [""],
      datasets: rows.map((r, i) => ({
        label: r.category,
        data: [r.ratioNum * 100],
        backgroundColor: COLORS[i % COLORS.length],
        borderSkipped: false,
        borderRadius:
          i === 0
            ? { topLeft: RADIUS, bottomLeft: RADIUS }
            : i === lastIdx
            ? { topRight: RADIUS, bottomRight: RADIUS }
            : 0,
      })),
    }),
    [rows, lastIdx]
  );

  const externalTooltip = useCallback(
    (ctx: any) => {
      const t = ctx.tooltip;
      if (!t) return;

      if (t.opacity === 0) {
        if (lastTooltipRef.current !== "null") {
          lastTooltipRef.current = "null";
          setTooltip(null);
        }
        return;
      }

      if (t.dataPoints && t.dataPoints.length > 0) {
        const d = t.dataPoints[0];
        const datasetIndex = d.datasetIndex ?? 0;
        const row = rows[datasetIndex];
        if (!row) return;

        const next = {
          category: row.category,
          count: row.count,
          color: COLORS[datasetIndex % COLORS.length],
          x: d.element.x,
          y: d.element.y,
        };
        const snap = JSON.stringify(next);
        if (snap !== lastTooltipRef.current) {
          lastTooltipRef.current = snap;
          setTooltip(next);
        }
      }
    },
    [rows]
  );

  const options: ChartOptions<"bar"> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: "y",
      plugins: {
        legend: { display: false },
        tooltip: {
          enabled: false,
          external: externalTooltip,
        },
      },
      scales: {
        x: { stacked: true, display: false, min: 0, max: 100 },
        y: { stacked: true, display: false },
      },
      animation: false,
    }),
    [externalTooltip]
  );

  return (
    <div className="relative w-full" style={{ height: HEIGHT }}>
      <Bar data={chartData} options={options} />
      {tooltip && (
        <CustomTooltip
          category={tooltip.category}
          count={tooltip.count}
          color={tooltip.color}
          x={tooltip.x}
          y={tooltip.y}
        />
      )}
    </div>
  );
}
