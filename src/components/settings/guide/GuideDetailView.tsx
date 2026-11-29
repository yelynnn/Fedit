import type { GuideTopic } from "@/types/guide";
import GuideBlocks from "./GuideBlocks";
import arrowBack24GrayIcon from "@/assets/etc/arrowBack24GrayIcon.svg";

// 가이드 상세 — 피그마 '가이드 상세 화면'(9743-53957): 머리(뒤로·제목) 간격 20, 머리와 본문 간격 36
export default function GuideDetailView({
  topic,
  onBack,
}: {
  topic: GuideTopic;
  onBack: () => void;
}) {
  return (
    <div className="mx-auto mt-3 flex w-full max-w-[668px] flex-col gap-9 break-keep">
      <div className="flex flex-col items-start gap-5">
        {/* Text Buttons — 높이 34·여백 8/4·간격 8, arrow_back 24 #A1A3A5 + Title(sb)/medium #6F7173 */}
        <button
          type="button"
          onClick={onBack}
          className="flex h-[34px] items-center gap-2 rounded-md px-2 py-1 typo-title-md text-[#6F7173] transition-colors hover:bg-[rgba(11,14,15,0.05)] active:bg-[rgba(11,14,15,0.08)]"
        >
          <img src={arrowBack24GrayIcon} alt="" className="size-6 shrink-0" />
          가이드 목록
        </button>
        {/* 제목 Headline #0B0E0F + 설명 Body(md)/medium #6F7173, 간격 6 */}
        <div className="flex flex-col gap-1.5">
          <h1 className="typo-headline text-[#0B0E0F]">{topic.title}</h1>
          <p className="typo-body-md text-[#6F7173]">{topic.subtitle}</p>
        </div>
      </div>

      <GuideBlocks blocks={topic.blocks} />
    </div>
  );
}
