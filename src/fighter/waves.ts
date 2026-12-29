// The eight supers: what comes across the floor when a full meter is spent, and the held breath
// before it. All fly right, front edge first. `floor` is how far below the middle the floor lies.
import { LOOKS, type FighterId, type Fx } from './contract';
import {
  abs, at, bee, clamp, cord, cos, curve, cut, disc, ease, fade, floor, g, glint, GOLD, grain, halo, INK, inks, line,
  loop, max, min, mix, oval, over, P, PAPER, PI, pop, prop, puff, ring, round, sin, snap, solid, STRAW, TAU,
  type Paint,
} from './press';
import { brass, flake, flap, pancake, queen, star } from './props';

type Wave = (f: Fx, floor: number, grow: number) => void;

// A gull, wings up or down.
const gull = (x: number, y: number, s: number, t: number) =>
  at(x, y, -0.1, s, s, () => {
    const w = sin(t * 11) * 9;
    pop('#fff6e4', P('M-16 2C-10-6 4-7 14-3L22-2 14 2C6 8-8 8-16 2Z'), 2.2);
    for (const k of [-1, 1]) { const q = new Path2D(`M-4-1Q${-8 + k * 3} ${-10 - w * 0.6} ${-20 + k * 7} ${-8 - w * 1.4}Q${-4 + k * 4} ${-14 - w} 6-2Z`); pop(k < 0 ? '#c9d6d8' : '#ffffff', q, 2.2); }
    oval(INK, 11, -3, 1.4);
    cut('#f08434', 'M17-4L25-1 17 1Z', 1.8);
  });

const flame = (x: number, base: number, w: number, h: number, lean: number) =>
  new Path2D(`M${x - w} ${base}C${x - w * 1.15} ${base - h * 0.4} ${x - w * 0.2} ${base - h * 0.5} ${x + lean} ${base - h}C${x + w * 0.5 + lean * 0.4} ${base - h * 0.7} ${x + w * 1.2} ${base - h * 0.36} ${x + w} ${base}Z`);

// A cog that could flatten a cart, drawn about its middle, 100 across.
const COG = (() => {
  let d = '';
  for (let i = 0; i < 12; i++) for (const [k, r] of [[0, 40], [0.16, 51], [0.46, 51], [0.62, 40]] as const) d += `${d ? 'L' : 'M'}${(cos(((i + k) / 12) * TAU) * r).toFixed(1)} ${(sin(((i + k) / 12) * TAU) * r).toFixed(1)}`;
  return d + 'Z';
})();
export function cogwheel(x: number, y: number, r: number, turn: number, metal: 'brass' | 'steel' = 'brass') {
  const m: Paint = metal === 'brass' ? brass : ['#a9bbbd', '#5b6e7a', '#f2fbf2'];
  at(x, y, turn, r / 50, r / 50, () => prop('cog' + metal, [-58, -58, 116, 116], [COG], () => {
    solid(m, COG, 6, 2.6);
    oval(INK, 0, 0, 32);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; line(INK, 14, 0, 0, cos(a) * 34, sin(a) * 34); }
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; line(m[0], 9.4, 0, 0, cos(a) * 36, sin(a) * 36); }
    ring(m, 0, 0, 14, 2.6);
    oval(INK, 0, 0, 5);
  }));
}

