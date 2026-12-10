// 브라우저 저장소(localStorage)에 게임 상태 1칸을 두고 읽고 쓴다.
import { newGame, type GameState } from "./rules/game";
import { clearSave, loadGame, saveGame, type Storage } from "./rules/save";

function storage(): Storage | null {
  try { return window.localStorage; } catch { return null; }
}

let current: GameState | null = null;

/** 저장된 게임이 있는지 */
export function hasSave(): boolean {
  const s = storage();
  return !!s && loadGame(s) !== null;
}

/** 지금 게임 상태. 없으면 저장에서 읽고, 그것도 없으면 새 게임 */
export function getState(): GameState {
  if (!current) {
    const s = storage();
    // 읽자마자 다시 저장한다: 예전 형식에서 옮겨 온 상태(건물 시각 등)를 바로 굳혀 두려고
    setState((s && loadGame(s)) || newGame(Date.now()));
  }
  return current!;
}

/** 상태를 바꾸고 바로 저장한다 */
export function setState(next: GameState) {
  current = next;
  const s = storage();
  if (s) saveGame(s, next);
}

export function startNewGame(): GameState {
  const s = storage();
  if (s) clearSave(s);
  current = null;
  const fresh = newGame(Date.now());
  setState(fresh);
  return fresh;
}
