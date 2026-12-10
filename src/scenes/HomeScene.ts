import Phaser from "phaser";
import { CASTLES } from "../data/home";
import { OFFICERS } from "../data/officers";
import { FONT, FONT_PLAIN, SCREEN } from "../data/screen";
import { sortieTeam, troops } from "../rules/game";
import { newSeed } from "../rules/random";
import { unlockAudio } from "../sound";
import { getState } from "../store";
import { showFormation } from "../ui/formation";
import { closePopup } from "../ui/popup";
import { showTavern } from "../ui/tavern";
import { makeButton, type Button } from "./button";

/** 본거지 (임시 화면): 주점, 편성, 출진. 건물 도트 그림이 오면 이 화면을 바꾼다 */
export class HomeScene extends Phaser.Scene {
  private status!: Phaser.GameObjects.Text;
  private team!: Phaser.GameObjects.Text;
  private notice!: Phaser.GameObjects.Text;
  private sortie: Button | null = null;

  constructor() { super("home"); }

  create() {
    const { width } = SCREEN;
    const cx = width / 2;
    this.sortie = null;
    this.add.text(cx, 110, "본거지", { fontFamily: FONT, fontSize: "72px", color: "#f3d98f", stroke: "#6b2416", strokeThickness: 6 }).setOrigin(0.5);
    this.add.text(cx, 190, "허름한 주막 터. 여기서 천하를 노린다.", { fontFamily: FONT, fontSize: "28px", color: "#c9b994" }).setOrigin(0.5);

    this.add.rectangle(cx, 330, 640, 180, 0x120f0b, 0.85).setStrokeStyle(2, 0x4a3b28);
    this.status = this.add.text(cx, 290, "", { fontFamily: FONT_PLAIN, fontSize: "32px", color: "#f1e4c8" }).setOrigin(0.5);
    this.team = this.add.text(cx, 360, "", {
      fontFamily: FONT_PLAIN, fontSize: "28px", color: "#c9b994", align: "center", wordWrap: { width: 600, useAdvancedWrap: true }
    }).setOrigin(0.5);

    const refresh = () => this.refresh();
    makeButton(this, cx, 540, 480, 110, "주점 · 장수 등용", () => { unlockAudio(); showTavern(refresh); }, 40);
    makeButton(this, cx, 680, 480, 110, "편성", () => { unlockAudio(); showFormation(refresh); }, 40);
    this.notice = this.add.text(cx, 950, "", { fontFamily: FONT_PLAIN, fontSize: "26px", color: "#e0b84a", align: "center" }).setOrigin(0.5);
    makeButton(this, cx, 1180, 300, 80, "처음으로", () => this.scene.start("title"), 30);

    this.events.once("shutdown", () => closePopup());
    this.refresh();
  }

  /** 상태 글자와 출진 버튼을 다시 그린다 (주점·편성 창에서 바뀔 때마다) */
  private refresh() {
    const s = getState();
    const castles = s.captured.map(c => CASTLES[c].name).join(", ") || "없음";
    this.status.setText(`식량 ${s.food}   ·   부대 ${troops(s)}   ·   점령 ${castles}`);
    const names = s.formation.map(id => (id ? OFFICERS[id].name : "—"));
    this.team.setText(`출전 장수: ${names.join(" · ")}`);

    this.sortie?.destroy();
    this.notice.setText("");
    const cx = SCREEN.width / 2;
    if (s.captured.includes("sinya")) {
      this.notice.setText("신야를 점령했다! 다음 성은 준비 중…");
      this.sortie = null;
      return;
    }
    const team = sortieTeam(s);
    this.sortie = makeButton(this, cx, 850, 480, 120, `출진 · ${CASTLES.sinya.title}`, () => {
      if (!sortieTeam(getState()).length) { this.notice.setText("편성에 장수를 넣어야 출진할 수 있다."); return; }
      unlockAudio();
      closePopup();
      this.scene.start("battle", { seed: newSeed(), team: sortieTeam(getState()), castle: "sinya" });
    }, 40);
    if (team.length < 3) this.notice.setText(`지금은 ${team.length}명뿐이다. 주점에서 장수를 더 모으자.`);
  }
}
