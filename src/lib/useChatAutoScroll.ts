import { useEffect, useRef } from "react";

// 대화 자동 스크롤 — 답변이 도착했을 때는 움직이지 않는다(읽던 자리 유지, 디자이너 요청).
// - 대화를 열었을 때(대화 id가 바뀌고 메시지가 처음 들어올 때): 맨 아래로 즉시
// - 질문을 보내 응답 대기가 시작될 때: 맨 아래로 부드럽게(내 질문과 '답변을 만들고 있어요'가 보이게)
export function useChatAutoScroll(
  conversationId: string | undefined,
  messageCount: number,
  isLoading: boolean,
  scrollToBottom: (smooth: boolean) => void,
) {
  const openedFor = useRef<string | undefined>(undefined);
  const wasLoading = useRef(isLoading);

  useEffect(() => {
    if (messageCount > 0 && openedFor.current !== conversationId) {
      openedFor.current = conversationId;
      requestAnimationFrame(() => scrollToBottom(false));
    }
  }, [conversationId, messageCount, scrollToBottom]);

  useEffect(() => {
    if (isLoading && !wasLoading.current) requestAnimationFrame(() => scrollToBottom(true));
    wasLoading.current = isLoading;
  }, [isLoading, scrollToBottom]);
}
