import Phaser from "phaser";
import { ACTION, RESOURCE_IDS, RESOURCES, SITE_IDS, SITES, type SiteId } from "../data/economy";
import { CASTLES, type CastleId, type CastleInfo } from "../data/home";
import { FONT, FONT_PLAIN, SCREEN } from "../data/screen";
import { dateOf } from "../rules/economy";
import {
  baseOf, bases, canAttack, castleLimit, fameForNext, needsFirstBuild, nextTarget, sortie, sortieTeams, squadTeam, troops, type BaseId
} from "../rules/game";
import { newSeed } from "../rules/random";
import { playTurn, unlockAudio } from "../sound";
import { getState, setState } from "../store";
import { showBuildings } from "../ui/buildings";
import { showOfficePopup, showSitePopup } from "../ui/buildingPopup";
import { showFormation } from "../ui/formation";
import { closePopup } from "../ui/popup";
import { showTavern } from "../ui/tavern";
import { askEndTurn } from "../ui/turn";
import { nextGuide } from "../rules/guide";
import { showIntro } from "../ui/intro";
import { makeButton, onTap, type Button } from "./button";
import { drawBuilding, drawGround, type TownBuilding } from "./townArt";

/** 마을 땅 (그림 영역) */
const MAP = { x: 16, y: 196, w: 688, h: 860 };
/** 건물 자리 (가운데 관청, 네 모서리 자원지, 아래 주점·병영) */
const SPOTS: Record<TownBuilding, { x: number; y: number }> = {
  office: { x: 360, y: 500 },
  farm: { x: 170, y: 350 }, lumber: { x: 550, y: 350 },
  quarry: { x: 170, y: 690 }, mine: { x: 550, y: 690 },
  tavern: { x: 200, y: 930 }, barracks: { x: 520, y: 930 }
};
const ROADS: [number, number, number, number][] = [
  [360, 500, 170, 350], [360, 500, 550, 350], [360, 500, 170, 690], [360, 500, 550, 690],
  [360, 500, 360, 1050], [360, 930, 200, 930], [360, 930, 520, 930]
];
const AP_W = 330;

type Plot = { g: Phaser.GameObjects.Graphics; label: Phaser.GameObjects.Text; badge: Phaser.GameObjects.Text; zone: Phaser.GameObjects.Zone };

/** 본거지: 마을 그림. 건물을 눌러 짓고 올린다. 점령한 성은 위의 탭으로 본다 */
export class HomeScene extends Phaser.Scene {
  private base: BaseId = "home";
  private plots = new Map<TownBuilding, Plot>();
  private date!: Phaser.GameObjects.Text;
  private apBar!: Phaser.GameObjects.Rectangle;
  private apText!: Phaser.GameObjects.Text;
  private resText: Phaser.GameObjects.Text[] = [];
  private goldText!: Phaser.GameObjects.Text;
  private status!: Phaser.GameObjects.Text;
  private tabs: Phaser.GameObjects.GameObject[] = [];
  private notice!: Phaser.GameObjects.Text;
  /** 안내 화살표 (컨테이너를 옮기고, 안의 글자만 통통 튄다) */
  private arrow!: Phaser.GameObjects.Container;
  private arrowText!: Phaser.GameObjects.Text;
  /** 마을 위 「목표」 띠 */
  private goal!: Phaser.GameObjects.Text;
  /** 거점 탭 가운데 자리 (안내 화살표가 가리킨다) */
  private tabSpots = new Map<BaseId, { x: number; y: number }>();
  /** 새 게임이면 첫 이야기 창 */
  private intro = false;
  private sortieBtn: Button | null = null;
  /** 바뀐 걸 알아채려고 기억해 둔다 (레벨이 오르면 먼지, 턴이 넘어가면 연출) */
  private seen = new Map<string, number>();
  private seenTurn = -1;

  constructor() { super("home"); }

  init(data: { intro?: boolean }) { this.intro = !!data?.intro; }

