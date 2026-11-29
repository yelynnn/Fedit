import { useState } from "react";
import { Icon } from "@iconify/react";
import { useTypeStore } from "@/stores/TypeStore";
import naverIcon from "@/assets/brand/naverIcon.png";
import musinsaIcon from "@/assets/brand/musinsaIcon.png";
import wconceptIcon from "@/assets/brand/wconceptIcon.png";
import icon4910 from "@/assets/brand/4910.png";
import pinterestIcon from "@/assets/brand/pinterestIcon.png";
import MonthModal from "./modal/MonthModal";
import infoFilledIcon from "@/assets/etc/info_filled.svg";
import upIcon from "@/assets/etc/upIcon.svg";
import downIcon from "@/assets/etc/downIcon.svg";
import updownIcon from "@/assets/etc/updown.svg";
import {
  useSubscriptionStore,
  getEffectivePlan,
  isLockedPlan,
} from "@/stores/SubscriptionStore";
import { useUIStore } from "@/stores/UIStore";

// 잠금 상태(무료체험 미시작/만료)에서는 순위 4위까지만 보여주고 그 아래는 블러 처리한다.
const LOCK_VISIBLE_RANK = 4;

// 플랫폼 아이콘은 백엔드가 응답에 실어 보내는 sourceName(요청 종류에 따라
// 문구가 달라질 수 있는 표시용 텍스트)이 아니라, 우리가 요청할 때 쓴
// platformKey(naver/musinsa/wconcept, 성별 접미사는 떼고 비교)로 고정
// 매칭한다 — sourceName 텍스트가 기대와 다르면 아이콘이 깨져 보이므로
// title 기반 매칭은 platformKey가 없을 때의 대비용으로만 남겨둔다.
function getImageByPlatform(platformKey: string | undefined, title: string) {
  const key = platformKey?.replace(/_male$/, "");
  switch (key) {
    case "naver":
      return naverIcon;
    case "musinsa":
      return musinsaIcon;
    case "wconcept":
      return wconceptIcon;
    case "4910":
      return icon4910;
    case "pinterest":
      return pinterestIcon;
  }
  switch (title) {
    case "네이버":
      return naverIcon;
    case "무신사":
    case "무신사 키즈":
      return musinsaIcon;
    case "W컨셉":
      return wconceptIcon;
    case "핀터레스트":
      return pinterestIcon;
    default:
      return "";
  }
}

interface CategoryBlock {
  category: string;
  rankings: { idx: number; keyword: string; status: number }[];
}

interface BrandBoxProps {
  title: string;
  platformKey?: string;
  dateType?: string;
  dateList?: string[];
  categories?: CategoryBlock[];
  keywords?: { idx: number; keyword: string; status: number }[];
  crawledDate?: string | null;
}

