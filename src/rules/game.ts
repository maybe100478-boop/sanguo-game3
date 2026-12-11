// 게임 상태 (그림 없는 순수 규칙): 자원 4종, 자원 건물, 금화, 명성, 데리고 있는 장수, 기억 조각, 편성, 점령한 성.
// 함수는 상태를 고치지 않고 새 상태를 돌려준다.
import { BUILDING_IDS, EXCHANGE, RESOURCE_IDS, START_RESOURCES, type BuildingId, type Resources } from "../data/economy";
import type { GradeId } from "../data/grades";
import { CASTLES, FAME_GAIN, FAME_LIMITS, FORMATION_SIZE, START, TAVERN, type CastleId } from "../data/home";
import { OFFICERS } from "../data/officers";
import type { Outcome } from "./battle";
import { canPay, canUpgrade, collect, homeLevel, newBuildings, pay, upgradeCost, type Buildings } from "./economy";
import type { Random } from "./random";

export type GameState = {
  createdAt: number;
  /** 자원 4종 (식량·목재·석재·철광석) */
  res: Resources;
  /** 자원 건물 (레벨, 마지막으로 거둔 시각) */
  buildings: Buildings;
  /** 금화 (주점 뽑기 재화) */
  gold: number;
  /** 명성: 가질 수 있는 성 수를 정한다 */
  fame: number;
  /** 장수별 기억 조각 (뽑기에서 이미 있는 장수가 나오면 +1. 강화는 나중에) */
  shards: Record<string, number>;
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
  return { createdAt: now, res: { ...START_RESOURCES }, buildings: newBuildings(now), gold: START.gold, fame: START.fame, shards: {}, owned: [...START.officers], formation, captured: [] };
}

/** 부대 수 = 1 + 점령한 성 수 (기획서 3장) */
export const troops = (s: GameState) => 1 + s.captured.length;

/* ---------- 명성 ---------- */

/** 이 명성으로 가질 수 있는 성 수 */
export function castleLimit(fame: number): number {
  let n = 0;
  for (const l of FAME_LIMITS) if (fame >= l.fame) n = l.castles;
  return n;
}

/** 다음 성을 가지려면 필요한 명성 (더 없으면 null) */
export function fameForNext(s: GameState): number | null {
  return FAME_LIMITS.find(l => l.castles > s.captured.length)?.fame ?? null;
}

/** 지금 성을 하나 더 공략할 수 있나 (명성 기준) */
export const canTakeMoreCastles = (s: GameState) => s.captured.length < castleLimit(s.fame);

/* ---------- 금화 바꾸기 ---------- */

export const canExchange = (s: GameState) => canPay(s.res, EXCHANGE.cost);

/** 자원 한 묶음 → 금화 */
export function exchange(s: GameState): GameState {
  if (!canExchange(s)) return s;
  return { ...s, res: pay(s.res, EXCHANGE.cost), gold: s.gold + EXCHANGE.gold };
}

/* ---------- 주점 뽑기 ---------- */

/** 장수를 들인다. 편성에 빈 칸이 있으면 바로 넣는다 */
export function addOfficer(s: GameState, id: string): GameState {
  if (s.owned.includes(id) || !OFFICERS[id]) return s;
  const formation = [...s.formation];
  const empty = formation.indexOf(null);
  if (empty >= 0) formation[empty] = id;
  return { ...s, owned: [...s.owned, id], formation };
}

/** 뽑기 표: 장수마다 나올 확률 (등급 확률을 그 등급 장수 수로 나눈다) */
export function drawTable(): { id: string; rate: number }[] {
  const byGrade = new Map<GradeId, string[]>();
  for (const id of TAVERN.guests) {
    const g = OFFICERS[id].grade;
    byGrade.set(g, [...(byGrade.get(g) ?? []), id]);
  }
  // 장수가 없는 등급의 확률은 있는 등급들에 나눠 준다
  const total = [...byGrade.keys()].reduce((sum, g) => sum + TAVERN.gradeRates[g], 0);
  return TAVERN.guests.map(id => {
    const g = OFFICERS[id].grade;
    return { id, rate: TAVERN.gradeRates[g] / total / byGrade.get(g)!.length };
  });
}

export const canDraw = (s: GameState) => s.gold >= TAVERN.drawCost;

export type DrawResult = { state: GameState; id: string; isNew: boolean };

/** 뽑기 한 번. 금화가 모자라면 null */
export function drawOfficer(s: GameState, rand: Random): DrawResult | null {
  if (!canDraw(s)) return null;
  const table = drawTable();
  let roll = rand();
  let id = table[table.length - 1].id;
  for (const row of table) {
    if (roll < row.rate) { id = row.id; break; }
    roll -= row.rate;
  }
  const paid = { ...s, gold: s.gold - TAVERN.drawCost };
  if (!s.owned.includes(id)) return { state: addOfficer(paid, id), id, isNew: true };
  return { state: { ...paid, shards: { ...s.shards, [id]: (s.shards[id] ?? 0) + 1 } }, id, isNew: false };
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

/** 성을 하나 더 점령할 때 오르는 명성: 성 명성 + 본거지 레벨이 오르면 그 보너스 */
export function fameForCapture(capturedBefore: number, castle: CastleId): number {
  const before = homeLevel(capturedBefore), after = homeLevel(capturedBefore + 1);
  let gain = CASTLES[castle].fame;
  for (let lv = before + 1; lv <= after; lv++) gain += lv * FAME_GAIN.homeLevelFame;
  return gain;
}

/** 전투 결과 반영: 이기면 그 성을 점령하고 명성이 오른다 (이미 점령했으면 그대로) */
export function applyBattle(s: GameState, castle: CastleId, outcome: Outcome): GameState {
  if (outcome !== "win" || s.captured.includes(castle)) return s;
  return { ...s, captured: [...s.captured, castle], fame: s.fame + fameForCapture(s.captured.length, castle) };
}

/** 점령한 성들로 받았어야 할 명성 (예전 저장 옮길 때) */
export const fameFromCaptures = (captured: CastleId[]) =>
  captured.reduce((sum, c, i) => sum + fameForCapture(i, c), 0);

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
  return fromV3({ ...rest, res: { ...START_RESOURCES, food }, buildings: newBuildings(now) });
}

/** 저장 3판(금화·명성 없던 때)을 옮긴다: 금화·명성은 처음 값, 기억 조각은 없음 */
export function fromV3(old: unknown): GameState | null {
  if (!old || typeof old !== "object") return null;
  const next = { gold: START.gold, fame: START.fame, shards: {}, ...(old as object) };
  return isGameState(next) ? fromV4(next) : null;
}

/** 저장 4판(점령해도 명성이 안 오르던 때): 이미 점령한 성만큼 명성을 채워 준다 */
export function fromV4(old: unknown): GameState | null {
  if (!isGameState(old)) return null;
  return { ...old, fame: old.fame + fameFromCaptures(old.captured) };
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
    typeof s.gold === "number" && Number.isFinite(s.gold) && s.gold >= 0 &&
    typeof s.fame === "number" && Number.isFinite(s.fame) &&
    !!s.shards && typeof s.shards === "object" && Object.entries(s.shards).every(([k, v]) => k in OFFICERS && Number.isInteger(v) && v >= 0) &&
    ids(s.owned) &&
    Array.isArray(s.formation) && s.formation.length === FORMATION_SIZE &&
    s.formation.every(x => x === null || (typeof x === "string" && s.owned!.includes(x))) &&
    Array.isArray(s.captured) && s.captured.every(c => typeof c === "string" && c in CASTLES);
}
