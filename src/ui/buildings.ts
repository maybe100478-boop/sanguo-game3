// 건물·자원 창: 자원 건물 4개. 쌓인 자원 거두기, 건물 레벨 올리기. 1초마다 쌓이는 양을 새로 그린다.
import { BUILDING_IDS, BUILDINGS, ECONOMY, RESOURCE_IDS, RESOURCES, type Resources } from "../data/economy";
import { canUpgrade, capOf, pending, ratePerMinute, upgradeCost } from "../rules/economy";
import { EXCHANGE } from "../data/economy";
import { canExchange, collectAll, collectFrom, exchange, homeLevelOf, upgradeBuilding } from "../rules/game";
import { exchangeText } from "./tavern";
import { playCollect, playRecruit } from "../sound";
import { getState, setState } from "../store";
import { el, openPopup } from "./popup";

const costText = (c: Resources) => RESOURCE_IDS.filter(k => c[k] > 0).map(k => `${RESOURCES[k].name} ${c[k]}`).join(" · ");

export function showBuildings(onChange: () => void) {
  const panel = el("div", "card panel");
  const head = el("div", "panel-head");
  head.append(el("h2", "", "건물·자원"));
  const all = el("button", "row-btn all-btn", "모두 거두기");
  all.type = "button";
  head.append(all);
  const stock = el("div", "stock");
  const swap = el("div", "row swap-row");
  const swapText = el("span", "row-text");
  swapText.append(el("b", "", "금화로 바꾸기"), el("small", "", exchangeText()));
  const swapBtn = el("button", "row-btn", `바꾸기 +${EXCHANGE.gold}`);
  swapBtn.type = "button";
  swap.append(swapText, swapBtn);
  const note = el("p", "panel-note");
  const list = el("div", "rows");
  panel.append(head, stock, swap, note, list);

  const act = (next: ReturnType<typeof getState>, sound: () => void) => {
    if (next === getState()) return;
    setState(next);
    sound();
    onChange();
    draw();
  };
  all.addEventListener("click", () => act(collectAll(getState(), Date.now()), playCollect));
  swapBtn.addEventListener("click", () => act(exchange(getState()), playCollect));

  const draw = () => {
    const s = getState();
    const now = Date.now();
    const home = homeLevelOf(s);
    const goldCell = el("span", "stock-cell");
    goldCell.append(el("i", "", "金"), el("b", "", String(s.gold)), el("small", "", "금화"));
    stock.replaceChildren(...RESOURCE_IDS.map(k => {
      const cell = el("span", "stock-cell");
      cell.append(el("i", "", RESOURCES[k].mark), el("b", "", String(s.res[k])), el("small", "", RESOURCES[k].name));
      return cell;
    }), goldCell);
    swapBtn.disabled = !canExchange(s);
    note.textContent = `본거지 ${home}레벨: 건물은 ${home}레벨까지 올릴 수 있다. 성을 점령하면 본거지가 커진다. 거두지 않으면 ${ECONOMY.capMinutes / 60}시간어치까지만 쌓인다.`;
    let anything = false;
    list.replaceChildren();
    for (const id of BUILDING_IDS) {
      const info = BUILDINGS[id];
      const b = s.buildings[id];
      const got = pending(id, b, now);
      const cap = capOf(id, b.level);
      if (got > 0) anything = true;
      const row = el("div", "row building");
      const mark = el("span", "res-mark", RESOURCES[info.makes].mark);
      const text = el("span", "row-text");
      const bar = el("span", "fill-bar");
      const fill = el("i");
      fill.style.width = `${(got / cap) * 100}%`;
      bar.append(fill);
      text.append(
        el("b", "", `${info.name} ${b.level}레벨`),
        el("small", "", `${RESOURCES[info.makes].name} 1분에 ${ratePerMinute(id, b.level)} · 쌓임 ${got} / ${cap}`),
        bar
      );
      const buttons = el("span", "row-buttons");
      const take = el("button", "row-btn", got > 0 ? `거두기 +${got}` : "쌓는 중");
      take.type = "button";
      take.disabled = got <= 0;
      take.addEventListener("click", () => act(collectFrom(getState(), id, Date.now()), playCollect));
      const check = canUpgrade(s.res, b, home);
      const upLabel = { ok: "올리기", cost: "자원 부족", home: "본거지 레벨 부족", max: "최고 레벨" }[check];
      const up = el("button", "row-btn up-btn", upLabel);
      up.type = "button";
      up.disabled = check !== "ok";
      if (check === "ok" || check === "cost") up.title = costText(upgradeCost(b.level));
      up.addEventListener("click", () => act(upgradeBuilding(getState(), id, Date.now()), playRecruit));
      buttons.append(take, up);
      if (check === "ok" || check === "cost") buttons.append(el("small", "cost", costText(upgradeCost(b.level))));
      row.append(mark, text, buttons);
      list.append(row);
    }
    all.disabled = !anything;
  };

  draw();
  openPopup(panel);
  // 창이 떠 있는 동안 1초마다 다시 그린다
  const timer = window.setInterval(() => { if (!panel.isConnected) window.clearInterval(timer); else draw(); }, 1000);
}