function NewMainKeywordBox({
  title,
  platformKey,
  dateType,
  dateList = [],
  categories = [],
}: BrandBoxProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { selectedMonth, setSelectedMonth } = useTypeStore();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [showNaverInfo, setShowNaverInfo] = useState(false);

  const handleShowNaverInfo = () => {
    setShowNaverInfo(true);
    setTimeout(() => setShowNaverInfo(false), 3000);
  };
  const [selectedCategory, setSelectedCategory] = useState(
    categories[0]?.category ?? "",
  );

  const subscription = useSubscriptionStore((s) => s.subscription);
  const subscriptionLoaded = useSubscriptionStore((s) => s.loaded);
  const openSettingsModal = useUIStore((s) => s.openSettingsModal);
  const isLocked =
    subscriptionLoaded && isLockedPlan(getEffectivePlan(subscription));

  const isMonthly = dateType === "monthly";
  const currentCategory =
    categories.find((c) => c.category === selectedCategory) || categories[0];
  const rankings = currentCategory?.rankings || [];

  const formatMonth = (val: string) => {
    const [year, month] = val.split("-");
    return `${year}년 ${parseInt(month)}월`;
  };

  const chunkedRankings = isMonthly
    ? Array.from({ length: 3 }, (_, i) => rankings.slice(i * 10, i * 10 + 10))
    : [rankings.slice(0, 10)];

  return (
    <section
      className={`${
        isMonthly
          ? "w-[880px]"
          : "w-full min-w-0"
      } box-border`}
    >
      <header className="flex items-center justify-between px-1 pb-3">
        <div className="relative flex items-center">
          <div className="flex items-center gap-3">
            <img
              src={getImageByPlatform(platformKey, title)}
              alt={title}
              // 4910 로고는 다른 플랫폼 아이콘(정사각형)과 달리 가로로 긴
              // 와이드형이라, 같은 정사각형 박스에 넣으면 object-contain이
              // 세로를 반토막 내서 유독 작아 보인다. 원본 비율(2:1)에 맞는
              // 박스를 따로 줘서 다른 아이콘과 높이를 맞춘다.
              className={`object-contain h-6 ${
                platformKey?.replace(/_male$/, "") === "4910"
                  ? "w-12 rounded-md"
                  : "w-6"
              }`}
            />
            <h3 className="text-base font-semibold leading-6">
              {title} 키워드
            </h3>
          </div>
          {title === "네이버" && (
            <>
              <button
                type="button"
                onClick={handleShowNaverInfo}
                className="flex items-center justify-center flex-shrink-0 w-5 h-5 ml-2"
              >
                <img src={infoFilledIcon} alt="안내" className="w-5 h-5" />
              </button>
              {showNaverInfo && (
                <>
                  <div
                    className="absolute z-50 w-3 h-2 overflow-hidden"
                    style={{ left: 135, top: 19 }}
                  >
                    <div className="absolute left-1/2 top-1 h-2.5 w-2.5 -translate-x-1/2 rotate-45 bg-[rgba(0,0,0,0.75)]" />
                  </div>
                  <div
                    className="absolute z-50 flex flex-col items-center justify-center gap-2.5 rounded-lg bg-[rgba(0,0,0,0.75)] px-2 py-1 shadow-[0_4px_16px_0_rgba(0,0,0,0.10)]"
                    style={{ left: 8, top: 27 }}
                  >
                    <span className="text-center type-body-xsmall whitespace-nowrap text-tx-inverse">
                      네이버는 상승률을 제공하지 않아 키워드만 표시돼요
                    </span>
                  </div>
                </>
              )}
            </>
          )}
        </div>

        {isMonthly && (
          <div className="flex items-center gap-3">
            <p className="text-sm font-semibold text-tx-neutral">
              {title} 월간 랭킹
            </p>
            <div
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-1 cursor-pointer select-none"
            >
              <span className="text-base font-semibold text-tx-neutral">
                {formatMonth(selectedMonth)}
              </span>
              <Icon
                icon="mingcute:down-fill"
                className="w-4 h-4 text-tx-neutral"
              />
            </div>
            <MonthModal
              isOpen={isModalOpen}
              onClose={() => setIsModalOpen(false)}
              onSelect={(value) => setSelectedMonth(value)}
              dateList={dateList}
            />
          </div>
        )}
      </header>

      <div className={`bg-fill-bg-strong ${isMonthly ? "rounded-xl pt-4 pb-2" : "rounded-lg p-3"}`}>
        {isMonthly && (
          <div className="flex items-center w-full gap-6 px-5 pt-2 mb-5 border-b border-line-alt">
            {categories.map((cat) => (
              <button
                key={cat.category}
                onClick={() => setSelectedCategory(cat.category)}
                className={`relative pb-2 text-base font-semibold transition-colors duration-200 
                ${
                  selectedCategory === cat.category
                    ? "text-tx-alt after:content-[''] after:absolute after:left-0 after:bottom-0 after:w-full after:h-[2px] after:bg-[#56585A]"
                    : "text-tx-alt"
                }`}
              >
                {cat.category}
              </button>
            ))}
          </div>
        )}

        {/* 키즈(잠금) 탭 전용 배너 — 어덜트/키즈 → 여성/남성 토글로 바뀌면서
            잠시 주석 처리. 남성 탭이 나중에 별도 데이터를 받게 되면 그때 이
            자리에 맞는 배너로 다시 쓸 수 있다. */}
        {/* {audienceType === "kids" && !isMonthly && (
          <div className="flex items-center justify-center w-full gap-6 py-3 mb-5 text-sm font-semibold border-b text-tx-neutral border-line-alt">
            출산육아 / 키즈 키워드
          </div>
        )} */}

        <div
          className={`flex ${isMonthly ? "px-5 flex-row gap-5 justify-between" : "flex-col"}`}
        >
          {chunkedRankings.map((column, colIdx) => {
            const visibleItems = isLocked
              ? column.filter((item) => item.idx <= LOCK_VISIBLE_RANK)
              : column;
            const hiddenItems = isLocked
              ? column.filter((item) => item.idx > LOCK_VISIBLE_RANK)
              : [];

            const renderItem = (item: (typeof column)[number]) => {
              const match = item.keyword.match(/^\[(.*?)\]\s*(.*)$/);
              const brand = match ? match[1] : "";
              const keywordText = match ? match[2] : item.keyword;

              return (
                <div
                  key={item.idx}
                  onMouseEnter={() => setHoveredIdx(item.idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className={`relative flex items-center justify-center rounded-lg ${isMonthly ? "px-2 h-14 mb-1" : "py-2"}`}
                >
                  {isMonthly && hoveredIdx === item.idx && (
                    <div className="absolute left-full top-1/2 -translate-y-1/2 ml-3 bg-fill-primary text-white px-3 py-[6px] rounded-lg shadow-lg min-w-max max-w-50 whitespace-normal break-words z-50">
                      <span className="text-sm leading-5">{keywordText}</span>
                      <div className="absolute left-[-6px] top-1/2 -translate-y-1/2 w-0 h-0 border-t-6 border-b-6 border-r-6 border-t-transparent border-b-transparent border-r-[#2E2E2E]"></div>
                    </div>
                  )}
                  <div className="flex items-center w-full gap-4">
                    <span
                      className={`w-6 shrink-0 text-center text-base font-semibold leading-[1.5] tracking-[-0.08px] ${item.idx <= 3 ? "text-data-blue" : "text-tx-alt"}`}
                    >
                      {item.idx}
                    </span>
                    <div className="flex flex-col w-full min-w-0">
                      {brand && (
                        <span className="text-sm text-tx-alt font-semibold mb-[2px]">
                          {brand}
                        </span>
                      )}
                      <span className="truncate text-sm font-medium leading-[1.43] tracking-[-0.07px] text-tx-default">
                        {keywordText}
                      </span>
                    </div>
                  </div>
                  <div className="pl-2">
                    {item.status === 1 && (
                      <img src={upIcon} alt="상승" className="h-6 w-6" />
                    )}
                    {item.status === -1 && (
                      <img src={downIcon} alt="하락" className="h-6 w-6" />
                    )}
                    {item.status === 0 && title !== "네이버" && (
                      <img src={updownIcon} alt="유지" className="h-6 w-6" />
                    )}
                  </div>
                </div>
              );
            };

            return (
              <div key={colIdx} className="flex flex-col w-full ">
                {visibleItems.map(renderItem)}
                {hiddenItems.length > 0 && (
                  <div className="relative">
                    <div
                      className="pointer-events-none select-none"
                      style={{ opacity: 0.5, filter: "blur(3px)" }}
                    >
                      {hiddenItems.map(renderItem)}
                    </div>
                    <button
                      type="button"
                      onClick={() => openSettingsModal("구독")}
                      className="type-title-small absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-pill text-tx-inverse"
                      style={{
                        display: "flex",
                        padding: "8px 12px",
                        alignItems: "center",
                        gap: 8,
                        background: "#111214",
                        boxShadow: "0 6px 18px 0 rgba(0, 0, 0, 0.22)",
                      }}
                    >
                      <Icon icon="ph:lock-simple-fill" className="w-[15px] h-[15px]" />
                      전체 순위 보기
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default NewMainKeywordBox;
