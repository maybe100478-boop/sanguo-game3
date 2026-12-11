import { describe, expect, it } from "vitest";
import { ACTION, HOME, OFFICE, SITE, START_RESOURCES } from "../src/data/economy";
import { CASTLES, START } from "../src/data/home";
import { dateOf, monthlyIncome } from "../src/rules/economy";
import {
  canAttack, canUpgradeHome, canUpgradeOffice, canUpgradeSite, endTurn, needsFirstBuild, newGame, sortie, troops,
  upgradeHome, upgradeOffice, upgradeSite, type GameState
} from "../src/rules/game";

const rich = (s: GameState): GameState => ({ ...s, res: { food: 999, wood: 999, stone: 999, iron: 999 } });
const buildAll = (s: GameState) => upgradeSite(upgradeSite(upgradeSite(upgradeSite(s, "farm"), "lumber"), "quarry"), "mine");

describe("턴과 행동력", () => {
  it("처음: 190년 1월, 행동력 가득, 자원지는 비어 있고 자원 0", () => {
    const s = newGame(0);
    expect(dateOf(s.turn).text).toBe("190년 1월");
    expect(s.ap).toBe(ACTION.max);
    expect(Object.values(s.sites)).toEqual([0, 0, 0, 0]);
    expect(s.res).toEqual(START_RESOURCES);
    expect(monthlyIncome(s.sites)).toEqual({ food: 0, wood: 0, stone: 0, iron: 0 });
  });

  it("12달이 지나면 해가 바뀐다", () => {
    expect(dateOf(11).text).toBe("190년 12월");
    expect(dateOf(12).text).toBe("191년 1월");
  });

  it("턴 종료: 한 달 지나고, 자원이 들어오고, 행동력이 다시 찬다", () => {
    const s = { ...buildAll(newGame(0)), ap: 3 };
    const t = endTurn(s);
    expect(t.turn).toBe(1);
    expect(t.ap).toBe(ACTION.max);
    expect(t.res).toEqual({ food: 1, wood: 1, stone: 1, iron: 1 });
  });

  it("행동력이 모자라면 못 한다", () => {
    const s = { ...rich(buildAll(newGame(0))), ap: ACTION.cost.upgradeSite - 1 };
    expect(canUpgradeSite(s, "farm")).toBe("ap");
    expect(upgradeSite(s, "farm")).toBe(s);
  });
});

describe("자원지 (튜토리얼 포함)", () => {
  it("처음 짓기(1레벨)는 무료: 자원도 행동력도 안 든다", () => {
    const s = newGame(0);
    expect(needsFirstBuild(s)).toBe(true);
    const t = upgradeSite(s, "farm");
    expect(t.sites.farm).toBe(1);
    expect(t.res).toEqual(s.res);
    expect(t.ap).toBe(s.ap);
    expect(needsFirstBuild(buildAll(s))).toBe(false);
  });

  it("2레벨부터는 모은 자원과 행동력으로. 레벨만큼 매달 들어온다", () => {
    const s = buildAll(newGame(0));
    expect(canUpgradeSite(s, "farm")).toBe("res"); // 자원 0
    const t = upgradeSite(rich(s), "farm");
    expect(t.sites.farm).toBe(2);
    expect(t.res.food).toBe(999 - SITE.cost[2].food);
    expect(t.ap).toBe(ACTION.max - ACTION.cost.upgradeSite);
    expect(monthlyIncome(t.sites).food).toBe(2);
  });

  it("본거지 자원지는 3레벨까지", () => {
    let s = rich(buildAll(newGame(0)));
    s = upgradeSite(upgradeSite(s, "farm"), "farm");
    expect(s.sites.farm).toBe(SITE.maxLevel);
    expect(canUpgradeSite({ ...s, ap: ACTION.max }, "farm")).toBe("max");
  });

  it("1레벨이면 몇 달 모아야 관청을 올릴 수 있다", () => {
    let s = buildAll(newGame(0));
    let months = 0;
    while (canUpgradeOffice(s) !== "ok") { s = endTurn(s); months++; }
    expect(months).toBe(OFFICE.cost[2].food); // 한 달에 1씩
  });
});

describe("관청과 본거지", () => {
  it("관청은 3레벨까지, 자원과 행동력이 든다", () => {
    let s = rich(newGame(0));
    s = upgradeOffice(s);
    expect(s.office).toBe(2);
    expect(s.res.wood).toBe(999 - OFFICE.cost[2].wood);
    s = upgradeOffice({ ...s, ap: ACTION.max });
    expect(s.office).toBe(OFFICE.maxLevel);
    expect(canUpgradeOffice({ ...s, ap: ACTION.max })).toBe("max");
  });

  it("관청이 3레벨이어야 본거지를 올린다. 올리면 명성도 오른다", () => {
    let s = rich(newGame(0));
    expect(canUpgradeHome(s)).toBe("office");
    s = { ...s, office: OFFICE.maxLevel };
    const t = upgradeHome(s);
    expect(t.home).toBe(2);
    expect(t.fame).toBe(START.fame + 2 * 25);
  });

  it("본거지 3레벨이면 부대 2개 → 신야를 공략할 수 있다", () => {
    let s = { ...rich(newGame(0)), office: OFFICE.maxLevel };
    expect(troops(s)).toBe(1);
    expect(canAttack(s, "sinya")).toBe("troops");
    s = upgradeHome(s);
    s = upgradeHome({ ...s, ap: ACTION.max });
    expect(s.home).toBe(HOME.maxLevel);
    expect(troops(s)).toBe(2);
    s = { ...s, ap: ACTION.max };
    expect(canAttack(s, "sinya")).toBe("ok");
    expect(CASTLES.sinya.troops).toBe(2);
    const out = sortie(s, "sinya");
    expect(out.ap).toBe(ACTION.max - ACTION.cost.sortie);
  });
});
