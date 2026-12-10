import { describe, expect, it } from "vitest";
import { START_RESOURCES } from "../src/data/economy";
import { TAVERN } from "../src/data/home";
import { OFFICERS } from "../src/data/officers";
import { applyBattle, canRecruit, clearSlot, newGame, recruit, sortieTeam, toggleFormation, troops } from "../src/rules/game";

describe("본거지: 등용·편성·점령", () => {
  it("처음엔 관우 한 명, 식량, 부대 1개", () => {
    const s = newGame(0);
    expect(s.owned).toEqual(["guanyu"]);
    expect(s.formation).toEqual(["guanyu", null, null]);
    expect(s.res.food).toBe(START_RESOURCES.food);
    expect(troops(s)).toBe(1);
  });

  it("주점에서 등용하면 식량이 줄고 빈 편성 칸에 들어간다", () => {
    const s = recruit(newGame(0), "zhaoyun");
    expect(s.res.food).toBe(START_RESOURCES.food - TAVERN.cost.myeongjang);
    expect(s.owned).toEqual(["guanyu", "zhaoyun"]);
    expect(s.formation).toEqual(["guanyu", "zhaoyun", null]);
  });

  it("이미 있는 장수, 식량 부족, 주점에 없는 장수는 등용 안 됨", () => {
    const s = recruit(newGame(0), "zhaoyun");
    expect(canRecruit(s, "zhaoyun")).toBe("owned");
    expect(recruit(s, "zhaoyun")).toBe(s);
    expect(canRecruit(s, "caocao")).toBe("absent");
    const poor = { ...newGame(0), res: { ...START_RESOURCES, food: TAVERN.cost.myeongjang - 1 } };
    expect(canRecruit(poor, "zhangfei")).toBe("food");
    expect(recruit(poor, "zhangfei")).toBe(poor);
  });

  it("등급마다 등용 비용이 다르다", () => {
    expect(recruit(newGame(0), "guanping").res.food).toBe(START_RESOURCES.food - TAVERN.cost.yongjang);
    expect(recruit(newGame(0), "menghuo").res.food).toBe(START_RESOURCES.food - TAVERN.cost.mujang);
  });

  it("주점의 장수는 모두 장수 데이터에 있다", () => {
    for (const id of TAVERN.guests) expect(OFFICERS[id]?.id).toBe(id);
    expect(new Set(TAVERN.guests).size).toBe(TAVERN.guests.length);
  });

  it("편성: 누르면 빠지고 다시 누르면 첫 빈 칸에", () => {
    let s = recruit(recruit(newGame(0), "zhaoyun"), "zhangfei");
    expect(sortieTeam(s)).toEqual(["guanyu", "zhaoyun", "zhangfei"]);
    s = toggleFormation(s, "guanyu");
    expect(s.formation).toEqual([null, "zhaoyun", "zhangfei"]);
    expect(sortieTeam(s)).toEqual(["zhaoyun", "zhangfei"]);
    s = clearSlot(s, 2);
    s = toggleFormation(s, "zhangfei");
    expect(s.formation).toEqual(["zhangfei", "zhaoyun", null]);
    // 데리고 있지 않은 장수는 못 넣는다
    expect(toggleFormation(s, "caocao")).toBe(s);
  });

  it("이기면 신야 점령, 부대 +1. 지거나 비기면 그대로", () => {
    const s = newGame(0);
    expect(applyBattle(s, "sinya", "lose")).toBe(s);
    expect(applyBattle(s, "sinya", "draw")).toBe(s);
    const won = applyBattle(s, "sinya", "win");
    expect(won.captured).toEqual(["sinya"]);
    expect(troops(won)).toBe(2);
    // 두 번 이겨도 한 번만
    expect(applyBattle(won, "sinya", "win")).toBe(won);
  });
});
