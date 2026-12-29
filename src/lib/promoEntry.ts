// QR·링크로 들어온 혜택 코드(?code=FEDIT-PRO5).
//
// 오프라인 QR은 fedit.mify.im/signup/personal?code=<혜택 코드> 처럼 코드를 주소에 담아 둔다.
// 회원가입·로그인 화면을 거치는 동안 코드를 잃지 않도록 localStorage 에 잠깐(7일) 두고,
//  - 새로 가입하면: 가입 화면의 혜택 코드 칸에 미리 채워져 가입과 동시에 체험이 열린다.
//  - 이미 회원이면: 로그인된 메인 화면(RootNewLayout)이 뜰 때 POST /my/subscription/trial/promo 로
//    체험 전 계정에만 체험을 연다(체험은 계정당 1회).
// 브라우저에 남는 값이라 다른 계정에 잘못 쓰이지 않도록 한 번 시도하면 바로 지운다.
import { axiosInstance } from "@/apis/AxiosInstance";

const KEY = "feditPromoEntry";
const TTL_MS = 7 * 24 * 60 * 60 * 1000;

type Stored = { code: string; expiresAt: number };

const normalize = (raw: string) => raw.replace(/\s+/g, "").toUpperCase();

/** 로그인·회원가입 화면 진입 시 URL 의 ?code= 를 잡아 두고 주소창에서는 지운다. */
export const capturePromoEntry = (): void => {
  const params = new URLSearchParams(window.location.search);
  const raw = params.get("code");
  if (raw == null) return;
  const code = normalize(raw);
  if (code) {
    localStorage.setItem(KEY, JSON.stringify({ code, expiresAt: Date.now() + TTL_MS } satisfies Stored));
  }
  params.delete("code");
  const qs = params.toString();
  window.history.replaceState(window.history.state, "", window.location.pathname + (qs ? `?${qs}` : "") + window.location.hash);
};

export const getPromoEntry = (): string | null => {
  const raw = localStorage.getItem(KEY);
  if (!raw) return null;
  try {
    const s = JSON.parse(raw) as Stored;
    if (s.code && Date.now() <= s.expiresAt) return s.code;
  } catch {
    /* 무시 */
  }
  localStorage.removeItem(KEY);
  return null;
};

export const clearPromoEntry = (): void => localStorage.removeItem(KEY);

export type PromoEntryResult = { started: boolean; message: string };

let inFlight = false;

/**
 * 로그인된 화면에서 한 번 호출: 잡아 둔 코드가 있으면 이 계정에 적용해 본다.
 * 체험 전이 아닌 계정(이미 체험했거나 요금제 이용 중)·쓸 수 없는 코드면 서버 안내 문구를 돌려준다.
 */
export const completePromoEntry = async (): Promise<PromoEntryResult | null> => {
  const code = getPromoEntry();
  if (!code || inFlight) return null;
  inFlight = true;
  try {
    await axiosInstance.post("/my/subscription/trial/promo", { promoCode: code });
    clearPromoEntry();
    return { started: true, message: "혜택 코드가 적용돼 무료체험이 시작됐어요." };
  } catch (error: any) {
    const status = error?.response?.status;
    // 로그인이 풀렸거나(401) 서버에 닿지 않았으면 코드를 남겨 두고 다음 로그인 때 다시 시도한다.
    if (!status || status === 401) return null;
    clearPromoEntry();
    const message =
      error?.response?.data?.message || "혜택 코드를 적용하지 못했어요. 설정 > 요금제에서 확인해 주세요.";
    return { started: false, message };
  } finally {
    inFlight = false;
  }
};
