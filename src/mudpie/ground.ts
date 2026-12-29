// The two still layers of a circuit: everything under the trucks, and what passes over them.
import { sow } from '../surround';
import { type Track, pointAt } from '../trucks';
import { type Brush, darker, disc, fade, key, oval, sheet, smudge, weave } from './ink';
import type { View } from './layout';
import { type PropName, bunting, props, stand, standRoom } from './props';
import { barrier, posts, ramp, road } from './road';
import type { Theme } from './themes';
import { type Place, outside } from './tracks';

export interface Crowd {
  frames: [HTMLCanvasElement, HTMLCanvasElement];
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Ground {
  base: HTMLCanvasElement;
  over: HTMLCanvasElement;
  crowds: Crowd[];
  chimneys: { x: number; y: number }[];
  lamps: { x: number; y: number; r: number }[];
}
// Showpieces first: each finds the best open ground there is, or stays at home.
const cast: Record<Place, { stars: PropName[]; trees: PropName[]; clutter: PropName[] }> = {
  orchard: { stars: ['barn', 'tent', 'bales', 'stall', 'pumpkins', 'bales'], trees: ['apple', 'apple', 'apple', 'round'], clutter: ['bush', 'flowers', 'flowers', 'rock', 'stump'] },
  pond: { stars: ['ducks', 'ducks', 'willow', 'tent', 'willow', 'stall'], trees: ['willow', 'round', 'round'], clutter: ['reeds', 'flowers', 'bush', 'rock', 'reeds'] },
  kiln: { stars: ['kiln', 'kiln', 'bricks', 'pots', 'kiln', 'bricks', 'stall', 'pots'], trees: ['cypress', 'cypress', 'round'], clutter: ['bush', 'rock', 'bush', 'bricks', 'pots', 'flowers'] },
  bog: { stars: ['lilies', 'hut', 'lilies', 'hut', 'bales'], trees: ['crooked', 'round', 'crooked'], clutter: ['reeds', 'stump', 'bush', 'reeds', 'rock'] },
  frost: { stars: ['ice', 'stall', 'snowman', 'stall', 'stall', 'barn', 'snowman'], trees: ['pine', 'pine', 'pine'], clutter: ['bush', 'rock', 'bush', 'lantern'] },
  night: { stars: ['floodlight', 'tent', 'floodlight', 'tent', 'stall', 'floodlight', 'stall', 'floodlight'], trees: ['round', 'pine', 'round'], clutter: ['lantern', 'bush', 'lantern', 'flowers', 'rock'] },
};

export function survey(place: Place, track: Track, view: View, theme: Theme, ratio: number): Ground {
  const { w, h, k: u } = view;
  const [base, c] = sheet(w * ratio, h * ratio);
  const [over, o] = sheet(w * ratio, h * ratio);
  c.scale(ratio, ratio);
  o.scale(ratio, ratio);
  const next = sow(place.charCodeAt(0) * 131 + place.charCodeAt(1));
  meadow(c, view, theme, next);

  // Trodden verge, fading into the grass.
  const lane = new Path2D();
  track.points.forEach((p) => lane.lineTo(view.x(p), view.y(p)));
  lane.closePath();
  c.lineJoin = 'round';
  for (const [wide, alpha] of [[11, 0.1], [8.6, 0.16], [6.6, 0.24], [5, 0.34], [3.8, 0.5]]) {
    c.lineWidth = (track.width + wide) * u;
    c.strokeStyle = fade(theme.verge, alpha);
    c.stroke(lane);
    for (const fork of track.forks ?? []) {
      const path = new Path2D();
      for (const p of fork.points) path.lineTo(view.x(p), view.y(p));
      c.lineWidth = (fork.width + wide * 0.6) * u;
      c.stroke(path);
    }
  }
  weave(c, 'cloud', u * 0.5, theme.fence === 'snow' ? 0.2 : 0.55, w, h);
  weave(c, 'grit', Math.max(0.5, u * 0.085), theme.fence === 'snow' ? 0.16 : 0.4, w, h);

  // What is free on this screen: outside the lanes, and not already spoken for.
  const taken: number[][] = [...view.covered];
  const room = (x: number, y: number, pw: number, ph: number) => {
    // Distance from the barrier in metres, or -1 where it will not go. (x, y) is the middle of its foot.
    const x0 = x - (pw * u) / 2,
      y0 = y - ph * u;
    if (taken.some(([a, b, cw, ch]) => x0 < a + cw && x0 + pw * u > a && y0 < b + ch && y0 + ph * u > b)) return -1;
    let least = Infinity;
    const nx = Math.max(2, Math.ceil(pw / 5)),
      ny = Math.max(2, Math.ceil(ph / 5));
    for (let i = 0; i <= nx; i++)
      for (let j = 0; j <= ny; j++) {
        const d = outside(track, view.back(x0 + (pw * u * i) / nx, y0 + (ph * u * j) / ny)) - 1.9;
        if (d < 0) return -1;
        least = Math.min(least, d);
      }
    return least;
  };
  const claim = (x: number, y: number, pw: number, ph: number) => taken.push([x - (pw * u) / 2, y - ph * u, pw * u, ph * u]);
  const plant = (name: PropName, x: number, y: number, size: number) => {
    const prop = props[name];
    c.save();
    c.translate(x, y);
    c.scale(u * size, u * size);
    prop.draw(c, next, theme);
    c.restore();
  };
  const seek = (pw: number, ph: number, tries: number, inside = 1): [number, number] | null => {
    let best: [number, number] | null = null,
      score = -Infinity;
    for (let i = 0; i < tries; i++) {
      const x = (pw * u * inside) / 2 + next() * (w - pw * u * inside),
        y = ph * u * inside + next() * (h - ph * u * inside);
      const gap = room(x, y, pw, ph);
      if (gap < 0) continue;
      // Near the racing, and near the middle of the screen.
      const s = -gap * 1.2 - (Math.hypot(x - w / 2, y - h / 2) / u) * 0.12;
      if (s > score) [best, score] = [[x, y], s];
    }
    return best;
  };
  const planted: { y: number; draw: () => void }[] = [];
  const crowds: Crowd[] = [];
  for (const wides of [[30, 24, 18, 13, 9], [18, 13, 9]])
    for (const wide of wides) {
      const { w: pw, h: ph } = standRoom(wide);
      const spot = seek(pw, ph, 420);
      if (!spot) continue;
      claim(...spot, pw, ph);
      const frames = ([0, 1] as const).map((jump) => {
        const [canvas, b] = sheet((pw + 3) * u * ratio, (ph + 2) * u * ratio);
        b.scale(ratio * u, ratio * u);
        b.translate((pw + 1) / 2, ph);
        stand(b, wide, theme, jump, sow(wide * 17 + crowds.length));
        return canvas;
      }) as [HTMLCanvasElement, HTMLCanvasElement];
      crowds.push({ frames, x: spot[0] - ((pw + 1) / 2) * u, y: spot[1] - ph * u, w: (pw + 3) * u, h: (ph + 2) * u });
      break;
    }
  const chimneys: { x: number; y: number }[] = [],
    lamps: { x: number; y: number; r: number }[] = [];
  const settle = (name: PropName, x: number, y: number, size: number) => {
    claim(x, y, props[name].w * size * 0.92, props[name].h * size * 0.86);
    if (name === 'kiln') chimneys.push({ x, y: y - 10.4 * u * size });
    if (name === 'floodlight') lamps.push({ x, y: y - 7.4 * u * size, r: 24 * u });
    if (name === 'lantern') lamps.push({ x: x + 0.95 * u * size, y: y - 3.3 * u * size, r: 7 * u });
    planted.push({ y, draw: () => plant(name, x, y, size) });
  };
  const { stars, trees, clutter } = cast[place];
  for (const name of stars) {
    for (const size of [1.15, 0.9, 0.7]) {
      const spot = seek(props[name].w * size, props[name].h * size, 160);
      if (!spot) continue;
      settle(name, ...spot, size);
      break;
    }
  }
  taken.splice(0, view.covered.length); // trees may stand anywhere
  // Woods thicken towards the edge of the screen and run off it.
  const acres = (w * h) / (u * u);
  for (let i = 0; i < acres * 0.16; i++) {
    const x = next() * (w + 6 * u) - 3 * u,
      y = next() * (h + 8 * u);
    const wild = i % 3 !== 2;
    const name = wild ? trees[Math.floor(next() * trees.length)] : clutter[Math.floor(next() * clutter.length)],
      size = 0.78 + next() * 0.4;
    const gap = room(x, y, props[name].w * size * 0.8, props[name].h * size * 0.9);
    if (gap < 0 || (wild && gap < 2.4 && next() < 0.7)) continue;
    settle(name, x, y, size);
  }
  for (const { draw } of planted.sort((a, b) => a.y - b.y)) draw();
  c.fillStyle = fade(theme.wash[0], theme.wash[1]);
  c.fillRect(0, 0, w, h);
  edges(c, view, theme);

  c.drawImage(road(track, view, theme, ratio), 0, 0, w, h);
  const wall = posts(track, view, track.width / 2 + 1, theme.fence === 'tyre' ? 1.72 : theme.fence === 'log' ? 3.35 : theme.fence === 'brick' ? 2.16 : 2.4).sort((a, b) => a.y - b.y);
  for (const p of wall) if (!p.south) barrier(c, p, u, theme);
  for (const r of track.ramps) ramp(c, r, view, theme);
  for (const p of wall) if (p.south) barrier(o, p, u, theme);
  gantry(o, track, view, theme);
  if (theme.dark > 0.2) {
    night(c, track, view, lamps, theme);
    o.globalCompositeOperation = 'source-atop';
    o.fillStyle = `rgba(16,22,52,${theme.dark * 0.35})`;
    o.fillRect(0, 0, w, h);
  }
  return { base, over, crowds, chimneys, lamps };
}

function meadow(c: Brush, view: View, theme: Theme, next: () => number) {
  const { w, h, k: u } = view;
  c.fillStyle = theme.grass;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 46; i++) {
    const r = (10 + next() * 22) * u;
    c.globalAlpha = 0.5;
    c.drawImage(smudge(i % 2 ? theme.shade : theme.sun), next() * w - r, next() * h - r * 0.7, r * 2, r * 1.4);
  }
  c.globalAlpha = 1;
  c.lineCap = 'round';
  const blades = Math.min(5200, (w * h) / (u * u) / 3.2);
  for (const ink of theme.blades) {
    c.strokeStyle = fade(ink, 0.6);
    c.lineWidth = Math.max(0.6, u * 0.14);
    c.beginPath();
    for (let i = 0; i < blades / 2; i++) {
      const x = next() * w,
        y = next() * h,
        s = u * (0.35 + next() * 0.45);
      for (const lean of [-0.5, 0.1, 0.6]) {
        c.moveTo(x + lean * s * 0.4, y);
        c.lineTo(x + lean * s, y - s);
      }
    }
    c.stroke();
  }
}

