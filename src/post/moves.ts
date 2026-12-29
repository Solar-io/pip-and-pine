// Every legal move for one card, worked out from the pawns alone.
import { PAWNS, ride, SAFE, SUMMIT, exposed, onTrail } from './board';
import type { CardKind, Move, Seat, Spot, Step } from './types';

export type Pawns = Spot[][]; // [seat][pawn]
interface Part {
  step: Step;
  bumps: Move['bumps'];
  after: Pawns;
}

const copy = (p: Pawns) => p.map((own) => own.slice());

/** Rival couriers standing on a square where they can be hit. */
export function rivals(p: Pawns, seat: Seat): { seat: Seat; pawn: number; at: Spot }[] {
  return p.flatMap((own, s) =>
    s === seat ? [] : own.flatMap((at, pawn) => (exposed(at) ? [{ seat: s as Seat, pawn, at }] : [])),
  );
}

/** One courier arriving on `via`: it rides, then bumps. Null if a friend is in the way. */
function land(p: Pawns, seat: Seat, pawn: number, how: 'walk' | 'back' | 'out', via: Spot): Part | null {
  const to = ride(via);
  if (to < SAFE && friend(p, seat, pawn, to)) return null;
  const bumps = rivals(p, seat).filter((r) => r.at === to);
  const after = copy(p);
  after[seat][pawn] = to;
  for (const b of bumps) after[b.seat][b.pawn] = 0;
  return { step: { seat, pawn, from: p[seat][pawn], how, via, to }, bumps, after };
}

function walk(p: Pawns, seat: Seat, pawn: number, n: number): Part | null {
  const from = p[seat][pawn];
  if (!onTrail(from)) return null;
  const via = n > 0 ? Math.min(SUMMIT, from + n) : Math.max(1, from + n);
  if (via === from) return null; // already at the foot of the trail
  return land(p, seat, pawn, n > 0 ? 'walk' : 'back', via);
}

// A friend other than the mover. Only square 1 can hold a friend and a rival at once.
const friend = (p: Pawns, seat: Seat, pawn: number, at: Spot) => p[seat].some((x, i) => i !== pawn && x === at);

const single = (key: string, part: Part): Move => ({
  key,
  steps: [part.step],
  bumps: part.bumps,
  swaps: null,
  label: describe([part.step]),
});

export function movesFor(p: Pawns, seat: Seat, card: CardKind): Move[] {
  const out: Move[] = [];
  const each = [...Array(PAWNS).keys()];
  const home = p[seat].indexOf(0);
  const forward = (n: number) => {
    for (const i of each) {
      const part = walk(p, seat, i, n);
      if (part) out.push(single(`${n > 0 ? 'w' : 'b'}${i}:${Math.abs(n)}`, part));
    }
  };

  if (card === '1' || card === '2') {
    const part = home >= 0 ? land(p, seat, home, 'out', 1) : null;
    if (part) out.push(single(`o${home}`, part));
    forward(Number(card));
  } else if (card === '4') forward(-4);
  else if (card === '7') {
    forward(7);
    for (const i of each)
      for (let n = 1; n < 7; n++) {
        const first = walk(p, seat, i, n);
        if (!first) continue;
        for (const j of each) {
          if (j === i) continue;
          const second = walk(first.after, seat, j, 7 - n);
          if (!second) continue;
          const steps = [first.step, second.step];
          out.push({
            key: `w${i}:${n},w${j}:${7 - n}`,
            steps,
            bumps: [...first.bumps, ...second.bumps],
            swaps: null,
            label: describe(steps),
          });
        }
      }
  } else if (card === '10') {
    forward(10);
    forward(-1);
  } else if (card === '11') {
    forward(11);
    for (const i of each) {
      const from = p[seat][i];
      if (!exposed(from)) continue;
      for (const r of rivals(p, seat)) {
        // Neither side may end up with two of its own on one square.
        if (r.at === from || friend(p, seat, i, r.at) || friend(p, r.seat, r.pawn, from)) continue;
        const step: Step = { seat, pawn: i, from, how: 'swap', via: r.at, to: r.at };
        out.push({
          key: `s${i}:${r.seat}.${r.pawn}`,
          steps: [step],
          bumps: [r],
          swaps: { seat: r.seat, pawn: r.pawn, from: r.at, to: from },
          label: describe([step]),
        });
      }
    }
  } else if (card === 'return') {
    const targets = home >= 0 ? rivals(p, seat).filter((r) => !friend(p, seat, home, r.at)) : [];
    for (const r of targets) {
      const step: Step = { seat, pawn: home, from: 0, how: 'return', via: r.at, to: r.at };
      out.push({ key: `r${home}:${r.seat}.${r.pawn}`, steps: [step], bumps: [r], swaps: null, label: describe([step]) });
    }
    if (!targets.length) forward(4);
  } else forward(Number(card));
  return out;
}

const square = (n: Spot) => (n === SUMMIT ? 'the summit' : `square ${n}`);
const capital = (s: string) => s[0].toUpperCase() + s.slice(1);

function phrase(s: Step): string {
  if (s.how === 'out') return 'send a courier out to square 1';
  if (s.how === 'return') return `from the depot to square ${s.to}`;
  if (s.how === 'swap') return `swap square ${s.from} with square ${s.to}`;
  const ridden = s.to > s.via ? `, climbs to ${s.to}` : s.to < s.via ? `, slides to ${s.to}` : '';
  return `${s.how === 'back' ? 'back from ' : ''}square ${s.from} to ${square(s.via)}${ridden}`;
}

const describe = (steps: Step[]) => capital(steps.map(phrase).join('; then '));
