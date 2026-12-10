// 장수 카드 모양 상세 창: 이름, 능력치 5개, 공격 유형, 스킬
import { loadCardArt } from "../cardArt";
import { ATTACK_TYPES, STAT_NAMES } from "../data/battle";
import { FACTIONS } from "../data/factions";
import { GRADES } from "../data/grades";
import { OFFICERS, type StatKey } from "../data/officers";
import type { Unit } from "../rules/battle";
import { stat } from "../rules/battle";
import { el, openPopup } from "./popup";

const hex = (n: number) => `#${n.toString(16).padStart(6, "0")}`;

/** 전투 중 장수(보정치 포함) 또는 장수 id. onClose 가 있으면 닫을 때 그 창으로 돌아간다 */
export function showOfficerCard(who: Unit | string, onClose?: () => void) {
  const unit: Pick<Unit, "officer" | "bonus"> = typeof who === "string" ? { officer: OFFICERS[who], bonus: {} } : who;
  const o = unit.officer;
  const grade = GRADES[o.grade];
  const card = el("div", "card");
  card.style.setProperty("--faction", hex(FACTIONS[o.faction].color));
  card.style.setProperty("--frame", grade.frame);
  card.style.setProperty("--frame-dark", grade.frameDark);
  card.style.setProperty("--grade-text", grade.text);

  // 세로 3:4 일러스트 + 등급 테두리. 일러스트가 아직 없으면 빈 그림자 틀
  const art = el("div", "card-art");
  art.append(el("span", "card-art-name", o.name));
  void loadCardArt(o.id).then(img => {
    if (!img) return;
    const shown = el("img");
    shown.alt = o.name;
    shown.src = img.src;
    art.classList.add("has-art");
    art.prepend(shown);
  });

  const head = el("div", "card-head");
  head.append(el("span", "grade", grade.name), el("h2", "", o.name), el("span", "faction", FACTIONS[o.faction].name));

  const stats = el("div", "card-stats");
  for (const key of Object.keys(STAT_NAMES) as StatKey[]) {
    const value = stat(unit, key);
    const extra = unit.bonus[key] ?? 0;
    const row = el("div", "card-stat");
    const track = el("span", "track");
    const fill = el("i");
    fill.style.width = `${Math.min(100, value)}%`;
    track.append(fill);
    row.append(el("span", "label", STAT_NAMES[key]), track, el("b", "num", extra ? `${value} (+${extra})` : String(value)));
    stats.append(row);
  }

  const type = ATTACK_TYPES[o.attack];
  const attack = el("p", "card-line");
  attack.append(el("b", "", `공격 · ${type.name}`), el("span", "", ` ${type.aim}을 노린다`));

  const skill = el("div", "card-skill");
  skill.append(
    el("b", "", `스킬 · ${o.skill.name}`),
    el("span", "chance", `발동 ${Math.round(o.skill.chance * 100)}%`),
    el("p", "", o.skill.desc),
    el("p", "quote", `"${o.skill.line}"`)
  );

  card.append(art, head, stats, attack, skill);
  openPopup(card, onClose);
}
