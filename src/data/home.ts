import type { GradeId } from "./grades";

// 주점 뽑기·명성·편성·성 숫자 (임시 값). 자원·건물·금화 바꾸기 숫자는 economy.ts
export const START = {
  /** 처음부터 데리고 있는 장수 (기획서 6장: 처음에 관우를 준다) */
  officers: ["guanyu"],
  /** 처음 명성 */
  fame: 100,
  /** 처음 금화 (주점 뽑기 3번) */
  gold: 30
};

/** 주점 뽑기: 금화를 내고 무작위로 한 명. 이미 있는 장수가 나오면 그 장수의 기억 조각 +1 */
export const TAVERN = {
  /** 뽑기에서 나올 수 있는 장수 (보이는 순서) */
  guests: [
    "zhaoyun", "zhangfei", "zhugeliang", "machao", "huangzhong", "lubu", "zhouyu",
    "sunce", "sunquan", "luxun", "dianwei", "xuchu",
    "ganning", "weiyan", "guanping", "zhoucang", "caoren",
    "menghuo", "liaohua", "madai", "panzhang", "wenpin"
  ],
  /** 뽑기 한 번 금화 */
  drawCost: 10,
  /** 등급이 나올 확률 (합 1). 등급 안에서는 똑같은 확률 */
  gradeRates: { myeongjang: 0.2, yongjang: 0.4, mujang: 0.4 } as Record<GradeId, number>
};

/**
 * 명성 올리기 (사용자 12-11): 성을 점령할 때, 그리고 본거지 레벨이 오를 때.
 * 본거지 레벨이 오르면 "새 레벨 × homeLevelFame" 만큼 (2레벨 +50, 3레벨 +75).
 */
export const FAME_GAIN = { homeLevelFame: 25 };

/**
 * 명성에 따라 가질 수 있는 성 수 (사용자 12-11: 명성이 모여야 다음 성을 공략할 수 있다).
 * 위에서부터 보고, 명성이 fame 이상이면 castles 개까지.
 */
export const FAME_LIMITS = [
  { fame: 0, castles: 1 },
  { fame: 300, castles: 2 },
  { fame: 800, castles: 3 },
  { fame: 1500, castles: 4 },
  { fame: 3000, castles: 5 }
];

/** 편성 칸 수 = 전투에 나가는 장수 수 (등급 상관없음). 칸 순서가 전투 화면 위·가운데·아래 */
export const FORMATION_SIZE = 3;

/** 부대 이름 (사용자 12-14: 부대 2개가 차례로 싸운다. 선봉이 지면 본대가 이어 싸움). 부대 수만큼 열린다 */
export const SQUADS = ["선봉", "본대"];

/** 공략할 성 하나 */
export type CastleInfo = {
  name: string;
  title: string;
  /** 지키는 장수 3명 */
  enemies: string[];
  /** 지키는 장수의 모든 능력치에 더하는 값 (큰 성일수록 세게) */
  enemyBonus: number;
  /** 처음 점령했을 때 오르는 명성 */
  fame: number;
  /** 공략하려면 필요한 부대 수 (사용자 12-11: 바로 옆 작은 성도 부대가 2개여야) */
  troops: number;
  /** 점령한 뒤 이 성의 자원지·관청 최고 레벨 (본거지 3보다 높게) */
  maxLevel: number;
  /** 이 성을 먼저 점령해야 공략할 수 있다 (길로 이어진 바로 앞 성) */
  after: string | null;
  /** 공략 조건: 이 거점의 관청이 이 레벨 이상 (사용자 12-11: 점령한 성을 키워 조건을 채우면 다음 성) */
  needs: { base: string; office: number } | null;
};

/** 공략할 성. 위에서부터 차례로 (신야 → 양양 → …). 숫자는 임시 */
export const CASTLES = {
  sinya: {
    name: "신야", title: "신야 공략전", enemies: ["caocao", "xiahoudun", "xiahouyuan"], enemyBonus: 0,
    fame: 150, troops: 2, maxLevel: 5, after: null, needs: null
  },
  xiangyang: {
    name: "양양", title: "양양 공략전", enemies: ["caoren", "xuchu", "zhangliao"], enemyBonus: 10,
    fame: 450, troops: 3, maxLevel: 7, after: "sinya", needs: { base: "sinya", office: 5 }
  },
  jiangling: {
    name: "강릉", title: "강릉 공략전", enemies: ["caocao", "xuhuang", "zhanghe"], enemyBonus: 20,
    fame: 700, troops: 4, maxLevel: 7, after: "xiangyang", needs: { base: "xiangyang", office: 5 }
  }
} satisfies Record<string, CastleInfo>;

/** 장(챕터): 마지막 성을 점령하면 그 장의 엔딩. 지금은 1장뿐 */
export const CHAPTERS = [
  { title: "1장 · 형주 평정", last: "jiangling", text: "신야에서 양양, 강릉까지. 형주의 요충지가 모두 그대의 깃발 아래 들어왔다." }
] as const;

/** 성 순서 (공략 차례) */
export const CASTLE_ORDER = Object.keys(CASTLES) as (keyof typeof CASTLES)[];

export type CastleId = keyof typeof CASTLES;
