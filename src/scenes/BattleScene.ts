import Phaser from "phaser";
import { IMAGES, imagePath } from "../assets";
import { facePortrait, loadCardArt } from "../cardArt";
import { FACTIONS } from "../data/factions";
import { GRADES } from "../data/grades";
import { CASTLES, type CastleId } from "../data/home";
import { OFFICERS, SINYA_BATTLE } from "../data/officers";
import { BATTLE_TIMING, FONT, FONT_PLAIN, SCREEN, TILE } from "../data/screen";
import { simulateBattle, type BattleEvent, type BattleResult, type Bonus, type Unit } from "../rules/battle";
import { battleLog, eventLines, OUTCOME_TEXT, WAVE_NAMES } from "../rules/battleLog";
import { applyBattle, chapterEndingAt } from "../rules/game";
import { getState, setState } from "../store";
import { intScale } from "../rules/pixel";
import { playOutcome, unlockAudio } from "../sound";
import { closePopup } from "../ui/popup";
import { showLog } from "../ui/logPanel";
import { showOfficerCard } from "../ui/officerCard";
import { makeButton, onTap, type Button } from "./button";

const SIZE = TILE * intScale(TILE, 140); // 64 × 2 = 128
const COLUMN = { ally: 180, enemy: 540 } as const;
const ROWS = [300, 500, 700];
const LOG = { x: 30, y: 840, w: 660, h: 270 };
const BAR_W = 140;

/** 한 번 불러오기에 실패한 그림은 다시 시도하지 않는다 (파일이 아직 없음) */
const missing = new Set<string>();
let runCounter = 0;

/** 적 3명(e0~e2)의 모든 능력치에 n 을 더한다 */
const enemyBonus = (n: number): Record<string, Bonus> =>
  Object.fromEntries([0, 1, 2].map(i => [`e${i}`, { war: n, lead: n, def: n, int: n, spd: n }]));

/**
 * 전투 열기: teams = 부대별 출진 장수 id [선봉, 본대], castle = 공략할 성.
 * 선봉이 모두 쓰러지면 본대가 이어 싸운다. 둘 다 없으면 시험용 신야 공략전
 */
export type BattleData = { seed?: number; speed?: number; teams?: string[][]; castle?: CastleId };

type View = {
  unit: Unit;
  body: Phaser.GameObjects.Container;
  back: Phaser.GameObjects.Rectangle;
  bar: Phaser.GameObjects.Rectangle;
  hp: number;
};

/** 명장 3:3 자동 전투 화면. 규칙(rules/battle)이 미리 끝까지 계산한 사건을 차례로 보여 준다 */
export class BattleScene extends Phaser.Scene {
  private result!: BattleResult;
  private views = new Map<string, View>();
  private logLines: string[] = [];
  private logText!: Phaser.GameObjects.Text;
  private roundText!: Phaser.GameObjects.Text;
  private buttons: Button[] = [];
  private speed = 1;
  private skipping = false;
  private finished = false;
  private pending: (() => void) | null = null;
  private cutIn: Phaser.GameObjects.Container | null = null;
  private run = 0;
  private setup: BattleData = {};
  private title = SINYA_BATTLE.title;
  /** 이번 승리로 장이 끝났다 → 엔딩 버튼 */
  private chapterCleared = false;
  private allyLabel!: Phaser.GameObjects.Text;

  constructor() { super("battle"); }

  init(data: BattleData) {
    this.setup = data;
    this.chapterCleared = false;
    const castle = data.castle ? CASTLES[data.castle] : null;
    this.title = castle?.title ?? SINYA_BATTLE.title;
    const teams = (data.teams?.length ? data.teams : [SINYA_BATTLE.allies]).map(t => t.map(id => OFFICERS[id]));
    this.result = simulateBattle({
      allies: teams[0],
      reserves: teams.slice(1),
      enemies: (castle?.enemies ?? SINYA_BATTLE.enemies).map(id => OFFICERS[id]),
      seed: data.seed ?? 1,
      // 큰 성일수록 지키는 장수가 세다 (모든 능력치 +enemyBonus)
      bonus: castle?.enemyBonus ? enemyBonus(castle.enemyBonus) : undefined
    });
    this.speed = data.speed ?? this.speed;
    this.views.clear();
    this.logLines = [];
    this.buttons = [];
    this.skipping = false;
    this.finished = false;
    this.pending = null;
    this.cutIn = null;
  }