const BELLS = 'M-15-8C-36-6-47 8-49 32-51 64-53 86-64 104-72 116-83 121-83 131Q0 147 83 131C83 121 72 116 64 104 53 86 51 64 49 32 47 8 36-6 15-8Z';
export function tollBell(x: number, y: number, s: number, swing: number) {
  at(x, y, swing, s, s, () => prop('tollbell', [-100, -40, 200, 200], [BELLS, 'M-16-30H16V-4H-16Z', 'M-14 126H14V152H-14Z'], () => {
    solid(['#5d6872', '#333642', '#a3b3b4'], 'M-14 126H14V152H-14Z', 6, 3);
    solid(brass, 'M-16-30H16V-4H-16Z', 6, 3);
    solid(['#d99a34', '#8a4d24', '#ffe08a'], BELLS, 17, 3);
    curve('#8a4d24', 5, 'M-49 32Q0 44 49 32M-50 42Q0 54 50 42M-65 107Q0 123 65 107');
    curve('#fff0a8', 3, 'M-49 36Q0 48 49 36M-65 111Q0 127 65 111');
    cut('#8a4d24', 'M-40 98L-14 62 0 77 12 66 40 98Q0 108-40 98Z');
    oval('#fff6cf', 18, 62, 7);
    for (const y0 of [6, 18]) curve('#6d8a4a', 7, `M${y0 === 6 ? -34 : 20} ${y0}q8 8 18 2`);
  }));
}

