import { useEffect, useRef, useState } from "react";
import { Icon } from "@iconify/react";
import {
  DeleteBoardItem,
  GetBoardItems,
  GetBoardList,
  PostAddBoardItem,
  PostCreateBoard,
  type BoardListItem,
} from "@/apis/BoardAPI";
import { trackFolderSave } from "@/lib/analytics";
import checkboxBlankIcon from "@/assets/etc/checkboxBlankIcon.svg";
import checkboxCheckedIcon from "@/assets/etc/checkboxCheckedIcon.svg";
import add400Icon from "@/assets/etc/add400Icon.svg";
import emptyBoxIcon from "@/assets/etc/emptyBoxIcon.svg";

// 상품 상세 헤더의 "내 보드에 저장" 버튼 — 피그마 정의서 '내 보드에 저장_dropdown'(10029-24183)
// - 버튼 아래 드롭다운(너비 240px, 최대 높이 280px, 넘치면 목록 스크롤)
// - ① 보드 목록: 체크하면 즉시 저장, 체크를 풀면 그 보드에서 삭제
// - ② 새 보드 만들기: 누르면 기존 '보드 만들기' 모달을 띄우고, 만들면 바로 저장
// - ③ 보드 없음: 빈 상자 그림 + 안내 문구
// - 토스트: 저장 시 "[보드명] 에 저장됨 · 저장 취소", 삭제 시 "보드에서 삭제되었습니다."

interface Props {
  itemcode: string;
  brand?: string | null;
  category?: string | null;
  imageUrl?: string | null;
  className: string;
  iconClassName: string;
  // 저장된 상태의 버튼·아이콘 클래스(없으면 기본 클래스 그대로)
  activeClassName?: string;
  activeIconClassName?: string;
  // 버튼 글씨에 붙일 클래스(좁은 화면에서 아이콘만 보이게 할 때)
  labelClassName?: string;
  // 저장 전 아이콘을 이미지(SVG)로 쓸 때
  iconSrc?: string;
}

