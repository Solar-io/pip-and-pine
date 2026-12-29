// The small moving things in the wood. All of them are plain elements placed in the world's own
// units and moved by the stylesheet, so they cost no script and stop when motion is turned down.
import type { Space } from '../types';
import { el, svg } from './draw';
import { type Hour, grain, penFor } from './ink';
import { WHEEL, duck, wheel } from './places';
import type { Way } from './ways';
import { living } from './world';

const E = '#43263a';
const BUTTERFLY = `<g stroke="${E}" stroke-width="1.600" stroke-linejoin="round"><g class="rw-wing"><path fill="var(--ink)" d="M0 0C-4-14-17-15-17-6-17 0-8 2 0 1-8 2-13 7-9 11-5 14 0 8 0 1Z"/></g><g class="rw-wing rw-right"><path fill="var(--ink)" d="M0 0C4-14 17-15 17-6 17 0 8 2 0 1 8 2 13 7 9 11 5 14 0 8 0 1Z"/></g><path d="M0-5V8" stroke-width="3" stroke-linecap="round"/></g>`;
const BEE = `<g stroke="${E}" stroke-width="1.500"><ellipse cx="-1" cy="-6" rx="4" ry="6" fill="#eafaff" transform="rotate(-24)"/><ellipse cx="4" cy="-6" rx="4" ry="6" fill="#eafaff" transform="rotate(16)"/><ellipse rx="9" ry="6.500" fill="#ffc93c"/><path d="M-3-6V6M2-6V6" stroke-width="2.600"/></g><circle cx="6" cy="-1" r="1.200" fill="${E}"/>`;
const BIRD = `<path d="M-16-4Q-7-9 0 0 7-9 16-4 7-3 0 5-7-3-16-4Z" fill="${E}"/>`;
const CLOUD = '<path fill="#ffffff" d="M-70 10C-80-6-62-20-46-14-40-36-10-38 0-22 14-40 44-32 44-14 62-18 78-2 66 10 50 18-56 18-70 10Z"/><path fill="#cfe6ee" d="M-70 10C-40 6 40 14 70 4 72 8 68 10 66 10 50 18-56 18-70 10Z"/>';
const BALLOON = `<g stroke="${E}" stroke-width="3" stroke-linejoin="round"><path fill="none" stroke-width="2" d="M-18 38L-11 66M18 38L11 66"/><path fill="#ffd034" d="M0-60C38-60 52-30 46-4 42 16 24 32 18 40H-18C-24 32-42 16-46-4-52-30-38-60 0-60Z"/><path fill="#e5473c" stroke="none" d="M0-58.500C-14-58-24-30-22-4-20 18-14 32-10 38.500H-18C-24 32-41 16-44.500-4-50-30-37-58 0-58.500ZM0-58.500C14-58 24-30 22-4 20 18 14 32 10 38.500H18C24 32 41 16 44.500-4 50-30 37-58 0-58.500Z"/><path fill="none" d="M0-60C38-60 52-30 46-4 42 16 24 32 18 40H-18C-24 32-42 16-46-4-52-30-38-60 0-60Z"/><path stroke="#fff6de" stroke-width="4" fill="none" d="M-34-40Q-42-26-40-10"/><path fill="#c98a52" d="M-13 64H13L10 82H-10Z"/><path fill="#8a5236" d="M-15 62H15V68H-15Z" stroke-width="2.200"/></g>`;
const SPLASH = '<path d="M-22 0q5-9 10-2 4-10 11-2 6-9 11 0 6-6 10 3Q0 8-22 0Z" fill="#d9f7f4"/>';

