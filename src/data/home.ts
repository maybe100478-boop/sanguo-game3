import type { GradeId } from "./grades";

// 본거지·주점·편성 숫자 (임시 값). 뽑기 재화가 정해지기 전까지 등용은 식량으로 한다.
export const START = {
  /** 처음 식량 */
  food: 300,
  /** 처음부터 데리고 있는 장수 (기획서 6장: 처음에 관우를 준다) */
  officers: ["guanyu"]
};

export const TAVERN = {
  /** 주점에 와 있는 장수 (보이는 순서) */
  guests: [
    "zhaoyun", "zhangfei", "zhugeliang", "machao", "huangzhong", "lubu", "zhouyu",
    "ganning", "weiyan", "guanping", "zhoucang", "menghuo"
  ],
  /** 등급별 등용 비용 (식량) */
  cost: { myeongjang: 100, yongjang: 60, mujang: 40 } as Record<GradeId, number>
};

/** 편성 칸 수 = 전투에 나가는 장수 수 (등급 상관없음). 칸 순서가 전투 화면 위·가운데·아래 */
export const FORMATION_SIZE = 3;

/** 공략할 성 (지금은 신야 하나) */
export const CASTLES = {
  sinya: { name: "신야", title: "신야 공략전", enemies: ["caocao", "xiahoudun", "xiahouyuan"] }
} as const;

export type CastleId = keyof typeof CASTLES;
