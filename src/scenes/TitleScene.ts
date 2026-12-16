import Phaser from "phaser";
import { FONT, FONT_PLAIN, GAME_VERSION, SCREEN } from "../data/screen";
import { unlockAudio } from "../sound";
import { hasSave, startNewGame } from "../store";
import { makeButton, onTap } from "./button";

/** 시작 화면: 제목 「천하통일」. 저장이 있으면 이어하기 / 새로 시작 */
export class TitleScene extends Phaser.Scene {
  constructor() { super("title"); }

  preload() {
    // 앱 아이콘(천하통일 도장)을 시작 화면에도 쓴다
    if (!this.textures.exists("seal")) this.load.image("seal", "icons/icon-512.png");
  }

  create() {
    const { width, height } = SCREEN;
    const cx = width / 2;

    if (this.textures.exists("seal")) {
      const seal = this.add.image(cx, height * 0.27, "seal").setDisplaySize(300, 300);
      seal.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
      this.tweens.add({ targets: seal, scale: { from: seal.scale * 1.15, to: seal.scale }, alpha: { from: 0, to: 1 }, duration: 600, ease: "Back.easeOut" });
    }
    this.add.text(cx, height * 0.46, "천하통일", {
      fontFamily: FONT, fontSize: "120px", color: "#f3d98f", stroke: "#6b2416", strokeThickness: 8
    }).setOrigin(0.5);

    // 맨 아래: 판 번호 · 개인정보처리방침 (스토어에 내려면 게임 안에서도 볼 수 있게)
    this.add.text(24, height - 24, `v${GAME_VERSION}`, { fontFamily: FONT_PLAIN, fontSize: "20px", color: "#6f6250" }).setOrigin(0, 1);
    const privacy = this.add.text(width - 24, height - 24, "개인정보처리방침", { fontFamily: FONT_PLAIN, fontSize: "20px", color: "#8a7c66" }).setOrigin(1, 1);
    onTap(privacy, () => { window.open("privacy.html", "_blank", "noopener"); });

    // 버튼은 엄지가 닿는 아래쪽에
    if (!hasSave()) {
      makeButton(this, cx, height * 0.8, 480, 110, "시작", () => {
        unlockAudio();
        startNewGame();
        this.scene.start("home", { intro: true });
      }, 52);
      return;
    }
    makeButton(this, cx, height * 0.74, 480, 110, "이어하기", () => {
      unlockAudio();
      this.scene.start("home");
    }, 52);
    let armed = false;
    const fresh = makeButton(this, cx, height * 0.86, 360, 90, "새로 시작", () => {
      // 저장이 지워지므로 한 번 더 누르게 한다
      if (!armed) { armed = true; fresh.label.setText("한 번 더 누르면 처음부터"); fresh.label.setFontSize(28); return; }
      unlockAudio();
      startNewGame();
      this.scene.start("home", { intro: true });
    }, 34);
    this.add.text(cx, height * 0.93, "새로 시작하면 저장이 지워진다", { fontFamily: FONT_PLAIN, fontSize: "22px", color: "#6f6250" }).setOrigin(0.5);
  }
}
