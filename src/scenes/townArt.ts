// 본거지 마을 그림 (임시, 코드로 그린다). 도트 그림이 오면 이 파일 대신 그림 파일을 쓴다.
// 건물마다 레벨이 오를수록 크고 화려해진다. 0레벨 = 빈 땅.
import Phaser from "phaser";

export type TownBuilding = "farm" | "lumber" | "quarry" | "mine" | "office" | "tavern" | "barracks";

const C = {
  grass: 0x5d8a3a, grassDark: 0x4e7a30, grassLight: 0x6e9c45,
  dirt: 0x9a7448, dirtDark: 0x7a5634, road: 0xb08a5a,
  wood: 0x8a5a2e, woodDark: 0x5e3a1a, roofRed: 0xa8382a, roofRedDark: 0x7a2418, roofBlue: 0x3a5a8a,
  wall: 0xe8d8b0, wallDark: 0xb8a880, stone: 0x9a9a9a, stoneDark: 0x6a6a6a, stoneLight: 0xc0c0c0,
  wheat: 0xe0c050, wheatDark: 0xb89830, crop: 0x7ab048, gold: 0xf3d98f, black: 0x1b1712, white: 0xf4ecd8
};

/** 마을 바닥: 풀밭 + 흙길 (한 번만 그린다) */
export function drawGround(scene: Phaser.Scene, x: number, y: number, w: number, h: number, roads: [number, number, number, number][]) {
  const g = scene.add.graphics().setDepth(-5);
  g.fillStyle(C.grass).fillRect(x, y, w, h);
  // 풀 얼룩 (늘 같은 모양이 나오게 고정 난수)
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 260; i++) {
    g.fillStyle(rnd() < 0.5 ? C.grassDark : C.grassLight).fillRect(x + rnd() * w, y + rnd() * h, 6 + rnd() * 10, 4 + rnd() * 6);
  }
  // 흙길
  for (const [x1, y1, x2, y2] of roads) {
    g.lineStyle(30, C.road).lineBetween(x1, y1, x2, y2);
  }
  for (const [x1, y1, x2, y2] of roads) {
    g.fillStyle(C.road).fillCircle(x1, y1, 15).fillCircle(x2, y2, 15);
  }
  // 울타리 (본거지 둘레)
  g.lineStyle(6, C.woodDark).strokeRect(x + 8, y + 8, w - 16, h - 16);
  for (let px = x + 8; px <= x + w - 8; px += 32) { g.fillStyle(C.wood).fillRect(px - 4, y + 2, 8, 14).fillRect(px - 4, y + h - 16, 8, 14); }
  return g;
}

