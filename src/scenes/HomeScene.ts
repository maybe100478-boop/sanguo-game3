import Phaser from "phaser";
import { ACTION, RESOURCE_IDS, RESOURCES } from "../data/economy";
import { CASTLES, SQUADS, type CastleId, type CastleInfo } from "../data/home";
import { OFFICERS } from "../data/officers";
import { FONT, FONT_PLAIN, SCREEN } from "../data/screen";
import { dateOf } from "../rules/economy";
import { canAttack, castleLimit, fameForNext, needsFirstBuild, nextTarget, openSquads, sortie, sortieTeams, squadTeam, troops } from "../rules/game";
import { newSeed } from "../rules/random";
import { unlockAudio } from "../sound";
import { getState, setState } from "../store";
import { showBuildings } from "../ui/buildings";
import { showFormation } from "../ui/formation";
import { closePopup } from "../ui/popup";
import { showTavern } from "../ui/tavern";
import { askEndTurn } from "../ui/turn";
import { makeButton, type Button } from "./button";

/** 본거지 레벨마다 한 줄 설명 (외형 변화는 도트 그림이 오면 그림으로) */
const LOOKS = ["", "허름한 주막 터. 여기서 천하를 노린다.", "천막 옆에 목책이 섰다.", "흙벽과 망루를 갖춘 본거지."];
const AP_W = 560;

/** 본거지 (임시 화면): 날짜·행동력, 자원, 내정, 주점, 편성, 출진, 턴 종료. 건물 도트 그림이 오면 이 화면을 바꾼다 */
export class HomeScene extends Phaser.Scene {
  private title!: Phaser.GameObjects.Text;
  private date!: Phaser.GameObjects.Text;
  private look!: Phaser.GameObjects.Text;
  private apBar!: Phaser.GameObjects.Rectangle;
  private apText!: Phaser.GameObjects.Text;
  private resText: Phaser.GameObjects.Text[] = [];
  private status!: Phaser.GameObjects.Text;
  private team!: Phaser.GameObjects.Text;
  private notice!: Phaser.GameObjects.Text;
  private tutorial!: Phaser.GameObjects.Text;
  private sortieBtn: Button | null = null;

  constructor() { super("home"); }

  create() {
    const { width } = SCREEN;
    const cx = width / 2;
    this.sortieBtn = null;
    this.resText = [];
    this.date = this.add.text(cx, 42, "", { fontFamily: FONT, fontSize: "30px", color: "#c9b994" }).setOrigin(0.5);
    this.title = this.add.text(cx, 104, "", { fontFamily: FONT, fontSize: "64px", color: "#f3d98f", stroke: "#6b2416", strokeThickness: 6 }).setOrigin(0.5);
    this.look = this.add.text(cx, 168, "", { fontFamily: FONT, fontSize: "26px", color: "#c9b994" }).setOrigin(0.5);

    // 행동력 막대
    this.add.rectangle(cx - AP_W / 2, 214, AP_W, 30, 0x120f0b).setOrigin(0, 0.5).setStrokeStyle(2, 0x4a3b28);
    this.apBar = this.add.rectangle(cx - AP_W / 2 + 2, 214, AP_W - 4, 24, 0xd9a03a).setOrigin(0, 0.5);
    this.apText = this.add.text(cx, 214, "", { fontFamily: FONT_PLAIN, fontSize: "20px", color: "#ffffff", stroke: "#000000", strokeThickness: 4 }).setOrigin(0.5);

    // 자원 4칸
    this.add.rectangle(cx, 342, 660, 192, 0x120f0b, 0.85).setStrokeStyle(2, 0x4a3b28);
    RESOURCE_IDS.forEach((k, i) => {
      const x = cx - 247 + i * 165;
      this.add.text(x, 280, RESOURCES[k].mark, { fontFamily: FONT, fontSize: "32px", color: "#d9b048" }).setOrigin(0.5);
      this.resText.push(this.add.text(x, 322, "", { fontFamily: FONT_PLAIN, fontSize: "32px", color: "#f1e4c8" }).setOrigin(0.5));
      this.add.text(x, 358, RESOURCES[k].name, { fontFamily: FONT_PLAIN, fontSize: "20px", color: "#8a7c66" }).setOrigin(0.5);
    });
    this.status = this.add.text(cx, 400, "", { fontFamily: FONT_PLAIN, fontSize: "23px", color: "#c9b994" }).setOrigin(0.5);
    this.team = this.add.text(cx, 482, "", { fontFamily: FONT_PLAIN, fontSize: "23px", color: "#c9b994", align: "center", lineSpacing: 4 }).setOrigin(0.5);

    const refresh = () => this.refresh();
    makeButton(this, cx, 572, 480, 96, "내정 · 건물", () => { unlockAudio(); showBuildings(refresh); }, 38);
    this.tutorial = this.add.text(cx + 220, 534, "튜토리얼", {
      fontFamily: FONT_PLAIN, fontSize: "20px", color: "#1b1712", backgroundColor: "#f3d98f", padding: { x: 10, y: 4 }
    }).setOrigin(0.5).setDepth(2);
    makeButton(this, cx, 682, 480, 96, "주점 · 장수 뽑기", () => { unlockAudio(); showTavern(refresh); }, 38);
    makeButton(this, cx, 792, 480, 96, "편성", () => { unlockAudio(); showFormation(refresh); }, 38);
    this.notice = this.add.text(cx, 1010, "", {
      fontFamily: FONT_PLAIN, fontSize: "24px", color: "#e0b84a", align: "center", lineSpacing: 6, wordWrap: { width: 640, useAdvancedWrap: true }
    }).setOrigin(0.5);
    makeButton(this, 200, 1190, 260, 84, "처음으로", () => this.scene.start("title"), 30);
    makeButton(this, 520, 1190, 300, 84, "턴 종료 ▶", () => { unlockAudio(); askEndTurn("남은 행동력은 다음 달로 넘어가지 않는다.", refresh); }, 34);

    this.events.once("shutdown", () => closePopup());
    this.refresh();
  }

