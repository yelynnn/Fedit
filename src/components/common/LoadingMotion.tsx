import AgentHeroLogo from "@/components/agent/AgentHeroLogo";

// 데이터 로딩 표시 — FEDI 3D 로고 모션(피그마 9666-81964)을 반복 재생하고 아래에 안내 문구.
// size: md 원본(50×70), sm 0.6배(작은 카드·모달 안)
type Props = {
  label?: string;
  size?: "sm" | "md";
  className?: string;
};

export default function LoadingMotion({ label = "불러오는 중…", size = "md", className = "" }: Props) {
  const box = size === "sm" ? "h-[42px] w-[30px]" : "h-[70.241px] w-[50px]";
  return (
    <div role="status" aria-live="polite" className={`flex flex-col items-center justify-center gap-3 ${className}`}>
      <div className={`relative flex items-start justify-center ${box}`}>
        <div className={size === "sm" ? "origin-top scale-[0.6]" : ""}>
          <AgentHeroLogo loop />
        </div>
      </div>
      {label && (
        <p className="text-center text-[14px] font-medium leading-[1.43] tracking-[-0.07px] text-[#6F7173]">{label}</p>
      )}
    </div>
  );
}