  preload() {
    // 그림 파일이 있으면 쓰고, 없으면 임시 그림으로 그린다 (loaderror 는 무시)
    this.load.on("loaderror", (file: Phaser.Loader.File) => missing.add(file.key));
    for (const key of Object.keys(IMAGES)) {
      if (!this.textures.exists(key) && !missing.has(key)) this.load.image(key, imagePath(key)!);
    }
  }

  create() {
    const { width } = SCREEN;
    const castle = this.setup.castle ? CASTLES[this.setup.castle] : null;
    this.add.text(width / 2, 60, this.title, { fontFamily: FONT, fontSize: "48px", color: "#f3d98f" }).setOrigin(0.5);
    this.roundText = this.add.text(width / 2, 120, "", { fontFamily: FONT_PLAIN, fontSize: "28px", color: "#c9b994" }).setOrigin(0.5);
    this.add.text(width - 20, 20, `시드 ${this.result.seed}`, { fontFamily: FONT_PLAIN, fontSize: "18px", color: "#6f6250" }).setOrigin(1, 0);
    const twoWaves = this.result.units.some(u => u.side === "ally" && u.wave > 0);
    this.allyLabel = this.add.text(COLUMN.ally, 180, twoWaves ? `${WAVE_NAMES[0]} (다음: ${WAVE_NAMES[1]})` : "우리 편", { fontFamily: FONT, fontSize: "28px", color: "#9fd3a8" }).setOrigin(0.5);
    this.add.text(COLUMN.enemy, 180, `${castle?.name ?? "신야"} 수비군`, { fontFamily: FONT, fontSize: "28px", color: "#a8bde8" }).setOrigin(0.5);

    for (const unit of this.result.units) this.views.set(unit.id, this.makeUnit(unit));
    this.showWaveUnits(0);

    this.add.rectangle(LOG.x, LOG.y, LOG.w, LOG.h, 0x120f0b, 0.85).setOrigin(0).setStrokeStyle(2, 0x4a3b28);
    this.logText = this.add.text(LOG.x + 16, LOG.y + 12, "", {
      fontFamily: FONT_PLAIN, fontSize: "24px", color: "#e8dcc0", lineSpacing: 6,
      wordWrap: { width: LOG.w - 32, useAdvancedWrap: true }
    });

    this.showPlayButtons();
    this.run = ++runCounter;
    this.events.once("shutdown", () => { closePopup(); this.run = 0; });
    void this.play(this.run);
  }

  /* ---------- 장수 그림 ---------- */

  private makeUnit(unit: Unit): View {
    const x = COLUMN[unit.side];
    const y = ROWS[unit.slot];
    const color = FACTIONS[unit.officer.faction].color;
    const body = this.add.container(x, y);

    let hitArea: Phaser.GameObjects.GameObject;
    if (this.textures.exists(unit.officer.art)) {
      const img = this.add.image(0, 0, unit.officer.art).setDisplaySize(SIZE, SIZE);
      if (unit.side === "enemy") img.setFlipX(true);
      body.add(img);
      hitArea = img;
    } else {
      // 임시 그림: 세력 색 네모에 이름
      const box = this.add.rectangle(0, 0, SIZE, SIZE, color).setStrokeStyle(4, 0xd9b048);
      const name = this.add.text(0, 0, unit.officer.name, { fontFamily: FONT, fontSize: "36px", color: "#ffffff", stroke: "#000000", strokeThickness: 4 }).setOrigin(0.5);
      body.add([box, name]);
      hitArea = box;
    }
    onTap(hitArea, () => showOfficerCard(unit));
    // 도트가 오기 전까지는 카드 일러스트가 있으면 얼굴을 둥글게 잘라 쓴다.
    // 두 번째 전투부터는 초상이 이미 있어서 바로 네모를 지우므로, 반드시 위의 setInteractive 뒤에 부른다.
    if (!this.textures.exists(unit.officer.art)) this.usePortrait(unit, body);

    const barY = SIZE / 2 + 46;
    const back = this.add.rectangle(x - BAR_W / 2, y + barY, BAR_W, 14, 0x120f0b).setOrigin(0, 0.5).setStrokeStyle(2, 0x000000);
    const bar = this.add.rectangle(x - BAR_W / 2, y + barY, BAR_W, 14, 0x6ac26a).setOrigin(0, 0.5);
    return { unit, body, back, bar, hp: unit.maxHp };
  }

