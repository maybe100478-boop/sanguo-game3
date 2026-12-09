// 그림 파일 이름을 한곳에서 관리한다.
// 장면(scenes)은 여기 있는 열쇠 이름만 쓰고, 실제 파일 경로는 모른다.
// 나중에 도트 → 반실사로 바꿀 때는 ART_STYLE 이나 아래 표의 경로만 바꾸면 된다.

export type ArtStyle = "dot" | "real";

/** 게임 안(지도·본거지·전투) 그림 화풍. 처음엔 도트 */
export const ART_STYLE: ArtStyle = "dot";

/** 열쇠 이름 → public/assets/ 아래 파일 경로. 아직 그림이 없어 비어 있다 */
export const IMAGES: Record<string, Record<ArtStyle, string>> = {
  // 예) "officer-guanyu": { dot: "dot/officer-guanyu.png", real: "card/officer-guanyu.png" },
};

/** 카드(장수 카드)는 처음부터 반실사 일러스트 */
export const CARDS: Record<string, string> = {
  // 예) "guanyu": "card/guanyu.png",
};

export const assetPath = (file: string) => `assets/${file}`;
