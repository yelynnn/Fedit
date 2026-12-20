import { axiosInstance } from "./AxiosInstance";

export interface AdminUpgradeRequest {
  id: number;
  customerEmail: string;
  planCode: "basic" | "pro";
  amount: number;
  depositorName: string;
  requestedAt?: string;
  status?: string;
}

const handleError = (error: any, fallbackMessage: string): never => {
  if (error.response) {
    const { data, status } = error.response;
    if (status === 403) {
      throw new Error(
        data?.message || "관리자 권한이 없는 계정입니다. (NOT_ADMIN)",
      );
    }
    throw new Error(data?.message || fallbackMessage);
  }
  throw new Error("서버에 연결할 수 없습니다.");
};

const GetUpgradeRequests = async (): Promise<AdminUpgradeRequest[]> => {
  try {
    const res = await axiosInstance.get("/admin/upgrade-requests");
    return Array.isArray(res.data) ? res.data : (res.data?.items ?? []);
  } catch (error: any) {
    return handleError(error, "승인 대기 목록을 불러오지 못했습니다.");
  }
};

const PostApproveUpgradeRequest = async (id: number): Promise<void> => {
  try {
    await axiosInstance.post(`/admin/upgrade-requests/${id}/approve`);
  } catch (error: any) {
    return handleError(error, "승인 처리에 실패했습니다.");
  }
};

const PostRejectUpgradeRequest = async (id: number): Promise<void> => {
  try {
    await axiosInstance.post(`/admin/upgrade-requests/${id}/reject`);
  } catch (error: any) {
    return handleError(error, "거절 처리에 실패했습니다.");
  }
};

export { GetUpgradeRequests, PostApproveUpgradeRequest, PostRejectUpgradeRequest };

// ───────── 카페24 쇼핑몰 브랜드 확정 ─────────

export interface AdminCafe24Mall {
  mallId: string;
  status: string;
  customerId: number | null;
  customerEmail: string | null;
  linkedAt: string | null;
  brandCandidateName: string | null;
  brandId: number | null;
  brandName: string | null;
  brandType: string | null;
  brandConfirmedAt: string | null;
  brandConfirmedBy: string | null;
}

export interface Cafe24ConfirmResult {
  mallId: string;
  brandId: number;
  brandName: string;
  brandCreated: boolean;
  ownBrandSet: boolean;
  addedToPicks: boolean;
}

/** 기존 브랜드는 brandName, 새 브랜드는 newBrandName(+brandType) 중 하나만 */
export type Cafe24ConfirmBody =
  | { brandName: string }
  | { newBrandName: string; brandType?: string };

const GetAdminCafe24Malls = async (): Promise<AdminCafe24Mall[]> => {
  try {
    const res = await axiosInstance.get("/admin/cafe24/malls");
    return Array.isArray(res.data) ? res.data : [];
  } catch (error: any) {
    return handleError(error, "카페24 쇼핑몰 목록을 불러오지 못했습니다.");
  }
};

const PostConfirmCafe24Brand = async (
  mallId: string,
  body: Cafe24ConfirmBody,
): Promise<Cafe24ConfirmResult> => {
  try {
    const res = await axiosInstance.post(
      `/admin/cafe24/malls/${encodeURIComponent(mallId)}/brand`,
      body,
    );
    return res.data;
  } catch (error: any) {
    return handleError(error, "브랜드 확정에 실패했습니다.");
  }
};

/** 확정된 쇼핑몰 브랜드 유형 변경(카페24로 새로 만든 브랜드만). 빈 값이면 유형 없음 */
const PatchCafe24BrandType = async (
  mallId: string,
  brandType: string,
): Promise<AdminCafe24Mall> => {
  try {
    const res = await axiosInstance.patch(
      `/admin/cafe24/malls/${encodeURIComponent(mallId)}/brand-type`,
      { brandType },
    );
    return res.data;
  } catch (error: any) {
    return handleError(error, "브랜드 유형 변경에 실패했습니다.");
  }
};

export { GetAdminCafe24Malls, PostConfirmCafe24Brand, PatchCafe24BrandType };