  /** 카드 일러스트의 얼굴 부분을 둥근 초상으로 (일러스트가 없으면 색 네모 그대로) */
  private usePortrait(unit: Unit, body: Phaser.GameObjects.Container) {
    const o = unit.officer;
    const key = `face-${o.id}`;
    const apply = () => {
      if (!body.scene) return; // 그새 화면이 바뀌었다
      body.removeAll(true);
      const img = this.add.image(0, 0, key);
      // 이름은 얼굴을 가리지 않게 원 아래에
      const name = this.add.text(0, SIZE / 2 + 2, o.name, {
        fontFamily: FONT, fontSize: "26px", color: "#ffffff", stroke: "#000000", strokeThickness: 5
      }).setOrigin(0.5, 0);
      body.add([img, name]);
      onTap(img, () => showOfficerCard(unit));
    };
    if (this.textures.exists(key)) { apply(); return; }
    void loadCardArt(o.id).then(img => {
      if (!img || !body.scene) return;
      if (!this.textures.exists(key)) {
        const inner = `#${FACTIONS[o.faction].color.toString(16).padStart(6, "0")}`;
        this.textures.addCanvas(key, facePortrait(o.id, img, SIZE, GRADES[o.grade].frame, inner))
          ?.setFilter(Phaser.Textures.FilterMode.LINEAR); // 반실사는 부드럽게
      }
      apply();
    });
  }

  /** 그 부대의 우리 편만 보이게 (적은 늘 보인다) */
  private showWaveUnits(wave: number) {
    for (const v of this.views.values()) {
      const on = v.unit.side === "enemy" || v.unit.wave === wave;
      for (const o of [v.body, v.back, v.bar]) o.setVisible(on);
    }
  }

  /** 앞 부대가 모두 쓰러졌다 → 다음 부대 출격 */
  private async showWave(wave: number) {
    const name = WAVE_NAMES[wave] ?? `${wave + 1}부대`;
    this.showWaveUnits(wave);
    this.allyLabel.setText(name);
    for (const v of this.views.values()) {
      if (v.unit.side !== "ally" || v.unit.wave !== wave) continue;
      v.body.setAlpha(1);
      this.tween({ targets: v.body, x: { from: v.body.x - 200, to: v.body.x }, duration: 300, ease: "Cubic.easeOut" });
    }
    if (this.skipping) return;
    const banner = this.add.text(SCREEN.width / 2, 500, `${name} 출격!`, {
      fontFamily: FONT, fontSize: "96px", color: "#ffd75a", stroke: "#000000", strokeThickness: 10
    }).setOrigin(0.5).setDepth(15).setScale(0.4);
    this.tween({ targets: banner, scale: 1, duration: 220, ease: "Back.easeOut" });
    await this.wait(BATTLE_TIMING.cutIn);
    banner.destroy();
  }

  private setHp(view: View, hp: number) {
    view.hp = hp;
    const rate = hp / view.unit.maxHp;
    view.bar.width = BAR_W * rate;
    view.bar.setFillStyle(rate > 0.5 ? 0x6ac26a : rate > 0.25 ? 0xe0b84a : 0xd9553a);
    if (hp <= 0) view.body.setAlpha(0.3);
  }

  /* ---------- 재생 ---------- */

  private wait(ms: number): Promise<void> {
    if (this.skipping) return Promise.resolve();
    return new Promise(resolve => {
      this.pending = resolve;
      this.time.delayedCall(ms / this.speed, () => { this.pending = null; resolve(); });
    });
  }

