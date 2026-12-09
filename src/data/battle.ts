// 전투 숫자는 모두 여기서 고친다.
import type { AttackType, StatKey } from "./officers";

export const BATTLE = {
  /** 이 라운드를 넘기면 무승부 (한 라운드 = 살아 있는 모두가 한 번씩 행동) */
  maxRounds: 20,
  /** 생명력 = hpBase + 통솔력 × hpPerLead */
  hpBase: 200,
  hpPerLead: 4,
  /** 피해 = (공격 능력치 × atkWeight − 막는 능력치) × 유형 배율 × 흔들림, 최소 minDamage */
  atkWeight: 2,
  minDamage: 5,
  /** 피해 흔들림 (0.9 ~ 1.1배) */
  spreadMin: 0.9,
  spreadMax: 1.1
} as const;

/** 공격 유형마다: 어떤 능력치로 때리고, 상대의 어떤 능력치로 막는지, 배율 */
export const ATTACK_TYPES: Record<AttackType, { name: string; atk: StatKey; def: StatKey; mult: number; aim: string }> = {
  melee:  { name: "근거리", atk: "war",  def: "def", mult: 1.0, aim: "마주 선 적 (없으면 가까운 적)" },
  ranged: { name: "원거리", atk: "lead", def: "def", mult: 0.9, aim: "생명력이 가장 적은 적" },
  magic:  { name: "마법",   atk: "int",  def: "int", mult: 1.0, aim: "무작위 적" }
};

export const STAT_NAMES: Record<StatKey, string> = {
  war: "무력", lead: "통솔력", def: "방어력", int: "지능", spd: "속도"
};