/** 건물 하나를 (cx, cy) 가운데, 바닥 기준으로 그린다. size 는 땅 한 칸 폭 */
export function drawBuilding(g: Phaser.GameObjects.Graphics, kind: TownBuilding, level: number, size = 150) {
  g.clear();
  const s = size / 150;
  // 땅 (빈 땅이면 갈아엎은 흙 + 말뚝)
  g.fillStyle(0x000000, 0.18).fillEllipse(0, 8 * s, 150 * s, 60 * s);
  if (level <= 0) {
    g.fillStyle(C.dirt).fillRoundedRect(-62 * s, -40 * s, 124 * s, 70 * s, 10 * s);
    g.lineStyle(3 * s, C.dirtDark);
    for (let i = -2; i <= 2; i++) g.lineBetween(-50 * s, (-25 + i * 2) * s + i * 10 * s, 50 * s, (-25 + i * 2) * s + i * 10 * s);
    for (const [px, py] of [[-60, -40], [60, -40], [-60, 28], [60, 28]]) g.fillStyle(C.woodDark).fillRect((px - 3) * s, (py - 14) * s, 6 * s, 18 * s);
    return;
  }
  const lv = Math.min(level, 7);
  const grow = 0.75 + Math.min(lv, 5) * 0.08; // 레벨이 오를수록 커진다
  const k = s * grow;
  switch (kind) {
    case "farm": {
      // 밭 고랑 (레벨만큼 줄이 는다) + 작은 초가
      const rows = 2 + lv;
      g.fillStyle(C.dirt).fillRoundedRect(-70 * k, -30 * k, 120 * k, 60 * k, 6 * k);
      for (let i = 0; i < rows; i++) {
        const yy = -26 * k + (i * 56 * k) / rows;
        g.fillStyle(i % 2 ? C.wheat : C.crop).fillRect(-66 * k, yy, 112 * k, (48 / rows) * k);
      }
      hut(g, 52 * k, -6 * k, k * 0.8, C.wheatDark);
      break;
    }
    case "lumber": {
      // 통나무집 + 쌓인 통나무 (레벨만큼)
      cabin(g, -14 * k, 0, k, C.wood, C.roofRed);
      for (let i = 0; i < Math.min(lv, 5); i++) {
        const lx = 40 * k + (i % 3) * 14 * k, ly = 20 * k - Math.floor(i / 3) * 12 * k;
        g.fillStyle(C.wood).fillRect(lx - 6 * k, ly - 6 * k, 22 * k, 12 * k);
        g.fillStyle(C.wheat).fillCircle(lx + 16 * k, ly, 6 * k);
      }
      tree(g, -62 * k, -20 * k, k);
      break;
    }
    case "quarry": {
      // 바위 + 깎은 돌 블록
      g.fillStyle(C.stoneDark).fillTriangle(-70 * k, 24 * k, -20 * k, -50 * k, 30 * k, 24 * k);
      g.fillStyle(C.stone).fillTriangle(-56 * k, 24 * k, -20 * k, -36 * k, 16 * k, 24 * k);
      for (let i = 0; i < Math.min(lv + 1, 6); i++) {
        const bx = 24 * k + (i % 3) * 16 * k, by = 18 * k - Math.floor(i / 3) * 12 * k;
        g.fillStyle(C.stoneLight).fillRect(bx, by - 10 * k, 14 * k, 10 * k);
        g.lineStyle(1, C.stoneDark).strokeRect(bx, by - 10 * k, 14 * k, 10 * k);
      }
      break;
    }
    case "mine": {
      // 언덕 + 굴 입구 + 수레
      g.fillStyle(0x6e5a3a).fillEllipse(-10 * k, 10 * k, 130 * k, 90 * k);
      g.fillStyle(0x806a48).fillEllipse(-14 * k, 4 * k, 100 * k, 66 * k);
      g.fillStyle(C.black).fillEllipse(-14 * k, 18 * k, 34 * k, 40 * k);
      g.fillStyle(C.woodDark).fillRect(-34 * k, -4 * k, 6 * k, 30 * k).fillRect(0, -4 * k, 6 * k, 30 * k).fillRect(-34 * k, -6 * k, 40 * k, 6 * k);
      g.fillStyle(C.wood).fillRect(36 * k, 10 * k, 28 * k, 16 * k);
      g.fillStyle(0x4a4a50).fillCircle(42 * k, 28 * k, 5 * k).fillCircle(58 * k, 28 * k, 5 * k);
      if (lv >= 2) g.fillStyle(0xb06a3a).fillCircle(44 * k, 8 * k, 5 * k).fillCircle(54 * k, 6 * k, 5 * k);
      break;
    }
    case "office": {
      // 관청: 흰 벽 + 붉은 기와. 레벨이 오르면 층이 는다
      const floors = Math.min(lv, 3);
      const w = 110 * k;
      g.fillStyle(C.stoneDark).fillRect(-w / 2 - 6 * k, 14 * k, w + 12 * k, 14 * k);
      for (let f = 0; f < floors; f++) {
        const fw = w - f * 22 * k, fy = 14 * k - f * 34 * k;
        g.fillStyle(C.wall).fillRect(-fw / 2, fy - 26 * k, fw, 26 * k);
        g.fillStyle(C.roofRed).fillTriangle(-fw / 2 - 12 * k, fy - 24 * k, fw / 2 + 12 * k, fy - 24 * k, 0, fy - 44 * k);
        g.fillStyle(C.roofRedDark).fillRect(-fw / 2 - 12 * k, fy - 26 * k, fw + 24 * k, 4 * k);
        for (let i = -1; i <= 1; i++) g.fillStyle(C.woodDark).fillRect(i * fw * 0.3 - 4 * k, fy - 22 * k, 8 * k, 18 * k);
      }
      g.fillStyle(C.roofRedDark).fillRect(-8 * k, -4 * k, 16 * k, 18 * k);
      flag(g, w / 2 - 4 * k, -20 * k - (floors - 1) * 34 * k, k, C.roofRed);
      break;
    }
    case "tavern": {
      cabin(g, 0, 0, k * 1.1, C.wall, C.roofBlue);
      g.fillStyle(C.roofRed).fillRect(34 * k, -30 * k, 20 * k, 28 * k);
      g.fillStyle(C.gold).fillRect(38 * k, -26 * k, 12 * k, 20 * k);
      break;
    }
    case "barracks": {
      // 막사 천막 2개 + 깃발
      tent(g, -28 * k, 10 * k, k, 0xc8b080);
      tent(g, 30 * k, 14 * k, k * 0.85, 0xb8a070);
      flag(g, 0, -30 * k, k, C.roofRed);
      break;
    }
  }
}

