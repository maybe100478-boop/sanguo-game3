// 카드 일러스트를 찾아 불러온다 (브라우저 전용). 한 번 찾은 결과는 기억한다.
import { CARDS, cardCandidates } from "./assets";
import { GEN_FACE, generatedArt } from "./genArt";

const found = new Map<string, Promise<HTMLImageElement | null>>();

function tryLoad(url: string): Promise<HTMLImageElement | null> {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => resolve(img.naturalWidth > 0 ? img : null);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/** 장수 id 의 카드 일러스트. 파일이 없으면 코드로 그린 임시 그림 */
export function loadCardArt(id: string): Promise<HTMLImageElement | null> {
  let p = found.get(id);
  if (!p) {
    p = (async () => {
      for (const url of cardCandidates(id)) {
        const img = await tryLoad(url);
        if (img) return img;
      }
      return generatedArt(id);
    })();
    found.set(id, p);
  }
  return p;
}

/**
 * 일러스트에서 얼굴 부분을 둥글게 잘라 캔버스로 만든다.
 * diameter: 결과 크기(px), ring: 테두리 색
 */
export function facePortrait(id: string, img: HTMLImageElement, diameter: number, ring: string, inner: string): HTMLCanvasElement {
  const face = CARDS[id]?.face ?? GEN_FACE;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = diameter;
  const ctx = canvas.getContext("2d")!;
  const r = diameter / 2;
  const crop = face.size * img.naturalWidth;
  const sx = face.x * img.naturalWidth - crop / 2;
  const sy = face.y * img.naturalHeight - crop / 2;
  const border = Math.max(3, Math.round(diameter * 0.045));

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.save();
  ctx.beginPath();
  ctx.arc(r, r, r - border, 0, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = inner;
  ctx.fill();
  ctx.clip();
  ctx.drawImage(img, sx, sy, crop, crop, border, border, diameter - border * 2, diameter - border * 2);
  ctx.restore();

  ctx.lineWidth = border;
  ctx.strokeStyle = ring;
  ctx.beginPath();
  ctx.arc(r, r, r - border / 2, 0, Math.PI * 2);
  ctx.stroke();
  return canvas;
}
