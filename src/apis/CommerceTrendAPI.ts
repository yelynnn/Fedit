import { axiosInstance } from "./AxiosInstance";

// 잡화 트렌드 — 서버 수집기가 넣은 최신 플랫폼 판매 랭킹 스냅샷(백엔드 GET /commerce-trend).
// 응답 모양은 수집기 latest.json 그대로: { asOf, topN, items[], searchVolume }
export const GetCommerceTrend = async () => {
  const res = await axiosInstance.get(`/commerce-trend`);
  return res.data;
};
