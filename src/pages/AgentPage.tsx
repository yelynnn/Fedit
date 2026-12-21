import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { chatTitle } from "@/stores/ChatStore";
import { useChatAutoScroll } from "@/lib/useChatAutoScroll";
import ScrollDownFab from "@/components/agent/ScrollDownFab";
import LoadingMotion from "@/components/common/LoadingMotion";
import { Icon } from "@iconify/react";
import AgentThread from "@/components/agent/AgentThread";
import { useAgentConversation } from "@/components/agent/useAgentConversation";
import { useChatStore } from "@/stores/ChatStore";
import AgentHistoryPanel from "@/components/agent/AgentHistoryPanel";
import AgentIntroModal from "@/components/agent/AgentIntroModal";
import AgentHeroLogo from "@/components/agent/AgentHeroLogo";
import sendFilledIcon from "@/assets/etc/sendFilledIcon.svg";
import cancelCircleFilledIcon from "@/assets/etc/cancelCircleFilledIcon.svg";
import sparkle20Icon from "@/assets/etc/sparkle20Icon.svg";
import arrowLeftIcon from "@/assets/etc/arrow_left.svg";
import arrowRightIcon from "@/assets/etc/arrow_right.svg";
import moreHorizIcon from "@/assets/etc/moreHorizIcon.svg";
import IconButton from "@/components/common/IconButton";

// 사이드바 "FEDI Agent" 전체화면. 플로팅 패널과 같은 현재 대화를 쓰고,
// 설정 > FEDI 채팅 목록에서 대화를 고르면 이 화면으로 열린다.
// 대화가 비어 있으면 시작 화면, 아니면 대화 화면을 보여준다.

const HISTORY_OPEN_KEY = "agent-history-open";
const PLACEHOLDER =
  "답은 이미 FEDIT가 쌓아온 데이터에 있어요. 바로 찾아드릴게요.";
const LOCKED_PLACEHOLDER = "Enterprise 요금제에서만 이용할 수 있어요";

const SparkIcon = ({
  size = 18,
  color = "#111",
}: {
  size?: number;
  color?: string;
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth="1.8"
    strokeLinejoin="round"
  >
    <path d="M12 2l2.2 6.3L21 10l-6.8 1.7L12 18l-2.2-6.3L3 10l6.8-1.7z" />
  </svg>
);

// 그림 모양만 쓰고 색은 상태에 따라 칠하는 아이콘(마스크)
const MaskIcon = ({ src, className }: { src: string; className: string }) => (
  <span
    aria-hidden
    className={`shrink-0 ${className}`}
    style={{
      maskImage: `url("${src}")`,
      WebkitMaskImage: `url("${src}")`,
      maskSize: "100% 100%",
      WebkitMaskSize: "100% 100%",
    }}
  />
);

// 첫 화면 "템플릿으로 시작하기" — 누르면 입력창에 질문 틀을 채운다
const TEMPLATES = [
  {
    title: "경쟁사 비교",
    desc: "브랜드와 기간을 고르면 유형·색상·가격대를 한 번에 비교해 드립니다.",
    prompt: "[브랜드 A]와 [브랜드 B]의 최근 30일 유형·색상·가격대를 비교해줘",
  },
  {
    title: "시즌 기획 근거",
    desc: "지난 시즌 데이터로 어떤 유형과 색상에 물량을 실을지 근거를 정리합니다.",
    prompt: "지난 시즌 데이터로 이번 시즌에 어떤 유형과 색상에 물량을 실을지 근거를 정리해줘",
  },
  {
    title: "급상승 리포트",
    desc: "최근 7일간 랭킹이 크게 오른 아이템과 오른 이유를 뽑아 드립니다.",
    prompt: "최근 7일간 랭킹이 크게 오른 아이템과 오른 이유를 뽑아줘",
  },
  {
    title: "재고 소진 점검",
    desc: "소진이 빠른 품목과 리오더가 필요한 시점을 함께 알려 드립니다.",
    prompt: "소진이 빠른 품목과 리오더가 필요한 시점을 알려줘",
  },
];

// 입력창 — Enter 전송, Shift+Enter 줄바꿈, 한글 조합 중 Enter 무시
function Composer({
  value,
  onChange,
  onSubmit,
  disabled,
  canSend,
  placeholder,
  tall,
  textareaRef,
  generating,
  onStop,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  disabled: boolean;
  canSend: boolean;
  placeholder: string;
  tall?: boolean;
  textareaRef?: RefObject<HTMLTextAreaElement | null>;
  generating?: boolean;
  onStop?: () => void;
}) {
  const innerRef = useRef<HTMLTextAreaElement>(null);
  const ref = textareaRef ?? innerRef;

  // 내용에 맞춰 높이를 늘린다(최대 200px 이후 스크롤)
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [value, ref]);

  // 피그마 chat input · large: 1px #E4E4E4(바깥 선), 둥글기 16px, 여백 16px, 입력·버튼 사이 12px
  // 포커스해도 선 색은 바뀌지 않고, 사용 불가일 때는 바탕이 #F9FAFB
  return (
    <div
      className={`flex w-full flex-col gap-3 rounded-xl p-4 shadow-[0_0_0_1px_#E4E4E4] ${
        disabled ? "bg-fill-normal-strong" : "bg-white"
      }`}
    >
      <textarea
        ref={ref}
        rows={tall ? 3 : 1}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            onSubmit();
          }
        }}
        disabled={disabled}
        placeholder={placeholder}
        className={`w-full resize-none bg-transparent caret-[#56585A] typo-body-md text-text-normal-neutral outline-none placeholder:text-text-normal-assistive disabled:cursor-not-allowed ${
          tall ? "min-h-[50px]" : "min-h-[24px]"
        }`}
      />
      {/* 전송 — 여백 8px 동그라미 + 28px 아이콘. 비활성 #E4E4E4 바탕·#BABCBE, 활성 #242628 바탕·흰색 */}
      <div className="flex justify-end">
        {generating ? (
          // 생성 중 — #242628 동그라미 + 28px 정지(취소) 아이콘, 누르면 답변 기다리기를 멈춘다
          <button
            type="button"
            onClick={onStop}
            aria-label="답변 멈추기"
            title="답변 멈추기"
            className="flex items-center p-2 rounded-full bg-fill-primary-normal hover:bg-black"
          >
            <MaskIcon src={cancelCircleFilledIcon} className="bg-white size-7" />
          </button>
        ) : (
        <button
          type="button"
          onClick={onSubmit}
          disabled={!canSend}
          aria-label="전송"
          className={`flex items-center p-2 rounded-full transition-colors disabled:cursor-not-allowed ${
            canSend ? "bg-fill-primary-normal hover:bg-black" : "bg-fill-normal-interaction-inactive"
          }`}
        >
          <MaskIcon
            src={sendFilledIcon}
            className={`size-7 ${canSend ? "bg-white" : "bg-[#BABCBE]"}`}
          />
        </button>
        )}
      </div>
    </div>
  );
}

