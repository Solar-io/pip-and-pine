import type { Game } from '../contract';
import { arrows, art, button, record, table } from './table';

// A terraced cedar. Each tier is centered and supported, without half tiles.
const slots = [
  [4, 6, 8, 8, 8, 6, 4],
  [0, 0, 4, 6, 6, 4],
  [0, 0, 0, 4, 4],
].flatMap((rows, z) =>
  rows.flatMap((n, y) => Array.from({ length: n }, (_, i) => ({ x: i + (8 - n) / 2, y, z }))),
);
const neighbors = slots.map(({ x, y, z }) => ({
  above: slots.findIndex((t) => t.y === y && t.x === x && t.z === z + 1),
  left: slots.findIndex((t) => t.y === y && t.x === x - 1 && t.z === z),
  right: slots.findIndex((t) => t.y === y && t.x === x + 1 && t.z === z),
}));
export function free(tiles: number[], i: number) {
  if (!tiles[i]) return false;
  const { above, left, right } = neighbors[i];
  return !tiles[above] && (!tiles[left] || !tiles[right]);
}
const faces = [
  '',
  'One ring',
  'Two rings',
  'Three rings',
  'Four rings',
  'Five rings',
  'Six rings',
  'One bamboo',
  'Two bamboo',
  'Three bamboo',
  'Four bamboo',
  'Five bamboo',
  'Six bamboo',
  'Pine',
  'Sun',
  'Plum blossom',
  'Swallow',
  'Moon',
  'Acorn',
];
interface Garden {
  tiles: number[];
  order: number[];
  pairs: number[];
}
function take(a: number[]) {
  return a.splice(Math.floor(Math.random() * a.length), 1)[0];
}
function initial(): Garden {
  const tiles = slots.map(() => 1),
    order: number[] = [],
    pairs: number[] = [];
  const bag = Array.from({ length: 36 }, (_, i) => 1 + (i % 18));
  // Peel whole pairs of ends. Interleave two rows to avoid a mirror solution.
  // Save the certificate of solvability, independent of subsequent choices.
  while (bag.length) {
    const ends = slots.map((_, i) => i).filter((i) => free(tiles, i));
    const choices = ends.flatMap((a) =>
      ends.filter((b) => a < b && slots[a].y === slots[b].y && slots[a].z === slots[b].z).map((b) => [a, b]),
    );
    const [a, b] = choices.splice(Math.floor(Math.random() * choices.length), 1)[0];
    const group = [a, b];
    if (choices.length && Math.random() < 0.8) {
      const [c, d] = choices[Math.floor(Math.random() * choices.length)];
      group.splice(1, 0, c, d);
    }
    for (const i of group) tiles[i] = 0;
    order.push(...group);
    for (let k = 0; k < group.length; k += 2) pairs.push(take(bag));
  }
  order.forEach((i, k) => (tiles[i] = pairs[k >> 1]));
  return { tiles, order, pairs };
}
export function matches(s: Garden) {
  const open = s.tiles.map((_, i) => i).filter((i) => free(s.tiles, i));
  return open.flatMap((a) => open.filter((b) => b > a && s.tiles[a] === s.tiles[b]).map((b) => [a, b]));
}
function result(s: Garden) {
  if (!s.tiles.some(Boolean)) return 'Garden cleared!';
  return matches(s).length ? null : 'No pairs left · try Undo';
}
function move(s: Garden, pair: number[]) {
  if (!Array.isArray(pair) || pair.length !== 2 || !pair.every(Number.isInteger)) return s;
  const [a, b] = pair;
  if (a === b || !free(s.tiles, a) || !free(s.tiles, b) || s.tiles[a] !== s.tiles[b]) return s;
  const tiles = s.tiles.slice();
  tiles[a] = tiles[b] = 0;
  return { ...s, tiles };
}
function valid(value: unknown) {
  if (!record(value, 'order pairs tiles')) return false;
  const { order, pairs, tiles } = value;
  if (
    !Array.isArray(tiles) ||
    tiles.length !== 72 ||
    !Array.isArray(order) ||
    order.length !== 72 ||
    !Array.isArray(pairs) ||
    pairs.length !== 36 ||
    !order.every((i) => Number.isInteger(i) && i >= 0 && i < 72) ||
    new Set(order).size !== 72 ||
    !pairs.every((i) => Number.isInteger(i) && i >= 1 && i <= 18)
  )
    return false;
  const proof = slots.map(() => 1);
  for (let k = 0; k < 72; k += 2) {
    const a = order[k],
      b = order[k + 1],
      face = pairs[k >> 1];
    if (!free(proof, a) || !free(proof, b) || pairs.filter((i) => i === face).length !== 2) return false;
    for (const i of [a, b]) if (tiles[i] !== 0 && tiles[i] !== face) return false;
    proof[a] = proof[b] = 0;
  }
  for (const face of pairs) if (tiles.filter((t) => t === face).length % 2) return false;
  // Reverse check: every removed tile can be peeled from the original stack.
  const full = slots.map(() => 1);
  for (const i of order)
    if (!tiles[i]) {
      if (!free(full, i)) return false;
      full[i] = 0;
    }
  return true;
}

