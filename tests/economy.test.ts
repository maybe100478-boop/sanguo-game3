import { describe, expect, it } from "vitest";
import { ACTION, HOME, OFFICE, SITE, START_RESOURCES } from "../src/data/economy";
import { CASTLES, START } from "../src/data/home";
import { OFFICERS } from "../src/data/officers";
import { dateOf, monthlyIncome } from "../src/rules/economy";
import {
  applyBattle, bases, baseOf, canAttack, chapterEndingAt, chaptersDone, nextTarget, siteMax, canUpgradeHome, canUpgradeOffice, canUpgradeSite, endTurn, needsFirstBuild, newGame, sortie, troops,
  totalIncome, upgradeHome, upgradeOffice, upgradeSite, type GameState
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

describe("점령한 성 키우기", () => {
  it("신야를 점령하면 자원지 4곳·관청이 1레벨로 생기고, 매달 자원이 더 들어온다", () => {
    const s = applyBattle(buildAll(newGame(0)), "sinya", "win");
    expect(bases(s)).toEqual(["home", "sinya"]);
    expect(baseOf(s, "sinya")).toEqual({ sites: { farm: 1, lumber: 1, quarry: 1, mine: 1 }, office: 1 });
    expect(totalIncome(s)).toEqual({ food: 2, wood: 2, stone: 2, iron: 2 });
    expect(endTurn(s).res).toEqual({ food: 2, wood: 2, stone: 2, iron: 2 });
  });

  it("신야는 본거지보다 높은 5레벨까지 올라간다. 본거지는 그대로", () => {
    let s = rich(applyBattle(buildAll(newGame(0)), "sinya", "win"));
    for (let i = 0; i < 4; i++) s = upgradeSite({ ...s, ap: ACTION.max }, "farm", "sinya");
    expect(baseOf(s, "sinya").sites.farm).toBe(CASTLES.sinya.maxLevel);
    expect(canUpgradeSite({ ...s, ap: ACTION.max }, "farm", "sinya")).toBe("max");
    expect(s.sites.farm).toBe(1); // 본거지는 안 바뀐다
    for (let i = 0; i < 4; i++) s = upgradeOffice({ ...s, ap: ACTION.max }, "sinya");
    expect(baseOf(s, "sinya").office).toBe(CASTLES.sinya.maxLevel);
    expect(s.office).toBe(OFFICE.start);
    expect(canUpgradeOffice({ ...s, ap: ACTION.max })).toBe("ok"); // 본거지 관청은 따로
  });

  it("점령하지 않은 성은 거점이 아니다", () => {
    expect(bases(newGame(0))).toEqual(["home"]);
  });
});

describe("다음 성: 양양", () => {
  /** 신야를 먹고 본거지 3레벨인 상태 */
  const afterSinya = () => {
    // 본거지를 3레벨까지 올리면서 받은 명성(2레벨 +50, 3레벨 +75)까지 넣는다
    const s = { ...rich(newGame(0)), office: OFFICE.maxLevel, home: HOME.maxLevel, fame: START.fame + 50 + 75 };
    return applyBattle(s, "sinya", "win");
  };

  it("신야를 먹기 전에는 양양이 다음 목표가 아니고, 공략도 막혀 있다", () => {
    const s = newGame(0);
    expect(nextTarget(s)).toBe("sinya");
    expect(canAttack(s, "xiangyang")).toBe("locked");
  });

  it("신야를 먹으면 양양이 다음 목표. 신야 관청 5레벨이 필요하다", () => {
    const s = afterSinya();
    expect(nextTarget(s)).toBe("xiangyang");
    expect(troops(s)).toBe(3); // 본거지 2 + 신야 1
    expect(canAttack(s, "xiangyang")).toBe("base");
    let t = s;
    for (let i = 0; i < 4; i++) t = upgradeOffice({ ...t, ap: ACTION.max }, "sinya");
    expect(baseOf(t, "sinya").office).toBe(5);
    expect(canAttack({ ...t, ap: ACTION.max }, "xiangyang")).toBe("ok");
  });

  it("양양을 먹으면 명성 +450, 7레벨까지 키울 수 있고, 다음은 강릉", () => {
    const s = applyBattle(afterSinya(), "xiangyang", "win");
    expect(s.fame - afterSinya().fame).toBe(CASTLES.xiangyang.fame);
    expect(siteMax("xiangyang")).toBe(7);
    expect(bases(s)).toEqual(["home", "sinya", "xiangyang"]);
    expect(nextTarget(s)).toBe("jiangling");
  });

  it("양양 수비 장수는 모두 장수 데이터에 있다", () => {
    for (const id of CASTLES.xiangyang.enemies) expect(OFFICERS[id]?.id).toBe(id);
  });
});

describe("1장: 강릉과 엔딩", () => {
  it("양양 다음은 강릉. 강릉을 먹으면 1장 끝", () => {
    let s = { ...rich(newGame(0)), office: OFFICE.maxLevel, home: HOME.maxLevel, fame: 1000 };
    s = applyBattle(applyBattle(s, "sinya", "win"), "xiangyang", "win");
    expect(nextTarget(s)).toBe("jiangling");
    expect(troops(s)).toBe(4);
    expect(canAttack({ ...s, ap: ACTION.max }, "jiangling")).toBe("base"); // 양양 관청 5레벨 필요
    expect(chaptersDone(s)).toBe(0);
    s = applyBattle(s, "jiangling", "win");
    expect(chaptersDone(s)).toBe(1);
    expect(chapterEndingAt("jiangling")?.title).toContain("1장");
    expect(chapterEndingAt("sinya")).toBeNull();
    expect(nextTarget(s)).toBeNull();
  });

  it("신야 150 + 양양 450 + 본거지 125 로 강릉 공략에 필요한 명성(성 3개)이 된다", () => {
    expect(START.fame + 125 + CASTLES.sinya.fame + CASTLES.xiangyang.fame).toBeGreaterThanOrEqual(800);
  });

  it("모든 성의 수비 장수는 장수 데이터에 있다", () => {
    for (const c of Object.values(CASTLES)) for (const id of c.enemies) expect(OFFICERS[id]?.id).toBe(id);
  });
});
