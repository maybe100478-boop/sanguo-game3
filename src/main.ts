import Phaser from "phaser";
import "./style.css";
import { SCREEN } from "./data/screen";
import { BattleScene } from "./scenes/BattleScene";
import { EndingScene } from "./scenes/EndingScene";
import { HomeScene } from "./scenes/HomeScene";
import { TitleScene } from "./scenes/TitleScene";

// 720×1280 세로 화면을 기준으로 그리고, 휴대폰 화면에 맞춰 늘이거나 줄여 가운데에 놓는다.
// pixelArt: 도트 그림을 흐리게 하지 않는다. 그림 확대는 rules/pixel.ts 의 정수 배율을 쓴다.
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  backgroundColor: SCREEN.background,
  width: SCREEN.width,
  height: SCREEN.height,
  pixelArt: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [TitleScene, HomeScene, BattleScene, EndingScene]
});

const params = new URLSearchParams(location.search);
// 주소 끝에 ?debug 를 붙이면 개발자 도구에서 게임을 볼 수 있어요
if (params.has("debug")) Object.assign(window, { game });
// ?seed=123 을 붙이면 그 시드의 전투가 바로 열려요 (시험용)
if (params.has("seed")) game.events.once("ready", () => {
  game.scene.stop("title");
  game.scene.start("battle", { seed: Number(params.get("seed")) || 1 });
});
