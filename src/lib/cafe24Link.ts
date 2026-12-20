// 카페24 앱스토어 연결.
//
// 쇼핑몰 운영자가 카페24에서 FEDIT 앱을 설치·실행하면 서버(/oauth/cafe24/callback)가
// 로그인 화면으로 보내면서 ?cafe24_link=<일회용 연결키>(10분) 또는 ?cafe24_error=<코드>를 붙인다.
// 로그인·회원가입을 거치는 동안 키를 잃지 않도록 sessionStorage 에 잠깐 두고,
// 로그인된 메인 화면(RootNewLayout)이 뜨면 POST /cafe24/link 로 이 계정에 연결한다.
import { axiosInstance } from "@/apis/AxiosInstance";

const LINK_KEY = "feditCafe24Link";
const ERROR_KEY = "feditCafe24Error";
const TTL_MS = 10 * 60 * 1000; // 서버 연결키 유효 시간과 같다

type Stored = { value: string; expiresAt: number };

const save = (key: string, value: string) =>
  sessionStorage.setItem(key, JSON.stringify({ value, expiresAt: Date.now() + TTL_MS } satisfies Stored));

const load = (key: string): string | null => {
  const raw = sessionStorage.getItem(key);
  if (!raw) return null;
  try {
    const s = JSON.parse(raw) as Stored;
    if (s.value && Date.now() <= s.expiresAt) return s.value;
  } catch {
    /* 무시 */
  }
  sessionStorage.removeItem(key);
  return null;
};

/** 로그인·회원가입 화면 진입 시 URL 의 카페24 값을 잡아 두고 주소창에서는 지운다. */
export const captureCafe24Params = (): void => {
  const params = new URLSearchParams(window.location.search);
  const link = params.get("cafe24_link");
  const error = params.get("cafe24_error");
  if (!link && !error) return;
  if (link) {
    save(LINK_KEY, link);
    sessionStorage.removeItem(ERROR_KEY);
  }
  if (error) save(ERROR_KEY, error);
  params.delete("cafe24_link");
  params.delete("cafe24_error");
  const qs = params.toString();
  window.history.replaceState(null, "", window.location.pathname + (qs ? `?${qs}` : "") + window.location.hash);
};

export const hasPendingCafe24Link = (): boolean => load(LINK_KEY) !== null;

const ERROR_MESSAGES: Record<string, string> = {
  AUTHORIZATION_DENIED: "카페24 권한 승인이 완료되지 않았어요. 카페24에서 앱을 다시 실행해 주세요.",
  INVALID_STATE: "연결 요청이 만료되었어요. 카페24에서 앱을 다시 실행해 주세요.",
  EXPIRED_REQUEST: "연결 요청이 만료되었어요. 카페24에서 앱을 다시 실행해 주세요.",
  INVALID_LINK_KEY: "연결 시간이 지났거나 이미 연결된 요청이에요. 카페24에서 앱을 다시 실행해 주세요.",
  MALL_NOT_INSTALLED: "앱이 설치된 상태가 아니에요. 카페24에서 앱을 다시 설치해 주세요.",
  TENANT_ACCOUNT: "전용 사이트 계정은 카페24 쇼핑몰을 연결할 수 없어요. fedit.mify.im 의 FEDIT 계정으로 연결해 주세요.",
  CAFE24_NOT_CONFIGURED: "카페24 연결을 준비 중이에요. 잠시 후 다시 시도해 주세요.",
};
const DEFAULT_ERROR = "카페24 쇼핑몰 연결에 실패했어요. 카페24에서 앱을 다시 실행해 주세요.";

export const cafe24ErrorMessage = (code: string | null | undefined): string =>
  (code && ERROR_MESSAGES[code]) || DEFAULT_ERROR;

/** 설치 단계에서 실패해 돌아온 경우의 안내 문구(한 번 보여 주면 지운다). */
export const takeCafe24Error = (): string | null => {
  const code = load(ERROR_KEY);
  if (!code) return null;
  sessionStorage.removeItem(ERROR_KEY);
  return cafe24ErrorMessage(code);
};

export type Cafe24Mall = {
  mallId: string;
  status: string;
  installedAt: string;
  linkedAt: string | null;
  /** 이번 연결로 5일 무료체험이 시작됐는지(체험 전 계정만) */
  trialStarted?: boolean;
};

export type Cafe24LinkResult = { ok: boolean; message: string; trialStarted?: boolean };

/**
 * 잡아 둔 연결키가 있으면 로그인한 계정에 쇼핑몰을 연결한다. 키가 없으면 null.
 * 실패해도 키는 지운다(서버에서 이미 쓰였거나 만료된 키). 단 전용 사이트 거절은 서버가 키를 남기므로 그대로 둔다.
 */
let inflight: Promise<Cafe24LinkResult | null> | null = null;

export const completeCafe24Link = (): Promise<Cafe24LinkResult | null> => {
  // 화면이 두 번 그려져도(StrictMode 등) 한 번만 보낸다 — 두 번째 요청은 이미 쓴 키라 실패한다
  if (!inflight) inflight = linkOnce().finally(() => (inflight = null));
  return inflight;
};

const linkOnce = async (): Promise<Cafe24LinkResult | null> => {
  const linkKey = load(LINK_KEY);
  if (!linkKey) return null;
  try {
    const res = await axiosInstance.post<Cafe24Mall>("/cafe24/link", { linkKey });
    sessionStorage.removeItem(LINK_KEY);
    const trialStarted = res.data.trialStarted === true;
    return {
      ok: true,
      trialStarted,
      message: trialStarted
        ? `카페24 쇼핑몰(${res.data.mallId})이 연결되고 5일 무료체험이 시작됐어요.`
        : `카페24 쇼핑몰(${res.data.mallId})이 연결됐어요.`,
    };
  } catch (e: any) {
    const code = e?.response?.data?.code;
    if (code !== "TENANT_ACCOUNT") sessionStorage.removeItem(LINK_KEY);
    return { ok: false, message: cafe24ErrorMessage(code) };
  }
};
