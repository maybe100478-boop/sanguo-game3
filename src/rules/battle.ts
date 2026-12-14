// 3:3 자동 전투 (그림 없는 순수 규칙).
// 우리 편은 부대(웨이브)가 여럿일 수 있다: 선봉이 모두 쓰러지면 본대가 나와 남은 적과 이어 싸운다 (적 생명력은 그대로).
// 피해 계산은 언제나 "명장 능력치 + 보정치". 보정치는 지금 0이고, 나중에 용장·무장 시너지로 채운다.
import { ATTACK_TYPES, BATTLE } from "../data/battle";
import type { AttackType, Officer, Skill, StatKey, Stats } from "../data/officers";
import { makeRandom, type Random } from "./random";

export type Side = "ally" | "enemy";
export type Bonus = Partial<Stats>;
export type Outcome = "win" | "draw" | "lose";

export type Unit = {
  /** a0~a2 (선봉), b0~b2 (본대), e0~e2 (적) */
  id: string;
  side: Side;
  /** 우리 편 부대 번호 (0 = 선봉, 1 = 본대). 적은 0 */
  wave: number;
  slot: number;
  officer: Officer;
  bonus: Bonus;
  maxHp: number;
};

export type Hit = { target: string; damage: number; hp: number; down: boolean };

export type BattleEvent =
  | { kind: "round"; round: number }
  /** 앞 부대가 모두 쓰러져 다음 부대가 나왔다 */
  | { kind: "wave"; wave: number }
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
  /** 선봉 */
  allies: Officer[];
  /** 선봉이 지면 이어 싸우는 부대들 (본대). 없으면 선봉만 */
  reserves?: Officer[][];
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

const WAVE_LETTERS = "abcd";

export function makeUnits(setup: Pick<BattleSetup, "allies" | "reserves" | "enemies" | "bonus">): Unit[] {
  const make = (side: Side, wave: number, list: Officer[]) => list.map((officer, slot) => {
    const id = `${side === "ally" ? WAVE_LETTERS[wave] : "e"}${slot}`;
    const bonus = setup.bonus?.[id] ?? {};
    return { id, side, wave, slot, officer, bonus, maxHp: maxHpOf({ officer, bonus }) };
  });
  const waves = [setup.allies, ...(setup.reserves ?? [])].filter(w => w.length > 0);
  return [...waves.flatMap((w, i) => make("ally", i, w)), ...make("enemy", 0, setup.enemies)];
}

/** 우리 편 부대 수 */
export const waveCount = (units: Unit[]) => 1 + Math.max(0, ...units.filter(u => u.side === "ally").map(u => u.wave));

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
  const waves = waveCount(units);
  const hp = new Map(units.map(u => [u.id, u.maxHp]));
  let wave = 0;
  /** 지금 싸우는 유닛: 지금 부대의 우리 편 + 적 */
  const inPlay = (u: Unit) => u.side === "enemy" || u.wave === wave;
  const alive = (side: Side) => units.filter(u => u.side === side && inPlay(u) && hp.get(u.id)! > 0);
  const events: BattleEvent[] = [];
  let outcome: Outcome = "draw";
  let round = 0;
  /** 이번 부대가 싸운 라운드 (부대마다 maxRounds 까지) */
  let waveRounds = 0;

  battle: while (waveRounds < maxRounds) {
    round++;
    waveRounds++;
    events.push({ kind: "round", round });
    for (const actor of turnOrder(units.filter(inPlay))) {
      if (hp.get(actor.id)! <= 0 || !inPlay(actor)) continue;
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
      if (alive("ally").length === 0) {
        if (wave + 1 >= waves) { outcome = "lose"; break battle; }
        // 다음 부대가 나와 이어 싸운다. 새 라운드부터
        wave++;
        waveRounds = 0;
        events.push({ kind: "wave", wave });
        continue battle;
      }
    }
  }
  events.push({ kind: "end", outcome });
  return { seed: setup.seed, units, events, outcome, rounds: round };
}
