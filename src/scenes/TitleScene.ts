import Phaser from "phaser";
import { SCREEN } from "../data/screen";

/** 시작 화면: 제목 「천하통일」과 "시작" 버튼만 있다 */
export class TitleScene extends Phaser.Scene {
  constructor() { super("title"); }

  create() {
    const { width, height } = SCREEN;
    const cx = width / 2;

    this.add.text(cx, height * 0.3, "천하통일", {
      fontFamily: '"Noto Serif KR", "Nanum Myeongjo", "Batang", serif',
      fontSize: "120px",
      color: "#f3d98f",
      stroke: "#6b2416",
      strokeThickness: 8
    }).setOrigin(0.5);

    // 버튼은 엄지가 닿는 아래쪽에
    const button = this.add.container(cx, height * 0.8);
    const box = this.add.rectangle(0, 0, 480, 110, 0x5a2a1a).setStrokeStyle(4, 0xc99a4a);
    const label = this.add.text(0, 0, "시작", {
      fontFamily: '"Noto Serif KR", "Nanum Myeongjo", "Batang", serif',
      fontSize: "52px",
      color: "#f1e4c8"
    }).setOrigin(0.5);
    button.add([box, label]);

    box.setInteractive({ useHandCursor: true })
      .on("pointerover", () => box.setFillStyle(0x7a3a22))
      .on("pointerout", () => box.setFillStyle(0x5a2a1a))
      .on("pointerdown", () => {
        // 다음 단계에서 거병 흐름으로 이어진다. 지금은 눌린 것만 알린다.
        label.setText("준비 중…");
        this.game.events.emit("start");
      });
  }
}
