import { useEffect, useRef, useState } from "react";
import BoxButton from "@/components/common/BoxButton";
import triangleUp24Icon from "@/assets/etc/triangleUp24Icon.svg";
import triangleDown20GrayIcon from "@/assets/etc/triangleDown20GrayIcon.svg";
import upgradeArrow20WhiteIcon from "@/assets/etc/upgradeArrow20WhiteIcon.svg";
import calendar18GrayIcon from "@/assets/etc/calendar18GrayIcon.svg";
import infoFilled18BlueIcon from "@/assets/etc/infoFilled18BlueIcon.svg";
import emptyBox80 from "@/assets/etc/emptyBox80.svg";
import chat22Icon from "@/assets/etc/chat22Icon.svg";
import kebab20Icon from "@/assets/etc/kebab20Icon.svg";
import edit20Icon from "@/assets/etc/edit20Icon.svg";
import delete20RedIcon from "@/assets/etc/delete20RedIcon.svg";
import IconButton from "@/components/common/IconButton";
import SearchBar from "@/components/common/SearchBar";
import { Link } from "react-router-dom";
import { Icon } from "@iconify/react";
import { AGENT_TAB, useChatStore } from "@/stores/ChatStore";
import {
  formatConversationTime,
  groupConversationsByDate,
  searchConversations,
  visibleConversations,
} from "@/lib/chatHistory";
import { useUIStore } from "@/stores/UIStore";
import { useUserStore } from "@/stores/UserStore";
import { useFilterStore } from "@/stores/FilterStore";
import {
  GetCustomerKey,
  PostChangePlan,
  PostCancelSubscription,
  PostStartTrial,
  type PlanType,
  type CheckoutPlan,
} from "@/apis/BillingAPI";
import { getTossPayments } from "@/lib/toss";
import ChangePasswordModal from "@/components/common/ChangePasswordModal";
import { PostLogout, DeleteWithdraw } from "@/apis/AuthAPI";
import { PostInquiry } from "@/apis/InquiryAPI";
import { resetUser } from "@/lib/analytics";
import { AI_GUIDE_TOPICS, getGuideTopicsByCategory } from "@/content/aiGuides";
import GuideDetailView from "@/components/settings/guide/GuideDetailView";
import GuideCard from "@/components/settings/GuideCard";
import { GUIDE_CATEGORIES, type GuideCategory } from "@/types/guide";
import {
  useSubscriptionStore,
  getEffectivePlan,
  toBillingPlan,
  isTrial,
  getTrialEndsAt,
  useSimulatedSubscription,
  isLegacyBasicTrial, isNewTrial } from "@/stores/SubscriptionStore";
import cancelIcon from "@/assets/planCard/cancel.svg";
import settingAccountIcon from "@/assets/etc/settingAccountIcon.svg";
import settingAlarmIcon from "@/assets/etc/settingAlarmIcon.svg";
import settingChatDoubleIcon from "@/assets/etc/settingChatDoubleIcon.svg";
import settingBookIcon from "@/assets/etc/settingBookIcon.svg";
import settingStoreIcon from "@/assets/etc/settingStoreIcon.svg";
import settingCreditCardIcon from "@/assets/etc/settingCreditCardIcon.svg";
import settingHelpIcon from "@/assets/etc/settingHelpIcon.svg";
import InterestBrandModal from "@/components/billing/InterestBrandModal";
import {
  REQUIRED_COUNT,
  PRO_REQUIRED_COUNT,
  getBrandCap,
} from "@/lib/brandCap";
import BrandApplyPanel from "@/components/settings/BrandApplyPanel";
import { GetBrandList, GetBrandPicks } from "@/apis/AnalysisAPI";
import { isSecretEntry as checkSecretEntry } from "@/lib/secretEntry";
import { setPendingBasicDowngrade } from "@/lib/pendingDowngrade";
import OwnBrandSection from "@/components/settings/OwnBrandSection";

const GUIDE_TABS: ("전체" | GuideCategory)[] = ["전체", ...GUIDE_CATEGORIES];

type Section =
  | "내정보"
  | "알림"
  | "FEDI대화"
  | "사용가이드"
  | "FAQ"
  | "브랜드입점신청"
  | "관심브랜드"
  | "구독";

// FEDIT 크롬 확장 — 크롬 웹스토어
const CHROME_EXTENSION_URL =
  "https://chromewebstore.google.com/detail/onphejofodignddjcpnfdbfknhcfioco";

// basic_secret은 비밀 링크 전용 플랜이라 일반 요금제 비교표에는 노출하지 않는다.
const PLAN_DEFS: {
  key: "free" | "basic" | "pro" | "enterprise";
  label: string;
  badge: string | null;
  originalPrice: string | null;
  // 정가 옆에 같이 긋는 달러 표기(예: $34)
  originalUsd?: string;
  discount: string | null;
  price: string;
  sub: string;
  // 상위 플랜을 그대로 포함할 때 — "{inherits} 플랜의 모든 기능 포함" 한 줄로
  // 요약하고, features에는 추가되는 항목만 적는다.
  inherits?: string;
  features: { ok: boolean; text: string }[];
}[] = [
  {
    key: "basic",
    label: "Basic",
    badge: null,
    originalPrice: "49,000원",
    originalUsd: "$34",
    discount: "74% 할인",
    price: "12,900원",
    sub: "/월",
    features: [
      { ok: true, text: "1인 이용" },
      { ok: true, text: `경쟁사 모니터링 ${REQUIRED_COUNT}개 브랜드` },
      { ok: true, text: "크롬 확장 월 100개 상품 분석" },
      { ok: true, text: "엑셀 다운로드 월 3회" },
      { ok: true, text: "브랜드 맞춤 리포트 월 1회 · 일부 공개" },
      { ok: true, text: "유형·색상 분석" },
      { ok: false, text: "패션쇼 분석" },
      { ok: false, text: "고객·리뷰 분석" },
      { ok: false, text: "월간 트렌드 리포트 · AI Agent" },
    ],
  },
  {
    key: "pro",
    label: "Pro",
    badge: "추천",
    originalPrice: "99,000원",
    originalUsd: "$68",
    discount: "47% 할인",
    price: "52,900원",
    sub: "/월",
    features: [
      { ok: true, text: "1인 이용" },
      { ok: true, text: `경쟁사 모니터링 ${PRO_REQUIRED_COUNT}개 브랜드` },
      { ok: true, text: "크롬 확장 월 300개 상품 분석" },
      { ok: true, text: "엑셀 다운로드 월 30회" },
      { ok: true, text: "유형·색상·패션쇼 분석" },
      { ok: true, text: "고객·리뷰 분석" },
      { ok: true, text: "브랜드 맞춤 리포트 월 1회 · 전체" },
      { ok: false, text: "월간 트렌드 리포트" },
      { ok: false, text: "AI Agent" },
    ],
  },
  {
    key: "enterprise",
    label: "Enterprise",
    badge: null,
    originalPrice: null,
    discount: null,
    price: "문의하기",
    sub: "팀 규모와 브랜드 수에 맞춰 견적",
    features: [
      { ok: true, text: "공유 계정 5개" },
      { ok: true, text: "경쟁사 모니터링 전체 브랜드" },
      { ok: true, text: "크롬 확장 무제한 상품 분석" },
      { ok: true, text: "엑셀 다운로드 무제한" },
      { ok: true, text: "유형·색상·패션쇼 분석" },
      { ok: true, text: "고객·리뷰 분석" },
      { ok: true, text: "브랜드 맞춤 리포트 월 1회 · 전체" },
      { ok: true, text: "월간 트렌드 리포트" },
      { ok: true, text: "AI Agent" },
    ],
  },
];

// Trial(무료 체험) — 결제 플랜이 아니라 Basic 5일 무료 체험(혜택 코드 가입자는 Pro 체험). 버튼이 체험 시작을 겸한다.
// 분석 화면은 예시 화면만 열려서 표에는 미제공(✕)으로 적는다.
const TRIAL_PLAN_DEF: (typeof PLAN_DEFS)[number] = {
  key: "free",
  label: "Trial",
  badge: null,
  originalPrice: null,
  discount: null,
  price: "0원",
  sub: "",
  features: [
    { ok: true, text: "1인 이용" },
    { ok: true, text: "경쟁사 모니터링 3개 브랜드" },
    { ok: true, text: "크롬 확장 30개 상품 분석" },
    { ok: true, text: "엑셀 다운로드 1회" },
    { ok: true, text: "브랜드 맞춤 리포트 1회 · 일부 공개" },
    { ok: false, text: "유형·색상·패션쇼 분석" },
    { ok: false, text: "고객·리뷰 분석" },
  ],
};

