interface GuideCardProps {
  title: string;
  desc: string;
  thumbnailSrc?: string;
  onClick?: () => void;
}

export default function GuideCard({
  title,
  desc,
  thumbnailSrc,
  onClick,
}: GuideCardProps) {
  return (
    <button
      onClick={onClick}
      className="flex flex-col items-start self-stretch overflow-hidden rounded-xl border border-line-normal-alternative bg-white text-left transition-colors hover:bg-fill-normal-interaction-hover"
    >
      <div className="h-[120px] w-full flex-shrink-0 self-stretch bg-[#E9EBED]">
        {thumbnailSrc && (
          <img
            src={thumbnailSrc}
            alt=""
            className="h-full w-full object-cover"
          />
        )}
      </div>
      <div className="flex flex-col items-start gap-1.5 self-stretch p-5 break-keep">
        <p className="typo-body-sm text-text-normal-assistive">
          {desc}
        </p>
        <p className="typo-title-md text-text-normal-neutral">
          {title}
        </p>
      </div>
    </button>
  );
}
