import { Treemap, ResponsiveContainer, Tooltip } from "recharts";

interface ColorTreeMapProps {
  title?: string;
  /** 제목 옆에 작게 붙는 보조 문구(예: 내 브랜드의 브랜드명) */
  subtitle?: string;
  data?: any[];
  onClose?: () => void;
}

// 타일 사이 간격 4px — 각 타일을 사방 2px씩 줄여 그린다
const TILE_GAP = 4;
// 타일 안쪽 여백 16px
const PAD = 16;

const CustomContent = (props: any) => {
  const { x, y, width, height, name, size, fill, depth } = props;

  if (depth === 0 || !name) return null;

  const half = TILE_GAP / 2;
  const tx = x + half;
  const ty = y + half;
  const tw = Math.max(width - TILE_GAP, 0);
  const th = Math.max(height - TILE_GAP, 0);

  const clipId = `treemap-clip-${Math.round(x)}-${Math.round(y)}`;

  // 셀 크기에 따라 텍스트 레이아웃 결정
  const isLarge = tw >= 110 && th >= 56;
  const isMedium = tw >= 64 && th >= 48;
  const isSmall = tw >= 32 && th >= 24;

  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <rect x={tx} y={ty} width={tw} height={th} />
        </clipPath>
      </defs>

      {/* 배경 타일 — Line/Normal/Assistive(#F6F8FA) 1px 테두리 */}
      <rect
        x={tx}
        y={ty}
        width={tw}
        height={th}
        style={{
          fill: fill || "#eee",
          fillOpacity: 0.4,
          stroke: "#F6F8FA",
          strokeWidth: 1,
        }}
      />

      {/* 텍스트: clipPath로 셀 밖으로 절대 안 넘침 — Title(sb)/medium 16px·600, #3D3F41 */}
      <g clipPath={`url(#${clipId})`}>
        {isLarge && (
          <text
            x={tx + PAD}
            y={ty + PAD + 17}
            fill="#3D3F41"
            fontSize="16"
            fontWeight="600"
            letterSpacing="-0.08"
          >
            {name}
            <tspan dx="4">{size}%</tspan>
          </text>
        )}

        {!isLarge && isMedium && (
          <>
            <text
              x={tx + 12}
              y={ty + 12 + 15}
              fill="#3D3F41"
              fontSize="14"
              fontWeight="600"
              letterSpacing="-0.07"
            >
              {name}
            </text>
            <text
              x={tx + 12}
              y={ty + 12 + 35}
              fill="#3D3F41"
              fontSize="14"
              fontWeight="600"
              letterSpacing="-0.07"
            >
              {size}%
            </text>
          </>
        )}

        {!isMedium && isSmall && (
          <text
            x={tx + 6}
            y={ty + 16}
            fill="#3D3F41"
            fontSize="11"
            fontWeight="600"
          >
            {size}%
          </text>
        )}

        {/* 아주 작은 셀은 색상만 보여줌 (텍스트 없음) */}
      </g>
    </g>
  );
};

export default function ColorTreeMap({
  title,
  subtitle,
  data,
  onClose,
}: ColorTreeMapProps) {
  return (
    // 카드 — 테두리 #E4E4E4, 둥글기 12px, 여백 16px, 그림자 없음
    <div className="flex h-[366px] w-full flex-col gap-4 overflow-hidden rounded-lg border border-line-alt bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="min-w-0 truncate text-base font-semibold leading-[1.5] tracking-[-0.08px] text-tx-default">
          {title}
          {subtitle && (
            <span className="ml-2 text-sm font-medium tracking-[-0.07px] text-tx-assistive">
              {subtitle}
            </span>
          )}
        </h2>
        {onClose && (
          <button
            onClick={onClose}
            className="shrink-0 text-gray-400 transition-colors hover:text-gray-600"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>
      {/* 트리맵 — 높이 294px, 둥글기 12px. 바깥 2px은 타일 간격 보정 */}
      <div className="h-[294px] w-full shrink-0 overflow-hidden rounded-lg">
        <div className="-m-[2px] h-[calc(100%+4px)] w-[calc(100%+4px)]">
          <ResponsiveContainer width="100%" height="100%">
            <Treemap
              data={data}
              dataKey="size"
              aspectRatio={4 / 3}
              content={<CustomContent />}
              isAnimationActive={false}
              style={{ backgroundColor: "#fff" }}
            >
              <Tooltip content={() => null} />
            </Treemap>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
