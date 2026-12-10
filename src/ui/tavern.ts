// 주점 창: 와 있는 장수를 식량으로 등용한다.
import { TAVERN } from "../data/home";
import { GRADES } from "../data/grades";
import { OFFICERS } from "../data/officers";
import { ATTACK_TYPES } from "../data/battle";
import { canRecruit, recruit, recruitCost } from "../rules/game";
import { playRecruit } from "../sound";
import { getState, setState } from "../store";
import { showOfficerCard } from "./officerCard";
import { el, openPopup } from "./popup";
import { portrait } from "./portrait";

const REASON = { ok: "", owned: "등용함", food: "식량 부족", absent: "" } as const;

export function showTavern(onChange: () => void) {
  const panel = el("div", "card panel");
  const head = el("div", "panel-head");
  head.append(el("h2", "", "주점"), el("span", "food", ""));
  panel.append(head, el("p", "panel-note", "술잔을 기울이는 인재들이 있다. 명장 100 · 용장 60 · 무장 40 식량으로 등용한다."));
  const list = el("div", "rows");
  panel.append(list);

  const draw = () => {
    const s = getState();
    head.querySelector(".food")!.textContent = `식량 ${s.res.food}`;
    list.replaceChildren();
    for (const id of TAVERN.guests) {
      const o = OFFICERS[id];
      const check = canRecruit(s, id);
      const row = el("div", "row");
      const info = el("button", "row-info");
      info.type = "button";
      info.append(portrait(id), el("span", "row-text"));
      const text = info.querySelector(".row-text")!;
      text.append(el("b", "", o.name), el("small", "", `${GRADES[o.grade].name} · ${ATTACK_TYPES[o.attack].name} · ${o.skill.name}`));
      info.addEventListener("click", () => showOfficerCard(id, () => showTavern(onChange)));
      const btn = el("button", "row-btn", check === "ok" ? `등용 ${recruitCost(id)}` : REASON[check]);
      btn.type = "button";
      btn.disabled = check !== "ok";
      btn.addEventListener("click", () => {
        setState(recruit(getState(), id));
        playRecruit();
        onChange();
        draw();
      });
      row.append(info, btn);
      list.append(row);
    }
  };
  draw();
  openPopup(panel);
}
