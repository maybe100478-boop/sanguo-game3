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
    // 1턴 첫 행동은 가장 빠른 장수
    const r = simulateBattle(setup(1));
    const fastest = turnOrder(r.units)[0];
    expect(r.events[1]).toMatchObject({ kind: "act", actor: fastest.id });
  });

  it("보정치를 바꾸면 행동 순서도 바뀐다", () => {
    const order = turnOrder(makeUnits(setup(1, { bonus: { e0: { spd: 100 } } })));
    expect(order[0].id).toBe("e0");
  });

  it("같은 시드면 같은 전투가 나온다", () => {
    expect(simulateBattle(setup(42))).toEqual(simulateBattle(setup(42)));
    const many = new Set([1, 2, 3, 4, 5, 6].map(s => JSON.stringify(simulateBattle(setup(s)).events)));
    expect(many.size).toBeGreaterThan(1); // 시드가 다르면 대개 다르다
  });

  it("보정치가 피해에 반영된다 (명장 능력치 + 보정치)", () => {
    const firstHit = (s: BattleSetup) => {
      const e = simulateBattle(s).events.find(e => e.kind === "act" && e.actor === "a1");
      return e && e.kind === "act" ? e.hits[0].damage : 0;
    };
    const plain = firstHit(setup(7));
    const boosted = firstHit(setup(7, { bonus: { a1: { lead: 50 } } })); // 조운은 원거리 → 통솔력으로 때린다
    expect(boosted).toBeGreaterThan(plain);
  });

  it("한쪽이 모두 쓰러지면 승리 또는 패배", () => {
    const win = simulateBattle(setup(3, { bonus: { a0: { war: 300 }, a1: { lead: 300 }, a2: { war: 300 } } }));
    expect(win.outcome).toBe("win");
    expect(win.events.at(-1)).toEqual({ kind: "end", outcome: "win" });
    const lose = simulateBattle(setup(3, { bonus: { e0: { int: 300 }, e1: { war: 300 }, e2: { lead: 300 } } }));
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
    expect(josa("하후연", "이", "가")).toBe("이");
    expect(josa("조조", "이", "가")).toBe("가");
    expect(josa("관우", "이", "가")).toBe("가");
  });

  it("선봉이 모두 쓰러지면 본대가 나와 남은 적과 이어 싸운다 (적 생명력 그대로)", () => {
    // 선봉은 아주 약하게, 본대는 아주 세게
    const weak = { e0: { int: 300 }, e1: { war: 300 }, e2: { lead: 300 } };
    const r = simulateBattle(setup(5, {
      reserves: [team(["machao", "lubu", "zhugeliang"])],
      bonus: { ...weak, b0: { war: 400, def: 400, spd: 300 }, b1: { war: 400, def: 400, spd: 300 }, b2: { int: 400, def: 400, spd: 300 } }
    }));
    const waveAt = r.events.findIndex(e => e.kind === "wave");
    expect(waveAt).toBeGreaterThan(0);
    expect(r.events[waveAt]).toEqual({ kind: "wave", wave: 1 });
    // 본대가 나오기 전에는 본대가 행동하지 않고, 나온 뒤에는 선봉이 행동하지 않는다
    const actors = (from: number, to: number) => r.events.slice(from, to).flatMap(e => (e.kind === "act" ? [e.actor] : []));
    expect(actors(0, waveAt).some(a => a.startsWith("b"))).toBe(false);
    expect(actors(waveAt, r.events.length).some(a => a.startsWith("a"))).toBe(false);
    expect(r.outcome).toBe("win");
    expect(battleLog(r.events, r.units)).toContain("── 본대 출격! ──");
  });

  it("본대까지 모두 쓰러지면 패배", () => {
    const strong = { e0: { int: 900 }, e1: { war: 900 }, e2: { lead: 900 } };
    const r = simulateBattle(setup(5, { reserves: [team(["machao", "lubu", "zhugeliang"])], bonus: strong }));
    expect(r.events.some(e => e.kind === "wave")).toBe(true);
    expect(r.outcome).toBe("lose");
  });

  it("본대가 없으면 선봉만 싸운다", () => {
    const r = simulateBattle(setup(5, { reserves: [[]] }));
    expect(r.units.filter(u => u.side === "ally").every(u => u.wave === 0)).toBe(true);
    expect(r.events.some(e => e.kind === "wave")).toBe(false);
  });
});
