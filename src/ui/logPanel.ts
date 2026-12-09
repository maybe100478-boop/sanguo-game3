// 전투 로그 전체 보기
import { el, openPopup } from "./popup";

export function showLog(title: string, lines: string[]) {
  const panel = el("div", "card log-panel");
  panel.append(el("h2", "", title));
  const list = el("div", "log-lines");
  for (const line of lines) list.append(el("p", line.startsWith("──") ? "round" : "", line));
  panel.append(list);
  openPopup(panel);
}
