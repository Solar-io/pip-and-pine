import type { Game } from '../contract';
import { int, keyboard, neighbors, range, seeded, settle, table, vector } from './grid';

const w = 7,
  size = w * w,
  limit = 20;
const cuts = [
  ['ruby', '#ff7363', '#ab2448', '32,2 60,31 32,62 4,31'],
  ['amber', '#ffdd57', '#db691f', '15,8 49,8 63,32 49,56 15,56 1,32'],
  ['jade', '#57efbb', '#078770', '8,8 56,8 56,56 8,56'],
  ['sapphire', '#60d9ff', '#2951b1', '32,3 62,56 2,56'],
  ['amethyst', '#e59dff', '#7d38b5', '32,2 62,24 50,58 14,58 2,24'],
];
function gem(value: number) {
  const [, light, dark, points] = cuts[value];
  return `<svg aria-hidden="true" viewBox="0 0 64 64">
    <polygon points="${points}" fill="${dark}"/>
    <polygon points="${points}" fill="${light}" transform="translate(1 0) scale(.95 .86)"/>
    <polygon points="${points}" fill="#fff" opacity=".52" transform="translate(4 3) scale(.7 .54)"/>
    <polygon points="${points}" fill="${dark}" opacity=".7" transform="translate(15 17) scale(.6 .6)"/>
    <polygon points="${points}" fill="${light}" transform="translate(15 17) scale(.49 .43)"/>
    <path d="M19 24l7 -4" stroke="#fffdf0" stroke-width="4" stroke-linecap="round"/></svg>`;
}

