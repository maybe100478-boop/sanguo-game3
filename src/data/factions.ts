// 세력. color 는 임시 그림(색 네모)과 카드 테두리에 쓴다.
export const FACTIONS = {
  shu: { name: "유비군", color: 0x3f8f4f },
  wei: { name: "조조군", color: 0x3b5fa8 }
} as const;

export type FactionId = keyof typeof FACTIONS;
