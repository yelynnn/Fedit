import AgentMessage from './AgentMessage';
import { LOADING_STEPS } from './useAgentConversation';
import type { Message } from '@/types/chat';
import resetIcon from '@/assets/etc/resetIcon.svg';

// 대화 메시지 목록 + 응답 대기 단계 — 패널과 전체화면이 같은 모양으로 그린다.

interface Props {
  messages: Message[];
  isLoading: boolean;
  loadingStep: number;
  onSend: (text: string) => void;
  sendDisabled: boolean;
  // 'panel' — 플로팅 챗봇 패널. 생성 중·오류 블록은 이제 패널·전체화면이 같은 모양(피그마 10003-22958/22966)
  variant?: 'page' | 'panel';
  onRetry?: () => void;
}

export default function AgentThread({
  messages,
  isLoading,
  loadingStep,
  onSend,
  sendDisabled,
  onRetry,
}: Props) {
  return (
    <>
      {messages.map((msg, i) =>
        // Error — 피그마 10003-22966(패널·전체화면 공통): #F9FAFB 바탕·1px #E4E4E4·둥글기 12·여백 16·간격 8
        msg.role === 'assistant' && msg.id.endsWith('-error') ? (
          <div
            key={msg.id}
            className="flex w-full max-w-[800px] flex-col items-start gap-2 rounded-lg border border-line-normal-alternative bg-fill-normal-strong p-4"
          >
            <p className="typo-title-sm text-text-normal-strong">
              답변을 가져오지 못했어요
            </p>
            <p className="typo-body-sm text-text-normal-alternative">
              일시적인 오류입니다. 질문은 그대로 두었으니 다시 시도해 주세요.
            </p>
            {i === messages.length - 1 && onRetry && (
              // Box Buttons · tertiary · sm — 높이 28px, 여백 4px 8px, 간격 4px, 둥글기 8px
              <button
                type="button"
                onClick={onRetry}
                disabled={sendDisabled}
                className="flex items-center h-7 gap-1 px-2 py-1 rounded-md bg-fill-normal-interaction-hover typo-title-xs text-text-normal-neutral hover:bg-fill-normal-interaction-pressed disabled:opacity-40"
              >
                <img src={resetIcon} alt="" className="size-[18px]" />
                다시 시도
              </button>
            )}
          </div>
        ) : (

        <AgentMessage
          key={msg.id}
          message={msg}
          onSend={onSend}
          sendDisabled={sendDisabled}
          question={
            msg.role === 'assistant' && messages[i - 1]?.role === 'user' ? messages[i - 1].content : undefined
          }
        />
        ),
      )}

      {/* Generating — 피그마 10003-22958(패널·전체화면 공통): 흰 바탕·둥글기 12·여백 16·간격 10.
          '답변을 만들고 있어요' Body(md)/medium #3D3F41, 단계 Body(md)/small — 지금 단계 #242628 '중…', 나머지 #6F7173.
          인터랙션: 나타날 때 살짝 떠오르며 등장, 단계 색은 부드럽게 넘어가고, 스켈레톤은 은은하게 깜빡인다. */}
      {isLoading && (
        <div
          role="status"
          aria-live="polite"
          className="flex w-full max-w-[800px] flex-col gap-[10px] rounded-lg bg-white p-4 animate-in fade-in slide-in-from-bottom-1 duration-300"
        >
          <p className="typo-body-md text-text-normal-neutral">답변을 만들고 있어요</p>
          {LOADING_STEPS.map((step, i) => (
            <p
              key={step}
              className={`typo-body-sm transition-colors duration-300 ${i === loadingStep ? 'text-text-normal-normal' : 'text-text-normal-alternative'}`}
            >
              {i + 1}. {step}
              {i === loadingStep ? ' 중…' : ''}
            </p>
          ))}
          <div className="flex flex-col gap-2 animate-pulse" aria-hidden>
            <span className="h-3 w-full rounded-sm bg-trend-steady-subtle" />
            <span className="h-3 w-[72%] rounded-sm bg-trend-steady-subtle" />
          </div>
        </div>
      )}
    </>
  );
}
