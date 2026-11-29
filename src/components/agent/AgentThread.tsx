import AgentMessage from './AgentMessage';
import { IconCheck, Spin } from './AgentV2Answer';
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
  // 'panel' — 플로팅 챗봇 패널(피그마 8765-41566): 생성 중·오류 블록을 정의서 모양으로 그린다
  variant?: 'page' | 'panel';
  onRetry?: () => void;
}

export default function AgentThread({
  messages,
  isLoading,
  loadingStep,
  onSend,
  sendDisabled,
  variant = 'page',
  onRetry,
}: Props) {
  const isPanel = variant === 'panel';
  return (
    <>
      {messages.map((msg, i) =>
        // Case · error — #F9FAFB 바탕·1px #E4E4E4·둥글기 12px·여백 16px·간격 8px
        isPanel && msg.role === 'assistant' && msg.id.endsWith('-error') ? (
          <div
            key={msg.id}
            className="flex flex-col items-start w-full gap-2 p-4 bg-[#F9FAFB] border border-[#E4E4E4] rounded-lg"
          >
            <p className="text-[14px] font-semibold leading-[1.43] tracking-[-0.07px] text-[#0B0E0F]">
              답변을 가져오지 못했어요
            </p>
            <p className="text-[14px] font-medium leading-[1.43] tracking-[-0.07px] text-[#6F7173]">
              일시적인 오류입니다. 질문은 그대로 두었으니 다시 시도해 주세요.
            </p>
            {i === messages.length - 1 && onRetry && (
              // Box Buttons · tertiary · sm — 높이 28px, 여백 4px 8px, 간격 4px, 둥글기 8px
              <button
                type="button"
                onClick={onRetry}
                disabled={sendDisabled}
                className="flex items-center h-7 gap-1 px-2 py-1 rounded-md bg-[rgba(11,14,15,0.05)] text-[12px] font-semibold leading-[1.33] text-[#3D3F41] hover:bg-[rgba(11,14,15,0.08)] disabled:opacity-40"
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

      {/* Case · generating — 흰 바탕·둥글기 12px·여백 16px·간격 10px, 단계(지난·다음 #6F7173, 지금 #242628) + 스켈레톤 */}
      {isLoading && isPanel && (
        <div className="flex flex-col w-full gap-[10px] p-4 bg-white rounded-lg">
          <p className="text-[16px] font-medium leading-[1.5] tracking-[-0.08px] text-[#3D3F41]">
            답변을 만들고 있어요
          </p>
          {LOADING_STEPS.map((step, i) => (
            <p
              key={step}
              className={`text-[14px] font-medium leading-[1.43] tracking-[-0.07px] ${
                i === loadingStep ? 'text-[#242628]' : 'text-[#6F7173]'
              }`}
            >
              {i + 1}. {step}
              {i === loadingStep ? ' 중…' : ''}
            </p>
          ))}
          <div className="flex flex-col gap-2 animate-pulse">
            <span className="h-3 w-full rounded-sm bg-[#ECEEF0]" />
            <span className="h-3 w-[72%] rounded-sm bg-[#ECEEF0]" />
          </div>
        </div>
      )}

      {/* .steps — 응답 대기 중 "생각 중…" + 단계 목록(가짜 진행) */}
      {isLoading && !isPanel && (
        <div className="text-[12px] text-[#666]">
          <div className="flex items-center gap-[5px] py-0.5">
            <Spin />
            <span className="text-[10px] font-bold px-[7px] py-px rounded-full bg-[#F1F1F1] text-[#666]">
              생각 중…
            </span>
          </div>
          <ol className="mt-1.5 flex flex-col gap-1 text-[11.5px] text-[#8A8A8A]">
            {LOADING_STEPS.slice(0, loadingStep + 1).map((step, i) => (
              <li key={step} className="flex gap-1.5 items-start">
                {i < loadingStep ? <IconCheck /> : <Spin />}
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </>
  );
}
