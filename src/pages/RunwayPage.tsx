import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import RunwayContainer from "@/components/runway/RunwayContainer";
import RunwayBox from "@/components/runway/RunwayBox";
import FeedbackModal from "@/components/product/FeedbackModal";
import { Icon } from "@iconify/react";
import { GetFashionShow } from "@/apis/RunwayAPI";
import { PostJudge } from "@/apis/AnalysisAPI";
import QuestionTooltip from "@/components/common/QuestionTooltip";
import { RUNWAY_SEASONS, useRunwaySeasonStore } from "@/lib/runwaySeasons";



// 시즌 목록·선택은 헤더(NewHeader)의 "시즌 선택"으로 옮겼다 — 여기서는 URL ?season= 과 기본 시즌만 정한다
const SEASONS = RUNWAY_SEASONS;

function RunwayPage() {
  const [searchParams] = useSearchParams();
  const requestedSeason = searchParams.get("season");
  // 시즌을 고르지 않았을 때 보여줄 시즌 — 최신 시즌에 데이터가 없으면(404) 다음 시즌으로 내려간다
  const [fallbackIndex, setFallbackIndex] = useState(0);
  const seasonValue = requestedSeason ?? SEASONS[Math.min(fallbackIndex, SEASONS.length - 1)].value;
  // 헤더의 시즌 선택이 지금 보이는 시즌을 표시하도록 알려 준다
  const setCurrentSeason = useRunwaySeasonStore((s) => s.setCurrent);
  useEffect(() => {
    setCurrentSeason(seasonValue);
    return () => setCurrentSeason(null);
  }, [seasonValue, setCurrentSeason]);
  const [overall, setOverall] = useState<any>(null);
  const [brands, setBrands] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const storageKey = `runway-feedback-${seasonValue}`;
  const [feedback, setFeedback] = useState<"none" | "like" | "dislike">(() => {
    const stored = localStorage.getItem(storageKey);
    return (stored as "none" | "like" | "dislike") || "none";
  });
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(`runway-feedback-${seasonValue}`);
    setFeedback((stored as "none" | "like" | "dislike") || "none");
  }, [seasonValue]);

  const saveFeedback = (value: "none" | "like" | "dislike") => {
    setFeedback(value);
    if (value === "none") localStorage.removeItem(`runway-feedback-${seasonValue}`);
    else localStorage.setItem(`runway-feedback-${seasonValue}`, value);
  };

  const handleLike = () => {
    const next = feedback === "like" ? "none" : "like";
    saveFeedback(next);
    if (next === "like") {
      PostJudge({ itemcode: seasonValue, column: "runway", judge: 1, feedback: null }).catch(() => {});
    }
  };

  const handleDislike = () => {
    if (feedback === "dislike") saveFeedback("none");
    else setIsModalOpen(true);
  };

  const handleModalSubmit = (selectedFeedback: string[]) => {
    saveFeedback("dislike");
    PostJudge({ itemcode: seasonValue, column: "runway", judge: -1, feedback: selectedFeedback }).catch(() => {});
  };


  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await GetFashionShow(seasonValue);
        const results = data.results;

        const overallResult = results.find((r) => r.brand === "all");
        const brandResults = results.filter((r) => r.brand !== "all");

        setOverall(overallResult ?? null);
        setBrands(
          brandResults.map((b) => ({
            ...b,
            id: b.brand.toLowerCase(),
            name: b.brand,
            description: b.insight,
          }))
        );
      } catch (err: any) {
        const notReady = err?.response?.status === 404;
        if (notReady && !requestedSeason && fallbackIndex < SEASONS.length - 1) {
          setFallbackIndex((i) => i + 1);   // 기본 진입: 데이터 있는 이전 시즌으로
          return;
        }
        const label = SEASONS.find((s) => s.value === seasonValue)?.label ?? seasonValue;
        setError(notReady ? `${label} 패션쇼 분석은 준비 중이에요. 곧 업데이트될 예정이에요.` : "데이터를 불러오는 데 실패했습니다.");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [seasonValue]);

  return (
    <div className="relative">
      <div className="mb-2">
        <div className="flex items-center gap-3">
          {/* 피그마 5908-75194 텍스트 — 제목 Display 28px·600 #0B0E0F / 부제 16px·600 #3D3F41 */}
          <h1 className="text-[28px] font-semibold leading-[1.36] tracking-[-0.616px] text-[#0B0E0F]">
            Fashion Week Runway Analysis
          </h1>
          <QuestionTooltip
            label="패션쇼 분석"
            infoText="패션 트렌드의 시작점인 시즌별 주요 패션쇼 분석을 통해 앞으로 다가올 트렌드를 미리 예측하고 상품 기획에 반영해 보세요."
          />
        </div>
        <div className="flex items-center gap-3 mt-2">
          <p className="text-[16px] font-semibold leading-[1.5] tracking-[-0.08px] text-[#3D3F41]">
            주요 브랜드 런웨이 비교 분석 & 시즌 트렌드 인사이트
          </p>
          <div className="flex gap-2">
            <button
              onClick={handleLike}
              className={`flex items-center transition-colors ${feedback === "like" ? "text-tx-alt" : "text-gray-300 hover:text-gray-500"}`}
            >
              <Icon icon={feedback === "like" ? "ph:thumbs-up-fill" : "ph:thumbs-up"} className="w-5 h-5" />
            </button>
            <button
              onClick={handleDislike}
              className={`flex items-center transition-colors ${feedback === "dislike" ? "text-tx-alt" : "text-gray-300 hover:text-gray-500"}`}
            >
              <Icon icon={feedback === "dislike" ? "ph:thumbs-down-fill" : "ph:thumbs-down"} className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      <FeedbackModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleModalSubmit}
        fixed
      />

      <div className="w-full h-[1px] bg-line-alt my-6" />

      {loading && (
        <div className="flex items-center justify-center py-20">
          <span className="text-tx-alt text-sm">불러오는 중...</span>
        </div>
      )}

      {error && (
        <div className="flex items-center justify-center py-20">
          <span className={`text-sm ${error.includes("준비 중") ? "text-tx-alt" : "text-red-400"}`}>{error}</span>
        </div>
      )}

      {!loading && !error && (
        <>
          {overall && (
            <section className="mb-20">
              <RunwayContainer data={overall} />
            </section>
          )}
          {brands.length > 0 && (
            <section className="mb-20">
              <RunwayBox brands={brands} season={seasonValue} />
            </section>
          )}
        </>
      )}
    </div>
  );
}

export default RunwayPage;