  create() {
    const { width } = SCREEN;
    this.plots.clear();
    this.resText = [];
    this.tabs = [];
    this.sortieBtn = null;
    this.seen.clear();
    this.seenTurn = -1;
    if (!bases(getState()).includes(this.base)) this.base = "home";

    // 위: 날짜 · 행동력 / 자원 / 명성·부대
    this.add.rectangle(width / 2, 92, width, 184, 0x1b1712);
    this.date = this.add.text(24, 34, "", { fontFamily: FONT, fontSize: "34px", color: "#f3d98f" }).setOrigin(0, 0.5);
    this.add.rectangle(width - 24 - AP_W, 34, AP_W, 30, 0x120f0b).setOrigin(0, 0.5).setStrokeStyle(2, 0x4a3b28);
    this.apBar = this.add.rectangle(width - 22 - AP_W, 34, AP_W - 4, 24, 0xd9a03a).setOrigin(0, 0.5);
    this.apText = this.add.text(width - 24 - AP_W / 2, 34, "", { fontFamily: FONT_PLAIN, fontSize: "20px", color: "#ffffff", stroke: "#000000", strokeThickness: 4 }).setOrigin(0.5);
    RESOURCE_IDS.forEach((k, i) => {
      const x = 30 + i * 136;
      this.add.text(x, 96, RESOURCES[k].mark, { fontFamily: FONT, fontSize: "30px", color: "#d9b048" }).setOrigin(0, 0.5);
      this.resText.push(this.add.text(x + 40, 96, "", { fontFamily: FONT_PLAIN, fontSize: "30px", color: "#f1e4c8" }).setOrigin(0, 0.5));
    });
    this.add.text(574, 96, "金", { fontFamily: FONT, fontSize: "30px", color: "#f3d98f" }).setOrigin(0, 0.5);
    this.goldText = this.add.text(614, 96, "", { fontFamily: FONT_PLAIN, fontSize: "30px", color: "#f1e4c8" }).setOrigin(0, 0.5);
    // 명성·부대는 행동력 막대 밑 오른쪽 (아래 줄은 거점 탭이 쓴다)
    this.status = this.add.text(width - 24, 63, "", { fontFamily: FONT_PLAIN, fontSize: "18px", color: "#c9b994" }).setOrigin(1, 0.5);

    // 마을
    drawGround(this, MAP.x, MAP.y, MAP.w, MAP.h, ROADS);
    for (const kind of Object.keys(SPOTS) as TownBuilding[]) this.plots.set(kind, this.makePlot(kind));
    this.arrowText = this.add.text(0, 0, "▼", {
      fontFamily: FONT_PLAIN, fontSize: "30px", color: "#1b1712", backgroundColor: "#f3d98f", padding: { x: 12, y: 4 }
    }).setOrigin(0.5);
    this.arrow = this.add.container(0, 0, [this.arrowText]).setDepth(22);
    this.tweens.add({ targets: this.arrowText, y: 12, duration: 450, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    this.goal = this.add.text(MAP.x + MAP.w / 2, MAP.y + 26, "", {
      fontFamily: FONT_PLAIN, fontSize: "22px", color: "#fff3c4", backgroundColor: "#1b1712", padding: { x: 14, y: 6 },
      align: "center", wordWrap: { width: MAP.w - 40, useAdvancedWrap: true }
    }).setOrigin(0.5, 0).setDepth(21);

    // 아래: 안내 + 버튼
    this.add.rectangle(width / 2, 1168, width, 224, 0x1b1712);
    this.notice = this.add.text(width / 2, 1086, "", {
      fontFamily: FONT_PLAIN, fontSize: "22px", color: "#e0b84a", align: "center", lineSpacing: 4, wordWrap: { width: 680, useAdvancedWrap: true }
    }).setOrigin(0.5);
    const refresh = () => this.refresh();
    makeButton(this, 452, 1200, 250, 92, "턴 종료 ▶", () => { unlockAudio(); askEndTurn("남은 행동력은 다음 달로 넘어가지 않는다.", refresh); }, 34);
    makeButton(this, 640, 1200, 120, 92, "처음", () => this.scene.start("title"), 28);

    this.events.once("shutdown", () => closePopup());
    this.refresh();
    if (this.intro) { this.intro = false; showIntro(); }
  }

  /* ---------- 마을 건물 ---------- */

  private makePlot(kind: TownBuilding): Plot {
    const { x, y } = SPOTS[kind];
    const g = this.add.graphics({ x, y }).setDepth(y / 100);
    const label = this.add.text(x, y + 54, "", {
      fontFamily: FONT_PLAIN, fontSize: "22px", color: "#ffffff", stroke: "#1b1712", strokeThickness: 5
    }).setOrigin(0.5, 0).setDepth(15);
    // 관청은 층이 올라가니 레벨 표는 오른쪽 아래에
    const badge = this.add.text(kind === "office" ? x + 92 : x + 58, kind === "office" ? y + 20 : y - 70, "", {
      fontFamily: FONT_PLAIN, fontSize: "20px", color: "#1b1712", backgroundColor: "#f3d98f", padding: { x: 8, y: 2 }
    }).setOrigin(0.5).setDepth(16);
    const zone = this.add.zone(x, y - 10, 180, 170);
    onTap(zone, () => { unlockAudio(); this.tapBuilding(kind); });
    return { g, label, badge, zone };
  }

  private tapBuilding(kind: TownBuilding) {
    const refresh = () => this.refresh();
    if (kind === "office") showOfficePopup(this.base, refresh);
    else if (kind === "tavern") showTavern(refresh);
    else if (kind === "barracks") showFormation(refresh);
    else showSitePopup(this.base, kind as SiteId, refresh);
  }

  /** 건물 레벨 (주점·병영은 늘 1) */
  private levelOf(kind: TownBuilding): number {
    const b = baseOf(getState(), this.base);
    if (kind === "office") return b.office;
    if (kind === "tavern" || kind === "barracks") return 1;
    return b.sites[kind];
  }

  private drawPlots() {
    const home = this.base === "home";
    for (const [kind, p] of this.plots) {
      const visible = home || (kind !== "tavern" && kind !== "barracks");
      for (const o of [p.g, p.label, p.badge]) o.setVisible(visible);
      if (visible) p.zone.setInteractive(); else p.zone.disableInteractive();
      if (!visible) continue;
      const lv = this.levelOf(kind);
      drawBuilding(p.g, kind, lv);
      const name = kind === "office" ? "관청" : kind === "tavern" ? "주점" : kind === "barracks" ? "병영 · 편성" : SITES[kind as SiteId].name;
      p.label.setText(lv === 0 ? `${name} (빈 땅)` : name);
      p.badge.setText(kind === "tavern" || kind === "barracks" || lv === 0 ? "" : `Lv${lv}`).setVisible(lv > 0 && kind !== "tavern" && kind !== "barracks");
      // 레벨이 올랐으면 먼지 + 통통
      const key = `${this.base}:${kind}`;
      const before = this.seen.get(key);
      if (before !== undefined && lv > before) this.buildEffect(kind);
      this.seen.set(key, lv);
    }
  }

  private buildEffect(kind: TownBuilding) {
    const { x, y } = SPOTS[kind];
    const p = this.plots.get(kind)!;
    this.tweens.add({ targets: p.g, scaleX: { from: 0.6, to: 1 }, scaleY: { from: 1.3, to: 1 }, duration: 380, ease: "Back.easeOut" });
    for (let i = 0; i < 10; i++) {
      const puff = this.add.circle(x + (Math.random() - 0.5) * 120, y + 20, 10 + Math.random() * 12, 0xd8c8a0, 0.8).setDepth(18);
      this.tweens.add({ targets: puff, y: puff.y - 30 - Math.random() * 40, x: puff.x + (Math.random() - 0.5) * 60, alpha: 0, scale: 1.8, duration: 600 + Math.random() * 300, onComplete: () => puff.destroy() });
    }
    const up = this.add.text(x, y - 90, "레벨 업!", { fontFamily: FONT, fontSize: "34px", color: "#ffd75a", stroke: "#1b1712", strokeThickness: 6 }).setOrigin(0.5).setDepth(19);
    this.tweens.add({ targets: up, y: y - 140, alpha: 0, duration: 1000, delay: 300, onComplete: () => up.destroy() });
  }

  /** 턴이 넘어갔다: 날짜를 크게 보여 주고, 자원지마다 들어온 양을 띄운다 */
  private turnEffect() {
    playTurn();
    const s = getState();
    const banner = this.add.text(SCREEN.width / 2, 620, dateOf(s.turn).text, {
      fontFamily: FONT, fontSize: "88px", color: "#f3d98f", stroke: "#1b1712", strokeThickness: 10
    }).setOrigin(0.5).setDepth(30).setAlpha(0);
    this.tweens.add({ targets: banner, alpha: 1, x: { from: SCREEN.width / 2 - 80, to: SCREEN.width / 2 }, duration: 300, yoyo: true, hold: 700, onComplete: () => banner.destroy() });
    const b = baseOf(s, this.base);
    for (const id of SITE_IDS) {
      if (b.sites[id] <= 0) continue;
      const { x, y } = SPOTS[id];
      const t = this.add.text(x, y - 60, `+${b.sites[id]} ${RESOURCES[SITES[id].makes].mark}`, {
        fontFamily: FONT_PLAIN, fontSize: "34px", color: "#ffe680", stroke: "#1b1712", strokeThickness: 7
      }).setOrigin(0.5).setDepth(25);
      this.tweens.add({ targets: t, y: y - 130, alpha: 0, delay: 400, duration: 1100, onComplete: () => t.destroy() });
    }
  }

  /* ---------- 거점 탭 ---------- */

  private drawTabs() {
    this.tabs.forEach(t => t.destroy());
    this.tabs = [];
    this.tabSpots.clear();
    const list = bases(getState());
    const names = list.map(b => (b === "home" ? "본거지" : CASTLES[b].name));
    const gap = 8;
    // 거점 탭 [본거지] [신야] … 은 왼쪽부터, [목록] 은 오른쪽 끝
    const w = Math.min(130, (SCREEN.width - 48 - 100 - gap) / Math.max(1, list.length) - gap);
    let x = 24;
    if (list.length > 1) {
      list.forEach((b, i) => {
        const on = b === this.base;
        const box = this.add.rectangle(x + w / 2, 150, w, 44, on ? 0xf3d98f : 0x2a221a).setStrokeStyle(2, 0x6b5a40);
        const t = this.add.text(x + w / 2, 150, names[i], { fontFamily: FONT_PLAIN, fontSize: "22px", color: on ? "#1b1712" : "#c9b994" }).setOrigin(0.5);
        onTap(box, () => { this.base = b; this.refresh(); });
        this.tabSpots.set(b, { x: x + w / 2, y: 150 });
        this.tabs.push(box, t);
        x += w + gap;
      });
    }
    const listBox = this.add.rectangle(SCREEN.width - 74, 150, 100, 44, 0x2a221a).setStrokeStyle(2, 0x6b5a40);
    const listText = this.add.text(SCREEN.width - 74, 150, "목록", { fontFamily: FONT_PLAIN, fontSize: "22px", color: "#c9b994" }).setOrigin(0.5);
    onTap(listBox, () => { unlockAudio(); showBuildings(() => this.refresh(), this.base); });
    this.tabs.push(listBox, listText);
  }

  /* ---------- 다시 그리기 ---------- */

  private refresh() {
    const s = getState();
    if (!bases(s).includes(this.base)) this.base = "home";
    this.date.setText(dateOf(s.turn).text);
    this.apBar.width = (AP_W - 4) * (s.ap / ACTION.max);
    this.apText.setText(`행동력 ${s.ap}`);
    RESOURCE_IDS.forEach((k, i) => this.resText[i].setText(String(s.res[k])));
    this.goldText.setText(String(s.gold));
    this.status.setText(`명성 ${s.fame} · 부대 ${troops(s)}`);
    this.drawTabs();
    this.drawPlots();
    if (this.seenTurn >= 0 && s.turn > this.seenTurn) this.turnEffect();
    this.seenTurn = s.turn;
    this.drawSortie();
    this.drawGuide();
  }

  /** 지금 할 일: 위에 「목표」 띠, 가리킬 곳에 화살표 */
  private drawGuide() {
    const s = getState();
    const g = nextGuide(s);
    this.goal.setVisible(!!g).setText(g ? `목표 · ${g.text}` : "");
    let at: { x: number; y: number; up?: boolean } | null = null;
    const t = g?.target ?? null;
    if (t === "endTurn") at = { x: 452, y: 1124 };
    else if (t === "sortie") at = { x: 168, y: 1124 };
    else if (t === "tabs") {
      // 조건이 걸린 성의 탭 (없으면 첫 성 탭)
      const want = [...this.tabSpots.keys()].find(b => b !== "home" && b !== this.base) ?? null;
      const spot = want ? this.tabSpots.get(want) : null;
      if (spot) at = { x: spot.x, y: spot.y + 46, up: true };
    } else if (t) {
      // 안내는 본거지 건물 이야기라, 본거지 화면에서만 가리킨다
      if (this.base === "home") at = { x: SPOTS[t].x, y: SPOTS[t].y - 104 };
    }
    this.arrow.setVisible(!!at);
    if (at) {
      this.arrow.setPosition(at.x, at.y);
      this.arrowText.setText(at.up ? "▲" : t && t !== "endTurn" && t !== "sortie" && t !== "tabs" && this.levelOf(t as TownBuilding) === 0 ? "▼ 무료" : "▼");
    }
  }

  private drawSortie() {
    const s = getState();
    this.sortieBtn?.destroy();
    this.sortieBtn = null;
    if (needsFirstBuild(s)) { this.notice.setText("화살표가 가리키는 빈 땅을 눌러 건물을 지어 보자. 처음 짓기는 무료다."); return; }
    const castle = nextTarget(s);
    if (!castle) {
      // 1장 끝: 엔딩 다시 보기
      this.notice.setText("1장 완료! 성을 더 키울 수 있다. 다음 장은 준비 중…");
      this.sortieBtn = makeButton(this, 168, 1200, 300, 92, "엔딩 다시 보기", () => { unlockAudio(); this.scene.start("ending", { castle: "jiangling" }); }, 30);
      return;
    }
    const check = canAttack(s, castle);
    const info: CastleInfo = CASTLES[castle];
    const needs = info.needs ? `${CASTLES[info.needs.base as CastleId].name} 관청 ${info.needs.office}레벨` : "";
    const messages: Record<typeof check, string> = {
      ok: squadTeam(s, 1).length === 0 ? "본대가 비어 있다. 병영에서 본대에도 장수를 넣자." : `${info.name}을 공략할 수 있다!`,
      ap: "행동력이 모자라 출진할 수 없다. 턴을 넘기자.",
      troops: `${info.name} 공략: 부대 ${info.troops}개 필요 (지금 ${troops(s)}개). ` +
        (troops(s) < 2 ? "관청을 키워 본거지를 3레벨로!" : "성을 점령하면 부대가 는다."),
      base: `${info.name} 공략: ${needs} 필요. 위의 탭에서 성을 키우자.`,
      fame: `성을 ${castleLimit(s.fame) + 1}개 가지려면 명성 ${fameForNext(s)} 필요 (지금 ${s.fame}).`,
      locked: "",
      taken: ""
    };
    this.notice.setText(messages[check]);
    const ready = check === "ok" || check === "ap";
    this.sortieBtn = makeButton(this, 168, 1200, 300, 92, ready ? `출진 · ${info.name}` : `${info.name} (잠김)`, () => {
      unlockAudio();
      const now = getState();
      const c = canAttack(now, castle);
      if (c === "ap") { askEndTurn("행동력이 모자라 출진할 수 없다.", () => this.refresh()); return; }
      if (c !== "ok") return;
      if (!sortieTeams(now).length) { this.notice.setText("병영에서 장수를 편성해야 출진할 수 있다."); return; }
      const next = sortie(now, castle);
      if (next === now) return;
      setState(next);
      closePopup();
      this.scene.start("battle", { seed: newSeed(), teams: sortieTeams(next), castle });
    }, 32);
    if (!ready) this.sortieBtn.box.setFillStyle(0x3a2a20).setAlpha(0.7);
  }
}
