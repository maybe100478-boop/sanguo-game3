import { describe, expect, it } from "vitest";
import { BUILDINGS, ECONOMY, START_RESOURCES } from "../src/data/economy";
import { capOf, pending, upgradeCost } from "../src/rules/economy";
import { applyBattle, collectAll, collectFrom, homeLevelOf, newGame, upgradeBuilding } from "../src/rules/game";

const MIN = 60_000;

describe("본거지 자원 캐기", () => {
  it("처음엔 건물 4개 모두 1레벨, 본거지 1레벨", () => {
    const s = newGame(0);
    expect(Object.values(s.buildings).map(b => b.level)).toEqual([1, 1, 1, 1]);
    expect(homeLevelOf(s)).toBe(1);
    expect(s.res).toEqual(START_RESOURCES);
  });

  it("시간이 지나면 쌓이고, 거두면 자원에 들어간다", () => {
    const s = newGame(0);
    expect(pending("farm", s.buildings.farm, 10 * MIN)).toBe(BUILDINGS.farm.rate * 10);
    const t = collectFrom(s, "farm", 10 * MIN);
    expect(t.res.food).toBe(START_RESOURCES.food + BUILDINGS.farm.rate * 10);
    expect(pending("farm", t.buildings.farm, 10 * MIN)).toBe(0);
    // 아직 안 쌓였으면 그대로
    expect(collectFrom(t, "farm", 10 * MIN)).toBe(t);
  });

  it("조각 시간은 버리지 않는다", () => {
    const s = newGame(0);
    // 광산 1분에 3개 → 0.5분이면 1개, 남은 1/6분은 다음에 이어진다
    const t = collectFrom(s, "mine", 0.5 * MIN);
    expect(t.res.iron).toBe(1);
    const u = collectFrom(t, "mine", 1 * MIN);
    expect(u.res.iron).toBe(3);
  });

  it("창고 한도에서 멈춘다 (오래 비워도 한도까지만)", () => {
    const s = newGame(0);
    const day = 24 * 60 * MIN;
    expect(pending("lumber", s.buildings.lumber, day)).toBe(capOf("lumber", 1));
    expect(capOf("lumber", 1)).toBe(BUILDINGS.lumber.rate * ECONOMY.capMinutes);
    const all = collectAll(s, day);
    expect(all.res.wood).toBe(START_RESOURCES.wood + capOf("lumber", 1));
    expect(all.res.stone).toBe(START_RESOURCES.stone + capOf("quarry", 1));
  });

  it("건물은 본거지 레벨까지만 올린다. 성을 먹으면 본거지가 큰다", () => {
    const rich = { ...newGame(0), res: { food: 0, wood: 9999, stone: 9999, iron: 9999 } };
    expect(upgradeBuilding(rich, "farm", 0)).toBe(rich); // 본거지 1레벨이라 안 됨
    const won = applyBattle(rich, "sinya", "win");
    expect(homeLevelOf(won)).toBe(2);
    const up = upgradeBuilding(won, "farm", 0);
    expect(up.buildings.farm.level).toBe(2);
    const cost = upgradeCost(1);
    expect(up.res.wood).toBe(9999 - cost.wood);
    expect(up.res.iron).toBe(9999 - cost.iron);
    // 2레벨은 2배로 쌓인다
    expect(pending("farm", up.buildings.farm, MIN)).toBe(BUILDINGS.farm.rate * 2);
    expect(upgradeBuilding(up, "farm", 0)).toBe(up); // 본거지 2레벨이라 더는 안 됨
  });

  it("자원이 모자라면 못 올린다", () => {
    const poor = applyBattle(newGame(0), "sinya", "win"); // 철광석 0
    expect(upgradeBuilding(poor, "farm", 0)).toBe(poor);
  });

  it("올리기 전에 쌓인 것은 먼저 거둔다", () => {
    const s = applyBattle({ ...newGame(0), res: { food: 0, wood: 9999, stone: 9999, iron: 9999 } }, "sinya", "win");
    const up = upgradeBuilding(s, "farm", 10 * MIN);
    expect(up.res.food).toBe(BUILDINGS.farm.rate * 10);
  });
});