/** Two poles, a board and bunting over the line. The trucks pass beneath. */
function gantry(o: Brush, track: Track, view: View, theme: Theme) {
  const u = view.k,
    p = pointAt(track, 0);
  const at = (side: number) => {
    const d = side * (track.width / 2 + 1.5);
    const q = { x: p.x - Math.sin(p.angle) * d, y: p.y + Math.cos(p.angle) * d };
    return [view.x(q), view.y(q)];
  };
  const ends = [at(-1), at(1)].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const up = 4.6 * u;
  const [[ax, ay], [bx, by]] = ends;
  // The line's own shade on the dirt below it.
  bunting(o, ax + u * 1.6, ay + u * 0.6, bx + u * 1.6, by + u * 0.6, u * 0.6, u * 1.1, ['rgba(34,14,12,.2)'], 'rgba(34,14,12,.12)');
  for (const [x, y] of ends) {
    oval(o, x + u * 0.8, y + u * 0.2, u * 1.1, u * 0.45, 'rgba(34,14,12,.3)');
    o.fillStyle = key;
    o.fillRect(x - u * 0.32, y - up - u * 0.6, u * 0.64, up + u * 0.8);
    for (let i = 0; i < 5; i++) {
      o.fillStyle = i % 2 ? '#fff1cf' : '#e2502f';
      o.fillRect(x - u * 0.2, y - up - u * 0.5 + (i * (up + u * 0.5)) / 5, u * 0.4, (up + u * 0.5) / 5);
    }
    disc(o, x, y - up - u * 0.8, u * 0.5, key);
    disc(o, x, y - up - u * 0.8, u * 0.36, '#ffc45e');
  }
  bunting(o, ax, ay - up, bx, by - up, u * 1.2, u * 1.15, theme.flags, key);
}

