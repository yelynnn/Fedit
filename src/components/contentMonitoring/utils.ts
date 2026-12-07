import type { MagazineId } from "./mockData";

export const won = (v: number) => `${v.toLocaleString("ko-KR")}원`;

// 켜 둔 매거진들의 언급 수 합
export const mentionCount = (m: Record<MagazineId, number>, on: Set<MagazineId>) =>
  [...on].reduce((sum, id) => sum + (m[id] ?? 0), 0);
