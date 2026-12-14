import { describe, expect, it } from "vitest";
import { ACTION, EXCHANGE, START_RESOURCES } from "../src/data/economy";
import { CASTLES, FAME_GAIN, FAME_LIMITS, START, TAVERN } from "../src/data/home";
import { OFFICERS } from "../src/data/officers";
import {
  addOfficer, applyBattle, canDraw, canExchange, canTakeMoreCastles, castleLimit, clearSlot, drawOfficer, drawTable, exchange, fameForNext,
  newGame, openSquads, sortieTeams, squadOf, toggleFormation, troops
} from "../src/rules/game";
import { makeRandom } from "../src/rules/random";

/** 원하는 수가 나오는 가짜 난수 */
const fixed = (v: number) => () => v;

describe("본거지: 뽑기·편성·점령", () => {
  it("처음엔 관우 한 명, 자원, 금화, 명성, 부대 1개", () => {
    const s = newGame(0);
    expect(s.owned).toEqual(["guanyu"]);
    expect(s.squads).toEqual([["guanyu", null, null], [null, null, null]]);
    expect(s.res).toEqual(START_RESOURCES);
    expect(s.gold).toBe(START.gold);
    expect(s.fame).toBe(START.fame);
    expect(troops(s)).toBe(1);
  });

  it("뽑기 표: 확률 합이 1, 주점 장수는 모두 장수 데이터에 있다", () => {
    const table = drawTable();
    expect(table.reduce((a, r) => a + r.rate, 0)).toBeCloseTo(1, 10);
    for (const { id } of table) expect(OFFICERS[id]?.id).toBe(id);
    expect(new Set(TAVERN.guests).size).toBe(TAVERN.guests.length);
  });

  it("뽑으면 금화가 줄고 새 장수는 빈 편성 칸에 들어간다", () => {
    const r = drawOfficer(newGame(0), fixed(0))!; // 표의 첫 장수 (조운)
    expect(r.id).toBe(TAVERN.guests[0]);
    expect(r.isNew).toBe(true);
    expect(r.state.gold).toBe(START.gold - TAVERN.drawCost);
    expect(r.state.ap).toBe(ACTION.max - ACTION.cost.draw);
    expect(r.state.squads[0]).toEqual(["guanyu", r.id, null]);
  });

  it("이미 있는 장수가 나오면 기억 조각 +1", () => {
    const once = drawOfficer(newGame(0), fixed(0))!.state;
    const twice = drawOfficer(once, fixed(0))!;
    expect(twice.isNew).toBe(false);
    expect(twice.state.owned).toEqual(once.owned);
    expect(twice.state.shards[twice.id]).toBe(1);
  });

  it("금화가 모자라면 못 뽑는다", () => {
    expect(drawOfficer({ ...newGame(0), gold: TAVERN.drawCost - 1 }, fixed(0))).toBeNull();
    expect(canDraw({ ...newGame(0), ap: ACTION.cost.draw - 1 })).toBe("ap");
  });

  it("많이 뽑으면 확률 표와 비슷하게 나온다", () => {
    const rand = makeRandom(7);
    const count = new Map<string, number>();
    let s = { ...newGame(0), gold: TAVERN.drawCost * 20000 };
    for (let i = 0; i < 20000; i++) {
      const r = drawOfficer({ ...s, ap: ACTION.max }, rand)!;
      s = r.state;
      count.set(r.id, (count.get(r.id) ?? 0) + 1);
    }
    for (const { id, rate } of drawTable()) expect((count.get(id) ?? 0) / 20000).toBeCloseTo(rate, 1);
  });

  it("자원 한 묶음을 금화로 바꾼다. 모자라면 그대로", () => {
    const s = newGame(0);
    const rich = { ...s, res: { food: 1000, wood: 1000, stone: 1000, iron: 1000 } };
    const t = exchange(rich);
    expect(t.gold).toBe(rich.gold + EXCHANGE.gold);
    expect(t.res.iron).toBe(1000 - EXCHANGE.cost.iron);
    expect(exchange(s)).toBe(s); // 처음엔 자원 0
    expect(canExchange({ ...rich, ap: 0 })).toBe("ap");
    expect(t.ap).toBe(ACTION.max - ACTION.cost.exchange);
  });

  it("편성: 누르면 빠지고 다시 누르면 첫 빈 칸에", () => {
    let s = addOfficer(addOfficer(newGame(0), "zhaoyun"), "zhangfei");
    expect(sortieTeams(s)).toEqual([["guanyu", "zhaoyun", "zhangfei"]]);
    s = toggleFormation(s, "guanyu");
    expect(s.squads[0]).toEqual([null, "zhaoyun", "zhangfei"]);
    expect(sortieTeams(s)).toEqual([["zhaoyun", "zhangfei"]]);
    s = clearSlot(s, 0, 2);
    s = toggleFormation(s, "zhangfei");
    expect(s.squads[0]).toEqual(["zhangfei", "zhaoyun", null]);
    expect(toggleFormation(s, "caocao")).toBe(s);
  });

  it("본대는 부대가 2개(본거지 3레벨)일 때만 열린다", () => {
    let s = addOfficer(addOfficer(newGame(0), "zhaoyun"), "zhangfei");
    s = addOfficer(s, "lubu"); // 선봉이 꽉 찼고 본대는 닫혀 있다 → 편성 밖
    expect(openSquads(s)).toBe(1);
    expect(squadOf(s, "lubu")).toBe(-1);
    expect(toggleFormation(s, "lubu", 1)).toBe(s);
    s = { ...s, home: 3 };
    expect(openSquads(s)).toBe(2);
    s = toggleFormation(s, "lubu", 1);
    expect(s.squads[1]).toEqual(["lubu", null, null]);
    expect(sortieTeams(s)).toEqual([["guanyu", "zhaoyun", "zhangfei"], ["lubu"]]);
    // 같은 장수는 한 부대에만: 누르면 빠진다
    s = toggleFormation(s, "lubu", 0);
    expect(squadOf(s, "lubu")).toBe(-1);
    // 본대가 열리면 새로 들어온 장수는 빈 본대로
    expect(addOfficer(s, "machao").squads[1]).toEqual(["machao", null, null]);
  });

  it("이기면 신야 점령, 부대 +1. 지거나 비기면 그대로", () => {
    const s = newGame(0); // 본거지 1레벨: 부대 1개
    expect(applyBattle(s, "sinya", "lose")).toBe(s);
    expect(applyBattle(s, "sinya", "draw")).toBe(s);
    const won = applyBattle(s, "sinya", "win");
    expect(won.captured).toEqual(["sinya"]);
    expect(troops(won)).toBe(2);
    expect(applyBattle(won, "sinya", "win")).toBe(won);
  });
});

