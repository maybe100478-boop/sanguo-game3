import Phaser from "phaser";
import { FONT, SCREEN } from "../data/screen";
import { newSeed } from "../rules/random";
import { unlockAudio } from "../sound";
import { makeButton } from "./button";

/** 시작 화면: 제목 「천하통일」과 "시작" 버튼만 있다 */
export class TitleScene extends Phaser.Scene {
  constructor() { super("title"); }

  create() {
    const { width, height } = SCREEN;
    const cx = width / 2;

    this.add.text(cx, height * 0.3, "천하통일", {
      fontFamily: FONT, fontSize: "120px", color: "#f3d98f", stroke: "#6b2416", strokeThickness: 8
    }).setOrigin(0.5);

    // 버튼은 엄지가 닿는 아래쪽에. 지금은 임시로 신야 공략전에 바로 들어간다.
    makeButton(this, cx, height * 0.8, 480, 110, "시작", () => {
      unlockAudio();
      this.scene.start("battle", { seed: newSeed() });
    }, 52);
  }
}
