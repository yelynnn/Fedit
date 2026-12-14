import type {
  TrendCardDto,
  GetTrendKeywordParams,
  MainItemTrendBoxProps,
  RankingItemDetailResponse,
  TrendKeywordResponse,
  GetTrendRankingParams,
  TrendRankingPageResponse,
  TrendSnapshotDetailDto,
  TrendSimilarItemDto,
} from "@/types/Main";
import { axiosInstance } from "./AxiosInstance";

const GetTrendKeyword = async ({
  date,
  platform,
}: GetTrendKeywordParams): Promise<TrendKeywordResponse> => {
  try {
    const res = await axiosInstance.get(`/dashboard/keyword`, {
      params: { date, platform },
    });

    return res.data;
  } catch (error: any) {
    if (error?.response) {
      const e = new Error(
        error.response?.data?.message || "요청 실패",
      ) as Error & { status?: number };
      e.status = error.response.status;
      throw e;
    }
    throw error;
  }
};

const GetTrendGraph = async () => {
  const response = await axiosInstance.get(`/api/v1/home/trendgraph`);
  return response.data;
};

const GetItemTrend = async ({ audienceType }: MainItemTrendBoxProps) => {
  const queryParams = new URLSearchParams();
  queryParams.append("audience-type", audienceType);

  const response = await axiosInstance.get(
    `/api/v1/home/itemtrend?${queryParams.toString()}`,
  );

  return response.data.item_trends;
};

const GetTrendColor = async () => {
  const response = await axiosInstance.get(`/api/v1/home/colortrend`);
  return response.data;
};

const GetTrendIndex = async (
  itemCode: string,
): Promise<TrendSnapshotDetailDto> => {
  try {
    const res = await axiosInstance.get(`/trendIndex/${itemCode}`);
    return res.data;
  } catch (error: any) {
    if (error?.response) {
      const e = new Error(
        error.response?.data?.message || "요청 실패",
      ) as Error & { status?: number };
      e.status = error.response.status;
      throw e;
    }
    throw error;
  }
};

const GetRankingItemDetail = async (
  itemcode: string,
): Promise<RankingItemDetailResponse> => {
  try {
    const res = await axiosInstance.get(`/dashboard/ranking/${itemcode}`);
    return res.data;
  } catch (error: any) {
    if (error?.response) {
      const e = new Error(
        error.response?.data?.message || "요청 실패",
      ) as Error & { status?: number };
      e.status = error.response.status;
      throw e;
    }
    throw error;
  }
};

// 트렌드 지수 고도화 — 랭킹 조회(운영). platform/category는 백엔드 슬러그
// 그대로(예: "29cm", "skirt") 넘겨야 한다 — 기존 GetDashboardRanking처럼
// 한글 라벨을 변환해주지 않는다. gender는 현재 "남성"만 값이 있어서, 남성
// 데이터가 필요할 때만 넘긴다.
const GetTrendRanking = async ({
  platform,
  category,
  date,
  month,
  page = 0,
  size = 20,
  gender,
}: GetTrendRankingParams): Promise<TrendRankingPageResponse> => {
  try {
    const res = await axiosInstance.get(`/trend`, {
      params: { platform, category, date, month, page, size, gender },
    });
    return res.data;
  } catch (error: any) {
    if (error?.response) {
      const e = new Error(
        error.response?.data?.message || "요청 실패",
      ) as Error & { status?: number };
      e.status = error.response.status;
      throw e;
    }
    throw error;
  }
};

// 트렌드 지수 고도화 — 상품 스냅샷 상세. date를 생략하면 백엔드가 해당
// 상품의 가장 최근 스냅샷을 반환한다. 데이터가 없는 상품(404
// TREND_SNAPSHOT_NOT_FOUND)은 에러 대신 null로 돌려줘서 화면에서 "데이터
// 없음" 상태로 자연스럽게 처리할 수 있게 한다.
const GetTrendSnapshot = async (
  tempItemId: number,
  date?: string,
): Promise<TrendSnapshotDetailDto | null> => {
  try {
    const res = await axiosInstance.get(`/trend/${tempItemId}`, {
      params: date ? { date } : undefined,
    });
    return res.data;
  } catch (error: any) {
    if (error?.response?.status === 404) return null;
    if (error?.response) {
      const e = new Error(
        error.response?.data?.message || "요청 실패",
      ) as Error & { status?: number };
      e.status = error.response.status;
      throw e;
    }
    throw error;
  }
};

// 트렌드 지수 고도화 — 랭킹 상품 상세의 "유사 상품" 섹션. /trend/{id}와
// 분리해서 지연 호출한다(임베딩 검색 왕복이 있어 상세보다 느릴 수 있음).
// id는 GetTrendSnapshot과 동일하게 /trend/{id}에 넣는 값(temp_item_id).
// 빈 배열([]) = 아직 VLM 분석 전이라 섹션 자체를 숨기면 된다. 잘못된 id는
// 404(TREND_SNAPSHOT_NOT_FOUND)라 다른 /trend/* 호출과 맞춰 에러로 던진다.
const GetTrendSimilar = async (
  tempItemId: number,
  limit = 10,
): Promise<TrendSimilarItemDto[]> => {
  try {
    const res = await axiosInstance.get(`/trend/${tempItemId}/similar`, {
      params: { limit },
    });
    return res.data ?? [];
  } catch (error: any) {
    if (error?.response) {
      const e = new Error(
        error.response?.data?.message || "요청 실패",
      ) as Error & { status?: number };
      e.status = error.response.status;
      throw e;
    }
    throw error;
  }
};

const GetTrendCard = async (itemCode: string): Promise<TrendCardDto> => {
  const res = await axiosInstance.get(`/trendIndex/${itemCode}/card`);
  return res.data;
};

export {
  GetTrendCard,
  GetTrendKeyword,
  GetTrendGraph,
  GetItemTrend,
  GetTrendColor,
  GetRankingItemDetail,
  GetTrendIndex,
  GetTrendRanking,
  GetTrendSnapshot,
  GetTrendSimilar,
};
