import { useMemo, useState } from "react";
import { PostLogin } from "@/apis/AuthAPI";

type Props = {
  isOpen: boolean;
  onClose: () => void;
};

export default function PasswordModal({ isOpen, onClose }: Props) {
  const [password, setPassword] = useState("");
  const [touched, setTouched] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [expired, setExpired] = useState(false);

  const emptyError = touched && password.trim().length === 0;
  const isError = emptyError || (!!message && !expired);

  const inputClass = useMemo(
    () =>
      [
        "w-full h-12 px-4 rounded-xl bg-white text-tx-strong placeholder:text-icon-alt outline-none",
        isError
          ? "border border-[#FF6B6B] focus:border-[#FF6B6B]"
          : "border border-line-divider focus:border-line-neutral",
      ].join(" "),
    [isError]
  );

  const helperText = useMemo(() => {
    if (message) return message;
    if (emptyError) return "비밀번호를 입력해주세요.";
    return "제공받은 비밀번호를 입력해주세요.";
  }, [message, emptyError]);

  const helperClass = useMemo(
    () =>
      ["mt-1 typo-label-sm", isError ? "text-rising" : "text-icon-neutral"].join(" "),
    [isError]
  );

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setTouched(true);
    setMessage("");
    if (isSubmitting || !password.trim()) return;

    setIsSubmitting(true);
    try {
      await PostLogin("", password);

      onClose();
      window.location.reload();

      setPassword("");
      setTouched(false);
      setExpired(false);
      setMessage("");
    } catch (err: any) {
      const msg = String(err?.message || "오류가 발생했습니다.");
      setMessage(msg);
      if (msg.includes("종료")) setExpired(true);
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center"
      aria-modal="true"
      role="dialog"
    >
      <div className="absolute inset-0 bg-scrim" />

      <div className="border border-line-normal-alternative relative flex flex-col p-6 bg-white shadow-xl outline-none h-96 w-125 rounded-xl">
        <form onSubmit={handleSubmit} className="flex flex-col h-full">
          <h2 className="typo-title-xl text-tx-neutral mb-6">로그인</h2>

          <label className="flex items-center gap-1 typo-title-md text-tx-neutral mb-1">
            <span className={isError ? "text-status-error" : "text-status-error"}>
              •
            </span>
            비밀번호
          </label>

          <input
            type="password"
            placeholder="비밀번호"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (message) setMessage("");
            }}
            onBlur={() => setTouched(true)}
            className={inputClass}
            disabled={expired || isSubmitting}
          />

          <p className={helperClass}>{helperText}</p>

          <div className="mt-auto">
            {expired ? (
              <div className="w-full h-12 rounded-xl bg-surface-base text-tx-assistive typo-title-md flex items-center justify-center">
                데모 이용 기간이 만료되었습니다.
              </div>
            ) : (
              <button
                type="submit"
                disabled={isSubmitting || !password.trim()}
                className="w-full h-12 rounded-md bg-fill-primary text-white typo-title-md disabled:cursor-not-allowed"
              >
                {isSubmitting ? "로그인 중..." : "로그인"}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
