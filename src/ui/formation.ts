// 편성 창: 부대 2개 (선봉, 본대) × 3칸. 선봉이 모두 쓰러지면 본대가 이어 싸운다.
// 부대 줄을 눌러 고르고, 장수를 누르면 고른 부대에 넣고 뺀다. 칸을 누르면 비운다.
import { FORMATION_SIZE, SQUADS } from "../data/home";
import { OFFICERS } from "../data/officers";
import { clearSlot, openSquads, squadOf, toggleFormation } from "../rules/game";
import { getState, setState } from "../store";
import { el, openPopup } from "./popup";
import { portrait } from "./portrait";

const SLOT_NAMES = ["위", "가운데", "아래"];

export function showFormation(onChange: () => void) {
  const panel = el("div", "card panel");
  panel.append(
    el("h2", "", "편성"),
    el("p", "panel-note", "선봉이 먼저 싸우고, 모두 쓰러지면 본대가 남은 적과 이어 싸운다. 부대 줄을 누르고 장수를 누르면 그 부대에 들어간다.")
  );
  const squadsBox = el("div", "squads");
  const list = el("div", "rows");
  panel.append(squadsBox, el("h3", "", "데리고 있는 장수"), list);
  let active = 0;

  const update = (next = getState()) => { setState(next); onChange(); draw(); };

  const draw = () => {
    const s = getState();
    const open = openSquads(s);
    if (active >= open) active = 0;
    squadsBox.replaceChildren();
    SQUADS.forEach((name, q) => {
      const locked = q >= open;
      const box = el("div", `squad${q === active ? " active" : ""}${locked ? " locked" : ""}`);
      const head = el("button", "squad-head");
      head.type = "button";
      head.append(el("b", "", name), el("small", "", locked ? "부대가 2개일 때 열린다 (본거지 3레벨)" : q === active ? "장수를 누르면 여기에 들어간다" : "누르면 이 부대를 고른다"));
      head.disabled = locked;
      head.addEventListener("click", () => { active = q; draw(); });
      const slots = el("div", "slots");
      for (let i = 0; i < FORMATION_SIZE; i++) {
        const id = s.squads[q][i];
        const slot = el("button", id ? "slot" : "slot empty");
        slot.type = "button";
        slot.disabled = locked;
        slot.append(id ? portrait(id) : el("span", "portrait blank", locked ? "×" : "+"), el("b", "", id ? OFFICERS[id].name : "빈 칸"), el("small", "", SLOT_NAMES[i] ?? ""));
        slot.addEventListener("click", () => { if (id) update(clearSlot(getState(), q, i)); else { active = q; draw(); } });
        slots.append(slot);
      }
      box.append(head, slots);
      squadsBox.append(box);
    });

    list.replaceChildren();
    for (const id of s.owned) {
      const q = squadOf(s, id);
      const row = el("button", q >= 0 ? "row row-pick picked" : "row row-pick");
      row.type = "button";
      const text = el("span", "row-text");
      text.append(el("b", "", OFFICERS[id].name), el("small", "", q >= 0 ? `${SQUADS[q]} · 누르면 뺀다` : `누르면 ${SQUADS[active]}에 넣는다`));
      row.append(portrait(id), text);
      row.addEventListener("click", () => update(toggleFormation(getState(), id, active)));
      list.append(row);
    }
  };
  draw();
  openPopup(panel);
}
