// 내정 계산 (순수 규칙): 비용 내기, 매달 들어오는 자원, 날짜
import { CALENDAR, RESOURCE_IDS, SITE, SITE_IDS, SITES, type Resources, type SiteId } from "../data/economy";

export type Sites = Record<SiteId, number>;

export const canPay = (res: Resources, cost: Resources) => RESOURCE_IDS.every(k => res[k] >= cost[k]);
export const pay = (res: Resources, cost: Resources): Resources =>
  Object.fromEntries(RESOURCE_IDS.map(k => [k, res[k] - cost[k]])) as Resources;
export const addRes = (a: Resources, b: Resources): Resources =>
  Object.fromEntries(RESOURCE_IDS.map(k => [k, a[k] + b[k]])) as Resources;

/** 한 달에 들어오는 자원 (자원지 레벨만큼) */
export function monthlyIncome(sites: Sites): Resources {
  const out: Resources = { food: 0, wood: 0, stone: 0, iron: 0 };
  for (const id of SITE_IDS) out[SITES[id].makes] += sites[id] * SITE.incomePerLevel;
  return out;
}

/** 처음엔 자원지에 아무 건물도 없다 (0레벨) */
export const newSites = (): Sites => Object.fromEntries(SITE_IDS.map(id => [id, 0])) as Sites;

/** 턴 번호(0부터) → "190년 1월" */
export function dateOf(turn: number): { year: number; month: number; text: string } {
  const months = CALENDAR.startMonth - 1 + turn;
  const year = CALENDAR.startYear + Math.floor(months / 12);
  const month = (months % 12) + 1;
  return { year, month, text: `${year}년 ${month}월` };
}
