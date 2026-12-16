// 게임 상태 (그림 없는 순수 규칙). 한 턴 = 한 달.
// 내정: 자원지 4곳(건물을 지어야 매달 자원) → 자원지·관청 레벨업 → 관청 최고면 본거지 레벨업 → 본거지 3레벨이면 부대 2개.
// 행동(짓기·올리기·뽑기·바꾸기·출진)마다 행동력이 들고, 턴이 끝나면 행동력이 다시 찬다.
// 함수는 상태를 고치지 않고 새 상태를 돌려준다. 할 수 없는 행동이면 상태를 그대로 돌려준다.
import { ACTION, EXCHANGE, HOME, OFFICE, RESOURCE_IDS, SITE, SITE_IDS, START_RESOURCES, type Resources, type SiteId } from "../data/economy";
import type { GradeId } from "../data/grades";
import { CASTLE_ORDER, CASTLES, CHAPTERS, FAME_GAIN, FAME_LIMITS, FORMATION_SIZE, SQUADS, START, TAVERN, type CastleId, type CastleInfo } from "../data/home";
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
  /** 부대별 편성 칸 [선봉, 본대]. 빈 칸은 null. 같은 장수는 한 부대에만 */
  squads: (string | null)[][];
  /** 점령한 성 */
  captured: CastleId[];
  /** 점령한 성의 자원지·관청 (본거지는 위의 sites·office) */
  castles: Partial<Record<CastleId, BaseState>>;
};

/** 거점 하나의 내정: 자원지 레벨과 관청 레벨 */
export type BaseState = { sites: Sites; office: number };
/** 거점: 본거지 또는 점령한 성 */
export type BaseId = "home" | CastleId;

/** 점령한 성은 원래 성이라 자원지·관청이 모두 1레벨로 시작한다 */
const capturedBase = (): BaseState => ({ sites: Object.fromEntries(SITE_IDS.map(id => [id, 1])) as Sites, office: 1 });

