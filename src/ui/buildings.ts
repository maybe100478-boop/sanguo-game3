// 내정 창: 자원지 4곳(짓기·올리기), 관청, 본거지 레벨, 금화 바꾸기. 모든 행동에 행동력이 든다.
import { ACTION, EXCHANGE, HOME, OFFICE, RESOURCE_IDS, RESOURCES, SITE, SITE_IDS, SITES, type Resources } from "../data/economy";
import { monthlyIncome } from "../rules/economy";
import {
  canExchange, canUpgradeHome, canUpgradeOffice, canUpgradeSite, exchange, homeCost, officeCost, siteCost, upgradeHome,
  upgradeOffice, upgradeSite, type Check
} from "../rules/game";
import { playCollect, playRecruit } from "../sound";
import { getState } from "../store";
import { el, openPopup } from "./popup";
import { exchangeText } from "./tavern";
import { doAction, reasonText } from "./turn";

export const costText = (c: Resources) => {
  const parts = RESOURCE_IDS.filter(k => c[k] > 0).map(k => `${RESOURCES[k].name} ${c[k]}`);
  return parts.length ? parts.join(" · ") : "무료";
};

const LABEL: Record<Exclude<Check, "ok">, string> = { max: "최고 레벨", res: "자원 부족", ap: "행동력 부족", office: "관청 먼저" };

export function showBuildings(onChange: () => void) {
  const panel = el("div", "card panel");
  const back = () => showBuildings(onChange);
  const head = el("div", "panel-head");
  head.append(el("h2", "", "내정"), el("span", "food", ""));
  const stock = el("div", "stock");
  const tip = el("p", "panel-note tip");
  const list = el("div", "rows");
  panel.append(head, stock, tip, list);

  /** 행 하나: 글자 + 버튼 */
  const row = (mark: string, title: string, sub: string, check: Check, label: string, cost: string, run: () => ReturnType<typeof getState>, sound = playRecruit) => {
    const r = el("div", "row building");
    const text = el("span", "row-text");
    text.append(el("b", "", title), el("small", "", sub));
    const buttons = el("span", "row-buttons");
    const btn = el("button", "row-btn up-btn", check === "ok" || check === "ap" ? label : LABEL[check]);
    btn.type = "button";
    btn.disabled = check !== "ok" && check !== "ap"; // 행동력 부족이면 눌러서 턴 종료를 물어본다
    btn.addEventListener("click", () => { if (doAction(check, run, onChange, back, sound) && getState().ap > 0) draw(); });
    buttons.append(btn);
    if (check !== "max" && cost) buttons.append(el("small", "cost", cost));
    r.append(el("span", "res-mark", mark), text, buttons);
    list.append(r);
  };

  const draw = () => {
    const s = getState();
    head.querySelector(".food")!.textContent = `행동력 ${s.ap} / ${ACTION.max}`;
    const income = monthlyIncome(s.sites);
    stock.replaceChildren(...RESOURCE_IDS.map(k => {
      const cell = el("span", "stock-cell");
      cell.append(el("i", "", RESOURCES[k].mark), el("b", "", String(s.res[k])), el("small", "", `+${income[k]}/달`));
      return cell;
    }), (() => {
      const cell = el("span", "stock-cell");
      cell.append(el("i", "", "金"), el("b", "", String(s.gold)), el("small", "", "금화"));
      return cell;
    })());

    // 튜토리얼 안내
    const empty = SITE_IDS.filter(id => s.sites[id] === 0).length;
    tip.textContent = empty
      ? `튜토리얼: 빈 자원지에 건물을 지어 보자. 처음 짓기는 무료다. (남은 곳 ${empty})`
      : SITE_IDS.some(id => s.sites[id] < SITE.maxLevel)
        ? "자원지는 매달 레벨만큼 자원을 낸다. 턴을 넘겨 자원을 모아 3레벨까지 올리자."
        : s.office < OFFICE.maxLevel
          ? "자원지를 다 키웠다. 이제 관청을 3레벨까지 올리자."
          : s.home < HOME.maxLevel
            ? "관청이 최고 레벨이다. 본거지 레벨을 올리자."
            : "본거지가 3레벨이다. 부대가 2개가 되어 신야를 공략할 수 있다.";

    list.replaceChildren(el("h3", "", "자원지"));
    for (const id of SITE_IDS) {
      const info = SITES[id];
      const lv = s.sites[id];
      const check = canUpgradeSite(s, id);
      const ap = lv === 0 ? ACTION.cost.buildSite : ACTION.cost.upgradeSite;
      row(
        RESOURCES[info.makes].mark,
        lv === 0 ? `${info.name} (빈 땅)` : `${info.name} ${lv}레벨`,
        lv === 0 ? `짓고 나면 매달 ${RESOURCES[info.makes].name} +${SITE.incomePerLevel}` : `매달 ${RESOURCES[info.makes].name} +${lv * SITE.incomePerLevel} · 최고 ${SITE.maxLevel}레벨`,
        check,
        lv === 0 ? "짓기 (무료)" : "올리기",
        lv === 0 ? "" : `${costText(siteCost(s, id) ?? {} as Resources)} · 행동력 ${ap}`,
        () => upgradeSite(getState(), id)
      );
    }
    list.append(el("h3", "", "관청 · 본거지"));
    row("廳", `${OFFICE.name} ${s.office}레벨`, `최고 ${OFFICE.maxLevel}레벨. 최고 레벨이어야 본거지를 올릴 수 있다`,
      canUpgradeOffice(s), "올리기", officeCost(s) ? `${costText(officeCost(s))} · 행동력 ${ACTION.cost.upgradeOffice}` : "", () => upgradeOffice(getState()));
    row("城", `본거지 ${s.home}레벨`, `최고 ${HOME.maxLevel}레벨. ${HOME.twoTroopsAt}레벨이면 부대 2개`,
      canUpgradeHome(s), "올리기", homeCost(s) ? `${costText(homeCost(s))} · 행동력 ${ACTION.cost.upgradeHome}` : "", () => upgradeHome(getState()));
    list.append(el("h3", "", "금화"));
    row("金", "금화로 바꾸기", exchangeText(), canExchange(s), `바꾸기 +${EXCHANGE.gold}`, `행동력 ${ACTION.cost.exchange}`, () => exchange(getState()), playCollect);
  };

  draw();
  openPopup(panel);
}

export { reasonText };
