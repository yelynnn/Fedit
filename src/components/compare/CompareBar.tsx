import { useEffect, useRef, useState } from "react";
import Toast from "@/components/common/Toast";
import { COMPARE_MAX, useCompareStore } from "@/stores/CompareStore";
import { useUIStore } from "@/stores/UIStore";
import { useProductStore } from "@/stores/ProductStore";
import cancelCircleFilledIcon from "@/assets/etc/cancelCircleFilledIcon.svg";
import add300Icon from "@/assets/etc/add300Icon.svg";
import arrowUp28Icon from "@/assets/etc/arrowUp28Icon.svg";
import arrowDown28Icon from "@/assets/etc/arrowDown28Icon.svg";

// 상품 분석 화면 하단의 "비교 담기" 바.
// - 얇은 바(높이 40px): 아직 아무것도 안 담았거나(기본), 펼친 바를 접었을 때.
//   오른쪽 위·아래 화살표(또는 바)를 눌러 펼치고 접는다.
// - 펼친 바(높이 80px): 담은 상품 카드(최대 4개) + 남은 칸("+ 담기") + 비교하기.
// "비교하기"는 2개 이상 담았을 때 상품 비교 화면(페이지)을 연다.

// 피그마 '비교 트레이 / 펼침' — 1px #E4E4E4 안쪽 선(사방), 직각, 그림자 0 -2px 12px 8%.
// 왼쪽은 사이드바 오른쪽 테두리(1px)와 맞닿아 선이 2px로 겹쳐 보이므로, 테두리는 안쪽 그림자로 그려
// 레이아웃 폭을 바꾸지 않고 왼쪽 선만 사이드바 선과 겹치게(같은 자리) 한다.
const BAR =
  "flex w-[calc(100%+1px)] -ml-px flex-shrink-0 items-center bg-white shadow-[inset_0_0_0_1px_#E4E4E4,0_-2px_12px_0_rgba(0,0,0,0.08)]";