describe("명성", () => {
  it("명성에 따라 가질 수 있는 성 수", () => {
    expect(castleLimit(0)).toBe(1);
    expect(castleLimit(FAME_LIMITS[1].fame - 1)).toBe(1);
    expect(castleLimit(FAME_LIMITS[1].fame)).toBe(2);
    expect(castleLimit(1e9)).toBe(FAME_LIMITS.at(-1)!.castles);
  });

  it("처음 명성으로 신야는 공략할 수 있다", () => {
    expect(canTakeMoreCastles(newGame(0))).toBe(true);
  });

  it("성을 점령하면 그 성의 명성만큼 오른다 (한 번만)", () => {
    const s = newGame(0);
    const won = applyBattle(s, "sinya", "win");
    expect(won.fame).toBe(START.fame + CASTLES.sinya.fame);
    expect(applyBattle(won, "sinya", "win").fame).toBe(won.fame);
    expect(applyBattle(s, "sinya", "lose").fame).toBe(START.fame);
  });

  it("본거지 3레벨(명성 +125)에 신야(+150)까지 먹으면 성 2개를 가질 명성이 된다", () => {
    const fame = START.fame + 2 * FAME_GAIN.homeLevelFame + 3 * FAME_GAIN.homeLevelFame + CASTLES.sinya.fame;
    expect(castleLimit(fame)).toBeGreaterThanOrEqual(2);
  });

  it("명성이 모자라면 더 공략할 수 없다", () => {
    const won = applyBattle(newGame(0), "sinya", "win");
    const low = { ...won, fame: 0 };
    expect(canTakeMoreCastles(low)).toBe(false);
    expect(fameForNext(low)).toBe(FAME_LIMITS[1].fame);
  });
});
