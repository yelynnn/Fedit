import { useState } from "react";
import helpSmall20WhiteIcon from "@/assets/etc/helpSmall20WhiteIcon.svg";

interface QuestionTooltipProps {
  label: string;
  infoText: string;
}

function QuestionTooltip({ label, infoText }: QuestionTooltipProps) {
  const [showTooltip, setShowTooltip] = useState(false);

  // 누를 필요 없이 마우스를 올리면 바로 도움말이 뜨고, 벗어나면 닫힌다
  return (
    <div
      className="relative inline-block"
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
    >
      <div className="flex cursor-default items-center gap-1 px-2 py-1 border border-data-blue-medium bg-falling-bg rounded-full">
        <span className="text-tx-alt text-xs font-semibold leading-[1.33] whitespace-nowrap">{label}</span>
      </div>

      {/* Tooltip · helper — 피그마 1038-14938: #242628·둥글기 8·좌우 20 위아래 12·간격 4, 그림자 0 4 16 rgba(0,0,0,0.1), 폭 최대 376
          머리: help_small 20 + '도움말' 14px 600 흰색(간격 8) / 본문 14px 600 흰색 */}
      {showTooltip && (
        <div className="absolute left-0 top-[calc(100%+8px)] z-50 flex w-max max-w-[376px] flex-col gap-1 rounded-md bg-[#242628] px-5 py-3 shadow-[0_4px_16px_0_rgba(0,0,0,0.1)]">
          <div className="flex items-center gap-2">
            <img src={helpSmall20WhiteIcon} alt="" className="size-5 shrink-0" />
            <span className="truncate text-[14px] font-semibold leading-[1.43] tracking-[-0.07px] text-white">도움말</span>
          </div>
          <p className="whitespace-pre-line text-[14px] font-semibold leading-[1.43] tracking-[-0.07px] text-white [word-break:keep-all]">
            {infoText}
          </p>
        </div>
      )}
    </div>
  );
}

export default QuestionTooltip;