  private tween(config: Phaser.Types.Tweens.TweenBuilderConfig) {
    if (this.skipping) return;
    this.tweens.add({ ...config, duration: (config.duration as number) / this.speed });
  }

  private async play(run: number) {
    for (const event of this.result.events) {
      if (this.skipping || this.run !== run) return;
      await this.showEvent(event);
    }
    if (this.run === run) this.finish();
  }

  private async showEvent(e: BattleEvent) {
    this.addLog(eventLines(e, this.result.units));
    if (e.kind === "round") {
      this.roundText.setText(`${e.round}턴`);
      await this.wait(BATTLE_TIMING.round);
      return;
    }
    if (e.kind === "end") return;
    if (e.kind === "wave") { await this.showWave(e.wave); return; }

    const actor = this.views.get(e.actor)!;
    if (e.skill) await this.showCutIn(actor.unit, e.skill.name, e.skill.line);

    // 짧게 앞으로 나갔다 돌아온다
    const dx = actor.unit.side === "ally" ? 70 : -70;
    this.tween({ targets: actor.body, x: actor.body.x + dx, duration: BATTLE_TIMING.lunge, yoyo: true, ease: "Quad.easeOut" });
    await this.wait(BATTLE_TIMING.lunge);

    for (const h of e.hits) {
      const target = this.views.get(h.target)!;
      this.setHp(target, h.hp);
      if (h.hp > 0) this.tween({ targets: target.body, alpha: 0.2, duration: 70, yoyo: true, repeat: 2 });
      this.floatNumber(target, h.damage, !!e.skill);
    }
    await this.wait(BATTLE_TIMING.hit);
    await this.wait(BATTLE_TIMING.after);
  }

  private floatNumber(target: View, damage: number, big: boolean) {
    if (this.skipping) return;
    const t = this.add.text(target.body.x, target.body.y - SIZE / 2, `-${damage}`, {
      fontFamily: FONT_PLAIN, fontSize: big ? "44px" : "34px", color: big ? "#ffd75a" : "#ff8a6a", stroke: "#000000", strokeThickness: 5
    }).setOrigin(0.5).setDepth(5);
    this.tween({ targets: t, y: t.y - 60, alpha: 0, duration: 700, onComplete: () => t.destroy() });
  }

  private async showCutIn(unit: Unit, name: string, line: string) {
    const { width } = SCREEN;
    const fromLeft = unit.side === "ally";
    const band = this.add.container(fromLeft ? -width : width * 2, 500).setDepth(10);
    band.add([
      this.add.rectangle(0, 0, width, 220, FACTIONS[unit.officer.faction].color, 0.95).setStrokeStyle(6, 0xd9b048),
      this.add.text(0, -50, `${unit.officer.name} · ${name}`, { fontFamily: FONT, fontSize: "52px", color: "#fff3c4", stroke: "#000000", strokeThickness: 6 }).setOrigin(0.5),
      this.add.text(0, 40, `"${line}"`, { fontFamily: FONT, fontSize: "30px", color: "#ffffff", align: "center", wordWrap: { width: width - 80, useAdvancedWrap: true } }).setOrigin(0.5)
    ]);
    this.cutIn = band;
    this.tween({ targets: band, x: width / 2, duration: 220, ease: "Cubic.easeOut" });
    await this.wait(BATTLE_TIMING.cutIn);
    this.tween({ targets: band, x: fromLeft ? width * 2 : -width, duration: 200, ease: "Cubic.easeIn", onComplete: () => band.destroy() });
    await this.wait(200);
    if (this.cutIn === band) this.cutIn = null;
  }

  private addLog(lines: string[]) {
    this.logLines.push(...lines);
    // 상자에 들어가는 만큼만 최근 줄을 보여 준다
    let shown = this.logLines.slice(-12);
    this.logText.setText(shown);
    while (shown.length > 1 && this.logText.height > LOG.h - 20) {
      shown = shown.slice(1);
      this.logText.setText(shown);
    }
  }

