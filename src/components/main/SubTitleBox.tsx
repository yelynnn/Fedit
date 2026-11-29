import type { TitleBox } from "@/types/Main";
import QuestionTooltip from "../common/QuestionTooltip";

function SubTitleBox({ title, label, infoText }: TitleBox) {
  return (
    // 피그마 9855-22911 섹션 제목 — Headline 24px·600 #242628, 줄높이 133%, 자간 -2%(-0.48px), 태그와 간격 8px
    <div className="flex items-center gap-2 font-semibold">
      <header className="text-[24px] leading-[1.33] tracking-[-0.48px] text-[#242628]">{title}</header>
      {/* <p className="text-base text-icon-neutral leading-6 mt-3">{sub_title}</p> */}
      <QuestionTooltip label={label} infoText={infoText} />
    </div>
  );
}

export default SubTitleBox;
