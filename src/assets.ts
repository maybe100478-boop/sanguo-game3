// 그림 파일 이름을 한곳에서 관리한다.
// 장면(scenes)과 창(ui)은 여기 있는 열쇠 이름만 쓰고, 실제 파일 경로는 모른다.
// 나중에 도트 → 반실사로 바꿀 때는 ART_STYLE 이나 아래 표의 경로만 바꾸면 된다.
// 파일이 아직 없으면 임시 그림(세력 색 네모 + 이름)으로 대신 그린다.

export type ArtStyle = "dot" | "real";

/** 게임 안(지도·본거지·전투) 그림 화풍. 처음엔 도트 */
export const ART_STYLE: ArtStyle = "dot";

const officer = (id: string) => ({ dot: `dot/officer-${id}.png`, real: `real/officer-${id}.png` });

/** 열쇠 이름 → public/assets/ 아래 파일 경로. 이 경로에 64×64 PNG를 넣으면 전투 화면 그림이 바뀐다 */
export const IMAGES: Record<string, Record<ArtStyle, string>> = {
  "officer-guanyu": officer("guanyu"),
  "officer-zhaoyun": officer("zhaoyun"),
  "officer-zhangfei": officer("zhangfei"),
  "officer-caocao": officer("caocao"),
  "officer-xiahoudun": officer("xiahoudun"),
  "officer-xiahouyuan": officer("xiahouyuan")
};

/**
 * 카드 일러스트(반실사, 세로 3:4): public/assets/cards/<이름>.<확장자>
 * 확장자는 png → jpg → webp 순서로 찾아서 먼저 있는 것을 쓴다.
 * face: 도트가 오기 전 전투 화면에 쓸 둥근 얼굴 자리 (그림 폭·높이에 대한 비율).
 *   x, y = 얼굴 가운데, size = 원 지름 (그림 폭 기준). 얼굴이 어긋나면 이 숫자만 고친다.
 */
export type CardArt = { file: string; face: { x: number; y: number; size: number } };

const card = (file: string, face = { x: 0.5, y: 0.27, size: 0.46 }): CardArt => ({ file, face });

export const CARDS: Record<string, CardArt> = {
  guanyu: card("guanyu", { x: 0.43, y: 0.22, size: 0.26 }),
  zhaoyun: card("zhaoyun", { x: 0.59, y: 0.35, size: 0.24 }),
  zhangfei: card("zhangfei", { x: 0.42, y: 0.2, size: 0.26 }),
  caocao: card("caocao", { x: 0.58, y: 0.335, size: 0.24 }),
  xiahoudun: card("xiahoudun", { x: 0.345, y: 0.24, size: 0.28 }),
  xiahouyuan: card("xiahouyuan", { x: 0.545, y: 0.35, size: 0.28 })
};

export const CARD_FOLDER = "cards";
export const CARD_EXTS = ["png", "jpg", "webp"] as const;

export const assetPath = (file: string) => `assets/${file}`;
export const imagePath = (key: string) => (IMAGES[key] ? assetPath(IMAGES[key][ART_STYLE]) : null);
/** 카드 일러스트 후보 경로 (찾는 순서대로) */
export const cardCandidates = (id: string) =>
  CARDS[id] ? CARD_EXTS.map(ext => assetPath(`${CARD_FOLDER}/${CARDS[id].file}.${ext}`)) : [];
