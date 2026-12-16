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
  },
  // ---- 12-11 추가 6명 (사용자 지시) ----
  dianwei: {
    id: "dianwei", name: "전위", faction: "wei", grade: "myeongjang", art: "officer-dianwei", attack: "melee",
    stats: { war: 95, lead: 60, def: 86, int: 35, spd: 66 },
    skill: { name: "쌍철극", chance: 0.3, power: 1.9, target: "one", line: "주공의 막사엔 한 걸음도 들이지 않겠다!", desc: "적 한 명에게 큰 피해" }
  },
  xuchu: {
    id: "xuchu", name: "허저", faction: "wei", grade: "myeongjang", art: "officer-xuchu", attack: "melee",
    stats: { war: 96, lead: 64, def: 84, int: 36, spd: 62 },
    skill: { name: "호치 맹격", chance: 0.3, power: 1.9, target: "one", line: "범 같은 미치광이라 불러도 좋다. 덤벼라!", desc: "적 한 명에게 큰 피해" }
  },
  caoren: {
    id: "caoren", name: "조인", faction: "wei", grade: "yongjang", art: "officer-caoren", attack: "melee",
    stats: { war: 86, lead: 88, def: 92, int: 60, spd: 56 },
    skill: { name: "철벽수성", chance: 0.25, power: 1.5, target: "one", line: "이 성문은 내 등 뒤에 있다. 지나가려면 나를 넘어라.", desc: "적 한 명에게 피해" }
  },
  sunquan: {
    id: "sunquan", name: "손권", faction: "wu", grade: "myeongjang", art: "officer-sunquan", attack: "ranged",
    stats: { war: 67, lead: 92, def: 76, int: 86, spd: 70 },
    skill: { name: "강동의 주인", chance: 0.3, power: 0.75, target: "all", line: "강동의 백성과 장수들이 모두 나의 칼이다.", desc: "적 전체에게 피해" }
  },
  sunce: {
    id: "sunce", name: "손책", faction: "wu", grade: "myeongjang", art: "officer-sunce", attack: "melee",
    stats: { war: 94, lead: 90, def: 74, int: 70, spd: 86 },
    skill: { name: "소패왕 돌격", chance: 0.3, power: 1.9, target: "one", line: "강동은 내가 한 뼘씩 되찾는다!", desc: "적 한 명에게 큰 피해" }
  },
  luxun: {
    id: "luxun", name: "육손", faction: "wu", grade: "myeongjang", art: "officer-luxun", attack: "magic",
    stats: { war: 62, lead: 92, def: 70, int: 95, spd: 74 },
    skill: { name: "연영 화공", chance: 0.3, power: 0.85, target: "all", line: "칠백 리 진영이라도 불 한 줄기면 족하다.", desc: "적 전체에게 피해" }
  },
  // ---- 12-14 추가: 양양 수비 (지금은 적으로만 나온다) ----
  zhangliao: {
    id: "zhangliao", name: "장료", faction: "wei", grade: "myeongjang", art: "officer-zhangliao", attack: "melee",
    stats: { war: 92, lead: 92, def: 80, int: 78, spd: 84 },
    skill: { name: "위진소요진", chance: 0.3, power: 0.8, target: "all", line: "팔백 기면 십만 대군도 흔들 수 있다!", desc: "적 전체에게 피해" }
  },
  // ---- 12-16 추가: 강릉 수비 (적으로만) ----
  xuhuang: {
    id: "xuhuang", name: "서황", faction: "wei", grade: "myeongjang", art: "officer-xuhuang", attack: "melee",
    stats: { war: 90, lead: 86, def: 82, int: 70, spd: 72 },
    skill: { name: "장진도격", chance: 0.3, power: 1.8, target: "one", line: "대부(大斧) 한 자루면 포위도 뚫는다!", desc: "적 한 명에게 큰 피해" }
  },
  zhanghe: {
    id: "zhanghe", name: "장합", faction: "wei", grade: "myeongjang", art: "officer-zhanghe", attack: "ranged",
    stats: { war: 89, lead: 88, def: 78, int: 74, spd: 82 },
    skill: { name: "교변진", chance: 0.3, power: 1.8, target: "one", line: "진형은 물처럼, 창끝은 바위처럼.", desc: "적 한 명에게 큰 피해" }
  },
  // ---- 12-16 추가: 무장 4명 (주점 뽑기, 맹획만 나오던 문제) ----
  liaohua: {
    id: "liaohua", name: "요화", faction: "shu", grade: "mujang", art: "officer-liaohua", attack: "melee",
    stats: { war: 76, lead: 70, def: 72, int: 58, spd: 66 },
    skill: { name: "선봉돌파", chance: 0.25, power: 1.5, target: "one", line: "황건 때부터 싸워 온 몸이다. 비켜라!", desc: "적 한 명에게 피해" }
  },
  madai: {
    id: "madai", name: "마대", faction: "shu", grade: "mujang", art: "officer-madai", attack: "ranged",
    stats: { war: 80, lead: 72, def: 68, int: 52, spd: 74 },
    skill: { name: "기습 일격", chance: 0.25, power: 1.5, target: "one", line: "여기 있다! 누가 감히 나를 베겠느냐!", desc: "적 한 명에게 피해" }
  },
  panzhang: {
    id: "panzhang", name: "반장", faction: "wu", grade: "mujang", art: "officer-panzhang", attack: "melee",
    stats: { war: 80, lead: 68, def: 70, int: 50, spd: 64 },
    skill: { name: "매복 습격", chance: 0.25, power: 1.5, target: "one", line: "수풀 속 매복은 내 전문이지.", desc: "적 한 명에게 피해" }
  },
  wenpin: {
    id: "wenpin", name: "문빙", faction: "wei", grade: "mujang", art: "officer-wenpin", attack: "ranged",
    stats: { war: 74, lead: 78, def: 80, int: 62, spd: 60 },
    skill: { name: "강하 수비", chance: 0.25, power: 1.4, target: "one", line: "이 강을 지키는 한 아무도 건너지 못한다.", desc: "적 한 명에게 피해" }
  }
};

/** 시험용 신야 공략전 (주소 ?seed= 와 자동 시험에서 쓴다). 게임에서는 편성한 장수가 나간다 */
export const SINYA_BATTLE = {
  title: CASTLES.sinya.title,
  allies: ["guanyu", "zhaoyun", "zhangfei"],
  enemies: [...CASTLES.sinya.enemies]
};
