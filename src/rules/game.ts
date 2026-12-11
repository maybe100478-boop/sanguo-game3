// 게임 상태 (그림 없는 순수 규칙). 한 턴 = 한 달.
// 내정: 자원지 4곳(건물을 지어야 매달 자원) → 자원지·관청 레벨업 → 관청 최고면 본거지 레벨업 → 본거지 3레벨이면 부대 2개.
// 행동(짓기·올리기·뽑기·바꾸기·출진)마다 행동력이 들고, 턴이 끝나면 행동력이 다시 찬다.
// 함수는 상태를 고치지 않고 새 상태를 돌려준다. 할 수 없는 행동이면 상태를 그대로 돌려준다.
import { ACTION, EXCHANGE, HOME, OFFICE, RESOURCE_IDS, SITE, SITE_IDS, START_RESOURCES, type Resources, type SiteId } from "../data/economy";
import type { GradeId } from "../data/grades";
import { CASTLES, FAME_GAIN, FAME_LIMITS, FORMATION_SIZE, START, TAVERN, type CastleId } from "../data/home";
import { OFFICERS } from "../data/officers";
import type { Outcome } from "./battle";
import { addRes, canPay, monthlyIncome, newSites, pay, type Sites } from "./economy";
import type { Random } from "./random";

export type GameState = {
  createdAt: number;
  /** 지난 턴 수 (0 = 첫 달) */
  turn: number;
  /** 행동력 */
  ap: number;
  /** 자원 4종 (식량·목재·석재·철광석) */
  res: Resources;
  /** 자원지 레벨 (0 = 아직 건물 없음) */
  sites: Sites;
  /** 관청 레벨 */
  office: number;
  /** 본거지 레벨 */
  home: number;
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
  return {
    createdAt: now, turn: 0, ap: ACTION.max, res: { ...START_RESOURCES }, sites: newSites(), office: OFFICE.start, home: HOME.start,
    gold: START.gold, fame: START.fame, shards: {}, owned: [...START.officers], formation, captured: []
  };
}

/* ---------- 행동력과 턴 ---------- */

export type Action = keyof typeof ACTION.cost;

/** 행동 하나에 드는 행동력 (처음 짓기는 0) */
export const apCost = (a: Action) => ACTION.cost[a];
export const hasAp = (s: GameState, a: Action) => s.ap >= apCost(a);
const spend = (s: GameState, a: Action): GameState => ({ ...s, ap: s.ap - apCost(a) });

/** 턴 종료: 한 달이 지나고, 자원지에서 자원이 들어오고, 행동력이 다시 찬다 */
export function endTurn(s: GameState): GameState {
  return { ...s, turn: s.turn + 1, ap: ACTION.max, res: addRes(s.res, monthlyIncome(s.sites)) };
}

/* ---------- 내정: 자원지, 관청, 본거지 ---------- */

/** 할 수 있나: ok / 최고 레벨 / 자원 부족 / 행동력 부족 / 관청이 먼저 (본거지) */
export type Check = "ok" | "max" | "res" | "ap" | "office";

const check = (s: GameState, level: number, max: number, cost: Resources | undefined, a: Action): Check => {
  if (level >= max || !cost) return "max";
  if (!canPay(s.res, cost)) return "res";
  if (!hasAp(s, a)) return "ap";
  return "ok";
};

/** 자원지 다음 레벨 비용 (처음 짓기 = 무료) */
export const siteCost = (s: GameState, id: SiteId) => SITE.cost[s.sites[id] + 1];
const siteAction = (s: GameState, id: SiteId): Action => (s.sites[id] === 0 ? "buildSite" : "upgradeSite");

export const canUpgradeSite = (s: GameState, id: SiteId): Check =>
  check(s, s.sites[id], SITE.maxLevel, siteCost(s, id), siteAction(s, id));

