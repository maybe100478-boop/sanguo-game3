import { describe, expect, it } from "vitest";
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
    expect(saveGame(s, { createdAt: 123 })).toBe(true);
    expect(loadGame(s)).toEqual({ createdAt: 123 });
  });

  it("없거나 망가진 저장은 null", () => {
    const s = memory();
    expect(loadGame(s)).toBeNull();
    s.setItem(SAVE_KEY, "{망가짐");
    expect(loadGame(s)).toBeNull();
    s.setItem(SAVE_KEY, JSON.stringify({ version: 999, state: { createdAt: 1 } }));
    expect(loadGame(s)).toBeNull();
  });

  it("지우면 다시 null", () => {
    const s = memory();
    saveGame(s, { createdAt: 1 });
    clearSave(s);
    expect(loadGame(s)).toBeNull();
  });
});
