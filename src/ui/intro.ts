// 새 게임 첫 이야기 창: 짧은 이야기 + 게임 방법 세 줄
import { el, openPopup } from "./popup";

export function showIntro() {
  const box = el("div", "card panel intro");
  box.append(
    el("p", "intro-year", "190년"),
    el("h2", "", "천하가 어지럽다"),
    el("p", "", "황실은 힘을 잃고, 군웅이 저마다 깃발을 들었다. 그대는 작은 주막 터에서 뜻을 같이할 이들과 거병한다."),
    el("p", "", "목표는 형주. 신야, 양양, 강릉을 차례로 손에 넣어라.")
  );
  const tips = el("ol", "intro-tips");
  for (const t of [
    "건물을 눌러 짓고 올린다. 자원지는 매달 자원을 낸다.",
    "할 일을 하면 행동력이 줄고, 「턴 종료」로 한 달을 보내면 다시 찬다.",
    "주점에서 장수를 뽑고, 병영에서 편성해 성을 공략한다."
  ]) tips.append(el("li", "", t));
  box.append(tips, el("p", "panel-note", "마을 위 「목표」 띠와 화살표가 다음 할 일을 알려 준다."));
  openPopup(box, () => {});
  box.querySelector(".popup-close")!.textContent = "거병한다!";
}
