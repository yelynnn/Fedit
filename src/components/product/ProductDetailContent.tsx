import { useEffect, useMemo, useRef, useState } from "react";
import Toast from "@/components/common/Toast";
import LoadingMotion from "@/components/common/LoadingMotion";
import { Icon } from "@iconify/react/dist/iconify.js";
import { useProductStore } from "@/stores/ProductStore";
import {
  GetDetailInfo,
  GetProductByItemCode,
  GetRelatedItemInfo,
} from "@/apis/AnalysisAPI";
import {
  GetTrendIndex,
  GetTrendSimilar,
  GetTrendSnapshot,
} from "@/apis/DashBoardAPI";
import {
  PostCreateBoard,
  PostAddBoardItem,
  DeleteBoardItem,
  GetBoardList,
  GetBoardItems,
  type BoardListItem,
} from "@/apis/BoardAPI";
import type { ApiDetail } from "@/types/Product";
import type {
  TrendSnapshotDetailDto,
  TrendSimilarItemDto,
} from "@/types/Main";
import DetailItem from "./DetailItem";
import defaultImg from "@/assets/logo/defaultImg.svg";
import AIAnalysisBox from "./AIAnalysisBox";
import TrendIndexCard from "./trendCard/TrendIndexCard";
import { ZONE_LABELS } from "./trendCard/trendCardModel";
import type { TrendCardDto } from "@/types/Main";
import SizeChartBox from "./SizeChartBox";
import { formatSalesCount } from "@/lib/utils";
import { getDisplayPrices } from "@/lib/price";
import { trackFolderSave, trackProductDetailViewed } from "@/lib/analytics";
import arrowBackWhiteIcon from "@/assets/etc/arrowBackWhiteIcon.svg";
import openInNewWhiteIcon from "@/assets/etc/openInNewWhiteIcon.svg";
import slashIcon from "@/assets/etc/slashIcon.svg";

const hasValue = (v: string | string[] | undefined | null) =>
  Array.isArray(v)
    ? v.filter((s) => s.trim() !== "" && s.toLowerCase() !== "nan").length > 0
    : !!v && v.trim() !== "" && v.toLowerCase() !== "nan";


type RelatedItem = { itemcode?: string; product_image_url?: string };
type Props = {
  product?: ApiDetail | null;
  itemcodeOverride?: string;
  onClose?: () => void;
  onItemClick?: (id: string) => void;
  // 랭킹 목록처럼 itemcode 없이 temp_item_id로만 조회한 상품 — 이미 받아온
  // /trend 스냅샷을 그대로 넣어 보여준다. itemcode가 없어 보드 저장·유사
  // 상품 조회는 할 수 없으니 그 UI는 숨긴다.
  previewSnapshot?: TrendSnapshotDetailDto;
};

// /trend 스냅샷을 상세 모달이 쓰는 ApiDetail 모양으로 변환한다. 가격·평점·
// 판매 지표는 별도 블록이 아니라 vlm 안에 같이 들어있다(VLM 미분석이면
// vlm 자체가 null이라 다 같이 비어있다). current_price가 없으면(세일 중이
// 아니면) regular_price를 대신 넣어서 기존 가격 표시 로직이 그대로 동작하게 한다.
function mapSnapshotToApiDetail(snapshot: TrendSnapshotDetailDto): ApiDetail {
  const vlm = snapshot.vlm;
  return {
    itemcode: snapshot.itemcode ?? "",
    product_name: snapshot.product_name,
    gender: vlm?.gender ?? null,
    brand: snapshot.brand,
    categories: snapshot.category ? [{ category: snapshot.category }] : [],
    thumbnail: snapshot.thumbnail,
    front_image_url: null,
    current_price:
      vlm?.current_price != null
        ? String(vlm.current_price)
        : vlm?.regular_price != null
          ? String(vlm.regular_price)
          : null,
    regular_price: vlm?.regular_price != null ? String(vlm.regular_price) : null,
    discount_rate: vlm?.discount_rate ?? null,
    reviews: vlm?.review_count ?? null,
    rating: vlm?.rating ?? null,
    vlm: {
      length: vlm?.length ?? "",
      material: vlm?.material ?? "",
      neckline: vlm?.neckline ?? "",
      sleeve: vlm?.sleeve ?? "",
      fit: vlm?.fit ?? "",
      pattern: vlm?.pattern ?? "",
      detail: vlm?.detail_category ? [vlm.detail_category] : [],
      color: vlm?.color ? [vlm.color] : [],
    },
    release_date: null,
    ai_description: vlm?.ai_description ?? null,
    product_detail_url: snapshot.product_detail_url,
    views: vlm?.views ?? null,
    sales: vlm?.sales ?? null,
    platform: snapshot.platform,
  };
}

