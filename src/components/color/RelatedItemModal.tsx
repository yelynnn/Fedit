import { useEffect, useRef, useState } from "react";
import LoadingMotion from "@/components/common/LoadingMotion";
import { Icon } from "@iconify/react";
import ProductDetailContent from "@/components/product/ProductDetailContent";
import IconButton from "@/components/common/IconButton";
import cancel24Icon from "@/assets/etc/cancel24Icon.svg";

interface RelatedItem {
  itemcode: string;
  thumbnail: string;
}

interface RelatedItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: RelatedItem[];
  isLoading?: boolean;
}

export default function RelatedItemModal({
  isOpen,
  onClose,
  items,
  isLoading = false,
}: RelatedItemModalProps) {
  const [selectedItemcode, setSelectedItemcode] = useState<string | null>(null);

  // 세로 스크롤 hover 화살표 — ProductDetailContent의 연관 상품 가로 스크롤
  // 버튼과 같은 패턴을 세로로 뒤집은 것.
  const scrollRef = useRef<HTMLDivElement>(null);
  const [hovering, setHovering] = useState(false);
  const [hoverSide, setHoverSide] = useState<"top" | "bottom" | null>(null);
  const [showUp, setShowUp] = useState(false);
  const [showDown, setShowDown] = useState(false);

  const updateScrollButtons = () => {
    const el = scrollRef.current;
    if (!el) return;
    setShowUp(el.scrollTop > 0);
    setShowDown(el.scrollTop + el.clientHeight < el.scrollHeight - 1);
  };

  const scrollUp = () => {
    scrollRef.current?.scrollBy({ top: -300, behavior: "smooth" });
    setTimeout(updateScrollButtons, 250);
  };

  const scrollDown = () => {
    scrollRef.current?.scrollBy({ top: 300, behavior: "smooth" });
    setTimeout(updateScrollButtons, 250);
  };

  const onScrollAreaMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const half = rect.height / 2;
    setHoverSide(e.clientY - rect.top < half ? "top" : "bottom");
  };

  useEffect(() => {
    updateScrollButtons();
  }, [items]);

  if (!isOpen) return null;

  if (selectedItemcode) {
    return (
      <div className="fixed inset-0 z-[130] flex items-center justify-center p-4">
        <div
          className="absolute inset-0 bg-black/40 backdrop-blur-[2px] cursor-default"
          onClick={() => setSelectedItemcode(null)}
        />
        <div className="relative w-full max-w-[900px] max-h-[90vh] overflow-y-auto bg-white rounded-2xl p-8 shadow-[0_10px_40px_rgba(0,0,0,0.15)] border border-line-divider [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          <ProductDetailContent
            itemcodeOverride={selectedItemcode}
            onClose={() => setSelectedItemcode(null)}
            onItemClick={(code) => setSelectedItemcode(code)}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
      {/* 배경 가림막 */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-[2px] cursor-default"
        onClick={onClose}
      />

      {/* 모달 본체 — 피그마 5902-55747: 410×450, 흰 바탕·1px #E4E4E4·둥글기 16·안쪽 20, Shadow/Modal 0 8 32 rgba(0,0,0,0.16) */}
      <div className="relative flex h-[450px] w-[410px] max-w-full flex-col gap-4 overflow-hidden rounded-xl border border-[#E4E4E4] bg-white p-5 shadow-[0_8px_32px_rgba(0,0,0,0.16)]">
        {/* 헤더 — 제목 16px 600 #0B0E0F + 닫기 아이콘 버튼(34), 아래 설명 14px 500 #242628 (간격 4) */}
        <div className="flex w-full shrink-0 flex-col gap-1">
          <div className="flex w-full items-center justify-between gap-2">
            <h2 className="min-w-0 truncate text-base font-semibold leading-[1.5] tracking-[-0.08px] text-[#0B0E0F]">
              해당 컬러 기반 아이템 확인하기
            </h2>
            <IconButton
              icon={cancel24Icon}
              label="닫기"
              shape="box"
              size="md"
              onClick={onClose}
              className="shrink-0"
            />
          </div>
          <p className="text-sm font-medium leading-[1.43] tracking-[-0.07px] text-[#242628]">
            색상 데이터를 기반으로 연관 상품을 제공합니다.
          </p>
        </div>

        {/* 상품 이미지 — 110×116 Image Button, 3열·가로세로 간격 20, 넘치면 세로 스크롤 */}
        <div
          className="relative min-h-0 flex-1"
          onMouseEnter={() => {
            setHovering(true);
            updateScrollButtons();
          }}
          onMouseLeave={() => {
            setHovering(false);
            setHoverSide(null);
          }}
          onMouseMove={onScrollAreaMouseMove}
        >
          <div
            ref={scrollRef}
            onScroll={updateScrollButtons}
            className="grid h-full content-start grid-cols-3 gap-5 overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          >
            {isLoading ? (
              <LoadingMotion label="상품을 불러오는 중입니다..." className="col-span-3 h-full min-h-[300px]" />
            ) : items.length === 0 ? (
              <div className="col-span-3 flex h-full min-h-[300px] flex-col items-center justify-center text-[#BABCBE]">
                <Icon icon="ph:info-light" className="mb-2 text-4xl" />
                <p className="text-sm font-medium">연관 상품이 존재하지 않습니다.</p>
              </div>
            ) : (
              items.map((item, idx) => (
                <button
                  key={`${item.itemcode}-${idx}`}
                  type="button"
                  onClick={() => setSelectedItemcode(item.itemcode)}
                  className="relative h-[116px] w-full overflow-hidden rounded-lg border border-[#E4E4E4] bg-[#F9FAFB] transition-opacity hover:opacity-80"
                >
                  <img
                    src={item.thumbnail}
                    alt="related item"
                    className="size-full object-cover"
                  />
                </button>
              ))
            )}
          </div>

          {hovering && hoverSide === "top" && showUp && (
            <button
              onClick={scrollUp}
              className="absolute left-1/2 top-0 -translate-x-1/2 px-2 py-2 rounded-lg bg-white shadow-[0_4px_8px_rgba(0,0,0,0.10)] border border-line-alt z-10"
            >
              <Icon
                icon="grommet-icons:form-previous"
                className="w-5 h-5 rotate-90 text-tx-neutral"
              />
            </button>
          )}

          {hovering && hoverSide === "bottom" && showDown && (
            <button
              onClick={scrollDown}
              className="absolute left-1/2 bottom-0 -translate-x-1/2 px-2 py-2 rounded-lg bg-white shadow-[0_4px_8px_rgba(0,0,0,0.10)] border border-line-alt z-10"
            >
              <Icon
                icon="grommet-icons:form-next"
                className="w-5 h-5 rotate-90 text-tx-neutral"
              />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
