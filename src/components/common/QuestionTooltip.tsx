import { useState } from "react";
import helpSmall from "@/assets/etc/helpSmall.png";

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

      {showTooltip && (
        <div className="absolute left-0 top-[calc(100%+12px)] w-max max-w-[300px] bg-fill-primary text-white rounded-2xl text-sm py-3 px-5 shadow-lg z-50">
          <div className="flex items-center gap-2 mb-2">
            <img src={helpSmall} alt="info" className="w-4 h-4" />
            <span className="text-sm font-semibold">도움말</span>
          </div>

          <p className="text-sm font-semibold text-white whitespace-pre-line">
            {infoText}
          </p>

          <div className="absolute -top-1 left-6 w-2.5 h-2.5 bg-fill-primary rotate-45" />
        </div>
      )}
    </div>
  );
}

export default QuestionTooltip;