/** 자원지에 건물 짓기(0→1, 무료) 또는 레벨 올리기 */
export function upgradeSite(s: GameState, id: SiteId): GameState {
  if (canUpgradeSite(s, id) !== "ok") return s;
  const t = spend(s, siteAction(s, id));
  return { ...t, res: pay(t.res, siteCost(s, id)), sites: { ...t.sites, [id]: t.sites[id] + 1 } };
}

export const officeCost = (s: GameState) => OFFICE.cost[s.office + 1];
export const canUpgradeOffice = (s: GameState): Check => check(s, s.office, OFFICE.maxLevel, officeCost(s), "upgradeOffice");

export function upgradeOffice(s: GameState): GameState {
  if (canUpgradeOffice(s) !== "ok") return s;
  const t = spend(s, "upgradeOffice");
  return { ...t, res: pay(t.res, officeCost(s)), office: t.office + 1 };
}

export const homeCost = (s: GameState) => HOME.cost[s.home + 1];

/** 본거지 레벨업: 관청이 최고 레벨이어야 한다 */
export function canUpgradeHome(s: GameState): Check {
  if (s.home >= HOME.maxLevel) return "max";
  if (s.office < OFFICE.maxLevel) return "office";
  return check(s, s.home, HOME.maxLevel, homeCost(s), "upgradeHome");
}

/** 본거지 레벨업: 명성도 오른다 (새 레벨 × 25) */
export function upgradeHome(s: GameState): GameState {
  if (canUpgradeHome(s) !== "ok") return s;
  const t = spend(s, "upgradeHome");
  const home = t.home + 1;
  return { ...t, res: pay(t.res, homeCost(s)), home, fame: t.fame + home * FAME_GAIN.homeLevelFame };
}

/** 튜토리얼: 아직 건물을 안 지은 자원지가 있나 */
export const needsFirstBuild = (s: GameState) => SITE_IDS.some(id => s.sites[id] === 0);

/** 부대 수: 본거지 3레벨이면 2개 + 점령한 성마다 1개 */
export const troops = (s: GameState) => (s.home >= HOME.twoTroopsAt ? 2 : 1) + s.captured.length;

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

/* ---------- 성 공략 조건 ---------- */

/** 성을 공략할 수 있나: 이미 점령 / 부대 부족 / 명성 부족 / 행동력 부족 */
export type AttackCheck = "ok" | "taken" | "troops" | "fame" | "ap";

export function canAttack(s: GameState, castle: CastleId): AttackCheck {
  if (s.captured.includes(castle)) return "taken";
  if (troops(s) < CASTLES[castle].troops) return "troops";
  if (!canTakeMoreCastles(s)) return "fame";
  if (!hasAp(s, "sortie")) return "ap";
  return "ok";
}

/** 출진: 행동력을 쓴다 (전투 결과는 applyBattle) */
export function sortie(s: GameState, castle: CastleId): GameState {
  return canAttack(s, castle) === "ok" ? spend(s, "sortie") : s;
}

/* ---------- 금화 바꾸기 ---------- */

export const canExchange = (s: GameState): Check => (!canPay(s.res, EXCHANGE.cost) ? "res" : !hasAp(s, "exchange") ? "ap" : "ok");

