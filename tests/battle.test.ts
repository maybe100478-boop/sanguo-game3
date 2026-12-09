import { describe, expect, it } from "vitest";
import { OFFICERS, SINYA_BATTLE } from "../src/data/officers";
import { makeUnits, simulateBattle, turnOrder, type BattleSetup } from "../src/rules/battle";
import { battleLog, josa } from "../src/rules/battleLog";

const team = (ids: string[]) => ids.map(id => OFFICERS[id]);
const setup = (seed: number, more: Partial<BattleSetup> = {}): BattleSetup => ({
  allies: team(SINYA_BATTLE.allies), enemies: team(SINYA_BATTLE.enemies), seed, ...more
});

describe("명장 3:3 자동 전투", () => {
  it("속도가 높은 순서로 행동한다", () => {
    const order = turnOrder(makeUnits(setup(1))).map(u => u.officer.stats.spd);
    expect(order).toEqual([...order].sort((a, b) => b - a));
    // 1턴 행동 순서도 같은지 (조운 90 이 맨 먼저)
    const r = simulateBattle(setup(1));
    const firstActs = r.events.slice(1, 4).filter(e => e.kind === "act");
    expect(firstActs[0]).toMatchObject({ actor: "a2" });
  });

  it("보정치를 바꾸면 행동 순서도 바뀐다", () => {
    const order = turnOrder(makeUnits(setup(1, { bonus: { e1: { spd: 100 } } })));
    expect(order[0].id).toBe("e1");
  });

  it("같은 시드면 같은 전투가 나온다", () => {
    expect(simulateBattle(setup(42))).toEqual(simulateBattle(setup(42)));
    const many = new Set([1, 2, 3, 4, 5, 6].map(s => JSON.stringify(simulateBattle(setup(s)).events)));
    expect(many.size).toBeGreaterThan(1); // 시드가 다르면 대개 다르다
  });

  it("보정치가 피해에 반영된다 (명장 능력치 + 보정치)", () => {
    const firstHit = (s: BattleSetup) => {
      const e = simulateBattle(s).events.find(e => e.kind === "act" && e.actor === "a2");
      return e && e.kind === "act" ? e.hits[0].damage : 0;
    };
    const plain = firstHit(setup(7));
    const boosted = firstHit(setup(7, { bonus: { a2: { lead: 50 } } })); // 조운은 원거리 → 통솔력으로 때린다
    expect(boosted).toBeGreaterThan(plain);
  });

  it("한쪽이 모두 쓰러지면 승리 또는 패배", () => {
    const win = simulateBattle(setup(3, { bonus: { a0: { war: 300 }, a1: { war: 300 }, a2: { lead: 300 } } }));
    expect(win.outcome).toBe("win");
    expect(win.events.at(-1)).toEqual({ kind: "end", outcome: "win" });
    const lose = simulateBattle(setup(3, { bonus: { e0: { war: 300 }, e1: { lead: 300 }, e2: { int: 300 } } }));
    expect(lose.outcome).toBe("lose");
  });

  it("최대 턴을 넘기면 무승부", () => {
    const r = simulateBattle(setup(3, { maxRounds: 1 }));
    expect(r.outcome).toBe("draw");
    expect(r.rounds).toBe(1);
  });

  it("보통 전투도 끝까지 가고 로그가 나온다", () => {
    const r = simulateBattle(setup(9));
    expect(["win", "draw", "lose"]).toContain(r.outcome);
    expect(battleLog(r.events, r.units).at(-1)).toMatch(/^전투 끝/);
  });

  it("조사: 받침에 따라 이/가", () => {
    expect(josa("하후돈", "이", "가")).toBe("이");
    expect(josa("우금", "이", "가")).toBe("이");
    expect(josa("이전", "이", "가")).toBe("이");
    expect(josa("관우", "이", "가")).toBe("가");
  });
});
