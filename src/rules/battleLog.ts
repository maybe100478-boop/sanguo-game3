// 전투 사건을 사람이 읽는 로그 문장으로 바꾼다.
import type { BattleEvent, Outcome, Unit } from "./battle";

/** 받침이 있으면 a, 없으면 b (예: 관우가 / 하후돈이) */
export function josa(word: string, a: string, b: string): string {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return a;
  return code % 28 ? a : b;
}

/** 부대 이름: 0 = 선봉, 1 = 본대 */
export const WAVE_NAMES = ["선봉", "본대"];

export const OUTCOME_TEXT: Record<Outcome, string> = { win: "승리", draw: "무승부", lose: "패배" };

export function eventLines(event: BattleEvent, units: Unit[]): string[] {
  const name = (id: string) => units.find(u => u.id === id)!.officer.name;
  switch (event.kind) {
    case "round":
      return [`── ${event.round}턴 ──`];
    case "wave":
      return [`── ${WAVE_NAMES[event.wave] ?? `${event.wave + 1}부대`} 출격! ──`];
    case "end":
      return [`전투 끝: ${OUTCOME_TEXT[event.outcome]}`];
    case "act": {
      const who = name(event.actor);
      const lines: string[] = [];
      if (event.skill) lines.push(`${who}: "${event.skill.line}"`, `${who}의 ${event.skill.name}!`);
      for (const h of event.hits) {
        const target = name(h.target);
        lines.push(event.skill
          ? `  ${target}에게 ${h.damage} 피해`
          : `${who} → ${target} ${h.damage} 피해`);
        if (h.down) lines.push(`  ${target}${josa(target, "이", "가")} 쓰러졌다!`);
      }
      return lines;
    }
  }
}

export const battleLog = (events: BattleEvent[], units: Unit[]) => events.flatMap(e => eventLines(e, units));
