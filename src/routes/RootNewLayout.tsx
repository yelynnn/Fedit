import { useEffect, useRef, useState } from "react";
import Toast from "@/components/common/Toast";
import { Icon } from "@iconify/react";
import Sidebar from "@/components/common/Sidebar";
import { AGENT_TAB, useChatStore } from "@/stores/ChatStore";
import { useUIStore } from "@/stores/UIStore";
import NewHeader from "@/components/common/NewHeader";
import { NewFilterTabPanels } from "@/components/filter/NewFilterTabBar";
import SessionExpiredModal from "@/components/common/SessionExpiredModal";
import ToastHost from "@/components/common/ToastHost";
import AgentChat from "@/components/agent/AgentChat";
import SettingsPage from "@/pages/SettingsPage";
import AgentPage from "@/pages/AgentPage";
import fediAgentFilledIcon from "@/assets/etc/fediAgentFilledIcon.svg";
import cancel28WhiteIcon from "@/assets/etc/cancel28WhiteIcon.svg";
import CompareBar from "@/components/compare/CompareBar";
import ComparePage from "@/components/compare/ComparePage";
import { useCompareStore } from "@/stores/CompareStore";
import InterestBrandModal from "@/components/billing/InterestBrandModal";
import TrialStartModal from "@/components/billing/TrialStartModal";
import { SIMULATE_PLAN_PARAM, useSimulatedSubscription } from "@/stores/SubscriptionStore";
import OnboardingTour from "@/components/onboarding/OnboardingTour";
import { useFilterStore } from "@/stores/FilterStore";
import { CaptureGuard } from "@/capture-guard";
import { SHOW_PRICING_AFTER_SIGNUP_KEY, setSecretEntry } from "@/lib/secretEntry";
import { completeCafe24Link } from "@/lib/cafe24Link";
import { completePromoEntry } from "@/lib/promoEntry";
import { useToastStore } from "@/stores/ToastStore";
import {
  isPendingBasicDowngrade,
  clearPendingBasicDowngrade,
} from "@/lib/pendingDowngrade";
import {
  useSubscriptionStore,
  getEffectivePlan,
  toBillingPlan,
  isTrial,
} from "@/stores/SubscriptionStore";
import {
  trackFeatureViewed,
  trackBrandFilterChanged,
  identifyUser,
  trackTrialStartedOnce,
} from "@/lib/analytics";
import { GetBrandPicks } from "@/apis/AnalysisAPI";
import { GetMe } from "@/apis/AuthAPI";
import { useFeatureReleased } from "@/lib/features";
import { tenant } from "@/lib/tenant";
import { useProductStore } from "@/stores/ProductStore";
import { useProductDetailHistory } from "@/lib/useDetailHistory";