interface Falls {
  board: number[];
  gold: number[];
  moves: number;
  seed: number;
  waves: number;
}
type Swap = [number, number];
const seam = range(size).filter((i) => Math.abs((i % w) - 3) + Math.abs(Math.floor(i / w) - 3) <= 2);
function matches(board: number[]) {
  const found = new Set<number>();
  for (let i = 0; i < size; i++) {
    for (const step of [1, w]) {
      if (step === 1 && i % w < 2) continue;
      if (board[i] === board[i - step] && board[i] === board[i - 2 * step]) {
        found.add(i);
        found.add(i - step);
        found.add(i - 2 * step);
      }
    }
  }
  return found;
}
function exchange(board: number[], a: number, b: number) {
  const next = board.slice();
  next[a] = board[b];
  next[b] = board[a];
  return next;
}
function playable(board: number[]) {
  return board.some((v, i) =>
    neighbors(i, w, size).some((j) => j > i && board[j] !== v && matches(exchange(board, i, j)).size),
  );
}
// Build a stable field without retries. The fork across the top guarantees a swap.
function deal(rng: ReturnType<typeof seeded>) {
  const board: number[] = [];
  const first = rng.roll(5);
  for (let i = 0; i < size; i++) {
    const choices = range(5).filter(
      (v) =>
        !(i % w >= 2 && v === board[i - 1] && v === board[i - 2]) &&
        !(v === board[i - w] && v === board[i - 2 * w]) &&
        !([1, 7].includes(i) && v === first),
    );
    board.push([0, 2, 8].includes(i) ? first : choices[rng.roll(choices.length)]);
  }
  return board;
}
function end(s: Falls) {
  return !s.gold.length
    ? 'Gold seam cleared!'
    : !s.moves
      ? `${13 - s.gold.length} of 13 gold uncovered`
      : null;
}
export const jewels: Game<Falls, Swap> = {
  id: 'jewels',
  name: 'Gem Falls',
  modes: ['solo'],
  minutes: '3–6 min',
  blurb: 'Trade jewels to mine a seam of gold.',
  pitch:
    'Swap neighbors to line up three or more like gems. Clear every gold setting in twenty swaps, using cascades for extra reach.',
  rules: [
    'Swipe a gem toward a neighbor, or tap the two gems in turn. Only horizontal or vertical swaps making a straight run of three or more count. Tap a selected gem again to deselect.',
    'Matched jewels vanish, stones fall and new ones tumble in. Each new match clears for free. After eight waves, the mine deals a fresh field, as it also does if no swaps remain.',
    'Match a jewel on each of the 13 gold settings to strip the gold away. The settings stay in place as jewels fall. Clear all 13 in 20 swaps to win.',
    keyboard,
  ],
  turn: () => 0,
  initial() {
    const rng = seeded();
    return { board: deal(rng), seed: rng.seed, moves: limit, gold: seam.slice(), waves: 0 };
  },
  valid(value) {
    const s = value as Falls;
    return (
      !!s &&
      vector(s.board, size, 0, 4) &&
      int(s.moves, 0, limit) &&
      int(s.seed, 0, 0xffffffff) &&
      int(s.waves, s.moves === limit ? 0 : 1, s.moves === limit ? 0 : 8) &&
      Array.isArray(s.gold) &&
      s.gold.length <= seam.length &&
      s.gold.every((v, i) => seam.includes(v) && (!i || v > s.gold[i - 1])) &&
      (s.moves !== limit || s.gold.length === seam.length) &&
      !matches(s.board).size &&
      playable(s.board)
    );
  },
  result: end,
  move(s, pair) {
    if (end(s) || !vector(pair, 2, 0, size - 1)) return s;
    const [a, b] = pair;
    if (!neighbors(a, w, size).includes(b) || s.board[a] === s.board[b]) return s;
    let board = exchange(s.board, a, b);
    const rng = seeded(s.seed);
    let gold = s.gold,
      waves = 0;
    for (let run = matches(board); run.size; run = matches(board)) {
      gold = gold.filter((i) => !run.has(i));
      if (++waves === 8) {
        board = deal(rng);
        break;
      }
      for (const i of run) board[i] = -1;
      settle(board, w, -1, () => rng.roll(5));
    }
    if (!waves) return s;
    if (!playable(board)) board = deal(rng);
    return { board, gold, moves: s.moves - 1, seed: rng.seed, waves };
  },
  render(root, s, ctx) {
    const prompt = s.waves > 1 ? `${s.waves} cascades · Swipe or tap` : 'Swipe or tap to match 3 on gold';
    const ui = table(root, ctx, 'jewels', w, `${s.gold.length} gold left`, end(s) ?? prompt);
    ui.counter.textContent = `${s.moves} swaps`;
    let selected = -1;
    function choose(i: number) {
      if (selected >= 0 && neighbors(selected, w, size).includes(i)) {
        const action: Swap = [selected, i];
        if (matches(exchange(s.board, selected, i)).size) {
          ui.send(action, i);
          // The host paints the new board synchronously. Animate only changed
          // facets, never the settings or the buttons that receive the next move.
          if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
            root.querySelectorAll<SVGElement>('.pt-jewels [data-cell] svg').forEach((node, j) => {
              if (ui.cells[j].querySelector('svg')?.innerHTML !== node.innerHTML)
                node.animate(
                  [
                    { transform: 'translateY(-65%) scale(.82)', opacity: 0.35 },
                    { transform: 'translateY(5%)', opacity: 1, offset: 0.78 },
                    { transform: 'none' },
                  ],
                  { duration: 170 + 12 * Math.floor(j / w), easing: 'ease-out' },
                );
            });
          }
          return;
        }
        ui.hint.textContent = 'No match · Try another pair';
        selected = -1;
      } else {
        selected = selected === i ? -1 : i;
        ui.hint.textContent = selected < 0 ? prompt : 'Tap a neighbor to form a line of 3';
      }
      ui.cells.forEach((cell, p) => cell.setAttribute('aria-pressed', String(selected === p)));
    }
    s.board.forEach((v, i) => {
      const gold = s.gold.includes(i);
      let swipe = false;
      const b = ui.add(i, cuts[v][0] + (gold ? ' on gold' : ''), gem(v), () => {
        if (!swipe) choose(i);
        swipe = false;
      });
      const jewel = b.querySelector('svg')!;
      let start: { x: number; y: number; width: number; pointer: number } | null = null;
      const clear = () => {
        start = null;
        jewel.style.removeProperty('translate');
        b.classList.remove('pt-drag');
      };
      b.onpointerdown = (e) => {
        if (ctx.busy || e.button !== 0 || !e.isPrimary) return;
        swipe = false;
        start = {
          x: e.clientX,
          y: e.clientY,
          width: b.getBoundingClientRect().width,
          pointer: e.pointerId,
        };
        b.setPointerCapture(e.pointerId);
      };
      function drag(e: PointerEvent) {
        if (!start || e.pointerId !== start.pointer) return;
        const dx = e.clientX - start.x,
          dy = e.clientY - start.y;
        const moved = Math.max(Math.abs(dx), Math.abs(dy));
        const horizontal = Math.abs(dx) > Math.abs(dy);
        const offset = Math.sign(horizontal ? dx : dy) * (horizontal ? 1 : w);
        const target = i + offset;
        if (moved < Math.max(9, start.width * 0.23)) return;
        if (!neighbors(i, w, size).includes(target)) return -1;
        const d = Math.sign(offset) * Math.min(moved, start.width * 0.76);
        b.classList.add('pt-drag');
        jewel.style.translate = horizontal ? `${d}px 0` : `0 ${d}px`;
        return target;
      }
      b.onpointermove = (e) => {
        const target = drag(e);
        if (target === undefined || target < 0) {
          jewel.style.removeProperty('translate');
          b.classList.remove('pt-drag');
        }
      };
      b.onpointercancel = b.onlostpointercapture = clear;
      b.onpointerup = (e) => {
        if (e.pointerId !== start?.pointer) return;
        const destination = drag(e);
        clear();
        if (destination === undefined) return;
        swipe = true;
        selected = i;
        choose(destination < 0 ? i : destination);
      };
      b.classList.toggle('pt-gold', gold);
      b.setAttribute('aria-pressed', 'false');
    });
  },
};
