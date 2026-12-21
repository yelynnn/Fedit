import arrowDownward24Icon from '@/assets/etc/arrowDownward24Icon.svg';

// '맨 아래로' FAB — 피그마 9337-130068(RAG 패널·전체화면 공통): 40px 흰 원·1px #E4E4E4·안쪽 8,
// Shadow/Icon Button 0 2 8 rgba(0,0,0,0.08), arrow_downward 24 #3D3F41. 하단 가운데, 아래 여백 8px.
// 답변 생성 중에 위로 올라가 있으면: 파란 원(#EAF2FE) 안에서 점 3개(#1A75FF)가 차례로 튀어 오르는 '입력 중' 표시.
export default function ScrollDownFab({
  onClick,
  generating = false,
  className = 'bottom-2',
}: {
  onClick: () => void;
  generating?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={generating ? '답변을 만들고 있어요 · 맨 아래로' : '맨 아래로'}
      className={`absolute left-1/2 z-10 flex size-10 -translate-x-1/2 items-center justify-center rounded-full p-2 shadow-[0_2px_8px_0_rgba(0,0,0,0.08)] transition-colors animate-in fade-in zoom-in-90 duration-200 ${
        generating ? 'bg-data-blue-lighten hover:bg-[#DCEAFE]' : 'border border-line-normal-alternative bg-white hover:bg-fill-normal-strong'
      } ${className}`}
    >
      {generating ? (
        <span className="flex items-center gap-[3px]" aria-hidden>
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="typing-dot size-[5px] rounded-full bg-[#1A75FF]"
              style={{ animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </span>
      ) : (
        <img src={arrowDownward24Icon} alt="" className="size-6" />
      )}
    </button>
  );
}