export default function CompareBar() {
  const items = useCompareStore((s) => s.items);
  const remove = useCompareStore((s) => s.remove);
  const clear = useCompareStore((s) => s.clear);
  const showNotice = useUIStore((s) => s.showNotice);
  const setSelectedProductId = useProductStore((s) => s.setSelectedProductId);
  const collapsed = useCompareStore((s) => s.barCollapsed);
  const setCollapsed = useCompareStore((s) => s.setBarCollapsed);
  // 빈 바는 기본으로 얇게 두고, 화살표로 펼칠 수 있다
  const emptyOpen = useCompareStore((s) => s.barEmptyOpen);
  const setEmptyOpen = useCompareStore((s) => s.setBarEmptyOpen);
  const openPage = useCompareStore((s) => s.openPage);

  // "비교에 추가되었습니다" 토스트 — 담은 직후 3초. 삭제하기로 방금 담은 상품을 뺀다
  const [addedToast, setAddedToast] = useState<string | null>(null);
  // 담은 상품을 다시 빼면(취소) "비교에서 삭제되었습니다" 토스트 — 3초
  const [removedToast, setRemovedToast] = useState(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
  }, []);

  // 새로 담으면 접혀 있어도 펼쳐서 담긴 걸 보여주고, 다 비우면 얇은 바로 돌아간다
  const prevCountRef = useRef(items.length);
  useEffect(() => {
    if (items.length > prevCountRef.current) {
      setCollapsed(false);
      setAddedToast(items[items.length - 1].itemcode);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      setRemovedToast(false);
      toastTimerRef.current = setTimeout(() => setAddedToast(null), 3000);
    }
    if (items.length < prevCountRef.current) {
      setAddedToast(null);
      setRemovedToast(true);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => setRemovedToast(false), 3000);
    }
    if (items.length === 0 && prevCountRef.current > 0) setEmptyOpen(false);
    prevCountRef.current = items.length;
  }, [items, setCollapsed, setEmptyOpen]);

  // 2개 미만일 때 비교하기에 마우스를 올리거나 누르면 버튼 위에 안내를 잠깐(2.5초) 띄운다
  const [tipOpen, setTipOpen] = useState(false);
  const tipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showTip = () => {
    if (tipTimerRef.current) clearTimeout(tipTimerRef.current);
    setTipOpen(true);
    tipTimerRef.current = setTimeout(() => setTipOpen(false), 2500);
  };
  const hideTip = () => {
    if (tipTimerRef.current) clearTimeout(tipTimerRef.current);
    setTipOpen(false);
  };
  useEffect(() => () => {
    if (tipTimerRef.current) clearTimeout(tipTimerRef.current);
  }, []);

  const canCompare = items.length >= 2;
  const isThin = items.length === 0 ? !emptyOpen : collapsed;
  const expand = () => (items.length === 0 ? setEmptyOpen(true) : setCollapsed(false));
  const fold = () => (items.length === 0 ? setEmptyOpen(false) : setCollapsed(true));

  // 비교하기 — 얇은 바: 120×28(Title(sb)/xsmall), 펼친 바: 너비 116·패딩 8px 12px(Body(md)/medium).
  // 두 바 모두 2개 미만이면 회색 비활성(눌러도 넘어가지 않고, 올리면 위 안내).
  // 비활성 버튼은 마우스 이벤트를 받지 않아서 감싼 div에서 호버를 잡는다.
  const compareButton = (size: "thin" | "full") => {
    const active = canCompare;
    return (
    <div
      className="relative shrink-0"
      onMouseEnter={() => !canCompare && showTip()}
      onMouseLeave={hideTip}
    >
    {tipOpen && !canCompare && (
      // 툴팁 — Alpha/black75 배경, Body(md)/xsmall, 최대 300px·5줄, 아래 꼬리
      <div
        role="tooltip"
        // 피그마 9840-20841 — 둥글기 8px, 여백 8/4px, 꼬리 8×5px, 그림자 0 4px 8px 10%
        className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 flex -translate-x-1/2 flex-col items-center drop-shadow-[0_4px_8px_rgba(0,0,0,0.1)]"
      >
        <span className="line-clamp-5 w-max max-w-[300px] overflow-hidden rounded-md bg-black/75 px-2 py-1 text-center typo-body-xs text-white">
          2개부터 비교할 수 있어요
        </span>
        <span className="h-[5px] w-2 bg-black/75 [clip-path:polygon(0_0,100%_0,50%_100%)]" />
      </div>
    )}
    <button
      type="button"
      disabled={!active}
      onClick={(e) => {
        e.stopPropagation();
        openPage();
      }}
      // 피그마 9840-20845 — 여백 12/8px, 둥글기 8px, 16px·500. 펼친 바는 너비 116px.
      // 비활성은 Fill/Interaction/Inactive #F6F8FA + #A1A3A5
      className={`flex shrink-0 items-center justify-center gap-1.5 rounded-md px-3 py-2 text-center typo-body-md transition-colors ${
        size === "full" ? "w-[116px]" : ""
      } ${
        active
          ? "bg-fill-primary-normal text-white hover:bg-black"
          : "cursor-not-allowed bg-surface-basement text-text-normal-assistive"
      }`}
    >
      비교하기
    </button>
    </div>
    );
  };

  // 전체 삭제 — 담은 게 있을 때만, 비교하기 왼쪽 16px. Body(md)/small·밑줄, Text/Normal/Normal
  const clearButton =
    items.length > 0 ? (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          clear();
        }}
        className="flex h-7 shrink-0 items-center gap-1 rounded-full px-2 py-1 typo-body-sm text-tx-default underline [text-decoration-skip-ink:none] [text-underline-position:from-font]"
      >
        전체 삭제
      </button>
    ) : null;

  // 담은 개수 배지 — #242628, 둥글기 999px, 여백 8/3px, 14px·600 흰색 "2/4"
  const countBadge = (
    <span className="flex min-w-5 shrink-0 items-center overflow-hidden rounded-full bg-fill-primary-normal px-2 py-[3px] text-center typo-title-sm text-white whitespace-nowrap">
      {items.length}/{COMPARE_MAX}
    </span>
  );

  // Title(sb)/small — 14px·600·143%·-0.07px, #242628
  const title = (
    <span className="typo-title-sm text-text-normal-normal">비교 담기</span>
  );

  return (
    <div className="relative flex-shrink-0 w-full">
      {addedToast && (
        // 바 바로 위 13px 가운데. Overlay/Dim-Strong 배경, Title(sb)/medium
        <Toast
          position="absolute bottom-full left-1/2 z-30 mb-[13px] -translate-x-1/2"
          buttonText="삭제하기"
          onButtonClick={() => {
            remove(addedToast);
            setAddedToast(null);
          }}
        >
          비교에 추가되었습니다
        </Toast>
      )}
      {removedToast && (
        <Toast showIcon={false} position="absolute bottom-full left-1/2 z-30 mb-[13px] -translate-x-1/2">
          비교에서 삭제되었습니다
        </Toast>
      )}
      {isThin ? (
        // 접힘 — 피그마 '비교 트레이 / 접힘': 왼쪽 아래 떠 있는 카드. 여백 16px, 둥글기 12px, 테두리 #E4E4E4,
        // 그림자 0 8px 32px 16%. [비교 담기 + 2/4 + ⌄] 와 비교하기 사이는 양 끝 정렬
        <div className="relative h-0">
          <div
            role="button"
            tabIndex={0}
            aria-expanded={false}
            onClick={expand}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && expand()}
            className="absolute bottom-4 left-4 z-20 flex w-[300px] cursor-pointer items-center justify-between overflow-hidden rounded-lg border border-line-alt bg-white p-4 shadow-[0_8px_32px_0_rgba(0,0,0,0.16)]"
          >
            <div className="flex items-center gap-1.5">
              <span className="typo-title-md text-text-normal-normal whitespace-nowrap">
                비교 담기
              </span>
              {countBadge}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  expand();
                }}
                aria-label="비교 바 펼치기"
                className="flex items-center justify-center p-2 overflow-hidden rounded-md size-10 hover:bg-fill-normal-interaction-hover"
              >
                <img src={arrowDown28Icon} alt="" className="size-7 shrink-0" />
              </button>
            </div>
            {compareButton("thin")}
          </div>
        </div>
      ) : (
        <div className={`${BAR} h-20 gap-3 pl-5 pr-3`}>
          {/* 담김 개수 — 너비 92px, 제목 아래 개수 배지, 간격 2px */}
          <div className="flex w-[92px] shrink-0 flex-col items-start justify-center gap-[2px] overflow-hidden">
            {title}
            {countBadge}
          </div>

          {/* 담은 상품 카드 — 220×48, 카드 사이 12px */}
          <div className="flex items-center flex-1 min-w-0 gap-3 overflow-x-auto hide-scrollbar">
            {items.map(({ itemcode, brand, product_name, thumbnail }) => (
              <div
                key={itemcode}
                // 담은 아이템 — 220×48, #F9FAFB, 테두리 #F6F8FA, 둥글기 8px, 여백 8px, 간격 8px
                className="flex h-12 w-[220px] flex-shrink-0 items-center gap-2 overflow-hidden rounded-md border border-line-normal-assistive bg-fill-normal-strong px-2"
              >
                <div
                  className="size-8 shrink-0 rounded-md bg-[lightgray] bg-center bg-cover bg-no-repeat"
                  style={thumbnail ? { backgroundImage: `url("${thumbnail}")` } : undefined}
                />
                {/* 브랜드 12px·500 #6F7173 / 상품명 12px·600 #3D3F41, 간격 1px */}
                <div className="flex h-[34px] min-w-0 flex-1 flex-col items-start justify-center gap-px overflow-hidden whitespace-nowrap">
                  <p className="typo-body-xs text-tx-alt">{brand || "-"}</p>
                  <p title={product_name} className="w-full truncate typo-title-xs text-tx-neutral">
                    {product_name}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => remove(itemcode)}
                  aria-label="비교에서 빼기"
                  className="flex items-center justify-center p-[2px] rounded-full size-6 shrink-0"
                >
                  <img src={cancelCircleFilledIcon} alt="" className="size-5 shrink-0" />
                </button>
              </div>
            ))}
            {items.length < COMPARE_MAX && (
              <button
                type="button"
                // 상품 목록으로 돌아가서 다른 상품을 고르게 한다
                onClick={() => {
                  setSelectedProductId(null);
                  showNotice("상품을 열고 '비교 추가'를 누르면 담겨요.");
                }}
                // 120×48, 패딩 4px 8px, 둥글기 8px, Title(sb)/xsmall, 배경 rgba(11,14,15,0.05), + 아이콘 18px
                className="flex h-12 w-[120px] flex-shrink-0 items-center justify-center gap-1 overflow-hidden rounded-md bg-fill-normal-interaction-hover px-2 py-1 typo-title-xs text-text-normal-neutral hover:bg-fill-normal-interaction-pressed"
              >
                <img src={add300Icon} alt="" className="size-[18px] shrink-0" />
                담기
              </button>
            )}
          </div>

          {/* CTA — 전체 삭제 · 비교하기 · 접기(40px, 28px 화살표), 간격 8px */}
          <div className="flex items-center flex-shrink-0 gap-2">
            {clearButton}
            {compareButton("full")}
            <button
              type="button"
              onClick={fold}
              aria-label="비교 바 접기"
              className="flex items-center justify-center p-2 overflow-hidden rounded-md size-10 hover:bg-fill-normal-interaction-hover"
            >
              <img src={arrowUp28Icon} alt="" className="size-7 shrink-0" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
