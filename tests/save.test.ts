import { describe, expect, it } from "vitest";
import { CASTLES } from "../src/data/home";
import { addOfficer, newGame } from "../src/rules/game";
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
    s.setItem(SAVE_KEY, JSON.stringify({ version: 7, state: { ...newGame(1), squads: [["lubu", null, null], [null, null, null]] } }));
    expect(loadGame(s)).toBeNull();
  });

  it("예전 저장(2~5판)은 장수·편성·점령·금화·명성을 살리고 내정은 새로 시작한다", () => {
    const s = memory();
    const v5 = {
      createdAt: 5, res: { food: 900, wood: 900, stone: 900, iron: 900 },
      buildings: { farm: { level: 2, since: 0 } }, gold: 70, fame: 300, shards: { zhaoyun: 2 },
      owned: ["guanyu", "zhaoyun"], formation: ["guanyu", "zhaoyun", null], captured: ["sinya"]
    };
    s.setItem(SAVE_KEY, JSON.stringify({ version: 5, state: v5 }));
    const got = loadGame(s, 1000)!;
    expect(got.owned).toEqual(["guanyu", "zhaoyun"]);
    expect(got.squads).toEqual([["guanyu", "zhaoyun", null], [null, null, null]]);
    expect(got.captured).toEqual(["sinya"]);
    expect(got.gold).toBe(70);
    expect(got.fame).toBe(300);
    expect(got.shards).toEqual({ zhaoyun: 2 });
    expect(got.res).toEqual({ food: 0, wood: 0, stone: 0, iron: 0 });
    expect(got.turn).toBe(0);
    expect(got.castles.sinya).toEqual({ sites: { farm: 1, lumber: 1, quarry: 1, mine: 1 }, office: 1 }); // 점령한 성 내정 채움
  });

  it("6판(턴 방식, 편성 하나)은 내정을 살리고 편성을 선봉으로 옮긴다", () => {
    const s = memory();
    const { squads: _q, ...base } = newGame(1);
    const v6 = { ...base, turn: 7, ap: 300, home: 2, office: 3, res: { food: 4, wood: 5, stone: 6, iron: 7 }, sites: { farm: 2, lumber: 1, quarry: 1, mine: 3 }, formation: ["guanyu", null, null] };
    s.setItem(SAVE_KEY, JSON.stringify({ version: 6, state: v6 }));
    const got = loadGame(s)!;
    expect(got.turn).toBe(7);
    expect(got.home).toBe(2);
    expect(got.sites.mine).toBe(3);
    expect(got.res.iron).toBe(7);
    expect(got.squads).toEqual([["guanyu", null, null], [null, null, null]]);
    expect("formation" in got).toBe(false);
  });

  it("4판까지는 점령분 명성을 채워 준다", () => {
    const s = memory();
    s.setItem(SAVE_KEY, JSON.stringify({ version: 4, state: { ...newGame(1), captured: ["sinya"], fame: 100 } }));
    expect(loadGame(s)!.fame).toBe(100 + CASTLES.sinya.fame);
    s.setItem(SAVE_KEY, JSON.stringify({ version: 2, state: { createdAt: 5, food: 1, owned: ["guanyu"], formation: ["guanyu", null, null], captured: [] } }));
    expect(loadGame(s)!.fame).toBe(START.fame);
  });

  it("지우면 다시 null", () => {
    const s = memory();
    saveGame(s, newGame(1));
    clearSave(s);
    expect(loadGame(s)).toBeNull();
  });
});
