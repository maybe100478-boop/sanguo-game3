// 장수 등급과 카드 테두리 색. 용장·무장 색은 아직 미정 (기획서 7장) → 임시 값.
export const GRADES = {
  myeongjang: { name: "명장", frame: "#d9b048", frameDark: "#6b4a12", text: "#2a2016" },
  yongjang:   { name: "용장", frame: "#9b5fc0", frameDark: "#3e2452", text: "#ffffff" },
  mujang:     { name: "무장", frame: "#a8b4c0", frameDark: "#3e4650", text: "#1b1f24" }
} as const;

export type GradeId = keyof typeof GRADES;
