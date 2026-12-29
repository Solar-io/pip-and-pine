import type { Seat } from '../contract';
import { shuffle } from './lexicon';
import { loomAccepts } from './loom-list';

export const size = 15, center = 112, capacity = 7;
export const supply = 'AAAAAAAAAABBCCDDDDEEEEEEEEEEEEEFFGGGHHIIIIIIIIJKKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSSSTTTTTTUUUUVVWWXYYZ??';
// Draw two word seeds from the same finite inventory. Each pair fits, even
// identical seeds. Three random tiles per hand keep the opening choices open.
const seeds = ['PINE', 'MINT', 'ROSE', 'LEAF', 'SAND', 'TIDE', 'WEST', 'RAIN', 'COVE'];
export function dealRacks(random = Math.random) {
  const draw = () => seeds[Math.floor(random() * seeds.length)];
  const a = draw(), b = draw();
  let pool = supply;
  for (const c of a + b) pool = pool.replace(c, '');
  const rest = shuffle(pool, random);
  return a + rest.slice(0, 3) + b + rest.slice(3);
}
export function value(c: string) {
  if (!/^[A-Z]$/.test(c)) return 0; // assigned wilds stay lowercase on the cloth
  if ('JQXZ'.includes(c)) return 7;
  if ('KVWY'.includes(c)) return 4;
  if ('BCFHP'.includes(c)) return 3;
  return 'DGM'.includes(c) ? 2 : 1;
}
export type Stitch = { at: number; letter: string };
export type LoomAction = { type: 'play'; tiles: Stitch[] } | { type: 'swap'; letters: string } | { type: 'pass' };
export type Loom = {
  deal: string;
  moves: LoomAction[];
  board: string;
  hands: string[];
  bag: string;
  score: number[];
  idle: number;
  trades: number[];
  motifs: number[];
  last: string;
};
export function setup(deal: string): Loom {
  return {
    deal, board: '.'.repeat(size * size), hands: [deal.slice(0, capacity), deal.slice(capacity, 2 * capacity)],
    bag: deal.slice(2 * capacity), moves: [], score: [0, 0], idle: 0, trades: [0, 0], motifs: [0, 0],
    last: 'Cover the center flower',
  };
}
export const seat = (s: Loom) => s.moves.length % 2 as Seat;
// The outgoing rack can only empty immediately after its owner moved. This
// reads just a public count, never even a letter from the hidden rack.
export const finished = (s: Loom) => s.idle >= 4 || (!s.bag.length && !s.hands[1 - seat(s)].length);
export const tradesLeft = (s: Loom) => 2 - s.trades[seat(s)];
export function step(i: number, d: number) {
  const j = i + d;
  return j < 0 || j >= size * size || (Math.abs(d) === 1 && Math.floor(i / size) !== Math.floor(j / size)) ? -1 : j;
}
export const axes = [1, size];
export function touches(board: string, i: number) {
  return [1, -1, size, -size].some(d => {
    const j = step(i, d);
    return j >= 0 && board[j] !== '.';
  });
}
export function line(board: string, at: number, d: number) {
  let first = at;
  while (step(first, -d) >= 0 && board[step(first, -d)] !== '.') first = step(first, -d);
  let word = '';
  for (let i = first; i >= 0 && board[i] !== '.'; i = step(i, d)) word += board[i];
  return { first, word: word.toUpperCase() };
}

