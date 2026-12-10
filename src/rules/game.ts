// 게임 상태 (그림 없는 순수 규칙): 식량, 데리고 있는 장수, 편성, 점령한 성.
// 함수는 상태를 고치지 않고 새 상태를 돌려준다.
import { CASTLES, FORMATION_SIZE, START, TAVERN, type CastleId } from "../data/home";
import { OFFICERS } from "../data/officers";
import type { Outcome } from "./battle";

export type GameState = {
  createdAt: number;
  food: number;
  /** 데리고 있는 장수 id (등용한 순서) */
  owned: string[];
  /** 편성 칸. 빈 칸은 null */
  formation: (string | null)[];
  /** 점령한 성 */
  captured: CastleId[];
};

export function newGame(now: number): GameState {
  const formation: (string | null)[] = Array(FORMATION_SIZE).fill(null);
  START.officers.slice(0, FORMATION_SIZE).forEach((id, i) => { formation[i] = id; });
  return { createdAt: now, food: START.food, owned: [...START.officers], formation, captured: [] };
}

/** 등용 비용 (등급에 따라) */
export const recruitCost = (id: string) => TAVERN.cost[OFFICERS[id].grade];

/** 부대 수 = 1 + 점령한 성 수 (기획서 3장) */
export const troops = (s: GameState) => 1 + s.captured.length;

export type RecruitCheck = "ok" | "owned" | "food" | "absent";

export function canRecruit(s: GameState, id: string): RecruitCheck {
  if (!TAVERN.guests.includes(id) || !OFFICERS[id]) return "absent";
  if (s.owned.includes(id)) return "owned";
  if (s.food < recruitCost(id)) return "food";
  return "ok";
}

/** 주점에서 등용. 식량을 내고, 편성에 빈 칸이 있으면 바로 넣는다. 안 되면 상태 그대로 */
export function recruit(s: GameState, id: string): GameState {
  if (canRecruit(s, id) !== "ok") return s;
  const formation = [...s.formation];
  const empty = formation.indexOf(null);
  if (empty >= 0) formation[empty] = id;
  return { ...s, food: s.food - recruitCost(id), owned: [...s.owned, id], formation };
}

/** 편성: 장수를 누르면 빠지고, 빠져 있으면 첫 빈 칸에 들어간다 */
export function toggleFormation(s: GameState, id: string): GameState {
  if (!s.owned.includes(id)) return s;
  const formation = [...s.formation];
  const at = formation.indexOf(id);
  if (at >= 0) formation[at] = null;
  else {
    const empty = formation.indexOf(null);
    if (empty < 0) return s;
    formation[empty] = id;
  }
  return { ...s, formation };
}

/** 편성 칸 하나를 비운다 */
export function clearSlot(s: GameState, slot: number): GameState {
  if (!s.formation[slot]) return s;
  const formation = [...s.formation];
  formation[slot] = null;
  return { ...s, formation };
}

/** 출진할 장수 (빈 칸은 건너뛰고 앞으로 당긴다) */
export const sortieTeam = (s: GameState) => s.formation.filter((id): id is string => !!id);

/** 전투 결과 반영: 이기면 그 성을 점령 (이미 점령했으면 그대로) */
export function applyBattle(s: GameState, castle: CastleId, outcome: Outcome): GameState {
  if (outcome !== "win" || s.captured.includes(castle)) return s;
  return { ...s, captured: [...s.captured, castle] };
}

/** 읽어 온 상태가 멀쩡한지 */
export function isGameState(v: unknown): v is GameState {
  if (!v || typeof v !== "object") return false;
  const s = v as Partial<GameState>;
  const ids = (a: unknown) => Array.isArray(a) && a.every(x => typeof x === "string" && x in OFFICERS);
  return typeof s.createdAt === "number" && Number.isFinite(s.createdAt) &&
    typeof s.food === "number" && Number.isFinite(s.food) && s.food >= 0 &&
    ids(s.owned) &&
    Array.isArray(s.formation) && s.formation.length === FORMATION_SIZE &&
    s.formation.every(x => x === null || (typeof x === "string" && s.owned!.includes(x))) &&
    Array.isArray(s.captured) && s.captured.every(c => typeof c === "string" && c in CASTLES);
}
