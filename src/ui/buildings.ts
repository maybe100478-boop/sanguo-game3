// 내정 창: 거점(본거지·점령한 성)마다 자원지 4곳(짓기·올리기), 관청, 본거지 레벨, 금화 바꾸기.
// 위의 [본거지] [신야] 버튼으로 거점을 고른다. 자원은 모든 거점이 같이 쓴다. 모든 행동에 행동력이 든다.
import { ACTION, EXCHANGE, HOME, OFFICE, RESOURCE_IDS, RESOURCES, SITE, SITE_IDS, SITES, type Resources } from "../data/economy";
import { CASTLE_ORDER, CASTLES, type CastleInfo } from "../data/home";
import {
  baseOf, bases, canExchange, canUpgradeHome, canUpgradeOffice, canUpgradeSite, exchange, homeCost, officeCost, officeMax, siteCost, siteMax,
  totalIncome, upgradeHome, upgradeOffice, upgradeSite, type BaseId, type Check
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

const baseName = (b: BaseId) => (b === "home" ? "본거지" : CASTLES[b].name);

export function showBuildings(onChange: () => void, start: BaseId = "home") {
  const panel = el("div", "card panel");
  let base: BaseId = start;
  const back = () => showBuildings(onChange, base);
  const head = el("div", "panel-head");
  head.append(el("h2", "", "내정"), el("span", "food", ""));
  const tabs = el("div", "base-tabs");
  const stock = el("div", "stock");
  const tip = el("p", "panel-note tip");
  const list = el("div", "rows");
  panel.append(head, tabs, stock, tip, list);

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
    if (!bases(s).includes(base)) base = "home";
    const b = baseOf(s, base);
    const home = base === "home";
    // 거점 고르기 (점령한 성이 있을 때만)
    tabs.replaceChildren(...(bases(s).length > 1 ? bases(s) : []).map(id => {
      const t = el("button", id === base ? "base-tab active" : "base-tab", baseName(id));
      t.type = "button";
      t.addEventListener("click", () => { base = id; draw(); });
      return t;
    }));
    const income = totalIncome(s);
    stock.replaceChildren(...RESOURCE_IDS.map(k => {
      const cell = el("span", "stock-cell");
      cell.append(el("i", "", RESOURCES[k].mark), el("b", "", String(s.res[k])), el("small", "", `+${income[k]}/달`));
      return cell;
    }), (() => {
      const cell = el("span", "stock-cell");
      cell.append(el("i", "", "金"), el("b", "", String(s.gold)), el("small", "", "금화"));
      return cell;
    })());

    // 튜토리얼·다음 할 일 안내
    const empty = SITE_IDS.filter(id => b.sites[id] === 0).length;
    const name = baseName(base);
    // 이 거점을 키워야 공략할 수 있는 성 (예: 양양 ← 신야 관청 5레벨)
    const goal = CASTLE_ORDER.map(c => [c, CASTLES[c] as CastleInfo] as const).find(([c, info]) => info.needs?.base === base && !s.captured.includes(c));
    const goalText = goal ? ` ${goal[1].name}을 공략하려면 ${name} 관청 ${goal[1].needs!.office}레벨이 필요하다.` : "";
    tip.textContent = !home
      ? (SITE_IDS.some(id => b.sites[id] < siteMax(base)) || b.office < officeMax(base)
        ? `${name}은 ${siteMax(base)}레벨까지 키울 수 있다. 여기서 나온 자원도 같은 창고에 들어온다.`
        : `${name}을 다 키웠다.`) + goalText
      : empty
      ? `튜토리얼: 빈 자원지에 건물을 지어 보자. 처음 짓기는 무료다. (남은 곳 ${empty})`
      : SITE_IDS.some(id => s.sites[id] < SITE.maxLevel)
        ? "자원지는 매달 레벨만큼 자원을 낸다. 턴을 넘겨 자원을 모아 3레벨까지 올리자."
        : s.office < OFFICE.maxLevel
          ? "자원지를 다 키웠다. 이제 관청을 3레벨까지 올리자."
          : s.home < HOME.maxLevel
            ? "관청이 최고 레벨이다. 본거지 레벨을 올리자."
            : "본거지가 3레벨이다. 부대가 2개가 되어 신야를 공략할 수 있다.";

    list.replaceChildren(el("h3", "", `${name} 자원지`));
    for (const id of SITE_IDS) {
      const info = SITES[id];
      const lv = b.sites[id];
      const check = canUpgradeSite(s, id, base);
      const ap = lv === 0 ? ACTION.cost.buildSite : ACTION.cost.upgradeSite;
      row(
        RESOURCES[info.makes].mark,
        lv === 0 ? `${info.name} (빈 땅)` : `${info.name} ${lv}레벨`,
        lv === 0 ? `짓고 나면 매달 ${RESOURCES[info.makes].name} +${SITE.incomePerLevel}` : `매달 ${RESOURCES[info.makes].name} +${lv * SITE.incomePerLevel} · 최고 ${siteMax(base)}레벨`,
        check,
        lv === 0 ? "짓기 (무료)" : "올리기",
        lv === 0 ? "" : `${costText(siteCost(s, id, base) ?? {} as Resources)} · 행동력 ${ap}`,
        () => upgradeSite(getState(), id, base)
      );
    }
    list.append(el("h3", "", home ? "관청 · 본거지" : "관청"));
    row("廳", `${name} ${OFFICE.name} ${b.office}레벨`, home ? `최고 ${OFFICE.maxLevel}레벨. 최고 레벨이어야 본거지를 올릴 수 있다` : `최고 ${officeMax(base)}레벨`,
      canUpgradeOffice(s, base), "올리기", officeCost(s, base) ? `${costText(officeCost(s, base))} · 행동력 ${ACTION.cost.upgradeOffice}` : "", () => upgradeOffice(getState(), base));
    if (home) row("城", `본거지 ${s.home}레벨`, `최고 ${HOME.maxLevel}레벨. ${HOME.twoTroopsAt}레벨이면 부대 2개`,
      canUpgradeHome(s), "올리기", homeCost(s) ? `${costText(homeCost(s))} · 행동력 ${ACTION.cost.upgradeHome}` : "", () => upgradeHome(getState()));
    list.append(el("h3", "", "금화"));
    row("金", "금화로 바꾸기", exchangeText(), canExchange(s), `바꾸기 +${EXCHANGE.gold}`, `행동력 ${ACTION.cost.exchange}`, () => exchange(getState()), playCollect);
  };

  draw();
  openPopup(panel);
}

export { reasonText };
