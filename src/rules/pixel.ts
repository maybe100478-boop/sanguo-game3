// 도트 그림 확대 배율 계산 (그림 없는 순수 규칙)

/**
 * 원래 크기 `size` 의 도트 그림을 `room` 칸 안에 넣을 때 쓸 정수 배율.
 * 도트는 정수배로 키워야 점이 고르게 보인다. 너무 작아도 최소 1배.
 */
export function intScale(size: number, room: number): number {
  if (!(size > 0) || !(room > 0)) return 1;
  return Math.max(1, Math.floor(room / size));
}
