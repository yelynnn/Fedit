import upperForm from "@/assets/etc/agentLogoUpper.svg";
import roundElement from "@/assets/etc/agentLogoRound.svg";
import lowerForm from "@/assets/etc/agentLogoLower.svg";
import "./agentHeroLogo.css";

// FEDI Agent 첫 화면·챗봇 새 대화의 3D 로고(피그마 9666-81964 Gray 3D artwork)
// 50 × 70.241 칸에 세 조각을 겹쳐 두고, 조각마다 모션을 준다(agentHeroLogo.css).
// 그림자: 0 1px 2px #E8FFD8, 0 6px 40px #F4FFEE
// loop: 로딩 중에는 같은 모션을 계속 반복한다(LoadingMotion)
// still: 모션 없이 정지(챗봇 패널 새 대화 — 피그마 9999-30124)
export default function AgentHeroLogo({ loop = false, still = false }: { loop?: boolean; still?: boolean } = {}) {
  return (
    <div
      aria-hidden
      className={`relative h-[70.241px] w-[50px] shrink-0 ${loop ? "agent-logo-loop" : ""} ${still ? "agent-logo-still" : ""} [filter:drop-shadow(0_1px_2px_#E8FFD8)_drop-shadow(0_6px_40px_#F4FFEE)]`}
    >
      <img src={upperForm} alt="" className="agent-logo-piece agent-logo-upper left-0 top-0 h-[28.861px] w-[50px]" />
      <img
        src={roundElement}
        alt=""
        className="agent-logo-piece agent-logo-round left-[23.86px] top-[28.79px] h-[15.175px] w-[16.705px]"
      />
      <img
        src={lowerForm}
        alt=""
        className="agent-logo-piece agent-logo-lower left-0 top-[28.79px] h-[41.455px] w-[30.39px]"
      />
    </div>
  );
}
