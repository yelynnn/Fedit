import IconButton from "@/components/common/IconButton";
import cancelSmall24Icon from "@/assets/etc/cancelSmall24Icon.svg";
import { Treemap, ResponsiveContainer, Tooltip } from "recharts";

interface ColorTreeMapProps {
  title?: string;
  /** 제목 옆에 작게 붙는 보조 문구(예: 내 브랜드의 브랜드명) */
  subtitle?: string;
  data?: any[];
  onClose?: () => void;
}

// 타일 색 — 피그마 9290-88798 처럼 실제 색을 밝은 파스텔로 바꿔 칠한다(글자 #3D3F41 가 잘 읽히게).
// 예) 블랙 → #EBEBEC(rgba(11,14,15,0.08)), 옐로우 → #F7FFDC, 블루 → #A7D3FF, 그린 → #B0ECA7, 오렌지 → #FFC69B
// - 무채색(채도 낮음·아주 어두움): 어두우면 연회색, 밝으면 #F6F8FA
// - 노랑·초록·파랑·주황 계열은 피그마 지정색, 그 밖(빨강·분홍·보라 등) 유채색: 색상(H)은 유지, 채도는 높이고(60~100%), 명도는 82%(노랑 계열은 원래 밝아서 92%)
// - 갈색처럼 어둡고 따뜻한 색은 채도를 눌러(≤50%) 명도 78% — 주황으로 보이지 않게
// 색 이름으로 먼저 정한다 — 같은 이름(예: 옐로)이 브랜드마다 실제 색 코드가 달라 다른 색으로 칠해지던 문제
// 노랑·초록·파랑·주황·무채색은 피그마 지정색, 빨강·분홍·보라·갈색은 같은 톤의 파스텔로 고정
const NAME_TILE: [RegExp, string][] = [
  [/오프\s?화이트|화이트|아이보리|크림|에크루/, "#F6F8FA"],
  [/블랙|차콜|그레이|실버|멜란지/, "#EBEBEC"],
  [/네이비|블루|스카이|인디고|데님|코발트/, "#A7D3FF"],
  [/그린|카키|올리브|민트|세이지/, "#B0ECA7"],
  [/옐로|머스타드|레몬|버터/, "#F7FFDC"],
  [/오렌지|코랄|테라코타/, "#FFC69B"],
  [/브라운|베이지|카멜|탄|모카|초코/, "#E8D4C0"],
  [/핑크|로즈/, "#FBC8DD"],
  [/퍼플|보라|바이올렛|라벤더|라일락/, "#D9C8F7"],
  [/레드|버건디|와인|체리/, "#FBB0AE"],
];
function tileColorFor(name: string | undefined, hex?: string): string {
  const n = String(name ?? "");
  const hit = NAME_TILE.find(([re]) => re.test(n));
  return hit ? hit[1] : tileColor(hex);
}