function hut(g: Phaser.GameObjects.Graphics, x: number, y: number, k: number, roof: number) {
  g.fillStyle(C.wall).fillRect(x - 16 * k, y - 4 * k, 32 * k, 22 * k);
  g.fillStyle(roof).fillTriangle(x - 22 * k, y - 2 * k, x + 22 * k, y - 2 * k, x, y - 26 * k);
  g.fillStyle(C.woodDark).fillRect(x - 4 * k, y + 6 * k, 8 * k, 12 * k);
}

function cabin(g: Phaser.GameObjects.Graphics, x: number, y: number, k: number, wall: number, roof: number) {
  g.fillStyle(wall).fillRect(x - 34 * k, y - 22 * k, 68 * k, 44 * k);
  g.fillStyle(C.woodDark);
  for (let i = 1; i < 4; i++) g.fillRect(x - 34 * k, y - 22 * k + i * 11 * k, 68 * k, 2 * k);
  g.fillStyle(roof).fillTriangle(x - 44 * k, y - 20 * k, x + 44 * k, y - 20 * k, x, y - 54 * k);
  g.fillStyle(C.woodDark).fillRect(x - 8 * k, y + 2 * k, 16 * k, 20 * k);
  g.fillStyle(C.gold).fillRect(x + 14 * k, y - 10 * k, 10 * k, 10 * k);
}

function tree(g: Phaser.GameObjects.Graphics, x: number, y: number, k: number) {
  g.fillStyle(C.woodDark).fillRect(x - 4 * k, y + 6 * k, 8 * k, 24 * k);
  g.fillStyle(0x2e6a2a).fillCircle(x, y, 20 * k);
  g.fillStyle(0x3e8a36).fillCircle(x - 6 * k, y - 6 * k, 12 * k);
}

function tent(g: Phaser.GameObjects.Graphics, x: number, y: number, k: number, color: number) {
  g.fillStyle(color).fillTriangle(x - 34 * k, y + 14 * k, x + 34 * k, y + 14 * k, x, y - 34 * k);
  g.fillStyle(0x000000, 0.25).fillTriangle(x, y + 14 * k, x + 34 * k, y + 14 * k, x, y - 34 * k);
  g.fillStyle(C.black).fillTriangle(x - 8 * k, y + 14 * k, x + 8 * k, y + 14 * k, x, y - 6 * k);
}

function flag(g: Phaser.GameObjects.Graphics, x: number, y: number, k: number, color: number) {
  g.fillStyle(C.woodDark).fillRect(x - 2 * k, y - 30 * k, 4 * k, 40 * k);
  g.fillStyle(color).fillTriangle(x + 2 * k, y - 30 * k, x + 30 * k, y - 22 * k, x + 2 * k, y - 14 * k);
}