export default function SaveToBoardButton({
  itemcode,
  brand,
  category,
  imageUrl,
  className,
  iconClassName,
  activeClassName,
  activeIconClassName,
  labelClassName,
  iconSrc,
}: Props) {
  const [boards, setBoards] = useState<BoardListItem[]>([]);
  // 이 상품이 들어 있는 보드 id
  const [savedIn, setSavedIn] = useState<Set<number>>(new Set());
  const [open, setOpen] = useState(false);
  // 기존 '보드 만들기' 모달
  const [createOpen, setCreateOpen] = useState(false);
  const [removedToast, setRemovedToast] = useState(false);
  const [newName, setNewName] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [toast, setToast] = useState<{ boardId: number; boardName: string } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 보드 목록과, 각 보드에 이 상품이 이미 있는지 확인한다
  useEffect(() => {
    let canceled = false;
    GetBoardList()
      .then(async (list) => {
        if (canceled) return;
        setBoards(list);
        const results = await Promise.all(
          list.map((b) =>
            GetBoardItems(b.boardId)
              .then((items) => (items.some((i) => i.itemcode === itemcode) ? b.boardId : null))
              .catch(() => null),
          ),
        );
        if (!canceled) setSavedIn(new Set(results.filter((id): id is number => id != null)));
      })
      .catch(() => {});
    return () => {
      canceled = true;
    };
  }, [itemcode]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
        setCreateOpen(false);
        setCreateError(null);
      }
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  useEffect(
    () => () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    },
    [],
  );

  const bumpCount = (boardId: number, delta: number) =>
    setBoards((prev) =>
      prev.map((b) =>
        b.boardId === boardId ? { ...b, itemCount: Math.max(0, (b.itemCount ?? 0) + delta) } : b,
      ),
    );

  const showRemovedToast = () => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(null);
    setRemovedToast(true);
    toastTimerRef.current = setTimeout(() => setRemovedToast(false), 3000);
  };

  // 체크를 풀면 그 보드에서 바로 뺀다
  const removeFrom = async (board: BoardListItem) => {
    try {
      await DeleteBoardItem(board.boardId, itemcode);
      setSavedIn((prev) => {
        const next = new Set(prev);
        next.delete(board.boardId);
        return next;
      });
      bumpCount(board.boardId, -1);
      showRemovedToast();
    } catch {
      alert("보드에서 빼지 못했어요. 잠시 후 다시 시도해주세요.");
    }
  };

  const toggleBoard = (board: BoardListItem) =>
    savedIn.has(board.boardId) ? removeFrom(board) : saveTo(board);

  const saveTo = async (board: BoardListItem) => {
    if (savedIn.has(board.boardId)) return;
    try {
      await PostAddBoardItem(board.boardId, itemcode);
      setSavedIn((prev) => new Set(prev).add(board.boardId));
      bumpCount(board.boardId, 1);
      setRemovedToast(false);
      trackFolderSave(itemcode, brand ?? undefined, category ?? undefined);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      setToast({ boardId: board.boardId, boardName: board.name });
      toastTimerRef.current = setTimeout(() => setToast(null), 3000);
    } catch {
      alert("보드에 저장하지 못했어요. 잠시 후 다시 시도해주세요.");
    }
  };

  const undoSave = async () => {
    if (!toast) return;
    const { boardId } = toast;
    setToast(null);
    try {
      await DeleteBoardItem(boardId, itemcode);
      setSavedIn((prev) => {
        const next = new Set(prev);
        next.delete(boardId);
        return next;
      });
      bumpCount(boardId, -1);
    } catch {
      // 무시 — 저장은 그대로 남는다
    }
  };

  const createAndSave = async () => {
    const name = newName.trim();
    if (!name || isCreating) return;
    setIsCreating(true);
    setCreateError(null);
    try {
      const created = await PostCreateBoard(name);
      const board: BoardListItem = {
        boardId: created.boardId,
        name,
        itemCount: 0,
        createdAt: new Date().toISOString(),
        recentThumbnails: [],
      };
      setBoards((prev) => [...prev, board]);
      setNewName("");
      setCreateOpen(false);
      await saveTo(board);
    } catch (error: any) {
      setCreateError(error?.message ?? "보드를 만들지 못했어요.");
    } finally {
      setIsCreating(false);
    }
  };

  const isSaved = savedIn.size > 0;

  // 드롭다운 줄 공통 — 여백 8px, 둥글기 8px, 호버 rgba(11,14,15,0.05)·누름 0.08
  const ROW = "flex w-full items-center gap-2 overflow-hidden rounded-md p-2 text-left transition-colors hover:bg-[rgba(11,14,15,0.05)] active:bg-[rgba(11,14,15,0.08)]";

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={isSaved ? "내 보드에 저장됨" : "내 보드에 저장"}
        title={isSaved ? "내 보드에 저장됨" : "내 보드에 저장"}
        className={isSaved && activeClassName ? activeClassName : className}
      >
        {isSaved && activeIconClassName ? (
          <Icon icon="ph:check-bold" className={activeIconClassName} />
        ) : !isSaved && iconSrc ? (
          <img src={iconSrc} alt="" className={iconClassName} />
        ) : (
          <Icon icon={isSaved ? "ph:bookmark-simple-fill" : "ph:bookmark-simple"} className={iconClassName} />
        )}
        <span className={labelClassName}>{isSaved ? "내 보드에 저장됨" : "내 보드에 저장"}</span>
      </button>

      {open && (
        // 드롭다운 — 버튼 아래, 너비 240px·최대 높이 280px, 흰 배경, 테두리 #E4E4E4, 둥글기 12px,
        // 여백 8px, 줄 간격 2px, 그림자 0 8px 24px 12%
        <div className="absolute right-0 z-50 mt-1 flex max-h-[280px] w-[240px] flex-col gap-[2px] overflow-hidden rounded-lg border border-line-alt bg-white p-2 shadow-[0_8px_24px_0_rgba(0,0,0,0.12)] top-full">
          {/* 머리 — 14px·500 #6F7173, 여백 8/6px */}
          <div className="flex shrink-0 px-2 py-1.5">
            <span className="text-sm font-medium leading-[1.43] tracking-[-0.07px] text-tx-alt whitespace-nowrap">
              저장할 보드
            </span>
          </div>

          {boards.length === 0 ? (
            // ③ 보드 없음 — 80px 그림 + 14px·500 #A1A3A5, 여백 8/16px, 간격 4px
            <div className="flex shrink-0 flex-col items-center gap-1 px-2 py-4">
              <img src={emptyBoxIcon} alt="" className="size-20 shrink-0" />
              <span className="text-sm font-medium leading-[1.43] tracking-[-0.07px] text-tx-assistive whitespace-nowrap">
                아직 만든 보드가 없어요
              </span>
            </div>
          ) : (
            // ① 보드 목록 — 체크박스 24px + 16px·500 이름(선택 #0B0E0F) + 14px·500 #6F7173 담긴 수.
            // 최대 높이를 넘으면 이 목록만 스크롤
            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
              {boards.map((b) => {
                const saved = savedIn.has(b.boardId);
                return (
                  <button
                    key={b.boardId}
                    type="button"
                    onClick={() => toggleBoard(b)}
                    title={b.name}
                    className={`${ROW} shrink-0`}
                  >
                    <span className="flex items-center flex-1 min-w-0 gap-2">
                      <img
                        src={saved ? checkboxCheckedIcon : checkboxBlankIcon}
                        alt=""
                        className="size-6 shrink-0"
                      />
                      <span
                        className={`truncate text-base font-medium leading-[1.5] tracking-[-0.08px] ${saved ? "text-[#0B0E0F]" : "text-tx-neutral"}`}
                      >
                        {b.name}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm font-medium leading-[1.43] tracking-[-0.07px] text-tx-alt">
                      {b.itemCount ?? 0}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="w-full h-px shrink-0 bg-line-alt" />

          {/* 새 보드 만들기 줄 — 높이 36px, 간격 12px, + 20px, 14px·500 #242628. 누르면 기존 '보드 만들기' 모달 */}
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setCreateOpen(true);
            }}
            className={`${ROW} h-9 shrink-0 gap-3`}
          >
            <img src={add400Icon} alt="" className="size-5 shrink-0" />
            <span className="flex-1 text-sm font-medium leading-[1.43] tracking-[-0.07px] text-tx-default">
              새 보드 만들기
            </span>
          </button>
        </div>
      )}

      {toast && (
        // 저장 토스트 — Overlay/Dim-Strong rgba(0,0,0,0.75), 둥글기 12px, 여백 8px, 간격 16px.
        // 상품 이미지(둥글기 8px) + 보드명(16px·600) / "에 저장됨"(16px·500) + 저장 취소(흰 25% 배경, #CCFCA9)
        <div className="fixed bottom-6 left-1/2 z-[300] flex -translate-x-1/2 items-center justify-center gap-4 overflow-hidden rounded-lg bg-black/75 p-2">
          <div className="flex items-center self-stretch gap-3">
            {imageUrl && (
              <img src={imageUrl} className="object-cover h-full rounded-md aspect-square shrink-0" alt="" />
            )}
            <div className="flex flex-col items-start justify-center gap-1 text-base leading-[1.5] tracking-[-0.08px] text-white whitespace-nowrap">
              <span className="font-semibold">{toast.boardName}</span>
              <span className="font-medium">에 저장됨</span>
            </div>
          </div>
          <button
            type="button"
            onClick={undoSave}
            className="flex items-center justify-center p-2 rounded-md shrink-0 bg-white/25 text-base font-semibold leading-[1.5] tracking-[-0.08px] text-[#CCFCA9] whitespace-nowrap"
          >
            저장 취소
          </button>
        </div>
      )}

      {removedToast && (
        // 삭제 토스트 — 같은 배경, 16px·600 흰색, 여백 8px(글자 칸 좌우 8px 추가)
        <div className="fixed bottom-6 left-1/2 z-[300] flex -translate-x-1/2 items-center justify-center gap-3 overflow-hidden rounded-lg bg-black/75 p-2">
          <span className="px-2 text-base font-semibold leading-[1.5] tracking-[-0.08px] text-white whitespace-nowrap">
            보드에서 삭제되었습니다.
          </span>
        </div>
      )}

      {createOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/30"
            onClick={() => {
              setCreateOpen(false);
              setCreateError(null);
            }}
          />
          <div className="relative bg-white rounded-2xl p-8 w-full max-w-[400px] shadow-xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-tx-default">보드 만들기</h2>
              <button
                type="button"
                onClick={() => {
                  setCreateOpen(false);
                  setCreateError(null);
                }}
              >
                <Icon icon="material-symbols:close" className="w-6 h-6 transition-colors text-tx-assistive hover:text-black" />
              </button>
            </div>
            <div className="px-4 py-3 mb-2 border border-line-divider rounded-xl">
              <div className="mb-1 text-xs text-tx-assistive">보드 이름</div>
              <input
                className="w-full text-sm font-semibold text-tx-default outline-none placeholder:font-normal placeholder:text-[#C4C6C8]"
                placeholder="보드 이름을 입력하세요"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && createAndSave()}
                autoFocus
              />
            </div>
            <p className="mb-4 text-xs text-status-error min-h-4">{createError}</p>
            <button
              type="button"
              onClick={createAndSave}
              disabled={!newName.trim() || isCreating}
              className={`w-full py-3 rounded-md font-semibold text-base transition-colors ${
                newName.trim() && !isCreating
                  ? "bg-fill-primary text-white hover:bg-black cursor-pointer"
                  : "bg-surface-base text-tx-assistive cursor-not-allowed"
              }`}
            >
              만들고 저장하기
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
