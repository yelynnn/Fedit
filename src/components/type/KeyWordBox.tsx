import type { KeyWordProps } from "@/types/Filter";

// 유형분석 Item 펼침 — 피그마 1081-12896
// 바탕 #EAF2FE·아래 1px #E4E4E4·위아래 4 / 머리: 좌우 20 위아래 4, 14px 600 #1A75FF(핏·소재·기타)
// 목록: 좌우 20 위아래 8, 12px 600, 줄 간격 12 · 순위 #1A75FF + 이름 #242628(간격 8)
const COLS: { key: "fit" | "material" | "etc"; label: string }[] = [
  { key: "fit", label: "핏" },
  { key: "material", label: "소재" },
  { key: "etc", label: "기타" },
];

const KeyWordBox: React.FC<KeyWordProps> = (props) => {
  return (
    <div className="flex w-full flex-col border-b border-[#E4E4E4] bg-[#EAF2FE] py-1">
      <div className="grid grid-cols-3 gap-4 px-5 py-1 text-[14px] font-semibold leading-[1.43] tracking-[-0.07px] text-[#1A75FF]">
        {COLS.map((c) => (
          <span key={c.key}>{c.label}</span>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-4 px-5 py-2 text-[12px] font-semibold leading-[1.33]">
        {COLS.map((c) => (
          <div key={c.key} className="flex min-w-0 flex-col items-start gap-3">
            {(props[c.key] ?? []).slice(0, 3).map((v, i) => (
              <div key={i} className="flex min-w-0 max-w-full items-center gap-2">
                <span className="shrink-0 text-[#1A75FF]">{i + 1}위</span>
                <span className="truncate text-[#242628]" title={v}>{v}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

export default KeyWordBox;
