import { useState, useRef, useEffect, useCallback } from 'react';
import { chatTitle } from '@/stores/ChatStore';
import { useChatAutoScroll } from '@/lib/useChatAutoScroll';
import LoadingMotion from "@/components/common/LoadingMotion";
import AgentThread from './AgentThread';
import { useAgentConversation } from './useAgentConversation';
import { useChatStore } from '@/stores/ChatStore';
import { useFilterStore } from '@/stores/FilterStore';
import AgentHeroLogo from '@/components/agent/AgentHeroLogo';
import openInFullIcon from '@/assets/etc/openInFull24Icon.svg';
import addSmall300Icon from '@/assets/etc/addSmall300Icon.svg';
import cancel24Icon from '@/assets/etc/cancel24Icon.svg';
import sendFilledIcon from '@/assets/etc/sendFilledIcon.svg';
import ScrollDownFab from './ScrollDownFab';
import stopIcon from '@/assets/etc/stopIcon.svg';
import IconButton from '@/components/common/IconButton';

interface Props {
  conversationId: string;
  onClose?: () => void;
}

// 그림 모양만 쓰고 색은 상태에 따라 칠하는 아이콘(마스크)
const MaskIcon = ({ src, className }: { src: string; className: string }) => (
  <span
    aria-hidden
    className={`shrink-0 ${className}`}
    style={{
      maskImage: `url("${src}")`,
      WebkitMaskImage: `url("${src}")`,
      maskSize: '100% 100%',
      WebkitMaskSize: '100% 100%',
    }}
  />
);

