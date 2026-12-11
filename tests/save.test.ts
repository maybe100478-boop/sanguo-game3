import { describe, expect, it } from "vitest";
import { addOfficer, fameFromCaptures, newGame } from "../src/rules/game";
import { START } from "../src/data/home";
import { clearSave, loadGame, saveGame, SAVE_KEY, type Storage } from "../src/rules/save";

function memory(): Storage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: k => data.get(k) ?? null,
    setItem: (k, v) => { data.set(k, v); },
    removeItem: k => { data.delete(k); }
  };
}

describe("저장", () => {
  it("저장한 것을 그대로 읽는다", () => {
    const s = memory();
    const state = addOfficer(newGame(123), "zhaoyun");
    expect(saveGame(s, state)).toBe(true);
    expect(loadGame(s)).toEqual(state);
  });

  it("없거나 망가진 저장은 null", () => {
    const s = memory();
    expect(loadGame(s)).toBeNull();
    s.setItem(SAVE_KEY, "{망가짐");
    expect(loadGame(s)).toBeNull();
    s.setItem(SAVE_KEY, JSON.stringify({ version: 999, state: newGame(1) }));
    expect(loadGame(s)).toBeNull();
    // 1판(뼈대) 저장은 새로 시작
    s.setItem(SAVE_KEY, JSON.stringify({ version: 1, state: { createdAt: 1 } }));
    expect(loadGame(s)).toBeNull();
    // 없는 장수가 편성에 있으면 망가진 저장
    s.setItem(SAVE_KEY, JSON.stringify({ version: 4, state: { ...newGame(1), formation: ["lubu", null, null] } }));
    expect(loadGame(s)).toBeNull();
  });

  it("2판 저장(식량만)은 식량을 살려 3판으로 옮긴다", () => {
    const s = memory();
    const v2 = { createdAt: 5, food: 123, owned: ["guanyu", "zhaoyun"], formation: ["guanyu", "zhaoyun", null], captured: ["sinya"] };
    s.setItem(SAVE_KEY, JSON.stringify({ version: 2, state: v2 }));
    const got = loadGame(s, 1000)!;
    expect(got.res.food).toBe(123);
    expect(got.res.wood).toBeGreaterThanOrEqual(0);
    expect(got.owned).toEqual(["guanyu", "zhaoyun"]);
    expect(got.captured).toEqual(["sinya"]);
    expect(got.buildings.farm).toEqual({ level: 1, since: 1000 });
    expect(got.gold).toBe(START.gold);
    expect(got.fame).toBe(START.fame + fameFromCaptures(["sinya"])); // 신야 점령분 명성을 채운다
  });

  it("4판 저장(점령해도 명성이 안 오르던 때)은 점령한 성만큼 명성을 채운다", () => {
    const s = memory();
    const v4 = { ...newGame(1), captured: ["sinya"], fame: 100 };
    s.setItem(SAVE_KEY, JSON.stringify({ version: 4, state: v4 }));
    expect(loadGame(s)!.fame).toBe(100 + fameFromCaptures(["sinya"]));
  });

  it("3판 저장(금화·명성 없음)은 처음 값을 붙여 4판으로 옮긴다", () => {
    const s = memory();
    const { gold: _g, fame: _f, shards: _s, ...v3 } = addOfficer(newGame(9), "lubu");
    s.setItem(SAVE_KEY, JSON.stringify({ version: 3, state: v3 }));
    const got = loadGame(s)!;
    expect(got.owned).toEqual(["guanyu", "lubu"]);
    expect(got.gold).toBe(START.gold);
    expect(got.fame).toBe(START.fame);
    expect(got.shards).toEqual({});
  });

  it("지우면 다시 null", () => {
    const s = memory();
    saveGame(s, newGame(1));
    clearSave(s);
    expect(loadGame(s)).toBeNull();
  });
});