// Long alternating warp bands with little paired knots off the center seam.
// New leaf stamps multiply a tile in *each* word; a spool pays just once.
export function premium(i: number) {
  const x = Math.abs(i % size - 7), y = Math.abs(Math.floor(i / size) - 7);
  if ((x === 6 && y === 2) || (y === 6 && x === 2) || x === 7 && y === 7) return '3L';
  if (x === y && (x === 2 || x === 5) || x + y === 7 && (x === 3 || y === 3)) return '+6';
  if (x + y === 5 || (x === 1 && y === 7) || (x === 7 && y === 1)) return '2L';
  return '';
}
export const patterns = [
  { name: 'Ribbon', hint: '5+ across', bonus: 5 },
  { name: 'Tassel', hint: '5+ down', bonus: 5 },
  { name: 'Lace', hint: 'Form 3+ words', bonus: 7 },
  { name: 'Braid', hint: 'Lay 3+ different vowels', bonus: 6 },
  { name: 'Loop', hint: 'Reuse 2 old tiles in one word', bonus: 6 },
  { name: 'Fringe', hint: 'Lay a tile on an outer edge', bonus: 6 },
];
// Two independent shuttles. A claim advances only its own shuttle, so leaving
// an awkward target for a rival has consequences beyond this pair of turns.
export function goals(s: Loom) {
  return s.motifs.map((count, i) => patterns[(2 * count + i) % patterns.length]);
}
export type Preview = {
  error: string; score: number; words: string[]; points: number[]; bonus: number; motif: number;
  spools: number; sweep: number; board: string;
};
export const physical = (letter: string) => letter === letter.toUpperCase() ? letter : '?';
export function preview(s: Loom, tiles: Stitch[]): Preview {
  const fail = (error: string): Preview => ({ error, score: 0, words: [], points: [], bonus: 0, motif: -1, spools: 0, sweep: 0, board: s.board });
  if (finished(s)) return fail('The cloth is complete');
  if (!Array.isArray(tiles) || !tiles.length || tiles.length > capacity) return fail('Place 1–7 letters');
  let hand = s.hands[seat(s)], board = s.board;
  for (const t of tiles) {
    if (!t || !Number.isInteger(t.at) || t.at < 0 || t.at >= board.length || board[t.at] !== '.' || typeof t.letter !== 'string' || !/^[a-zA-Z]$/.test(t.letter))
      return fail('Use one letter per empty square');
    const source = physical(t.letter);
    if (!hand.includes(source)) return fail('Use only your rack letters');
    hand = hand.replace(source, '');
    board = board.slice(0, t.at) + t.letter + board.slice(t.at + 1);
  }
  const at = tiles[0].at;
  const across = tiles.every(t => Math.floor(t.at / size) === Math.floor(at / size));
  const down = tiles.every(t => t.at % size === at % size);
  if (!across && !down) return fail('Place in one row or column');
  if (s.board[center] === '.') {
    if (board[center] === '.') return fail('Cover the center flower');
  } else if (!tiles.some(t => touches(s.board, t.at))) return fail('Connect to woven letters');
  const dir = across && (tiles.length > 1 || line(board, at, 1).word.length > 1) ? 1 : size;
  const main = line(board, at, dir);
  if (tiles.some(t => t.at < main.first || t.at > main.first + dir * (main.word.length - 1)))
    return fail('Close the gap between letters');
  const words: string[] = [], points: number[] = [];
  let old = 0;
  function count(run: ReturnType<typeof line>, d: number) {
    let sum = 0, reused = 0;
    for (let k = 0; k < run.word.length; k++) {
      const i = run.first + k * d;
      if (s.board[i] !== '.') reused++;
      const mark = s.board[i] === '.' ? premium(i) : '';
      sum += value(board[i]) * (mark === '2L' ? 2 : mark === '3L' ? 3 : 1);
    }
    old = Math.max(old, reused);
    words.push(run.word);
    points.push(sum);
  }
  count(main, dir);
  for (const t of tiles) {
    const other = dir === 1 ? size : 1;
    const cross = line(board, t.at, other);
    if (cross.word.length > 1) count(cross, other);
  }
  for (const word of words) {
    if (word.length < 2) return fail('Make a word of at least 2 letters');
    if (!loomAccepts(word)) return fail(`${word} is not in the list`);
  }
  const matches = [
    main.word.length >= 5 && dir === 1, main.word.length >= 5 && dir === size, words.length >= 3,
    new Set(tiles.map(t => t.letter.toUpperCase()).filter(c => 'AEIOU'.includes(c))).size >= 3,
    old >= 2, tiles.some(t => [0, 14].includes(t.at % size) || t.at < size || t.at >= size * (size - 1)),
  ];
  let bonus = 0, motif = -1;
  goals(s).forEach((pattern, i) => {
    if (matches[patterns.indexOf(pattern)] && pattern.bonus > bonus) { bonus = pattern.bonus; motif = i; }
  });
  const sweep = tiles.length === capacity ? 22 : 0;
  const spools = tiles.filter(t => premium(t.at) === '+6').length * 6;
  const score = points.reduce((sum, p) => sum + p, bonus + spools + sweep);
  return { error: '', score, words, points, bonus, motif, spools, sweep, board };
}

