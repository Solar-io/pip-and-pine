import { expect } from 'bun:test';
import type { Keys } from '../src/contract';
import { advance } from '../src/runner/course';
import { moves, type Lane, type Run } from '../src/runner/model';

export const frame = 1 / 60;
export const save = (s: Run): Run => JSON.parse(JSON.stringify(s));
export function tick(s: Run, pressed: Keys = {}, held = pressed) {
  advance(s, { pressed, held }, frame);
}

// A perfect player of the public, visible gates. Allow 100 ms between taps and 0.45 s
// to execute the move. Pick one of two extreme approaches to every trick.
export function play(s: Run, left: boolean, far = false): Keys {
  const row = s.rows[0];
  if (!row) return {};
  const time = (row.at - s.distance) / s.speed;
  if (time > 0.45) return {};
  let target: Lane = left ? -1 : 1;
  if (!row.fork) {
    while (moves[row.lanes[target + 1]!] === 'around') target += left ? 1 : -1;
    if (far && row.lanes[0] === row.lanes[1] && row.lanes[1] === row.lanes[2]) target = s.lane === 1 ? -1 : 1;
  }
  const pressed: Keys = {};
  if (s.lane !== target && Math.abs(s.lane - s.x) < 0.45) {
    if (s.lane < target) pressed.right = true;
    else pressed.left = true;
  }
  if (time <= 0.3 && !s.jump && !s.slide) {
    const move = moves[row.lanes[target + 1]!];
    if (move === 'jump') pressed.up = true;
    if (move === 'slide') pressed.down = true;
  }
  return pressed;
}

export function reach(s: Run, metres: number, left = false) {
  while (!s.crash && s.distance < metres) tick(s, play(s, left));
  expect(s.crash).toBeNull();
}
