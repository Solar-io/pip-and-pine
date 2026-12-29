import type { Game, Seat } from '../contract';
import { other, player, range } from '../strategy/core';
import { renderChess } from './chess-table';
import { record } from './table';

// a8 = 0. White is positive. Rights are indexed by rook corner.
export const names = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
const corners = [63, 56, 7, 0];
const sign = (turn: Seat) => (turn ? -1 : 1);
const row = (i: number) => i >> 3;
export const square = (i: number) => 'abcdefgh'[i % 8] + (8 - row(i));
export interface Position {
  cells: number[];
  turn: Seat;
  rights: number;
  ep: number;
}
interface Chess extends Position {
  history: string;
  positions: string[];
}
export interface Move {
  from: number;
  to: number;
  promote: number;
}
export const notation = (m: Move) => square(m.from) + square(m.to) + '  nbrq'[m.promote].trim();
const straight = [
  [0, 1],
  [0, -1],
  [1, 0],
  [-1, 0],
];
const diagonal = [
  [1, 1],
  [1, -1],
  [-1, -1],
  [-1, 1],
];
const rays = [...straight, ...diagonal];
const jumps = diagonal.flatMap(([x, y]) => [
  [x * 2, y],
  [x, y * 2],
]);
function offset(i: number, dx: number, dy: number) {
  const x = (i % 8) + dx,
    y = row(i) + dy;
  return x < 0 || x > 7 || y < 0 || y > 7 ? -1 : x + y * 8;
}
const knights = range(64).map((i) => jumps.map(([dx, dy]) => offset(i, dx, dy)).filter((t) => t >= 0));
const lines = range(64).map((i) =>
  rays.map(([dx, dy]) => {
    const line: number[] = [];
    for (let t = offset(i, dx, dy); t >= 0; t = offset(t, dx, dy)) line.push(t);
    return line;
  }),
);