export const WAVES: Record<FighterId, Wave> = {
  // Great Beam: the lamp of the north light itself, and all the light it throws.
  marlow({ t, w, h, p }, base, k) {
    const H = h * 0.5 * k, back = -min(250, 60 + p * 900);
    for (const [r, ink] of [[1, '#ffc84a'], [0.7, '#ffe48a'], [0.36, '#fffdf0']] as const) {
      const shaft = g.createLinearGradient(back, 0, w * 0.3, 0);
      shaft.addColorStop(0, fade(ink, 0));
      shaft.addColorStop(1, fade(ink, 0.92));
      g.fillStyle = shaft;
      g.beginPath();
      g.moveTo(w * 0.28, -H * r);
      g.lineTo(back, -H * r * 0.5);
      g.lineTo(back, H * r * 0.5);
      g.lineTo(w * 0.28, min(base, H * r));
      g.fill();
    }
    for (let i = 0; i < 7; i++) { const u = loop(t * 2.4 + grain(i), 1), y = (grain(i + 5) * 2 - 1) * H * 0.8; line('#fffdf0', 2.6, mix(w * 0.1, back, u), y, mix(w * 0.1, back, u) - 26, y); }
    halo('#ffd66a', w * 0.24, 0, h * 0.95, 0.9);
    g.save();
    g.translate(w * 0.24, 0);
    g.scale(k, k);
    // Rays off the front of the glass.
    for (let i = -3; i <= 3; i++) { const a = i * 0.36, d = 34 + sin(t * 26 + i * 2) * 5; at(cos(a) * 16, sin(a) * 52, a, 1, 1, () => pop(i % 2 ? STRAW : '#ffb63e', new Path2D(`M4-7L${d} 0 4 7Z`), 2)); }
    prop('lens', [-34, -70, 68, 140], ['M0-62C18-62 25-32 25 0S18 62 0 62-25 32-25 0-18-62 0-62Z'], () => {
      solid(brass, 'M0-62C18-62 25-32 25 0S18 62 0 62-25 32-25 0-18-62 0-62Z', 6, 2.6);
      for (const [r, ink] of [[0.8, '#ffb63e'], [0.62, '#ffe48a'], [0.42, '#fff6cf'], [0.2, '#ffffff']] as const) oval(ink, 0, 0, 24 * r, 62 * r, 1.8);
      for (const y of [-54, 54]) oval(PAPER, 0, y, 2.6);
    });
    glint(0, 0, 50 + sin(t * 20) * 6, '#fffdf0', t * 1.4);
    g.restore();
    gull(-w * 0.42, -h * 0.42 + sin(t * 5) * 4, 0.8 * k, t);
    gull(-w * 0.86, h * 0.1 + sin(t * 6 + 2) * 5, 0.66 * k, t + 0.4);
    gull(-w * 0.72, -h * 0.2 + sin(t * 5.4 + 4) * 4, 0.56 * k, t + 0.9);
  },

  // Thousand Ribbons: a whirlwind with a hem.
  tika({ t, w, h }, base, k) {
    const inks: readonly Paint[] = [['#e2476f', '#95254d', '#ff9fae'], ['#6fcfba', '#2a8580', '#c8fff0'], ['#ffcf56', '#cf8128', '#fff0a8'], ['#fff0d6', '#d0a898', '#ffffff']];
    halo('#ff9fae', 0, 0, h * 0.8, 0.6);
    // Streamers it has already lost.
    for (let i = 0; i < 4; i++) {
      const q = new Path2D(), y = -h * 0.36 + i * h * 0.24;
      for (let j = 0; j <= 10; j++) { const u = j / 10; q[j ? 'lineTo' : 'moveTo'](-w * 0.2 - u * (54 + i * 8), y + sin(t * 13 - u * 6 + i * 2) * 8 * u); }
      cord(inks[i][0], 5, q, 1.7);
    }
    const n = 9, hoop = (i: number, front: boolean) => {
      const u = i / (n - 1), y = mix(base - 4, -h * 0.52, u * k), rx = (12 + u * 36 + sin(t * 9 + i) * 3) * (0.6 + 0.4 * k), ry = rx * 0.3, sway = sin(t * 7 - u * 4) * 7 * u, ink = inks[i % 4];
      const q = new Path2D();
      q.ellipse(sway + u * 8, y, rx, ry, -0.12, front ? 0.05 : PI - 0.05, front ? PI - 0.05 : TAU + 0.05);
      cord(front ? ink[0] : ink[1], 9 + u * 3, q, 1.8);
      if (!front) return;
      const lit0 = new Path2D(), a = loop(t * 9 + i * 1.7, PI);
      lit0.ellipse(sway + u * 8, y - 1.6, rx, ry, -0.12, clamp(a - 0.5, 0.1, PI - 0.1), clamp(a + 0.3, 0.1, PI - 0.1));
      g.strokeStyle = ink[2];
      g.lineWidth = 3.4;
      g.stroke(lit0);
    };
    for (let i = 0; i < n; i++) hoop(i, false);
    for (let i = 0; i < n; i++) hoop(i, true);
    // Three small kites caught up in it.
    for (let i = 0; i < 3; i++) {
      const a = t * 6 + i * 2.1, x = cos(a) * w * 0.62 + 6, y = -h * 0.22 + i * h * 0.2 + sin(a) * 9;
      at(x, y, sin(a) * 0.7, 0.8 * k, 0.8 * k, () => { pop(inks[i][0], P('M0-18L12-1 0 17-12-1Z'), 2); cut(inks[(i + 1) % 3][0], 'M0-18L12-1H0ZM0 17L-12-1H0Z'); line(INK, 1.4, 0, -18, 0, 17); line(INK, 1.4, -12, -1, 12, -1); });
    }
  },

  // Forge Storm: the fire comes too, and brings the tools.
  bo({ t, w, h }, base, k) {
    halo('#ff7a2b', 0, base * 0.4, h * 0.95, 0.85);
    const tongue = (i: number, scale: number, ink: Paint[number]) => {
      const x = w * 0.42 - i * w * 0.22, tall = h * [0.62, 0.96, 0.8, 0.6, 0.4][i] * (0.88 + 0.14 * sin(t * 19 + i * 2.2)) * k;
      return [ink, flame(x, base + 1, w * 0.17 * scale, tall * scale, -10 + sin(t * 15 + i) * 6)] as const;
    };
    for (let i = 4; i >= 0; i--) { const [ink, q] = tongue(i, 1, i % 2 ? '#d43d1c' : '#f0601f'); pop(ink, q, 2.4); }
    for (let i = 4; i >= 0; i--) { g.fillStyle = '#ffa02e'; g.fill(tongue(i, 0.72, '')[1]); }
    for (let i = 4; i >= 0; i--) { g.fillStyle = '#ffe07a'; g.fill(tongue(i, 0.42, '')[1]); }
    at(w * 0.2 + sin(t * 9) * 3, -h * 0.02 + abs(sin(t * 8)) * -9, sin(t * 8) * 0.24, k, k, () => prop('anvil', [-46, -32, 92, 64], ['M-40-22H18Q34-22 42-14 26-2 12-2L10 8 22 22H-22L-10 8-12-4Q-32-6-40-22Z'], () => {
      solid(['#6c7882', '#383c48', '#c2d0d0'], 'M-40-22H18Q34-22 42-14 26-2 12-2L10 8 22 22H-22L-10 8-12-4Q-32-6-40-22Z', 6, 2.6);
      cut('#ff8a3a', 'M-34-20H16V-15H-32Z');
      star(-2, -9, 4.4, GOLD, 0, 1.2);
    }));
    for (const [i, x, y] of [[0, -0.34, -0.4], [1, -0.72, -0.12]] as const) at(w * x, h * y + sin(t * 7 + i * 2) * 6, t * (i ? -7 : 8), k, k, () => {
      pop('#a9bbbd', P('M-12 12L-14-2C-14-20 14-20 14-2L12 12 5 11 7-2C7-11-7-11-7-2L-5 11Z'), 2.2);
      for (const [a, b] of [[-10, 0], [-7, -9], [7, -9], [10, 0]]) oval(INK, a, b, 1.2);
    });
    for (let i = 0; i < 12; i++) { const u = loop(t * 1.5 + grain(i), 1), x = w * (0.5 - grain(i + 4) * 1.5); g.globalAlpha = 1 - u; oval(i % 2 ? '#ffe07a' : '#ff8a3a', x - u * 22, base - u * h * 1.05, 2.6 * (1 - u * 0.6)); }
    g.globalAlpha = 1;
  },

  // Queen's Swarm: Her Majesty does not usually come out.
  yew({ t, w, h }, base, k) {
    halo('#ffd35a', 0, 0, h * 0.9, 0.7);
    g.globalAlpha = 0.24;
    for (let i = 0; i < 6; i++) oval('#5a3a1c', -w * 0.5 + cos(t * 5 + i) * 26, sin(t * 6 + i * 2) * h * 0.24, 26);
    g.globalAlpha = 1;
    for (let i = 0; i < 26; i++) {
      const a = t * (4 + grain(i) * 4) + i * 2.4, back = grain(i + 12) * w * 1.5;
      bee(w * 0.3 - back + cos(a) * 14, sin(a * 1.2 + i) * h * 0.24 + (grain(i + 3) - 0.5) * h * 0.62, (1 + grain(i + 8) * 0.7) * k, t + i, 1);
      if (i === 15) at(w * 0.06, sin(t * 6) * 6 - 2, sin(t * 6 + 1) * 0.06, 0.84 * k, 0.84 * k, () => queen(t));
    }
    for (let i = 0; i < 4; i++) { const u = loop(t * 1.2 + i / 4, 1); g.globalAlpha = 1 - u; glint(-w * 0.2 - u * 60, (grain(i) - 0.5) * h * 0.8, 6, '#fff6cf', t); }
    g.globalAlpha = 1;
  },

  // Overwound: something important has come loose, and is still going.
  rook({ t, w, h }, base, k) {
    halo('#ffe08a', 0, 0, h * 0.85, 0.5);
    const R = h * 0.47 * k, x = w * 0.06, turn = t * 7;
    for (let i = 0; i < 4; i++) { const u = loop(t * 1.7 + i / 4, 1); g.globalAlpha = 1 - u; puff('#e8dcc4', '#fff6e4', [[x - R - u * 44, base - 6 - u * 24, 5 + u * 7], [x - R - 9 - u * 40, base - 3 - u * 12, 4 + u * 5]], 1.6); }
    g.globalAlpha = 1;
    cogwheel(-w * 0.66, base - 17 - abs(sin(t * 8)) * 16, 17 * k, turn * 2.4, 'steel');
    cogwheel(-w * 0.98, base - 12 - abs(sin(t * 9 + 1)) * 22, 12 * k, turn * 3, 'brass');
    // A mainspring, uncoiling behind.
    const q = new Path2D();
    for (let i = 0; i <= 34; i++) { const u = i / 34, a = u * 15 + t * 14; q[i ? 'lineTo' : 'moveTo'](x - R * 0.5 - u * 62 + cos(a) * (6 + u * 7), -h * 0.24 - u * 12 + sin(a) * (9 + u * 7)); }
    cord('#ffe08a', 3, q, 1.6);
    cogwheel(x, base - R - 1, R, turn);
    at(x, base - R - 1, sin(t * 20) * 0.1, k, k, () => {
      ring(['#7ec8e3', '#2f7f9c', '#e8fbff'], 0, 0, 13, 2);
      line(INK, 3, 0, 0, cos(t * 24) * 9, sin(t * 24) * 9);
    });
    for (let i = 0; i < 6; i++) { const a = PI * 0.62 + (i / 6) * 0.6, d = loop(t * 5 + i * 0.37, 1); line(i % 2 ? GOLD : '#fffdf0', 2.4 * (1 - d), x + cos(a) * R + d * -24, base - 4 - d * 18, x + cos(a) * R - 9 - d * 26, base - 7 - d * 22); }
  },

  // Dinner Rush: soup of the day, all of it.
  pepper({ t, w, h }, base, k) {
    halo('#ff8a4a', 0, 0, h * 0.8, 0.5);
    const H = h * k, x1 = w * 0.5, crest = -H * 0.42, roll = sin(t * 8) * 3;
    const body = new Path2D(`M${-w * 1.15} ${base + 1}C${-w * 0.7} ${base - 8} ${-w * 0.55} ${crest + 34} ${-w * 0.16} ${crest + 2 + roll}C${w * 0.16} ${crest - 14 + roll} ${x1 + 6} ${crest + 2} ${x1 + 2} ${crest + 34}C${x1 - 4} ${crest + 22} ${x1 - 20} ${crest + 22} ${x1 - 24} ${crest + 40}C${x1 - 30} ${crest + 74} ${x1 - 8} ${base - 6} ${x1 + 8} ${base + 1}Z`);
    pop('#d8402a', body, 2.6);
    g.save();
    g.clip(body);
    cut('#a32a26', new Path2D(`M${-w * 1.2} ${base + 4}C${-w * 0.4} ${base - 10} ${-w * 0.1} ${crest + 60} ${x1 - 26} ${crest + 36}L${x1 + 14} ${base + 4}Z`));
    for (const [d, ink, lw] of [[5, '#ff9a5a', 7], [17, '#f0603a', 4]] as const) { const q = new Path2D(`M${-w * 0.9} ${base - 6 + d * 0.4}C${-w * 0.5} ${base - 20} ${-w * 0.46} ${crest + 36 + d} ${-w * 0.14} ${crest + d + roll}C${w * 0.16} ${crest - 14 + d + roll} ${x1 - 4} ${crest + d} ${x1 - 6} ${crest + 30}`); g.lineWidth = lw; g.strokeStyle = ink; g.stroke(q); }
    // Noodles.
    for (let i = 0; i < 3; i++) { const q = new Path2D(); for (let j = 0; j <= 14; j++) { const u = j / 14; q[j ? 'lineTo' : 'moveTo'](mix(-w * 0.7, w * 0.2, u), base - 12 - i * 13 - u * H * 0.22 + sin(u * 16 + t * 8 + i) * 4); } g.lineWidth = 3; g.strokeStyle = '#ffe9a8'; g.stroke(q); }
    g.restore();
    // Foam along the lip of it.
    puff('#ffd9b0', '#fff6e4', [[x1 + 1, crest + 30, 7], [x1 - 6, crest + 14 + roll, 8.5], [x1 - 20, crest + 3 + roll, 8], [x1 - 35, crest - 3 + roll, 6.4]].map(([x, y, r]) => [x, y + sin(t * 12 + x) * 2, r * k] as [number, number, number]), 2);
    // Riding it: a dumpling, a pancake, a cloche with somewhere to be.
    at(-w * 0.06, crest - 13 + roll + sin(t * 8 + 1) * 3, 0.1 + sin(t * 8) * 0.1, k, k, () => prop('cloche', [-40, -42, 80, 58], ['M-30 0C-30-40 30-40 30 0ZM-36 0H36V7H-36Z', 'M-5-30H5V-38H-5Z'], () => {
      ring(brass, 0, -34, 5, 2.2);
      solid(['#c8d6d6', '#7d909a', '#ffffff'], 'M-30 0C-30-40 30-40 30 0Z', 7, 2.4);
      solid(brass, 'M-36 0H36V7H-36Z', 3, 2.4);
      curve('#ffffff', 4, 'M-20-8Q-18-22-8-26');
    }));
    pancake(-w * 0.52, crest + 14 + sin(t * 9) * 5, 15 * k, cos(t * 9), sin(t * 9) * 0.3);
    at(-w * 0.78, crest + 44 + sin(t * 7 + 2) * 4, t * 2, k, k, () => { pop('#fff0d0', P('M-12 6C-14-8-5-12 0-12S14-8 12 6C6 11-6 11-12 6Z'), 2.2); curve('#d0a898', 2, 'M-6-6L-3 3M0-9V3M6-6L3 3'); });
    for (let i = 0; i < 5; i++) { const u = loop(t * 1.1 + i / 5, 1); g.globalAlpha = 0.7 * (1 - u); oval('#fff6e4', -w * 0.4 + i * 14 - u * 18, crest - 14 - u * 32, 3 + u * 6); }
    g.globalAlpha = 1;
  },

  // Blizzard: the north wind in person, cheeks and all.
  nils({ t, w, h }, base, k) {
    const puffed = 1 + sin(t * 9) * 0.05, x = -w * 0.2, R = h * 0.36 * k;
    halo('#d8f3ff', 0, 0, h * 0.95, 0.8);
    // What it blows: three curls of air and everything loose in the valley.
    for (let i = 0; i < 3; i++) {
      const y = R * 0.32 + (i - 1) * 15, q = new Path2D(), far = w * (0.62 + (i % 2) * 0.16);
      q.moveTo(x + R * 0.9, R * 0.3 + (i - 1) * 4);
      q.bezierCurveTo(x + R * 1.5, y + sin(t * 12 + i) * 5, far - 10, y + 6, far, y - 5);
      q.arc(far - 6, y - 7, 6.4 * k, 0.3, -PI * 0.9, true);
      cord('#ffffff', 4.6, q, 1.8);
    }
    const lumps: [number, number, number][] = [[-1.7, 0.42, 0.24], [-1.34, 0.12, 0.36], [-0.92, -0.42, 0.42], [-0.9, 0.42, 0.46], [-0.3, -0.72, 0.5], [0.34, -0.56, 0.5], [-0.3, 0.62, 0.5], [0, 0, 0.94]].map(([a, b, r], i) => [x + a * R + sin(t * 5 + i) * 1.6, b * R + cos(t * 5 + i * 2) * 1.6, r * R]);
    puff('#a9dcec', '#e6f8fd', lumps, 2.6);
    at(x, 0, sin(t * 9) * 0.03, k, k, () => {
      oval('#e6f8fd', 2, 2, 35, 33);
      for (const [a, b, r] of [[-12, 14, 11.5], [27, 14, 10]] as const) { oval('#a9dcec', a, b, r * puffed + 1.6); oval('#f7b3b0', a, b, r * puffed); oval('#ffd9d2', a - 3, b - 3, r * 0.4); }
      oval(INK, 14, 18, 6.4 * puffed, 7.4 * puffed);
      oval('#5b2140', 14.6, 19, 4, 4.8);
      for (const [a, d] of [[-7, 1], [21, -1]] as const) { oval(PAPER, a, -7, 7.2, 8, 2.4); oval(INK, a + 2.4, -5.6, 3.8, 4.6); oval('#ffffff', a + 1, -8, 1.5); curve(INK, 10, `M${a - 9 * d}-22L${a + 9 * d}-15`); curve('#ffffff', 5.4, `M${a - 9 * d}-22L${a + 9 * d}-15`); }
      pop('#ffd9d2', P('M5-2Q17 0 15 6 10 11 4 7Z'), 2.2);
    });
    for (let i = 0; i < 4; i++) {
      const u = i * w * 0.24, tall = h * [0.2, 0.3, 0.24, 0.16][i] * k, lean = 9 - i * 2, a = w * 0.54 - u;
      pop(i % 2 ? '#8fd4e8' : '#c8eef7', new Path2D(`M${a - 7} ${base + 1}L${a + lean - 2} ${base - tall * 0.7} ${a + lean + 3} ${base - tall} ${a + 8} ${base + 1}Z`), 2);
      g.fillStyle = '#ffffff';
      g.fill(new Path2D(`M${a - 3} ${base}L${a + lean - 1} ${base - tall * 0.66} ${a + lean + 3} ${base - tall} ${a + 1} ${base}Z`));
    }
    for (let i = 0; i < 12; i++) { const u = loop(t * 1.9 + grain(i), 1), y = R * 0.3 + (grain(i + 4) - 0.5) * h * 0.95 * u; if (i % 3) oval('#ffffff', mix(x + R, w * 0.86, u), y, 1.6 + grain(i + 9) * 2); else flake(mix(x + R, w * 0.86, u), y, 4 + u * 5, '#ffffff', t * 4 + i, 1.4); }
  },

  // The Great Toll: the note arrives, and then the bell does.
  warden({ t, w, h }, base, k) {
    halo('#ffc84a', 0, 0, h * 1.05, 0.7);
    for (let i = 3; i >= 0; i--) {
      const u = loop(t * 1.8 + i / 4, 1), ry = h * (0.3 + u * 0.34) * k, rx = w * (0.16 + u * 0.2) * k, x = w * (0.02 + u * 0.52), q = new Path2D();
      q.ellipse(x, 0, rx, ry, 0, -PI * 0.44, PI * 0.44);
      q.ellipse(x - rx * 0.4, 0, rx * 0.95, ry * 0.9, 0, PI * 0.42, -PI * 0.42, true);
      q.closePath();
      g.globalAlpha = min(1, (1 - u) * 2);
      pop(i % 2 ? '#fff3c0' : '#ffd35a', q, 2);
    }
    g.globalAlpha = 1;
    const swing = sin(t * 7) * 0.4;
    tollBell(-w * 0.12, -h * 0.34 * k, 0.66 * k, -swing - 0.16);
    for (let i = 0; i < 5; i++) { const x = w * 0.5 - i * w * 0.24, up = (4 + abs(sin(t * 16 + i * 1.7)) * 9) * k; at(x, base - up, sin(t * 9 + i) * 0.4, k, k, () => { pop('#8f9482', P('M-9-5L0-9 9-4 7 6-6 7Z'), 2); cut('#6d8a4a', 'M-9-5L0-9 9-4 4-3 0-5-5-1Z'); }); }
  },
};

