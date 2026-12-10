import Phaser from "phaser";
import { BUILDING_IDS, RESOURCE_IDS, RESOURCES } from "../data/economy";
import { CASTLES } from "../data/home";
import { OFFICERS } from "../data/officers";
import { FONT, FONT_PLAIN, SCREEN } from "../data/screen";
import { capOf, pending } from "../rules/economy";
import { canTakeMoreCastles, castleLimit, fameForNext, homeLevelOf, sortieTeam, troops } from "../rules/game";
import { newSeed } from "../rules/random";
import { unlockAudio } from "../sound";
import { getState } from "../store";
import { showBuildings } from "../ui/buildings";
import { showFormation } from "../ui/formation";
import { closePopup } from "../ui/popup";
import { showTavern } from "../ui/tavern";
import { makeButton, type Button } from "./button";

/** 본거지 레벨마다 한 줄 설명 (외형 변화는 도트 그림이 오면 그림으로) */
const LOOKS = ["", "허름한 주막 터. 여기서 천하를 노린다.", "천막 옆에 목책이 섰다.", "흙벽이 둘러졌다.", "망루가 올라갔다.", "성벽과 누각을 갖춘 큰 성."];

/** 본거지 (임시 화면): 자원, 건물, 주점, 편성, 출진. 건물 도트 그림이 오면 이 화면을 바꾼다 */
export class HomeScene extends Phaser.Scene {
  private title!: Phaser.GameObjects.Text;
  private look!: Phaser.GameObjects.Text;
  private resText: Phaser.GameObjects.Text[] = [];
  private status!: Phaser.GameObjects.Text;
  private team!: Phaser.GameObjects.Text;
  private notice!: Phaser.GameObjects.Text;
  private ready!: Phaser.GameObjects.Text;
  private sortie: Button | null = null;

  constructor() { super("home"); }

  create() {
    const { width } = SCREEN;
    const cx = width / 2;
    this.sortie = null;
    this.resText = [];
    this.title = this.add.text(cx, 100, "", { fontFamily: FONT, fontSize: "68px", color: "#f3d98f", stroke: "#6b2416", strokeThickness: 6 }).setOrigin(0.5);
    this.look = this.add.text(cx, 172, "", { fontFamily: FONT, fontSize: "28px", color: "#c9b994" }).setOrigin(0.5);

    // 자원 4칸
    this.add.rectangle(cx, 320, 660, 220, 0x120f0b, 0.85).setStrokeStyle(2, 0x4a3b28);
    RESOURCE_IDS.forEach((k, i) => {
      const x = cx - 247 + i * 165;
      this.add.text(x, 250, RESOURCES[k].mark, { fontFamily: FONT, fontSize: "34px", color: "#d9b048" }).setOrigin(0.5);
      this.resText.push(this.add.text(x, 296, "", { fontFamily: FONT_PLAIN, fontSize: "32px", color: "#f1e4c8" }).setOrigin(0.5));
      this.add.text(x, 334, RESOURCES[k].name, { fontFamily: FONT_PLAIN, fontSize: "20px", color: "#8a7c66" }).setOrigin(0.5);
    });
    this.status = this.add.text(cx, 378, "", { fontFamily: FONT_PLAIN, fontSize: "24px", color: "#c9b994" }).setOrigin(0.5);
    this.team = this.add.text(cx, 470, "", {
      fontFamily: FONT_PLAIN, fontSize: "26px", color: "#c9b994", align: "center", wordWrap: { width: 620, useAdvancedWrap: true }
    }).setOrigin(0.5);

    const refresh = () => this.refresh();
    makeButton(this, cx, 580, 480, 104, "건물 · 자원", () => { unlockAudio(); showBuildings(refresh); }, 40);
    this.ready = this.add.text(cx + 210, 545, "", {
      fontFamily: FONT_PLAIN, fontSize: "22px", color: "#1b1712", backgroundColor: "#f3d98f", padding: { x: 10, y: 4 }
    }).setOrigin(0.5).setDepth(2);
    makeButton(this, cx, 704, 480, 104, "주점 · 장수 뽑기", () => { unlockAudio(); showTavern(refresh); }, 40);
    makeButton(this, cx, 828, 480, 104, "편성", () => { unlockAudio(); showFormation(refresh); }, 40);
    this.notice = this.add.text(cx, 1070, "", {
      fontFamily: FONT_PLAIN, fontSize: "26px", color: "#e0b84a", align: "center", lineSpacing: 6, wordWrap: { width: 620, useAdvancedWrap: true }
    }).setOrigin(0.5);
    makeButton(this, cx, 1190, 300, 80, "처음으로", () => this.scene.start("title"), 30);

    this.events.once("shutdown", () => closePopup());
    // 자원이 쌓이는 걸 알리려고 1초마다 다시 본다
    this.time.addEvent({ delay: 1000, loop: true, callback: () => this.refreshLive() });
    this.refresh();
  }