type Kit = ReturnType<typeof living>;
export function enliven(way: Way, spaces: readonly Space[]) {
  const kit: Kit = living(way.shape);
  const life = el('div', 'rw-life');
  life.setAttribute('aria-hidden', 'true');
  /** Placed at a point of the world. `seed` spreads the timings so nothing moves in step. */
  function add(cls: string, x: number, y: number, child: Element | null, seed = 0, more: Record<string, string> = {}) {
    const node = el('i', cls);
    node.style.left = `${x}px`;
    node.style.top = `${y}px`;
    node.style.setProperty('--lag', `${(-grain(seed + 0.5) * 24).toFixed(2)}s`);
    for (const [k, v] of Object.entries(more)) node.style.setProperty(k, v);
    if (child) {
      // Centred on its point, at the size it was drawn.
      const box = child.getAttribute('viewBox')?.split(' ').map(Number);
      const [w, h] = box ? box.slice(2) : [Number.parseFloat((child as HTMLElement).style.width), Number.parseFloat((child as HTMLElement).style.height)];
      (child as SVGElement).style.cssText = `width:${w}px;height:${h}px;margin:${box ? box[1] : -h / 2}px 0 0 ${box ? box[0] : -w / 2}px`;
      node.append(child);
    }
    life.append(node);
    return node;
  }
  function print(cls: string, box: number, x: number, y: number, seed: number, draw: (c: CanvasRenderingContext2D, hour: Hour) => void) {
    const canvas = el('canvas');
    canvas.width = canvas.height = box * 3;
    canvas.style.width = canvas.style.height = `${box}px`;
    const c = canvas.getContext('2d');
    if (c) {
      c.scale(3, 3);
      c.translate(box / 2, box / 2);
      draw(c, 0);
    }
    return add(`rw-solid ${cls}`, x, y, canvas, seed);
  }

  const [mx, my, ms] = kit.wheel;
  const size = Math.abs(ms);
  print('rw-wheel', 110 * size, mx + WHEEL.x * ms, my + WHEEL.y * size, 0, (c) => {
    c.scale(size, size);
    wheel(penFor(c, 0), WHEEL.r);
  });
  add('rw-splash', mx + WHEEL.x * ms, my + 6 * size, svg('-26 -14 52 24', SPLASH));

  const [px, py, rx] = kit.pool;
  print('rw-duck', 64, px - rx * 0.2, py + 34, 3, (c) => {
    c.translate(0, 14);
    duck(penFor(c, 0));
  });

  for (const [i, k] of [0.24, 0.52, 0.86].entries()) add('rw-cloud', way.width * k, 60 + 74 * grain(i + 4), svg('-86 -42 172 62', CLOUD), i, { '--size': String(0.7 + 0.5 * grain(i)) });
  const [, bx, by] = kit.balloon;
  add('rw-solid rw-balloon', bx, by, svg('-56 -64 112 150', BALLOON));
  for (let i = 0; i < 3; i++) add('rw-solid rw-bird', way.width * 0.62 + i * 26, 210 + (i % 2) * 14, svg('-18 -12 36 20', BIRD), i);

  // Chimneys.
  const chimney = (x: number, y: number) => {
    for (let i = 0; i < 3; i++) add('rw-smoke', x, y, null, i, { '--lag': `${-i * 1.6}s` });
  };
  const [ux, uy, us] = kit.mushroom;
  chimney(ux + 41 * us, uy - 194 * us);
  const [wx, wy, ws] = kit.burrow;
  chimney(wx + 43 * ws, wy - 150 * ws);

  // Around the ribbon: butterflies early on, snow and petals further along.
  const place = (id: string) => spaces.findIndex((s) => s.place === id);
  const near = (at: number, seed: number, reach = 90) => {
    const s = way.at(at);
    return [s.x + (grain(seed) - 0.5) * reach * 2, s.y + (grain(seed + 9) - 0.5) * reach * 1.6] as const;
  };
  const end = spaces.length - 1;
  const winter = place('burrow') + 5;
  for (let i = 0; i < 6; i++) {
    const [x, y] = near(1 + i * 3.4, i + 2);
    add('rw-flutter', x, y, svg('-20 -18 40 34', BUTTERFLY), i * 3, { '--ink': ['#ff8f5a', '#8fd0ff', '#ffe27a', '#f58bb0', '#ffffff', '#c9a0ea'][i] });
  }
  const [hx, hy, hs] = kit.honey;
  for (let i = 0; i < 3; i++) add('rw-solid rw-bee', hx + 58 * hs, hy - (40 + i * 26) * hs, svg('-14 -16 28 26', BEE), i * 5);
  for (let i = 0; i < 22; i++) {
    const [x, y] = near(winter - 6 + (i / 22) * 18, i + 40, 120);
    add('rw-flake', x, y - 60, null, i * 7, { '--size': `${3 + 3 * grain(i)}px` });
  }
  for (let i = 0; i < 10; i++) {
    const [x, y] = near(end - 24 + i * 1.6, i + 70, 110);
    add('rw-petal', x, y - 60, null, i * 11);
  }
  const [, fx, fy] = kit.fire;
  add('rw-glow rw-ember', fx, fy - 14, null, 1, { '--size': '150px', '--ink': '#ffa64a' });
  const [tx, ty] = kit.tree;
  add('rw-glow', tx, ty - 190, null, 2, { '--size': '560px', '--ink': '#ffbf5e' });
  // Fireflies along the whole way.
  for (let i = 0; i < 34; i++) {
    const [x, y] = near((i / 34) * end, i + 100, 110);
    add('rw-fly', x, y - 20, null, i * 13);
  }
  add('rw-comet', way.width * 0.3, 60, null, 5);
  return life;
}
