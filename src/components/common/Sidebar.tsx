import { useEffect, useRef, useState } from "react";
import { Icon } from "@iconify/react";
import { useFilterStore } from "@/stores/FilterStore";
import { useUIStore } from "@/stores/UIStore";
import { AGENT_TAB, useChatStore } from "@/stores/ChatStore";
import profileSparkleIcon from "@/assets/etc/profileSparkleIcon.svg";
import profileAccountIcon from "@/assets/etc/profileAccountIcon.svg";
import profileSettingIcon from "@/assets/etc/profileSettingIcon.svg";
import profileHelpIcon from "@/assets/etc/profileHelpIcon.svg";
import profileLogoutIcon from "@/assets/etc/profileLogoutIcon.svg";

// 프로필 메뉴 줄(피그마 Dropdown menu) — 호버 rgba(11,14,15,0.05), 누름 0.08
const PROFILE_ROW =
  "flex items-center w-full h-9 gap-3 p-2 rounded-md text-left typo-body-sm text-text-normal-normal transition-colors hover:bg-fill-normal-interaction-hover active:bg-fill-normal-interaction-pressed";
import { useFeatureReleased } from "@/lib/features";
import { tabLabel } from "@/lib/tenant";
import { useUserStore } from "@/stores/UserStore";
import { resetUser } from "@/lib/analytics";
import { PostLogout } from "@/apis/AuthAPI";
import feditLogo from "@/assets/logo/feditLogo.svg";
import snbLogoButton from "@/assets/logo/SNB_Logo button.svg";
import profileIcon from "@/assets/etc/profileIcon.svg";
import foldIcon from "@/assets/etc/fonldIcon.svg";
import dashboardIcon from "@/assets/etc/dashboardIcon.svg";
import analysisIcon from "@/assets/etc/analysisIcon.svg";
import colorIcon from "@/assets/etc/colorIcon.svg";
import categoryIcon from "@/assets/etc/categoryIcon.svg";
import runwayIcon from "@/assets/etc/runwayIcon.svg";

const TABS_CONFIG: {
  label: string;
  // 사이드바를 접었을 때 아이콘 아래에 쓰는 짧은 이름(없으면 label)
  shortLabel?: string;
  icon?: string;
  iconify?: string;
  iconClassName?: string;
}[] = [
  { label: "실시간 랭킹", icon: dashboardIcon },
  // 플랫폼 잡화(가방·신발·액세서리) 판매 랭킹 트렌드(GET /commerce-trend)
  {
    label: "잡화 트렌드",
    iconify: "ph:handbag-fill",
    iconClassName: "text-text-normal-neutral",
  },
  { label: "상품 분석", icon: analysisIcon },
  // 고객사 맞춤 메뉴(lib/tenant.ts TENANT_ONLY_TABS) — 기본 FEDIT에서는 안 보인다
  {
    label: "콘텐츠 모니터링",
    shortLabel: "콘텐츠",
    iconify: "ph:play-circle-fill",
    iconClassName: "text-text-normal-neutral",
  },
  { label: "색상 분석", icon: colorIcon },
  { label: "유형 분석", icon: categoryIcon },
  { label: "패션쇼 분석", icon: runwayIcon },
  // 리뷰 기반 고객 분석 — 출시 전엔 betaPaths("/customer-analysis")로 관리자만 본다
  {
    label: "고객 분석",
    iconify: "ph:users-three-fill",
    iconClassName: "text-text-normal-neutral",
  },
  // 계정별 맞춤 리포트(월 1회) — 받은 리포트가 없으면 예시 리포트를 보여 준다(lib/reports.ts)
  // 전체화면 FEDI 챗봇(AgentPage)
  { label: AGENT_TAB, iconify: "ph:sparkle-fill" },
];

// SNB 자동 접힘 기준 — 화면(뷰포트) 폭 1440 미만
const NARROW_QUERY = "(max-width: 1439.98px)";

