// 편성 창: 3칸 (등급 상관없이 누구나). 장수를 누르면 넣고 빼고, 칸을 누르면 비운다.
import { FORMATION_SIZE } from "../data/home";
import { OFFICERS } from "../data/officers";
import { clearSlot, toggleFormation } from "../rules/game";
import { getState, setState } from "../store";
import { el, openPopup } from "./popup";
import { portrait } from "./portrait";

const SLOT_NAMES = ["위", "가운데", "아래"];

export function showFormation(onChange: () => void) {
  const panel = el("div", "card panel");
  panel.append(el("h2", "", "편성"), el("p", "panel-note", "전투에는 3명이 나간다 (명장·용장·무장 누구나). 근거리 장수는 마주 선 칸의 적을 친다."));
  const slots = el("div", "slots");
  const list = el("div", "rows");
  panel.append(slots, el("h3", "", "데리고 있는 장수"), list);

  const update = (next = getState()) => { setState(next); onChange(); draw(); };

  const draw = () => {
    const s = getState();
    slots.replaceChildren();
    for (let i = 0; i < FORMATION_SIZE; i++) {
      const id = s.formation[i];
      const slot = el("button", id ? "slot" : "slot empty");
      slot.type = "button";
      slot.append(id ? portrait(id) : el("span", "portrait blank", "+"), el("b", "", id ? OFFICERS[id].name : "빈 칸"), el("small", "", SLOT_NAMES[i] ?? ""));
      slot.addEventListener("click", () => { if (id) update(clearSlot(getState(), i)); });
      slots.append(slot);
    }
    list.replaceChildren();
    for (const id of s.owned) {
      const inSlot = s.formation.includes(id);
      const row = el("button", inSlot ? "row row-pick picked" : "row row-pick");
      row.type = "button";
      const text = el("span", "row-text");
      text.append(el("b", "", OFFICERS[id].name), el("small", "", inSlot ? "출전 중 · 누르면 뺀다" : "누르면 넣는다"));
      row.append(portrait(id), text);
      row.addEventListener("click", () => update(toggleFormation(getState(), id)));
      list.append(row);
    }
  };
  draw();
  openPopup(panel);
}
