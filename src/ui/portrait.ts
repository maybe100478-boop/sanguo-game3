// HTML 창에 쓰는 작은 둥근 얼굴. 일러스트가 없으면 세력 색 동그라미에 이름 첫 글자.
import { facePortrait, loadCardArt } from "../cardArt";
import { FACTIONS } from "../data/factions";
import { GRADES } from "../data/grades";
import { OFFICERS } from "../data/officers";
import { el } from "./popup";

const hex = (n: number) => `#${n.toString(16).padStart(6, "0")}`;

export function portrait(id: string): HTMLElement {
  const o = OFFICERS[id];
  const box = el("span", "portrait", o.name.slice(0, 1));
  box.style.setProperty("--faction", hex(FACTIONS[o.faction].color));
  box.style.setProperty("--frame", GRADES[o.grade].frame);
  void loadCardArt(id).then(img => {
    if (!img) return;
    const canvas = facePortrait(id, img, 160, GRADES[o.grade].frame, hex(FACTIONS[o.faction].color));
    box.textContent = "";
    box.classList.add("has-art");
    box.append(canvas);
  });
  return box;
}
