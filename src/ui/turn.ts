// 행동력과 턴 종료 창.
// 행동을 하려는데 행동력이 모자라거나, 행동력을 다 쓰면 「턴을 종료하시겠습니까?」를 띄운다.
import { RESOURCE_IDS, RESOURCES } from "../data/economy";
import { dateOf } from "../rules/economy";
import { endTurn, totalIncome, type Check, type GameState } from "../rules/game";
import { playCollect } from "../sound";
import { getState, setState } from "../store";
import { el, openPopup } from "./popup";

/**
 * 턴 종료를 물어본다. 예 → 한 달 지나고 결과 창. 아니오/닫기 → back (원래 창으로)
 * onChange: 상태가 바뀌었을 때 화면 새로 그리기
 */
export function askEndTurn(reason: string, onChange: () => void, back?: () => void) {
  const box = el("div", "card panel confirm");
  const s = getState();
  box.append(
    el("h2", "", "턴을 종료하시겠습니까?"),
    el("p", "panel-note", reason),
    el("p", "", `${dateOf(s.turn).text} → ${dateOf(s.turn + 1).text}. 자원지에서 자원이 들어오고 행동력이 다시 찬다.`)
  );
  const row = el("div", "draw-buttons");
  const yes = el("button", "row-btn big-btn", "턴 종료");
  yes.type = "button";
  yes.addEventListener("click", () => {
    const before = getState();
    setState(endTurn(before));
    playCollect();
    onChange();
    showTurnReport(before, back);
  });
  row.append(yes);
  box.append(row);
  openPopup(box, back ?? (() => {}));
}

function showTurnReport(before: GameState, back?: () => void) {
  const now = getState();
  const income = totalIncome(before); // 본거지 + 점령한 성
  const box = el("div", "card panel confirm");
  box.append(el("h2", "", dateOf(now.turn).text));
  const got = RESOURCE_IDS.filter(k => income[k] > 0).map(k => `${RESOURCES[k].name} +${income[k]}`);
  box.append(el("p", "", got.length ? `들어온 자원: ${got.join(" · ")}` : "자원지에 건물이 없어 들어온 자원이 없다."));
  box.append(el("p", "panel-note", "행동력이 다시 가득 찼다."));
  openPopup(box, back ?? (() => {}));
}

const REASON: Record<Exclude<Check, "ok">, string> = {
  max: "더 올릴 수 없다.",
  res: "자원이 모자란다.",
  ap: "행동력이 모자란다.",
  office: "관청을 먼저 최고 레벨로 올려야 한다."
};
export const reasonText = (c: Exclude<Check, "ok">) => REASON[c];

/**
 * 행동 하나 하기. 행동력이 모자라면 턴 종료를 묻고, 행동 뒤 행동력을 다 쓰면 또 묻는다.
 * run: 새 상태를 돌려준다. 성공했으면 true 를 돌려준다.
 */
export function doAction(check: Check, run: () => GameState, onChange: () => void, back: () => void, sound?: () => void): boolean {
  if (check === "ap") { askEndTurn("행동력이 모자라 이 일을 할 수 없다.", onChange, back); return false; }
  if (check !== "ok") return false;
  setState(run());
  sound?.();
  onChange();
  if (getState().ap <= 0) { askEndTurn("행동력을 모두 썼다.", onChange, back); return true; }
  return true;
}