function night(c: Brush, track: Track, view: View, lamps: { x: number; y: number; r: number }[], theme: Theme) {
  const { w, h, k: u } = view;
  const [veil, v] = sheet(w / 2, h / 2);
  v.scale(0.5, 0.5);
  v.fillStyle = `rgba(12,20,48,${theme.dark + 0.18})`;
  v.fillRect(0, 0, w, h);
  v.globalCompositeOperation = 'destination-out';
  const pool = (x: number, y: number, r: number, a: number) => {
    const g = v.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(0,0,0,${a})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    v.fillStyle = g;
    v.fillRect(x - r, y - r, r * 2, r * 2);
  };
  // The lanes are lit all the way round; the lamps make brighter pools.
  for (let s = 0; s < track.length; s += 6) {
    const p = pointAt(track, s);
    pool(view.x(p), view.y(p), 14 * u, 0.42);
  }
  for (const l of lamps) pool(l.x, l.y + l.r * 0.2, l.r, 0.7);
  c.drawImage(veil, 0, 0, w, h);
  c.globalCompositeOperation = 'lighter';
  for (const l of lamps) {
    const g = c.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r * 0.7);
    g.addColorStop(0, 'rgba(255,204,120,.4)');
    g.addColorStop(0.2, 'rgba(255,170,90,.13)');
    g.addColorStop(1, 'rgba(255,150,80,0)');
    c.fillStyle = g;
    c.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
  }
  c.globalCompositeOperation = 'source-over';
}

/** Let the outside of the picture settle, so that the circuit stays the brightest place on it. */
function edges(c: Brush, view: View, theme: Theme) {
  const { w, h } = view;
  const ink = theme.fence === 'snow' ? '#4f7fa3' : darker(theme.shade, 0.55);
  const reach = Math.max(w, h) * 0.16;
  for (const [x0, y0, x1, y1] of [[0, 0, 0, reach], [0, h, 0, h - reach], [0, 0, reach * 0.7, 0], [w, 0, w - reach * 0.7, 0]]) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, fade(ink, 0.4));
    g.addColorStop(1, fade(ink, 0));
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }
}
