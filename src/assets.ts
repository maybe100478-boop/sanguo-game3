// 그림 파일 이름을 한곳에서 관리한다.
// 장면(scenes)은 여기 있는 열쇠 이름만 쓰고, 실제 파일 경로는 모른다.
// 나중에 도트 → 반실사로 바꿀 때는 ART_STYLE 이나 아래 표의 경로만 바꾸면 된다.
// 파일이 아직 없으면 장면이 임시 그림(세력 색 네모 + 이름)으로 대신 그린다.

export type ArtStyle = "dot" | "real";

/** 게임 안(지도·본거지·전투) 그림 화풍. 처음엔 도트 */
export const ART_STYLE: ArtStyle = "dot";

const officer = (id: string) => ({ dot: `dot/officer-${id}.png`, real: `real/officer-${id}.png` });

/** 열쇠 이름 → public/assets/ 아래 파일 경로. 이 경로에 64×64 PNG를 넣으면 전투 화면 그림이 바뀐다 */
export const IMAGES: Record<string, Record<ArtStyle, string>> = {
  "officer-guanyu": officer("guanyu"),
  "officer-zhangfei": officer("zhangfei"),
  "officer-zhaoyun": officer("zhaoyun"),
  "officer-xiahoudun": officer("xiahoudun"),
  "officer-yujin": officer("yujin"),
  "officer-lidian": officer("lidian")
};

/** 카드(장수 카드)는 처음부터 반실사 일러스트. 파일이 없으면 빈 그림자 틀이 나온다 */
export const CARDS: Record<string, string> = {
  guanyu: "card/guanyu.png",
  zhangfei: "card/zhangfei.png",
  zhaoyun: "card/zhaoyun.png",
  xiahoudun: "card/xiahoudun.png",
  yujin: "card/yujin.png",
  lidian: "card/lidian.png"
};

export const assetPath = (file: string) => `assets/${file}`;
export const imagePath = (key: string) => (IMAGES[key] ? assetPath(IMAGES[key][ART_STYLE]) : null);