// 수영복·이너웨어는 VLM 이 아니라 사람이 속성을 채워 넣는다. 넥라인 칸에 상의 형태(홀터넥·반두·몰드컵 등),
// 기장 칸에 하의 형태(하이컷·하이웨이스트·치키 등)를 담으므로 그 대분류일 때만 이름을 바꿔 보여 준다.
// 이너웨어는 핏 칸에 서포트(노와이어·와이어·볼륨패드·접착식 등)를 담는다.
// 단 이너웨어 > 잠옷·홈웨어는 일반 옷처럼 VLM 속성(넥라인·기장·핏)을 그대로 쓰므로 이름을 바꾸지 않는다.
const SWIMWEAR_MAIN_CATEGORY = "수영복";
const INNERWEAR_MAIN_CATEGORY = "이너웨어";
const SLEEPWEAR_CATEGORY = "잠옷·홈웨어";

function hasMainCategory(detail: ApiDetail, name: string): boolean {
  return (detail.categories ?? []).some(
    (c) =>
      c?.main_category === name &&
      !(name === INNERWEAR_MAIN_CATEGORY && c?.category === SLEEPWEAR_CATEGORY),
  );
}

function usesShapeLabels(detail: ApiDetail): boolean {
  return (
    hasMainCategory(detail, SWIMWEAR_MAIN_CATEGORY) ||
    hasMainCategory(detail, INNERWEAR_MAIN_CATEGORY)
  );
}

function isInnerwear(detail: ApiDetail): boolean {
  return hasMainCategory(detail, INNERWEAR_MAIN_CATEGORY);
}