export function newGame(now: number): GameState {
  const squads = emptySquads();
  START.officers.slice(0, FORMATION_SIZE).forEach((id, i) => { squads[0][i] = id; });
  return {
    createdAt: now, turn: 0, ap: ACTION.max, res: { ...START_RESOURCES }, sites: newSites(), office: OFFICE.start, home: HOME.start,
    gold: START.gold, fame: START.fame, shards: {}, owned: [...START.officers], squads, captured: [], castles: {}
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
  return { ...s, turn: s.turn + 1, ap: ACTION.max, res: addRes(s.res, totalIncome(s)) };
}

/* ---------- 거점 (본거지, 점령한 성) ---------- */

/** 내정을 할 수 있는 거점 목록: 본거지 + 점령한 성 */
export const bases = (s: GameState): BaseId[] => ["home", ...s.captured.filter(c => s.castles[c])];

export const baseOf = (s: GameState, b: BaseId): BaseState => (b === "home" ? { sites: s.sites, office: s.office } : s.castles[b]!);

const withBase = (s: GameState, b: BaseId, part: BaseState): GameState =>
  b === "home" ? { ...s, sites: part.sites, office: part.office } : { ...s, castles: { ...s.castles, [b]: part } };

/** 거점의 자원지·관청 최고 레벨 */
export const siteMax = (b: BaseId) => (b === "home" ? SITE.maxLevel : CASTLES[b].maxLevel);
export const officeMax = (b: BaseId) => (b === "home" ? OFFICE.maxLevel : CASTLES[b].maxLevel);

/** 모든 거점에서 한 달에 들어오는 자원 */
export const totalIncome = (s: GameState) => bases(s).reduce((sum, b) => addRes(sum, monthlyIncome(baseOf(s, b).sites)), monthlyIncome({ farm: 0, lumber: 0, quarry: 0, mine: 0 }));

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
export const siteCost = (s: GameState, id: SiteId, b: BaseId = "home") => SITE.cost[baseOf(s, b).sites[id] + 1];
const siteAction = (s: GameState, id: SiteId, b: BaseId): Action => (baseOf(s, b).sites[id] === 0 ? "buildSite" : "upgradeSite");

export const canUpgradeSite = (s: GameState, id: SiteId, b: BaseId = "home"): Check =>
  check(s, baseOf(s, b).sites[id], siteMax(b), siteCost(s, id, b), siteAction(s, id, b));

/** 자원지에 건물 짓기(0→1, 무료) 또는 레벨 올리기 */
export function upgradeSite(s: GameState, id: SiteId, b: BaseId = "home"): GameState {
  if (canUpgradeSite(s, id, b) !== "ok") return s;
  const t = spend(s, siteAction(s, id, b));
  const base = baseOf(t, b);
  return withBase({ ...t, res: pay(t.res, siteCost(s, id, b)) }, b, { ...base, sites: { ...base.sites, [id]: base.sites[id] + 1 } });
}

export const officeCost = (s: GameState, b: BaseId = "home") => OFFICE.cost[baseOf(s, b).office + 1];
export const canUpgradeOffice = (s: GameState, b: BaseId = "home"): Check =>
  check(s, baseOf(s, b).office, officeMax(b), officeCost(s, b), "upgradeOffice");

export function upgradeOffice(s: GameState, b: BaseId = "home"): GameState {
  if (canUpgradeOffice(s, b) !== "ok") return s;
  const t = spend(s, "upgradeOffice");
  const base = baseOf(t, b);
  return withBase({ ...t, res: pay(t.res, officeCost(s, b)) }, b, { ...base, office: base.office + 1 });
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

/** 성을 공략할 수 있나: 이미 점령 / 앞 성 먼저 / 부대 부족 / 키운 성 조건 / 명성 부족 / 행동력 부족 */
export type AttackCheck = "ok" | "taken" | "locked" | "troops" | "base" | "fame" | "ap";

export function canAttack(s: GameState, castle: CastleId): AttackCheck {
  const info: CastleInfo = CASTLES[castle];
  if (s.captured.includes(castle)) return "taken";
  if (info.after && !s.captured.includes(info.after as CastleId)) return "locked";
  if (troops(s) < info.troops) return "troops";
  if (info.needs) {
    const b = info.needs.base as BaseId;
    if (!bases(s).includes(b) || baseOf(s, b).office < info.needs.office) return "base";
  }
  if (!canTakeMoreCastles(s)) return "fame";
  if (!hasAp(s, "sortie")) return "ap";
  return "ok";
}

/** 다음 공략 목표: 아직 안 먹은 성 중 앞 성을 먹은 첫 성 (다 먹었으면 null) */
export const nextTarget = (s: GameState): CastleId | null =>
  CASTLE_ORDER.find(c => !s.captured.includes(c) && canAttack(s, c) !== "locked") ?? null;

/** 끝낸 장 수 (그 장의 마지막 성을 점령했으면 끝) */
export const chaptersDone = (s: GameState) => CHAPTERS.filter(c => s.captured.includes(c.last as CastleId)).length;

/** 이 성을 먹으면 장이 끝나나 (엔딩을 보여 줄 때) */
export const chapterEndingAt = (castle: CastleId) => CHAPTERS.find(c => c.last === castle) ?? null;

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

/** 장수를 들인다. 열린 부대에 빈 칸이 있으면 바로 넣는다 (선봉부터) */
export function addOfficer(s: GameState, id: string): GameState {
  if (s.owned.includes(id) || !OFFICERS[id]) return s;
  const added = { ...s, owned: [...s.owned, id] };
  for (let q = 0; q < openSquads(s); q++) {
    const next = toggleFormation(added, id, q);
    if (next !== added) return next;
  }
  return added;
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

/* ---------- 편성: 부대 2개 (선봉, 본대) ---------- */

const emptySquads = () => SQUADS.map(() => Array<string | null>(FORMATION_SIZE).fill(null));

/** 쓸 수 있는 부대 수 (부대 수만큼, 최대 편성 부대 수) */
export const openSquads = (s: GameState) => Math.min(SQUADS.length, troops(s));

/** 그 장수가 들어 있는 부대 번호 (없으면 -1) */
export const squadOf = (s: GameState, id: string) => s.squads.findIndex(q => q.includes(id));

/** 편성: 이미 어느 부대에 있으면 빠지고, 없으면 squad 부대의 첫 빈 칸에 들어간다 */
export function toggleFormation(s: GameState, id: string, squad = 0): GameState {
  if (!s.owned.includes(id)) return s;
  const squads = s.squads.map(q => [...q]);
  const at = squadOf(s, id);
  if (at >= 0) squads[at][squads[at].indexOf(id)] = null;
  else {
    if (squad >= openSquads(s)) return s;
    const empty = squads[squad].indexOf(null);
    if (empty < 0) return s;
    squads[squad][empty] = id;
  }
  return { ...s, squads };
}

/** 편성 칸 하나를 비운다 */
export function clearSlot(s: GameState, squad: number, slot: number): GameState {
  if (!s.squads[squad]?.[slot]) return s;
  const squads = s.squads.map(q => [...q]);
  squads[squad][slot] = null;
  return { ...s, squads };
}

/** 부대 하나의 출진 장수 (빈 칸은 건너뛰고 앞으로 당긴다) */
export const squadTeam = (s: GameState, squad: number) => (s.squads[squad] ?? []).filter((id): id is string => !!id);

/** 출진: 열린 부대들의 장수 [선봉, 본대]. 빈 부대는 빠진다 */
export const sortieTeams = (s: GameState) =>
  Array.from({ length: openSquads(s) }, (_, q) => squadTeam(s, q)).filter(t => t.length > 0);

/** 전투 결과 반영: 이기면 그 성을 점령하고 명성이 오른다 (이미 점령했으면 그대로) */
export function applyBattle(s: GameState, castle: CastleId, outcome: Outcome): GameState {
  if (outcome !== "win" || s.captured.includes(castle)) return s;
  return { ...s, captured: [...s.captured, castle], fame: s.fame + CASTLES[castle].fame, castles: { ...s.castles, [castle]: capturedBase() } };
}

/**
 * 예전 저장을 지금 판으로 옮긴다. 6판은 편성 하나를 선봉으로만 바꾼다.
 * 2~5판(실제 시간으로 자원이 쌓이던 때)은 아래처럼:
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
  // 6판은 이미 턴 방식 내정이라 내정을 살린다
  const keep = version >= 6 ? (({ formation: _f, ...rest }) => rest)(o as Partial<GameState> & { formation?: unknown }) : {};
  const next: GameState = {
    ...fresh,
    ...keep,
    gold: typeof o.gold === "number" ? o.gold : START.gold,
    fame,
    shards: o.shards && typeof o.shards === "object" ? o.shards : {},
    owned: Array.isArray(o.owned) ? o.owned : fresh.owned,
    // 6판까지는 편성이 하나 (formation) → 선봉으로
    squads: Array.isArray(o.squads) ? o.squads
      : Array.isArray((o as { formation?: unknown }).formation) ? [(o as { formation: (string | null)[] }).formation, ...fresh.squads.slice(1)]
        : fresh.squads,
    captured,
    // 7판까지는 점령한 성에 내정이 없었다 → 1레벨로 채운다
    castles: Object.fromEntries(captured.map(c => [c, (o.castles as GameState["castles"] | undefined)?.[c] ?? capturedBase()]))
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
    Array.isArray(s.squads) && s.squads.length === SQUADS.length &&
    s.squads.every(q => Array.isArray(q) && q.length === FORMATION_SIZE && q.every(x => x === null || (typeof x === "string" && s.owned!.includes(x)))) &&
    new Set(s.squads.flat().filter(Boolean)).size === s.squads.flat().filter(Boolean).length &&
    Array.isArray(s.captured) && s.captured.every(c => typeof c === "string" && c in CASTLES) &&
    !!s.castles && typeof s.castles === "object" && Object.entries(s.castles).every(([c, b]) =>
      s.captured!.includes(c as CastleId) && !!b && Number.isInteger(b.office) && b.office >= 1 && b.office <= CASTLES[c as CastleId].maxLevel &&
      !!b.sites && SITE_IDS.every(k => Number.isInteger(b.sites[k]) && b.sites[k] >= 0 && b.sites[k] <= CASTLES[c as CastleId].maxLevel));
}
