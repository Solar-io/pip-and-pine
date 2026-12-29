import { controls, count, other, range, start, validated, winner, type Board, type State } from './core';
import { render } from './table';

// Five rows of four horizontal edges, then four rows of five vertical
// edges. The final sixteen cells record box owners independently of edges.
const edges = range(40);
const boxes = range(16).map(i => {
  const left = 20 + i + Math.floor(i / 4);
  return [i, i + 4, left, left + 1];
});
const touching = edges.map(e => range(16).filter(i => boxes[i].includes(e)));
const initial = () => start(56);
const scores = (s: State) => [1,2].map(n => count(s.cells.slice(40), n));
function draw(s: State, edge: number) {
  if (!Number.isInteger(edge) || edge < 0 || edge >= 40 || s.cells[edge]) return s;
  const cells = s.cells.slice();
  cells[edge] = s.turn + 1;
  let turn = other(s.turn);
  for (const i of touching[edge]) {
    if (boxes[i].every(e => cells[e])) {
      cells[40 + i] = s.turn + 1;
      turn = s.turn;
    }
  }
  return { cells, turn, history: [...s.history, edge] };
}

export function dotsReply(s: State, level: 'easy' | 'normal', random: () => number) {
  // Both take free boxes. Normal sometimes follows the full closure chain
  // and otherwise avoids giving away a third side on adjacent boxes.
  if (level === 'normal' && random() < 0.55) return computer(s);
  const careful = level === 'normal' || random() < 0.77;
  const remaining = boxes.map(box => box.reduce((n, e) => n + Number(!s.cells[e]), 0));
  let best = -Infinity;
  const choices: number[] = [];
  for (const edge of edges) {
    if (s.cells[edge]) continue;
    let score = 0;
    for (const i of touching[edge]) {
      if (remaining[i] === 1) score += 3;
      if (careful && remaining[i] === 2) score--;
    }
    if (score > best) { best = score; choices.length = 0; }
    if (score === best) choices.push(edge);
  }
  return choices[Math.floor(random() * choices.length)];
}

function computer(s: State) {
  // Prefer doubles, then safe edges. If all moves give away a box, count
  // how far the opponent can follow forced closures down the chain.
  function cost(edge: number) {
    const next = draw(s, edge);
    if (next.turn === s.turn) return -100 * touching[edge].filter(i => next.cells[40 + i]).length;
    const cells = next.cells;
    let given = 0, more = true;
    while (more) {
      more = false;
      boxes.forEach((box, i) => {
        if (cells[i + 40]) return;
        const open = box.filter(e => !cells[e]);
        if (open.length > 1) return;
        cells[i + 40] = 1;
        if (open.length) cells[open[0]] = 1;
        given++;
        more = true;
      });
    }
    return given;
  }
  let best = Infinity, pick = -1;
  for (const edge of edges) {
    if (s.cells[edge]) continue;
    const score = cost(edge);
    if (score < best) { best = score; pick = edge; }
  }
  return pick;
}
export const dots: Board = {
  id: 'dots', name: 'Dots & Boxes', modes: ['solo','together'], minutes: '3–8 min',
  blurb: 'Join the dots and claim the most boxes.',
  pitch: 'Draw a line between two neighboring dots. Close a box to claim it and play again, aiming to finish with the most boxes.',
  rules: [
    'You draw orange against the green computer, or Player 1 draws orange. Orange starts.',
    `${controls} Choose a dotted edge to join two neighbors across or down. A solid line can’t be used twice.`,
    'Draw the last side of a box to take it, no matter who drew the other sides. You must play again. One line can earn two boxes.',
    'After all 40 edges are filled, the most boxes wins. Eight each is a draw.',
  ],
  initial, move: draw, turn: s => s.turn, cpu: computer, valid: validated(initial, draw, 40),
  result(s, mode) {
    if (s.history.length < 40) return null;
    const [a,b] = scores(s);
    return `${a === b ? 'Draw' : winner(a > b ? 0 : 1, mode)} · ${a}–${b}`;
  },
  render(root, s, ctx) {
    const last = s.history.at(-1);
    render(root, s, ctx, {
      id: 'dots', size: 5, names: ['Orange','Green'], actions: edges.filter(i => !s.cells[i]),
      hint: last !== undefined && s.cells[last] === s.turn + 1 ? 'Box closed! Go again' : 'Join two dots',
      goal: 'Most boxes wins', scores: scores(s).map(String),
    });
  },
};
