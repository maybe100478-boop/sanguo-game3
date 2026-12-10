// 세력. color 는 임시 그림(색 네모, 그려 낸 카드)과 카드 테두리에 쓴다.
export const FACTIONS = {
  shu: { name: "유비군", color: 0x3f8f4f },
  wei: { name: "조조군", color: 0x3b5fa8 },
  wu: { name: "손권군", color: 0xa8433b },
  qun: { name: "군웅", color: 0x6e5a8a },
  nanman: { name: "남만", color: 0x8a6a2a }
} as const;

export type FactionId = keyof typeof FACTIONS;