export default function ProductDetailContent({
  product,
  itemcodeOverride,
  onClose,
  onItemClick,
  previewSnapshot,
}: Props = {}) {
  const {
    setSelectedProductId,
    selectedProductId,
    setModalProductId,
    setModalTrendSnapshot,
  } = useProductStore((s) => s);
  const effectiveId = itemcodeOverride ?? selectedProductId;
  const [detailData, setDetailData] = useState<ApiDetail | null>(null);
  const setSelectedProductMeta = useProductStore((s) => s.setSelectedProductMeta);
  // 상품 분석 화면 안에서 연 상세(모달이 아님)면 헤더(경로·상품 정보·통합
  // 지수·내 보드에 저장)에 쓸 정보를 올린다. 이때 상세 안의 폴더 저장 UI는
  // 헤더로 옮겨 가서 숨긴다(모달 상세에는 그대로 남는다).
  const isInPageDetail = !itemcodeOverride && !previewSnapshot;
  const [loading, setLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [related, setRelated] = useState<RelatedItem[]>([]);
  // 랭킹 상품(previewSnapshot) 상세일 때만 /trend/{id}/similar로 채운다.
  const [trendSimilar, setTrendSimilar] = useState<TrendSimilarItemDto[]>([]);
  const [cardResult, setCardResult] = useState<{ itemcode: string; card: TrendCardDto | null } | null>(null);
  const [trendSnapshot, setTrendSnapshot] =
    useState<TrendSnapshotDetailDto | null>(null);
  const [isTrendLoading, setIsTrendLoading] = useState(false);

  const [boards, setBoards] = useState<BoardListItem[]>([]);
  const [selectedBoardId, setSelectedBoardId] = useState<number | null>(null);
  const [savedItemcodes, setSavedItemcodes] = useState<Set<string>>(new Set());
  const [boardDropdownOpen, setBoardDropdownOpen] = useState(false);
  const [createBoardOpen, setCreateBoardOpen] = useState(false);
  const [newBoardName, setNewBoardName] = useState("");
  const [createBoardError, setCreateBoardError] = useState<string | null>(null);
  const [isCreatingBoard, setIsCreatingBoard] = useState(false);
  const [toast, setToast] = useState<{
    boardName: string;
    imageUrl: string;
  } | null>(null);
  const boardDropdownRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const relatedScrollRef = useRef<HTMLDivElement>(null);
  const [relatedHovering, setRelatedHovering] = useState(false);
  const [relatedShowLeft, setRelatedShowLeft] = useState(false);
  const [relatedShowRight, setRelatedShowRight] = useState(false);
  const [relatedHoverSide, setRelatedHoverSide] = useState<
    "left" | "right" | null
  >(null);

  const selectedBoard =
    boards.find((b) => b.boardId === selectedBoardId) ?? null;
  const isSaved = !!(effectiveId && savedItemcodes.has(effectiveId));

  useEffect(() => {
    GetBoardList()
      .then((list) => {
        setBoards(list);
        setSelectedBoardId((prev) => prev ?? list[0]?.boardId ?? null);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedBoardId) {
      setSavedItemcodes(new Set());
      return;
    }
    let canceled = false;
    GetBoardItems(selectedBoardId)
      .then((items) => {
        if (!canceled) setSavedItemcodes(new Set(items.map((i) => i.itemcode)));
      })
      .catch(() => {
        if (!canceled) setSavedItemcodes(new Set());
      });
    return () => {
      canceled = true;
    };
  }, [selectedBoardId]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        boardDropdownRef.current &&
        !boardDropdownRef.current.contains(e.target as Node)
      ) {
        setBoardDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelectBoard = (boardId: number) => {
    setSelectedBoardId(boardId);
    setBoardDropdownOpen(false);
  };

  const closeCreateBoard = () => {
    setCreateBoardOpen(false);
    setCreateBoardError(null);
  };

  const handleCreateBoard = async () => {
    if (!newBoardName.trim() || isCreatingBoard) return;
    setIsCreatingBoard(true);
    setCreateBoardError(null);
    try {
      const trimmedName = newBoardName.trim();
      const created = await PostCreateBoard(trimmedName);
      const newBoard: BoardListItem = {
        boardId: created.boardId,
        name: trimmedName,
        itemCount: 0,
        createdAt: new Date().toISOString(),
        recentThumbnails: [],
      };
      setBoards((prev) => [...prev, newBoard]);
      setSelectedBoardId(newBoard.boardId);
      setNewBoardName("");
      setCreateBoardOpen(false);
    } catch (error: any) {
      setCreateBoardError(error.message);
    } finally {
      setIsCreatingBoard(false);
    }
  };

  const handleSave = async () => {
    if (!effectiveId) return;
    if (!selectedBoard) {
      setCreateBoardOpen(true);
      return;
    }
    if (isSaved) return;
    try {
      await PostAddBoardItem(selectedBoard.boardId, effectiveId);
      setSavedItemcodes((prev) => new Set(prev).add(effectiveId));
      trackFolderSave(
        effectiveId,
        detailData?.brand,
        detailData?.categories?.[0]?.main_category ??
          detailData?.categories?.[0]?.category,
      );
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      setToast({
        boardName: selectedBoard.name,
        imageUrl: detailData?.thumbnail || detailData?.front_image_url || "",
      });
      toastTimerRef.current = setTimeout(() => setToast(null), 3000);
    } catch {
      // 무시
    }
  };

  const updateRelatedScrollButtons = () => {
    const el = relatedScrollRef.current;
    if (!el) return;
    setRelatedShowLeft(el.scrollLeft > 0);
    setRelatedShowRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
  };

  const scrollRelatedLeft = () => {
    relatedScrollRef.current?.scrollBy({ left: -300, behavior: "smooth" });
    setTimeout(updateRelatedScrollButtons, 250);
  };

  const scrollRelatedRight = () => {
    relatedScrollRef.current?.scrollBy({ left: 300, behavior: "smooth" });
    setTimeout(updateRelatedScrollButtons, 250);
  };

  const onRelatedMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const half = rect.width / 2;
    setRelatedHoverSide(e.clientX - rect.left < half ? "left" : "right");
  };

  useEffect(() => {
    updateRelatedScrollButtons();
  }, [related, trendSimilar]);

  // 랭킹 유사 상품 카드 클릭 — source에 따라 다른 상세로 갈아끼운다.
  // RANKING → /trend/{trend_id} 스냅샷 모달, PRODUCT → /product/{item_code} 모달.
  const handleTrendSimilarClick = async (item: TrendSimilarItemDto) => {
    if (item.source === "RANKING") {
      if (item.trend_id == null) return;
      try {
        const snapshot = await GetTrendSnapshot(item.trend_id);
        if (snapshot) setModalTrendSnapshot(snapshot);
      } catch {
        // 무시 — 모달을 열지 않는다.
      }
    } else if (item.item_code) {
      setModalTrendSnapshot(null);
      setModalProductId(item.item_code);
    }
  };

  const handleUndoSave = async () => {
    if (!effectiveId || !selectedBoard) return;
    try {
      await DeleteBoardItem(selectedBoard.boardId, effectiveId);
      setSavedItemcodes((prev) => {
        const next = new Set(prev);
        next.delete(effectiveId);
        return next;
      });
    } catch {
      // 무시
    }
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(null);
  };

  useEffect(() => {
    setDetailError(null);
    if (previewSnapshot) {
      const mapped = mapSnapshotToApiDetail(previewSnapshot);
      setDetailData(mapped);
      trackProductDetailViewed(
        mapped.itemcode || String(previewSnapshot.temp_item_id ?? "unknown"),
        mapped.brand,
        mapped.categories?.[0]?.main_category ?? mapped.categories?.[0]?.category,
      );
      return;
    }
    if (!effectiveId) return;

    if (product && product.itemcode === effectiveId) {
      setDetailData(product);
      trackProductDetailViewed(
        effectiveId,
        product.brand,
        product.categories?.[0]?.main_category ?? product.categories?.[0]?.category,
      );
      return;
    }

    let canceled = false;
    (async () => {
      try {
        setLoading(true);
        const res: ApiDetail = itemcodeOverride
          ? await GetProductByItemCode(effectiveId)
          : await GetDetailInfo({ itemcode: effectiveId });
        if (!canceled) {
          setDetailData(res ?? null);
          if (res) {
            trackProductDetailViewed(
              effectiveId,
              res.brand,
              res.categories?.[0]?.main_category ?? res.categories?.[0]?.category,
            );
          }
        }
      } catch (error: any) {
        if (canceled) return;
        setDetailData(null);
        // 관심 브랜드로 제한된 뒤로는, 관심 브랜드가 아닌 상품을 열면
        // 403(PLATFORM_RESTRICTED)이 온다. 조용히 빈 화면을 보여주는 대신
        // 이유를 알려준다.
        setDetailError(
          error?.response?.data?.message ||
            "이 상품은 조회할 수 없어요. 선택한 관심 브랜드의 상품만 볼 수 있어요.",
        );
      } finally {
        if (!canceled) setLoading(false);
      }
    })();
    return () => {
      canceled = true;
    };
  }, [effectiveId, product, itemcodeOverride, previewSnapshot]);

  useEffect(() => {
    if (!effectiveId) return;
    let canceled = false;
    (async () => {
      try {
        const res = await GetRelatedItemInfo({ itemcode: effectiveId });
        const items = Array.isArray(res)
          ? res
          : (res as any)?.related_item || [];
        if (!canceled) setRelated(items as RelatedItem[]);
      } catch {
        if (!canceled) setRelated([]);
      }
    })();
    return () => {
      canceled = true;
    };
  }, [effectiveId]);

  // 랭킹 상품 상세(previewSnapshot)는 /trend/{id}/similar로 유사 상품을 받는다.
  // 상세와 분리해서 지연 호출 — 임베딩 검색 왕복이 있어 느릴 수 있다. 빈
  // 배열([])이면 아직 VLM 분석 전이라 섹션 자체를 숨긴다.
  useEffect(() => {
    if (!previewSnapshot) {
      setTrendSimilar([]);
      return;
    }
    let canceled = false;
    GetTrendSimilar(previewSnapshot.temp_item_id, 10)
      .then((res) => {
        if (!canceled) setTrendSimilar(res ?? []);
      })
      .catch(() => {
        if (!canceled) setTrendSimilar([]);
      });
    return () => {
      canceled = true;
    };
  }, [previewSnapshot]);

  useEffect(() => {
    if (previewSnapshot) {
      setTrendSnapshot(previewSnapshot);
      return;
    }
    if (!effectiveId) {
      setTrendSnapshot(null);
      return;
    }
    let canceled = false;
    setIsTrendLoading(true);
    GetTrendIndex(effectiveId)
      .then((res) => {
        if (!canceled) setTrendSnapshot(res);
      })
      .catch(() => {
        if (!canceled) setTrendSnapshot(null);
      })
      .finally(() => {
        if (!canceled) setIsTrendLoading(false);
      });
    return () => {
      canceled = true;
    };
  }, [effectiveId, previewSnapshot]);

  useEffect(() => {
    if (!isInPageDetail || !detailData) return;
    // 상단 '통합 지수' 배지: 트렌드 카드와 같은 기준. 랭킹 상품만 점수를 보이고, 집계 전·자사몰은 숨긴다.
    // 카드를 못 받은 상품(확장 상품 등)만 예전 스냅샷 지수를 쓴다.
    // 다른 상품으로 넘어가는 중이면 이전 상품 값이 섞이지 않게 같은 상품일 때만 쓴다
    const cardRes = cardResult?.itemcode === detailData.itemcode ? cardResult : undefined;
    let score: number | null = null;
    let band: string | null = null;
    if (cardRes?.card) {
      if (cardRes.card.mode === "ranked" && cardRes.card.score != null) {
        score = cardRes.card.score;
        band = ZONE_LABELS.find((z) => z.zone === cardRes.card?.zone)?.label ?? null;
      }
    } else if (cardRes) {
      const index =
        trendSnapshot?.itemcode === detailData.itemcode ? trendSnapshot.integrated_index : undefined;
      score = index?.score ?? null;
      band = index?.band ?? null;
    }
    setSelectedProductMeta({
      itemcode: detailData.itemcode,
      name: detailData.product_name,
      brand: detailData.brand,
      imageUrl: detailData.thumbnail || detailData.front_image_url || null,
      mainCategory: detailData.categories?.[0]?.main_category ?? null,
      category: detailData.categories?.[0]?.category ?? null,
      trendScore: score,
      trendBand: band,
    });
  }, [isInPageDetail, detailData, trendSnapshot, cardResult, setSelectedProductMeta]);

  const mainCategory = useMemo(
    () => detailData?.categories?.[0]?.main_category ?? "",
    [detailData],
  );
  const subCategory = useMemo(
    () => detailData?.categories?.[0]?.category ?? "",
    [detailData],
  );

  const displayPrices = getDisplayPrices(detailData ?? {});

  // "유사한 스타일 아이템" 섹션은 정식 상품(itemcode)이든 랭킹 상품
  // (previewSnapshot)이든 이미지만 나열하는 동일한 UI를 쓴다. 데이터 소스와
  // 클릭 동작만 갈린다.
  const similarItems = previewSnapshot
    ? trendSimilar.map((item, idx) => ({
        key:
          item.source === "RANKING"
            ? `r-${item.trend_id ?? idx}`
            : `p-${item.item_code ?? idx}`,
        image: item.thumbnail || defaultImg,
        onClick: () => handleTrendSimilarClick(item),
      }))
    : related.map((r, idx) => ({
        key: r.itemcode || String(idx),
        image: r.product_image_url || defaultImg,
        onClick: () =>
          r.itemcode &&
          (onItemClick
            ? onItemClick(r.itemcode)
            : setSelectedProductId(r.itemcode)),
      }));
  // 랭킹 상품은 유사 상품이 비면(아직 VLM 분석 전) 섹션을 숨기고, 정식
  // 상품은 기존처럼 섹션 자체는 항상 노출한다.
  const showSimilarSection = previewSnapshot
    ? similarItems.length > 0
    : true;

  // const getPlatformLabel = (platform: string) => {
  //   const p = platform.toLowerCase();
  //   if (p.includes("무신사")) return "무";
  //   if (p.includes("wconcept") || p.includes("w컨셉")) return "W";
  //   if (p.includes("29cm")) return "29";
  //   return p;
  // };

  if (!effectiveId && !detailData) return null;

  return (
    <div className="relative bg-white rounded-2xl">
      {loading ? (
        <LoadingMotion label="상세 정보를 불러오는 중…" className="p-10" />
      ) : !detailData && detailError ? (
        <div className="flex flex-col items-center gap-3 p-10 text-center">
          <Icon
            icon="ph:lock-simple-bold"
            className="w-8 h-8 text-icon-alt"
          />
          <p className="typo-label-sm text-tx-alt">{detailError}</p>
        </div>
      ) : (
        detailData && (
          <>
            <section className="flex flex-col gap-5 mb-6 lg:flex-row">
              {/* 피그마 Image Box(9999-35956) — 둥글기 4px, 넘침 잘림 */}
              <div className="relative flex-shrink-0 w-[400px] h-[530px] overflow-hidden rounded-sm bg-fill-bg-strong">
                <img
                  src={
                    detailData.thumbnail ||
                    detailData.front_image_url ||
                    defaultImg
                  }
                  onError={(e) => {
                    // 썸네일 URL이 깨지면 이미지가 찌그러져 오버레이 버튼이
                    // 밖으로 튀어나온다 — 기본 이미지로 교체(무한 루프 방지).
                    const img = e.currentTarget;
                    if (img.dataset.fallback) return;
                    img.dataset.fallback = "true";
                    img.src = defaultImg;
                  }}
                  className="pointer-events-none w-full h-full object-cover rounded-sm"
                  alt="product"
                />

                <div className="absolute flex items-center justify-between top-4 left-4 right-4">
                  <button
                    onClick={() =>
                      onClose ? onClose() : setSelectedProductId(null)
                    }
                    // 피그마 9999-36111 — 34×34px, Overlay/Dim rgba(0,0,0,0.5), 여백 4px(아이콘 5px 안쪽), 둥글기 8px, 흰 화살표 24px
                    aria-label="목록으로"
                    className="flex items-center justify-center p-1 overflow-hidden rounded-md size-[34px] shrink-0 bg-black/50"
                  >
                    <img src={arrowBackWhiteIcon} alt="" className="size-6 shrink-0" />
                  </button>

                  {detailData.product_detail_url && (
                    <a
                      href={detailData.product_detail_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      // 피그마 9999-36112 — 높이 34px, 여백 2px 8px, 가운데 정렬, 간격 4px, 둥글기 8px,
                      // Overlay/Dim 배경, 14px·500 흰색 + 18px 아이콘
                      className="flex h-[34px] shrink-0 items-center justify-center gap-1 px-2 py-[2px] rounded-md bg-black/50 typo-body-sm text-white whitespace-nowrap"
                    >
                      상세페이지
                      <img src={openInNewWhiteIcon} alt="" className="size-[18px] shrink-0" />
                    </a>
                  )}
                </div>

                {/* {detailData.platform && (
                  <div className="absolute bottom-4 left-4">
                    <div className="flex items-center justify-center w-5 h-5 typo-body-xs text-white rounded bg-tx-neutral">
                      {getPlatformLabel(detailData.platform)}
                    </div>
                  </div>
                )} */}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between ">
                  {/* 피그마 9999-36121 — 브랜드(14px·500 #242628) 아래 카테고리 경로(14px·500 #3D3F41, 사이 20px 사선 아이콘), 간격 4px */}
                  <div className="flex flex-col items-start gap-1 mb-4">
                    <span className="typo-body-sm text-tx-default whitespace-nowrap">
                      {detailData.brand || "-"}
                    </span>
                    <div className="flex items-center typo-body-sm text-tx-neutral whitespace-nowrap">
                      {mainCategory && <span>{mainCategory}</span>}
                      {mainCategory && subCategory && (
                        <img src={slashIcon} alt="" className="size-5 shrink-0" />
                      )}
                      {subCategory && <span>{subCategory}</span>}
                    </div>
                  </div>
                  {!previewSnapshot && !isInPageDetail && (
                    <div className="flex items-center gap-2">
                      <div className="relative" ref={boardDropdownRef}>
                        <div
                          className="flex items-center gap-1 cursor-pointer group"
                          onClick={() => setBoardDropdownOpen((prev) => !prev)}
                        >
                          <span className="typo-title-sm transition-colors text-tx-neutral group-hover:text-tx-default">
                            {selectedBoard?.name ?? "폴더명"}
                          </span>
                          <Icon
                            icon="mingcute:down-line"
                            className="w-5 h-5 transition-colors text-tx-neutral group-hover:text-tx-default"
                          />
                        </div>

                        {boardDropdownOpen && (
                          <div className="absolute right-0 z-50 w-48 mt-2 overflow-hidden bg-white border shadow-lg top-full rounded-xl border-line-divider">
                            <div className="overflow-y-auto max-h-48">
                              {boards.length === 0 ? (
                                <div className="px-4 py-3 typo-label-sm text-tx-assistive">
                                  보드가 없습니다
                                </div>
                              ) : (
                                boards.map((b) => (
                                  <button
                                    key={b.boardId}
                                    onClick={() => handleSelectBoard(b.boardId)}
                                    className={`w-full text-left px-4 py-3 typo-label-sm hover:bg-surface-base transition-colors ${
                                      selectedBoard?.boardId === b.boardId
                                        ? "font-semibold text-tx-default"
                                        : "text-tx-neutral"
                                    }`}
                                  >
                                    {b.name}
                                  </button>
                                ))
                              )}
                            </div>
                            <div className="border-t border-line-divider">
                              <button
                                onClick={() => {
                                  setBoardDropdownOpen(false);
                                  setCreateBoardOpen(true);
                                }}
                                className="flex items-center w-full gap-2 px-4 py-3 typo-label-sm text-left transition-colors text-tx-neutral hover:bg-surface-base"
                              >
                                <Icon icon="ph:plus" className="w-4 h-4" />
                                보드 만들기
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      <button
                        onClick={handleSave}
                        className="flex items-center gap-1 px-3 py-2 typo-title-md text-white rounded-md bg-fill-primary"
                      >
                        {isSaved ? "저장됨" : "저장하기"}
                      </button>
                    </div>
                  )}
                </div>

                {/* 상품명 — Headline, Text/Normal/Strong, 2줄 넘으면 말줄임 */}
                <h1
                  title={detailData.product_name}
                  className="mb-5 self-stretch line-clamp-2 overflow-hidden text-ellipsis break-all typo-headline text-tx-strong"
                >
                  {detailData.product_name}
                </h1>

                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    {/* 할인가가 없으면 정가를 판매가로, 취소선은 할인 중일 때만 */}
                    {displayPrices.originalPrice && (
                      <span className="typo-title-sm line-through text-tx-assistive">
                        {displayPrices.originalPrice}
                      </span>
                    )}
                    <span className="typo-title-md text-tx-default">
                      {displayPrices.price || "-"}
                    </span>
                  </div>

                  <div className="w-[1px] h-4 bg-line-alt" />

                  <div className="flex items-center gap-2">
                    <span className="bg-line-divider px-2 py-1 rounded typo-title-xs text-tx-alt">
                      성별
                    </span>
                    <span className="typo-body-xs text-tx-default">
                      {detailData.gender || "-"}
                    </span>
                  </div>

                </div>

                <div className="flex gap-2 mt-2 mb-6">
                  {detailData.views && (
                    <div className="px-3 py-1.5 bg-falling-bg text-[#3E7EFF] typo-title-xs rounded-lg">
                      누적조회수{" "}
                      {Number(detailData.views).toLocaleString("ko-KR")}
                    </div>
                  )}
                  {formatSalesCount(detailData.sales) && (
                    <div className="px-3 py-1.5 bg-data-orange-light text-status-warning typo-title-xs rounded-lg">
                      누적판매 {formatSalesCount(detailData.sales)}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-x-4 gap-y-6">
                  {hasValue(detailData.vlm?.color) && (
                    <DetailItem
                      title="색상"
                      content={detailData.vlm!.color}
                      itemcode={effectiveId ?? ""}
                    />
                  )}
                  {hasValue(detailData.vlm?.material) && (
                    <DetailItem
                      title="소재"
                      content={detailData.vlm!.material}
                      itemcode={effectiveId ?? ""}
                    />
                  )}
                  {hasValue(detailData.vlm?.length) && (
                    <DetailItem
                      title={usesShapeLabels(detailData) ? "하의 형태" : "기장"}
                      content={detailData.vlm!.length}
                      itemcode={effectiveId ?? ""}
                    />
                  )}
                  {hasValue(detailData.vlm?.sleeve) && (
                    <DetailItem
                      title="소매 길이"
                      content={detailData.vlm!.sleeve}
                      itemcode={effectiveId ?? ""}
                    />
                  )}
                  {hasValue(detailData.vlm?.neckline) && (
                    <DetailItem
                      title={usesShapeLabels(detailData) ? "상의 형태" : "넥라인"}
                      content={detailData.vlm!.neckline}
                      itemcode={effectiveId ?? ""}
                    />
                  )}
                  {hasValue(detailData.vlm?.fit) && (
                    <DetailItem
                      title={isInnerwear(detailData) ? "서포트" : "핏"}
                      content={detailData.vlm!.fit}
                      itemcode={effectiveId ?? ""}
                    />
                  )}
                  {hasValue(detailData.vlm?.size ?? "") && (
                    <DetailItem
                      title="사이즈"
                      content={detailData.vlm!.size ?? ""}
                      itemcode={effectiveId ?? ""}
                    />
                  )}
                  {hasValue(detailData.vlm?.detail) && (
                    <DetailItem
                      title="디테일"
                      content={detailData.vlm!.detail}
                      itemcode={effectiveId ?? ""}
                    />
                  )}
                  {hasValue(detailData.vlm?.pattern) && (
                    <DetailItem
                      title="패턴"
                      content={detailData.vlm!.pattern}
                      itemcode={effectiveId ?? ""}
                    />
                  )}
                  {/* 무드·계절감 — 여러 값은 쉼표로 잇고, 없거나 빈 배열이면 숨김 */}
                  {hasValue(detailData.vlm?.mood ?? []) && (
                    <DetailItem
                      title="무드"
                      content={detailData.vlm!.mood ?? []}
                      itemcode={effectiveId ?? ""}
                    />
                  )}
                  {hasValue(detailData.vlm?.season_feel ?? []) && (
                    <DetailItem
                      title="계절감"
                      content={detailData.vlm!.season_feel ?? []}
                      itemcode={effectiveId ?? ""}
                    />
                  )}
                </div>
              </div>
            </section>

            <SizeChartBox itemcode={effectiveId ?? ""} />
            <AIAnalysisBox
              content={detailData.ai_description || ""}
              itemcode={effectiveId ?? ""}
              isRanking={false}
            />
            <TrendIndexCard
              itemCode={previewSnapshot ? previewSnapshot.itemcode : effectiveId}
              fallback={trendSnapshot}
              fallbackLoading={isTrendLoading}
              onResult={(itemcode, card) => setCardResult({ itemcode, card })}
            />
            {showSimilarSection && (
              <>
                <div className="h-[1px] w-full bg-line-alt my-5" />
                <div className="flex flex-col gap-3">
                  <span className="font-semibold text-tx-alt">
                    유사한 스타일 아이템
                  </span>
                  <div
                    className="relative"
                    onMouseEnter={() => {
                      setRelatedHovering(true);
                      updateRelatedScrollButtons();
                    }}
                    onMouseLeave={() => {
                      setRelatedHovering(false);
                      setRelatedHoverSide(null);
                    }}
                    onMouseMove={onRelatedMouseMove}
                  >
                    <div
                      ref={relatedScrollRef}
                      onScroll={updateRelatedScrollButtons}
                      className="flex gap-3 overflow-x-auto pb-2 scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                    >
                      {similarItems.map((s, idx) => (
                        <button
                          key={s.key}
                          type="button"
                          className="flex-shrink-0"
                          onClick={s.onClick}
                        >
                          <img
                            src={s.image}
                            alt={`related-${idx}`}
                            className="object-cover rounded-lg w-42 h-42"
                          />
                        </button>
                      ))}
                    </div>

                    {relatedHovering &&
                      relatedHoverSide === "left" &&
                      relatedShowLeft && (
                        <button
                          onClick={scrollRelatedLeft}
                          className="absolute left-0 top-1/2 -translate-y-1/2 px-2 py-2 rounded-lg bg-white shadow-[0_4px_8px_rgba(0,0,0,0.10)] border border-line-alt z-10"
                        >
                          <Icon
                            icon="grommet-icons:form-previous"
                            className="w-5 h-5 text-tx-neutral"
                          />
                        </button>
                      )}

                    {relatedHovering &&
                      relatedHoverSide === "right" &&
                      relatedShowRight && (
                        <button
                          onClick={scrollRelatedRight}
                          className="absolute right-0 top-1/2 -translate-y-1/2 px-2 py-2 rounded-lg bg-white shadow-[0_4px_8px_rgba(0,0,0,0.10)] border border-line-alt z-10"
                        >
                          <Icon
                            icon="grommet-icons:form-next"
                            className="w-5 h-5 text-tx-neutral"
                          />
                        </button>
                      )}
                  </div>
                </div>
              </>
            )}
          </>
        )
      )}
      {toast && (
        <Toast buttonText="실행 취소" onButtonClick={handleUndoSave}>
          {toast.boardName}에 저장됨
        </Toast>
      )}

      {createBoardOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-scrim"
            onClick={closeCreateBoard}
          />
          <div className="border border-line-normal-alternative relative bg-white rounded-2xl p-8 w-full max-w-[400px] shadow-xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="typo-title-xl text-tx-default">
                보드 만들기
              </h2>
              <button onClick={closeCreateBoard}>
                <Icon
                  icon="material-symbols:close"
                  className="w-6 h-6 transition-colors text-tx-assistive hover:text-black"
                />
              </button>
            </div>
            <div className="px-4 py-3 mb-2 border border-line-divider rounded-xl">
              <div className="mb-1 typo-label-xs text-tx-assistive">보드 이름</div>
              <input
                className="w-full typo-title-sm text-tx-default outline-none placeholder:font-normal placeholder:text-[#C4C6C8]"
                placeholder="보드 이름을 입력하세요"
                value={newBoardName}
                onChange={(e) => setNewBoardName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreateBoard()}
                autoFocus
              />
            </div>
            <p className="mb-4 typo-label-xs text-status-error min-h-4">
              {createBoardError}
            </p>
            <button
              onClick={handleCreateBoard}
              disabled={!newBoardName.trim() || isCreatingBoard}
              className={`w-full py-3 rounded-md typo-title-md transition-colors ${
                newBoardName.trim() && !isCreatingBoard
                  ? "bg-fill-primary text-white hover:bg-black cursor-pointer"
                  : "bg-surface-base text-tx-assistive cursor-not-allowed"
              }`}
            >
              만들기
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