const forest = [
  '<path fill="#116052" d="M20 3 34 22 27 21 37 36H23V43H17V36H3L13 21 6 22Z"/><path stroke="#f7ce5b" stroke-width="2" fill="none" d="M20 14V34M12 27L20 31 28 27"/>',
  '<path fill="#d64027" d="M20 1 24 11 33 7 31 17 40 23 31 28 33 39 24 35 20 45 16 35 7 39 9 28 0 23 9 17 7 7 16 11Z"/><circle cx="20" cy="23" r="10" fill="#ffd25d"/>',
  `<g fill="#bd3035">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="20" cy="13" rx="8" ry="10" transform="rotate(${a} 20 23)"/>`).join('')}</g><circle cx="20" cy="23" r="6" fill="#ffdb76"/>`,
  '<path fill="#174460" d="M2 12Q16 11 21 21L25 14Q30 9 34 16L40 17 34 20Q31 35 19 31L5 41 10 29 2 27 13 25Z"/><path fill="#21828b" d="M14 24 5 4Q23 9 24 25Z"/><circle cx="30" cy="16" r="1.7" fill="white"/>',
  '<path fill="#23497e" d="M24 3A20 20 0 1 0 38 34Q8 38 24 3Z"/><path fill="#dd5b25" d="M30 7 32 15 39 17 32 20 30 28 27 20 21 17 27 15Z"/>',
  '<path fill="#d56227" d="M7 18Q7 34 20 43Q33 34 33 18Z"/><path fill="#734529" d="M4 21Q3 8 18 9L24 2 28 5 22 10Q37 10 36 21Z"/><path fill="none" stroke="#ffdb82" stroke-width="3" d="M12 24 16 32"/>',
];
function faceArt(face: number) {
  if (face > 12) return art('0 0 40 46', forest[face - 13]);
  const n = face > 6 ? face - 6 : face;
  const icons = [
    [],
    [[20, 23]],
    [
      [12, 13],
      [28, 33],
    ],
    [
      [10, 10],
      [20, 23],
      [30, 36],
    ],
    [
      [11, 12],
      [29, 12],
      [11, 34],
      [29, 34],
    ],
    [
      [10, 9],
      [30, 9],
      [20, 23],
      [10, 37],
      [30, 37],
    ],
    [
      [11, 9],
      [29, 9],
      [11, 23],
      [29, 23],
      [11, 37],
      [29, 37],
    ],
  ][n];
  return art(
    '0 0 40 46',
    icons
      .map(([x, y], i) => {
        const color = ['#be3624', '#0f6654', '#24518f'][i % 3];
        const mark =
          face > 6
            ? `<path fill="${color}" d="M-3 -6H3V-2H-3Z M-3 0H3V6H-3Z M3 -1Q9 -8 8 -2Z"/>`
            : `<circle r="6" stroke="${color}" fill="none" stroke-width="3"/><circle r="2.6" fill="${color}"/>`;
        return `<g transform="translate(${x} ${y}) scale(${n === 1 ? 2 : n === 2 ? 1.35 : 0.92})">${mark}</g>`;
      })
      .join(''),
  );
}
export const mahjong: Game<Garden, number[]> = {
  id: 'mahjong',
  name: 'Mahjong Solitaire',
  modes: ['solo'],
  minutes: '5–15 min',
  blurb: 'Peel pairs from a terraced tile garden.',
  pitch:
    'Lift matching pairs of exposed tiles to clear the garden. Plan ahead to uncover the tiles underneath.',
  rules: [
    'Clear all 72 tiles by removing identical pairs. Each design appears four times. This is a solo matching puzzle, not four-player mahjong.',
    'A tile is free when nothing is stacked on it and its left or right edge is open on its own level. Bright tiles with a green foot are free. Choose one and then its twin. Choose it again to cancel. Use Tab or arrows and Enter or Space on a keyboard.',
    'Each deal has a solution. Hint marks an available pair and favors the deal’s original route. Other paths may run out of pairs; use Undo to backtrack or New game to deal again.',
  ],
  initial,
  turn: () => 0,
  result,
  valid,
  move,
  render(root, s, ctx) {
    const legal = matches(s),
      left = s.tiles.filter(Boolean).length;
    const { board, header, hint, play } = table(
      root,
      'mahjong',
      ctx,
      `${left} tiles`,
      `${legal.length} open ${legal.length === 1 ? 'pair' : 'pairs'}`,
    );
    const help = button('action', 'Hint', 'Hint');
    help.disabled = ctx.busy;
    header.append(help);
    let selected = -1;
    const buttons = new Map<number, HTMLButtonElement>();
    slots.forEach(({ x, y, z }, i) => {
      if (!s.tiles[i]) return;
      const b = button('tile', `${faces[s.tiles[i]]}, row ${y + 1}, column ${x + 1}, level ${z + 1}`);
      b.dataset.tile = String(i);
      b.dataset.face = String(s.tiles[i]);
      b.style.setProperty('--cl-x', String(x));
      b.style.setProperty('--cl-y', String(y));
      b.style.setProperty('--cl-z', String(z));
      b.disabled = ctx.busy || !free(s.tiles, i);
      b.append(faceArt(s.tiles[i]));
      b.onclick = (e) => {
        if (b.disabled) return;
        if (selected !== i && s.tiles[selected] === s.tiles[i]) return play([selected, i], e);
        const missed = selected >= 0 && selected !== i;
        selected = selected === i ? -1 : i;
        update(missed ? 'Not a pair · ' : '');
      };
      board.append(b);
      buttons.set(i, b);
    });
    function update(prefix = '', suggested: number[] = []) {
      hint.textContent =
        result(s) ||
        prefix + (selected < 0 ? 'Pair two bright tiles' : `Find a match · ${faces[s.tiles[selected]]}`);
      for (const [i, b] of buttons) {
        b.setAttribute('aria-pressed', String(i === selected));
        b.classList.toggle('cl-chosen', i === selected);
        b.classList.toggle('cl-suggest', suggested.includes(i));
      }
    }
    help.onclick = (e) => {
      if (!legal.length) return;
      let pair = legal[0];
      for (let k = 0; k < s.order.length; k += 2) {
        const a = s.order[k],
          b = s.order[k + 1];
        if (legal.some((p) => p.includes(a) && p.includes(b))) {
          pair = [a, b];
          break;
        }
      }
      selected = pair[0];
      update('', pair);
      if (!e.detail) buttons.get(pair[1])?.focus();
    };
    update();
    arrows(board, 8);
  },
};
