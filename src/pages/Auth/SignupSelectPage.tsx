import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Building2, User } from "lucide-react";
import LoginHeader from "@/components/common/LoginHeader";
import Footer from "@/components/common/Footer";
import { captureLandingRef } from "@/lib/secretEntry";
import { capturePromoEntry, getPromoEntry } from "@/lib/promoEntry";

const SignupSelectPage = () => {
  const navigate = useNavigate();

  // 랜딩페이지 CTA가 로그인 대신 여기(/signup)로 바로 연결될 수도 있어서
  // 여기서도 잡아둔다 — 자세한 내용은 LoginPage.tsx 쪽 주석 참고.
  useEffect(() => {
    captureLandingRef();
    // QR·링크(?code=)로 들어온 혜택 코드 — 이미 로그인돼 있으면 메인에서 바로 적용한다(RootNewLayout).
    capturePromoEntry();
    if (getPromoEntry() && localStorage.getItem("accessToken")) navigate("/", { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-white text-tx-default">
      <LoginHeader />

      <main className="flex flex-1 justify-center px-5 pt-[110px] pb-[60px]">
        <section className="w-full max-w-[520px]">
          <div className="mb-[40px]">
            <h1 className="mb-[10px] typo-headline text-tx-default">
              어떤 계정으로 시작할까요?
            </h1>
            <p className="typo-body-md text-tx-alt">
              목적에 맞는 계정을 선택해주세요.
            </p>
          </div>

          <div className="flex flex-col gap-[22px]">
            <button
              type="button"
              onClick={() => navigate("/signup/personal")}
              className="flex h-[106px] w-full items-center justify-center gap-[14px] rounded-[10px] bg-surface-base typo-title-lg text-tx-default transition hover:bg-surface-base"
            >
              <User size={24} fill="#333333" strokeWidth={2.2} />
              개인 회원으로 가입하기
            </button>

            <button
              type="button"
              onClick={() => navigate("/signup/company")}
              className="flex h-[106px] w-full items-center justify-center gap-[14px] rounded-[10px] bg-surface-base typo-title-lg text-tx-default transition hover:bg-surface-base"
            >
              <Building2 size={24} strokeWidth={2.2} />
              기업 회원으로 가입하기
            </button>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default SignupSelectPage;
