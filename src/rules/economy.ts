// 본거지 자원 캐기 (순수 규칙). 시간은 밀리초(now)로 받는다.
// 건물마다 since(마지막으로 거둔 시각)부터 흐른 시간만큼 자원이 쌓이고, 창고 한도에서 멈춘다.
import { BUILDINGS, ECONOMY, RESOURCE_IDS, type BuildingId, type Resources } from "../data/economy";

export type Building = { level: number; since: number };
export type Buildings = Record<BuildingId, Building>;

const MINUTE = 60_000;

/** 1분에 쌓이는 양 */
export const ratePerMinute = (id: BuildingId, level: number) => BUILDINGS[id].rate * level;

/** 창고 한도 (거두지 않고 쌓일 수 있는 최대) */
export const capOf = (id: BuildingId, level: number) => ratePerMinute(id, level) * ECONOMY.capMinutes;

/** 지금 거둘 수 있는 양 */
export function pending(id: BuildingId, b: Building, now: number): number {
  const minutes = Math.max(0, now - b.since) / MINUTE;
  return Math.min(capOf(id, b.level), Math.floor(minutes * ratePerMinute(id, b.level)));
}

/** 거두기: 쌓인 만큼 자원에 더한다. 한도에 닿지 않았으면 남은 조각 시간은 버리지 않는다 */
export function collect(res: Resources, buildings: Buildings, id: BuildingId, now: number): { res: Resources; buildings: Buildings; got: number } {
  const b = buildings[id];
  const got = pending(id, b, now);
  if (got <= 0) return { res, buildings, got: 0 };
  const full = got >= capOf(id, b.level);
  const since = full ? now : b.since + (got / ratePerMinute(id, b.level)) * MINUTE;
  const makes = BUILDINGS[id].makes;
  return {
    res: { ...res, [makes]: res[makes] + got },
    buildings: { ...buildings, [id]: { ...b, since } },
    got
  };
}

/** 본거지 레벨 = 1 + 점령한 성 수 (최대 5). 땅을 먹어야 본거지가 큰다 (기획서 4장) */
export const homeLevel = (capturedCount: number) => Math.min(ECONOMY.maxLevel, 1 + capturedCount);

/** 건물 레벨 올리기 비용 */
export function upgradeCost(level: number): Resources {
  const c = ECONOMY.upgradeCost;
  return { food: c.food * level, wood: c.wood * level, stone: c.stone * level, iron: c.iron * level };
}

export const canPay = (res: Resources, cost: Resources) => RESOURCE_IDS.every(k => res[k] >= cost[k]);
export const pay = (res: Resources, cost: Resources): Resources =>
  Object.fromEntries(RESOURCE_IDS.map(k => [k, res[k] - cost[k]])) as Resources;

export type UpgradeCheck = "ok" | "max" | "home" | "cost";

/** 올릴 수 있나: 최고 레벨, 본거지 레벨보다 높게는 안 됨, 자원 */
export function canUpgrade(res: Resources, b: Building, home: number): UpgradeCheck {
  if (b.level >= ECONOMY.maxLevel) return "max";
  if (b.level >= home) return "home";
  if (!canPay(res, upgradeCost(b.level))) return "cost";
  return "ok";
}

export function newBuildings(now: number): Buildings {
  return Object.fromEntries(Object.keys(BUILDINGS).map(id => [id, { level: 1, since: now }])) as Buildings;
}
