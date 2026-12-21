import { useState, useRef, useLayoutEffect, useEffect } from "react";
import IconButton from "@/components/common/IconButton";
import thumbUp20Icon from "@/assets/etc/thumbUp20Icon.svg";
import thumbDown20Icon from "@/assets/etc/thumbDown20Icon.svg";
import { Icon } from "@iconify/react";
import FeedbackModal from "./FeedbackModal";
import { PostJudge } from "@/apis/AnalysisAPI";

interface AIAnalysisBoxProps {
  content: string;
  itemcode: string;
  isRanking: boolean;
  onDetailClick?: () => void;
}

export default function AIAnalysisBox({
  content,
  itemcode,
  isRanking,
  onDetailClick,
}: AIAnalysisBoxProps) {
  const storageKey = `ai-feedback-${itemcode}`;
  const [feedback, setFeedback] = useState<"none" | "like" | "dislike">(() => {
    const stored = localStorage.getItem(storageKey);
    return (stored as "none" | "like" | "dislike") || "none";
  });
  const [isExpanded, setIsExpanded] = useState(false);
  const [isOverflowing, setIsOverflowing] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showAIInfo, setShowAIInfo] = useState(false);
  const textRef = useRef<HTMLParagraphElement>(null);

  const handleShowAIInfo = () => {
    setShowAIInfo(true);
    setTimeout(() => setShowAIInfo(false), 3000);
  };

  useEffect(() => {
    const stored = localStorage.getItem(`ai-feedback-${itemcode}`);
    setFeedback((stored as "none" | "like" | "dislike") || "none");
  }, [itemcode]);

  const saveFeedback = (value: "none" | "like" | "dislike") => {
    setFeedback(value);
    if (value === "none") {
      localStorage.removeItem(`ai-feedback-${itemcode}`);
    } else {
      localStorage.setItem(`ai-feedback-${itemcode}`, value);
    }
  };

  const handleLike = () => {
    const next = feedback === "like" ? "none" : "like";
    saveFeedback(next);
    if (next === "like") {
      PostJudge({
        itemcode,
        column: "ai_description",
        judge: 1,
        feedback: null,
      }).catch(() => {});
    }
  };

  const handleDislike = () => {
    if (feedback === "dislike") {
      saveFeedback("none");
    } else {
      setIsModalOpen(true);
    }
  };

  const handleModalSubmit = (selectedFeedback: string[]) => {
    saveFeedback("dislike");
    PostJudge({
      itemcode,
      column: "ai_description",
      judge: -1,
      feedback: selectedFeedback,
    }).catch(() => {});
  };

  useLayoutEffect(() => {
    const checkOverflow = () => {
      if (textRef.current) {
        setIsOverflowing(
          textRef.current.scrollHeight > textRef.current.clientHeight + 2,
        );
      }
    };
    checkOverflow();
    window.addEventListener("resize", checkOverflow);
    return () => window.removeEventListener("resize", checkOverflow);
  }, [content]);

  return (
    <div className="flex w-full flex-col items-start self-stretch gap-3 rounded-lg border border-data-violet-light bg-data-violet-assistive px-5 py-4 mb-4">
      <div className="flex items-center justify-between w-full">
        <div className="relative flex items-center gap-1.5">
          <span className="typo-title-sm text-tx-default">
            AI 상품 개요
          </span>
          <span className="typo-body-sm text-tx-neutral">
            by FEDI
          </span>
          <button
            type="button"
            onClick={handleShowAIInfo}
            className="flex items-center justify-center w-4 h-4"
          >
            <Icon icon="ph:question" className="w-4 h-4 text-gray-400" />
          </button>
          {showAIInfo && (
            <>
              <div
                className="absolute z-50 w-3 h-2 overflow-hidden"
                style={{ left: 100, top: 19 }}
              >
                <div className="absolute left-1/2 top-1 h-2.5 w-2.5 -translate-x-1/2 rotate-45 bg-overlay-dim-strong" />
              </div>
              <div
                className="absolute z-50 flex flex-col items-center justify-center gap-2.5 w-[320px] rounded-lg bg-overlay-dim-strong px-3 py-2 shadow-[0_4px_16px_0_rgba(0,0,0,0.10)]"
                style={{ left: 40, top: 27 }}
              >
                <span className="text-center break-keep typo-body-xs text-tx-inverse">
                  AI가 상품의 디자인 특징과 트렌드 요소를 분석해 핵심 내용을
                  한눈에 정리하고, 상품 기획에 필요한 인사이트를 제공해요.
                </span>
              </div>
            </>
          )}
        </div>
        {isRanking && (
          <button
            onClick={onDetailClick}
            className="flex items-center gap-1 typo-title-sm text-gray-700 hover:text-black"
          >
            상품 상세 보기 <Icon icon="ph:caret-right" />
          </button>
        )}
      </div>

      <div className="relative w-full">
        <p
          ref={textRef}
          className={`typo-body-sm ${
            content ? "text-tx-default" : "text-tx-assistive"
          } ${isExpanded ? "" : "line-clamp-3"}`}
        >
          {content || "아직 AI 분석 결과가 없어요."}
        </p>
        {!isExpanded && isOverflowing && (
          <button
            onClick={() => setIsExpanded(true)}
            className="absolute bottom-0 right-0 bg-data-violet-assistive pl-4 typo-label-sm text-gray-400 hover:text-gray-600"
          >
            더보기
          </button>
        )}
        {isExpanded && (
          <div className="flex justify-end mt-1">
            <button
              onClick={() => setIsExpanded(false)}
              className="flex items-center gap-0.5 typo-label-xs text-gray-400 hover:text-gray-600 transition-colors"
            >
              <Icon icon="ph:caret-up" className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* 피드백 줄 — 피그마 8565-39933: rgba(11,14,15,0.05)·둥글기 8·좌우 8 위아래 4·간격 16
          '위의 요약이 도움이 되셨나요?' 14px 500 #3D3F41 / 엄지 Icon Button 28(원, 아이콘 20) 간격 12 */}
      <div className="inline-flex items-center gap-4 rounded-md bg-fill-normal-interaction-hover px-2 py-1">
        <span className="overflow-hidden text-ellipsis whitespace-nowrap typo-body-sm text-text-normal-neutral">
          위의 요약이 도움이 되셨나요?
        </span>
        <div className="flex items-start gap-3">
          <IconButton
            icon={thumbUp20Icon}
            label="도움이 됐어요"
            size="sm"
            shape="circle"
            pressed={feedback === "like"}
            iconColor={feedback === "like" ? "#242628" : undefined}
            onClick={handleLike}
          />
          <IconButton
            icon={thumbDown20Icon}
            label="도움이 안 됐어요"
            size="sm"
            shape="circle"
            pressed={feedback === "dislike"}
            iconColor={feedback === "dislike" ? "#242628" : undefined}
            onClick={handleDislike}
          />
        </div>
      </div>

      <FeedbackModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleModalSubmit}
      />
    </div>
  );
}