// The breath before: the hall goes dark, everything leans in, and the name goes up.
export function flash({ p, t, who, x }: Fx, s: { left: number; w: number; h: number; floor: number }, chest: number) {
  const look = LOOKS[who!], on = over(p, 0, 0.16) * (1 - over(p, 0.86, 1)), x0 = s.left - x, y0 = chest - s.floor, R = max(74, chest * 1.16) + 5 * sin(t * 12);
  g.globalAlpha = on;
  const hole = new Path2D();
  hole.rect(x0 - 4, y0 - 4, s.w + 8, s.h + 8);
  hole.arc(0, 0, R, 0, TAU);
  g.fillStyle = fade('#1c0b1c', 0.74);
  g.fill(hole, 'evenodd');
  // Rays, thin at the middle and wide at the walls, in the fighter's own two colours.
  const far = s.w + s.h, n = 22;
  for (const [ink, seed, a0] of [[look.main, 0, 0.86], [look.accent, 40, 0.8]] as const) {
    g.fillStyle = fade(ink, a0);
    g.beginPath();
    for (let i = 0; i < n; i++) {
      const a = ((i + (seed ? 0.5 : 0)) / n) * TAU + sin(floor(t * 14) + i + seed) * 0.03, d = R + 10 + grain(i + seed + (floor(t * 14) % 3) * 9) * 30, wide = 0.035 + grain(i + seed) * 0.05;
      g.moveTo(cos(a) * d, sin(a) * d);
      g.lineTo(cos(a - wide) * far, sin(a - wide) * far);
      g.lineTo(cos(a + wide) * far, sin(a + wide) * far);
    }
    g.save();
    g.clip(hole, 'evenodd');
    g.fill();
    g.restore();
  }
  // Drawn in towards the chest, faster and faster.
  halo(look.accent, 0, 0, 40 + p * 44, 0.5);
  for (let i = 0; i < 18; i++) { const u = ease(loop(p * 1.5 + grain(i), 1)), a = grain(i + 30) * TAU + u * 1.4, d = mix(R - 6, 10, u); g.globalAlpha = on * sin(u * PI); glint(cos(a) * d, sin(a) * d, 5 + grain(i + 9) * 5, i % 2 ? '#fffdf0' : look.accent, a); }
  g.globalAlpha = on;
  // The name, on a banner a little off the level: over their head on an upright screen, and on a
  // wide one from behind them to the far wall, clear of the clock above and the thumbs below.
  g.font = '800 100px Georgia, serif';
  const long = g.measureText(look.super).width / 100, wide = s.w > s.h, mid = x0 + s.w / 2, way = mid < 0 ? -1 : 1, room = s.w / 2 + abs(mid) - R;
  const size = wide ? min(50, (room * 0.86) / long) : min(42, (s.w * 0.86) / long), above = -R - size * 1.7;
  // The Bellwarden leaves no room overhead on a squarer screen: under his feet, then.
  const top = wide ? y0 + s.h * 0.39 : above > y0 + s.h * 0.18 ? max(y0 + s.h * 0.24, above) : R + size * 1.5;
  const slide = (1 - snap(clamp(p * 4))) * s.w * (wide ? way : -1);
  g.save();
  g.clip(hole, 'evenodd');
  at((wide ? way * (R + room / 2) : mid) + slide, top, -0.05, 1, 1, () => {
    pop(look.main, new Path2D(`M${-s.w} ${-size * 0.86}H${s.w}V${size * 0.62}H${-s.w}Z`), 3);
    for (const y of [-size * 0.7, size * 0.46]) line(look.accent, 2.4, -s.w, y, s.w, y);
    g.font = `800 ${size.toFixed(1)}px Georgia, serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = size / 4.4;
    g.strokeStyle = INK;
    g.strokeText(look.super, 0, -size * 0.08);
    g.fillStyle = '#fff6e0';
    g.fillText(look.super, 0, -size * 0.08);
  });
  g.restore();
  g.lineWidth = 5; g.strokeStyle = INK; g.stroke(disc(0, 0, R));
  g.lineWidth = 2.4; g.strokeStyle = look.accent; g.stroke(disc(0, 0, R));
  g.globalAlpha = 1;
}