export default function Sidebar() {
  const { selectedTab, setSelectedTab } = useFilterStore((s) => s);
  const { openSettingsModal, sidebarCollapseOverride } = useUIStore();

  const [storedCollapsed, setStoredCollapsed] = useState(
    () => localStorage.getItem("sidebar-collapsed") === "true",
  );
  // 상품 분석은 칸이 많아 들어가면 자동으로 접는다. 거기서 직접 펼친 건 상품 분석에
  // 있는 동안만 유지하고, 다른 메뉴로 가면 저장해 둔 원래 상태로 돌아간다.
  // FEDI Agent 전체화면도 피그마(9328-117396)처럼 아이콘 레일로 접어서 연다
  const isAnalysis = selectedTab === "상품 분석" || selectedTab === AGENT_TAB;
  const [analysisExpanded, setAnalysisExpanded] = useState(false);
  const [prevTab, setPrevTab] = useState(selectedTab);
  if (prevTab !== selectedTab) {
    setPrevTab(selectedTab);
    setAnalysisExpanded(false);
  }
  // 화면 폭 1440 미만이면 자동으로 접는다(1440에서 펼치면 콘텐츠가 1220로 1200 화면 최대 폭+여백보다 좁아짐).
  // 좁은 화면에서 직접 펼친 건 그 상태에서만 유지하고, 1440 이상으로 넓어지면 저장된 원래 상태로 돌아간다.
  const [isNarrow, setIsNarrow] = useState(() => window.matchMedia(NARROW_QUERY).matches);
  const [narrowExpanded, setNarrowExpanded] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(NARROW_QUERY);
    const onChange = () => {
      setIsNarrow(mq.matches);
      setNarrowExpanded(false);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  const isCollapsed =
    sidebarCollapseOverride ??
    (isAnalysis ? !analysisExpanded : isNarrow ? !narrowExpanded : storedCollapsed);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const profileButtonRef = useRef<HTMLButtonElement>(null);
  const [popupPos, setPopupPos] = useState({ bottom: 0, left: 0 });

  const { name, email, admin, fetchMe } = useUserStore((s) => s);
  // 미공개 기능(betaPaths)의 메뉴는 관리자가 아니면 숨긴다
  const isReleased = useFeatureReleased();
  const userName = name || "사용자명";
  const userEmail = email;

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  const toggleCollapsed = (value: boolean) => {
    if (isAnalysis) {
      setAnalysisExpanded(!value);
      return;
    }
    if (isNarrow) {
      setNarrowExpanded(!value);
      return;
    }
    setStoredCollapsed(value);
    localStorage.setItem("sidebar-collapsed", String(value));
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(e.target as Node)
      ) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    // 서버에도 알려야 이 접속이 바로 풀려 다른 곳에서 로그인할 수 있다(동시접속 차단).
    try {
      await PostLogout();
    } catch {
      // 서버 로그아웃 실패와 무관하게 로컬 세션은 정리한다.
    }
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("userName");
    localStorage.removeItem("userEmail");
    useUserStore.getState().reset();
    resetUser();
    window.location.href = "/login";
  };

  const handleProfileButtonClick = () => {
    if (profileButtonRef.current) {
      const rect = profileButtonRef.current.getBoundingClientRect();
      setPopupPos({
        bottom: window.innerHeight - rect.top + 8,
        left: rect.left,
      });
    }
    setProfileOpen((prev) => !prev);
  };

  return (
    <aside
      data-tour="app-sidebar"
      className={`h-screen bg-white border-r border-line-divider flex flex-col transition-[width] duration-200 ease-out
        flex-shrink-0 z-40 ${isCollapsed ? "w-[72px]" : "w-55"}`}
    >
      {/* 로고 영역 */}
      <div
        className={`flex items-center px-5 pt-3 pb-4 flex-shrink-0 ${isCollapsed ? "flex-col gap-2" : "justify-between"}`}
      >
        {!isCollapsed ? (
          <>
            <img src={feditLogo} alt="fedit logo" className="h-[22px]" />
            <button
              onClick={() => toggleCollapsed(true)}
              className="p-1 transition-colors rounded-lg hover:bg-surface-base active:bg-line-divider"
            >
              <img src={foldIcon} alt="사이드바 접기" className="w-6 h-6" />
            </button>
          </>
        ) : (
          <div
            // SNB Logo button(피그마 6940-38381) — 36px, 둥글기 8, 흰 바탕 + 1px #E4E4E4는 로고 SVG에 들어 있다.
            // 감싼 칸에 테두리를 또 두면(둥글기 16) 뒤에 선이 겹쳐 보여서, 호버로 로고를 숨길 때만 같은 테두리를 안쪽 링으로 그린다
            className="relative flex items-center justify-center flex-shrink-0 w-9 h-9 rounded-md cursor-pointer group hover:bg-white hover:ring-1 hover:ring-inset hover:ring-line-alt"
            onClick={() => toggleCollapsed(false)}
          >
            <img
              src={snbLogoButton}
              alt="Fedit"
              className="absolute inset-0 w-9 h-9 transition-opacity duration-150 group-hover:opacity-0"
            />
            <img
              src={foldIcon}
              alt="사이드바 펼치기"
              className="absolute w-6 h-6 opacity-0 transition-opacity duration-150 group-hover:opacity-100"
            />
          </div>
        )}
      </div>

      {/* 탭 네비게이션 */}
      <nav
        className={`px-2 flex-shrink-0 ${isCollapsed ? "space-y-4" : ""}`}
      >
        {TABS_CONFIG.filter((tab) => isReleased(tab.label)).map((tab) => {
          const active = selectedTab === tab.label;
          const stateClasses = active
            ? "bg-brand-subtle hover:bg-brand-subtle-hover"
            : "hover:bg-fill-normal-interaction-hover active:bg-fill-normal-interaction-pressed";
          return (
            <button
              key={tab.label}
              onClick={() => {
                // 챗봇은 최근 대화면 이어서, 오래됐으면 새 대화로 연다
                if (tab.label === AGENT_TAB) useChatStore.getState().resumeOrStartConversation();
                setSelectedTab(tab.label);
              }}
              className={`w-full flex transition-colors duration-150
          ${
            isCollapsed
              ? "flex-col items-center justify-center"
              : `flex-row items-center h-10 p-2 gap-3 rounded-lg self-stretch ${stateClasses}`
          }
        `}
            >
              <div
                className={`flex items-center justify-center transition-colors
    ${
      isCollapsed
        ? `w-10 h-10 rounded-lg ${stateClasses} ${active ? "text-tx-strong" : "text-icon-alt"}`
        : `${active ? "text-tx-strong" : "text-icon-alt"}`
    }
  `}
              >
                {tab.iconify ? (
                  <Icon
                    icon={tab.iconify}
                    className={`w-[18px] h-[18px] ${tab.iconClassName ?? "text-[#111]"}`}
                  />
                ) : (
                  <img
                    src={tab.icon}
                    alt={tabLabel(tab.label)}
                    className="w-[18px] h-[18px]"
                  />
                )}
              </div>

              <span
                className={`whitespace-nowrap transition-opacity duration-150
          ${isCollapsed ? "typo-body-xs text-tx-neutral mt-1" : "typo-body-sm text-tx-default"}
          ${active ? "text-tx-strong" : ""}
        `}
              >
                {isCollapsed ? (tab.shortLabel ?? tabLabel(tab.label)) : tabLabel(tab.label)}
              </span>
            </button>
          );
        })}
      </nav>

      <div className="flex-1" />

      {/* 가이드 / 의견보내기 — 펼쳐진 상태에서만 표시 */}
      {!isCollapsed && (
        <div className="flex-shrink-0 px-2 pb-2">
          <div className="flex items-center rounded-lg bg-fill-normal-strong overflow-hidden">
            <button
              onClick={() => openSettingsModal("사용가이드")}
              className="flex-1 py-3 text-center typo-title-xs text-text-normal-alternative hover:text-tx-default transition-colors"
            >
              가이드
            </button>
            <div className="flex-shrink-0 w-px h-4 bg-line-divider" />
            <button
              onClick={() => openSettingsModal("FAQ")}
              className="flex-1 py-3 text-center typo-title-xs text-text-normal-alternative hover:text-tx-default transition-colors"
            >
              의견보내기
            </button>
          </div>
        </div>
      )}

      {/* 프로필 버튼 */}
      <div ref={profileRef} className="flex-shrink-0">
        <div className="p-2">
          <button
            ref={profileButtonRef}
            onClick={handleProfileButtonClick}
            className={`w-full flex items-center gap-2 rounded-xl transition-colors
              ${profileOpen ? "bg-surface-base" : "hover:bg-surface-base"}
              ${isCollapsed ? "justify-center py-2" : "px-2 py-2"}`}
          >
            <img
              src={profileIcon}
              alt=""
              className="flex-shrink-0"
              style={{ width: 34, height: 34, aspectRatio: "1/1" }}
            />
            {!isCollapsed && (
              <div className="flex-1 min-w-0 text-left">
                <p className="truncate typo-body-sm text-tx-neutral">
                  {userName}
                </p>
                <p className="truncate typo-body-xs text-tx-assistive">
                  {userEmail}
                </p>
              </div>
            )}
          </button>
        </div>

        {profileOpen && (
          // 피그마 Profile Modal(6950-39179): 흰 바탕·1px #E4E4E4·둥글기 12px·여백 8px·간격 8px
          <div
            className="fixed z-[100] flex flex-col items-center gap-2 p-2 bg-white border border-line-normal-alternative rounded-lg [filter:drop-shadow(0_8px_16px_rgba(0,0,0,0.16))]"
            style={{ width: 250, bottom: popupPos.bottom, left: popupPos.left }}
          >
            {/* 유저 정보 — 여백 8px, 간격 8px. 30px 동그라미(#FF7B2E, 첫 글자 14px·500 흰색) */}
            <div className="flex items-center w-full gap-2 p-2 rounded-md">
              <span className="flex items-center justify-center rounded-full size-[30px] shrink-0 bg-[#FF7B2E] typo-body-sm text-white">
                {(userName || userEmail || "U").trim().slice(0, 1).toUpperCase()}
              </span>
              <div className="flex flex-col flex-1 min-w-0 gap-[2px]">
                <p className="truncate typo-body-sm text-text-normal-neutral">
                  {userName}
                </p>
                <p className="truncate typo-body-xs text-text-normal-assistive">
                  {userEmail}
                </p>
              </div>
            </div>

            <div className="w-full h-px bg-fill-normal-interaction-inactive" />

            {/* Dropdown menu — 높이 36px, 여백 8px, 간격 12px, 둥글기 8px, 20px 아이콘 + 14px·500 #242628 */}
            <div className="flex flex-col w-full">
              {/* 관리자는 요금제와 무관하게 모든 기능을 써서 업그레이드 유도를 숨긴다 */}
              {!admin && (
                <button
                  type="button"
                  onClick={() => {
                    openSettingsModal("구독");
                    setProfileOpen(false);
                  }}
                  className={PROFILE_ROW}
                >
                  <img src={profileSparkleIcon} alt="" className="size-5 shrink-0" />
                  요금제 업그레이드
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  openSettingsModal("내정보");
                  setProfileOpen(false);
                }}
                className={PROFILE_ROW}
              >
                <img src={profileAccountIcon} alt="" className="size-5 shrink-0" />
                프로필
              </button>
              <button
                type="button"
                onClick={() => {
                  openSettingsModal("내정보");
                  setProfileOpen(false);
                }}
                className={PROFILE_ROW}
              >
                <img src={profileSettingIcon} alt="" className="size-5 shrink-0" />
                설정
              </button>
            </div>

            <div className="w-full h-px bg-fill-normal-interaction-inactive" />

            <div className="flex flex-col w-full">
              <button
                type="button"
                onClick={() => {
                  openSettingsModal("사용가이드");
                  setProfileOpen(false);
                }}
                className={PROFILE_ROW}
              >
                <img src={profileHelpIcon} alt="" className="size-5 shrink-0" />
                도움말
              </button>
              <button type="button" onClick={handleLogout} className={PROFILE_ROW}>
                <img src={profileLogoutIcon} alt="" className="size-5 shrink-0" />
                로그아웃
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