// 대화 맨 위 날짜 구분선(MM.DD)
function DateDivider({ at }: { at: number }) {
  const d = new Date(at);
  const label = `${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
  return (
    <div className="relative flex justify-center my-2">
      <div className="absolute inset-x-0 top-1/2 h-px bg-[#EAEAEA]" />
      <span className="relative px-6 py-1 typo-label-sm text-text-normal-alternative bg-white border border-[#E6E6E6] rounded-full">
        {label}
      </span>
    </div>
  );
}

function ConversationView({
  conversationId,
  historyOpen,
  onToggleHistory,
  canBack,
  canForward,
  onBack,
  onForward,
}: {
  conversationId: string;
  historyOpen: boolean;
  onToggleHistory: () => void;
  canBack: boolean;
  canForward: boolean;
  onBack: () => void;
  onForward: () => void;
}) {
  const { updateTitle, openNewConversation, deleteConversation } = useChatStore(
    (s) => s,
  );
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
    stop,
    retry,
  } = useAgentConversation(conversationId);

  const [input, setInput] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  // 위로 올려 보고 있으면 '맨 아래로' FAB(피그마 10021-24235)
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const [scrolledUp, setScrolledUp] = useState(false);
  const onThreadScroll = () => {
    const el = scrollAreaRef.current;
    if (el) setScrolledUp(el.scrollHeight - el.scrollTop - el.clientHeight > 24);
  };
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const isEmpty = !isLoadingHistory && messages.length === 0 && !isLoading;
  const isLockedPlan = planLoaded && !isEnterprise;
  const [introOpen, setIntroOpen] = useState(false);
  // Enterprise 가 아닌 고객은 Agent 화면에 들어올 때마다 소개 창을 띄운다(닫은 뒤엔 "FEDI Agent 알아보기"로 다시)
  useEffect(() => {
    if (isLockedPlan) setIntroOpen(true);
  }, [isLockedPlan]);
  // 새 대화(제목 없음)는 머리에 "FEDI Agent"로 보인다
  const title = chatTitle(conv?.title);

  const scrollThreadToBottom = useCallback((smooth: boolean) => {
    const el = scrollAreaRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  }, []);
  useChatAutoScroll(conversationId, messages.length, isLoading, scrollThreadToBottom);
  // 답변이 아래에 붙어 화면 밖으로 길어지면 스크롤하지 않아도 FAB를 띄운다
  useEffect(() => {
    requestAnimationFrame(onThreadScroll);
  });

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node))
        setMenuOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menuOpen]);

  const handleSend = (text?: string) => {
    const query = (text ?? input).trim();
    if (!query || isBusy || !isEnterprise) return;
    setInput("");
    send(query);
  };

  const commitTitle = () => {
    if (titleDraft.trim()) updateTitle(conversationId, titleDraft);
    setEditingTitle(false);
  };

  const canSend = isEnterprise && !!input.trim() && !isBusy;
  const placeholder =
    isEnterprise || !planLoaded ? PLACEHOLDER : LOCKED_PLACEHOLDER;

  return (
    <div className="flex flex-col h-full">
      {/* 상단 — 피그마 Header(type=chat): 높이 50px, 여백 8px 24px, 간격 8px
          ← → (34px, 간격 2px, 아이콘 #6F7173 / 못 누를 때 #BABCBE) · 대화 제목(14px·600 #3D3F41) · ⋯(#6F7173) */}
      <header className="flex items-center flex-shrink-0 w-full h-[50px] gap-2 px-6 py-2 bg-white">
        {/* 기록 패널을 닫았을 때 다시 여는 버튼 */}
        {!historyOpen && (
          <button
            type="button"
            onClick={onToggleHistory}
            title="대화 기록 펼치기"
            className="flex items-center justify-center p-1 rounded-md size-[34px] shrink-0 text-text-normal-alternative hover:bg-fill-normal-interaction-hover"
          >
            <Icon icon="ph:caret-double-right" className="w-5 h-5" />
          </button>
        )}
        <div className="flex items-center gap-[2px] shrink-0">
          {[
            { label: "이전 대화", src: arrowLeftIcon, can: canBack, go: onBack },
            { label: "다음 대화", src: arrowRightIcon, can: canForward, go: onForward },
          ].map((b) => (
            // Icon Button · tertiary · md (34px, 둥글기 8px, 24px 아이콘)
            <IconButton key={b.label} icon={b.src} label={b.label} size="md" onClick={b.go} disabled={!b.can} />
          ))}
        </div>
        <div className="flex-1 min-w-0">
          {editingTitle ? (
            <input
              autoFocus
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={commitTitle}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.nativeEvent.isComposing) commitTitle();
                if (e.key === "Escape") setEditingTitle(false);
              }}
              className="w-full max-w-[480px] typo-title-sm text-text-normal-neutral outline-none border-b border-[#A1A3A5] bg-transparent"
            />
          ) : (
            <button
              type="button"
              onDoubleClick={() => {
                if (isEmpty) return;
                setTitleDraft(title);
                setEditingTitle(true);
              }}
              title={isEmpty ? undefined : "더블클릭으로 제목 수정"}
              className="block max-w-full text-left truncate typo-title-sm text-text-normal-neutral"
            >
              {title}
            </button>
          )}
        </div>

        <div ref={menuRef} className="relative flex-shrink-0">
          <IconButton
            icon={moreHorizIcon}
            label="더보기"
            size="md"
            pressed={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          />
          {menuOpen && (
            <div className="absolute right-0 top-11 z-30 w-44 p-1.5 bg-white border border-line-divider rounded-xl shadow-xl typo-label-sm text-text-normal-normal">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  openNewConversation();
                }}
                className="flex items-center w-full gap-2 px-3 py-2 rounded-lg hover:bg-surface-base"
              >
                <Icon icon="ph:plus" className="w-4 h-4" />새 대화
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onToggleHistory();
                }}
                className="flex items-center w-full gap-2 px-3 py-2 rounded-lg hover:bg-surface-base"
              >
                <Icon icon="ph:clock-counter-clockwise" className="w-4 h-4" />
                {historyOpen ? "대화 기록 숨기기" : "대화 기록 보기"}
              </button>
              {!isEmpty && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setTitleDraft(title);
                      setEditingTitle(true);
                    }}
                    className="flex items-center w-full gap-2 px-3 py-2 rounded-lg hover:bg-surface-base"
                  >
                    <Icon icon="lucide:pencil" className="w-4 h-4" />
                    제목 수정
                  </button>
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={async () => {
                      setMenuOpen(false);
                      try {
                        await deleteConversation(conversationId);
                      } catch {
                        alert(
                          "대화를 삭제하지 못했어요. 잠시 후 다시 시도해주세요.",
                        );
                      }
                    }}
                    className="flex items-center w-full gap-2 px-3 py-2 rounded-lg text-status-error hover:bg-rising-bg disabled:opacity-40"
                  >
                    <Icon icon="ph:trash" className="w-4 h-4" />
                    삭제
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </header>

      {isEmpty ? (
        /* 시작 화면 — 피그마 Card(9648-62065): 여백 위 40·좌우 64·아래 56, 영역 사이 56px */
        <div className="flex flex-col items-center flex-1 min-h-0 gap-14 px-16 pt-10 pb-14 overflow-y-auto">
          {/* Hero — 최대 760px, 간격 20px: 3D 로고 · 제목 24px·600 · 입력창 + 안내 문구 */}
          <div className="flex flex-col items-center w-full max-w-[760px] gap-5">
            <AgentHeroLogo />
            <h1 className="max-w-full truncate text-center typo-headline text-text-normal-strong">
              어떤 패션 기획을 진행할까요?
            </h1>
            {isLockedPlan && (
              <button
                type="button"
                onClick={() => setIntroOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF0FF] px-3 py-1.5 typo-title-sm text-[#4F46E5] hover:bg-[#E3E5FF]"
              >
                <SparkIcon size={14} color="currentColor" />
                FEDI Agent 알아보기 · 예시 답변 보기
              </button>
            )}
            <div className="flex flex-col items-center w-full gap-2">
              <Composer
                value={input}
                onChange={setInput}
                onSubmit={() => handleSend()}
                disabled={!isEnterprise}
                canSend={canSend}
                placeholder={placeholder}
                generating={isLoading}
                onStop={stop}
                tall
                textareaRef={composerRef}
              />
              <p className="w-full text-center typo-body-xs text-text-normal-assistive">
                출처를 기반으로 정보를 제공합니다. 자세한 내용은 원문을 확인해주세요.
              </p>
            </div>
          </div>

          {/* 템플릿으로 시작하기 — 최대 760px, 간격 16px, 2열 카드(간격 16px) */}
          <div className="flex flex-col w-full max-w-[760px] gap-4">
            <div className="flex items-center gap-2">
              <img src={sparkle20Icon} alt="" className="size-5 shrink-0" />
              <span className="typo-body-sm text-text-normal-alternative">
                템플릿으로 시작하기
              </span>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {TEMPLATES.map((t) => (
                <button
                  key={t.title}
                  type="button"
                  disabled={!isEnterprise}
                  onClick={() => {
                    setInput(t.prompt);
                    requestAnimationFrame(() => composerRef.current?.focus());
                  }}
                  // 카드 — 흰 배경, 1px #E4E4E4, 둥글기 12px, 여백 20px, 제목·설명 사이 6px
                  className="flex flex-col items-start self-start gap-[6px] p-5 text-left bg-white border border-line-normal-alternative rounded-lg transition-colors hover:bg-fill-normal-strong active:bg-fill-normal-interaction-hover disabled:opacity-50 disabled:pointer-events-none"
                >
                  <span className="typo-title-sm text-text-normal-normal">
                    {t.title}
                  </span>
                  <span className="typo-body-sm text-text-normal-alternative">
                    {t.desc}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* 대화 화면 */
        <>
          <div className="relative flex min-h-0 flex-1 flex-col">
          <div ref={scrollAreaRef} onScroll={onThreadScroll} className="flex-1 overflow-y-auto">
            {/* section — RAG 규격의 섹션 측정 폭(서술 본문 560) */}
            <div className="section max-w-[1148px] mx-auto px-16 pt-10 pb-6 flex flex-col gap-6">
              {isLoadingHistory ? (
                <LoadingMotion label="대화를 불러오는 중…" className="py-20" />
              ) : (
                <>
                  <DateDivider at={conv?.createdAt ?? Date.now()} />
                  <AgentThread
                    messages={messages}
                    isLoading={isLoading}
                    loadingStep={loadingStep}
                    onSend={handleSend}
                    sendDisabled={isBusy || !isEnterprise}
                    onRetry={retry}
                  />
                </>
              )}
              <div ref={endRef} />
            </div>
          </div>
          {scrolledUp && <ScrollDownFab generating={isLoading} onClick={() => scrollThreadToBottom(true)} />}
          </div>

          <div className="flex-shrink-0 bg-white">
            {/* 피그마 9666-79638 Card: 좌우 64, 아래 4 — 입력창 묶음 아래 여백 4px */}
            <div className="max-w-[1148px] mx-auto px-16 pb-1">
              {/* 연관 질문 */}
              <div className="flex gap-1.5 pt-2 pb-2.5 overflow-x-auto hide-scrollbar">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => handleSend(s)}
                    disabled={isBusy || !isEnterprise}
                    className="flex-none typo-label-xs px-3 py-[7px] border border-[#E6E6E6] rounded-full bg-white text-[#111] hover:bg-[#F5F5F5] whitespace-nowrap disabled:opacity-50"
                  >
                    {s}
                  </button>
                ))}
              </div>
              <Composer
                value={input}
                onChange={setInput}
                onSubmit={() => handleSend()}
                disabled={!isEnterprise}
                canSend={canSend}
                placeholder={placeholder}
                generating={isLoading}
                onStop={stop}
              />
              <p className="mt-2 text-center typo-body-xs text-text-normal-assistive">
                출처를 기반으로 정보를 제공합니다. 자세한 내용은 원문을
                확인해주세요.
              </p>
            </div>
          </div>
        </>
      )}
      {introOpen && <AgentIntroModal onClose={() => setIntroOpen(false)} />}
    </div>
  );
}

export default function AgentPage() {
  const {
    activeConversationId,
    conversations,
    openNewConversation,
    openConversation,
    loadConversation,
  } = useChatStore((s) => s);
  const exists =
    !!activeConversationId &&
    conversations.some((c) => c.id === activeConversationId);

  // 현재 대화가 없거나(처음·삭제 후) 사라졌으면 새 대화로, 있으면 내용을 불러온다
  useEffect(() => {
    if (!exists) openNewConversation();
    else if (activeConversationId) loadConversation(activeConversationId);
  }, [exists, activeConversationId, openNewConversation, loadConversation]);

  // 왼쪽 대화 기록 패널 — 열고 닫은 상태는 이 브라우저에 기억한다
  const [historyOpen, setHistoryOpen] = useState(() => {
    try {
      return localStorage.getItem(HISTORY_OPEN_KEY) !== "false";
    } catch {
      return true;
    }
  });
  const toggleHistory = () => {
    setHistoryOpen((v) => {
      try {
        localStorage.setItem(HISTORY_OPEN_KEY, String(!v));
      } catch {
        // 저장이 막혀 있어도 화면 전환은 그대로 한다
      }
      return !v;
    });
  };

  // 헤더 ← → — 이 화면에서 열어 본 대화 순서대로 앞뒤로 오간다(브라우저 뒤로·앞으로처럼)
  const [nav, setNav] = useState<{ stack: string[]; idx: number }>({ stack: [], idx: -1 });
  const jumpingRef = useRef(false);
  useEffect(() => {
    if (!activeConversationId) return;
    if (jumpingRef.current) {
      jumpingRef.current = false;
      return;
    }
    setNav((n) => {
      if (n.stack[n.idx] === activeConversationId) return n;
      const stack = [...n.stack.slice(0, n.idx + 1), activeConversationId];
      return { stack, idx: stack.length - 1 };
    });
  }, [activeConversationId]);
  const existsId = (id: string) => conversations.some((c) => c.id === id);
  const findStep = (dir: -1 | 1) => {
    for (let i = nav.idx + dir; i >= 0 && i < nav.stack.length; i += dir) {
      if (existsId(nav.stack[i])) return i;
    }
    return -1;
  };
  const backIdx = findStep(-1);
  const forwardIdx = findStep(1);
  const goTo = (i: number) => {
    if (i < 0) return;
    jumpingRef.current = true;
    setNav((n) => ({ ...n, idx: i }));
    openConversation(nav.stack[i]);
  };

  // 피그마 9328-117396: 기록 패널(220px) 오른쪽 영역은 여백 8px 안에 1px #E4E4E4·둥글기 16px 카드
  return (
    <div className="flex h-full">
      {historyOpen && <AgentHistoryPanel />}
      <div className="flex-1 min-w-0 h-full p-2">
        <div className="flex flex-col h-full overflow-hidden bg-white border border-line-normal-alternative rounded-xl">
          {exists && activeConversationId && (
            // 대화가 바뀌면 입력·칩 상태를 새로 시작하도록 key로 다시 그린다
            <ConversationView
              key={activeConversationId}
              conversationId={activeConversationId}
              historyOpen={historyOpen}
              onToggleHistory={toggleHistory}
              canBack={backIdx >= 0}
              canForward={forwardIdx >= 0}
              onBack={() => goTo(backIdx)}
              onForward={() => goTo(forwardIdx)}
            />
          )}
        </div>
      </div>
    </div>
  );
}
