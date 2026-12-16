// 처음 하는 사람 안내 (순수 규칙): 지금 상태에서 "다음에 할 일" 하나와 가리킬 곳을 고른다.
// 위에서부터 보고 처음 걸리는 것을 보여 준다. 1장을 끝낼 때까지 한 단계씩 이끈다.
import { HOME, OFFICE, SITE, SITE_IDS, type SiteId } from "../data/economy";
import { CASTLES, TAVERN, type CastleId, type CastleInfo } from "../data/home";
import { baseOf, canAttack, canUpgradeSite, nextTarget, openSquads, squadTeam, type GameState } from "./game";

/** 화살표가 가리킬 곳: 마을 건물, 아래 버튼, 위 거점 탭. null 이면 화살표 없음 */
export type GuideTarget = SiteId | "office" | "tavern" | "barracks" | "endTurn" | "sortie" | "tabs" | null;

export type Guide = { text: string; target: GuideTarget };

export function nextGuide(s: GameState): Guide | null {
  const home = baseOf(s, "home");
  // 1) 빈 땅에 건물 짓기 (튜토리얼, 무료)
  const empty = SITE_IDS.find(id => home.sites[id] === 0);
  if (empty) return { text: "빈 땅을 눌러 건물을 지어 보자 (처음 짓기는 무료)", target: empty };
  // 2) 첫 턴 넘기기
  if (s.turn === 0) return { text: "「턴 종료」를 눌러 한 달을 보내자. 자원지에서 자원이 들어온다", target: "endTurn" };
  // 3) 첫 장수 뽑기 (처음 받은 금화로)
  if (s.owned.length <= 1 && s.gold >= TAVERN.drawCost) return { text: "주점을 눌러 함께 싸울 장수를 뽑자", target: "tavern" };
  // 4) 본거지 자원지 3레벨까지 (올릴 수 있는 곳이 있으면 거기, 없으면 턴 넘기기)
  const low = SITE_IDS.filter(id => home.sites[id] < SITE.maxLevel);
  if (low.length) {
    const ready = low.find(id => canUpgradeSite(s, id) === "ok");
    return ready
      ? { text: "자원이 모였다. 자원지를 눌러 레벨을 올리자 (3레벨까지)", target: ready }
      : { text: "자원을 모아 자원지를 3레벨까지 올리자. 모자라면 턴을 넘기자", target: "endTurn" };
  }
  // 5) 관청 3레벨, 6) 본거지 3레벨 (둘 다 관청을 눌러서)
  if (home.office < OFFICE.maxLevel) return { text: "관청을 눌러 3레벨까지 올리자", target: "office" };
  if (s.home < HOME.maxLevel) return { text: "관청을 눌러 본거지 레벨을 올리자. 3레벨이면 부대가 2개", target: "office" };
  // 7) 본대 편성
  if (openSquads(s) >= 2 && squadTeam(s, 1).length === 0) return { text: "병영을 눌러 본대에도 장수를 넣자", target: "barracks" };
  // 8) 다음 성 공략
  const castle = nextTarget(s);
  if (!castle) return null; // 1장 끝
  const info: CastleInfo = CASTLES[castle];
  switch (canAttack(s, castle)) {
    case "ok": return { text: `준비가 됐다. ${info.name}으로 출진하자!`, target: "sortie" };
    case "ap": return { text: "행동력이 모자란다. 턴을 넘기고 출진하자", target: "endTurn" };
    case "base": return { text: `${CASTLES[info.needs!.base as CastleId].name} 관청을 ${info.needs!.office}레벨로. 위의 탭에서 성을 고르자`, target: "tabs" };
    case "troops": return { text: `${info.name}을 치려면 부대가 ${info.troops}개 필요하다`, target: null };
    case "fame": return { text: "명성이 모자란다. 성과 본거지를 키우자", target: null };
    default: return null;
  }
}
