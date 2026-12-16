import Phaser from "phaser";
import { CHAPTERS, type CastleId } from "../data/home";
import { FONT, FONT_PLAIN, SCREEN } from "../data/screen";
import { dateOf } from "../rules/economy";
import { chapterEndingAt, troops } from "../rules/game";
import { playOutcome, unlockAudio } from "../sound";
import { getState } from "../store";
import { makeButton } from "./button";

/** 장 엔딩: 마지막 성을 점령하면 나온다. 걸린 달 수·장수·명성을 보여 주고, 계속 키우거나 처음으로 */
export class EndingScene extends Phaser.Scene {
  private castle: CastleId | null = null;

  constructor() { super("ending"); }

  init(data: { castle?: CastleId }) { this.castle = data.castle ?? null; }

  create() {
    const { width, height } = SCREEN;
    const cx = width / 2;
    const chapter = (this.castle && chapterEndingAt(this.castle)) || CHAPTERS[0];
    const s = getState();
    playOutcome("win");

    // 어둠 속에서 붉은 해가 떠오른다
    this.add.rectangle(cx, height / 2, width, height, 0x120f0b);
    const sun = this.add.circle(cx, 560, 190, 0xa8382a, 0.9).setAlpha(0);
    this.tweens.add({ targets: sun, alpha: 1, y: 480, duration: 1600, ease: "Sine.easeOut" });
    for (let i = 0; i < 5; i++) {
      const hill = this.add.ellipse(80 + i * 150, 690 + (i % 2) * 20, 420, 200, i % 2 ? 0x1f1812 : 0x2a2018);
      hill.setAlpha(0);
      this.tweens.add({ targets: hill, alpha: 1, delay: 300 + i * 120, duration: 800 });
    }

    const lines: Phaser.GameObjects.Text[] = [];
    const add = (y: number, text: string, size: number, color: string, font = FONT) => {
      const t = this.add.text(cx, y, text, {
        fontFamily: font, fontSize: `${size}px`, color, align: "center", stroke: "#000000", strokeThickness: size > 40 ? 8 : 0,
        wordWrap: { width: width - 100, useAdvancedWrap: true }, lineSpacing: 8
      }).setOrigin(0.5).setAlpha(0);
      lines.push(t);
      return t;
    };
    add(170, "— 완 —", 40, "#c9b994");
    add(260, chapter.title, 72, "#f3d98f");
    add(800, chapter.text, 30, "#f1e4c8");
    add(930, `${dateOf(0).text}에 거병해 ${dateOf(s.turn).text}까지 · ${s.turn + 1}개월`, 26, "#c9b994", FONT_PLAIN);
    add(980, `모은 장수 ${s.owned.length}명 · 명성 ${s.fame} · 부대 ${troops(s)} · 점령 ${s.captured.length}성`, 26, "#c9b994", FONT_PLAIN);
    add(1040, "다음 장은 준비 중…", 26, "#8a7c66", FONT_PLAIN);
    lines.forEach((t, i) => this.tweens.add({ targets: t, alpha: 1, delay: 700 + i * 450, duration: 600 }));

    this.time.delayedCall(700 + lines.length * 450, () => {
      makeButton(this, 200, 1180, 300, 92, "계속 키우기", () => { unlockAudio(); this.scene.start("home"); }, 32);
      makeButton(this, 520, 1180, 260, 92, "처음으로", () => this.scene.start("title"), 32);
    });
  }
}