function RootNewLayout() {
  const { isAgentOpen, activeConversationId, openAgent, closeAgent, pendingConversationId } =
    useChatStore((s) => s);
  // 패널을 닫아 둔 사이(또는 다른 화면에서) 답변이 도착하면 런처에 배지 — 패널을 열면 지운다
  const [hasUnreadAnswer, setHasUnreadAnswer] = useState(false);
  const prevPending = useRef<string | null>(pendingConversationId);
  const {
    settingsModalTab,
    isInterestBrandModalOpen,
    openInterestBrandModal,
    closeInterestBrandModal,
    openOnboardingTour,
    openSettingsModal,
  } = useUIStore();
  const selectedTab = useFilterStore((s) => s.selectedTab);
  // 사이드바 "FEDI Agent" — 전체화면 챗봇. 이 화면에서는 플로팅 버튼을 숨긴다.
  const isAgentPage = selectedTab === AGENT_TAB;
  useEffect(() => {
    const was = prevPending.current;
    prevPending.current = pendingConversationId;
    // 응답 대기가 끝났는데(답변 도착) 패널이 닫혀 있고 전체화면 Agent도 아니면 배지
    if (was && !pendingConversationId && !isAgentOpen && !isAgentPage) setHasUnreadAnswer(true);
  }, [pendingConversationId, isAgentOpen, isAgentPage]);
  useEffect(() => {
    if (isAgentOpen || isAgentPage) setHasUnreadAnswer(false);
  }, [isAgentOpen, isAgentPage]);
  const isReleased = useFeatureReleased();
  const notice = useUIStore((s) => s.notice);
  // 요금제 미리보기(?simulatePlan=) 중이면 화면 왼쪽 아래에 표시 — 실제 요금제로 착각하지 않게
  const simulated = useSimulatedSubscription();
  const exitSimulation = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete("simulatePlan");
    window.location.href = url.toString();
  };
  const hideNotice = useUIStore((s) => s.hideNotice);

  // 미공개 기능 화면에 머물러 있으면(예: 새로고침 전에 보던 탭이 숨겨짐)
  // 첫 화면으로 옮긴다
  const isCurrentTabReleased = isReleased(selectedTab);
  // 상품 비교 화면(상품 분석 안의 페이지) — 다른 메뉴로 가면 닫는다
  const comparePageOpen = useCompareStore((s) => s.pageOpen);
  const isComparePage = selectedTab === "상품 분석" && comparePageOpen;
  useEffect(() => {
    if (selectedTab !== "상품 분석") useCompareStore.getState().closePage();
  }, [selectedTab]);
  // 상품 분석 화면엔 비교 담기 바가 있어서 플로팅 FEDI 버튼을 그 위로 올린다 —
  // 바 높이(펼침 80px / 얇은 바 40px)에 맞춰 바 위 16px에 둔다
  const compareItemCount = useCompareStore((s) => s.items.length);
  const compareBarCollapsed = useCompareStore((s) => s.barCollapsed);
  const compareBarEmptyOpen = useCompareStore((s) => s.barEmptyOpen);
  const compareBarMode: "hidden" | "thin" | "full" =
    selectedTab !== "상품 분석" || isComparePage
      ? "hidden"
      : compareItemCount === 0
        ? compareBarEmptyOpen
          ? "full"
          : "thin"
        : compareBarCollapsed
          ? "thin"
          : "full";
  useEffect(() => {
    if (!isCurrentTabReleased) useFilterStore.getState().setSelectedTab(tenant.defaultTab);
  }, [isCurrentTabReleased]);

  // 상품 상세에서 뒤로 가기(옆으로 밀기)를 하면 상세만 닫히게
  useProductDetailHistory();

  // 공유 링크(/?product=상품코드)로 들어오면 그 상품 상세를 바로 띄우고,
  // 새로고침 때 다시 뜨지 않게 주소에서 파라미터를 지운다
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const product = params.get("product");
    if (!product) return;
    useProductStore.getState().setModalProductId(product);
    params.delete("product");
    const query = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`);
  }, []);

  // 안내 문구는 3초 뒤 사라진다
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(hideNotice, 3000);
    return () => clearTimeout(t);
  }, [notice, hideNotice]);
  const setSelectedTab = useFilterStore((s) => s.setSelectedTab);
  const brandList = useFilterStore((s) => s.brandList);
  const subscription = useSubscriptionStore((s) => s.subscription);
  const subscriptionLoaded = useSubscriptionStore((s) => s.loaded);
  const fetchSubscription = useSubscriptionStore((s) => s.fetchSubscription);

  // 요금제는 분석 화면(NewFilterTabPanels)에서만 불러오고 있어서, FEDI Agent
  // 전체화면에서 새로고침하면 한 번도 불러오지 않아 Enterprise도 입력이
  // 막혔다. 어느 화면으로 들어오든 여기서 한 번은 불러온다.
  useEffect(() => {
    if (!subscriptionLoaded) fetchSubscription();
  }, [subscriptionLoaded, fetchSubscription]);

  // feature_viewed — 사이드바 탭 전환 시(최초 진입 포함) 매번 전송한다. 제품은
  // URL이 안 바뀌는 구조라 GA4 자동 페이지 조회로는 못 잡는다. selectedTab은
  // 새로고침에도 유지되는(persist) 값이라, 특정 탭에 머문 채로 새로고침해도
  // 이 effect가 마운트 시 한 번 더 쏴줘서 "최초 진입"을 놓치지 않는다.
  // brandList는 탭 전환 시점의 값만 실어 보낸다 — 탭 안 바꾸고 브랜드만
  // 바꿀 때마다 다시 쏘면 "화면 조회" 지표가 아니라 "필터 변경" 지표가
  // 돼버리므로, 일부러 deps에서 뺐다.
  // "상품 분석"은 product_count(첫 로드된 상품 수)를 실어야 해서, 그 값을
  // 실제로 아는 NewProductAnalysis.tsx 안에서 자체적으로 보낸다 — 여기서
  // 또 보내면 같은 조회에 이벤트가 두 번 나간다. "내 보드"는 여기서도
  // 그대로 보내되(탭에 막 들어왔을 땐 보드 목록만 보여서 상품 수가 없다),
  // 특정 보드를 열면 BoardsPage.tsx가 product_count를 실어 한 번 더 보낸다.
  useEffect(() => {
    if (selectedTab === "상품 분석") return;
    trackFeatureViewed(selectedTab, brandList);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTab]);

  // 같은 탭 안에서 브랜드 필터만 바꿀 때 — 첫 렌더(복원된 값)는 건너뛰고,
  // 여러 브랜드를 연달아 체크하는 경우를 한 건으로 묶으려고 1초 뒤에 보낸다.
  const brandFilterMountedRef = useRef(false);
  useEffect(() => {
    if (!brandFilterMountedRef.current) {
      brandFilterMountedRef.current = true;
      return;
    }
    const t = setTimeout(() => trackBrandFilterChanged(selectedTab, brandList), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [brandList]);

  const handleCloseInterestBrandModal = () => {
    closeInterestBrandModal();
    // 예시 화면 등에서 무료체험을 시작한 경우엔 보던 탭으로 돌아간다(투어 없이)
    const { afterOnboardingTab, setAfterOnboardingTab } = useUIStore.getState();
    if (afterOnboardingTab) {
      setAfterOnboardingTab(null);
      setSelectedTab(afterOnboardingTab);
      return;
    }
    setSelectedTab("상품 분석");
    openOnboardingTour();
  };

  // 카페24에서 앱을 실행해 로그인 화면으로 들어온 경우 — 잡아 둔 연결키로 이 계정에 쇼핑몰을 연결하고 결과를 알린다.
  useEffect(() => {
    completeCafe24Link().then((result) => {
      if (!result) return;
      useToastStore.getState().show(result.message);
      // 연결로 체험이 시작됐으면 구독 상태를 다시 받아 화면(잠금·체험 안내)을 바로 바꾼다
      if (result.trialStarted) useSubscriptionStore.getState().fetchSubscription();
    });
  }, []);

  // QR·링크(?code=)로 들어온 기존 회원 — 체험 전 계정이면 코드의 체험(예: Pro 5일)을 바로 열고,
  // 관심 브랜드 창을 띄운다(무료체험 시작 창과 같은 흐름). 적용할 수 없으면 사유만 알린다.
  useEffect(() => {
    completePromoEntry().then(async (result) => {
      if (!result) return;
      useToastStore.getState().show(result.message);
      if (!result.started) return;
      await useSubscriptionStore.getState().fetchSubscription();
      useUIStore.getState().openInterestBrandModal();
    });
  }, []);

  // 마케팅 랜딩페이지(?ref=vip 또는 ?ref=landing)를 거쳐 방금 회원가입을
  // 마친 경우, 첫 로그인 직후 바로 요금제 화면으로 보내 결제로 이어지게 한다.
  useEffect(() => {
    if (localStorage.getItem(SHOW_PRICING_AFTER_SIGNUP_KEY) !== "true") return;
    localStorage.removeItem(SHOW_PRICING_AFTER_SIGNUP_KEY);
    openSettingsModal("구독");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 로그인 직후든 새로고침에 의한 세션 복원이든, 인증된 상태로 이 화면이
  // 뜨는 시점은 결국 여기 한 곳이라 Amplitude 사용자 식별을 여기서만
  // 처리한다. plan/status가 바뀔 때(결제·체험 전환 등)도 다시 불러서
  // 프로필을 최신으로 유지한다.
  useEffect(() => {
    // 구독이 없는(가입만 한) 사용자도 식별해야 해서 subscription이 null이어도 진행한다.
    if (!subscriptionLoaded) return;
    (async () => {
      try {
        // GET /brand/picks는 Basic/Pro 계정에만 있는 개념이라 Enterprise·
        // Free(가입만 한 상태 포함) 계정으로 부르면 서버가 403을 낸다 —
        // 콘솔에 불필요한 에러가 남지 않도록 애초에 안 부른다.
        const rawPlan = subscription?.plan;
        const hasBrandPicks =
          rawPlan === "basic" ||
          rawPlan === "basic_secret" ||
          rawPlan === "pro";
        const [me, monitoredBrands] = await Promise.all([
          GetMe(),
          hasBrandPicks ? GetBrandPicks().catch(() => []) : Promise.resolve([]),
        ]);
        // 가입만 한 사람은 none, 체험 중이면 trial, 결제해야 basic/pro/enterprise.
        // 관리자는 화면에서 Enterprise처럼 모든 기능을 쓰지만, 통계에는 실제
        // 고객과 섞이지 않게 요금제 대신 admin으로 보낸다.
        const billing = toBillingPlan(getEffectivePlan(subscription));
        const plan = me.admin
          ? "admin"
          : isTrial(subscription)
            ? "trial"
            : billing === "free"
              ? "none"
              : billing;
        identifyUser(me.email, plan, me.name, monitoredBrands);
        // 채팅 기록은 브라우저에 저장돼서, 다른 계정으로 로그인하면 비운다
        if (me.email) useChatStore.getState().syncOwner(me.email);
        if (plan === "trial") trackTrialStartedOnce(me.email, subscription?.plan ?? "basic");
      } catch {
        // 식별 실패는 무시한다 — 화면 동작에 영향을 주면 안 된다.
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subscriptionLoaded, subscription?.plan, subscription?.status]);

  // pro→basic 다운그레이드 신청 시 SettingsPage가 남겨둔 "적용 대기" 플래그를
  // 여기서 소비한다. 다음 결제일이 지나 실제로 basic으로 전환된 뒤 첫 진입에서만
  // 브랜드 온보딩 모달을 딱 한 번 띄우고, 그 즉시 플래그를 지운다. 재업그레이드 등
  // basic으로 전환되지 않은 채 대기 상태가 풀린 경우엔 모달 없이 플래그만 정리한다.
  useEffect(() => {
    if (!subscriptionLoaded || !subscription) return;
    if (!isPendingBasicDowngrade()) return;
    if (subscription.downgradePending) return;
    clearPendingBasicDowngrade();
    if (subscription.plan === "basic") openInterestBrandModal();
  }, [subscriptionLoaded, subscription, openInterestBrandModal]);

  // 백엔드가 관심 브랜드 제한을 Pro까지 확장하면서, 이미 Pro였던 기존
  // 계정은 관심 브랜드를 하나도 안 고른 채로 남아있다. 이 상태로는 상품
  // 조회가 전부 기본값(샤넬) 하나로만 나가서 서비스가 거의 비어 보이므로,
  // 결제 직후에만 모달을 띄우는 기존 흐름과 별개로 basic/pro인데 관심
  // 브랜드가 하나도 없는 계정은 앱 진입 시 바로 모달을 띄워 선택을
  // 유도한다. 앱이 떠 있는 동안 한 번만 확인하고(새로고침하면 다시 확인),
  // "나중에 하기"로 닫아도 이후 구독 상태 갱신 때마다 다시 뜨지 않게
  // ref로 막는다.
  const hasCheckedInitialBrandPicksRef = useRef(false);
  useEffect(() => {
    if (!subscriptionLoaded || !subscription) return;
    if (hasCheckedInitialBrandPicksRef.current) return;
    if (subscription.downgradePending) return;
    const plan = subscription.plan;
    if (plan !== "basic" && plan !== "basic_secret" && plan !== "pro") return;
    hasCheckedInitialBrandPicksRef.current = true;
    GetBrandPicks()
      .then((picks) => {
        if (picks.length === 0) openInterestBrandModal();
      })
      .catch(() => {});
  }, [subscriptionLoaded, subscription, openInterestBrandModal]);

  // 개발 중 결제 없이 모달을 확인하기 위한 디버그 트리거: /?showBrandModal=1
  // 온보딩 투어만 바로 확인하려면: /?showOnboarding=signup (또는 pro, brand-modal)
  // 비밀 링크로 들어와서 방금 회원가입을 마친 상황을 실제 가입 없이
  // 흉내내려면: /?simulateSecretSignup=1 (로그인은 돼 있어야 함 — 기존
  // 계정으로 로그인한 상태에서 이 주소로 들어오면 됨)
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("showBrandModal")) {
      openInterestBrandModal();
    }
    if (params.get("simulateSecretSignup")) {
      setSecretEntry();
      setSelectedTab("상품 분석");
      openSettingsModal("구독");
    }
    if (params.get("showOnboarding")) {
      setSelectedTab("상품 분석");
      openOnboardingTour(
        (params.get("showOnboarding") as "signup" | "pro" | "brand-modal") ||
          "signup",
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const guard = new CaptureGuard({
      identity: () => "",
      focusMask: { mode: "blur", blurPx: 20, maskOnWindowBlur: false },
    });
    guard.setWatermark(false);
    guard.setSpeedBumps(false);
    guard.start();

    const isMac = /Mac|iPhone|iPad/.test(navigator.userAgent);
    let reloadTimer: number | null = null;
    const scheduleReload = () => {
      if (reloadTimer !== null) return;
      reloadTimer = window.setTimeout(() => window.location.reload(), 2500);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "PrintScreen") {
        scheduleReload();
        return;
      }
      if (!isMac && e.metaKey && e.shiftKey && e.code === "KeyS") {
        scheduleReload();
        return;
      }
      if (isMac && e.metaKey && e.shiftKey) scheduleReload();
    };
    window.addEventListener("keydown", onKeyDown, true);

    return () => {
      guard.stop();
      window.removeEventListener("keydown", onKeyDown, true);
      if (reloadTimer !== null) clearTimeout(reloadTimer);
    };
  }, []);

  return (
    // 화면 최소 폭 1280 — 피그마 화면 프레임(min 1280 · max 1920). 이보다 좁으면 줄어들지 않고 가로 스크롤
    <div className="flex w-full min-w-[1280px] h-screen overflow-hidden bg-white">
      <Sidebar />

      <div className="flex flex-col flex-1 h-full min-w-0">
        {isAgentPage ? (
          <main className="relative flex-1 min-h-0 bg-white" data-capture-protect>
            <AgentPage />
          </main>
        ) : (
          <>
            <NewHeader />

            <main
              className="relative flex-1 overflow-auto bg-white [contain:layout]"
              data-capture-protect
            >
              {/* 위아래 24px 여백은 각 화면이 스크롤되는 내용 안에 둔다 — 여기(스크롤 바깥)에
                  두면 스크롤할 때 위아래에 흰 띠가 고정으로 남았다 */}
              {/* 콘텐츠 폭 기준 칸 — 1920 이상에서 넓은 화면 폭으로 바뀌는 기준(컨테이너 쿼리) */}
              <div className="h-full content-container">
                {/* 상품 분석에서 "비교하기"를 누르면 목록 대신 상품 비교 화면 */}
                {isComparePage ? <ComparePage /> : <NewFilterTabPanels />}
              </div>
            </main>

            {/* 비교 담기 바 — 상품 분석 화면에서만(담은 게 없으면 얇은 바), 비교 화면에선 숨김 */}
            {selectedTab === "상품 분석" && !isComparePage && <CompareBar />}
          </>
        )}
      </div>

      {settingsModalTab !== null && <SettingsPage />}

      <InterestBrandModal
        isOpen={isInterestBrandModalOpen}
        onClose={handleCloseInterestBrandModal}
      />

      <OnboardingTour />
      <TrialStartModal />

      {/* FEDI Agent 플로팅 버튼 & 채팅창 — 전체화면(FEDI Agent 탭)이거나
          챗봇이 미공개 기능이면 숨김 */}
      <div
        // 피그마 정의서(8765-41566): 화면 오른쪽·아래 여백 32px, 패널은 런처 위 8px
        className={`fixed z-50 flex flex-col items-end gap-2 right-8 ${
          compareBarMode === "full"
            ? "bottom-24"
            : compareBarMode === "thin"
              ? "bottom-14"
              : "bottom-8"
        } ${
          isAgentPage || !isReleased(AGENT_TAB) ? "hidden" : ""
        }`}
      >
        {isAgentOpen && activeConversationId && (
          <AgentChat
            key={activeConversationId}
            conversationId={activeConversationId}
            onClose={closeAgent}
          />
        )}
        {/* chat/launcher — 48px 원 (Show badge: 패널을 닫아 둔 사이 답변이 도착하면 초록 점), #242628(호버 #0B0E0F), 그림자 0 2 8 rgba(0,0,0,0.08)(누름 0 2 4),
            닫힘: FEDI Agent 아이콘 / 열림: 닫기 아이콘(28px 흰색) */}
        <button
          onClick={() => (isAgentOpen ? closeAgent() : openAgent())}
          title="FEDI Agent (베타 테스트 중)"
          aria-label={isAgentOpen ? "챗봇 닫기" : "챗봇 열기"}
          className="relative flex items-center justify-center transition-colors rounded-full size-12 bg-fill-primary-normal shadow-[0_2px_8px_0_rgba(0,0,0,0.08)] hover:bg-fill-primary-interaction-hover active:bg-fill-primary-normal active:shadow-[0_2px_4px_0_rgba(0,0,0,0.08)]"
        >
          <img
            src={isAgentOpen ? cancel28WhiteIcon : fediAgentFilledIcon}
            alt=""
            className="size-7"
          />
          {/* Badge — 피그마 10021-24114: 10px #6BE016 원 + 바깥 2px 흰 테두리, 런처 기준 왼쪽 33·위 3 */}
          {hasUnreadAnswer && !isAgentOpen && (
            <span
              aria-label="확인하지 않은 답변"
              className="absolute left-[31px] top-px size-[14px] rounded-full border-2 border-white bg-accent-brand-default"
            />
          )}
        </button>
      </div>

      {notice && (
        // 안내(제한·미공개 기능 등)도 공통 토스트 컴포넌트(7966-51286)로 — 완료가 아니라 체크 아이콘은 뺀다.
        // 관심 브랜드 창 등 모달 위에도 보이게(모달 z-[9999]보다 위)
        <Toast showIcon={false} position="pointer-events-none fixed bottom-24 left-1/2 -translate-x-1/2 z-[10001]">
          {notice}
        </Toast>
      )}

      {simulated && (
        <div className="fixed bottom-4 left-4 z-[10002] flex items-center gap-2 rounded-full bg-[#FFB020] px-3 py-1.5 typo-title-xs text-[#2A1A00] shadow-[0_4px_12px_rgba(0,0,0,0.18)]">
          <Icon icon="ph:eye" className="h-4 w-4" />
          요금제 미리보기 · {SIMULATE_PLAN_PARAM}
          <button type="button" onClick={exitSimulation} className="rounded-full bg-black/10 px-2 py-0.5 hover:bg-black/20">
            끄기
          </button>
        </div>
      )}

      <div id="modal-root" />

      <SessionExpiredModal />
      <ToastHost />
    </div>
  );
}

export default RootNewLayout;
