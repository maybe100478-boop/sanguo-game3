// 자동 저장 1칸. 게임 상태(rules/game.ts)를 그대로 저장한다.
// version 은 저장 형식 번호다. 형식이 바뀌면 숫자를 올리고 예전 저장을 옮긴다.
// 1 → 2: 뼈대(createdAt 만) → 식량·장수·편성·점령 성. 1판 저장은 내용이 없어 새로 시작한다.
// 2 → 3: 식량 하나 → 자원 4종 + 자원 건물. 2판 저장은 식량을 살려서 옮긴다.
// 3 → 4: 금화·명성·기억 조각 추가. 3판 저장은 처음 값을 붙여 옮긴다.
// 4 → 5: 점령하면 명성이 오르게 됨. 4판 저장은 이미 점령한 성만큼 명성을 채운다.
// 5 → 6: 실제 시간 → 턴(한 달) 내정, 행동력. 2~5판 저장은 장수·편성·점령·금화·명성만 살리고 내정은 새로 시작.
// 6 → 7: 편성 하나 → 부대 2개 (선봉·본대). 예전 편성은 선봉으로.
// 7 → 8: 점령한 성에도 자원지·관청. 이미 점령한 성은 1레벨로 채운다.
import { fromOld, isGameState, type GameState } from "./game";

export const SAVE_KEY = "cheonha3-save";
export const SAVE_VERSION = 8;

export type Storage = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

export type SaveState = GameState;
/** 읽어 온 상태가 멀쩡한지 확인한다 */
export const isGoodState = isGameState;

export function saveGame(storage: Storage, state: SaveState): boolean {
  try {
    storage.setItem(SAVE_KEY, JSON.stringify({ version: SAVE_VERSION, state }));
    return true;
  } catch {
    return false;
  }
}

/** 저장된 게임을 읽는다. 없거나 망가졌으면 null (그럴 땐 새로 시작) */
export function loadGame(storage: Storage, now = Date.now()): SaveState | null {
  let raw: unknown;
  try { raw = JSON.parse(storage.getItem(SAVE_KEY) ?? "null"); } catch { return null; }
  if (!raw || typeof raw !== "object") return null;
  const { version, state } = raw as { version?: unknown; state?: unknown };
  if (typeof version === "number" && version >= 2 && version < SAVE_VERSION) return fromOld(state, now, version);
  if (version !== SAVE_VERSION || !isGoodState(state)) return null;
  return state;
}

export function clearSave(storage: Storage) {
  try { storage.removeItem(SAVE_KEY); } catch { /* 지울 수 없어도 괜찮다 */ }
}