// Attacks are geometric: pinned men still guard squares against the king.
export function attacked(cells: number[], at: number, side: Seat) {
  const us = sign(side);
  if (knights[at].some((i) => cells[i] === 2 * us)) return true;
  for (let d = 0; d < 8; d++) {
    for (const i of lines[at][d]) {
      const p = cells[i] * us;
      if (!p) continue;
      if (p === 5 || p === (d < 4 ? 4 : 3)) return true;
      if (i === lines[at][d][0] && (p === 6 || (p === 1 && d >= 4 && rays[d][1] === us))) return true;
      break;
    }
  }
  return false;
}
export const checked = (s: Position) => attacked(s.cells, s.cells.indexOf(sign(s.turn) * 6), other(s.turn));
function pseudo(s: Position, from: number) {
  const moves: Move[] = [];
  const us = sign(s.turn),
    piece = s.cells[from] * us;
  function add(to: number) {
    if (to < 0 || to >= 64 || s.cells[to] * us > 0) return;
    if (piece === 1 && (to < 8 || to >= 56))
      for (const promote of [5, 4, 3, 2]) moves.push({ from, to, promote });
    else moves.push({ from, to, promote: 0 });
  }
  if (piece === 1) {
    const front = from - us * 8;
    if (!s.cells[front]) {
      add(front);
      if (row(from) === (s.turn ? 1 : 6) && !s.cells[front - us * 8]) add(front - us * 8);
    }
    for (const dx of [-1, 1]) {
      const to = offset(from, dx, -us);
      if (to >= 0 && (to === s.ep || s.cells[to] * us < 0)) add(to);
    }
  } else if (piece === 2) knights[from].forEach(add);
  else if (piece === 6) {
    for (const line of lines[from]) if (line.length) add(line[0]);
    if (from === (s.turn ? 4 : 60) && !checked(s))
      for (const dx of [1, -1]) {
        const rook = from + (dx === 1 ? 3 : -4);
        if (
          s.rights & (1 << corners.indexOf(rook)) &&
          s.cells[rook] === 4 * us &&
          !s.cells[from + dx] &&
          !s.cells[from + 2 * dx] &&
          (dx === 1 || !s.cells[from - 3]) &&
          !attacked(s.cells, from + dx, other(s.turn))
        )
          add(from + 2 * dx);
      }
  } else if (piece > 0) {
    for (let d = 0; d < 8; d++) {
      if ((piece === 3 && d < 4) || (piece === 4 && d >= 4)) continue;
      for (const to of lines[from][d]) {
        add(to);
        if (s.cells[to]) break;
      }
    }
  }
  return moves;
}
export function apply(s: Position, { from, to, promote }: Move): Position {
  const cells = s.cells.slice(),
    p = Math.abs(cells[from]);
  cells[to] = promote ? sign(s.turn) * promote : cells[from];
  cells[from] = 0;
  if (p === 1 && to === s.ep) cells[to + 8 * sign(s.turn)] = 0;
  let rights = s.rights;
  if (p === 6) {
    rights &= s.turn ? 3 : 12;
    if (Math.abs(to - from) === 2) {
      const rook = from + (to > from ? 3 : -4);
      cells[(to + from) / 2] = cells[rook];
      cells[rook] = 0;
    }
  }
  for (let n = 0; n < 4; n++) if (from === corners[n] || to === corners[n]) rights &= ~(1 << n);
  return {
    cells,
    turn: other(s.turn),
    rights,
    ep: p === 1 && Math.abs(to - from) === 16 ? (to + from) / 2 : -1,
  };
}
function safe(s: Position, m: Move) {
  const next = apply(s, m);
  return !attacked(next.cells, next.cells.indexOf(sign(s.turn) * 6), next.turn);
}
export function legal(s: Position) {
  const moves: Move[] = [];
  for (let i = 0; i < 64; i++)
    if (s.cells[i] * sign(s.turn) > 0) for (const m of pseudo(s, i)) if (safe(s, m)) moves.push(m);
  return moves;
}
// An unusable en passant target does not distinguish otherwise identical positions.
function key(s: Position) {
  const ep =
    s.ep >= 0 &&
    [-1, 1].some((dx) => {
      const from = offset(s.ep, dx, sign(s.turn));
      return s.cells[from] === sign(s.turn) && safe(s, { from, to: s.ep, promote: 0 });
    })
      ? s.ep
      : -1;
  return `${s.turn}/${s.rights}/${ep}/` + s.cells.map((p) => 'kqrbnp.PNBRQK'[6 + p]).join('');
}
function initial(): Chess {
  const rank = [4, 2, 3, 5, 6, 3, 2, 4];
  const s: Chess = {
    cells: [...rank.map((p) => -p), ...Array(8).fill(-1), ...Array(32).fill(0), ...Array(8).fill(1), ...rank],
    turn: 0,
    rights: 15,
    ep: -1,
    history: '',
    positions: [],
  };
  s.positions.push(key(s));
  return s;
}
function insufficient(s: Position) {
  let bishops = 0,
    minors = 0;
  for (let i = 0; i < 64; i++) {
    const p = Math.abs(s.cells[i]);
    if (!p || p === 6) continue;
    if (p !== 2 && p !== 3) return false;
    minors++;
    if (p === 3) bishops |= 1 << ((row(i) + i) % 2);
  }
  return minors < 2 || ((bishops === 1 || bishops === 2) && !s.cells.some((p) => Math.abs(p) === 2));
}
function draw(s: Chess) {
  if (insufficient(s)) return 'Draw · insufficient material';
  if (s.positions.length > 100) return 'Draw · 50 moves';
  if (s.positions.filter((k) => k === s.positions.at(-1)).length >= 3) return 'Draw · repetition';
  return null;
}
function result(s: Chess) {
  return legal(s).length
    ? draw(s)
    : checked(s)
      ? `Checkmate · ${s.turn ? 'White' : 'Black'} wins`
      : 'Draw · stalemate';
}
function move(s: Chess, action: string) {
  if (typeof action !== 'string' || !/^([a-h][1-8]){2}[qrbn]?$/.test(action) || draw(s)) return s;
  const from = action.charCodeAt(0) - 97 + (8 - Number(action[1])) * 8;
  const m = pseudo(s, from).find((m) => notation(m) === action);
  if (!m || !safe(s, m)) return s;
  const next = apply(s, m);
  const positions = s.cells[m.to] || Math.abs(s.cells[from]) === 1 ? [] : s.positions;
  return { ...next, history: s.history + action, positions: [...positions, key(next)] };
}
function valid(value: unknown) {
  if (
    !record(value, 'cells ep history positions rights turn') ||
    typeof value.history !== 'string' ||
    value.history.length > 26000 ||
    !Array.isArray(value.cells) ||
    value.cells.length !== 64 ||
    !Array.isArray(value.positions) ||
    value.positions.length > 101
  )
    return false;
  let s = initial();
  for (let i = 0; i < value.history.length;) {
    // b can be a file or a promotion. Only a pawn reaching the last rank
    // consumes the fifth character.
    const from = value.history.charCodeAt(i) - 97 + (8 - Number(value.history[i + 1])) * 8;
    const len = Math.abs(s.cells[from]) === 1 && /[18]/.test(value.history[i + 3] ?? '') ? 5 : 4;
    const next = move(s, value.history.slice(i, i + len));
    if (next === s) return false;
    s = next;
    i += len;
  }
  return (
    s.turn === value.turn &&
    s.ep === value.ep &&
    s.rights === value.rights &&
    s.cells.every((p, i) => p === (value.cells as unknown[])[i]) &&
    value.positions.length === s.positions.length &&
    s.positions.every((k, i) => k === (value.positions as unknown[])[i])
  );
}

