// 장수 데이터 (임시 값). 능력치는 1~100.
import type { FactionId } from "./factions";
import type { GradeId } from "./grades";
import { CASTLES } from "./home";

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
  xiahouyuan: {
    id: "xiahouyuan", name: "하후연", faction: "wei", grade: "myeongjang", art: "officer-xiahouyuan", attack: "ranged",
    stats: { war: 88, lead: 84, def: 70, int: 60, spd: 94 },
    skill: { name: "질풍연사", chance: 0.3, power: 1.7, target: "one", line: "사흘 길을 하루에 달려왔다. 화살은 더 빠르지.", desc: "적 한 명에게 큰 피해" }
  },
  caocao: {
    id: "caocao", name: "조조", faction: "wei", grade: "myeongjang", art: "officer-caocao", attack: "magic",
    stats: { war: 70, lead: 96, def: 74, int: 92, spd: 68 },
    skill: { name: "패왕의 계", chance: 0.3, power: 0.8, target: "all", line: "천하의 흐름은 이미 내 손바닥 위에 있다.", desc: "적 전체에게 피해" }
  }
};

/** 시험용 신야 공략전 (주소 ?seed= 와 자동 시험에서 쓴다). 게임에서는 편성한 장수가 나간다 */
export const SINYA_BATTLE = {
  title: CASTLES.sinya.title,
  allies: ["guanyu", "zhaoyun", "zhangfei"],
  enemies: [...CASTLES.sinya.enemies]
};