// 플로팅 FEDI 챗봇 패널 — 피그마 정의서 8765-41566(FEDI_챗봇)
// 패널 500×600 · 여백 20 · 간격 8 · 내부 폭 460. 헤더 34 + 대화 영역(가변) + 입력(칩 노출 92 / 미노출 58)
// 전체화면은 사이드바 "FEDI Agent"(AgentPage)이고, 같은 현재 대화를 이어서 보여준다.
export default function AgentChat({ conversationId, onClose }: Props) {
  const { updateTitle, closeAgent, openNewConversation } = useChatStore((s) => s);
  const setSelectedTab = useFilterStore((s) => s.setSelectedTab);
  const {
    conv,
    messages,
    isEnterprise,
    planLoaded,
    isLoading,
    isLoadingHistory,
    isBusy,
    loadingStep,
    suggestions,
    send,
    retry,
    stop,
  } = useAgentConversation(conversationId);

  const [input, setInput] = useState('');
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(chatTitle(conv?.title));
  const titleInputRef = useRef<HTMLInputElement>(null);

  // 스크롤 — 들어올 때·새 답변을 받을 때 맨 아래로. 위로 올리면 상단 페이드 + '맨 아래로' 버튼
  const scrollRef = useRef<HTMLDivElement>(null);
  const [scrolledUp, setScrolledUp] = useState(false);
  const [scrolledFromTop, setScrolledFromTop] = useState(false);
  const scrollToBottom = useCallback((smooth = true) => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
  }, []);
  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    setScrolledFromTop(el.scrollTop > 0);
    setScrolledUp(el.scrollHeight - el.scrollTop - el.clientHeight > 24);
  };
  useChatAutoScroll(conversationId, conv?.messages?.length ?? 0, isLoading, scrollToBottom);
  // 답변이 아래로 길어지면 스크롤하지 않아도 '맨 아래로' FAB를 띄운다
  useEffect(() => {
    requestAnimationFrame(onScroll);
  });

  useEffect(() => {
    if (editingTitle) titleInputRef.current?.focus();
  }, [editingTitle]);

  // 제목이 바깥에서 바뀌면 입력값도 맞춘다
  useEffect(() => {
    if (conv?.title && !editingTitle) setTitleDraft(conv.title);
  }, [conv?.title, editingTitle]);

  // 새 대화(제목 없음)는 머리에 'FEDI Agent'로 보인다
  const currentTitle = chatTitle(conv?.title);

  const commitTitle = () => {
    const trimmed = titleDraft.trim();
    if (trimmed) updateTitle(conversationId, trimmed);
    else setTitleDraft(currentTitle);
    setEditingTitle(false);
  };

  const handleSend = (text?: string) => {
    const query = (text ?? input).trim();
    if (!query || isBusy || !isEnterprise) return;
    setInput('');
    send(query);
  };

  const isEmpty = !isLoadingHistory && messages.length === 0 && !isLoading;
  // 제안 칩 — 새 대화에서만, 입력을 시작하면 숨긴다(입력 92 → 58)
  const showChips = isEmpty && !input && suggestions.length > 0;
  const canSend = isEnterprise && !!input.trim() && !isBusy;


  return (
    // 둥글기 20px, 1px #E4E4E4(안쪽 선 — 내부 폭 460 유지), 그림자 0 0 30 rgba(0,0,0,0.04), 흰색(29.231%) → #F4FFEE(156.54%) 세로 그라데이션
    <div className="flex flex-col w-[500px] h-[min(600px,calc(100vh-120px))] gap-2 p-5 overflow-hidden rounded-[20px] shadow-[inset_0_0_0_1px_#E4E4E4,0_0_30px_0_rgba(0,0,0,0.04)] bg-[linear-gradient(180deg,#FFFFFF_29.231%,#F4FFEE_156.54%)]">
      {/* chat/panel-header — 피그마 9349-95087: 간격 24px. 제목 Title(sb)/medium 16·600 #242628(말줄임, 아이콘 없음) · 새 채팅·전체 화면·닫기(간격 4px) */}
      <div className="flex items-center w-full gap-6 shrink-0">
        <div className="flex items-center flex-1 min-w-0 gap-3">
          {editingTitle ? (
            <input
              ref={titleInputRef}
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={commitTitle}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.nativeEvent.isComposing) commitTitle();
                if (e.key === 'Escape') {
                  setTitleDraft(currentTitle);
                  setEditingTitle(false);
                }
              }}
              className="flex-1 min-w-0 bg-transparent border-b border-[#A1A3A5] outline-none typo-title-md text-text-normal-normal"
            />
          ) : (
            <button
              type="button"
              onDoubleClick={() => {
                if (isEmpty) return;
                setTitleDraft(currentTitle);
                setEditingTitle(true);
              }}
              title={isEmpty ? undefined : '더블클릭으로 제목 수정'}
              className="min-w-0 text-left truncate typo-title-md text-text-normal-normal"
            >
              {currentTitle}
            </button>
          )}
        </div>
        {/* actions — 피그마 9349-95084: Icon Button · tertiary · md 34(아이콘 24), 간격 4 — 새 대화 · 전체화면 · 닫기 */}
        <div className="flex items-center gap-1 shrink-0">
          {/* 새 채팅 — 빈 대화를 열어 처음 화면으로. 이미 새 채팅이면 버튼을 두지 않는다 */}
          {!isEmpty && (
            <IconButton
              icon={addSmall300Icon}
              label="새 채팅"
              tooltip="새 채팅"
              tooltipSide="bottom"
              size="md"
              onClick={() => openNewConversation()}
            />
          )}
          {/* 전체화면 — 같은 대화를 사이드바 "FEDI Agent" 화면으로 옮겨서 연다 */}
          {/* Icon Button · tertiary · md */}
          <IconButton
            icon={openInFullIcon}
            label="전체 화면"
            tooltip="전체 화면"
            tooltipSide="bottom"
            size="md"
            onClick={() => {
              closeAgent();
              setSelectedTab('FEDI Agent');
            }}
          />
          <IconButton icon={cancel24Icon} label="닫기" tooltip="닫기" tooltipSide="bottom" size="md" onClick={onClose} />
        </div>
      </div>

      {/* Messages — 스크롤 컨테이너(대화 영역은 가변), 간격 16px */}
      <div className="relative flex-1 min-h-0">
        <div
          ref={scrollRef}
          onScroll={onScroll}
          className="flex flex-col h-full gap-4 overflow-y-auto hide-scrollbar"
        >
          {isLoadingHistory && (
            <LoadingMotion label="대화를 불러오는 중…" className="h-full" />
          )}

          {/* Case · new chat — 가운데 3D 로고 · 18px·600 제목 · 14px·500 안내(간격 12px) */}
          {isEmpty && (
            <div className="flex flex-col items-center justify-center flex-1 gap-3 text-center">
              <AgentHeroLogo still />
              <p className="typo-title-lg text-text-normal-normal">
                무엇을 도와드릴까요?
              </p>
              <p className="typo-body-sm text-text-normal-alternative">
                상품·브랜드·트렌드를 물어보세요.
                <br />
                수집된 데이터를 근거로 답변합니다.
              </p>
            </div>
          )}

          <AgentThread
            messages={messages}
            isLoading={isLoading}
            loadingStep={loadingStep}
            onSend={handleSend}
            sendDisabled={isBusy || !isEnterprise}
            variant="panel"
            onRetry={retry}
          />
        </div>

        {/* 상단 페이드 40px(흰색 → 투명) — 위에서 내려왔을 때만 */}
        {scrolledFromTop && (
          <div className="absolute inset-x-0 top-0 h-10 pointer-events-none bg-gradient-to-b from-white to-transparent" />
        )}
        {/* '맨 아래로' FAB — 하단 가운데, 아래 여백 8px. 40px 흰 원·1px #E4E4E4·그림자 0 2 8 rgba(0,0,0,0.08) */}
        {scrolledUp && <ScrollDownFab generating={isLoading} onClick={() => scrollToBottom()} />}
      </div>

      {/* chat input · small — 제안 칩(간격 8px) + 입력(간격 4px) */}
      <div className="flex flex-col items-end w-full gap-1 shrink-0">
        {showChips && (
          <div className="flex w-full gap-2 overflow-x-auto hide-scrollbar">
            {suggestions.map((s) => (
              // capsule button · secondary · sm — 높이 30px, 여백 4px 10px, 1px #E4E4E4, 12px·500 #3D3F41
              <button
                key={s}
                type="button"
                onClick={() => handleSend(s)}
                disabled={isBusy || !isEnterprise}
                className="flex items-center justify-center h-[30px] shrink-0 px-[10px] py-1 bg-white border border-line-normal-alternative rounded-full typo-body-xs text-text-normal-neutral whitespace-nowrap hover:bg-fill-normal-strong disabled:opacity-50"
              >
                {s}
              </button>
            ))}
          </div>
        )}
        {/* 입력(피그마 chat input · small) — 흰 바탕(사용 불가 #F9FAFB), 1px #F6F8FA(높이 58px에 포함), 알약 모양, 여백 6px,
            간격 12px, 그림자 0 0 15 #FEF4E6. 포커스해도 선 색은 바뀌지 않는다 */}
        <div
          className={`flex items-center w-full gap-3 p-[6px] border border-line-normal-assistive rounded-full shadow-[0_0_15px_0_#FEF4E6] ${
            isEnterprise ? 'bg-white' : 'bg-fill-normal-strong'
          }`}
        >
          <div className="flex items-center flex-1 min-w-0 px-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                // 한글 조합 중 Enter는 무시(조합 확정 Enter로 두 번 전송되는 것 방지)
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              disabled={!isEnterprise}
              placeholder={
                isEnterprise || !planLoaded ? '어떤 것을 도와드릴까요?' : 'Enterprise 요금제에서만 이용할 수 있어요'
              }
              className="flex-1 min-w-0 bg-transparent outline-none caret-[#56585A] typo-body-md text-text-normal-neutral placeholder:text-text-normal-assistive disabled:cursor-not-allowed"
            />
          </div>
          {/* 생성 중 — 정지 버튼(rgba(0,0,0,0.5) 동그라미 + 28px 정지 아이콘), 누르면 답변 기다리기를 멈춘다 */}
          {isLoading ? (
            <button
              type="button"
              onClick={stop}
              aria-label="답변 멈추기"
              title="답변 멈추기"
              className="flex items-center p-2 rounded-full shrink-0 bg-overlay-dim hover:bg-[rgba(0,0,0,0.6)]"
            >
              <MaskIcon src={stopIcon} className="bg-white size-7" />
            </button>
          ) : (
          // 전송 — 여백 8px 동그라미 + 28px 아이콘. 비활성 #E4E4E4·#BABCBE, 활성 #242628·흰색
          <button
            type="button"
            onClick={() => handleSend()}
            disabled={!canSend}
            aria-label="전송"
            className={`flex items-center p-2 rounded-full shrink-0 transition-colors disabled:cursor-not-allowed ${
              canSend ? 'bg-fill-primary-normal hover:bg-black' : 'bg-fill-normal-interaction-inactive'
            }`}
          >
            <MaskIcon src={sendFilledIcon} className={`size-7 ${canSend ? 'bg-white' : 'bg-[#BABCBE]'}`} />
          </button>
          )}
        </div>
      </div>
    </div>
  );
}
