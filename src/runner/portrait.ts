import { ember } from './cargo';
import { drawCourier } from './hero';
import { type Brush, cut, glow, line, oval, poly, wash } from './ink';
import type { Run } from './model';
import type { Kind } from './shop';
import { badge, trail } from './wake';

// The little pictures in the shop, painted by the same hand as the run itself.
// The subject keeps to the middle 132 units: a narrow card shows those, a wide one the sides too.
const W = 132,
  H = 104,
  side = 38;
const grounds: Record<string, [string, string, string, string]> = {
  // sky, haze, road, its joints
  pip: ['#4aa3b4', '#ffe6a6', '#c97f49', '#8a4f33'],
  bramble: ['#6f9fae', '#ffd3a0', '#c95a3c', '#8c3a34'],
  nettle: ['#5fc0d8', '#eefbe0', '#1b9fab', '#c9fff0'],
  clover: ['#8fb8e8', '#f7e6ff', '#7fa85a', '#4f7a3e'],
  burdock: ['#39406b', '#c99a9a', '#7a5a48', '#4a352f'],
  thistle: ['#3f8f8a', '#d9f7c4', '#8a6a3c', '#5c4426'],
  leaves: ['#7fa8b8', '#ffd9a0', '#9a5a35', '#6b3a28'],
  bubbles: ['#155a7a', '#5fc0d8', '#1b7f8f', '#8fe8e0'],
  notes: ['#4a2f6b', '#b58ad0', '#5a4468', '#3a2c4a'],
  stars: ['#0d1436', '#3d4a80', '#2f2f4a', '#1c1c30'],
  none: ['#4aa3b4', '#ffe6a6', '#c97f49', '#8a4f33'],
  fireflies: ['#14224f', '#6c78ac', '#54465e', '#352a44'],
  petals: ['#d98a86', '#ffe3bf', '#8a5a55', '#5e3a44'],
  gear: ['#1d4a4c', '#3f7a70', '#173c3f', '#2a5c5a'],
};

function pose(hero: string, distance: number, more: Partial<Run> = {}): Run {
  return { hero, distance, lane: 0, x: 0, jump: 0, slide: 0, crash: null, shield: false, spare: false, wake: 'none', ...more } as Run;
}

function backdrop(c: Brush, [sky, haze, road, joint]: [string, string, string, string]) {
  c.fillStyle = wash(c, 0, 62, sky, haze);
  c.fillRect(-side, 0, W + side * 2, 64);
  c.fillStyle = haze;
  c.fillRect(-side, 56, W + side * 2, H - 56);
  poly(c, road, 34, 54, W - 34, 54, W + 26, H, -26, H);
  for (const y of [60, 68, 79, 93]) {
    const w = 32 + (y - 54) * 1.2;
    line(c, joint, (y - 50) / 14, W / 2 - w, y, W / 2 + w, y);
  }
}

export function portrait(canvas: HTMLCanvasElement, kind: Kind, id: string, hero: string) {
  const c = canvas.getContext('2d');
  if (!c) return;
  canvas.width = (W + side * 2) * 3;
  canvas.height = H * 3;
  c.setTransform(3, 0, 0, 3, side * 3, 0);
  c.lineCap = c.lineJoin = 'round';
  backdrop(c, grounds[kind === 'gear' ? 'gear' : id] ?? grounds.gear!);
  c.save();
  if (kind === 'hero') {
    if (id !== 'nettle') oval(c, '#2a151f66', 66, 96, 30, 6);
    drawCourier(c, pose(id, 1.05), 62, id === 'nettle' ? 90 : 97, 88, id === 'nettle' ? 'raft' : undefined);
  } else if (kind === 'wake') {
    oval(c, '#1a0f1e66', 84, 78, 19, 4);
    drawCourier(c, pose(hero, 1.05), 82, 78, 54);
    // The trail from the side it is meant to be seen: long, and right across the card.
    if (id === 'none') for (const [x, y] of [[66, 88], [54, 93], [38, 97]] as const) oval(c, '#5e3426', x, y, 4, 2);
    else {
      c.save();
      c.translate(74, 58);
      c.rotate(0.62);
      trail(c, id, 41, 0, 0, 0.5, 0, 17);
      c.restore();
    }
  } else if (id === 'magnet') {
    glow(c, 66, 50, 60, '#ffcf6a');
    c.save();
    c.translate(66, 40);
    c.rotate(Math.PI);
    c.scale(2.1, 2.1);
    badge(c);
    c.restore();
    for (const [x, y, s] of [[34, 104, 0.52], [66, 112, 0.62], [98, 104, 0.52]] as const) {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      ember(c, x);
      c.restore();
    }
  } else if (id === 'plate') {
    glow(c, 66, 52, 58, '#7ff0dc');
    cut(c, '#ffc93f', 'M66 10L102 22V50Q102 80 66 96Q30 80 30 50V22Z', '#351e29', 4);
    cut(c, '#fff3b0', 'M66 13L99 24V34L66 23L33 34V24Z');
    cut(c, '#178760', 'M66 22L92 31V50Q92 72 66 85Q40 72 40 50V31Z', '#351e29', 3);
    cut(c, '#81e8ad', 'M66 25V82Q43 70 43 50V33Z');
  } else {
    // A milestone, and the wind behind you.
    for (const [y, l] of [[34, 26], [52, 34], [70, 22]] as const) line(c, '#ffe7a0', 4, 8, y, 8 + l, y);
    cut(c, '#7b7770', 'M50 98V38Q50 14 80 14Q110 14 110 38V98Z', '#351e29', 4);
    cut(c, '#d8ccb2', 'M54 96V38Q54 18 79 18Q100 18 101 38V96Z');
    cut(c, '#fff6e0', 'M54 96V38Q54 18 79 18Q62 24 62 40V96Z');
    c.fillStyle = '#7a2a24';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '900 24px system-ui, sans-serif';
    c.fillText('500', 81, 48);
    c.save();
    c.translate(80, 92);
    c.scale(0.5, 0.5);
    ember(c, 2);
    c.restore();
  }
  c.restore();
}
