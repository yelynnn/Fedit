import { useState } from "react";
import { GetColorRelatedProducts, type ColorProductItem } from "@/apis/ColorAPI";
import RelatedItemModal from "./RelatedItemModal";
import IconButton from "@/components/common/IconButton";
import cancelSmall24Icon from "@/assets/etc/cancelSmall24Icon.svg";

interface ColorData {
  name: string;
  size: number;
  fill: string;
}

interface ColorBarProps {
  title?: string;
  // "전체(ALL)" 블록은 브랜드 하나가 아니라, 사용자가 선택한 모든 브랜드를
  // brand=A&brand=B... 로 반복 전송해야 한다 — 배열로 넘기면 그렇게 처리한다.
  brand?: string | string[];
  data?: ColorData[];
  onClose?: () => void;
  /** 색상 분석의 연도·시즌 조건 — 관련 상품도 같은 기간으로 조회한다 */
  period?: { year?: string; season?: string };
}

export default function ColorBar({ title, brand, data, onClose, period }: ColorBarProps) {
  const chartData = data && data.length > 0 ? data : [];
  const [modalOpen, setModalOpen] = useState(false);
  const [modalItems, setModalItems] = useState<ColorProductItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const handleRelatedItemClick = async (colorHex: string) => {
    const targetBrand = brand ?? title ?? "";
    const hasBrand = Array.isArray(targetBrand)
      ? targetBrand.length > 0
      : !!targetBrand;
    if (!hasBrand || !colorHex) return;

    setModalItems([]);
    setModalOpen(true);
    setIsLoading(true);
    try {
      const items = await GetColorRelatedProducts({
        brand: targetBrand,
        color_hex: colorHex,
        year: period?.year,
        season: period?.season,
      });
      setModalItems(items);
    } catch {
      setModalItems([]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* 색상 비중 비교 리스트형(피그마 5906-65815) — 행 높이 48(피그마 안쪽 선 기준이라 위아래 9px+1px 선) — 카드 #F9FAFB·1px #F6F8FA·둥글기 12px·안쪽 16px·간격 16px */}
      <div className="flex w-full flex-col gap-4 rounded-lg border border-[#F6F8FA] bg-[#F9FAFB] p-4">
        <div className="flex h-6 w-full items-center justify-between gap-2">
          <h2 className="min-w-0 truncate text-base font-semibold leading-[1.5] tracking-[-0.08px] text-[#242628]">
            {title}
          </h2>
          {onClose && (
            <IconButton
              icon={cancelSmall24Icon}
              label="닫기"
              shape="box"
              size="md"
              onClick={onClose}
              className="-my-[5px] shrink-0"
            />
          )}
        </div>

        <div className="flex w-full flex-col gap-2">
          {chartData.map((item, index) => (
            <div
              key={`${item.name}-${index}`}
              className="relative flex w-full items-center justify-between gap-2 overflow-hidden rounded-lg border border-[#E4E4E4] bg-white px-3 py-[9px]"
            >
              {/* 비중 막대 — #F4FFEE, 행 높이 전체 */}
              <div
                className="absolute inset-y-0 left-0 bg-[#F4FFEE] transition-all duration-500 ease-out"
                style={{ width: `${item.size}%` }}
              />

              <div className="relative flex min-w-0 items-center gap-3">
                <div
                  className="size-5 shrink-0 rounded-full"
                  style={{ backgroundColor: item.fill }}
                />
                <span className="truncate whitespace-nowrap text-sm font-semibold leading-[1.43] tracking-[-0.07px] text-[#242628]">
                  {item.name}
                </span>
              </div>

              <div className="relative flex shrink-0 items-center gap-4">
                <span className="whitespace-nowrap text-sm font-semibold leading-[1.43] tracking-[-0.07px] text-[#242628]">
                  {item.size}%
                </span>
                {/* Box Buttons — 높이 28·좌우 8·둥글기 8, 바탕 rgba(11,14,15,0.05), 12px 600 #3D3F41 */}
                <button
                  type="button"
                  onClick={() => handleRelatedItemClick(item.fill)}
                  className="flex h-7 items-center justify-center rounded-md bg-[rgba(11,14,15,0.05)] px-2 py-1 text-xs font-semibold leading-[1.33] text-[#3D3F41] whitespace-nowrap transition-colors hover:bg-[rgba(11,14,15,0.08)] active:bg-[rgba(11,14,15,0.12)]"
                >
                  관련 아이템
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <RelatedItemModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        items={modalItems}
        isLoading={isLoading}
      />
    </>
  );
}
