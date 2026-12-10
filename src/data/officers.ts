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
  },
  // ---- 12-10 추가 10명 (그림 파일이 없으면 카드를 코드로 대충 그려 쓴다: genArt.ts) ----
  zhugeliang: {
    id: "zhugeliang", name: "제갈량", faction: "shu", grade: "myeongjang", art: "officer-zhugeliang", attack: "magic",
    stats: { war: 38, lead: 92, def: 70, int: 100, spd: 72 },
    skill: { name: "팔진도", chance: 0.3, power: 0.85, target: "all", line: "바람이 동남에서 불어올 때, 승부는 이미 끝났소.", desc: "적 전체에게 피해" }
  },
  machao: {
    id: "machao", name: "마초", faction: "shu", grade: "myeongjang", art: "officer-machao", attack: "melee",
    stats: { war: 97, lead: 86, def: 74, int: 44, spd: 86 },
    skill: { name: "서량철기", chance: 0.3, power: 1.9, target: "one", line: "서량의 철기가 간다! 길을 비켜라!", desc: "적 한 명에게 큰 피해" }
  },
  huangzhong: {
    id: "huangzhong", name: "황충", faction: "shu", grade: "myeongjang", art: "officer-huangzhong", attack: "ranged",
    stats: { war: 93, lead: 88, def: 72, int: 62, spd: 66 },
    skill: { name: "백보천양", chance: 0.3, power: 2.0, target: "one", line: "늙었다고 얕보지 마라. 활시위는 아직 팽팽하다.", desc: "적 한 명에게 큰 피해" }
  },
  lubu: {
    id: "lubu", name: "여포", faction: "qun", grade: "myeongjang", art: "officer-lubu", attack: "melee",
    stats: { war: 100, lead: 90, def: 80, int: 30, spd: 88 },
    skill: { name: "방천화극", chance: 0.25, power: 0.9, target: "all", line: "사람 중엔 여포, 말 중엔 적토! 덤벼라!", desc: "적 전체에게 피해" }
  },
  zhouyu: {
    id: "zhouyu", name: "주유", faction: "wu", grade: "myeongjang", art: "officer-zhouyu", attack: "magic",
    stats: { war: 70, lead: 96, def: 72, int: 96, spd: 76 },
    skill: { name: "적벽화공", chance: 0.3, power: 0.85, target: "all", line: "강동의 불길이 너희 배를 모두 삼킬 것이다.", desc: "적 전체에게 피해" }
  },
  ganning: {
    id: "ganning", name: "감녕", faction: "wu", grade: "yongjang", art: "officer-ganning", attack: "melee",
    stats: { war: 92, lead: 84, def: 70, int: 60, spd: 84 },
    skill: { name: "백기야습", chance: 0.3, power: 1.8, target: "one", line: "방울 소리가 들렸다면, 이미 늦은 것이다.", desc: "적 한 명에게 큰 피해" }
  },
  weiyan: {
    id: "weiyan", name: "위연", faction: "shu", grade: "yongjang", art: "officer-weiyan", attack: "melee",
    stats: { war: 90, lead: 82, def: 72, int: 64, spd: 74 },
    skill: { name: "자오곡 기습", chance: 0.25, power: 1.7, target: "one", line: "군사 오천만 주었어도 장안은 벌써 떨어졌을 것을!", desc: "적 한 명에게 큰 피해" }
  },
  guanping: {
    id: "guanping", name: "관평", faction: "shu", grade: "yongjang", art: "officer-guanping", attack: "melee",
    stats: { war: 82, lead: 76, def: 74, int: 66, spd: 70 },
    skill: { name: "부자협공", chance: 0.25, power: 1.6, target: "one", line: "아버님의 칼끝을 제가 잇겠습니다!", desc: "적 한 명에게 큰 피해" }
  },
  zhoucang: {
    id: "zhoucang", name: "주창", faction: "shu", grade: "yongjang", art: "officer-zhoucang", attack: "melee",
    stats: { war: 84, lead: 68, def: 78, int: 40, spd: 68 },
    skill: { name: "충의일격", chance: 0.25, power: 1.6, target: "one", line: "장군의 칼은 이 주창이 들겠소!", desc: "적 한 명에게 큰 피해" }
  },
  menghuo: {
    id: "menghuo", name: "맹획", faction: "nanman", grade: "mujang", art: "officer-menghuo", attack: "melee",
    stats: { war: 86, lead: 74, def: 82, int: 40, spd: 58 },
    skill: { name: "맹수떼 돌격", chance: 0.25, power: 0.7, target: "all", line: "남만의 짐승들아, 모조리 짓밟아라!", desc: "적 전체에게 피해" }
  }
};

/** 시험용 신야 공략전 (주소 ?seed= 와 자동 시험에서 쓴다). 게임에서는 편성한 장수가 나간다 */
export const SINYA_BATTLE = {
  title: CASTLES.sinya.title,
  allies: ["guanyu", "zhaoyun", "zhangfei"],
  enemies: [...CASTLES.sinya.enemies]
};
