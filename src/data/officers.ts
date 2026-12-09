// 장수 데이터 (임시 값). 능력치는 1~100.
import type { FactionId } from "./factions";
import type { GradeId } from "./grades";

export type StatKey = "war" | "lead" | "def" | "int" | "spd";
export type Stats = Record<StatKey, number>;
export type AttackType = "melee" | "ranged" | "magic";

export type Skill = {
  name: string;
  /** 발동 확률 (0~1) */
  chance: number;
  /** 피해 배율 */
  power: number;
  /** one: 한 명, all: 적 전체 */
  target: "one" | "all";
  /** 발동할 때 외치는 대사 */
  line: string;
  desc: string;
};

export type Officer = {
  id: string;
  name: string;
  faction: FactionId;
  grade: GradeId;
  stats: Stats;
  attack: AttackType;
  skill: Skill;
  /** 그림 열쇠 이름 (assets.ts) */
  art: string;
};

export const OFFICERS: Record<string, Officer> = {
  guanyu: {
    id: "guanyu", name: "관우", faction: "shu", grade: "myeongjang", art: "officer-guanyu", attack: "melee",
    stats: { war: 96, lead: 92, def: 82, int: 74, spd: 70 },
    skill: { name: "청룡참", chance: 0.3, power: 2.0, target: "one", line: "의리를 저버린 자, 이 칼끝을 피하지 못하리라.", desc: "적 한 명에게 큰 피해" }
  },
  zhangfei: {
    id: "zhangfei", name: "장비", faction: "shu", grade: "myeongjang", art: "officer-zhangfei", attack: "melee",
    stats: { war: 97, lead: 80, def: 76, int: 32, spd: 62 },
    skill: { name: "벽력일갈", chance: 0.25, power: 0.8, target: "all", line: "누가 감히 내 앞을 막아서느냐!", desc: "적 전체에게 피해" }
  },
  zhaoyun: {
    id: "zhaoyun", name: "조운", faction: "shu", grade: "myeongjang", art: "officer-zhaoyun", attack: "ranged",
    stats: { war: 94, lead: 88, def: 80, int: 76, spd: 90 },
    skill: { name: "백마비창", chance: 0.3, power: 1.8, target: "one", line: "흰 말이 지나간 자리엔 길이 열린다.", desc: "적 한 명에게 큰 피해" }
  },
  xiahoudun: {
    id: "xiahoudun", name: "하후돈", faction: "wei", grade: "myeongjang", art: "officer-xiahoudun", attack: "melee",
    stats: { war: 90, lead: 84, def: 78, int: 58, spd: 72 },
    skill: { name: "독안돌격", chance: 0.3, power: 1.8, target: "one", line: "눈 하나쯤이야, 아직 하나가 남았다!", desc: "적 한 명에게 큰 피해" }
  },
  yujin: {
    id: "yujin", name: "우금", faction: "wei", grade: "myeongjang", art: "officer-yujin", attack: "ranged",
    stats: { war: 76, lead: 86, def: 88, int: 68, spd: 52 },
    skill: { name: "엄군일제사", chance: 0.25, power: 0.7, target: "all", line: "대열을 흐트러뜨리지 마라. 일제히 쏴라!", desc: "적 전체에게 피해" }
  },
  lidian: {
    id: "lidian", name: "이전", faction: "wei", grade: "myeongjang", art: "officer-lidian", attack: "magic",
    stats: { war: 74, lead: 80, def: 72, int: 84, spd: 66 },
    skill: { name: "복병계", chance: 0.3, power: 1.7, target: "one", line: "서두르는 군대는 숲을 살피지 않는 법.", desc: "적 한 명에게 큰 피해" }
  }
};

/** 임시 전투: 신야 공략전 */
export const SINYA_BATTLE = {
  title: "신야 공략전",
  allies: ["guanyu", "zhangfei", "zhaoyun"],
  enemies: ["xiahoudun", "yujin", "lidian"]
};
