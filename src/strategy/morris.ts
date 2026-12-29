import { controls, count, drawn, other, position, range, search, start, validated, winner, type Board, type Reversible } from './core';
import { render } from './table';

interface Morris extends Reversible {
  reserve: number[];
  remove: boolean;
}
// Clockwise from the upper left, outside ring first. Odd indices are
// midpoints. Each straight line contributes two links, never a diagonal.
const points = range(24);
export const mills: number[][] = [];
for (const corner of [0,2,4,6]) {
  mills.push([corner+1,corner+9,corner+17]);
  for (const ring of [0,8,16]) mills.push([corner + ring, corner + ring + 1, ring + (corner + 2) % 8]);
}
const neighbors = points.map(() => [] as number[]);
for (const [a,b,c] of mills) {
  neighbors[a].push(b);
  neighbors[b].push(a,c);
  neighbors[c].push(b);
}
const initial = (): Morris => ({ ...start(24), positions: [], reserve: [9,9], remove: false });
const inMill = (cells: number[], i: number) => mills.some(m => m.includes(i) && m.every(p => cells[p] === cells[i]));
function choices(s: Morris) {
  const { cells, turn, reserve } = s;
  if (s.remove) {
    const opponents = points.filter(i => cells[i] === 2 - turn);
    const exposed = opponents.filter(i => !inMill(cells, i));
    return exposed.length ? exposed : opponents;
  }
  const empty = points.filter(i => !cells[i]);
  if (reserve[turn]) return empty;
  const own = points.filter(i => cells[i] === turn + 1);
  if (own.length < 3) return [];
  return own.flatMap(i => (own.length === 3 ? empty : neighbors[i].filter(p => !cells[p])).map(p => (i + 1) * 24 + p));
}
const quiet = 100;
function move(s: Morris, action: number): Morris {
  if (!Number.isInteger(action) || (!s.remove && drawn(s, quiet)) || !choices(s).includes(action)) return s;
  const cells = s.cells.slice(), reserve = s.reserve.slice();
  const to = action % 24;
  if (s.remove) cells[to] = 0;
  else {
    if (reserve[s.turn]) reserve[s.turn]--;
    else cells[Math.floor(action / 24) - 1] = 0;
    cells[to] = s.turn + 1;
  }
  // One capture even for two simultaneous mills. Never record the transient
  // removal prompt as a position for repetition or quiet-turn counting.
  const remove = !s.remove && inMill(cells,to) && cells.includes(2 - s.turn);
  const turn = remove ? s.turn : other(s.turn);
  const next = { cells, reserve, turn, remove, positions: s.positions, history: [...s.history, action] };
  if (!remove) {
    const reset = s.remove || s.reserve[s.turn];
    next.positions = [...(reset ? [] : s.positions), position(next)];
  }
  return next;
}
function value(s: Morris) {
  if (!choices(s).length) return s.turn ? -10000 : 10000;
  if (!s.remove && drawn(s, quiet)) return 0;
  let score = (s.reserve[1] + count(s.cells,2) - s.reserve[0] - count(s.cells,1)) * 120;
  if (s.remove) score += s.turn ? 120 : -120;
  for (const m of mills) {
    const line = m.map(i => s.cells[i]);
    if (!line.includes(1)) score += [0,2,18,32][count(line,2)];
    if (!line.includes(2)) score -= [0,2,18,32][count(line,1)];
  }
  for (const i of points) {
    if (s.cells[i]) score += (s.cells[i] === 2 ? 1 : -1) * neighbors[i].filter(p => !s.cells[p]).length;
  }
  return score;
}
export { choices as morrisActions };

// A second ply sees the rival's mill, or our own removal if we just made one.
// Otherwise choose freely among legal placements, slides, flights or removals.
const seeReply = { easy: 0.105, normal: 0.21 };
export function morrisReply(s: Morris, level: 'easy' | 'normal', random: () => number): number {
  const legal = choices(s);
  if (legal.length === 1) return legal[0];
  if (random() < seeReply[level]) return search(s, choices, move, 2, value);
  return legal[Math.floor(random() * legal.length)];
}

export const morris: Board<Morris> = {
  id: 'morris', name: 'Nine Men’s Morris', modes: ['solo','together'], minutes: '10–20 min',
  blurb: 'Make mills of three to take rival pieces.',
  pitch: 'Place and then move pieces along the tracks. Line up three to capture, reducing your rival to two pieces or leaving them no move.',
  rules: [
    'You play ivory against the green computer, or Player 1 plays ivory. Ivory starts. Each side has nine pieces in reserve.',
    `${controls} Take turns placing one piece on any empty point until both reserves are empty.`,
    'On later turns pick a piece with a brass rim, then a marked neighbor along a track. Pick the piece again to cancel. With just three pieces left you can fly to any empty point.',
    'Fill three points on a single straight track to make a mill. Take one opposing piece, even for a double mill. Pieces in mills are protected unless all are in mills. Reopening and closing a mill counts again.',
    'Win if your rival has fewer than three pieces including reserves or is unable to move on their turn. A third occurrence of a position with the same side to play, or 50 turns each without a capture after placement, draws.',
  ],
  initial, turn: s => s.turn, move, valid: validated(initial, move, 18 + 14 * (quiet + 1)),
  result(s, mode) {
    if (!choices(s).length) return winner(other(s.turn), mode);
    return !s.remove && drawn(s, quiet) ? 'Draw' : null;
  },
  cpu: s => search(s, choices, move, choices(s).length > 24 ? 2 : 3, value),
  render(root, s, ctx) {
    const placing = s.reserve.some(Boolean);
    const flying = !placing && count(s.cells, s.turn + 1) === 3;
    const highlights = mills.filter(m => s.cells[m[0]] && m.every(i => s.cells[i] === s.cells[m[0]])).flat();
    render(root, s, ctx, {
      id: 'morris', size: 7, names: ['Ivory','Green'], actions: !s.remove && drawn(s, quiet) ? [] : choices(s), highlights,
      stride: placing || s.remove ? undefined : 24, goal: placing ? 'In hand' : 'On board',
      hint: s.remove ? 'Mill! Take a piece' : placing ? 'Place a piece' : flying ? 'Fly a piece' : 'Slide a piece',
      scores: [1,2].map(n => String(placing ? s.reserve[n-1] : count(s.cells,n))),
    });
  },
};
