import type { KeyWordProps } from "@/types/Filter";

// 유형분석 Item 펼침 — 피그마 1081-12896
// 바탕 #EAF2FE·아래 1px #E4E4E4·위아래 4 / 머리: 좌우 20 위아래 4, 14px 600 #1A75FF(핏·소재·기타)
// 목록: 좌우 20 위아래 8, 12px 600, 줄 간격 12 · 순위 #1A75FF + 이름 #242628(간격 8)
const COLS: { key: "fit" | "material" | "etc"; label: string }[] = [
  { key: "fit", label: "핏" },
  { key: "material", label: "소재" },
  { key: "etc", label: "기타" },
];

// 펼친 칸의 핏·소재·기타는 위 표의 카테고리·합계(SKU)·비중 열과 같은 위치에서 시작한다(NewTypeBox 머리줄과 같은 칸 나누기).
// 비중 열(56 + 화살표 22)은 좁아서, 기타 칸은 오른쪽 여백까지 써서 글자가 잘리지 않게 한다.
const COL_CLASS = ["min-w-0 flex-1", "min-w-0 flex-1", "-mr-5 w-[98px] shrink-0"];

const KeyWordBox: React.FC<KeyWordProps> = (props) => {
  return (
    <div className="flex w-full flex-col border-b border-line-normal-alternative bg-data-blue-lighten py-1">
      <div className="flex px-5 py-1 typo-title-sm text-data-blue-default">
        {COLS.map((c, ci) => (
          <span key={c.key} className={COL_CLASS[ci]}>{c.label}</span>
        ))}
      </div>
      <div className="flex px-5 py-2 typo-title-xs">
        {COLS.map((c, ci) => (
          <div key={c.key} className={`flex flex-col items-start gap-3 pr-2 ${COL_CLASS[ci]}`}>
            {(props[c.key] ?? []).slice(0, 3).map((v, i) => (
              <div key={i} className="flex min-w-0 max-w-full items-center gap-2">
                <span className="shrink-0 text-data-blue-default">{i + 1}위</span>
                <span className="truncate text-text-normal-normal" title={v}>{v}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

export default KeyWordBox;
