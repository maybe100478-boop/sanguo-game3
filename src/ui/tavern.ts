// 주점 창: 금화로 장수를 뽑는다. 이미 있는 장수가 나오면 기억 조각 +1.
import { ATTACK_TYPES } from "../data/battle";
import { EXCHANGE, RESOURCE_IDS, RESOURCES } from "../data/economy";
import { GRADES } from "../data/grades";
import { TAVERN } from "../data/home";
import { OFFICERS } from "../data/officers";
import { canDraw, canExchange, drawOfficer, drawTable, exchange } from "../rules/game";
import { makeRandom, newSeed } from "../rules/random";
import { playCollect, playRecruit } from "../sound";
import { getState, setState } from "../store";
import { showOfficerCard } from "./officerCard";
import { el, openPopup } from "./popup";
import { portrait } from "./portrait";

const rand = makeRandom(newSeed());
const pct = (r: number) => `${(r * 100).toFixed(r < 0.1 ? 1 : 0)}%`;
export const exchangeText = () =>
  `${RESOURCE_IDS.map(k => `${RESOURCES[k].name} ${EXCHANGE.cost[k]}`).join(" · ")} → 금화 ${EXCHANGE.gold}`;

/** last: 방금 뽑은 결과 (창을 다시 열 때 보여 준다) */
export function showTavern(onChange: () => void, last?: { id: string; isNew: boolean }) {
  const panel = el("div", "card panel");
  const head = el("div", "panel-head");
  head.append(el("h2", "", "주점"), el("span", "food", ""));
  panel.append(head, el("p", "panel-note", `술잔을 기울이는 인재들. 금화 ${TAVERN.drawCost}로 한 명을 청한다. 이미 있는 장수가 오면 그 장수의 기억 조각이 쌓인다.`));

  const result = el("div", "draw-result");
  const buttons = el("div", "draw-buttons");
  const drawBtn = el("button", "row-btn big-btn", `뽑기 · 금화 ${TAVERN.drawCost}`);
  drawBtn.type = "button";
  const swapBtn = el("button", "row-btn", `금화로 바꾸기 +${EXCHANGE.gold}`);
  swapBtn.type = "button";
  buttons.append(drawBtn, swapBtn);
  const swapNote = el("p", "panel-note small", exchangeText());
  const list = el("div", "rows");
  panel.append(result, buttons, swapNote, el("h3", "", "나올 수 있는 장수"), list);

  const showResult = (r: { id: string; isNew: boolean }) => {
    const o = OFFICERS[r.id];
    const s = getState();
    result.replaceChildren();
    result.className = `draw-result shown grade-${o.grade}`;
    const text = el("span", "row-text");
    text.append(
      el("b", "", `${GRADES[o.grade].name} ${o.name}`),
      el("small", "", r.isNew ? "새 장수가 합류했다!" : `이미 있는 장수 → 기억 조각 +1 (모두 ${s.shards[r.id] ?? 0}개)`)
    );
    const face = portrait(r.id);
    face.addEventListener("click", () => showOfficerCard(r.id, () => showTavern(onChange, r)));
    result.append(face, text);
  };

  const draw = () => {
    const s = getState();
    head.querySelector(".food")!.textContent = `금화 ${s.gold}`;
    drawBtn.disabled = !canDraw(s);
    swapBtn.disabled = !canExchange(s);
    list.replaceChildren();
    for (const { id, rate } of drawTable()) {
      const o = OFFICERS[id];
      const owned = s.owned.includes(id);
      const row = el("button", owned ? "row row-pick picked" : "row row-pick");
      row.type = "button";
      const text = el("span", "row-text");
      const shards = s.shards[id] ? ` · 기억 조각 ${s.shards[id]}` : "";
      text.append(el("b", "", o.name), el("small", "", `${GRADES[o.grade].name} · ${ATTACK_TYPES[o.attack].name} · ${pct(rate)}${owned ? " · 있음" : ""}${shards}`));
      row.append(portrait(id), text);
      row.addEventListener("click", () => showOfficerCard(id, () => showTavern(onChange)));
      list.append(row);
    }
  };

  drawBtn.addEventListener("click", () => {
    const r = drawOfficer(getState(), rand);
    if (!r) return;
    setState(r.state);
    playRecruit();
    onChange();
    showResult(r);
    draw();
  });
  swapBtn.addEventListener("click", () => {
    const next = exchange(getState());
    if (next === getState()) return;
    setState(next);
    playCollect();
    onChange();
    draw();
  });

  if (last) showResult(last);
  draw();
  openPopup(panel);
}
