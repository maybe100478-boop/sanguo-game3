// 명장 3:3 자동 전투 (그림 없는 순수 규칙).
// 피해 계산은 언제나 "명장 능력치 + 보정치". 보정치는 지금 0이고, 나중에 용장·무장 시너지로 채운다.
import { ATTACK_TYPES, BATTLE } from "../data/battle";
import type { AttackType, Officer, Skill, StatKey, Stats } from "../data/officers";
import { makeRandom, type Random } from "./random";

export type Side = "ally" | "enemy";
export type Bonus = Partial<Stats>;
export type Outcome = "win" | "draw" | "lose";

export type Unit = {
  /** a0~a2 (우리 편), e0~e2 (적) */
  id: string;
  side: Side;
  slot: number;
  officer: Officer;
  bonus: Bonus;
  maxHp: number;
};

export type Hit = { target: string; damage: number; hp: number; down: boolean };

export type BattleEvent =
  | { kind: "round"; round: number }
  | { kind: "act"; actor: string; attack: AttackType; skill: Skill | null; hits: Hit[] }
  | { kind: "end"; outcome: Outcome };

export type BattleResult = {
  seed: number;
  units: Unit[];
  events: BattleEvent[];
  outcome: Outcome;
  rounds: number;
};

export type BattleSetup = {
  allies: Officer[];
  enemies: Officer[];
  seed: number;
  maxRounds?: number;
  /** 장수(유닛 id)마다 보정치. 없으면 0 */
  bonus?: Record<string, Bonus>;
};

/** 명장 능력치 + 보정치 */
export const stat = (u: Pick<Unit, "officer" | "bonus">, key: StatKey) => u.officer.stats[key] + (u.bonus[key] ?? 0);

export const maxHpOf = (u: Pick<Unit, "officer" | "bonus">) =>
  BATTLE.hpBase + (u.officer.stats.lead + (u.bonus.lead ?? 0)) * BATTLE.hpPerLead;

export function makeUnits(setup: Pick<BattleSetup, "allies" | "enemies" | "bonus">): Unit[] {
  const make = (side: Side, list: Officer[]) => list.map((officer, slot) => {
    const id = `${side === "ally" ? "a" : "e"}${slot}`;
    const bonus = setup.bonus?.[id] ?? {};
    return { id, side, slot, officer, bonus, maxHp: maxHpOf({ officer, bonus }) };
  });
  return [...make("ally", setup.allies), ...make("enemy", setup.enemies)];
}

/** 이번 라운드 행동 순서: 속도 높은 순. 같으면 우리 편 먼저, 그다음 앞 칸 먼저 */
export function turnOrder(units: Unit[]): Unit[] {
  return [...units].sort((x, y) =>
    stat(y, "spd") - stat(x, "spd") ||
    (x.side === y.side ? 0 : x.side === "ally" ? -1 : 1) ||
    x.slot - y.slot);
}

/** 한 번 때릴 때 피해 */
export function damageOf(attacker: Unit, target: Unit, power: number, rand: Random): number {
  const t = ATTACK_TYPES[attacker.officer.attack];
  const base = stat(attacker, t.atk) * BATTLE.atkWeight - stat(target, t.def);
  const spread = BATTLE.spreadMin + rand() * (BATTLE.spreadMax - BATTLE.spreadMin);
  return Math.max(BATTLE.minDamage, Math.round(base * t.mult * power * spread));
}

function pickTarget(actor: Unit, foes: Unit[], hp: Map<string, number>, rand: Random): Unit {
  switch (actor.officer.attack) {
    case "melee":
      return foes.find(f => f.slot === actor.slot) ??
        [...foes].sort((a, b) => Math.abs(a.slot - actor.slot) - Math.abs(b.slot - actor.slot) || a.slot - b.slot)[0];
    case "ranged":
      return [...foes].sort((a, b) => hp.get(a.id)! - hp.get(b.id)! || a.slot - b.slot)[0];
    case "magic":
      return foes[Math.floor(rand() * foes.length)];
  }
}

export function simulateBattle(setup: BattleSetup): BattleResult {
  const rand = makeRandom(setup.seed);
  const maxRounds = setup.maxRounds ?? BATTLE.maxRounds;
  const units = makeUnits(setup);
  const hp = new Map(units.map(u => [u.id, u.maxHp]));
  const alive = (side: Side) => units.filter(u => u.side === side && hp.get(u.id)! > 0);
  const events: BattleEvent[] = [];
  let outcome: Outcome = "draw";
  let round = 0;

  battle: while (round < maxRounds) {
    round++;
    events.push({ kind: "round", round });
    for (const actor of turnOrder(units)) {
      if (hp.get(actor.id)! <= 0) continue;
      const foes = alive(actor.side === "ally" ? "enemy" : "ally");
      const skill = rand() < actor.officer.skill.chance ? actor.officer.skill : null;
      const targets = skill?.target === "all" ? foes : [pickTarget(actor, foes, hp, rand)];
      const hits = targets.map(target => {
        const damage = damageOf(actor, target, skill?.power ?? 1, rand);
        const left = Math.max(0, hp.get(target.id)! - damage);
        hp.set(target.id, left);
        return { target: target.id, damage, hp: left, down: left === 0 };
      });
      events.push({ kind: "act", actor: actor.id, attack: actor.officer.attack, skill, hits });
      if (alive("enemy").length === 0) { outcome = "win"; break battle; }
      if (alive("ally").length === 0) { outcome = "lose"; break battle; }
    }
  }
  events.push({ kind: "end", outcome });
  return { seed: setup.seed, units, events, outcome, rounds: round };
}
