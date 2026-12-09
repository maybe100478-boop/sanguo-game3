import Phaser from "phaser";
import { FONT } from "../data/screen";

export type Button = { box: Phaser.GameObjects.Rectangle; label: Phaser.GameObjects.Text; destroy(): void };

/** 네모 버튼 하나 (임시 모양) */
export function makeButton(scene: Phaser.Scene, x: number, y: number, w: number, h: number, text: string, onClick: () => void, size = 36): Button {
  const box = scene.add.rectangle(x, y, w, h, 0x5a2a1a).setStrokeStyle(4, 0xc99a4a);
  const label = scene.add.text(x, y, text, { fontFamily: FONT, fontSize: `${size}px`, color: "#f1e4c8" }).setOrigin(0.5);
  box.setInteractive({ useHandCursor: true })
    .on("pointerover", () => box.setFillStyle(0x7a3a22))
    .on("pointerout", () => box.setFillStyle(0x5a2a1a))
    .on("pointerup", onClick);
  return { box, label, destroy() { box.destroy(); label.destroy(); } };
}
