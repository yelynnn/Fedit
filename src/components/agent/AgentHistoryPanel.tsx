import { useEffect, useRef, useState } from "react";
import { Icon } from "@iconify/react";
import { useChatStore } from "@/stores/ChatStore";
import {
  formatConversationTime,
  groupConversationsByDate,
  visibleConversations,
} from "@/lib/chatHistory";
import moreHorizIcon from "@/assets/etc/moreHorizIcon.svg";
// 피그마 9648-61059 새 대화(+) 아이콘은 #6F7173
import add400Icon from "@/assets/etc/add400GrayIcon.svg";
import commandIcon from "@/assets/etc/commandIcon.svg";
import IconButton from "@/components/common/IconButton";

// 전체화면 FEDI Agent 왼쪽 대화 기록 패널 — 피그마 9328-117396(SNB 220px)
// 목록은 서버(/chat/conversations) 기준이고, 고르면 오른쪽에서 이어서 채팅한다.
// 패널 숨기기·보이기는 오른쪽 헤더의 ⋯ 메뉴에서 한다.

export default function AgentHistoryPanel() {
  const {
    conversations,
    activeConversationId,
    listLoading,
    fetchConversations,
    openConversation,
    openNewConversation,
    updateTitle,
    deleteConversation,
    pendingConversationId,
  } = useChatStore((s) => s);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [titleDraft, setTitleDraft] = useState("");
  // 케밥(⋯) 버튼으로 연 수정·삭제 팝업 — 목록이 스크롤돼도 잘리지 않게 화면 기준 위치로 띄운다
  // 대화 검색 — ⌘K(Ctrl+K)로 바로 입력칸에 들어간다
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const [menu, setMenu] = useState<{ id: string; top: number; left: number } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menu) return;
    const close = (e: Event) => {
      if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) return;
      setMenu(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(null);
    document.addEventListener("mousedown", close);
    document.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  // 패널을 열 때 서버 목록으로 맞춘다(다른 기기에서 한 대화 포함)
  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  const q = query.trim().toLowerCase();
  const groups = groupConversationsByDate(
    [...visibleConversations(conversations)]
      .filter((c) => !q || c.title.toLowerCase().includes(q))
      .sort((a, b) => b.updatedAt - a.updatedAt),
  );

  const commitTitle = (id: string) => {
    if (titleDraft.trim()) updateTitle(id, titleDraft);
    setEditingId(null);
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteConversation(id);
    } catch {
      alert("대화를 삭제하지 못했어요. 잠시 후 다시 시도해주세요.");
    }
  };

  return (
    // 폭 220px, 흰 배경(오른쪽 선 없음 — 피그마 9648-61059), 위아래 여백 12px / 안쪽 좌우 8px
    <aside className="flex flex-col flex-shrink-0 w-[220px] h-full py-3 bg-white">
      <div className="flex flex-col flex-shrink-0 gap-2 px-2">
        {/* 제목 + 새 대화(+) — 높이 36px, 왼쪽 2px, 간격 4px */}
        <div className="flex items-center h-9 gap-1 pl-[2px]">
          <span className="flex-1 min-w-0 truncate text-[16px] font-semibold leading-[1.5] tracking-[-0.08px] text-[#242628]">
            FEDI Agent
          </span>
          {/* Icon Button · tertiary · circle · sm */}
          <IconButton icon={add400Icon} label="새 대화" size="sm" onClick={() => openNewConversation()} />
        </div>
        {/* 검색 — 배경 rgba(11,14,15,0.05), 1px #F6F8FA, 여백 8px 12px, 둥글기 8px, ⌘K 표시 */}
        <label className="flex items-center h-9 gap-1 px-3 py-[7px] overflow-hidden rounded-md cursor-text bg-[rgba(11,14,15,0.05)] border border-[#F6F8FA]">
          <input
            ref={searchRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setQuery("")}
            placeholder="검색어를 입력하세요."
            className="flex-1 min-w-0 bg-transparent outline-none text-[14px] font-medium leading-[1.43] tracking-[-0.07px] text-[#242628] placeholder:text-[#A1A3A5]"
          />
          <span className="flex items-center shrink-0 gap-[2px] px-1 py-[2px] rounded-sm bg-[rgba(11,14,15,0.08)]">
            <img src={commandIcon} alt="" className="size-[14px]" />
            <span className="text-[12px] font-medium leading-[1.33] text-[#6F7173]">K</span>
          </span>
        </label>
      </div>

      <div className="flex-1 min-h-0 px-2 pt-3 overflow-y-auto hide-scrollbar">
        {groups.length === 0 ? (
          <p className="px-[10px] py-8 text-center text-[12px] font-medium leading-[1.33] text-[#A1A3A5]">
            {listLoading ? "불러오는 중…" : q ? "검색 결과가 없어요" : "아직 대화가 없어요"}
          </p>
        ) : (
          // 날짜 묶음 사이 24px, 묶음 제목(12px·500 #6F7173, 좌우 10px)과 목록 사이 6px
          <div className="flex flex-col gap-6">
          {groups.map((group) => (
            <div key={group.label} className="flex flex-col gap-[6px]">
              <p className="px-[10px] text-[12px] font-medium leading-[1.33] text-[#6F7173]">{group.label}</p>
              <div className="flex flex-col">
              {group.items.map((c) => {
                const active = c.id === activeConversationId;
                const menuOpen = menu?.id === c.id;
                const isEditing = editingId === c.id;
                // 피그마 대화 기록 항목(9999-35492, Paragraph container)
                // - 기본: 여백 8px 10px, 둥글기 8px, 제목 14px·500 #242628 + 시간 12px·500 #A1A3A5(간격 2px)
                // - 호버: 배경 rgba(11,14,15,0.05) + 오른쪽 28px 케밥 버튼(간격 6px)
                // - 누름(케밥 팝업 열림 포함): 배경 rgba(11,14,15,0.08)
                // - 선택(지금 보는 대화): 배경 #F4FFEE
                const bg = menuOpen
                  ? "bg-[rgba(11,14,15,0.08)]"
                  : active
                    ? "bg-[#F4FFEE]"
                    : "hover:bg-[rgba(11,14,15,0.05)] active:bg-[rgba(11,14,15,0.08)]";
                return (
                  <div
                    key={c.id}
                    onClick={() => !isEditing && openConversation(c.id)}
                    className={`group flex items-center gap-[6px] px-[10px] py-2 rounded-md cursor-pointer transition-colors ${bg}`}
                  >
                    <div className="flex flex-col flex-1 min-w-0 gap-[2px]">
                      {isEditing ? (
                        <input
                          autoFocus
                          value={titleDraft}
                          onChange={(e) => setTitleDraft(e.target.value)}
                          onBlur={() => commitTitle(c.id)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.nativeEvent.isComposing) commitTitle(c.id);
                            if (e.key === "Escape") setEditingId(null);
                          }}
                          onClick={(e) => e.stopPropagation()}
                          className="w-full min-w-0 bg-transparent border-b border-[#A1A3A5] text-[14px] font-medium leading-[1.43] tracking-[-0.07px] text-[#242628] outline-none"
                        />
                      ) : (
                        <p
                          title={c.title}
                          className="truncate text-[14px] font-medium leading-[1.43] tracking-[-0.07px] text-[#242628]"
                        >
                          {c.title}
                        </p>
                      )}
                      <p className="flex items-center gap-1 text-[12px] font-medium leading-[1.33] text-[#A1A3A5]">
                        {formatConversationTime(c.updatedAt)}
                        {c.id === pendingConversationId && (
                          <Icon icon="mdi:loading" className="w-3 h-3 animate-spin" />
                        )}
                      </p>
                    </div>
                    {!isEditing && (
                      // Icon Button · tertiary · circle · sm — 호버할 때(팝업이 열려 있으면 계속) 보인다
                      <span className={menuOpen ? "flex" : "hidden group-hover:flex"}>
                        <IconButton
                          icon={moreHorizIcon}
                          label="대화 메뉴"
                          size="sm"
                          pressed={menuOpen}
                          onMouseDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (menuOpen) {
                              setMenu(null);
                              return;
                            }
                            const rect = e.currentTarget.getBoundingClientRect();
                            // 팝업 오른쪽 끝을 케밥 버튼 오른쪽 끝에 맞춘다(폭 140px)
                            setMenu({ id: c.id, top: rect.bottom + 4, left: rect.right - 140 });
                          }}
                        />
                      </span>
                    )}
                  </div>
                );
              })}
              </div>
            </div>
          ))}
          </div>
        )}
      </div>

      {/* 케밥 팝업 — 흰 배경, 1px #E4E4E4 테두리, 둥글기 12px, 여백 4px. 줄: 높이 36px, 여백 8px, 둥글기 8px, 14px·500 */}
      {menu && (() => {
        const target = conversations.find((x) => x.id === menu.id);
        if (!target) return null;
        const ROW =
          "flex w-full h-9 items-center gap-2 p-2 rounded-md text-left text-[14px] font-medium leading-[1.43] tracking-[-0.07px] transition-colors hover:bg-[rgba(11,14,15,0.05)] active:bg-[rgba(11,14,15,0.08)] disabled:opacity-40 disabled:pointer-events-none";
        return (
          <div
            ref={menuRef}
            role="menu"
            style={{ position: "fixed", top: menu.top, left: menu.left }}
            className="z-[300] w-[140px] p-1 bg-white border border-[#E4E4E4] rounded-lg shadow-[0_4px_16px_0_rgba(0,0,0,0.08)]"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setTitleDraft(target.title);
                setEditingId(target.id);
                setMenu(null);
              }}
              className={`${ROW} text-[#3D3F41]`}
            >
              <Icon icon="lucide:pencil" className="size-4 shrink-0 text-[#6F7173]" />
              이름 변경
            </button>
            <button
              type="button"
              role="menuitem"
              disabled={target.id === pendingConversationId}
              onClick={() => {
                setMenu(null);
                handleDelete(target.id);
              }}
              className={`${ROW} text-[#FF4242]`}
            >
              <Icon icon="ph:trash" className="size-4 shrink-0" />
              삭제
            </button>
          </div>
        );
      })()}
    </aside>
  );
}
