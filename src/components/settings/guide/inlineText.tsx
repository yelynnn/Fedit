import type { ReactNode } from "react";
import trendUp24Icon from "@/assets/etc/trendUp24Icon.svg";
import trendDown24Icon from "@/assets/etc/trendDown24Icon.svg";
import trendFlat24Icon from "@/assets/etc/trendFlat24Icon.svg";
import help24DarkIcon from "@/assets/etc/help24DarkIcon.svg";

// 가이드 본문 인라인 표기
//  **굵게**            → 600 #0B0E0F
//  {{chip-up:상승}}     → 상승 뱃지(#FEECEC, 아이콘 24 + 14·500 #FF4242) · chip-down(#EAF2FE/#0066FF) · chip-flat(#ECEEF0/#6F7173)
//  {{up}} {{down}} {{flat}} → 순위 아이콘만(24) · {{help}} → 도움말 아이콘(24)
const TREND = {
  up: { icon: trendUp24Icon, chip: "bg-trend-rising-subtle text-trend-rising-default" },
  down: { icon: trendDown24Icon, chip: "bg-data-blue-lighten text-trend-falling-default" },
  flat: { icon: trendFlat24Icon, chip: "bg-trend-steady-subtle text-text-normal-alternative" },
} as const;

export function renderInline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\{\{[^}]+\}\})/g).map((part, i) => {
    const bold = part.match(/^\*\*([^*]+)\*\*$/);
    if (bold)
      return (
        <strong key={i} className="font-semibold text-text-normal-strong">
          {bold[1]}
        </strong>
      );
    const tok = part.match(/^\{\{(chip-)?(up|down|flat|help)(?::([^}]*))?\}\}$/);
    if (tok) {
      const [, chip, kind, label] = tok;
      if (kind === "help")
        return <img key={i} src={help24DarkIcon} alt="" className="inline-block size-6 align-middle" />;
      const t = TREND[kind as keyof typeof TREND];
      if (chip)
        return (
          <span key={i} className={`mx-0.5 inline-flex items-center gap-1 rounded-sm px-1 align-middle typo-body-sm ${t.chip}`}>
            <img src={t.icon} alt="" className="size-6 shrink-0" />
            {label}
          </span>
        );
      return <img key={i} src={t.icon} alt="" className="inline-block size-6 align-middle" />;
    }
    return <span key={i}>{part}</span>;
  });
}
