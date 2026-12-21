import { useNavigate } from "react-router-dom";
import { useAuthStore } from "@/stores/AuthStore";
import { resetUser } from "@/lib/analytics";

function SessionExpiredModal() {
  const navigate = useNavigate();
  const isSessionExpired = useAuthStore((s) => s.isSessionExpired);
  const isSessionReplaced = useAuthStore((s) => s.isSessionReplaced);
  const setSessionExpired = useAuthStore((s) => s.setSessionExpired);

  if (!isSessionExpired) return null;

  const handleConfirm = () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    setSessionExpired(false);
    resetUser();
    navigate("/login");
  };

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center"
      aria-modal="true"
      role="dialog"
    >
      <div className="absolute inset-0 bg-scrim" />

      <div className="border border-line-normal-alternative relative flex flex-col items-center p-6 bg-white shadow-xl outline-none w-100 rounded-xl">
        <h2 className="typo-title-lg text-tx-default mb-2">
          {isSessionReplaced ? "접속이 종료되었습니다" : "로그인이 만료되었습니다"}
        </h2>
        <p className="typo-label-sm text-tx-alt mb-6">
          {isSessionReplaced
            ? "다른 곳에서 이 계정으로 로그인했어요. 한 계정은 한 곳에서만 접속할 수 있어요."
            : "다시 로그인해주세요."}
        </p>

        <button
          onClick={handleConfirm}
          className="w-full h-12 rounded-md bg-fill-primary text-white typo-title-md"
        >
          {isSessionReplaced ? "확인" : "로그인하기"}
        </button>
      </div>
    </div>
  );
}

export default SessionExpiredModal;
