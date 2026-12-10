// 본거지 자원·건물 숫자 (임시 값, 기획서 14장 "4자원 생산량과 레벨업 비용"이 정해지면 여기만 고친다).
export const RESOURCES = {
  food: { name: "식량", mark: "食" },
  wood: { name: "목재", mark: "木" },
  stone: { name: "석재", mark: "石" },
  iron: { name: "철광석", mark: "鐵" }
} as const;

export type ResourceId = keyof typeof RESOURCES;
export type Resources = Record<ResourceId, number>;
export const RESOURCE_IDS = Object.keys(RESOURCES) as ResourceId[];

/** 처음 가진 자원 */
export const START_RESOURCES: Resources = { food: 300, wood: 100, stone: 60, iron: 0 };

/** 자원 건물. rate = 1레벨일 때 1분에 쌓이는 양 (레벨만큼 곱한다) */
export const BUILDINGS = {
  farm:   { name: "경작지", makes: "food",  rate: 10 },
  lumber: { name: "목공소", makes: "wood",  rate: 6 },
  quarry: { name: "채석장", makes: "stone", rate: 4 },
  mine:   { name: "광산",   makes: "iron",  rate: 3 }
} as const satisfies Record<string, { name: string; makes: ResourceId; rate: number }>;

export type BuildingId = keyof typeof BUILDINGS;
export const BUILDING_IDS = Object.keys(BUILDINGS) as BuildingId[];

export const ECONOMY = {
  /** 거두지 않고 두면 최대 몇 분어치까지 쌓이나 (창고 한도) */
  capMinutes: 120,
  /** 건물·본거지 최고 레벨 (기획서 4장: 본거지는 5레벨까지) */
  maxLevel: 5,
  /** 건물 레벨 올리기 비용: 지금 레벨 × 아래 값 */
  upgradeCost: { food: 0, wood: 120, stone: 80, iron: 30 } as Resources
};

/** 금화 바꾸기 (사용자 12-11): 자원 4종을 한 묶음씩 내고 금화를 받는다. 금화는 주점 뽑기에 쓴다 */
export const EXCHANGE = {
  cost: { food: 100, wood: 60, stone: 40, iron: 20 } as Resources,
  gold: 10
};