  /** 글자와 출진 버튼을 다시 그린다 (창에서 바뀔 때마다) */
  private refresh() {
    const s = getState();
    const cx = SCREEN.width / 2;
    this.date.setText(dateOf(s.turn).text);
    this.title.setText(`본거지 ${s.home}레벨`);
    this.look.setText(LOOKS[s.home] ?? "");
    this.apBar.width = (AP_W - 4) * (s.ap / ACTION.max);
    this.apText.setText(`행동력 ${s.ap} / ${ACTION.max}`);
    RESOURCE_IDS.forEach((k, i) => this.resText[i].setText(String(s.res[k])));
    const castles = s.captured.map(c => CASTLES[c].name).join(", ") || "없음";
    this.status.setText(`명성 ${s.fame}  ·  금화 ${s.gold}  ·  부대 ${troops(s)}  ·  점령 ${castles}`);
    // 부대별 출전 장수 (본대는 열렸을 때만)
    const line = (q: number) => `${SQUADS[q]}: ${squadTeam(s, q).map(id => OFFICERS[id].name).join(" · ") || "없음"}`;
    this.team.setText(Array.from({ length: openSquads(s) }, (_, q) => line(q)).join("\n"));
    this.tutorial.setVisible(needsFirstBuild(s));

    this.sortieBtn?.destroy();
    this.sortieBtn = null;
    // 다음 공략 목표 (신야 → 양양 → …)
    const castle = nextTarget(s);
    if (!castle) { this.notice.setText("지금 있는 성을 모두 점령했다! 다음 성은 준비 중…"); return; }
    const check = canAttack(s, castle);
    const info: CastleInfo = CASTLES[castle];
    const needs = info.needs ? `${CASTLES[info.needs.base as CastleId].name} 관청 ${info.needs.office}레벨` : "";
    const messages: Record<typeof check, string> = {
      ok: squadTeam(s, 1).length === 0 ? "본대가 비어 있다. 「편성」에서 본대에도 장수를 넣자." : "",
      ap: "행동력이 모자라 출진할 수 없다. 턴을 넘기자.",
      troops: `${info.name}을 공략하려면 부대가 ${info.troops}개 필요하다 (지금 ${troops(s)}개).\n` +
        (troops(s) < 2 ? "본거지를 3레벨까지 올리면 부대가 2개가 된다." : "성을 점령할 때마다 부대가 1개씩 는다."),
      base: `${info.name}을 공략하려면 ${needs}이 필요하다.\n「내정」에서 성을 키우자.`,
      fame: `성을 ${castleLimit(s.fame) + 1}개 가지려면 명성 ${fameForNext(s)}이 필요하다 (지금 ${s.fame}).`,
      locked: "",
      taken: ""
    };
    this.notice.setText(needsFirstBuild(s) ? "먼저 「내정 · 건물」에서 자원지에 건물을 지어 보자.\n처음 짓기는 무료다." : messages[check]);
    if (check === "ok" || check === "ap") {
      this.sortieBtn = makeButton(this, cx, 902, 480, 100, `출진 · ${info.title}`, () => {
        unlockAudio();
        const now = getState();
        if (canAttack(now, castle) === "ap") { askEndTurn("행동력이 모자라 출진할 수 없다.", () => this.refresh()); return; }
        if (!sortieTeams(now).length) { this.notice.setText("편성에 장수를 넣어야 출진할 수 있다."); return; }
        const next = sortie(now, castle);
        if (next === now) return;
        setState(next);
        closePopup();
        this.scene.start("battle", { seed: newSeed(), teams: sortieTeams(next), castle });
      }, 38);
    }
  }
}
