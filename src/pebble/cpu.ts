// Computer rivals. They see the board and the die in front of them, never a future roll.
import { CAMP, LOOP, NEST, launch } from './board';
import { movable, preview, stone } from './engine';
import type { Action, Progress, Seat, State } from './types';

/** Rough chance that a piece of `seat` standing at `at` is knocked off before it moves again. */
function danger(s: State, seat: Seat, at: Progress): number {
  const here = stone(s, seat, at);
  if (here === null) return 0;
  let safe = 1;
  s.pieces.forEach((theirs, i) => {
    if (i === seat) return;
    const start = launch(s.players[i].corner);
    const target = (here - start + LOOP) % LOOP; // this stone on their road
    // Camp pieces are one threat between them: a six, onto their own launch stone.
    if (target === 0 && theirs.includes(CAMP)) safe *= 5 / 6;
    for (const from of theirs) {
      if (from < 0 || from >= NEST) continue;
      const gap = target - from;
      if (gap > 0 && gap <= 6) safe *= 5 / 6;
      else if (gap > 6 && gap <= 12) safe *= 35 / 36; // a six first
    }
  });
  return 1 - safe;
}

function score(s: State, piece: number): number {
  const seat = s.seat;
  const from = s.pieces[seat][piece];
  const { to, bumps } = preview(s, piece)!;
  if (s.pieces[seat].every((at, i) => (i === piece ? to : at) >= NEST)) return Infinity;
  // Judge safety on the board as it will be, with any bumped rival back in camp.
  const next: State = { ...s, pieces: s.pieces.map((p) => [...p]) };
  next.pieces[seat][piece] = to;
  let total = to - Math.max(from, 0);
  if (bumps) {
    total += 14 + s.pieces[bumps.seat][bumps.piece];
    next.pieces[bumps.seat][bumps.piece] = CAMP;
  }
  if (from === CAMP) total += 16;
  if (from < NEST && to >= NEST) total += 14;
  // A further-along piece has more to lose.
  total -= danger(next, seat, to) * (12 + to);
  if (from >= 0) total += danger(s, seat, from) * (12 + from);
  return total;
}

export function choose(s: State, random: () => number = Math.random): Action {
  if (s.stage === 'setup') return { type: 'begin', critters: ['duck', 'frog'], level: s.level };
  if (s.stage !== 'move') return { type: 'roll' };
  const open = movable(s);
  const best = (value: (piece: number) => number) => open.reduce((a, b) => (value(b) > value(a) ? b : a));
  if (s.level === 'sharp') return { type: 'move', piece: best((i) => score(s, i)) };
  // Relaxed mostly pushes the leader along.
  const piece = random() < 0.7 ? best((i) => s.pieces[s.seat][i]) : open[Math.floor(random() * open.length)];
  return { type: 'move', piece };
}
