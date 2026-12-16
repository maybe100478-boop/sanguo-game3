// 마을 건물을 눌렀을 때 뜨는 작은 창: 그 건물 하나만 짓기·올리기.
import { ACTION, HOME, OFFICE, RESOURCES, SITE, SITES, type SiteId } from "../data/economy";
import { CASTLES } from "../data/home";
import {
  baseOf, canUpgradeHome, canUpgradeOffice, canUpgradeSite, homeCost, officeCost, officeMax, siteCost, siteMax, upgradeHome,
  upgradeOffice, upgradeSite, type BaseId, type Check, type GameState
} from "../rules/game";
import { playBuild } from "../sound";
import { getState } from "../store";
import { costText } from "./buildings";
import { el, openPopup } from "./popup";
import { doAction } from "./turn";

const LABEL: Record<Exclude<Check, "ok">, string> = { max: "최고 레벨", res: "자원 부족", ap: "행동력 부족", office: "관청을 먼저 최고 레벨로" };
const baseName = (b: BaseId) => (b === "home" ? "본거지" : CASTLES[b].name);

/** 버튼 한 줄 */
function actionRow(box: HTMLElement, label: string, check: Check, cost: string, run: () => GameState, onChange: () => void, back: () => void) {
  const row = el("div", "draw-buttons");
  const btn = el("button", "row-btn big-btn", check === "ok" || check === "ap" ? label : LABEL[check]);
  btn.type = "button";
  btn.disabled = check !== "ok" && check !== "ap";
  btn.addEventListener("click", () => {
    if (doAction(check, run, onChange, back, playBuild) && getState().ap > 0) back();
  });
  row.append(btn);
  box.append(row);
  if (check !== "max" && cost) box.append(el("p", "panel-note small", cost));
}

export function showSitePopup(base: BaseId, id: SiteId, onChange: () => void) {
  const s = getState();
  const info = SITES[id];
  const lv = baseOf(s, base).sites[id];
  const res = RESOURCES[info.makes].name;
  const box = el("div", "card panel confirm");
  const back = () => showSitePopup(base, id, onChange);
  box.append(
    el("h2", "", lv === 0 ? `${info.name} 터` : `${info.name} ${lv}레벨`),
    el("p", "panel-note", `${baseName(base)} · 최고 ${siteMax(base)}레벨`),
    el("p", "", lv === 0 ? `건물을 지으면 매달 ${res} +${SITE.incomePerLevel}이 들어온다.` : `매달 ${res} +${lv * SITE.incomePerLevel}. 올리면 +${(lv + 1) * SITE.incomePerLevel}.`)
  );
  const cost = siteCost(s, id, base);
  actionRow(box, lv === 0 ? "짓기 (튜토리얼 무료)" : "레벨 올리기", canUpgradeSite(s, id, base),
    lv === 0 ? "" : cost ? `${costText(cost)} · 행동력 ${ACTION.cost.upgradeSite}` : "",
    () => upgradeSite(getState(), id, base), onChange, back);
  openPopup(box);
}

export function showOfficePopup(base: BaseId, onChange: () => void) {
  const s = getState();
  const b = baseOf(s, base);
  const box = el("div", "card panel confirm");
  const back = () => showOfficePopup(base, onChange);
  box.append(
    el("h2", "", `${baseName(base)} ${OFFICE.name} ${b.office}레벨`),
    el("p", "panel-note", base === "home" ? `관청 최고 ${OFFICE.maxLevel}레벨 → 그다음 본거지 레벨을 올릴 수 있다.` : `최고 ${officeMax(base)}레벨`)
  );
  const oc = officeCost(s, base);
  actionRow(box, "관청 올리기", canUpgradeOffice(s, base), oc ? `${costText(oc)} · 행동력 ${ACTION.cost.upgradeOffice}` : "",
    () => upgradeOffice(getState(), base), onChange, back);
  if (base === "home") {
    box.append(el("h3", "", `본거지 ${s.home}레벨`), el("p", "panel-note", `최고 ${HOME.maxLevel}레벨. ${HOME.twoTroopsAt}레벨이면 부대가 2개가 된다.`));
    const hc = homeCost(s);
    actionRow(box, "본거지 올리기", canUpgradeHome(s), hc ? `${costText(hc)} · 행동력 ${ACTION.cost.upgradeHome}` : "",
      () => upgradeHome(getState()), onChange, back);
  }
  openPopup(box);
}
