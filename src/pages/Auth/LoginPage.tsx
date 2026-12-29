import { Building2, User } from "lucide-react";
import Footer from "@/components/common/Footer";
import { useEffect, useState } from "react";
import LoginHeader from "@/components/common/LoginHeader";
import { useNavigate } from "react-router-dom";
import { PostLogin } from "@/apis/AuthAPI";
import { useFilterStore } from "@/stores/FilterStore";
import { captureLandingRef } from "@/lib/secretEntry";
import { capturePromoEntry, getPromoEntry } from "@/lib/promoEntry";
import {
  captureCafe24Params,
  hasPendingCafe24Link,
  takeCafe24Error,
} from "@/lib/cafe24Link";

type LoginType = "personal" | "company";

const LoginPage = () => {
  const navigate = useNavigate();
  const setSelectedTab = useFilterStore((s) => s.setSelectedTab);

  // 마케팅 랜딩페이지(mify.im/fedit, .../fedit-vip-x7k2q9)의 CTA가
  // 이 로그인 페이지로 ?ref=vip 또는 ?ref=landing을 붙여서 보내주면, 이후
  // 회원가입/로그인을 마치고 설정 화면에 도착했을 때까지 이어서 알 수
  // 있도록 로컬에 남겨둔다.
  // - ref=vip: 비밀 특가(Basic 19,000원) 대상 + 가입 직후 요금제 화면 노출
  // - ref=landing: 가입 직후 요금제 화면 노출만 (특가 없음)
  useEffect(() => {
    captureLandingRef();
    // QR·링크(?code=)로 들어온 혜택 코드 — 이미 로그인돼 있으면 메인에서 바로 적용한다(RootNewLayout).
    capturePromoEntry();
    if (getPromoEntry() && localStorage.getItem("accessToken")) navigate("/", { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 카페24에서 앱을 실행해 들어온 경우(?cafe24_link= / ?cafe24_error=).
  // 이미 로그인돼 있으면 바로 메인으로 보내 거기서 연결한다(RootNewLayout).
  const [cafe24Pending, setCafe24Pending] = useState(false);
  const [cafe24Error, setCafe24Error] = useState<string | null>(null);
  useEffect(() => {
    captureCafe24Params();
    setCafe24Error(takeCafe24Error());
    const pending = hasPendingCafe24Link();
    setCafe24Pending(pending);
    if (pending && localStorage.getItem("accessToken")) {
      navigate("/", { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [loginType, setLoginType] = useState<LoginType>("personal");
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isActivePersonal = loginType === "personal";
  const isActiveCompany = loginType === "company";
  const isFormFilled = id.trim() !== "" && password.trim() !== "";

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!isFormFilled) return;

    setIsLoading(true);
    setErrorMessage(null);

    try {
      await PostLogin(id.trim(), password);
      setSelectedTab("상품 분석");
      // 로그인 화면을 기록에서 바꿔치기 — 앱에서 뒤로 가기를 해도 로그인 화면으로 돌아오지 않게
      navigate("/", { replace: true });
    } catch (error: any) {
      setErrorMessage(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#222]">
      <LoginHeader />

      <main className="flex flex-1 justify-center px-5 pt-[40px] pb-[70px]">
        <section className="w-full max-w-[420px]">
          <div className="mb-[28px] grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setLoginType("personal")}
              className={`flex h-[44px] items-center justify-center gap-2 rounded-[6px] border typo-title-sm transition ${
                isActivePersonal
                  ? "border-fill-primary bg-white text-tx-default"
                  : "border-line-alt bg-surface-base text-tx-assistive"
              }`}
            >
              <User size={16} strokeWidth={2.2} />
              개인 회원 로그인
            </button>

            <button
              type="button"
              onClick={() => setLoginType("company")}
              className={`flex h-[44px] items-center justify-center gap-2 rounded-[6px] border typo-title-sm transition ${
                isActiveCompany
                  ? "border-fill-primary bg-white text-tx-default"
                  : "border-line-alt bg-surface-base text-tx-assistive"
              }`}
            >
              <Building2 size={16} strokeWidth={2.2} />
              기업 회원 로그인
            </button>
          </div>

          {cafe24Pending && (
            <div className="mb-[22px] rounded-[6px] border border-line-alt bg-surface-base px-4 py-3 typo-label-sm text-tx-default">
              <p className="typo-title-sm">카페24 쇼핑몰 연결</p>
              <p className="mt-1 text-tx-alt">
                로그인하면 이 계정에 쇼핑몰이 연결돼요. 처음이라면 회원가입 후 10분 안에 로그인해 주세요.
              </p>
            </div>
          )}
          {cafe24Error && (
            <div className="mb-[22px] rounded-[6px] border border-line-alt bg-surface-base px-4 py-3 typo-label-sm text-rising">
              {cafe24Error}
            </div>
          )}

          <div className="mb-[26px]">
            <h1 className="mb-2 typo-title-xl">
              FEDIT {isActivePersonal ? "개인 회원" : "기업 회원"} 로그인
            </h1>

            <p className="typo-label-sm text-tx-alt">
              환영합니다! 로그인을 진행해주세요.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-[22px]">
            <div className="flex flex-col gap-2">
              <label
                htmlFor="login-id"
                className="typo-title-sm text-tx-default"
              >
                <span className="mr-[2px] text-rising">*</span>
                이메일
              </label>

              <input
                id="login-id"
                type="text"
                value={id}
                onChange={(e) => setId(e.target.value)}
                placeholder="이메일"
                className="h-[42px] rounded-[6px] border border-line-alt px-3 typo-label-sm outline-none transition placeholder:text-icon-alt focus:border-fill-primary"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label
                htmlFor="login-password"
                className="typo-title-sm text-tx-default"
              >
                <span className="mr-[2px] text-rising">*</span>
                비밀번호
              </label>

              <input
                id="login-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="비밀번호"
                className="h-[42px] rounded-[6px] border border-line-alt px-3 typo-label-sm outline-none transition placeholder:text-icon-alt focus:border-fill-primary"
              />
            </div>

            {errorMessage && (
              <p className="-mt-[6px] typo-body-sm text-rising">
                {errorMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={!isFormFilled || isLoading}
              className={`mt-[2px] h-[42px] rounded-md typo-title-sm transition ${
                isFormFilled && !isLoading
                  ? "bg-[#111111] text-white hover:bg-black"
                  : "cursor-not-allowed bg-surface-base text-tx-assistive"
              }`}
            >
              {isLoading ? "로그인 중..." : "로그인"}
            </button>
          </form>

          <div className="mt-4 flex items-center justify-center gap-3 typo-label-sm text-tx-default">
            <button
              type="button"
              onClick={() => navigate("/forgot-password")}
              className="bg-transparent hover:underline"
            >
              비밀번호 찾기
            </button>
            <span className="h-[11px] w-px bg-line-alt" />
            <button
              type="button"
              onClick={() => navigate("/signup")}
              className="bg-transparent hover:underline"
            >
              회원가입하기
            </button>
          </div>

          <div className="mt-[34px] typo-label-xs text-tx-alt">
            <p className="flex items-center">
              <span className="mr-1">☆</span>
              기업 회원 전용 서비스가 궁금하다면?
              <button
                type="button"
                onClick={() => navigate("/ask")}
                className="ml-2 border-b border-fill-primary text-tx-default"
              >
                기업제휴 문의
              </button>
            </p>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default LoginPage;