/** 자원 한 묶음 → 금화 */
export function exchange(s: GameState): GameState {
  if (canExchange(s) !== "ok") return s;
  const t = spend(s, "exchange");
  return { ...t, res: pay(t.res, EXCHANGE.cost), gold: t.gold + EXCHANGE.gold };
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

/** 뽑을 수 있나: ok / 금화 부족(res) / 행동력 부족 */
export const canDraw = (s: GameState): Check => (s.gold < TAVERN.drawCost ? "res" : !hasAp(s, "draw") ? "ap" : "ok");

export type DrawResult = { state: GameState; id: string; isNew: boolean };

/** 뽑기 한 번. 금화나 행동력이 모자라면 null */
export function drawOfficer(s: GameState, rand: Random): DrawResult | null {
  if (canDraw(s) !== "ok") return null;
  const table = drawTable();
  let roll = rand();
  let id = table[table.length - 1].id;
  for (const row of table) {
    if (roll < row.rate) { id = row.id; break; }
    roll -= row.rate;
  }
  const paid = { ...spend(s, "draw"), gold: s.gold - TAVERN.drawCost };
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

/** 전투 결과 반영: 이기면 그 성을 점령하고 명성이 오른다 (이미 점령했으면 그대로) */
export function applyBattle(s: GameState, castle: CastleId, outcome: Outcome): GameState {
  if (outcome !== "win" || s.captured.includes(castle)) return s;
  return { ...s, captured: [...s.captured, castle], fame: s.fame + CASTLES[castle].fame };
}

/**
 * 예전 저장(2~5판, 실제 시간으로 자원이 쌓이던 때)을 6판으로 옮긴다.
 * 장수·기억 조각·편성·점령·금화·명성은 살리고, 내정(자원·자원지·관청·본거지·턴)은 새로 시작한다.
 * 자원 크기가 바뀌어서(수백 → 한 달에 1~3) 예전 자원을 그대로 두면 너무 쉬워진다.
 */
export function fromOld(old: unknown, now: number, version: number): GameState | null {
  if (!old || typeof old !== "object") return null;
  const o = old as Partial<GameState>;
  const fresh = newGame(typeof o.createdAt === "number" ? o.createdAt : now);
  const captured = Array.isArray(o.captured) ? o.captured.filter((c): c is CastleId => typeof c === "string" && c in CASTLES) : [];
  // 4판까지는 점령해도 명성이 안 올랐다 → 점령한 성만큼 채워 준다
  const fame = (typeof o.fame === "number" ? o.fame : START.fame) + (version <= 4 ? captured.reduce((n, c) => n + CASTLES[c].fame, 0) : 0);
  const next: GameState = {
    ...fresh,
    gold: typeof o.gold === "number" ? o.gold : START.gold,
    fame,
    shards: o.shards && typeof o.shards === "object" ? o.shards : {},
    owned: Array.isArray(o.owned) ? o.owned : fresh.owned,
    formation: Array.isArray(o.formation) ? o.formation : fresh.formation,
    captured
  };
  return isGameState(next) ? next : null;
}

/** 읽어 온 상태가 멀쩡한지 */
export function isGameState(v: unknown): v is GameState {
  if (!v || typeof v !== "object") return false;
  const s = v as Partial<GameState>;
  const ids = (a: unknown) => Array.isArray(a) && a.every(x => typeof x === "string" && x in OFFICERS);
  return typeof s.createdAt === "number" && Number.isFinite(s.createdAt) &&
    !!s.res && typeof s.res === "object" && RESOURCE_IDS.every(k => { const v = s.res![k]; return typeof v === "number" && Number.isFinite(v) && v >= 0; }) &&
    !!s.sites && typeof s.sites === "object" && SITE_IDS.every(k => Number.isInteger(s.sites![k]) && s.sites![k] >= 0 && s.sites![k] <= SITE.maxLevel) &&
    Number.isInteger(s.turn) && s.turn! >= 0 &&
    typeof s.ap === "number" && Number.isFinite(s.ap) && s.ap >= 0 &&
    Number.isInteger(s.office) && s.office! >= 1 && s.office! <= OFFICE.maxLevel &&
    Number.isInteger(s.home) && s.home! >= 1 && s.home! <= HOME.maxLevel &&
    typeof s.gold === "number" && Number.isFinite(s.gold) && s.gold >= 0 &&
    typeof s.fame === "number" && Number.isFinite(s.fame) &&
    !!s.shards && typeof s.shards === "object" && Object.entries(s.shards).every(([k, v]) => k in OFFICERS && Number.isInteger(v) && v >= 0) &&
    ids(s.owned) &&
    Array.isArray(s.formation) && s.formation.length === FORMATION_SIZE &&
    s.formation.every(x => x === null || (typeof x === "string" && s.owned!.includes(x))) &&
    Array.isArray(s.captured) && s.captured.every(c => typeof c === "string" && c in CASTLES);
}