export function loomMove(s: Loom, a: LoomAction): Loom {
  if (finished(s) || !a || typeof a !== 'object' || Array.isArray(a)) return s;
  const player = seat(s), hands = s.hands.slice(), score = s.score.slice(), motifs = s.motifs.slice();
  let bag = s.bag, board = s.board, idle = s.idle, trades = s.trades.slice(), last: string, action: LoomAction;
  if (a.type === 'play') {
    const check = preview(s, a.tiles);
    if (check.error) return s;
    board = check.board;
    for (const t of a.tiles) hands[player] = hands[player].replace(physical(t.letter), '');
    score[player] += check.score;
    idle = 0;
    trades = [0, 0];
    const bonus = check.motif < 0 ? '' : ` · ${goals(s)[check.motif].name} +${check.bonus}`;
    if (check.motif >= 0) motifs[check.motif]++;
    last = `${check.words.join(' + ')} · +${check.score}${bonus}`;
    action = { type: 'play', tiles: a.tiles.map(({ at, letter }) => ({ at, letter })) };
  } else if (a.type === 'swap') {
    if (!tradesLeft(s) || typeof a.letters !== 'string' || !a.letters.length || a.letters.length > capacity || bag.length < a.letters.length) return s;
    if (!/^[A-Z?]+$/.test(a.letters)) return s;
    for (const letter of a.letters) {
      if (!hands[player].includes(letter)) return s;
      hands[player] = hands[player].replace(letter, '');
    }
    trades[player]++;
    idle = 0;
    bag += a.letters;
    last = `Exchanged ${a.letters.length}`;
    action = { type: 'swap', letters: a.letters };
  } else if (a.type === 'pass') {
    last = 'Passed';
    idle++;
    action = { type: 'pass' };
  } else return s;
  const draw = Math.min(bag.length, capacity - hands[player].length);
  hands[player] += bag.slice(0, draw);
  if (idle === 4 || hands.includes('')) {
    const costs = hands.map(h => [...h].reduce((sum, c) => sum + value(c), 0));
    for (let i = 0; i < 2; i++) score[i] -= costs[i];
    const out = hands.includes('');
    if (out) score[player] += costs[1 - player];
    last += ` · ${out ? 'Rack out' : 'Four passes'} · rack costs ${costs.join(' / ')}${out ? ` · finisher +${costs[1 - player]}` : ''}`;
  }
  return { ...s, moves: [...s.moves, action], hands, board, score, idle, trades, motifs, last, bag: bag.slice(draw) };
}

// Each scoring turn permanently spends at least one tile. Between scores the
// two players can each trade twice, with at most three passes before each
// trade and four more at the end. This bounds replay, not the match clock.
export const historyBound = supply.length * 20 + 20;
const sorted = (text: string) => [...text].sort().join('');
function valid(s: Loom) {
  if (Array.isArray(s) || typeof s?.deal !== 'string' || s.deal.length !== supply.length || sorted(s.deal) !== sorted(supply) ||
      !seeds.includes(s.deal.slice(0, 4)) || !seeds.includes(s.deal.slice(7, 11)) ||
      !Array.isArray(s.moves) || s.moves.length > historyBound || Object.keys(s).length !== 10) return false;
  let r = setup(s.deal);
  for (const a of s.moves) {
    if (!a || typeof a !== 'object' || Array.isArray(a) || Object.keys(a).length !== (a.type === 'pass' ? 1 : 2)) return false;
    if (a.type === 'play' && (!Array.isArray(a.tiles) || a.tiles.length > capacity ||
        a.tiles.some(t => !t || typeof t !== 'object' || Array.isArray(t) || Object.keys(t).length !== 2))) return false;
    const next = loomMove(r, a);
    if (next === r) return false;
    r = next;
  }
  return r.board === s.board && r.bag === s.bag && r.idle === s.idle && r.last === s.last &&
    [s.hands, s.score, s.motifs, s.trades].every(pair => Array.isArray(pair) && pair.length === 2) &&
    r.hands.every((hand, i) => hand === s.hands[i] && r.score[i] === s.score[i] && r.trades[i] === s.trades[i] && r.motifs[i] === s.motifs[i]);
}
export const replayValid = (s: unknown) => valid(s as Loom);