// 요금제 비교 열 — 4개(Trial 포함)면 모달 폭에 다 안 들어가서 가로로 넘겨 본다(열 최소 232px, 양옆 화살표).
// 3개일 때는 넘칠 일이 없어 화살표도 안 보인다.
function PlanScroller({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ left: false, right: false });
  const update = () => {
    const el = ref.current;
    if (!el) return;
    setEdge({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
  };
  useEffect(() => {
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  const scrollBy = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * 248, behavior: "smooth" });
  const Arrow = ({ dir }: { dir: 1 | -1 }) => (
    <button
      type="button"
      onClick={() => scrollBy(dir)}
      aria-label={dir === 1 ? "다음 요금제" : "이전 요금제"}
      className={`absolute top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-line-divider bg-white shadow-[0_4px_12px_rgba(0,0,0,0.12)] hover:bg-surface-base ${dir === 1 ? "right-2" : "left-2"}`}
    >
      <Icon icon={dir === 1 ? "ph:arrow-right" : "ph:arrow-left"} className="h-5 w-5 text-text-normal-neutral" />
    </button>
  );
  return (
    <div className="relative">
      <div
        id="plan-comparison"
        ref={ref}
        onScroll={update}
        className="flex snap-x snap-mandatory overflow-x-auto border-t border-line-divider [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
      {edge.left && <Arrow dir={-1} />}
      {edge.right && <Arrow dir={1} />}
    </div>
  );
}

// basic_secret은 Basic과 랭크가 같다(가격만 다른 동일 기능 플랜).
// enterprise는 결제 대상이 아니지만 비교표 정렬(다운/업그레이드 판정)에 쓰여
// 최상위 랭크를 준다.
const PLAN_RANK: Record<"free" | PlanType | "enterprise", number> = {
  free: 0,
  basic: 1,
  basic_secret: 1,
  pro: 2,
  enterprise: 3,
};

// "Basic으로", "Pro로" — 플랜명 발음(받침 유무)에 맞춘 조사
const PLAN_PARTICLE: Record<PlanType, string> = {
  basic: "으로",
  pro: "로",
  basic_secret: "으로",
};

const NAV_GROUPS: {
  title: string;
  items: { id: Section; label: string; icon: string }[];
}[] = [
  {
    title: "설정",
    items: [
      { id: "내정보", label: "내 정보", icon: settingAccountIcon },
      { id: "알림", label: "알림", icon: settingAlarmIcon },
    ],
  },
  {
    title: "에이전트",
    items: [
      {
        id: "FEDI대화",
        label: "FEDI 채팅 목록",
        icon: settingChatDoubleIcon,
      },
      { id: "사용가이드", label: "AI 사용 가이드", icon: settingBookIcon },
    ],
  },
  // 피그마 9743-55538 순서 — 설정 · 에이전트 · 사용 권한 및 청구 · 고객 지원
  {
    title: "사용 권한 및 청구",
    items: [
      { id: "관심브랜드", label: "관심 브랜드 설정", icon: settingStoreIcon },
      { id: "구독", label: "구독 관리", icon: settingCreditCardIcon },
    ],
  },
  {
    title: "고객 지원",
    items: [
      { id: "FAQ", label: "FAQ / 1:1 문의", icon: settingHelpIcon },
      {
        id: "브랜드입점신청",
        label: "브랜드 분석 신청",
        icon: settingStoreIcon,
      },
    ],
  },
];

function Toggle({ value, onChange }: { value: boolean; onChange: () => void }) {
  return (
    <button
      onClick={onChange}
      // icon/toggle switch(피그마) — 폭 40·여백 2·손잡이 18 흰색, 켜짐 #242628 / 꺼짐 #BABCBE
      role="switch"
      aria-checked={value}
      className={`relative flex w-10 shrink-0 items-center rounded-full p-0.5 transition-colors ${value ? "bg-fill-primary-normal" : "bg-[#BABCBE]"}`}
    >
      <span
        className={`size-[18px] rounded-full bg-white shadow-[0_1px_25px_0_rgba(0,0,0,0.03)] transition-transform ${value ? "translate-x-[18px]" : "translate-x-0"}`}
      />
    </button>
  );
}

export default function SettingsPage() {
  const { settingsModalTab, closeSettingsModal, openInterestBrandModal } =
    useUIStore();
  const {
    conversations,
    activeConversationId,
    openConversation,
    updateTitle,
    deleteConversation,
    fetchConversations,
    listLoading,
  } = useChatStore((s) => s);

  const [active, setActive] = useState<Section>(
    () => (settingsModalTab as Section) || "내정보",
  );
  const [aiNotif, setAiNotif] = useState(true);
  const [marketingNotif, setMarketingNotif] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [inquiryType, setInquiryType] = useState("요금제·결제 문의");
  const [inquiryContent, setInquiryContent] = useState("");
  const [inquiryEmail, setInquiryEmail] = useState("");
  const [isSendingInquiry, setIsSendingInquiry] = useState(false);
  const inquiryFormRef = useRef<HTMLDivElement>(null);
  const [withdrawStep, setWithdrawStep] = useState<
    null | "stats" | "reason" | "interview" | "interview-confirmed" | "complete"
  >(null);
  const [withdrawReason, setWithdrawReason] = useState<string | null>(null);
  const [chatSearch, setChatSearch] = useState("");
  const [editingConvId, setEditingConvId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [activeGuideId, setActiveGuideId] = useState<string | null>(null);
  const [activeGuideTab, setActiveGuideTab] = useState<"전체" | GuideCategory>(
    "전체",
  );
  const [agreedCancelTerms, setAgreedCancelTerms] = useState(false);
  // 비밀 링크(?ref=vip)로 들어왔던 사용자인지 — 로그인 페이지에서 심어둔
  // 플래그를 읽어서 Basic·Pro 카드에 "비밀 링크 한정" 배지를 붙인다.
  const [isSecretEntry] = useState(checkSecretEntry);
  // basic_secret은 설정 화면의 일반 결제 플로우로는 선택할 수 없는 플랜(비밀
  // 링크 전용)이라 여기서 다루는 대상에서 제외한다.
  // "enterprise"는 서버가 이용권 결제를 열어 준 계정(enterpriseCheckout)만 고를 수 있다.
  const [pendingPlan, setPendingPlan] = useState<
    "basic" | "pro" | "enterprise" | null
  >(null);

  // Pro는 결제 플로우 없이 항상 외부 문의 페이지로 연결한다.
  const goToInquiry = () => {
    window.open(
      "https://mify.im/fedit/contact-us",
      "_blank",
      "noopener,noreferrer",
    );
  };

  const closePendingPlanModal = () => {
    setPendingPlan(null);
    setAgreedCancelTerms(false);
  };

  const {
    subscription,
    loaded: subscriptionLoaded,
    fetchSubscription,
    setSubscription,
  } = useSubscriptionStore((s) => s);
  const [billingLoading, setBillingLoading] = useState<CheckoutPlan | null>(null);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [isCanceling, setIsCanceling] = useState(false);
  const [isStartingTrial, setIsStartingTrial] = useState(false);

  const userEmail = useUserStore((s) => s.email);
  // 관리자는 요금제와 관계없이 모든 기능을 쓴다 — 결제·해지 버튼을 숨긴다
  // 개발 화면 ?simulatePlan= 중에는 관리자도 그 요금제 고객처럼 본다(Trial 열·결제 버튼 확인용)
  const simulated = useSimulatedSubscription();
  const isAdmin = useUserStore((s) => s.admin) && !simulated;

  useEffect(() => {
    fetchSubscription();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // effectivePlan은 "선택 안 함"(구독 레코드 자체가 없음)과 "명시적 무료"를
  // 구분해서 보여줄 때만 쓰고, 그 외 요금제 비교/업그레이드 로직은 지금까지처럼
  // currentPlan(둘 다 free로 취급)을 그대로 쓴다.
  const effectivePlan = getEffectivePlan(subscription);
  const currentPlan: "free" | PlanType | "enterprise" =
    toBillingPlan(effectivePlan);
  // 5일 무료 체험(Basic) 이용 중인지 + 체험 종료일. 현재 요금제 표시와
  // "결제하기" 유도 버튼을 "이미 결제한 Basic"과 다르게 보여주려고 쓴다.
  const trialing = isTrial(subscription);
  const trialEndsAt = getTrialEndsAt(subscription);

  // 비밀 링크로 들어온 경우 Basic·Pro 카드에 "비밀 링크 한정" 배지만 붙인다
  // (예전 Basic 첫 달 19,000원 특가는 Basic 가격이 12,900원으로 내려가 의미가 없어졌다).
  // 실제 결제 요청에 보낼 plan_code는 이거랑 별개로 아래 checkoutPlan에서
  // pendingPlan === "basic"일 때만 "basic_secret"으로 바꿔서 보낸다 — Pro는
  // 비밀 링크로 들어와도 정가 그대로다.
  const basePlanDefs = isSecretEntry
    ? PLAN_DEFS.map((plan) =>
        plan.key === "basic"
          ? // Basic 가격(12,900원)이 시크릿 특가(19,000원)보다 낮아져 가격은 그대로, 배지만
            { ...plan, badge: "비밀 링크 한정" }
          : plan.key === "pro"
            ? { ...plan, badge: "비밀 링크 한정" }
            : plan,
      )
    : PLAN_DEFS;

  // 혜택 코드(블로그 시딩 등)로 가입한 회원 — 서버가 내려준 할인 대상 플랜 카드를
  // 할인가로 보여준다. 실제 청구 금액은 서버가 결제 이력으로 회차를 세서 정하므로,
  // 여기서는 표시만 바꾸고 결제 요청 plan_code는 그대로(pro/basic) 보낸다.
  const promoPlan = subscription?.promoPlan ?? null;
  const promoAmount = subscription?.promoAmount ?? null;
  const promoRemainingMonths = subscription?.promoRemainingMonths ?? 0;
  const isPromoDiscountActive =
    !!promoPlan && !!promoAmount && promoRemainingMonths > 0;
  // Enterprise 1개월 이용권 결제가 열린 계정(서버 허용 목록) — 관리자 화면은 결제 버튼이 없어 제외.
  // 금액(VAT 포함)을 한 번만 결제하고 정기결제는 없다.
  const canBuyEnterprise = !!subscription?.enterpriseCheckout && !isAdmin;
  const enterprisePassAmount = subscription?.enterpriseCheckoutAmount ?? 990000;
  const enterprisePassPrice = `${enterprisePassAmount.toLocaleString("ko-KR")}원`;
  const promoPlanDefs = isPromoDiscountActive
    ? basePlanDefs.map((plan) =>
        plan.key === promoPlan
          ? {
              ...plan,
              badge: "혜택가",
              discount: `첫 ${promoRemainingMonths}개월 혜택가 · 이후 ${plan.price}`,
              price: `${(promoAmount ?? 0).toLocaleString("ko-KR")}원`,
            }
          : plan,
      )
    : basePlanDefs;
  const planDefs = canBuyEnterprise
    ? promoPlanDefs.map((plan) =>
        plan.key === "enterprise"
          ? {
              ...plan,
              price: enterprisePassPrice,
              sub: "VAT 포함 · 1개월 이용권 · 자동결제 없음",
            }
          : plan,
      )
    : promoPlanDefs;

  // Trial 열 — 아직 체험을 시작하지 않은 사람(처음 가입)에게만 비교표 맨 앞에 붙인다.
  // 체험 중·결제·만료 고객은 지금처럼 3열. 열이 4개면 모달 폭을 넘어 가로로 넘겨 본다(PlanScroller).
  const showTrialColumn = effectivePlan === "none" && !isAdmin;
  const comparePlanDefs = showTrialColumn ? [TRIAL_PLAN_DEF, ...planDefs] : planDefs;

  // 무료 체험 때 열리는 플랜 — 기본은 Basic, 혜택 코드 가입자는 코드 설정(예: Pro).
  const trialPlanKey: "basic" | "pro" =
    subscription?.promoTrialPlan === "pro" ? "pro" : "basic";
  const trialStartLabel = subscription?.promoTrialPlan
    ? `${trialPlanKey === "pro" ? "Pro" : "Basic"} ${subscription?.promoTrialDays ?? 5}일 무료 체험 시작하기`
    : "5일 무료 체험 시작하기";

  // 결제 요청에 실제로 실어 보낼 plan_code — 비밀 링크 유입 + Basic이면
  // basic_secret(첫 달 특가)으로 바꿔 보낸다. Pro는 비밀 링크로 들어와도
  // 정가(pro/99,000원) 그대로 요청한다.
  const checkoutPlan: CheckoutPlan | null =
    pendingPlan === "basic" && isSecretEntry ? "basic_secret" : pendingPlan;

  // ── 관심 브랜드 설정 ──
  const [currentBrandPicks, setCurrentBrandPicks] = useState<string[]>([]);
  const [brandPicksLoading, setBrandPicksLoading] = useState(false);
  const [brandCategoryMap, setBrandCategoryMap] = useState<
    Record<string, string>
  >({});
  const [isBrandChangeModalOpen, setIsBrandChangeModalOpen] = useState(false);
  // "add": 자리가 남아있을 때 "브랜드 추가하기"(언제든 가능, 기존 픽은 뺄 수
  // 없음) / "change": "변경하기"(월 1회 제한, 기존 픽도 자유롭게 뺄 수 있음).
  const [brandModalIntent, setBrandModalIntent] = useState<"add" | "change">(
    "add",
  );
  const openBrandModal = (intent: "add" | "change") => {
    setBrandModalIntent(intent);
    setIsBrandChangeModalOpen(true);
  };

  const fetchBrandPicks = async () => {
    setBrandPicksLoading(true);
    try {
      const picks = await GetBrandPicks();
      setCurrentBrandPicks(picks);
    } catch {
      setCurrentBrandPicks([]);
    } finally {
      setBrandPicksLoading(false);
    }
  };

  const brandCap = getBrandCap(currentPlan, isNewTrial(subscription));

  useEffect(() => {
    if (
      active !== "관심브랜드" ||
      (currentPlan !== "basic" && currentPlan !== "pro")
    )
      return;
    fetchBrandPicks();
    GetBrandList()
      .then((data) => {
        const cats: { label: string; brands: string[] }[] = Array.isArray(
          data?.categories,
        )
          ? data.categories
          : [];
        const map: Record<string, string> = {};
        cats.forEach((cat) => {
          cat.brands.forEach((b) => {
            map[b] = cat.label;
          });
        });
        setBrandCategoryMap(map);
      })
      .catch(() => {});
  }, [active, currentPlan]);

  const formatMonthDay = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return `${d.getMonth() + 1}월 ${d.getDate()}일`;
  };

  const currentPeriodStart = (() => {
    if (!subscription?.nextBillingDate) return null;
    const end = new Date(subscription.nextBillingDate);
    if (Number.isNaN(end.getTime())) return null;
    const start = new Date(end);
    start.setMonth(start.getMonth() - 1);
    return start;
  })();

  const currentPeriodLabel = (() => {
    if (!subscription?.nextBillingDate || !currentPeriodStart) return null;
    const end = new Date(subscription.nextBillingDate);
    if (Number.isNaN(end.getTime())) return null;
    const displayEnd = new Date(end);
    displayEnd.setDate(displayEnd.getDate() - 1);
    return `${formatMonthDay(currentPeriodStart.toISOString())} - ${formatMonthDay(displayEnd.toISOString())}`;
  })();

  // 백엔드에 "이번 주기에 이미 변경했는지" 필드가 없어서, 프론트에서 마지막
  // 저장 시각과 이번 주기 시작일을 비교해 임시로 판단한다. 기기별로만
  // 유효하므로, 백엔드가 이 값을 내려주게 되면 그쪽으로 교체해야 한다.
  const lastBrandPicksSavedAt = useFilterStore((s) => s.lastBrandPicksSavedAt);
  const hasChangedThisCycle =
    !!lastBrandPicksSavedAt &&
    !!currentPeriodStart &&
    new Date(lastBrandPicksSavedAt) >= currentPeriodStart;

  const handleSelectPlan = async (plan: CheckoutPlan) => {
    // Enterprise 이용권은 이용 중에도 다시 결제할 수 있다(남은 기간 뒤로 1개월이 붙는다)
    if ((plan === currentPlan && plan !== "enterprise") || billingLoading) return;
    setBillingLoading(plan);
    try {
      if (subscription?.hasBillingKey) {
        const updated = await PostChangePlan(plan);
        setSubscription(updated);
        const label = PLAN_DEFS.find((p) => p.key === plan)?.label ?? plan;
        if (updated.downgradePending) {
          // 다운그레이드는 다음 결제일부터 적용되므로, 그 전까지는 여전히
          // 기존 플랜이 유지된다. 아직 적용되지 않은 basic 온보딩(브랜드 선택
          // 등)을 미리 보여주면 혼란스러우니 안내만 하고 모달은 열지 않는다.
          // 대신 "실제로 basic이 된 뒤 첫 진입"에 한 번만 온보딩을 띄우도록
          // 플래그를 남겨둔다 (RootNewLayout에서 소비).
          setPendingBasicDowngrade();
          const nextDate = updated.nextBillingDate
            ? formatMonthDay(updated.nextBillingDate)
            : "다음 결제일";
          alert(`${nextDate}부터 ${label} 요금제로 적용됩니다.`);
        } else if (plan === "enterprise") {
          alert(
            `Enterprise 1개월 이용권 결제가 완료됐어요.${
              updated.nextBillingDate
                ? ` ${formatMonthDay(updated.nextBillingDate)}까지 이용할 수 있어요.`
                : ""
            } 자동결제는 되지 않아요.`,
          );
        } else {
          alert(`${label} 요금제로 변경되었습니다.`);
          if (plan === "basic" || plan === "pro") {
            closeSettingsModal();
            openInterestBrandModal();
          }
        }
      } else {
        const customerKey = await GetCustomerKey();
        const tossPayments = await getTossPayments();
        const payment = tossPayments.payment({ customerKey });
        await payment.requestBillingAuth({
          method: "CARD",
          windowTarget: "self",
          successUrl: `${window.location.origin}/billing/success?plan=${plan}`,
          failUrl: `${window.location.origin}/billing/fail?plan=${plan}`,
          customerEmail: userEmail,
        });
      }
    } catch (error: any) {
      alert(error?.message || "결제 처리 중 오류가 발생했습니다.");
    } finally {
      setBillingLoading(null);
    }
  };

  // 등록된 결제 카드 교체 — 토스 카드 등록창을 띄우고, 성공하면
  // /billing/success?mode=card 에서 카드 교체 API를 부른다. 결제 실패(past_due)
  // 상태면 서버가 새 카드로 밀린 결제를 바로 한 번 시도한다.
  const [isChangingCard, setIsChangingCard] = useState(false);
  const handleChangeCard = async () => {
    if (isChangingCard) return;
    setIsChangingCard(true);
    try {
      const customerKey = await GetCustomerKey();
      const tossPayments = await getTossPayments();
      const payment = tossPayments.payment({ customerKey });
      await payment.requestBillingAuth({
        method: "CARD",
        windowTarget: "self",
        successUrl: `${window.location.origin}/billing/success?mode=card${
          subscription?.status === "past_due" ? "&pastDue=1" : ""
        }`,
        failUrl: `${window.location.origin}/billing/fail?mode=card`,
        customerEmail: userEmail,
      });
    } catch (error: any) {
      alert(error?.message || "카드 변경 중 오류가 발생했습니다.");
    } finally {
      setIsChangingCard(false);
    }
  };

  const handleCancelSubscription = async () => {
    if (isCanceling) return;
    setIsCanceling(true);
    try {
      const updated = await PostCancelSubscription();
      setSubscription(updated);
      setShowCancelModal(false);
    } catch (error: any) {
      alert(error?.message || "구독 해지에 실패했습니다.");
    } finally {
      setIsCanceling(false);
    }
  };

  const handleStartTrial = async () => {
    if (isStartingTrial) return;
    setIsStartingTrial(true);
    try {
      await PostStartTrial();
      await fetchSubscription();
      closeSettingsModal();
      openInterestBrandModal();
    } catch (error: any) {
      alert(error?.message || "무료체험 시작에 실패했습니다.");
    } finally {
      setIsStartingTrial(false);
    }
  };

  // 1:1 문의는 백엔드(POST /inquiry)에 저장되고 슬랙으로 알림이 간다.
  const handleSendInquiry = async () => {
    if (isSendingInquiry || !inquiryContent.trim()) return;
    setIsSendingInquiry(true);
    try {
      await PostInquiry({
        type: inquiryType,
        content: inquiryContent,
        email: inquiryEmail.trim() || undefined,
      });
      alert("문의가 접수되었습니다.");
      setInquiryContent("");
    } catch (e) {
      alert(
        e instanceof Error && e.message
          ? e.message
          : "문의 접수에 실패했습니다. 잠시 후 다시 시도해주세요.",
      );
    } finally {
      setIsSendingInquiry(false);
    }
  };

  const handleLogout = async () => {
    try {
      await PostLogout();
    } catch {
      // 서버 로그아웃 실패와 무관하게 로컬 세션은 정리한다.
    } finally {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      localStorage.removeItem("userName");
      localStorage.removeItem("userEmail");
      useUserStore.getState().reset();
      resetUser();
      window.location.href = "/login";
    }
  };

  const CALENDLY_URL = "https://calendly.com/team-mify/30min";

  const loadCalendlyScript = () =>
    new Promise<void>((resolve) => {
      if (!document.getElementById("calendly-widget-style")) {
        const link = document.createElement("link");
        link.id = "calendly-widget-style";
        link.rel = "stylesheet";
        link.href = "https://assets.calendly.com/assets/external/widget.css";
        document.head.appendChild(link);
      }

      if ((window as any).Calendly) {
        resolve();
        return;
      }
      const existing = document.getElementById("calendly-widget-script");
      if (existing) {
        existing.addEventListener("load", () => resolve());
        return;
      }
      const script = document.createElement("script");
      script.id = "calendly-widget-script";
      script.src = "https://assets.calendly.com/assets/external/widget.js";
      script.async = true;
      script.onload = () => resolve();
      document.body.appendChild(script);
    });

  const handleOpenInterviewScheduler = async () => {
    await loadCalendlyScript();
    const url = new URL(CALENDLY_URL);
    if (userEmail) url.searchParams.set("email", userEmail);
    (window as any).Calendly?.initPopupWidget({ url: url.toString() });
  };

  useEffect(() => {
    if (withdrawStep !== "interview") return;
    const handleMessage = (e: MessageEvent) => {
      if (
        e.origin.includes("calendly.com") &&
        e.data?.event === "calendly.event_scheduled"
      ) {
        setWithdrawStep("interview-confirmed");
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [withdrawStep]);

  const finalizeWithdraw = async () => {
    if (isWithdrawing) return;
    setIsWithdrawing(true);
    try {
      await DeleteWithdraw(withdrawReason ? [withdrawReason] : []);
      setWithdrawStep("complete");
    } catch (error: any) {
      alert(error?.message || "회원 탈퇴에 실패했습니다.");
    } finally {
      setIsWithdrawing(false);
    }
  };

  const handleContinueAfterReason = () => {
    setWithdrawStep("interview");
  };

  const savedConversations = visibleConversations(conversations);
  const filteredConversations = searchConversations(
    savedConversations,
    chatSearch,
  );
  const conversationGroups = groupConversationsByDate(filteredConversations);

  // 채팅 목록 탭을 열 때마다 서버 목록으로 맞춘다(다른 기기에서 한 대화 포함)
  useEffect(() => {
    if (active === "FEDI대화") fetchConversations();
  }, [active, fetchConversations]);

  const handleDeleteConv = async (id: string) => {
    try {
      await deleteConversation(id);
    } catch {
      alert("대화를 삭제하지 못했어요. 잠시 후 다시 시도해주세요.");
    }
  };

  // 기록에서 고른 대화는 전체화면(사이드바 FEDI Agent)으로 연다
  const handleOpenConv = (id: string) => {
    openConversation(id);
    useChatStore.getState().closeAgent();
    useFilterStore.getState().setSelectedTab(AGENT_TAB);
    closeSettingsModal();
  };

  const handleRename = (id: string) => {
    const trimmed = editingTitle.trim();
    if (trimmed) updateTitle(id, trimmed);
    setEditingConvId(null);
    setEditingTitle("");
  };

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-scrim"
      onClick={closeSettingsModal}
    >
      <div
        // 테두리·그림자는 필터 모달과 같게 — 1px #E4E4E4(실제 선) + Shadow/Modal 0 0 30 4%
        className="relative box-border flex overflow-hidden bg-white border border-line-normal-alternative shadow-[0_0_30px_0_rgba(0,0,0,0.04)] rounded-2xl"
        style={{ height: 740 }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left nav */}
        <aside
          className="shrink-0 border-r border-line-divider flex flex-col items-start self-stretch overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden bg-fill-normal-strong"
          style={{ width: 240, padding: "20px 16px", gap: 24 }}
        >
          {/* Nav groups */}
          <div className="flex-1 flex flex-col w-full gap-6 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {NAV_GROUPS.map((group) => (
              // 피그마 설정 메뉴(9743-55538): 그룹 제목 12px·500 #6F7173(좌우 8px), 제목·메뉴 간격 4px
              <div key={group.title} className="flex flex-col gap-1">
                <p className="px-2 typo-body-xs text-tx-alt">
                  {group.title}
                </p>
                {group.items
                  .filter(
                    (item) =>
                      item.id !== "관심브랜드" ||
                      currentPlan === "basic" ||
                      currentPlan === "pro" ||
                      currentPlan === "enterprise" ||
                      isAdmin,
                  )
                  .map((item) => (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActive(item.id);
                        // AI 사용 가이드 상세를 보다가 메뉴를 다시 누르면 가이드 첫 화면(목록)으로
                        if (item.id === "사용가이드") setActiveGuideId(null);
                      }}
                      // 메뉴 줄 — 높이 36px, 여백 8px, 아이콘·글씨 간격 12px, 둥글기 8px, 14px·500
                      // 선택: 배경 rgba(11,14,15,0.08), 글씨 #242628·아이콘 #3D3F41 / 기본: 글씨 #3D3F41·아이콘 #6F7173
                      className={`group w-full flex h-9 items-center gap-3 overflow-hidden text-left p-2 rounded-md typo-body-sm transition-colors ${
                        active === item.id
                          ? "bg-fill-normal-interaction-pressed text-text-normal-normal"
                          : "text-text-normal-neutral hover:bg-fill-normal-interaction-hover"
                      }`}
                    >
                      {/* 24px 아이콘 — 그림 모양만 쓰고 색은 상태에 따라 칠한다 */}
                      <span
                        aria-hidden
                        className={`size-6 shrink-0 ${active === item.id ? "bg-[#3D3F41]" : "bg-[#6F7173]"}`}
                        style={{
                          maskImage: `url("${item.icon}")`,
                          WebkitMaskImage: `url("${item.icon}")`,
                          maskSize: "100% 100%",
                          WebkitMaskSize: "100% 100%",
                        }}
                      />
                      <span className="flex-1 min-w-0 truncate">{item.label}</span>
                    </button>
                  ))}
              </div>
            ))}
          </div>

          {/* FEDIT Enterprise upgrade card — 무제한 분석·트렌드 리포트는
              이제 Enterprise 전용이라 Basic·Pro 둘 다에게 노출한다. */}
          {currentPlan !== "enterprise" && (
            <div className="w-full shrink-0">
              {/* 피그마 9743-51905: 흰 바탕·1px #E4E4E4·둥글기 12·여백 12·간격 12, 그림자 Shadow/Card(0 2 6 6%)
                  제목 Title(sb)/small #242628 + 설명 Body(md)/xsmall #6F7173(간격 4), 버튼 Box Buttons primary md + upgrade_arrow 20 */}
              <div className="flex flex-col items-start gap-3 self-stretch rounded-lg border border-line-normal-alternative bg-white p-3 shadow-[0_2px_6px_0_rgba(0,0,0,0.06)]">
                <div className="flex flex-col gap-1">
                  <p className="typo-title-sm text-text-normal-normal">FEDIT Enterprise</p>
                  <p className="typo-body-xs text-text-normal-alternative">무제한 분석과 트렌드 리포트를 확인</p>
                </div>
                <BoxButton kind="primary" size="md" className="w-full" onClick={() => setActive("구독")}>
                  <img src={upgradeArrow20WhiteIcon} alt="" className="size-5 shrink-0" />
                  요금제 업그레이드
                </BoxButton>
              </div>
            </div>
          )}
        </aside>

        {/* Right content */}
        <main
          className="flex flex-col items-start self-stretch overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden relative"
          style={{ width: 820, padding: "12px 12px 36px 12px", gap: 2 }}
        >
          {/* Close button */}
          <button
            onClick={closeSettingsModal}
            className="absolute z-10 flex items-center justify-center w-8 h-8 transition-colors rounded-full top-5 right-5 hover:bg-surface-base text-tx-alt hover:text-tx-strong"
          >
            <Icon icon="material-symbols:close" className="w-5 h-5" />
          </button>

          <div className="w-full px-8 py-6">
            {/* ── 내 정보 ── */}
            {/* 설정 메뉴 화면은 모두 관심 브랜드 설정(피그마 9743-55809)처럼 오른쪽 영역 가운데 — 폭 668px, 위 여백 12 */}
            {active === "내정보" && (
              <div className="mx-auto mt-3 w-full max-w-[668px]">
                <h1 className="typo-headline text-text-normal-strong">
                  내 정보
                </h1>
                <p className="typo-body-md text-text-normal-alternative mt-1 mb-6">
                  계정 정보와 로그인 방식을 관리해요
                </p>

                <h3 className="mt-6 mb-4 typo-title-lg text-text-normal-neutral">
                  기본 정보
                </h3>
                <div className="border-t border-line-divider" />

                <div className="flex items-center py-4 ">
                  <div>
                    <p className="typo-title-sm text-tx-strong">
                      이메일
                    </p>
                    <p className="typo-label-sm text-tx-alt mt-0.5">{userEmail}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between py-4 ">
                  <div>
                    <p className="typo-title-sm text-tx-strong">
                      비밀번호
                    </p>
                    <p className="typo-label-sm text-tx-alt mt-0.5">
                      ••••••••••
                    </p>
                  </div>
                  <BoxButton
                    onClick={() => setShowPasswordModal(true)}
                    kind="secondary" size="md"
                  >
                    변경하기
                  </BoxButton>
                </div>

                <h3 className="mt-8 mb-4 typo-title-lg text-text-normal-neutral">
                  계정 관리
                </h3>
                <div className="border-t border-line-divider" />

                <div className="flex items-center justify-between py-4 ">
                  <div>
                    <p className="typo-title-sm text-tx-strong">
                      로그아웃하기
                    </p>
                    <p className="typo-label-sm text-tx-alt mt-0.5">
                      현재 계정에서 로그아웃 됩니다.
                    </p>
                  </div>
                  <BoxButton kind="secondary" size="md"
                    onClick={handleLogout}>
                    로그아웃
                  </BoxButton>
                </div>

                <div className="flex items-center justify-between py-4">
                  <div>
                    <p className="typo-title-sm text-tx-strong">
                      회원탈퇴
                    </p>
                    <p className="typo-label-sm text-tx-alt mt-0.5">
                      계정을 영구적으로 삭제합니다. 더 이상 접근할 수 없게
                      됩니다.
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setWithdrawReason(null);
                      setWithdrawStep("stats");
                    }}
                    className="flex h-[34px] px-2 py-1 justify-center items-center gap-1.5 rounded-md bg-[#FEE4E2] text-status-error typo-title-sm hover:bg-red-100 transition-colors whitespace-nowrap"
                  >
                    회원 탈퇴
                  </button>
                </div>
              </div>
            )}

            {/* ── 알림 ── */}
            {active === "알림" && (
              <div className="mx-auto mt-3 w-full max-w-[668px]">
                <h1 className="typo-headline text-text-normal-strong">알림</h1>
                <p className="typo-body-md text-text-normal-alternative mt-1 mb-6">
                  알림을 받을 시점과 방법을 설정하세요
                </p>

                {/* 푸시 알림(피그마 9743-52964) — 묶음 제목 Title(sb)/large #3D3F41, 위아래 16·아래 1px #E4E4E4, 목록과 간격 4 */}
                <div className="flex flex-col gap-1">
                <h3 className="border-b border-line-normal-alternative py-4 typo-title-lg text-text-normal-neutral">
                  푸시 알림
                </h3>
                <div className="flex flex-col">
                {[
                  {
                    label: "AI 생성 완료 알림",
                    desc: "AI 분석이 완료되면 알림을 받습니다.",
                    value: aiNotif,
                    toggle: () => setAiNotif((v) => !v),
                  },
                  {
                    label: "마케팅 알림",
                    desc: "새로운 기능 및 이벤트 소식을 받습니다.",
                    value: marketingNotif,
                    toggle: () => setMarketingNotif((v) => !v),
                  },
                ].map((item) => (
                  // 항목 — 위아래 12, 제목 Title(sb)/small #3D3F41 + 설명 Body(md)/small #6F7173, 간격 6
                  <div key={item.label} className="flex items-center justify-between py-3">
                    <div className="flex flex-col gap-1.5">
                      <p className="typo-title-sm text-text-normal-neutral">{item.label}</p>
                      <p className="typo-body-sm text-text-normal-alternative">{item.desc}</p>
                    </div>
                    <Toggle value={item.value} onChange={item.toggle} />
                  </div>
                ))}
                </div>
                </div>
              </div>
            )}

            {/* ── FEDI 채팅 목록 ── */}
            {active === "FEDI대화" && (
              // 설정_FEDI 채팅 목록(피그마 9743-50521): 관심 브랜드 설정처럼 오른쪽 영역 가운데 — 폭 668px.
              // 제목 묶음 · 검색 · 목록 간격 12, 기간 묶음 사이 36
              <div className="mx-auto mt-3 flex w-full max-w-[668px] flex-col gap-3">
                {/* 제목 Headline #0B0E0F + 설명 Body(md)/medium #6F7173, 간격 6 */}
                <div className="flex flex-col gap-1.5">
                  <h1 className="typo-headline text-text-normal-strong">FEDI 채팅 목록</h1>
                  <p className="typo-body-md text-text-normal-alternative">총 {savedConversations.length}개의 대화</p>
                </div>

                {/* 검색 — 전체 폭(목록은 항상 최신순) */}
                <SearchBar className="w-full" value={chatSearch} onValueChange={setChatSearch} />

                {filteredConversations.length === 0 && listLoading ? (
                  <div className="flex items-center justify-center py-16 typo-body-sm text-text-normal-assistive">
                    대화 목록을 불러오는 중…
                  </div>
                ) : filteredConversations.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-text-normal-assistive">
                    <img src={emptyBox80} alt="" className="mb-3 size-20" />
                    <p className="typo-body-sm">
                      {chatSearch ? "검색 결과가 없습니다" : "대화 내역이 없습니다"}
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-9">
                    {conversationGroups.map((group) => (
                      // 기간 묶음 — 라벨 Body(md)/xsmall #6F7173, 목록과 간격 4. 줄 사이 간격 없음(줄 높이 46)
                      <div key={group.label} className="flex flex-col gap-1">
                        <p className="typo-body-xs text-text-normal-alternative">{group.label}</p>
                        <div className="flex flex-col">
                          {group.items.map((conv) => (
                            <ChatRow
                              key={conv.id}
                              conv={conv}
                              isActive={conv.id === activeConversationId}
                              isEditing={editingConvId === conv.id}
                              editingTitle={editingTitle}
                              setEditingTitle={setEditingTitle}
                              onOpen={() => handleOpenConv(conv.id)}
                              onStartEdit={() => {
                                setEditingConvId(conv.id);
                                setEditingTitle(conv.title);
                              }}
                              onRename={() => handleRename(conv.id)}
                              onCancelEdit={() => {
                                setEditingConvId(null);
                                setEditingTitle("");
                              }}
                              onDelete={() => handleDeleteConv(conv.id)}
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ── AI 사용 가이드 ── */}
            {active === "사용가이드" &&
              (activeGuideId ? (
                (() => {
                  const topic = AI_GUIDE_TOPICS.find(
                    (t) => t.id === activeGuideId,
                  );
                  return topic ? (
                    <GuideDetailView
                      topic={topic}
                      onBack={() => setActiveGuideId(null)}
                    />
                  ) : null;
                })()
              ) : (
                <div className="mx-auto mt-3 w-full max-w-[668px]">
                  <h1 className="typo-headline text-text-normal-strong">
                    서비스 사용 가이드
                  </h1>
                  <p className="typo-body-md text-text-normal-alternative mt-1 mb-6">
                    주제를 골라 FEDIT 활용법을 자세히 알아보세요
                  </p>

                  <div className="flex items-center gap-5 mb-8 overflow-x-auto border-b hide-scrollbar border-line-divider">
                    {GUIDE_TABS.map((tab) => (
                      <button
                        key={tab}
                        onClick={() => setActiveGuideTab(tab)}
                        className={`relative flex-shrink-0 pb-3 typo-title-sm whitespace-nowrap transition-colors ${
                          activeGuideTab === tab
                            ? "text-text-normal-strong"
                            : "text-tx-assistive hover:text-tx-neutral"
                        }`}
                      >
                        {tab}
                        {activeGuideTab === tab && (
                          <span className="absolute inset-x-0 -bottom-px h-[2px] bg-fill-primary-interaction-hover" />
                        )}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-col gap-10">
                    {getGuideTopicsByCategory(
                      activeGuideTab === "전체"
                        ? AI_GUIDE_TOPICS
                        : AI_GUIDE_TOPICS.filter(
                            (t) => t.category === activeGuideTab,
                          ),
                    ).map((group) => (
                      <div key={group.category}>
                        <p className="mb-3 typo-title-sm text-tx-assistive">
                          {group.category}
                        </p>
                        <div className="grid grid-cols-2 gap-4">
                          {group.topics.map((topic) => (
                            <GuideCard
                              key={topic.id}
                              title={topic.title}
                              desc={topic.desc}
                              onClick={() => setActiveGuideId(topic.id)}
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}

            {/* ── FAQ ── */}
            {/* 피그마 9743-51615: 제목 묶음 간격 6 · 섹션 간격 36 · 섹션 머리 Title(sb)/large 아래선 · 입력칸 모두 둥글기 8 */}
            {active === "FAQ" && (
              <div className="mx-auto mt-3 flex w-full max-w-[668px] flex-col gap-9">
                <div className="flex flex-col gap-1.5">
                  <h1 className="typo-headline text-text-normal-strong">자주 찾는 질문</h1>
                  <p className="typo-body-md text-text-normal-alternative">궁금한 점을 빠르게 해결하세요</p>
                </div>

                <div className="flex flex-col gap-1">
                  <h3 className="border-b border-line-normal-alternative py-4 typo-title-lg text-text-normal-neutral">자주 찾는 질문</h3>
                  <div className="flex flex-col">
                    {[
                  {
                    q: "AI가 분석한 상품 정보는 어떻게 수집되나요?",
                    a: "Fedit AI는 주요 패션 플랫폼의 공개 데이터를 기반으로 상품 정보를 분석합니다. 저작권에 민감한 이미지는 직접 수집하지 않습니다.",
                  },
                  {
                    q: "결제가 잘못 청구된 것 같아요.",
                    a: "결제 관련 문의는 1:1 문의하기를 통해 접수해 주세요. 영업일 기준 1~2일 내 처리해 드립니다.",
                  },
                  {
                    q: "요금제는 어떻게 변경하나요?",
                    a: "구독 관리 섹션에서 원하는 요금제를 선택해 변경할 수 있습니다. 업그레이드는 즉시 적용, 다운그레이드는 다음 결제일부터 적용됩니다.",
                  },
                  {
                    q: "저장한 보드 데이터는 어디에 보관되나요?",
                    a: "현재 내 보드 데이터는 사용 중인 브라우저의 로컬 스토리지에 저장됩니다.",
                  },
                    ].map((item, i) => (
                      <div key={i} className="flex flex-col py-3">
                        <div
                          role="button"
                          tabIndex={0}
                          aria-expanded={openFaq === i}
                          onClick={() => setOpenFaq(openFaq === i ? null : i)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setOpenFaq(openFaq === i ? null : i);
                            }
                          }}
                          className="flex h-8 cursor-pointer items-center justify-between gap-4 text-left"
                        >
                          <span className="typo-title-md text-text-normal-neutral">{item.q}</span>
                          <IconButton
                            icon={triangleUp24Icon}
                            label={openFaq === i ? "답변 접기" : "답변 펼치기"}
                            shape="box"
                            size="md"
                            tabIndex={-1}
                            className={`shrink-0 transition-transform ${openFaq === i ? "" : "rotate-180"}`}
                          />
                        </div>
                        {openFaq === i && (
                          <p className="py-1 pr-3 typo-body-sm text-text-normal-alternative">{item.a}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <h3 ref={inquiryFormRef} className="border-b border-line-normal-alternative py-4 typo-title-lg text-text-normal-neutral">
                    1:1 문의
                  </h3>
                  <div className="flex flex-col gap-5 pt-2">
                    <div className="flex flex-col gap-2">
                      <label className="typo-title-md text-text-normal-neutral">문의 유형</label>
                      <div className="relative">
                        <select
                          value={inquiryType}
                          onChange={(e) => setInquiryType(e.target.value)}
                          className="h-[46px] w-full cursor-pointer appearance-none rounded-md border border-line-normal-alternative bg-white pl-3.5 pr-10 typo-body-md text-text-normal-neutral focus:border-[#242628] focus:outline-none"
                        >
                          <option>요금제·결제 문의</option>
                          <option>서비스 이용 문의</option>
                          <option>기술 문제 신고</option>
                          <option>계정 문의</option>
                          <option>기타</option>
                        </select>
                        <img
                          src={triangleDown20GrayIcon}
                          alt=""
                          className="pointer-events-none absolute right-3.5 top-1/2 size-5 -translate-y-1/2"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <label className="typo-title-md text-text-normal-neutral">문의 내용</label>
                      <textarea
                        value={inquiryContent}
                        onChange={(e) => setInquiryContent(e.target.value)}
                        placeholder="궁금한 점이나 겪고 계신 문제를 자세히 적어주세요."
                        className="h-[120px] w-full resize-none rounded-md border border-line-normal-alternative bg-white px-3.5 py-3 typo-body-md text-text-normal-neutral placeholder:text-text-normal-assistive focus:border-[#242628] focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-col gap-2">
                      <label className="typo-title-md text-text-normal-neutral">답변 받을 이메일</label>
                      <input
                        type="email"
                        value={inquiryEmail || userEmail}
                        onChange={(e) => setInquiryEmail(e.target.value)}
                        className="h-[46px] w-full rounded-md border border-line-normal-alternative bg-white p-3 typo-body-md text-text-normal-normal focus:border-[#242628] focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <p className="typo-body-xs text-text-normal-assistive">보통 1영업일 이내에 답변드려요 · 평일 10:00–18:00</p>
                      <BoxButton
                        kind="primary"
                        size="lg"
                        onClick={handleSendInquiry}
                        disabled={isSendingInquiry || !inquiryContent.trim()}
                      >
                        {isSendingInquiry ? "전송 중..." : "문의 보내기"}
                      </BoxButton>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── 브랜드 입점 신청 ── */}
            {active === "브랜드입점신청" && <BrandApplyPanel />}

            {/* ── 관심 브랜드 설정 ── */}
            {active === "관심브랜드" &&
              (currentPlan === "basic" || currentPlan === "pro") && (
                // 피그마(9743-55809): 관심 브랜드 설정 내용은 오른쪽 영역 가운데 — 폭 668px, 좌우 64px·위 48px 여백
                <div className="max-w-[668px] mx-auto mt-3">
                  <h1 className="typo-headline text-text-normal-strong">
                    관심 브랜드 설정
                  </h1>
                  <p className="typo-body-md text-text-normal-alternative mt-1 mb-6">
                    분석에 사용할 브랜드를 관리하세요
                  </p>

                  {/* 피그마 9743-55813 / 55536: #EAF2FE·둥글기 8·여백 12/8·간격 8, info_filled 18 + Body(md)/xsmall #1A75FF 한 줄
                      이번 주기에 아직 바꿀 수 있으면 '골라주세요' 안내, 이미 바꿨으면 다음 변경일 안내 */}
                  <div className="mb-3 flex items-center gap-2 rounded-md bg-data-blue-lighten px-3 py-2 [word-break:keep-all]">
                    <img src={infoFilled18BlueIcon} alt="" className="size-[18px] shrink-0" />
                    <p className="min-w-0 flex-1 typo-body-xs text-data-blue-default">
                      {hasChangedThisCycle
                        ? `브랜드는 결제일마다 1회 변경할 수 있어요.${subscription?.nextBillingDate ? ` 다음 변경일은 ${formatMonthDay(subscription.nextBillingDate)}이에요.` : ""}`
                        : `이번 주기에 분석할 브랜드 ${brandCap}개를 골라주세요.${subscription?.nextBillingDate ? ` 저장하면 다음 결제일(${formatMonthDay(subscription.nextBillingDate)})까지 유지돼요.` : ""}`}
                    </p>
                  </div>

                  <div className="flex flex-col gap-6 rounded-lg border border-line-normal-alternative bg-white p-5">
                    {/* 피그마 9743-55818: 제목 Title(sb)/large #3D3F41 + 기간 태그(간격 12), 버튼과 간격 20
                        기간 태그: rgba(11,14,15,0.05)·둥글기 8·여백 8/4·간격 8, 달력 18 + Body(md)/small #6F7173 */}
                    <div className="flex items-center gap-5">
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <h3 className="shrink-0 typo-title-lg text-text-normal-neutral">
                          지금 적용 중인 브랜드
                        </h3>
                        {currentPeriodLabel && (
                          <span className="flex shrink-0 items-center gap-2 rounded-md bg-fill-normal-interaction-hover px-2 py-1 typo-body-sm text-text-normal-alternative">
                            <img src={calendar18GrayIcon} alt="" className="size-[18px] shrink-0" />
                            {currentPeriodLabel} 분석에 반영 중
                          </span>
                        )}
                      </div>
                      {!brandPicksLoading &&
                        currentBrandPicks.length > 0 &&
                        (currentBrandPicks.length < brandCap ? (
                          <BoxButton
                            onClick={() => openBrandModal("add")}
                            kind="primary" size="md"
                          >
                            브랜드 추가하기
                          </BoxButton>
                        ) : hasChangedThisCycle ? null : (
                          <BoxButton
                            onClick={() => openBrandModal("change")}
                            kind="primary" size="md"
                          >
                            변경하기
                          </BoxButton>
                        ))}
                    </div>

                    {brandPicksLoading ? (
                      <div className="grid grid-cols-2 gap-3">
                        {Array.from({ length: 10 }).map((_, i) => (
                          <div
                            key={i}
                            className="h-[64px] rounded-lg bg-fill-normal-strong animate-pulse"
                          />
                        ))}
                      </div>
                    ) : currentBrandPicks.length === 0 ? (
                      <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
                        <p className="typo-label-sm text-tx-alt">
                          아직 선택한 관심 브랜드가 없어요.
                        </p>
                        <BoxButton
                          onClick={() => openBrandModal("add")}
                          kind="primary" size="md"
                        >
                          브랜드 선택하기
                        </BoxButton>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-3">
                        {/* 브랜드 카드: 흰 바탕·1px #E4E4E4·둥글기 12·여백 12·간격 12, 첫 글자 상자 38 #F9FAFB·둥글기 8
                            이름 Title(sb)/small #0B0E0F + 분류 Body(md)/xsmall #6F7173(간격 2) */}
                        {currentBrandPicks.map((brand) => (
                          <div
                            key={brand}
                            className="flex min-w-0 items-center gap-3 rounded-lg border border-line-normal-alternative bg-white p-3"
                          >
                            <span className="flex size-[38px] shrink-0 items-center justify-center rounded-md bg-fill-normal-strong typo-title-sm text-text-normal-strong">
                              {brand.trim().charAt(0)}
                            </span>
                            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                              <p className="truncate typo-title-sm text-text-normal-strong">{brand}</p>
                              {brandCategoryMap[brand] && (
                                <p className="truncate typo-body-xs text-text-normal-alternative">{brandCategoryMap[brand]}</p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* ── 자사 브랜드 — 관심 브랜드 중 하나를 '우리 브랜드'로 지정하면 자사 맞춤 분석을 보여 준다 ── */}
                  {!brandPicksLoading && currentBrandPicks.length > 0 && (
                    <OwnBrandSection picks={currentBrandPicks} />
                  )}
                </div>
              )}

            {/* Enterprise·관리자(요금제와 무관): 관심 브랜드 제한이 없어 자사 브랜드만 전체 브랜드에서 고른다 */}
            {active === "관심브랜드" && (currentPlan === "enterprise" || isAdmin) && currentPlan !== "basic" && currentPlan !== "pro" && (
              <div className="max-w-[668px] mx-auto mt-3">
                <h1 className="typo-headline text-text-normal-strong">
                  관심 브랜드 설정
                </h1>
                <p className="typo-body-md text-text-normal-alternative mt-1 mb-2">
                  Enterprise 요금제는 모든 브랜드를 분석할 수 있어요
                </p>
                <OwnBrandSection picks={[]} allBrands />
              </div>
            )}

            {/* ── 구독 관리 ── */}
            {active === "구독" && (
              <div className="mx-auto mt-3 w-full max-w-[668px]">
                <h1 className="typo-headline text-text-normal-strong">
                  구독 관리
                </h1>
                <p className="typo-body-md text-text-normal-alternative mt-1 mb-6">
                  모든 Fedit 요금제를 살펴보세요
                </p>

                <h3 className="mt-6 mb-4 typo-title-lg text-text-normal-neutral">
                  현재 요금제
                </h3>
                <div className="flex items-center justify-between p-5 bg-fill-normal-strong border border-line-divider rounded-xl mb-8">
                  <div>
                    {isAdmin ? (
                      <>
                        <p className="typo-title-md text-tx-strong">
                          관리자 계정
                        </p>
                        <p className="typo-label-sm text-tx-alt mt-0.5">
                          요금제와 관계없이 모든 기능을 이용할 수 있어요.
                        </p>
                      </>
                    ) : !subscriptionLoaded ? (
                      <>
                        <div className="w-20 h-5 rounded bg-line-divider animate-pulse" />
                        <div className="w-40 h-4 mt-2 rounded bg-line-divider animate-pulse" />
                      </>
                    ) : (
                      <>
                        <p className="typo-title-md text-tx-strong">
                          {effectivePlan === "none" ||
                          effectivePlan === "expired"
                            ? "요금제 미선택"
                            : // Basic 무료체험은 요금제 표의 Trial 로 부른다(혜택 코드 Pro 체험은 Pro 로,
                              // 개편 전에 시작한 Basic 체험은 Basic 기능 그대로라 Basic 으로)
                              trialing && currentPlan === "basic" && !isLegacyBasicTrial(subscription)
                              ? "Trial"
                              : PLAN_DEFS.find((p) => p.key === currentPlan)
                                  ?.label}
                        </p>
                        {effectivePlan === "none" ||
                        effectivePlan === "expired" ? (
                          // 요금제 미선택도, 이용 만료도(백엔드가 체험 만료와
                          // 유료 만료를 구분해 주지 못해서) 동일한 회색 안내로
                          // 통일한다.
                          <p className="typo-label-sm text-tx-alt mt-0.5">
                            아직 선택한 요금제가 없어요. 원하는 플랜을
                            골라주세요.
                          </p>
                        ) : trialing ? (
                          <p className="flex items-center gap-1 mt-0.5 typo-label-sm text-tx-alt">
                            <Icon icon="ph:info" className="w-4 h-4" />
                            무료 체험 중
                            {trialEndsAt
                              ? ` · ${formatMonthDay(trialEndsAt)}까지`
                              : ""}
                          </p>
                        ) : currentPlan === "free" ? (
                          <p className="typo-label-sm text-tx-alt mt-0.5">
                            14일 동안 Basic 기능 일부 사용 가능한 요금제
                          </p>
                        ) : currentPlan === "enterprise" &&
                          subscription?.cancelAtPeriodEnd ? (
                          // Enterprise 1개월 이용권(정기결제 없음) — 해지한 게 아니라 원래 기간제라 "해지 예약" 대신
                          <p className="flex items-center gap-1 mt-0.5 typo-label-sm text-tx-alt">
                            <Icon icon="ph:info" className="w-4 h-4" />
                            {subscription?.nextBillingDate
                              ? formatMonthDay(subscription.nextBillingDate)
                              : "-"}
                            까지 이용 가능 · 자동결제 없음
                          </p>
                        ) : subscription?.cancelAtPeriodEnd ? (
                          <p className="flex items-center gap-1 mt-0.5 typo-label-sm text-tx-alt">
                            <Icon icon="ph:info" className="w-4 h-4" />
                            해지 예약됨 ·{" "}
                            {subscription?.nextBillingDate
                              ? formatMonthDay(subscription.nextBillingDate)
                              : "-"}
                            까지 이용 가능
                          </p>
                        ) : subscription?.status === "past_due" ? (
                          <p className="flex items-center gap-1 mt-0.5 typo-label-sm text-status-error">
                            <Icon
                              icon="ph:warning-circle"
                              className="w-4 h-4"
                            />
                            결제에 실패했어요. 아래 현재 플랜에서 결제 카드를 변경하면 바로 다시 결제돼요.
                          </p>
                        ) : subscription?.downgradePending ? (
                          <p className="flex items-center gap-1 mt-0.5 typo-label-sm text-tx-alt">
                            <Icon icon="ph:info" className="w-4 h-4" />
                            {subscription?.nextBillingDate
                              ? formatMonthDay(subscription.nextBillingDate)
                              : "다음 결제일"}
                            부터 Basic 요금제로 자동 전환돼요
                          </p>
                        ) : (
                          <p className="typo-label-sm text-tx-alt mt-0.5">
                            다음 결제일{" "}
                            {subscription?.nextBillingDate
                              ? formatMonthDay(subscription.nextBillingDate)
                              : "-"}
                          </p>
                        )}
                      </>
                    )}
                  </div>
                  {/* 유료 구독 중(Basic·Pro)·만료에는 버튼을 두지 않는다 — 문의는 고객센터 탭에서 */}
                  {!isAdmin &&
                    subscriptionLoaded &&
                    (effectivePlan === "none" || trialing || currentPlan === "free") && (
                    <button
                      onClick={() => {
                        if (effectivePlan === "none") {
                          // 아직 체험 미시작 → 5일 무료 체험 시작
                          if (!isStartingTrial) handleStartTrial();
                        } else if (trialing || currentPlan === "free") {
                          // 체험 중이거나 레거시 free → 결제로 전환. 체험 중이면
                          // 체험하던 플랜(혜택 코드 가입자는 Pro일 수 있음)으로 결제한다.
                          setPendingPlan(
                            trialing && currentPlan === "pro" ? "pro" : "basic",
                          );
                        } else {
                          goToInquiry();
                        }
                      }}
                      disabled={isStartingTrial}
                      className={`px-5 py-2 typo-title-sm rounded-xl transition-colors disabled:opacity-60 ${
                        effectivePlan === "none" ||
                        effectivePlan === "expired" ||
                        trialing
                          ? "border border-line-normal-alternative bg-white text-tx-neutral hover:bg-surface-base"
                          : "bg-[#111827] text-white hover:bg-black"
                      }`}
                    >
                      {effectivePlan === "none"
                        ? trialStartLabel
                        : trialing
                          ? "결제하기"
                          : currentPlan === "free"
                            ? "업그레이드"
                            : "문의하기"}
                    </button>
                  )}
                </div>

                <h3 className="mb-4 typo-title-lg text-text-normal-neutral">
                  모든 요금제 비교하기
                </h3>

                <PlanScroller>
                  {comparePlanDefs.map((plan, index, arr) => {
                    // Free는 currentPlan(무료체험 미시작도 "free"로 뭉개진 값)이
                    // 아니라 effectivePlan으로 실제 무료체험 이용 중인지를 봐야
                    // "요금제 미선택" 상태에서 현재 플랜으로 잘못 표시되지 않는다.
                    // Basic 체험 중에는 이 열을 "현재 플랜"이 아니라 "결제하기"로
                    // 노출한다(체험 → 유료 전환 유도).
                    // 체험 중인 플랜 열(기본 Basic, 혜택 코드 가입자는 Pro일 수 있음).
                    const isTrialBasic = plan.key === currentPlan && trialing;
                    const isCurrent = isTrialBasic
                      ? false
                      : plan.key === "enterprise" && canBuyEnterprise
                        ? false // 이용권은 이용 중에도 다시 결제(기간 연장)할 수 있다
                        : plan.key === "free"
                        ? effectivePlan === "free"
                        : plan.key === currentPlan;
                    const isDowngrade =
                      PLAN_RANK[plan.key] < PLAN_RANK[currentPlan];
                    // Pro 체험 중 Basic 열처럼, 체험보다 낮은 플랜을 결제하는 건
                    // 다운그레이드가 아니라 그 플랜으로 결제를 시작하는 것이다.
                    const isPaidStartFromTrial = trialing && isDowngrade;
                    // effectivePlan === "none": 아직 무료 체험도 시작 안 한 상태.
                    const isTrialAvailable = effectivePlan === "none";
                    // Enterprise만 결제 대상이 아니라 항상 "문의하기" — Basic·
                    // Pro는 둘 다 실제 결제 버튼으로 동작한다.
                    // 서버가 이용권 결제를 열어 준 계정(canBuyEnterprise)만 Enterprise도 "결제하기".
                    const isContactOnly =
                      plan.key === "enterprise" && !canBuyEnterprise;
                    // Basic 열은 체험 미시작이면 "5일 무료 체험", 그 외엔 결제.
                    // (혜택 코드 가입자는 체험 플랜 열 — 예: Pro 열이 체험 시작을 겸한다.)
                    // 체험 시작은 Trial 열이 맡는다 — 나머지 열 버튼은 결제(업그레이드)만.
                    const isBasicTrialStart = false;
                    const btnLabel = isCurrent
                      ? "현재 플랜"
                      : plan.key === "enterprise" && canBuyEnterprise
                        ? "결제하기"
                        : isContactOnly
                        ? "문의하기"
                        : isBasicTrialStart
                          ? "5일 무료 체험 시작하기"
                          : isTrialBasic
                            ? "결제하기"
                            : plan.key === "free"
                              ? isTrialAvailable
                                ? trialStartLabel
                                : "무료 체험"
                              : plan.key === "basic" || plan.key === "pro"
                                ? plan.key === "basic" && isSecretEntry
                                  ? "비밀 특가로 시작하기"
                                  : `${plan.label}${PLAN_PARTICLE[plan.key]} ${isPaidStartFromTrial ? "결제하기" : isDowngrade ? "다운그레이드" : "업그레이드"}`
                                : "문의하기";
                    const isLoading =
                      billingLoading === plan.key ||
                      (isBasicTrialStart && isStartingTrial);
                    const isFreeDisabled =
                      plan.key === "free" && !isTrialAvailable;
                    return (
                      <div
                        key={plan.label}
                        className={`flex min-w-[232px] flex-1 snap-start flex-col ${plan.key === "pro" ? "bg-white" : "bg-fill-normal-strong"} ${index < arr.length - 1 ? "border-r border-line-divider" : ""}`}
                        style={{ padding: "20px 16px", gap: 20 }}
                      >
                        {/* 플랜명 + 배지 */}
                        <div className="flex items-center gap-2">
                          <p className="typo-title-md text-text-normal-normal">
                            {plan.label}
                          </p>
                          {plan.badge &&
                            ((plan.key === "basic" || plan.key === "pro") &&
                            isSecretEntry ? (
                              <span
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 typo-title-xs text-[#7A5C00]"
                                style={{
                                  borderRadius: 4,
                                  background: "#FFF6DD",
                                }}
                              >
                                <Icon
                                  icon="ph:lock-simple-fill"
                                  className="w-3 h-3"
                                />
                                {plan.badge}
                              </span>
                            ) : (
                              <span
                                className="px-1.5 py-0.5 typo-title-xs text-data-blue-default"
                                style={{
                                  borderRadius: 4,
                                  background: "#EAF2FE",
                                }}
                              >
                                {plan.badge}
                              </span>
                            ))}
                        </div>

                        {/* 가격 영역 — Basic의 자연 높이(2줄 할인 +
                            가격줄 = 68px)를 최소 높이로 잡아, Basic/Pro는
                            지금처럼 그대로 두고 Enterprise(할인 없이
                            가격+안내문 2줄)만 아래에 여백이 생겨 버튼
                            위치가 맞춰지게 한다. */}
                        <div className="flex min-h-[68px] flex-col gap-0.5">
                          {/* Trial 은 정가·할인 줄이 없어도 같은 높이를 비워 0원이 Basic·Pro 가격 줄과 나란히 오게 */}
                          {!plan.originalPrice && plan.key === "free" && (
                            <div className="min-h-[34px]" aria-hidden />
                          )}
                          {plan.originalPrice && (
                            <div className="flex min-h-[34px] flex-col justify-center gap-0.5">
                              <span className="typo-label-xs whitespace-nowrap line-through text-text-normal-assistive">
                                정가 {plan.originalPrice}
                                {plan.originalUsd && ` · ${plan.originalUsd}`}
                              </span>
                              <span className="typo-title-xs whitespace-nowrap text-[#3E7EFF]">
                                {plan.discount}
                              </span>
                            </div>
                          )}
                          <p className="typo-headline text-text-normal-strong">
                            {plan.price}
                            {(plan.key === "basic" || plan.key === "pro") && (
                              <span className="typo-body-sm text-text-normal-alternative ml-0.5">
                                {plan.sub}
                              </span>
                            )}
                          </p>
                          {(plan.key === "free" ||
                            plan.key === "enterprise") && plan.sub && (
                            <p className="mt-1.5 typo-body-xs text-text-normal-alternative">
                              {plan.sub}
                            </p>
                          )}
                        </div>

                        {/* 버튼 — 관리자는 결제할 일이 없어서 숨긴다 */}
                        {!isAdmin && (
                          <button
                            disabled={
                              isCurrent ||
                              isFreeDisabled ||
                              (!isContactOnly && !!billingLoading) ||
                              isStartingTrial
                            }
                            onClick={() => {
                              if (isContactOnly) {
                                goToInquiry();
                                return;
                              }
                              if (isBasicTrialStart) {
                                handleStartTrial();
                                return;
                              }
                              if (plan.key === "free") {
                                if (isTrialAvailable) handleStartTrial();
                                return;
                              }
                              if (
                                plan.key === "basic" ||
                                plan.key === "pro" ||
                                (plan.key === "enterprise" && canBuyEnterprise)
                              ) {
                                setPendingPlan(plan.key);
                              }
                            }}
                            className={`flex h-[34px] px-2 py-1 justify-center items-center w-full rounded-md typo-title-sm transition-colors ${
                              isCurrent || isFreeDisabled
                                ? "border border-line-normal-alternative bg-fill-normal-interaction-inactive text-text-normal-assistive cursor-default"
                                : "border border-line-divider bg-white text-text-normal-neutral hover:bg-surface-base cursor-pointer disabled:opacity-60 disabled:cursor-default"
                            }`}
                          >
                            {isLoading ? (
                              <Icon
                                icon="ph:spinner"
                                className="w-4 h-4 animate-spin"
                              />
                            ) : (
                              btnLabel
                            )}
                          </button>
                        )}

                        {/* 기능 목록 */}
                        <ul className="flex flex-col gap-3">
                          {plan.inherits && (
                            <li className="flex items-start gap-2">
                              <Icon
                                icon="ph:sparkle-fill"
                                className="w-4 h-4 flex-shrink-0 mt-0.5 text-data-blue-default"
                              />
                              <span className="typo-title-sm text-text-normal-normal">
                                {plan.inherits} 플랜의 모든 기능 포함
                              </span>
                            </li>
                          )}
                          {plan.features.map((f) => (
                            <li key={f.text} className="flex items-start gap-2">
                              <Icon
                                icon={f.ok ? "ph:check" : "ph:x"}
                                className={`w-4 h-4 flex-shrink-0 mt-0.5 ${f.ok ? "text-text-normal-neutral" : "text-text-normal-assistive"}`}
                              />
                              <span
                                className={`typo-body-sm ${f.ok ? "text-text-normal-neutral" : "text-text-normal-assistive"}`}
                              >
                                {f.text}
                              </span>
                            </li>
                          ))}
                        </ul>

                        {!isAdmin &&
                          isCurrent &&
                          plan.key !== "free" &&
                          !trialing &&
                          (
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-2 mt-auto">
                              {/* 결제 카드 변경 — 결제 실패 상태면 빨간 글씨로 */}
                              {subscription?.hasBillingKey && (
                                <button
                                  onClick={handleChangeCard}
                                  disabled={isChangingCard}
                                  className={`text-left typo-body-xs underline decoration-solid decoration-auto underline-offset-auto [text-underline-position:from-font] transition-colors disabled:opacity-60 ${
                                    subscription?.status === "past_due"
                                      ? "text-status-error"
                                      : "text-text-normal-normal hover:text-tx-strong"
                                  }`}
                                >
                                  결제 카드 변경
                                </button>
                              )}
                              {subscription?.cancelAtPeriodEnd ? (
                                <p className="typo-body-xs text-tx-assistive">
                                  {subscription?.nextBillingDate ?? "-"}까지 이용
                                  가능 · 해지 예약됨
                                </p>
                              ) : (
                                <button
                                  onClick={() => setShowCancelModal(true)}
                                  className="text-left typo-body-xs underline decoration-solid decoration-auto underline-offset-auto [text-underline-position:from-font] text-text-normal-normal transition-colors hover:text-status-error"
                                >
                                  구독 해지
                                </button>
                              )}
                            </div>
                          )}
                      </div>
                    );
                  })}
                </PlanScroller>

                {/* 크롬 확장 설치 안내 — 웹스토어 상세 페이지를 새 탭으로 연다 */}
                <div className="flex items-center justify-between gap-6 p-6 mt-6 rounded-2xl bg-surface-base">
                  <div className="flex flex-col min-w-0 gap-1">
                    <span className="typo-title-xs text-trend-rising-default">
                      출시 기념 무료 혜택
                    </span>
                    <p className="typo-title-lg text-text-normal-strong break-keep">
                      쇼핑몰에서 본 상품, 바로 분석해보세요
                    </p>
                    <p className="typo-body-sm text-text-normal-neutral break-keep">
                      FEDIT 크롬 확장을 설치하면 보고 있는 상품 페이지에서 바로
                      AI 분석 결과를 확인하고 내 보드에 저장할 수 있어요.
                    </p>
                  </div>
                  <a
                    href={CHROME_EXTENSION_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-[44px] shrink-0 items-center justify-center rounded-full bg-fill-primary-interaction-hover px-5 typo-title-sm text-white transition-colors hover:bg-black"
                  >
                    무료로 설치하기
                  </a>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* ── 회원 탈퇴 모달 ── */}
      {withdrawStep && (
        <div
          className="fixed inset-0 z-[300] flex items-center justify-center p-4"
          onClick={(e) => e.stopPropagation()}
        >
          <div
            className="absolute inset-0 bg-scrim"
            onClick={() => {
              if (withdrawStep !== "complete") setWithdrawStep(null);
            }}
          />

          {withdrawStep === "stats" && (
            <div className="border border-line-normal-alternative relative flex w-[420px] flex-col items-end gap-6 rounded-2xl bg-white p-6 shadow-[0_8px_32px_0_rgba(0,0,0,0.16)]">
              <div className="flex items-center justify-between w-full">
                <span className="typo-body-sm text-tx-alt">지난 3개월</span>
                <button
                  type="button"
                  onClick={() => setWithdrawStep(null)}
                  className="flex h-7 w-7 items-center justify-center gap-2.5 rounded-pill border border-line-alt bg-fill-bg p-1 hover:bg-fill-bg-strong"
                >
                  <img src={cancelIcon} alt="닫기" className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-col w-full gap-2">
                <h2 className="typo-title-lg break-keep text-tx-strong">
                  FEDIT와 함께한
                  <br />
                  당신의 패션 기획 아카이브
                </h2>
                <p className="typo-body-sm break-keep text-tx-alt">
                  떠나기 전에, 지금까지 발견한 스타일을 확인해보세요.
                </p>
              </div>

              <div className="flex items-center w-full rounded-xl bg-fill-bg-strong">
                {[
                  { value: "48", label: "저장한 아이템" },
                  { value: "12", label: "발견한 키워드" },
                  { value: "86%", label: "평균 매칭률" },
                ].map((stat, i) => (
                  <div key={stat.label} className="flex items-center flex-1">
                    {i > 0 && <div className="w-px h-8 bg-line-divider" />}
                    <div className="flex flex-col items-center flex-1 gap-1 px-2 py-5">
                      <span className="text-center typo-headline text-tx-strong">
                        {stat.value}
                      </span>
                      <span className="typo-body-xs text-tx-alt">
                        {stat.label}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between w-full">
                <button
                  onClick={() => setWithdrawStep("reason")}
                  className="typo-body-sm text-tx-default"
                >
                  탈퇴 계속하기
                </button>
                <BoxButton
                  onClick={() => setWithdrawStep(null)}
                  kind="primary" size="md"
                >
                  계정 유지하기
                </BoxButton>
              </div>
            </div>
          )}

          {withdrawStep === "reason" && (
            <div className="border border-line-normal-alternative relative flex w-[420px] flex-col items-end gap-6 rounded-2xl bg-white p-6 shadow-[0_8px_32px_0_rgba(0,0,0,0.16)]">
              <div className="flex items-center justify-between w-full">
                <h2 className="typo-title-lg text-tx-strong">
                  떠나시려는 이유를 알려주세요
                </h2>
                <button
                  type="button"
                  onClick={() => setWithdrawStep(null)}
                  className="flex h-7 w-7 items-center justify-center gap-2.5 rounded-pill border border-line-alt bg-fill-bg p-1 hover:bg-fill-bg-strong"
                >
                  <img src={cancelIcon} alt="닫기" className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-col w-full gap-4">
                <p className="typo-body-sm text-tx-neutral">
                  탈퇴하시는 주된 이유는 무엇인가요?
                </p>
                <div className="flex flex-col gap-3">
                  {[
                    ...(currentPlan === "free" ? [] : ["요금이 부담돼요"]),
                    "AI 추천·기획 결과가 기대에 못 미쳐요",
                    "원하는 브랜드·콘텐츠가 없어요",
                    "생각보다 자주 안 쓰게 돼요",
                    "잠시 쉬고 싶어요",
                  ].map((r) => (
                    <label
                      key={r}
                      className="flex items-center gap-3 cursor-pointer"
                      onClick={() => setWithdrawReason(r)}
                    >
                      <div
                        className={[
                          "flex h-[19px] w-[19px] flex-shrink-0 items-center justify-center rounded-full border-2",
                          withdrawReason === r
                            ? "border-tx-strong"
                            : "border-icon-alt",
                        ].join(" ")}
                      >
                        {withdrawReason === r && (
                          <div className="h-2.5 w-2.5 rounded-full bg-tx-strong" />
                        )}
                      </div>
                      <span className="typo-body-sm text-tx-neutral">
                        {r}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between w-full">
                <button
                  onClick={handleContinueAfterReason}
                  className="typo-body-sm text-tx-default"
                >
                  건너뛰기
                </button>
                <button
                  onClick={handleContinueAfterReason}
                  disabled={!withdrawReason || isWithdrawing}
                  className={[
                    "flex h-[34px] items-center justify-center gap-1.5 rounded-md px-2 py-1 typo-body-sm transition-colors",
                    withdrawReason
                      ? "bg-fill-primary text-tx-inverse"
                      : "cursor-not-allowed bg-[#F4F4F5] text-text-normal-assistive",
                  ].join(" ")}
                >
                  탈퇴 계속하기
                </button>
              </div>
            </div>
          )}

          {withdrawStep === "interview" && (
            <div className="border border-line-normal-alternative relative flex w-[420px] flex-col items-end gap-6 rounded-2xl bg-white p-6 shadow-[0_8px_32px_0_rgba(0,0,0,0.16)]">
              <div className="flex items-center justify-between w-full">
                <span className="typo-body-sm text-tx-alt">
                  화상 인터뷰 제안
                </span>
                <button
                  type="button"
                  onClick={() => setWithdrawStep(null)}
                  className="flex h-7 w-7 items-center justify-center gap-2.5 rounded-pill border border-line-alt bg-fill-bg p-1 hover:bg-fill-bg-strong"
                >
                  <img src={cancelIcon} alt="닫기" className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-col w-full gap-2">
                <h2 className="typo-title-lg break-keep text-tx-strong">
                  20분만 시간을
                  <br />
                  내주실 수 있나요?
                </h2>
                <p className="typo-body-sm break-keep text-tx-alt">
                  추천이 왜 안맞았는지 들려주세요. FEDIT를 더 정교하게 만드는 데
                  큰 힘이 돼요.
                </p>
              </div>

              {currentPlan !== "free" && currentPlan !== "enterprise" && (
                <div className="flex w-full flex-col gap-2 rounded-xl bg-[#EFFBF3] p-3">
                  <span className="typo-body-xs text-tx-alt">
                    인터뷰 참여 리워드
                  </span>
                  <p className="typo-title-md text-tx-strong">
                    최근 결제한 1개월권{" "}
                    <span className="text-status-warning">
                      {planDefs.find((p) => p.key === currentPlan)?.price}
                    </span>{" "}
                    페이백
                  </p>
                  <div className="flex items-center gap-1">
                    <Icon
                      icon="ph:info"
                      className="h-3.5 w-3.5 flex-shrink-0 text-tx-assistive"
                    />
                    <span className="typo-body-xs text-tx-alt">
                      인터뷰(20분)를 완료 후 1개월권 페이백이 진행됩니다.
                    </span>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between w-full">
                <button
                  onClick={finalizeWithdraw}
                  disabled={isWithdrawing}
                  className="typo-body-sm text-tx-default"
                >
                  괜찮아요, 탈퇴할게요
                </button>
                <button
                  onClick={handleOpenInterviewScheduler}
                  className="flex h-[34px] items-center justify-center gap-1.5 rounded-md bg-fill-primary px-2 py-1 typo-body-sm text-tx-inverse"
                >
                  인터뷰 일정 잡기
                </button>
              </div>
            </div>
          )}

          {withdrawStep === "interview-confirmed" && (
            <div className="border border-line-normal-alternative relative flex w-[420px] flex-col items-center gap-6 rounded-2xl bg-white p-6 shadow-[0_8px_32px_0_rgba(0,0,0,0.16)]">
              <div className="flex items-center justify-center rounded-full h-11 w-11 bg-fill-primary">
                <Icon icon="ph:check-bold" className="w-5 h-5 text-white" />
              </div>

              <div className="flex flex-col items-center gap-2 text-center">
                <h2 className="typo-title-lg text-tx-strong">
                  예약이 확정됐어요
                </h2>
                <p className="typo-body-sm text-tx-alt">
                  입력하신 메일로 참여 링크를 보내드렸어요.
                </p>
              </div>

              <div className="flex flex-col w-full gap-3 p-3 rounded-xl bg-fill-bg-strong">
                <div className="flex items-center justify-between">
                  <span className="typo-body-sm text-tx-alt">
                    입력하신 이메일
                  </span>
                  <span className="typo-body-sm text-tx-strong">
                    {userEmail}
                  </span>
                </div>
                <div className="w-full h-px bg-line-divider" />
                <p className="typo-body-xs break-keep text-tx-alt">
                  탈퇴하시면 인터뷰 일정은 그대로 유지되고, 인터뷰 후
                  환급됩니다.
                </p>
              </div>

              <BoxButton
                onClick={finalizeWithdraw}
                disabled={isWithdrawing}
                kind="primary" size="xl" className="w-full"
              >
                {isWithdrawing ? "탈퇴 처리 중..." : "탈퇴하기"}
              </BoxButton>
            </div>
          )}

          {withdrawStep === "complete" && (
            <div className="border border-line-normal-alternative relative flex w-[420px] flex-col items-start gap-6 rounded-2xl bg-white p-6 shadow-[0_8px_32px_0_rgba(0,0,0,0.16)]">
              <div className="flex flex-col gap-1">
                <span className="typo-body-sm text-tx-assistive">
                  탈퇴 완료
                </span>
                <h2 className="typo-title-lg text-tx-strong">
                  언제든 다시 돌아오세요
                </h2>
                <p className="typo-body-sm break-keep text-tx-neutral">
                  계정 탈퇴가 완료되었어요. 이용 데이터는 30일간 안전하게
                  보관되며, 30일 내 재구독 시, 그대로 복구됩니다.
                </p>
              </div>

              <button
                onClick={() => {
                  localStorage.clear();
                  resetUser();
                  window.location.href = "/login";
                }}
                className="flex h-[46px] w-full items-center justify-center gap-1 rounded-md bg-fill-primary typo-title-md text-tx-inverse"
              >
                확인했어요
              </button>
            </div>
          )}
        </div>
      )}

      {/* ── 구독 해지 모달 ── */}
      {showCancelModal && (
        <div
          className="fixed inset-0 z-[300] flex items-center justify-center p-4"
          onClick={(e) => e.stopPropagation()}
        >
          <div
            className="absolute inset-0 bg-scrim"
            onClick={() => !isCanceling && setShowCancelModal(false)}
          />
          <div className="relative w-full max-w-[380px] p-8 text-center bg-white border border-line-normal-alternative shadow-[0_0_30px_0_rgba(0,0,0,0.04)] rounded-2xl">
            <div className="flex items-center justify-center mx-auto mb-4 rounded-full w-14 h-14 bg-rising-bg">
              <Icon icon="ph:warning" className="w-7 h-7 text-status-error" />
            </div>
            <h2 className="mb-2 typo-title-xl text-tx-strong">
              구독을 해지하시겠어요?
            </h2>
            <p className="mb-8 typo-label-sm text-tx-alt">
              해지 시 다음 결제일부터 청구가 중단돼요.
            </p>
            <div className="flex gap-3">
              <BoxButton
                onClick={() => setShowCancelModal(false)}
                disabled={isCanceling}
                kind="secondary" size="xl" className="flex-1"
              >
                유지하기
              </BoxButton>
              <BoxButton kind="primary" size="xl" className="flex-1 !bg-[#FF4242] hover:!bg-[#E53B3B] disabled:opacity-60"
                onClick={handleCancelSubscription}
                disabled={isCanceling}>
                {isCanceling ? "해지 처리 중..." : "해지하기"}
              </BoxButton>
            </div>
          </div>
        </div>
      )}

      {/* ── 정기결제 동의 모달 (플랜 업그레이드 직전) ── */}
      {pendingPlan && (
        <div
          className="fixed inset-0 z-[300] flex items-center justify-center p-4"
          onClick={(e) => e.stopPropagation()}
        >
          <div
            className="absolute inset-0 bg-scrim"
            onClick={closePendingPlanModal}
          />
          <div className="relative w-full max-w-[440px] p-8 bg-white border border-line-normal-alternative shadow-[0_0_30px_0_rgba(0,0,0,0.04)] rounded-2xl">
            <h2 className="mb-2 typo-title-xl text-tx-strong">
              {pendingPlan === "enterprise"
                ? "Enterprise 1개월 이용권을 결제할게요"
                : `${planDefs.find((p) => p.key === pendingPlan)?.label} 요금제로 시작할게요`}
            </h2>
            <div className="mb-6">
              {pendingPlan === "enterprise" ? (
                <p className="typo-label-sm text-tx-alt">
                  {enterprisePassPrice}(VAT 포함)을 한 번 결제하고, 결제일부터
                  1개월 동안 이용할 수 있어요. 자동결제(정기결제)는 되지 않아요.
                  진행 전 아래 내용을 확인해주세요.
                </p>
              ) : isPromoDiscountActive && pendingPlan === promoPlan ? (
                <p className="typo-label-sm text-tx-alt">
                  첫 {promoRemainingMonths}개월 동안 월{" "}
                  {promoAmount?.toLocaleString("ko-KR")}원으로 정기결제가
                  시작됩니다. 진행 전 아래 내용을 확인해주세요.
                </p>
              ) : (
                <p className="typo-label-sm text-tx-alt">
                  {planDefs.find((p) => p.key === pendingPlan)?.price}
                  {planDefs.find((p) => p.key === pendingPlan)?.sub}에 정기결제가
                  시작됩니다. 진행 전 아래 내용을 확인해주세요.
                </p>
              )}
              {isPromoDiscountActive && pendingPlan === promoPlan && (
                <p className="mt-2 typo-label-xs text-tx-assistive">
                  혜택가로 첫 {promoRemainingMonths}개월은 월{" "}
                  {promoAmount?.toLocaleString("ko-KR")}원이 청구되고, 이후에는
                  월 {PLAN_DEFS.find((p) => p.key === pendingPlan)?.price}이
                  청구돼요.
                </p>
              )}
            </div>

            <label className="flex items-start gap-2 p-4 mb-6 cursor-pointer select-none bg-surface-base rounded-xl">
              <input
                type="checkbox"
                checked={agreedCancelTerms}
                onChange={(e) => setAgreedCancelTerms(e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-tx-neutral flex-shrink-0"
              />
              <span className="typo-label-sm text-tx-alt">
                {pendingPlan === "enterprise"
                  ? "1회 결제(자동결제 없음) 및 환불 정책을 확인했으며 이에 동의합니다."
                  : "정기결제(자동 결제) 및 해지 방법, 환불 정책을 확인했으며 이에 동의합니다."}{" "}
                <Link
                  to="/terms/cancellation"
                  onClick={(e) => e.stopPropagation()}
                  className="font-semibold underline text-tx-neutral hover:text-tx-strong"
                >
                  자세히 보기
                </Link>
              </span>
            </label>

            <div className="flex gap-3">
              <BoxButton kind="secondary" size="xl" className="flex-1"
                onClick={closePendingPlanModal}>
                취소
              </BoxButton>
              <BoxButton
                onClick={() => {
                  const plan = checkoutPlan;
                  closePendingPlanModal();
                  if (plan) handleSelectPlan(plan);
                }}
                disabled={!agreedCancelTerms || !!billingLoading}
                kind="primary" size="xl" className="flex-1"
              >
                {billingLoading ? "연결 중..." : "결제 진행하기"}
              </BoxButton>
            </div>
          </div>
        </div>
      )}

      <ChangePasswordModal
        isOpen={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
      />

      <InterestBrandModal
        isOpen={isBrandChangeModalOpen}
        mode="change"
        lockExistingPicks={brandModalIntent === "add"}
        onClose={() => setIsBrandChangeModalOpen(false)}
        onComplete={fetchBrandPicks}
      />
    </div>
  );
}

function ChatRow({
  conv,
  isActive,
  isEditing,
  editingTitle,
  setEditingTitle,
  onOpen,
  onStartEdit,
  onRename,
  onCancelEdit,
  onDelete,
}: {
  conv: {
    id: string;
    title: string;
    updatedAt: number;
    messages: { content: string }[];
  };
  isActive: boolean;
  isEditing: boolean;
  editingTitle: string;
  setEditingTitle: (v: string) => void;
  onOpen: () => void;
  onStartEdit: () => void;
  onRename: () => void;
  onCancelEdit: () => void;
  onDelete: () => void;
}) {
  const dateStr = formatConversationTime(conv.updatedAt);
  // ⋮ 메뉴(채팅 제목 수정하기 · 채팅 삭제하기) — 바깥을 누르면 닫는다
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menuOpen]);

  return (
    // 설정_채팅 목록(피그마 9743-55467) — 여백 12, 간격 24, 둥글기 8. 호버(또는 메뉴 열림) 시 바탕 rgba(11,14,15,0.05) + ⋮ 버튼
    <div
      className={`group relative flex h-[46px] items-center gap-6 rounded-md p-3 cursor-pointer transition-colors hover:bg-fill-normal-interaction-hover ${
        menuOpen ? "bg-fill-normal-interaction-hover" : isActive ? "bg-brand-subtle" : ""
      }`}
      onClick={() => {
        if (!isEditing) onOpen();
      }}
    >
      {/* 아이콘 22 + 제목(Title(sb)/small #3D3F41, 말줄임) — 간격 16 */}
      <div className="flex items-center flex-1 min-w-0 gap-4">
        <img src={chat22Icon} alt="" className="size-[22px] shrink-0" />
        {isEditing ? (
          <input
            autoFocus
            value={editingTitle}
            onChange={(e) => setEditingTitle(e.target.value)}
            onBlur={onRename}
            onKeyDown={(e) => {
              if (e.key === "Enter") onRename();
              if (e.key === "Escape") onCancelEdit();
            }}
            onClick={(e) => e.stopPropagation()}
            className="flex-1 min-w-0 typo-title-sm text-tx-strong outline-none border-b border-[#3E7EFF] bg-transparent pb-0.5"
          />
        ) : (
          <p className="flex-1 min-w-0 truncate typo-title-sm text-text-normal-neutral">{conv.title}</p>
        )}
      </div>
      {/* 날짜 — Body(md)/xsmall #A1A3A5 */}
      <span className="shrink-0 typo-body-xs text-text-normal-assistive">{dateStr}</span>
      {/* ⋮ — Icon Button tertiary·circle·sm 28(아이콘 20). 호버·메뉴 열림일 때만 보인다(메뉴 열림 = 누름 0.08) */}
      <div
        ref={menuRef}
        className={`relative shrink-0 ${menuOpen ? "block" : "hidden group-hover:block"}`}
        onClick={(e) => e.stopPropagation()}
      >
        <IconButton
          icon={kebab20Icon}
          label="채팅 메뉴"
          size="sm"
          pressed={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
        />
        {menuOpen && (
          // dropdown modal — 흰 바탕·1px #E4E4E4·둥글기 12·여백 8, 그림자 0 8 32 16%. 항목 높이 36·여백 8·간격 12, Body(md)/small
          <div className="absolute right-0 top-full z-20 mt-1 flex w-[250px] flex-col rounded-lg border border-line-normal-alternative bg-white p-2 shadow-[0_8px_32px_0_rgba(0,0,0,0.16)]">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onStartEdit();
              }}
              className="flex h-9 w-full items-center gap-3 rounded-md p-2 text-left typo-body-sm text-text-normal-normal hover:bg-fill-normal-interaction-hover"
            >
              <img src={edit20Icon} alt="" className="size-5 shrink-0" />
              채팅 제목 수정하기
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onDelete();
              }}
              className="flex h-9 w-full items-center gap-3 rounded-md p-2 text-left typo-body-sm text-trend-rising-default hover:bg-fill-normal-interaction-hover"
            >
              <img src={delete20RedIcon} alt="" className="size-5 shrink-0" />
              채팅 삭제하기
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