function tileColor(hex?: string): string {
  if (!hex) return "#EBEBEC";
  const m = hex.replace("#", "").match(/^([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return hex;
  let v = m[1];
  if (v.length === 3) v = v.split("").map((c) => c + c).join("");
  const r = parseInt(v.slice(0, 2), 16) / 255;
  const g = parseInt(v.slice(2, 4), 16) / 255;
  const b = parseInt(v.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  // 무채색 판단은 채도(HSL)보다 실제 색 차이(chroma)로 — 아이보리·라이트 그레이처럼 밝은데 살짝 색이 도는 색은
  // HSL 채도가 높게 나와 주황·노랑으로 칠해지던 문제가 있었다
  if (d < 0.12 || l < 0.18) return l < 0.85 ? "#EBEBEC" : "#F6F8FA";
  // 피그마에 정해 둔 계열 색은 그대로 쓴다 — 노랑 #F7FFDC, 초록 #B0ECA7, 파랑 #A7D3FF, 주황 #FFC69B (갈색은 아래 규칙)
  const warmDark = l < 0.4 && h >= 10 && h <= 45;
  if (h >= 45 && h < 75) return "#F7FFDC";
  if (h >= 75 && h < 170) return "#B0ECA7";
  if (h >= 170 && h < 255) return "#A7D3FF";
  if (h >= 15 && h < 45 && !warmDark) return "#FFC69B";
  let s2 = Math.min(1, Math.max(0.6, sat * 1.4));
  let l2 = h >= 45 && h <= 80 ? 0.92 : 0.82;
  if (warmDark) {
    s2 = Math.min(s2, 0.5);
    l2 = 0.78;
  }
  return `hsl(${Math.round(h)} ${Math.round(s2 * 100)}% ${Math.round(l2 * 100)}%)`;
}

// 타일 사이 간격 4px — 각 타일을 사방 2px씩 줄여 그린다
const TILE_GAP = 4;
// 타일 안쪽 여백 16px
const PAD = 16;

// 글자 폭 대략 계산 — 한글 ≈ 글자 크기, 영문·숫자 ≈ 0.6배, 공백 ≈ 0.3배
const textWidth = (text: string, size: number) =>
  [...text].reduce((w, ch) => {
    if (/\s/.test(ch)) return w + size * 0.3;
    if (/[\u3131-\uD79D]/.test(ch)) return w + size * 0.95;
    return w + size * 0.6;
  }, 0);

// 타일 크기에 맞춰 글자 배치를 고른다 — 잘리지 않게, 안 들어가면 한 단계씩 줄인다
// large: '이름 00%' 한 줄 16px / medium: 이름·% 두 줄 14px / small: % 만 / none: 색만
function tileLayout(name: string, size: number, tw: number, th: number) {
  const pct = `${size}%`;
  const line = `${name} ${pct}`;
  if (th >= 56 && PAD * 2 + textWidth(line, 16) <= tw) return "large";
  // 한 단계 작게(14px) 한 줄 — 안 되면 두 줄
  if (th >= 44 && 24 + textWidth(line, 14) <= tw) return "mediumLine";
  if (th >= 60 && 24 + Math.max(textWidth(name, 14), textWidth(pct, 14)) <= tw) return "medium";
  if (th >= 24 && 12 + textWidth(pct, 11) <= tw) return "small";
  return "none";
}

const CustomContent = (props: any) => {
  const { x, y, width, height, name, size, fill, depth } = props;

  if (depth === 0 || !name) return null;

  const half = TILE_GAP / 2;
  const tx = x + half;
  const ty = y + half;
  const tw = Math.max(width - TILE_GAP, 0);
  const th = Math.max(height - TILE_GAP, 0);

  const clipId = `treemap-clip-${Math.round(x)}-${Math.round(y)}`;

  // 셀 크기·글자 길이에 따라 텍스트 레이아웃 결정(잘리지 않게)
  const layout = tileLayout(String(name), Number(size), tw, th);
  const isLarge = layout === "large";
  const isMediumLine = layout === "mediumLine";
  const isMedium = isLarge || isMediumLine || layout === "medium";
  const isSmall = isMedium || layout === "small";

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
          fill: tileColorFor(name, fill),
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

        {isMediumLine && (
          <text
            x={tx + 12}
            y={ty + 12 + 15}
            fill="#3D3F41"
            fontSize="14"
            fontWeight="600"
            letterSpacing="-0.07"
          >
            {name}
            <tspan dx="4">{size}%</tspan>
          </text>
        )}

        {!isLarge && !isMediumLine && isMedium && (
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

// Tooltip · type-analysis — 피그마 1110-8747: rgba(0,0,0,0.75)·둥글기 8·좌우 20 위아래 8, 그림자 0 4 16 rgba(0,0,0,0.1), 폭 158
// 색 칩 12(원) + 색 이름 12px 500 흰색(간격 8) / 비중 14px 600 흰색
const SmallTileTooltip = (props: any) => {
  const { active, payload } = props;
  if (!active || !payload?.length) return null;
  const node = payload[0]?.payload ?? {};
  const w = Math.max((node.width ?? 0) - TILE_GAP, 0);
  const h = Math.max((node.height ?? 0) - TILE_GAP, 0);
  // 이름까지 보이는 타일은 툴팁이 필요 없다
  const layout = tileLayout(String(node.name ?? ""), Number(node.size ?? 0), w, h);
  if (layout === "large" || layout === "mediumLine" || layout === "medium") return null;
  return (
    <div className="flex w-[158px] flex-col gap-2 rounded-md bg-black/75 px-5 py-2 shadow-[0_4px_16px_0_rgba(0,0,0,0.1)]">
      <div className="flex w-full items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="size-3 shrink-0 rounded-full" style={{ backgroundColor: node.fill }} />
          <span className="truncate text-[12px] font-medium leading-[1.33] text-white">{node.name}</span>
        </div>
        <span className="shrink-0 text-[14px] font-semibold leading-[1.43] tracking-[-0.07px] text-white">{node.size}%</span>
      </div>
    </div>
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
        {/* 닫기 — Icon Button(tertiary·box·md 34, icon/cancel_small 24) 피그마 5643-31452 */}
        {onClose && (
          <IconButton
            icon={cancelSmall24Icon}
            label="닫기"
            shape="box"
            size="md"
            onClick={onClose}
            className="-my-[5px] shrink-0"
          />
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
              {/* 글자가 다 안 들어가 비중만(또는 아무것도) 보이는 작은 타일만 호버 툴팁 */}
              <Tooltip content={<SmallTileTooltip />} cursor={false} isAnimationActive={false} />
            </Treemap>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
