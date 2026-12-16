// 화면 기준 크기. 모바일 세로(9:16). 모든 장면은 이 좌표로 그린다.
export const SCREEN = {
  width: 720,
  height: 1280,
  background: "#1b1712"
} as const;

// 게임 안 도트 그림 한 칸의 원래 크기 (64×64)
export const TILE = 64;

export const FONT = '"Noto Serif KR", "Nanum Myeongjo", "Batang", serif';
export const FONT_PLAIN = '"Noto Sans KR", "Malgun Gothic", sans-serif';

/** 전투 연출 시간 (밀리초, x1 기준). 배속 x2 면 절반 */
export const BATTLE_TIMING = {
  round: 350,
  lunge: 160,
  hit: 380,
  after: 260,
  cutIn: 1300
} as const;

/** 게임 판 번호 (시작 화면 왼쪽 아래). 출시할 때마다 올린다 */
export const GAME_VERSION = "0.9.0";
