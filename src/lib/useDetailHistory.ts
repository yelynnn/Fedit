import { useEffect } from "react";
import { useProductStore } from "@/stores/ProductStore";

// 상품 상세를 열면 브라우저 기록에 한 칸을 쌓아 둔다.
// → 트랙패드·마우스 '뒤로 가기'(옆으로 밀기)를 하면 앱을 벗어나 로그인 화면으로 나가지 않고
//   상세만 닫혀 상품 분석 목록으로 돌아온다. 주소는 바꾸지 않는다(같은 URL, state 표시만).
const MARK = "fediProductDetail";

const hasMark = () => {
  const s = window.history.state as Record<string, unknown> | null;
  return !!s && s[MARK] === true;
};

export function useProductDetailHistory() {
  useEffect(() => {
    // 뒤로 가기로 표시가 없는 칸에 오면 상세를 닫는다
    const onPop = () => {
      const { selectedProductId, setSelectedProductId } = useProductStore.getState();
      if (selectedProductId && !hasMark()) setSelectedProductId(null);
    };
    window.addEventListener("popstate", onPop);

    let prev = useProductStore.getState().selectedProductId;
    // 새로고침 직후 상세가 열린 채로 복원된 경우에도 한 칸을 쌓아 둔다
    if (prev && !hasMark()) {
      const base = (window.history.state as Record<string, unknown> | null) ?? {};
      window.history.pushState({ ...base, [MARK]: true }, "", window.location.href);
    }
    const unsub = useProductStore.subscribe((state) => {
      const next = state.selectedProductId;
      if (next === prev) return;
      const opened = !prev && !!next;
      const closed = !!prev && !next;
      prev = next;
      if (opened && !hasMark()) {
        // 라우터가 쓰는 기존 state(key·idx)는 그대로 두고 표시만 더한다
        const base = (window.history.state as Record<string, unknown> | null) ?? {};
        window.history.pushState({ ...base, [MARK]: true }, "", window.location.href);
      } else if (closed && hasMark()) {
        // 닫기 버튼·경로 클릭 등으로 닫았으면 쌓아 둔 칸을 되돌린다
        window.history.back();
      }
    });

    return () => {
      window.removeEventListener("popstate", onPop);
      unsub();
    };
  }, []);
}
