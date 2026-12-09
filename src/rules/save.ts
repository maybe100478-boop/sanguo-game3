// 자동 저장 1칸의 틀. 게임 상태 모양이 정해지면 SaveState 와 isGoodState 를 채운다.
// version 은 저장 형식 번호다. 형식이 바뀌면 숫자를 올리고 예전 저장을 옮긴다.
export const SAVE_KEY = "cheonha3-save";
export const SAVE_VERSION = 1;

export type Storage = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

/** 저장할 게임 상태 (아직 뼈대라 최소한만) */
export type SaveState = {
  createdAt: number;
};

/** 읽어 온 상태가 멀쩡한지 확인한다. 상태에 항목이 늘면 여기서도 검사한다 */
export function isGoodState(state: unknown): state is SaveState {
  if (!state || typeof state !== "object") return false;
  const { createdAt } = state as { createdAt?: unknown };
  return typeof createdAt === "number" && Number.isFinite(createdAt);
}

export function saveGame(storage: Storage, state: SaveState): boolean {
  try {
    storage.setItem(SAVE_KEY, JSON.stringify({ version: SAVE_VERSION, state }));
    return true;
  } catch {
    return false;
  }
}

/** 저장된 게임을 읽는다. 없거나 망가졌으면 null (그럴 땐 새로 시작) */
export function loadGame(storage: Storage): SaveState | null {
  let raw: unknown;
  try { raw = JSON.parse(storage.getItem(SAVE_KEY) ?? "null"); } catch { return null; }
  if (!raw || typeof raw !== "object") return null;
  const { version, state } = raw as { version?: unknown; state?: unknown };
  if (version !== SAVE_VERSION || !isGoodState(state)) return null;
  return state;
}

export function clearSave(storage: Storage) {
  try { storage.removeItem(SAVE_KEY); } catch { /* 지울 수 없어도 괜찮다 */ }
}