const prices = [0, 100, 315, 330, 500, 900, 0];
function value(s: Position) {
  let score = 0;
  s.cells.forEach((piece, i) => {
    if (!piece) return;
    const p = Math.abs(piece),
      centre = 7 - Math.abs((i % 8) - 3.5) - Math.abs(row(i) - 3.5);
    const bonus =
      p === 1
        ? (piece > 0 ? 6 - row(i) : row(i) - 1) * 7 + centre * 2
        : p === 6
          ? -centre * 4
          : centre * (p <= 3 ? 6 : 1);
    score += Math.sign(piece) * (prices[p] + bonus);
  });
  return sign(s.turn) * score;
}
// Negamax, captures first. Score active pieces and material after three plies.
function cpu(s: Chess) {
  let pick = '';
  function visit(p: Position, depth: number, alpha: number, beta: number, positions: string[]): number {
    const actions = legal(p);
    if (!actions.length) return checked(p) ? -100000 - depth : 0;
    if (
      positions.length > 100 ||
      insufficient(p) ||
      positions.filter((k) => k === positions.at(-1)).length >= 3
    )
      return 0;
    if (!depth) return value(p);
    const priority = (m: Move) => prices[Math.abs(p.cells[m.to])] + prices[m.promote];
    actions.sort((a, b) => priority(b) - priority(a));
    for (const m of actions) {
      const next = apply(p, m);
      const keys = p.cells[m.to] || Math.abs(p.cells[m.from]) === 1 ? [] : positions;
      const score = -visit(next, depth - 1, -beta, -alpha, [...keys, key(next)]);
      if (score > alpha) {
        alpha = score;
        if (p === s) pick = notation(m);
      }
      if (alpha >= beta) break;
    }
    return alpha;
  }
  visit(s, 3, -Infinity, Infinity, s.positions);
  return pick;
}
// One tactical reply, not the full three-ply search. Occasionally miss a
// hanging piece; score noise is in the same centipawns as the hard evaluator.
const tactics = {
  easy: { seeReply: 0.03, noise: 685 },
  normal: { seeReply: 0.55, noise: 150 },
};
export function chessReply(s: Chess, level: 'easy' | 'normal', random: () => number): string {
  const { seeReply, noise } = tactics[level];
  const look = random() < seeReply;
  let pick = '', best = -Infinity;
  for (const m of legal(s)) {
    const next = apply(s, m);
    const replies = legal(next);
    if (!replies.length && checked(next)) return notation(m);
    let score = 0;
    if (replies.length && !insufficient(next)) {
      score = -value(next);
      if (look) {
        let loss = 0;
        for (const reply of replies) {
          const capture = reply.to === next.ep && Math.abs(next.cells[reply.from]) === 1
            ? prices[1] : prices[Math.abs(next.cells[reply.to])];
          loss = Math.max(loss, capture + (reply.promote ? prices[reply.promote] - prices[1] : 0));
        }
        score -= loss;
      }
    }
    score += random() * noise;
    if (score > best) {
      best = score;
      pick = notation(m);
    }
  }
  return pick;
}

export const chess: Game<Chess, string> = {
  id: 'chess',
  name: 'Chess',
  modes: ['solo', 'together'],
  minutes: '10–40 min',
  blurb: 'Bring the rival king to checkmate.',
  pitch: 'Move one piece at a time to attack the opposing king. Win by giving check with no legal escape.',
  rules: [
    'White starts at the bottom (you or Player 1). Black is the computer or Player 2. Select a piece marked in gold, then a marked square. Select again to cancel. Use Tab or arrows and Enter or Space on a keyboard.',
    'Rooks slide in straight lines, bishops diagonally and queens both ways. Stop on a rival to capture it. Only knights can leap: two squares along one axis and one across. Kings step one square in any direction.',
    'Pawns step forward into space, optionally two on their first move. They capture one step diagonally forward. On the last rank choose queen, rook, bishop or knight. Immediately after an enemy pawn steps two past yours, you may capture it as though it stepped one (en passant).',
    'Castle by moving the king two squares toward an unmoved rook on a clear path. The rook hops to the other side. Your king must not have moved, be in check, cross an attacked square or end under attack.',
    'Never leave your king under attack (check). Check with no escape wins for the attacker. No moves without check is stalemate. Draws are automatic here for insufficient mating material, three occurrences of a position with the same rights and turn, or 50 moves by each side without a capture or pawn move.',
  ],
  initial,
  valid,
  turn: (s) => s.turn,
  result,
  move,
  cpu,
  render(root, s, ctx) {
    const end = result(s),
      check = checked(s);
    renderChess(
      root,
      s,
      ctx,
      end ? [] : legal(s),
      end || `${s.turn ? 'Black' : 'White'} · ${player(s.turn, ctx.mode)}`,
      check,
    );
  },
};
