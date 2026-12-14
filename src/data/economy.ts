// 본거지 내정 숫자 (사용자 12-11 설명, 숫자는 임시). 한 턴 = 한 달.
// 흐름: 자원지에 건물 짓기 → 매달 자원 → 자원지·관청 레벨업 → 관청 3레벨이면 본거지 레벨업 → 본거지 3레벨이면 부대 2개
export const RESOURCES = {
  food: { name: "식량", mark: "食" },
  wood: { name: "목재", mark: "木" },
  stone: { name: "석재", mark: "石" },
  iron: { name: "철광석", mark: "鐵" }
} as const;

export type ResourceId = keyof typeof RESOURCES;
export type Resources = Record<ResourceId, number>;
export const RESOURCE_IDS = Object.keys(RESOURCES) as ResourceId[];

/** 같은 양을 4종 모두 */
const each = (n: number): Resources => ({ food: n, wood: n, stone: n, iron: n });

/** 처음 가진 자원 (자원지에 건물이 없어서 처음엔 아무것도 안 들어온다) */
export const START_RESOURCES: Resources = each(0);

/** 자원지 4곳. 건물이 있어야 매달 자원이 들어온다 (레벨만큼) */
export const SITES = {
  farm:   { name: "경작지", makes: "food" },
  lumber: { name: "목공소", makes: "wood" },
  quarry: { name: "채석장", makes: "stone" },
  mine:   { name: "광산",   makes: "iron" }
} as const satisfies Record<string, { name: string; makes: ResourceId }>;

export type SiteId = keyof typeof SITES;
export const SITE_IDS = Object.keys(SITES) as SiteId[];

export const SITE = {
  /** 본거지에서 자원지 최고 레벨 (점령한 성은 CASTLES 의 maxLevel 까지) */
  maxLevel: 3,
  /** 레벨 1당 한 달에 들어오는 양 */
  incomePerLevel: 1,
  /** 이 레벨로 올리는 비용. 1레벨(처음 짓기)은 튜토리얼이라 무료 */
  cost: { 1: each(0), 2: each(3), 3: each(6), 4: each(10), 5: each(15), 6: each(20), 7: each(26) } as Record<number, Resources>
};

/** 관청: 레벨을 3까지 채워야 본거지 레벨을 올릴 수 있다 */
export const OFFICE = {
  name: "관청",
  start: 1,
  /** 본거지 관청 최고 레벨 (점령한 성은 CASTLES 의 maxLevel 까지) */
  maxLevel: 3,
  /** 이 레벨로 올리는 비용 (사용자 예: 각 자원 5씩) */
  cost: { 2: each(5), 3: each(10), 4: each(15), 5: each(20), 6: each(26), 7: each(32) } as Record<number, Resources>
};

/** 본거지 레벨: 3레벨이면 부대를 2개 만들 수 있다 */
export const HOME = {
  start: 1,
  maxLevel: 3,
  /** 이 레벨로 올리는 비용 (관청이 최고 레벨이어야 한다) */
  cost: { 2: each(12), 3: each(20) } as Record<number, Resources>,
  /** 이 레벨이면 부대 2개 */
  twoTroopsAt: 3
};

/** 행동력: 행동마다 든다. 턴이 끝나면 다시 꽉 찬다 */
export const ACTION = {
  max: 1000,
  cost: {
    buildSite: 0,       // 처음 짓기 (튜토리얼, 무료)
    upgradeSite: 200,
    upgradeOffice: 300,
    upgradeHome: 400,
    draw: 100,          // 주점 뽑기 한 번
    exchange: 50,       // 금화 바꾸기
    sortie: 300         // 출진
  }
};

/** 금화 바꾸기: 자원 4종을 한 묶음씩 내고 금화를 받는다. 금화는 주점 뽑기에 쓴다 */
export const EXCHANGE = {
  cost: each(3),
  gold: 10
};

/** 게임 시작 날짜 (한 턴 = 한 달) */
export const CALENDAR = { startYear: 190, startMonth: 1 };
