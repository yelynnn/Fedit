import logo from "@/assets/logo/whiteLogo.png";
import { useNavigate } from "react-router-dom";
import successFrame from "@/assets/landing/successFrame.png";

function AskSuccessPage() {
  const navigate = useNavigate();

  return (
    <div className="w-full overflow-auto hide-scrollbar min-h-screen bg-[#151515] flex flex-col pb-46">
      <header className="flex items-center px-12 py-4 mb-16">
        <img
          onClick={() => navigate("/")}
          src={logo}
          alt="fedit icon"
          className="h-8"
        />
      </header>
      <section className="relative flex flex-col items-center justify-center">
        <img
          src={successFrame}
          alt="successFrame"
          className="hidden object-fill md:block"
        />
        <div className="absolute top-0 md:top-10 lg:top-19">
          <p className="mb-7 text-center text-white typo-headline sm:typo-display md:typo-display">
            문의가 정상적으로 접수되었습니다.
          </p>
          <p className="typo-title-xl text-center text-white sm:typo-headline">
            FEDIT에 관심 가져주셔서 감사합니다. <br /> 빠른 시일 내에
            연락드리겠습니다.
          </p>
        </div>
      </section>
    </div>
  );
}

export default AskSuccessPage;
