// 임시 효과음 (WebAudio 로 직접 만든 소리). 나중에 진짜 소리 파일로 바꿀 수 있다.
import type { Outcome } from "./rules/battle";

let ctx: AudioContext | null = null;

/** 휴대폰은 사용자가 누른 순간에만 소리를 켤 수 있어서, 버튼을 누를 때 불러 둔다 */
export function unlockAudio() {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
  } catch { ctx = null; }
}

function note(freq: number, start: number, length: number, type: OscillatorType = "triangle", volume = 0.18) {
  if (!ctx) return;
  const t = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(volume, t + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, t + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + length + 0.05);
}

/** 승: 밝게 올라가는 4음 / 무: 같은 높이 두 번 / 패: 낮게 내려가는 3음 */
export function playOutcome(outcome: Outcome) {
  unlockAudio();
  if (outcome === "win") {
    [523, 659, 784].forEach((f, i) => note(f, i * 0.09, 0.18));
    note(1047, 0.27, 0.5);
    note(523, 0.27, 0.5, "sine", 0.1);
  } else if (outcome === "draw") {
    note(587, 0, 0.22);
    note(587, 0.2, 0.4, "triangle", 0.14);
  } else {
    [392, 311, 233].forEach((f, i) => note(f, i * 0.16, i === 2 ? 0.6 : 0.22, "sawtooth", 0.08));
  }
}

/** 등용: 짧게 두 번 올라가는 소리 */
export function playRecruit() {
  unlockAudio();
  note(659, 0, 0.12);
  note(988, 0.1, 0.3);
}

/** 거두기: 짧고 가벼운 동전 소리 */
export function playCollect() {
  unlockAudio();
  note(1175, 0, 0.08, "square", 0.06);
  note(1568, 0.06, 0.18, "square", 0.06);
}

/** 짓기·올리기: 낮게 "쿵" 두 번 */
export function playBuild() {
  unlockAudio();
  note(130, 0, 0.12, "square", 0.12);
  note(98, 0.1, 0.22, "square", 0.12);
  note(523, 0.22, 0.2, "triangle", 0.1);
}

/** 턴이 넘어갈 때: 북 한 번 */
export function playTurn() {
  unlockAudio();
  note(110, 0, 0.3, "triangle", 0.2);
  note(165, 0.12, 0.35, "triangle", 0.12);
}
