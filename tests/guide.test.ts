import { describe, expect, it } from "vitest";
import { ACTION, HOME, OFFICE } from "../src/data/economy";
import { nextGuide } from "../src/rules/guide";
import { addOfficer, applyBattle, endTurn, newGame, upgradeSite, type GameState } from "../src/rules/game";

const buildAll = (s: GameState) => upgradeSite(upgradeSite(upgradeSite(upgradeSite(s, "farm"), "lumber"), "quarry"), "mine");
const lv = (n: number) => ({ farm: n, lumber: n, quarry: n, mine: n });

describe("처음 하는 사람 안내", () => {
  it("짓기 → 턴 종료 → 뽑기 순서로 이끈다", () => {
    let s = newGame(0);
    expect(nextGuide(s)?.target).toBe("farm");
    s = upgradeSite(s, "farm");
    expect(nextGuide(s)?.target).toBe("lumber");
    s = buildAll(s);
    expect(nextGuide(s)?.target).toBe("endTurn");
    s = endTurn(s);
    expect(nextGuide(s)?.target).toBe("tavern");
  });

  it("자원이 모자라면 턴 종료, 모이면 그 자원지", () => {
    let s = addOfficer(endTurn(buildAll(newGame(0))), "zhaoyun");
    expect(nextGuide(s)?.target).toBe("endTurn");
    s = { ...s, res: { food: 9, wood: 9, stone: 9, iron: 9 } };
    expect(nextGuide(s)?.target).toBe("farm");
  });

  it("자원지 다음은 관청 → 본거지 → 본대 → 출진", () => {
    const base = { ...addOfficer(endTurn(newGame(0)), "zhaoyun"), sites: lv(3) };
    expect(nextGuide(base)?.target).toBe("office");
    expect(nextGuide({ ...base, office: OFFICE.maxLevel })?.text).toContain("본거지");
    const ready = { ...base, office: OFFICE.maxLevel, home: HOME.maxLevel };
    expect(nextGuide(ready)?.target).toBe("barracks");
    const full = { ...addOfficer(ready, "lubu"), squads: [["guanyu", "zhaoyun", null], ["lubu", null, null]] };
    expect(nextGuide(full)?.target).toBe("sortie");
    expect(nextGuide({ ...full, ap: ACTION.cost.sortie - 1 })?.target).toBe("endTurn");
  });

  it("신야를 먹은 뒤에는 신야 관청을 키우라고 탭을 가리킨다. 1장을 끝내면 안내 없음", () => {
    const ready = { ...addOfficer(addOfficer(endTurn(newGame(0)), "zhaoyun"), "lubu"), sites: lv(3), office: 3, home: 3, fame: 225,
      squads: [["guanyu", "zhaoyun", null], ["lubu", null, null]] };
    const after = applyBattle(ready, "sinya", "win");
    expect(nextGuide(after)?.target).toBe("tabs");
    const done = applyBattle(applyBattle({ ...after, fame: 5000 }, "xiangyang", "win"), "jiangling", "win");
    expect(nextGuide(done)).toBeNull();
  });
});
