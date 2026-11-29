import { useState, useMemo, useCallback } from "react";
import Modal from "react-modal";
import { useFilterStore } from "@/stores/FilterStore";
import IconButton from "@/components/common/IconButton";
import cancel28Icon from "@/assets/etc/cancel28Icon.svg";
import search24Icon from "@/assets/etc/search24Icon.svg";
import check14WhiteIcon from "@/assets/etc/check14WhiteIcon.svg";
import forwardMedia20Icon from "@/assets/etc/forwardMedia20Icon.svg";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (brands: string[]) => void;
  alreadyAdded?: string[];
};

export default function BrandCompareModal({
  isOpen,
  onClose,
  onSubmit,
  alreadyAdded = [],
}: Props) {
  const brandList = useFilterStore((s) => s.brandList);
  const [selected, setSelected] = useState<string[]>([]);
  const [keyword, setKeyword] = useState("");

  const availableBrands = useMemo(
    () => brandList.filter((b) => !alreadyAdded.includes(b)),
    [brandList, alreadyAdded],
  );

  const visibleBrands = useMemo(() => {
    const k = keyword.trim().toLowerCase();
    return k
      ? availableBrands.filter((b) => b.toLowerCase().includes(k))
      : availableBrands;
  }, [keyword, availableBrands]);

  const toggleBrand = (brand: string) => {
    setSelected((prev) => {
      if (prev.includes(brand)) return prev.filter((b) => b !== brand);
      if (prev.length >= 2) return prev;
      return [...prev, brand];
    });
  };

  const handleClose = () => {
    setSelected([]);
    setKeyword("");
    onClose();
  };

  const handleSubmit = () => {
    if (selected.length === 0) return;
    onSubmit(selected);
    setSelected([]);
    setKeyword("");
    onClose();
  };

  const parentSelector = useCallback(
    () => document.getElementById("modal-root") as HTMLElement,
    [],
  );

  return (
    <Modal
      isOpen={isOpen}
      onRequestClose={handleClose}
      ariaHideApp={false}
      parentSelector={parentSelector}
      overlayClassName="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999]"
      // 피그마 9561-41954 — 720×740, 흰 바탕·1px #E4E4E4·둥글기 16, 좌우 24·위아래 28, 간격 16, Shadow/Modal 0 0 30 rgba(0,0,0,0.04)
      className="box-border flex h-[740px] max-h-[calc(100vh-32px)] w-[720px] max-w-[calc(100vw-32px)] flex-col gap-4 rounded-xl border border-[#E4E4E4] bg-white px-6 py-7 shadow-[0_0_30px_rgba(0,0,0,0.04)] outline-none"
      shouldCloseOnOverlayClick
    >
      <div className="flex min-h-0 w-full flex-1 flex-col gap-4">
        {/* 헤더 — 제목 20px 600 #0B0E0F, 설명 14px 500 #6F7173 (간격 4), 닫기 아이콘 버튼 lg(40) */}
        <div className="flex w-full items-center justify-between">
          <div className="flex flex-col gap-1">
            <h2 className="text-[20px] font-semibold leading-[1.4] tracking-[-0.24px] text-[#0B0E0F]">
              브랜드 비교 선택
            </h2>
            <p className="text-sm font-medium leading-[1.43] tracking-[-0.07px] text-[#6F7173]">
              최대 2개 브랜드를 비교분석할 수 있습니다.
            </p>
          </div>
          <IconButton
            icon={cancel28Icon}
            label="닫기"
            shape="box"
            size="lg"
            onClick={handleClose}
            className="shrink-0"
          />
        </div>

        {/* 검색 Bars lg — 높이 48·안쪽 12·둥글기 8·1px #E4E4E4, 16px 500, 안내 문구 #A1A3A5, 오른쪽 검색 아이콘 24 */}
        <label className="flex h-12 w-full shrink-0 items-center justify-between gap-2 rounded-md border border-[#E4E4E4] bg-white p-3">
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="브랜드를 입력하세요."
            className="min-w-0 flex-1 bg-transparent text-base font-medium leading-[1.5] tracking-[-0.08px] text-[#242628] caret-[#56585A] outline-none placeholder:text-[#A1A3A5]"
          />
          <img src={search24Icon} alt="" className="size-6 shrink-0" />
        </label>

        <div className="flex min-h-0 w-full flex-1 flex-col gap-4">
          {/* 개수 + 선택 슬롯 — 14px 500 #6F7173 / 슬롯 Chips: #242628·둥글기 4·좌우 8 위아래 4, 체크 14 + 14px 500 흰색 */}
          <div className="flex h-7 w-full items-center justify-between gap-2">
            <span className="text-sm font-medium leading-[1.43] tracking-[-0.07px] text-[#6F7173]">
              {availableBrands.length}개 브랜드
            </span>
            <div className="flex items-center gap-2">
              {[0, 1].map((i) =>
                selected[i] ? (
                  <button
                    key={i}
                    type="button"
                    onClick={() => toggleBrand(selected[i])}
                    aria-label={`${selected[i]} 선택 해제`}
                    className="flex items-center justify-center gap-1 rounded-sm bg-[#242628] px-2 py-1 text-sm font-medium leading-[1.43] tracking-[-0.07px] text-white whitespace-nowrap"
                  >
                    <img src={check14WhiteIcon} alt="" className="size-3.5 shrink-0" />
                    {selected[i]}
                  </button>
                ) : (
                  <span
                    key={i}
                    className="flex items-center justify-center rounded-sm bg-[#F6F8FA] px-2 py-1 text-sm font-medium leading-[1.43] tracking-[-0.07px] text-[#A1A3A5] whitespace-nowrap"
                  >
                    브랜드 {i + 1}
                  </span>
                ),
              )}
            </div>
          </div>

          {/* 브랜드 목록 — 4열(159px)·간격 12, Chips: #F9FAFB·1px #E4E4E4·둥글기 8·좌우 16 위아래 8, 16px 500 #3D3F41 */}
          <div className="min-h-0 w-full flex-1 overflow-y-auto">
            {brandList.length === 0 ? (
              <div className="py-8 text-center text-sm font-medium text-[#6F7173]">
                선택된 브랜드가 없어요.
                <br />
                브랜드 필터에서 브랜드를 먼저 추가해주세요.
              </div>
            ) : visibleBrands.length === 0 ? (
              <div className="py-8 text-center text-sm font-medium text-[#6F7173]">
                {keyword ? "검색 결과가 없어요." : "추가 가능한 브랜드가 없어요."}
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-3">
                {visibleBrands.map((brand) => {
                  const isChecked = selected.includes(brand);
                  const isDisabled = !isChecked && selected.length >= 2;
                  return (
                    <button
                      key={brand}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => toggleBrand(brand)}
                      className={`flex min-w-0 items-center justify-center rounded-md border px-4 py-2 text-base leading-[1.5] tracking-[-0.08px] transition-colors ${
                        isChecked
                          ? "border-[#242628] bg-white font-semibold text-[#242628]"
                          : isDisabled
                            ? "cursor-not-allowed border-[#E4E4E4] bg-[#F9FAFB] font-medium text-[#BABCBE]"
                            : "border-[#E4E4E4] bg-[#F9FAFB] font-medium text-[#3D3F41] hover:bg-[#F6F8FA]"
                      }`}
                    >
                      <span className="truncate">{brand}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal button/2/Vertical — 주 버튼 높이 46·둥글기 8 (비활성 #F6F8FA / #A1A3A5), 아래 '선택 초기화하기' 16px 600 #56585A + 아이콘 20, 간격 4 */}
      <div className="flex w-full shrink-0 flex-col items-center gap-1">
        <button
          type="button"
          onClick={handleSubmit}
          disabled={selected.length === 0}
          className={`flex h-[46px] w-full items-center justify-center rounded-md px-3 py-2 text-base font-semibold leading-[1.5] tracking-[-0.08px] transition-colors ${
            selected.length > 0
              ? "bg-[#242628] text-white hover:bg-[#3D3F41]"
              : "cursor-not-allowed bg-[#F6F8FA] text-[#A1A3A5]"
          }`}
        >
          {selected.length > 0
            ? `${selected.length}개 브랜드 비교하기`
            : "브랜드를 선택해주세요"}
        </button>
        <button
          type="button"
          onClick={() => setSelected([])}
          className="flex h-[46px] w-full items-center justify-center gap-1 rounded-md px-3 py-2 text-base font-semibold leading-[1.5] tracking-[-0.08px] text-[#56585A]"
        >
          <img src={forwardMedia20Icon} alt="" className="size-5 shrink-0" />
          선택 초기화하기
        </button>
      </div>
    </Modal>
  );
}
