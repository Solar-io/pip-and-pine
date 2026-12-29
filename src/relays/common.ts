import type { Mode, Seat } from '../contract';

export const other = (seat: Seat): Seat => (seat ? 0 : 1);
export const active = (turns: number): Seat => (turns % 2 ? 1 : 0);
export const who = (seat: Seat, mode: Mode) =>
  mode === 'solo' ? (seat ? 'Computer' : 'You') : `Player ${seat + 1}`;

// Fixed keys only. Neither game needs a mutable board in a backup: replay the
// bounded choices instead, so even a forged midgame must describe legal play.
export function fields(value: unknown, keys: string[]): value is Record<string, unknown> {
  return (
    !!value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value).length === keys.length &&
    keys.every((k) => Object.hasOwn(value, k))
  );
}

export function best<T>(options: T[], score: (option: T) => number) {
  let pick = options[0],
    high = -Infinity;
  for (const option of options) {
    const value = score(option);
    if (value > high) {
      high = value;
      pick = option;
    }
  }
  return pick;
}

export const letters = 'ABCD';
export type Teams = [number[], number[]];
export const emptyTeams = (): Teams => [
  [0, 0, 0, 0],
  [0, 0, 0, 0],
];
export const clone = (teams: Teams): Teams => [[...teams[0]], [...teams[1]]];
export const total = (team: number[]) => team.reduce((a, b) => a + b, 0);
export const finished = (team: number[], goal: number) => team.filter((n) => n === goal).length;

export function finish(teams: Teams, goal: number, mode: Mode) {
  const a = finished(teams[0], goal),
    b = finished(teams[1], goal);
  if (a !== 4 && b !== 4) return null;
  const winner = who(a === 4 ? 0 : 1, mode);
  return `${winner === 'You' ? 'You win' : winner + ' wins'} · ${a}–${b} home`;
}