  /** 자원 숫자와 "거둘 것 있음" 표시 */
  private refreshLive() {
    const s = getState();
    RESOURCE_IDS.forEach((k, i) => this.resText[i].setText(String(s.res[k])));
    const now = Date.now();
    // 창고가 4분의 1 넘게 찬 건물이 있으면 알려 준다 (1~2개 쌓였다고 매번 띄우지 않게)
    const ready = BUILDING_IDS.some(id => pending(id, s.buildings[id], now) >= capOf(id, s.buildings[id].level) / 4);
    this.ready.setText("거둘 것 있음").setVisible(ready);
  }

  /** 글자와 출진 버튼을 다시 그린다 (창에서 바뀔 때마다) */
  private refresh() {
    const s = getState();
    const level = homeLevelOf(s);
    this.title.setText(`본거지 ${level}레벨`);
    this.look.setText(LOOKS[level] ?? "");
    const castles = s.captured.map(c => CASTLES[c].name).join(", ") || "없음";
    this.status.setText(`명성 ${s.fame}  ·  금화 ${s.gold}  ·  부대 ${troops(s)}  ·  점령 ${castles}`);
    const names = s.formation.map(id => (id ? OFFICERS[id].name : "—"));
    this.team.setText(`출전 장수: ${names.join(" · ")}`);
    this.refreshLive();

    this.sortie?.destroy();
    this.notice.setText("");
    const cx = SCREEN.width / 2;
    if (s.captured.includes("sinya")) {
      // 다음 성은 아직 없다. 명성이 모자라면 그것부터 알려 준다
      const need = fameForNext(s);
      this.notice.setText(canTakeMoreCastles(s) || need === null
        ? "신야를 점령했다! 다음 성은 준비 중…"
        : `신야를 점령했다!
성을 ${castleLimit(s.fame) + 1}개 가지려면 명성 ${need}이 필요하다 (지금 ${s.fame}).`);
      this.sortie = null;
      return;
    }
    if (!canTakeMoreCastles(s)) {
      this.notice.setText(`명성이 모자라 더 공략할 수 없다. 명성 ${fameForNext(s)} 필요 (지금 ${s.fame}).`);
      this.sortie = null;
      return;
    }
    const team = sortieTeam(s);
    this.sortie = makeButton(this, cx, 962, 480, 112, `출진 · ${CASTLES.sinya.title}`, () => {
      if (!sortieTeam(getState()).length) { this.notice.setText("편성에 장수를 넣어야 출진할 수 있다."); return; }
      unlockAudio();
      closePopup();
      this.scene.start("battle", { seed: newSeed(), team: sortieTeam(getState()), castle: "sinya" });
    }, 40);
    if (team.length < 3) this.notice.setText(`지금은 ${team.length}명뿐이다. 주점에서 장수를 더 모으자.`);
  }
}
