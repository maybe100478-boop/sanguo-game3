// 게임 상태 (그림 없는 순수 규칙): 자원 4종, 자원 건물, 데리고 있는 장수, 편성, 점령한 성.
// 함수는 상태를 고치지 않고 새 상태를 돌려준다.
import { BUILDING_IDS, RESOURCE_IDS, START_RESOURCES, type BuildingId, type Resources } from "../data/economy";
import { CASTLES, FORMATION_SIZE, START, TAVERN, type CastleId } from "../data/home";
import { OFFICERS } from "../data/officers";
import type { Outcome } from "./battle";
import { canUpgrade, collect, homeLevel, newBuildings, pay, upgradeCost, type Buildings } from "./economy";

export type GameState = {
  createdAt: number;
  /** 자원 4종 (식량·목재·석재·철광석) */
  res: Resources;
  /** 자원 건물 (레벨, 마지막으로 거둔 시각) */
  buildings: Buildings;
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
  return { createdAt: now, res: { ...START_RESOURCES }, buildings: newBuildings(now), owned: [...START.officers], formation, captured: [] };
}

/** 등용 비용 (등급에 따라) */
export const recruitCost = (id: string) => TAVERN.cost[OFFICERS[id].grade];

/** 부대 수 = 1 + 점령한 성 수 (기획서 3장) */
export const troops = (s: GameState) => 1 + s.captured.length;

export type RecruitCheck = "ok" | "owned" | "food" | "absent";

export function canRecruit(s: GameState, id: string): RecruitCheck {
  if (!TAVERN.guests.includes(id) || !OFFICERS[id]) return "absent";
  if (s.owned.includes(id)) return "owned";
  if (s.res.food < recruitCost(id)) return "food";
  return "ok";
}

/** 주점에서 등용. 식량을 내고, 편성에 빈 칸이 있으면 바로 넣는다. 안 되면 상태 그대로 */
export function recruit(s: GameState, id: string): GameState {
  if (canRecruit(s, id) !== "ok") return s;
  const formation = [...s.formation];
  const empty = formation.indexOf(null);
  if (empty >= 0) formation[empty] = id;
  return { ...s, res: { ...s.res, food: s.res.food - recruitCost(id) }, owned: [...s.owned, id], formation };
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

/** 본거지 레벨 */
export const homeLevelOf = (s: GameState) => homeLevel(s.captured.length);

/** 건물 하나에서 거두기 */
export function collectFrom(s: GameState, id: BuildingId, now: number): GameState {
  const r = collect(s.res, s.buildings, id, now);
  return r.got ? { ...s, res: r.res, buildings: r.buildings } : s;
}

/** 모든 건물에서 거두기 */
export const collectAll = (s: GameState, now: number) => BUILDING_IDS.reduce((acc, id) => collectFrom(acc, id, now), s);

/** 건물 레벨 올리기. 쌓인 것은 먼저 거둔다 (올린 뒤 더 빠르게 쌓인다). 안 되면 상태 그대로 */
export function upgradeBuilding(s: GameState, id: BuildingId, now: number): GameState {
  if (canUpgrade(s.res, s.buildings[id], homeLevelOf(s)) !== "ok") return s;
  const t = collectFrom(s, id, now);
  const b = t.buildings[id];
  return { ...t, res: pay(t.res, upgradeCost(b.level)), buildings: { ...t.buildings, [id]: { ...b, level: b.level + 1 } } };
}

/** 저장 2판(식량만 있던 때)을 3판으로: 식량은 그대로, 나머지 자원·건물은 새로 */
export function fromV2(old: unknown, now: number): GameState | null {
  if (!old || typeof old !== "object") return null;
  const { food, ...rest } = old as { food?: unknown };
  if (typeof food !== "number") return null;
  const next = { ...rest, res: { ...START_RESOURCES, food }, buildings: newBuildings(now) };
  return isGameState(next) ? next : null;
}

/** 읽어 온 상태가 멀쩡한지 */
export function isGameState(v: unknown): v is GameState {
  if (!v || typeof v !== "object") return false;
  const s = v as Partial<GameState>;
  const ids = (a: unknown) => Array.isArray(a) && a.every(x => typeof x === "string" && x in OFFICERS);
  return typeof s.createdAt === "number" && Number.isFinite(s.createdAt) &&
    !!s.res && typeof s.res === "object" && RESOURCE_IDS.every(k => { const v = s.res![k]; return typeof v === "number" && Number.isFinite(v) && v >= 0; }) &&
    !!s.buildings && typeof s.buildings === "object" && BUILDING_IDS.every(k => {
      const b = s.buildings![k];
      return !!b && Number.isInteger(b.level) && b.level >= 1 && typeof b.since === "number" && Number.isFinite(b.since);
    }) &&
    ids(s.owned) &&
    Array.isArray(s.formation) && s.formation.length === FORMATION_SIZE &&
    s.formation.every(x => x === null || (typeof x === "string" && s.owned!.includes(x))) &&
    Array.isArray(s.captured) && s.captured.every(c => typeof c === "string" && c in CASTLES);
}
