import { useEffect } from "react";
import { useProductStore } from "@/stores/ProductStore";
import { useFilterStore } from "@/stores/FilterStore";
import { useCompareStore } from "@/stores/CompareStore";

// 앱 안 이동을 브라우저 기록에 쌓는다 — 트랙패드·마우스 '뒤로 가기'(옆으로 밀기)가
// 로그인 화면으로 나가지 않고 바로 전 화면으로 돌아오게.
// 주소(URL)는 바꾸지 않고, 기록 한 칸마다 그때의 화면 상태(탭·상품 상세·상품 비교)를 state로 붙여 둔다.
//  - 탭 이동 / 상세 열기 / 비교 화면 열기 → 한 칸 쌓기
//  - 상세·비교를 닫기 버튼으로 닫았고 바로 앞 칸이 지금 상태와 같으면 → 한 칸 되돌리기(뒤로 가기를 눌렀을 때와 같게)
//  - 뒤로/앞으로 가기 → 그 칸의 상태로 화면을 되돌린다
const KEY = "fediApp";

type Snap = { tab: string; detail: string | null; compare: boolean };
type Entry = Snap & { prev?: Snap };

const read = (): Snap => ({
  tab: useFilterStore.getState().selectedTab,
  detail: useProductStore.getState().selectedProductId ?? null,
  compare: useCompareStore.getState().pageOpen,
});
const same = (a?: Snap | null, b?: Snap | null) =>
  !!a && !!b && a.tab === b.tab && a.detail === b.detail && a.compare === b.compare;
const base = () => ({ ...((window.history.state as Record<string, unknown> | null) ?? {}) });
const current = (): Entry | null => {
  const s = window.history.state as Record<string, unknown> | null;
  return (s?.[KEY] as Entry | undefined) ?? null;
};

export function useProductDetailHistory() {
  useEffect(() => {
    // 처음 들어온 칸에 지금 상태를 기록해 둔다(이 칸이 앱의 첫 화면)
    if (!current()) window.history.replaceState({ ...base(), [KEY]: { ...read() } }, "", window.location.href);

    let applying = false;
    let scheduled = false;

    const sync = () => {
      scheduled = false;
      if (applying) return;
      const now = read();
      const cur = current();
      if (same(cur, now)) return;
      // 닫기 버튼으로 상세·비교를 닫아 바로 앞 칸과 같아졌으면 한 칸 되돌린다
      if (cur?.prev && same(cur.prev, now)) {
        applying = true; // 되돌아간 칸의 상태는 지금과 같으니 다시 적용하지 않는다
        window.history.back();
        return;
      }
      const entry: Entry = { ...now, prev: cur ? { tab: cur.tab, detail: cur.detail, compare: cur.compare } : undefined };
      window.history.pushState({ ...base(), [KEY]: entry }, "", window.location.href);
    };
    // 탭 이동과 상세 닫기가 한 번에 일어나도 한 칸만 쌓이게 묶어서 처리한다
    const schedule = () => {
      if (scheduled) return;
      scheduled = true;
      queueMicrotask(sync);
    };

    const onPop = () => {
      const e = current();
      if (!e) {
        applying = false;
        return;
      }
      applying = true;
      const now = read();
      if (now.tab !== e.tab) useFilterStore.getState().setSelectedTab(e.tab);
      if (now.compare !== e.compare) {
        if (e.compare) useCompareStore.getState().openPage();
        else useCompareStore.getState().closePage();
      }
      if (now.detail !== e.detail) useProductStore.getState().setSelectedProductId(e.detail);
      // 스토어 변경 알림이 끝난 뒤 다시 기록을 받는다
      queueMicrotask(() => {
        applying = false;
      });
    };
    window.addEventListener("popstate", onPop);

    const unsubs = [
      useFilterStore.subscribe((s, p) => s.selectedTab !== p.selectedTab && schedule()),
      useProductStore.subscribe((s, p) => s.selectedProductId !== p.selectedProductId && schedule()),
      useCompareStore.subscribe((s, p) => s.pageOpen !== p.pageOpen && schedule()),
    ];
    return () => {
      window.removeEventListener("popstate", onPop);
      unsubs.forEach((u) => u());
    };
  }, []);
}