  /** 건너뛰기: 남은 사건을 연출 없이 한꺼번에 적용한다 */
  private skip() {
    if (this.finished) return;
    this.skipping = true;
    this.tweens.killAll();
    this.time.removeAllEvents();
    this.pending?.();
    this.cutIn?.destroy();
    this.cutIn = null;
    const shown = this.logLines.length;
    const all = battleLog(this.result.events, this.result.units);
    this.addLog(all.slice(shown));
    for (const v of this.views.values()) {
      v.body.setPosition(COLUMN[v.unit.side], ROWS[v.unit.slot]).setAlpha(1);
      this.setHp(v, v.unit.maxHp);
    }
    let lastWave = 0;
    for (const e of this.result.events) {
      if (e.kind === "act") for (const h of e.hits) this.setHp(this.views.get(h.target)!, h.hp);
      if (e.kind === "wave") lastWave = e.wave;
    }
    this.showWaveUnits(lastWave);
    if (lastWave > 0) this.allyLabel.setText(WAVE_NAMES[lastWave] ?? `${lastWave + 1}부대`);
    this.roundText.setText(`${this.result.rounds}턴`);
    this.finish();
  }

  private finish() {
    if (this.finished) return;
    this.finished = true;
    const { outcome } = this.result;
    playOutcome(outcome);
    const color = { win: "#ffd75a", draw: "#d8d0c0", lose: "#ff6a5a" }[outcome];
    const banner = this.add.text(SCREEN.width / 2, 500, OUTCOME_TEXT[outcome], {
      fontFamily: FONT, fontSize: "130px", color, stroke: "#000000", strokeThickness: 10
    }).setOrigin(0.5).setDepth(20).setScale(0.3);
    this.tweens.add({ targets: banner, scale: 1, duration: 260, ease: "Back.easeOut" });
    // 성 공략에서 이기면 점령 (다시 보기로 또 이겨도 한 번만)
    const castle = this.setup.castle;
    if (castle) {
      const before = getState();
      const after = applyBattle(before, castle, outcome);
      if (after !== before) {
        setState(after);
        this.chapterCleared = !!chapterEndingAt(castle);
        this.add.text(SCREEN.width / 2, 580, `${CASTLES[castle].name} 점령! 부대 +1
명성 +${after.fame - before.fame}`, {
          fontFamily: FONT, fontSize: "52px", color: "#fff3c4", stroke: "#000000", strokeThickness: 8, align: "center"
        }).setOrigin(0.5, 0).setDepth(20);
      }
    }
    this.showEndButtons();
  }

  /* ---------- 아래 버튼 ---------- */

  private clearButtons() {
    this.buttons.forEach(b => b.destroy());
    this.buttons = [];
  }

  private showPlayButtons() {
    this.clearButtons();
    const y = 1190;
    const speedButton = makeButton(this, 190, y, 280, 100, `배속 x${this.speed}`, () => {
      this.speed = this.speed === 1 ? 2 : 1;
      speedButton.label.setText(`배속 x${this.speed}`);
    });
    this.buttons.push(speedButton, makeButton(this, 530, y, 280, 100, "건너뛰기 ▶▶", () => this.skip()));
  }

  private showEndButtons() {
    this.clearButtons();
    const y = 1190;
    this.buttons.push(
      makeButton(this, 128, y, 216, 100, "다시 보기", () => {
        unlockAudio();
        this.scene.restart({ ...this.setup, seed: this.result.seed, speed: this.speed });
      }, 32),
      makeButton(this, 360, y, 216, 100, "로그 보기", () => {
        showLog(`${this.title} · ${OUTCOME_TEXT[this.result.outcome]}`, battleLog(this.result.events, this.result.units));
      }, 32),
      this.chapterCleared
        ? makeButton(this, 592, y, 216, 100, "엔딩 ▶", () => this.scene.start("ending", { castle: this.setup.castle }), 32)
        : this.setup.castle
        ? makeButton(this, 592, y, 216, 100, "본거지로", () => this.scene.start("home"), 32)
        : makeButton(this, 592, y, 216, 100, "처음으로", () => this.scene.start("title"), 32)
    );
  }
}
