import { useEffect, useRef, useState } from "react";
import LoadingMotion from "@/components/common/LoadingMotion";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Icon } from "@iconify/react";
import {
  PostConfirmBilling,
  PostReplaceBillingKey,
  type CheckoutPlan,
} from "@/apis/BillingAPI";
import { useUIStore } from "@/stores/UIStore";
import {
  useSubscriptionStore,
  isBasicPlan,
} from "@/stores/SubscriptionStore";

const PLAN_LABELS: Record<CheckoutPlan, string> = {
  basic: "Basic",
  pro: "Pro",
  basic_secret: "Basic",
  // 서버가 허용한 계정만 결제 가능(1개월 이용권, 정기결제 없음) — 나머지는 서버가 400으로 막는다
  enterprise: "Enterprise",
};

function BillingSuccessPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const openSettingsModal = useUIStore((s) => s.openSettingsModal);
  const openInterestBrandModal = useUIStore((s) => s.openInterestBrandModal);
  const setSubscription = useSubscriptionStore((s) => s.setSubscription);
  const [status, setStatus] = useState<"loading" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const requested = useRef(false);

  useEffect(() => {
    if (requested.current) return;
    requested.current = true;

    const authKey = searchParams.get("authKey");
    const customerKey = searchParams.get("customerKey");
    const plan = searchParams.get("plan") as CheckoutPlan | null;

    // 설정 > 구독의 "카드 변경"에서 온 경우: 요금제 결제가 아니라 카드만 교체.
    // 결제 실패(past_due) 상태였다면 서버가 새 카드로 밀린 결제를 바로 시도한다.
    if (searchParams.get("mode") === "card") {
      if (!authKey || !customerKey) {
        setStatus("error");
        setErrorMessage("잘못된 접근입니다.");
        return;
      }
      // 결제창으로 페이지를 떠났다 돌아오므로, 출발 당시 결제 실패 상태였는지는 URL로 받는다.
      const wasPastDue = searchParams.get("pastDue") === "1";
      PostReplaceBillingKey({ authKey, customerKey })
        .then((subscription) => {
          setSubscription(subscription);
          navigate("/", { replace: true });
          openSettingsModal("구독");
          if (subscription.status === "past_due") {
            alert("카드는 변경됐지만 결제가 승인되지 않았어요. 카드 정보를 확인하거나 다른 카드로 다시 변경해주세요.");
          } else if (wasPastDue) {
            alert("카드가 변경되고 결제가 완료됐어요.");
          } else {
            alert("결제 카드가 변경됐어요. 다음 결제일부터 새 카드로 결제돼요.");
          }
        })
        .catch((error: Error) => {
          setStatus("error");
          setErrorMessage(error.message);
        });
      return;
    }

    if (!authKey || !customerKey || !plan || !(plan in PLAN_LABELS)) {
      setStatus("error");
      setErrorMessage("잘못된 접근입니다.");
      return;
    }

    PostConfirmBilling({ authKey, customerKey, plan })
      .then((subscription) => {
        setSubscription(subscription);
        if (isBasicPlan(plan) || plan === "pro") {
          openInterestBrandModal();
        } else {
          openSettingsModal("구독");
        }
        navigate("/", { replace: true });
      })
      .catch((error: Error) => {
        setStatus("error");
        setErrorMessage(error.message);
      });
  }, [
    searchParams,
    navigate,
    openSettingsModal,
    openInterestBrandModal,
    setSubscription,
  ]);

  return (
    <div className="flex flex-col items-center justify-center w-full h-screen gap-4 bg-white">
      {status === "loading" ? (
        <>
          <LoadingMotion label="결제를 처리하고 있어요..." />
        </>
      ) : (
        <>
          <Icon icon="ph:x-circle" className="typo-display text-status-error" />
          <p className="typo-body-md text-tx-default">
            {errorMessage}
          </p>
          <button
            onClick={() => navigate("/")}
            className="px-5 py-2 mt-2 typo-title-sm text-white transition-colors bg-fill-primary rounded-xl hover:bg-fill-primary-hover"
          >
            홈으로 돌아가기
          </button>
        </>
      )}
    </div>
  );
}

export default BillingSuccessPage;
