// The four lands of the Saltwind Isles, printed by the engine in art.ts:
//   shore  a bright morning under chalk cliffs
//   reef   low tide, when the coral stands up out of the lagoon like a wood
//   wreck  a squall, and the bones of ships
//   lamp   midnight below the lighthouse
// Scenery is measured up from the foot of the level, as in art.ts; the sea's edge is at SEA.
import { TILE, type Edges, type FarTheme, type Theme, type View } from '../art';
import { type Brush, cut, glow, grain, line, oval, poly, wash } from '../../runner/ink';
import {
  at, cottage, crate, cut2d, type Den, type Earth, faint, fleck, glint, halo, haze, hill, keyline, mixInk, plum, prints, put, roll, type Scene, setFooting, sheet, verge, WIDE, wrapAt,
  zoom,
} from './press';

const { abs, cos, floor, max, min, PI, round, sin } = Math;
const TAU = PI * 2;
export const SEA = 158;
export const isFar = (theme: Theme): theme is FarTheme => theme === 'shore' || theme === 'reef' || theme === 'wreck' || theme === 'lamp';

export const lands: Record<FarTheme, Earth> = {
  shore: {
    make: 'sand', soil: '#d59a5c', dark: '#ab7142', light: '#e8b878', chip: '#fbe7bd', lip: '#f4d692', lipLight: '#fff3cc', lipDark: '#d9a861', ink: '#8a5634',
    deep: '#4a2c2e', block: '#cbb896', blockDark: '#98835f', blockLight: '#f1e4c4', wood: '#b0a08c', woodDark: '#7c6c60', woodLight: '#ddd2bd', water: '#38b2bd', waterDeep: '#1c7f96', foam: '#f2fff4',
  },
  reef: {
    make: 'coral', soil: '#8a4a78', dark: '#653260', light: '#ab6690', chip: '#d694aa', lip: '#f58a78', lipLight: '#ffd0a8', lipDark: '#c84f6c', ink: '#5a1f42',
    deep: '#26183c', block: '#8e6cab', blockDark: '#644786', blockLight: '#c3a3d2', wood: '#a08394', woodDark: '#6c526b', woodLight: '#d3b9bd', water: '#22a3ad', waterDeep: '#14677f', foam: '#d8fff0',
  },
  wreck: {
    make: 'timber', soil: '#6d4a38', dark: '#4b302b', light: '#8c6246', chip: '#b58a5e', lip: '#c3925a', lipLight: '#efc98a', lipDark: '#8b5b3c', ink: '#3a2028',
    deep: '#201a26', block: '#a5794c', blockDark: '#6f4a36', blockLight: '#d9ac74', wood: '#a06b42', woodDark: '#683f30', woodLight: '#d59c62', water: '#3c6f86', waterDeep: '#25495f', foam: '#e6f1e8',
  },
  lamp: {
    make: 'stone', soil: '#5d5878', dark: '#403c5c', light: '#7b7595', chip: '#9d97b4', lip: '#cfc4bf', lipLight: '#fbefd6', lipDark: '#8f859b', ink: '#2a2140',
    deep: '#161430', block: '#7f7a9c', blockDark: '#575274', blockLight: '#b0abc8', wood: '#8a5c4c', woodDark: '#573840', woodLight: '#c18a62', water: '#33518c', waterDeep: '#203562', foam: '#dfe8ff',
  },
};
export const suns: Record<FarTheme, { x: number; up: number; r: number; ink: string; ray: string } | null> = {
  shore: { x: 0.34, up: 176, r: 27, ink: '#fffdf0', ray: '#fff6cf' },
  reef: null,
  wreck: { x: 0.64, up: 92, r: 30, ink: '#fff3c4', ray: '#f7dfa0' },
  lamp: { x: 0.2, up: 206, r: 21, ink: '#fff6dc', ray: '#8d92cf' },
};
export const clouds: Record<FarTheme, [string, string, number] | null> = {
  shore: ['#fffdf2', '#cfe9e4', 1], reef: null, wreck: ['#71809a', '#48546f', 0.9], lamp: ['#5a5890', '#35356a', 0.8],
};

// ── Tiles ───────────────────────────────────────────────────────────────────

// One seamless square, 256 by 128. False where the engine's own masonry will do.
export function soil(g: Brush, theme: FarTheme, wrap: (x: number, y: number, draw: () => void) => void) {
  const p = lands[theme], r = (i: number) => grain(i + theme.length * 57);
  if (theme === 'lamp') return false;
  if (theme === 'shore') {
    // Every tide leaves a line.
    for (let row = 0; row < 8; row++) for (const [dy, ink, w] of [[0, p.dark, 1.5], [3.4, p.light, 3.4]] as const) {
      g.beginPath();
      for (let x = 0; x <= 256; x += 8) g.lineTo(x, row * 16 + 5 + dy + 3 * sin((x / 256) * TAU * 2 + row * 1.7) + 1.5 * sin((x / 256) * TAU * 5 + row));
      g.lineWidth = w;
      g.strokeStyle = ink + (row % 3 ? '66' : 'b0');
      g.stroke();
    }
    for (let i = 0; i < 90; i++) wrap(r(i + 200) * 256, r(i + 230) * 128, () => oval(g, i % 3 ? p.dark : p.chip, 0, 0, 0.7 + r(i) * 0.6));
    for (let i = 0; i < 13; i++) wrap(r(i + 100) * 256, r(i + 130) * 128, () => {
      const s = 2.8 + r(i + 150) * 3;
      oval(g, p.dark, 0.6, 1, s * 1.15, s * 0.8);
      oval(g, i % 3 ? p.chip : '#b9a58f', 0, 0, s, s * 0.7);
      oval(g, '#fffaea88', -s * 0.25, -s * 0.24, s * 0.45, s * 0.2);
    });
    // Shells, a whelk, a star.
    for (const [x, y, a] of [[44, 38, 0.4], [196, 92, -0.7]]) wrap(x, y, () => {
      g.rotate(a);
      cut(g, p.dark, 'M-8 5Q-10-7 0-9 10-7 8 5L3 8H-3Z');
      cut(g, '#fff0d0', 'M-7 4Q-8-7 0-8 8-7 7 4L2.6 6.6H-2.6Z');
      for (const u of [-4.4, 0, 4.4]) line(g, '#e39a78', 1.1, u * 0.3, 5, u, -5);
    });
    wrap(126, 104, () => {
      cut(g, p.dark, 'M-11 3Q-4-6 6-5 12-3 10 3 3 7-11 3Z');
      cut(g, '#f7dcae', 'M-10 2Q-4-6 5-5 10-3 9 2 3 5-10 2Z');
      for (const u of [-3, 1, 5]) line(g, '#c9875c', 1, u, -4, u - 2, 3);
    });
    wrap(232, 40, () => star(g, 0, 0, 8, '#e8785a', p.dark));
  } else if (theme === 'reef') {
    for (let i = 0; i < 16; i++) wrap(r(i) * 256, r(i + 20) * 128, () => cut2d(g, i % 2 ? mixInk(p.soil, p.dark, 0.55) : mixInk(p.soil, p.light, 0.4), 14 + r(i + 60) * 16, 4 + r(i + 80) * 5, i + 3, false));
    // Brain coral: worm-tracks that never cross.
    for (const [x, y] of [[62, 42], [190, 88]]) wrap(x, y, () => {
      oval(g, p.dark, 1, 1.4, 24, 16);
      oval(g, mixInk(p.light, p.chip, 0.35), 0, 0, 23, 15);
      g.save();
      g.beginPath();
      g.ellipse(0, 0, 22, 14, 0, 0, TAU);
      g.clip();
      for (let k = 0; k < 7; k++) {
        g.beginPath();
        for (let u = -24; u <= 24; u += 3) g.lineTo(u, -15 + k * 5 + 1.8 * sin(u * 0.55 + k * 2));
        g.lineWidth = 1.5;
        g.strokeStyle = p.soil;
        g.stroke();
      }
      g.restore();
    });
    for (let i = 0; i < 26; i++) wrap(r(i + 100) * 256, r(i + 130) * 128, () => {
      const s = 1.6 + r(i + 150) * 2.7;
      oval(g, p.light, -0.4, -0.5, s * 1.35, s * 1.1);
      oval(g, mixInk(p.dark, p.deep, 0.4), 0.2, 0.2, s, s * 0.8);
    });
    for (const [x, y] of [[118, 18], [246, 60], [18, 100]]) wrap(x, y, () => {
      line(g, p.chip, 2, 0, 8, 0, 0, -5, -6);
      line(g, p.chip, 2, 0, 1, 5, -5);
      line(g, p.chip, 1.4, -5, -6, -8, -5);
      line(g, p.chip, 1.4, 5, -5, 5, -9);
    });
  } else {
    // A ship's side: strakes, butts and trenails, and tar in every seam.
    for (let row = 0; row < 8; row++) {
      const y = row * 16, off = r(row) * 128;
      g.fillStyle = [p.soil, mixInk(p.soil, p.light, 0.42), mixInk(p.soil, p.dark, 0.3)][(row * 2) % 3];
      g.fillRect(0, y, 256, 16);
      line(g, mixInk(p.soil, p.light, 0.75), 1.3, 0, y + 2.2, 256, y + 2.2);
      for (let i = 0; i < 9; i++) wrap(r(row * 11 + i) * 256, y + 5 + r(row * 13 + i) * 8, () => line(g, p.dark + 'aa', 1, -9 - r(i) * 8, 0, 0, 0.8, 8 + r(i + 4) * 9, -0.3));
      for (const x of [off, off + 128]) wrap(x % 256, y + 8, () => {
        line(g, p.dark, 1.6, 0, -8, 0, 8);
        for (const u of [-4.5, 4.5]) for (const v of [-3.4, 3.8]) (oval(g, p.dark, u, v, 1.5), oval(g, p.chip, u - 0.4, v - 0.5, 0.7));
      });
      line(g, mixInk(p.dark, p.deep, 0.5), 2, 0, y, 256, y);
    }
    for (const [x, y] of [[86, 40], [214, 104]]) wrap(x, y, () => {
      oval(g, p.dark, 0, 0, 8, 5);
      oval(g, p.light, 0, 0, 5.6, 3.2);
      oval(g, p.dark, 0.4, 0, 2.4, 1.2);
    });
  }
  return true;
}

function star(g: Brush, x: number, y: number, r: number, ink: string, edge = plum) {
  at(g, x, y, 0.2, r / 10, r / 10, () => {
    cut(g, ink, 'M0-10Q1.6-4 3-3.4 6-3.6 9.6-3 6 0 4.4 1.4 4.8 4 6 8.4 2 6.4 0 4.8-2 6.4-6 8.4-4.8 4-4.4 1.4-6 0-9.6-3-6-3.6-3-3.4-1.6-4 0-10Z', edge, 1.6);
    for (let i = 0; i < 5; i++) at(g, 0, 0, (i * TAU) / 5, 1, 1, () => oval(g, '#ffd9a8', 0, -5, 0.9));
  });
}

// What the ground wears on top. Each lip repeats every eight tiles and is clipped a hair
// outside its own tile, so neighbours print the same thing twice and meet without a seam.
export function crest(g: Brush, theme: FarTheme, e: Edges, col: number) {
  const p = lands[theme], base = col * TILE;
  g.save();
  g.beginPath();
  g.rect(e.left ? -1 : -6, -8, (e.right ? 33 : 38) + (e.left ? 1 : 6), 46);
  g.clip();
  if (theme === 'shore') {
    const u = (x: number) => ((x + base) / 256) * TAU;
    const top = (x: number) => -1.4 - 0.9 * sin(u(x) * 3) - 0.6 * sin(u(x) * 8 + 1);
    const hang = (x: number) => 8 + 1.6 * sin(u(x) * 5 + 2) + 1.3 * sin(u(x) * 13);
    const from = e.left ? -2 : -3.6, to = e.right ? 34 : 35.6;
    const strip = (ink: string, low: (x: number) => number) => {
      g.beginPath();
      if (e.left) g.moveTo(from, top(from));
      else (g.moveTo(from + 1, 5), g.quadraticCurveTo(from, top(0) + 0.4, 3, top(3)));
      for (let x = e.left ? 0 : 4; x <= (e.right ? 34 : 28); x += 2) g.lineTo(x, top(x));
      if (e.right) g.lineTo(to, low(to));
      else (g.quadraticCurveTo(to, top(32) + 0.4, to - 1, 5), g.quadraticCurveTo(to - 1, low(32) + 1, 29, low(29)));
      for (let x = e.right ? 32 : 28; x >= (e.left ? -2 : 4); x -= 2) g.lineTo(x, low(x));
      if (!e.left) g.quadraticCurveTo(from + 1, low(0) + 1, from + 1, 5);
      g.closePath();
      g.fillStyle = ink;
      g.fill();
    };
    strip(p.dark, (x) => hang(x) + 3);
    strip(p.lipDark, hang);
    strip(p.lip, (x) => hang(x) - 2.6);
    strip(p.lipLight, (x) => 2.4 + 0.7 * sin(u(x) * 6));
    // Wind ripples.
    for (const [x, y, w] of [[5, 5, 8], [19, 4.4, 9]]) line(g, p.lipDark, 0.9, x, y, x + w * 0.5, y - 0.7, x + w, y);
    g.beginPath();
    if (!e.left) (g.moveTo(-2.6, 8), g.quadraticCurveTo(-3.8, top(0) + 0.4, 3, top(3)));
    for (let x = e.left ? -2 : 4; x <= (e.right ? 34 : 28); x += 2) g.lineTo(x, top(x));
    if (!e.right) g.quadraticCurveTo(35.8, top(32) + 0.4, 34.6, 8);
    g.lineWidth = 1.5;
    g.strokeStyle = p.ink;
    g.stroke();
  } else if (theme === 'reef') {
    // A crust of living coral, bud against bud.
    const buds: number[][] = [];
    for (let i = -2; i <= 10; i++) {
      const n = (((col * 8 + i) % 64) + 64) % 64, x = i * 4;
      if ((!e.left && x < 0) || (!e.right && x > 32)) continue;
      buds.push([x, 5 + grain(n + 700) * 2.4 + (n % 2) * 2.2, 3.3 + grain(n + 740) * 1.7], [x + 2, 1 - grain(n + 780) * 1.4, 2.7 + grain(n + 820) * 0.8]);
    }
    for (const [x, y, r] of buds) oval(g, p.ink, x, y, r + 1.4);
    for (const [x, y, r] of buds) oval(g, p.lipDark, x, y, r);
    for (const [x, y, r] of buds) oval(g, p.lip, x - 0.5, y - 0.9, r * 0.82);
    g.fillStyle = p.lip;
    g.fillRect(e.left ? -1 : 0, 0.4, e.right ? 34 : 32, 4);
    for (const [x, y, r] of buds) oval(g, y < 2 ? p.lipLight : '#ffa98c', x - 0.9, y - 1.4, r * 0.42, r * 0.34);
  } else if (theme === 'wreck') {
    // Deck boards, end to end, worn pale down the middle.
    const joint = col % 3 === 1 ? 9 : col % 3 === 2 ? 25 : -99, a = e.left ? -3 : -3.4, b = e.right ? 35 : 35.4;
    line(g, p.dark, 3.4, a + 1, 11.6, b - 1, 11.6);
    g.beginPath();
    g.roundRect(a, -1.4, b - a, 11.6, [e.left ? 0 : 3, e.right ? 0 : 3, e.right ? 0 : 2, e.left ? 0 : 2]);
    g.fillStyle = p.lip;
    g.fill();
    line(g, p.lipLight, 2.6, a + 2, 0.8, b - 2, 0.8);
    line(g, p.lipDark, 2.6, a + 1, 8.2, b - 1, 8.2);
    line(g, p.lipDark, 0.9, 3 + (col % 4) * 3, 4.2, 15 + (col % 4) * 2, 4.7);
    line(g, p.lipDark, 0.9, 21, 3.4, 30, 3.8);
    g.beginPath();
    g.roundRect(a, -1.4, b - a, 11.6, [e.left ? 0 : 3, e.right ? 0 : 3, e.right ? 0 : 2, e.left ? 0 : 2]);
    g.lineWidth = 1.6;
    g.strokeStyle = p.ink;
    g.stroke();
    if (joint > 0) {
      line(g, p.ink, 1.5, joint, -1, joint, 10);
      for (const u of [-3.6, 3.6]) (oval(g, p.ink, joint + u, 4.2, 1.5), oval(g, '#f6e0b4', joint + u - 0.4, 3.7, 0.6));
    }
    // Bladderwrack caught along the edge.
    if (col % 4 === 1) for (const [x, h] of [[12, 9], [16, 14], [20, 8]]) (line(g, plum, 3.4, x, 9, x + 1, 9 + h), line(g, '#7f8a44', 1.8, x, 9, x + 1, 9 + h), oval(g, '#a5ab58', x + 1, 9 + h, 2));
  } else {
    // Dressed coping with a brass nosing: the keepers were proud of their steps.
    const a = e.left ? 0 : -3, b = e.right ? 32 : 35;
    line(g, p.dark, 3, a + 1, 12.4, b - 1, 12.4);
    for (const [u, v] of col % 2 ? [[a, 16], [16, b]] : [[a, b]]) {
      g.beginPath();
      g.roundRect(u + 0.3, -1.6, v - u - 0.6, 12.4, 2.4);
      g.fillStyle = p.lip;
      g.fill();
      g.lineWidth = 1.6;
      g.strokeStyle = p.ink;
      g.stroke();
      line(g, p.lipLight, 1.9, u + 3, 0.8, v - 3.4, 0.8);
      line(g, p.lipDark, 1, u + 7, 3, u + 9, 5.4);
      g.fillStyle = '#d79a3c';
      g.fillRect(u + 1, 6.4, v - u - 2, 3.4);
      g.fillStyle = '#ffd978';
      g.fillRect(u + 1, 6.4, v - u - 2, 1.1);
    }
    for (const x of [8, 24]) oval(g, '#8a5526', x, 8.2, 0.9);
  }
  g.restore();
}

const barnacle = (g: Brush, x: number, y: number, r: number) => {
  cut(g, plum, `M${x - r - 1} ${y + r}L${x - r * 0.5} ${y - r}H${x + r * 0.5}L${x + r + 1} ${y + r}Z`);
  cut(g, '#fff3da', `M${x - r} ${y + r - 0.6}L${x - r * 0.45} ${y - r + 0.5}H${x + r * 0.45}L${x + r} ${y + r - 0.6}Z`);
  oval(g, '#8b6a62', x, y - r + 0.8, r * 0.4, r * 0.26);
};

export function block(g: Brush, theme: FarTheme, e: Edges, v: number) {
  const p = lands[theme];
  crate(g, theme === 'reef' ? 9 : theme === 'wreck' ? 3 : 4.5);
  g.fillStyle = p.block;
  g.fill();
  g.save();
  g.clip();
  if (theme === 'shore') {
    // Harbour stone, with the marks of the tide on it.
    poly(g, p.blockDark, 0, 32, 0, 27.4, 27.4, 27.4, 27.4, 0, 32, 0, 32, 32);
    poly(g, p.blockLight, 0, 0, 32, 0, 27.4, 4.2, 4.2, 4.2, 4.2, 27.4, 0, 32);
    g.fillStyle = v === 1 ? mixInk(p.block, p.blockLight, 0.3) : p.block;
    g.fillRect(4.2, 4.2, 23.2, 23.2);
    for (let i = 0; i < 6; i++) oval(g, i % 2 ? p.blockDark : p.blockLight, 7 + grain(i + v * 7) * 18, 7 + grain(i + 30 + v * 7) * 18, 1 + grain(i), 0.7);
    if (v === 0) line(g, p.blockDark, 1.2, 9, 5, 12, 10, 9, 15, 11, 18);
    if (v === 2) (barnacle(g, 20, 20, 3), barnacle(g, 14.4, 22, 2.2), barnacle(g, 23.6, 14.4, 2));
    if (v === 1) line(g, p.blockDark, 1.2, 26, 13, 21, 15, 19, 20);
  } else if (theme === 'reef') {
    poly(g, p.blockDark, 0, 32, 4, 28, 20, 27, 27, 20, 28, 4, 32, 0, 32, 32);
    poly(g, p.blockLight, 0, 0, 27, 0, 22, 4, 7, 5, 4.6, 9, 4, 24, 0, 28);
    for (const [x, y, r] of [[[11, 12, 3.6], [21, 10, 2.4], [20, 21, 4], [10, 23, 2.2]], [[16, 14, 5], [8, 22, 2.4], [24, 23, 2.6]], [[10, 10, 2.6], [22, 14, 3.8], [13, 21, 3.4]]][v]) {
      oval(g, p.blockLight, x - 0.6, y - 0.8, r * 1.28, r * 1.1);
      oval(g, mixInk(p.blockDark, plum, 0.4), x, y, r, r * 0.84);
    }
  } else if (theme === 'wreck') {
    // A cargo crate, iron at the corners.
    g.fillStyle = p.blockDark;
    g.fillRect(0, 0, 32, 32);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = [p.block, mixInk(p.block, p.blockLight, 0.35), p.block, mixInk(p.block, p.blockDark, 0.3)][(i + v) % 4];
      g.fillRect(i * 8 + 0.6, 0, 6.9, 32);
      line(g, p.blockDark, 0.8, i * 8 + 3, 9 + i * 2, i * 8 + 3.6, 21 - i);
    }
    if (v === 1) (line(g, plum, 6.4, 5, 27, 27, 5), line(g, p.blockLight, 3.8, 5, 27, 27, 5));
    for (const y of [4.4, 27.6]) {
      line(g, plum, 7.4, -1, y, 33, y);
      line(g, p.block, 4.6, -1, y, 33, y);
      line(g, p.blockLight, 1.3, -1, y - 1.4, 33, y - 1.4);
    }
    for (const x of [4.4, 27.6]) for (const y of [4.4, 27.6]) (oval(g, plum, x, y, 2.4), oval(g, '#c4b6a4', x - 0.4, y - 0.5, 1.2));
    if (v === 2) cut(g, '#4b302b', 'M16 9.6a2.4 2.4 0 1 1-.1 0ZM15 14.4H17V20.4Q20 20 20.6 17.4H22Q21.4 22.4 16 22.6 10.6 22.4 10 17.4H11.4Q12 20 15 20.4Z');
  } else {
    poly(g, p.blockDark, 0, 32, 0, 27, 27, 27, 27, 0, 32, 0, 32, 32);
    poly(g, p.blockLight, 0, 0, 32, 0, 27.6, 4.4, 4.4, 4.4, 4.4, 27.6, 0, 32);
    g.fillStyle = v === 1 ? mixInk(p.block, p.blockLight, 0.2) : p.block;
    g.fillRect(4.4, 4.4, 22.6, 22.6);
    if (v === 2) {
      // The keepers' mark: a compass star.
      cut(g, p.blockDark, 'M16 7L17.8 14.2 25 16 17.8 17.8 16 25 14.2 17.8 7 16 14.2 14.2Z');
      cut(g, p.blockLight, 'M16 8.6L16.6 15.4 16 16 9 16 14.8 14.8Z');
    } else (line(g, p.blockDark, 1.2, 9 + v * 4, 5, 11 + v * 4, 10, 8 + v * 4, 14), line(g, p.blockDark, 1.2, 25, 19 - v, 20, 21 - v, 18, 25));
    for (const x of [5.6, 26.4]) for (const y of [5.6, 26.4]) (oval(g, plum, x, y, 1.9), oval(g, '#ffd27a', x - 0.4, y - 0.5, 1));
  }
  g.restore();
  keyline(g, theme === 'reef' ? 9 : theme === 'wreck' ? 3 : 4.5);
  if (!e.up) topping(g, theme, 1, 31, 0.6);
}

// Whatever settles on a thing that has been left out at sea.
export function topping(g: Brush, theme: FarTheme, a: number, b: number, y: number) {
  const p = lands[theme], w = b - a;
  if (theme === 'lamp') return;
  if (theme === 'reef') {
    for (const [u, r] of [[0.12, 2.6], [0.25, 3.3], [0.4, 2.4], [0.86, 2.7]]) oval(g, p.ink, a + u * w, y, r + 1.2);
    for (const [u, r] of [[0.12, 2.6], [0.25, 3.3], [0.4, 2.4], [0.86, 2.7]]) (oval(g, p.lipDark, a + u * w, y, r), oval(g, p.lip, a + u * w - 0.5, y - 0.6, r * 0.75), oval(g, p.lipLight, a + u * w - 0.8, y - 1.2, r * 0.34));
    return;
  }
  // Weed, hung out to dry.
  const [dark, lit] = theme === 'shore' ? ['#6f9550', '#c3d678'] : ['#66763f', '#a9b360'];
  const strands = [[0.14, 4.5], [0.26, 7.5], [0.4, 5]];
  for (const [ink, fat] of [[plum, 2], [dark, 0]] as const) {
    line(g, ink, 3.4 + fat, a + 3.4, y, a + w * 0.5, y);
    for (const [u, h] of strands) line(g, ink, 2.6 + fat, a + u * w, y, a + u * w + 0.8, y + h * 0.5, a + u * w - 0.3, y + h);
  }
  line(g, lit, 1.4, a + 4, y - 0.7, a + w * 0.44, y - 0.5);
}

// Urchins where there is water about; ashore, the keepers set broken lamp-glass in mortar.
export function spikes(g: Brush, theme: FarTheme, e: Edges, v: number) {
  const p = lands[theme];
  const T = e.up ? -1 : 19, L = e.left ? -1 : 0.8, R = e.right ? 33 : 31.2;
  const bed = () => {
    g.beginPath();
    g.roundRect(L, T, R - L, (e.down ? 34 : 31.4) - T, [e.up || e.left ? 0 : 5, e.up || e.right ? 0 : 5, 0, 0]);
  };
  const urchins = theme === 'shore' || theme === 'reef';
  bed();
  g.fillStyle = mixInk(p.dark, p.deep, 0.35);
  g.fill();
  if (e.up && !urchins) for (const [row, odd] of [[0, 0], [1, 1]]) for (let i = -1; i < 3; i++) {
    g.fillStyle = mixInk(p.dark, p.deep, 0.12 + 0.16 * grain(i + 9 + row));
    g.beginPath();
    g.roundRect(i * 16 + odd * 8 + 1, row * 16 + 1, 14, 14, 2.4);
    g.save();
    g.clip();
    g.fillRect(L, -1, R - L, 34);
    g.restore();
  }
  if (urchins) for (let i = 0; i < 5; i++) {
    const x = 4 + grain(i + v * 9) * 24, y = (e.up ? 3 : 25) + grain(i + 20 + v * 9) * (e.up ? 26 : 5);
    oval(g, p.dark, x, y, 3 + grain(i) * 3, 2 + grain(i + 5) * 1.4);
    oval(g, mixInk(p.dark, p.soil, 0.5), x - 0.7, y - 0.7, 2, 1.2);
  }
  if (!e.up) {
    if (urchins) {
      const ball = (x: number, y: number, r: number, seed: number, n: number) => {
        for (const [ink, long, wide] of [[plum, 1.14, 3.4], ['#d8435f', 0.94, 2]] as const) for (let i = 0; i < n; i++) {
          const a = PI * (1.04 - (i / (n - 1)) * 1.08), l = r + (i % 2 ? 6.4 : 9.6) + 1.6 * grain(seed + i), dx = cos(a), dy = -sin(a);
          poly(g, ink, x + dx * l * long, y + dy * l * long, x - dy * wide + dx * r * 0.5, y + dx * wide + dy * r * 0.5, x + dy * wide + dx * r * 0.5, y - dx * wide + dy * r * 0.5);
          if (ink !== plum) poly(g, '#ffe9c0', x + dx * l * 0.94, y + dy * l * 0.94, x + dx * l * 0.7 - dy * 0.8, y + dy * l * 0.7 + dx * 0.8, x + dx * l * 0.7 + dy * 0.8, y + dy * l * 0.7 - dx * 0.8);
        }
        oval(g, plum, x, y, r + 1.5, r + 0.9);
        oval(g, '#5c2350', x, y, r, r - 0.6);
        oval(g, '#8f3c6c', x - r * 0.24, y - r * 0.3, r * 0.6, r * 0.42);
        oval(g, '#f5b0ae', x - r * 0.42, y - r * 0.5, r * 0.2, r * 0.14);
      };
      if (v === 1) (ball(7.6, 24.4, 4.4, 3, 7), ball(21, 21.6, 7, 1, 9));
      else if (v) (ball(25, 24, 4.6, 5, 7), ball(11.4, 21.6, 7.2, 12, 9));
      else (ball(26.6, 25, 3.6, 8, 7), ball(5.4, 25, 3.6, 4, 7), ball(16, 21.2, 7.2, 20, 9));
    } else {
      const shard = (x: number, h: number, w: number, k: number, ink: string, lit: string) => {
        const top = 22 - h;
        poly(g, plum, x + k, top - 3, x + w + 1.6, 23, x - w - 1.6, 23);
        poly(g, ink, x + k, top, x + w, 23, x - w, 23);
        poly(g, lit, x + k, top, x - w * 0.1, 23, x - w, 23);
        line(g, '#fffdf0', 1.2, x + k - 0.6, top + 3, x - w * 0.5, 17);
      };
      const glass = [['#3f9f96', '#a8efd4'], ['#d9702c', '#ffc863'], ['#4f7fc0', '#b7dcf7']];
      [[4.6, 15, 3.8, -1.4], [12.4, 21, 4.4, 1.2], [20, 16, 4, -1], [27.6, 20, 4, 0.8]].forEach(([x, h, w, k], i) => shard(x, h - ((i + v) % 3) * 2, w, k, glass[(i + v) % 3][0], glass[(i + v) % 3][1]));
      g.fillStyle = p.lipDark;
      g.beginPath();
      g.roundRect(L, 20.6, R - L, 6, 2);
      g.fill();
      line(g, p.lip, 1.4, L + 1, 21.8, R - 1, 21.8);
      g.beginPath();
      g.roundRect(L, 20.6, R - L, 6, 2);
      g.lineWidth = 1.4;
      g.strokeStyle = plum;
      g.stroke();
    }
  }
  g.beginPath();
  if (!e.left) (g.moveTo(L, T + 4), g.lineTo(L, 33));
  if (!e.right) (g.moveTo(R, T + 4), g.lineTo(R, 33));
  if (!e.down) (g.moveTo(L, 31.4), g.lineTo(R, 31.4));
  g.lineWidth = 1.7;
  g.strokeStyle = plum;
  g.stroke();
}

export function sprout(g: Brush, theme: FarTheme, v: number) {
  if (theme === 'shore') {
    if (v === 0) {
      // Thrift.
      for (const [x, y] of [[-6, -11], [0, -16], [6, -10]]) {
        line(g, '#4c6b3e', 1.5, x * 0.3, 1, x, y);
        oval(g, plum, x, y, 3.9, 3.4);
        oval(g, '#ee7f96', x, y, 3, 2.5);
        oval(g, '#ffc4c4', x - 0.8, y - 0.8, 1.5, 1);
      }
      cut(g, '#7f9f57', 'M-9 1Q-8-5-4-3-2-7 1-4 5-7 6-3 10-4 9 1Z', plum, 0.9);
    } else if (v === 1) {
      // Marram, combed by the wind.
      for (const [a, h] of [[-0.5, 13], [-0.1, 19], [0.25, 22], [0.6, 18], [0.95, 13]]) at(g, 0, 1, a, 1, h / 20, () => cut(g, a < 0.2 ? '#93a95c' : '#6f8a4c', 'M-1.8 0Q-2-10 3-20 3.4-8 1.8 0Z', '#3f5434', 0.8));
    } else star(g, 0, -3.4, 6.4, '#ef7c5a');
  } else if (theme === 'reef') {
    if (v === 0) {
      // An anemone.
      for (let i = 0; i < 9; i++) {
        const a = -1.15 + (i / 8) * 2.3, x = sin(a) * 11, y = -8 - cos(a) * 9;
        line(g, plum, 4, sin(a) * 4, -6, x, y);
        line(g, i % 2 ? '#8ff0cf' : '#54c8b4', 2.3, sin(a) * 4, -6, x, y);
        oval(g, '#e8fff0', x, y, 1.3);
      }
      cut(g, '#c84f8a', 'M-6 1Q-5-8 0-8 5-8 6 1Z', plum, 1.2);
    } else if (v === 1) {
      for (const [x, h, w] of [[-6, 9, 3], [0, 17, 3.6], [6, 12, 3.2]]) {
        cut(g, '#eeb24e', `M${x - w * 0.7} 1L${x - w}${-h}H${x + w}L${x + w * 0.7} 1Z`, plum, 1.2);
        oval(g, plum, x, -h, w + 0.4, 1.8);
        oval(g, '#8a4a2c', x, -h, w - 0.8, 1);
      }
    } else for (const [w, ink] of [[4.2, plum], [2.2, '#ffb7a0']] as const) {
      line(g, ink, w, 0, 1, 0, -7, -6, -13, -6, -18);
      line(g, ink, w, 0, -6, 6, -11, 9, -17);
      line(g, ink, w, -4, -11, -10, -13);
      line(g, ink, w, 5, -10, 4, -17);
    }
  } else if (theme === 'wreck') {
    if (v === 0) {
      // Somebody's letter, still in its bottle.
      at(g, 0, -4, 0.24, 1, 1, () => {
        cut(g, '#6fb39c', 'M-10-4.4H3Q6-4 7-2H11V2H7Q6 4 3 4.4H-10Q-12 0-10-4.4Z', plum, 1.3);
        cut(g, '#fff3d6', 'M-8-2.4H1V2.4H-8Z');
        line(g, '#d8573a', 1, -6, 0, -1, 0);
        cut(g, '#b9723a', 'M10.6-1.8H13.6V1.8H10.6Z', plum, 1);
        line(g, '#d9fff0', 1, -9, -3, 2, -3);
      });
    } else if (v === 1) {
      // A bollard and a fake of rope.
      cut(g, '#4b4a5c', 'M-4 1V-10Q-7-11-6-14H6Q7-11 4-10V1Z', plum, 1.3);
      line(g, '#7c7b90', 1.4, -2, -1, -2, -9);
      for (const y of [-1.4, -4]) (line(g, plum, 4, -8, y, 8, y), line(g, '#e2bf84', 2.2, -8, y, 8, y));
    } else for (const [x, h, k] of [[-5, 10, -3], [0, 16, 1], [5, 11, 4]]) {
      line(g, plum, 3.2, x * 0.5, 1, x, -h * 0.6, x + k, -h);
      line(g, '#8c9750', 1.7, x * 0.5, 1, x, -h * 0.6, x + k, -h);
      oval(g, '#b7bd6c', x + k, -h, 1.8, 2.2);
    }
  } else if (v === 0) {
    // Sea campion.
    cut(g, '#6f8f7c', 'M-10 1Q-9-5-5-4-2-8 1-5 5-8 6-4 11-4 10 1Z', plum, 1);
    for (const [x, y] of [[-5, -7], [1, -11], [6, -6]]) {
      for (let i = 0; i < 5; i++) oval(g, '#fffaf0', x + cos(i * 1.257) * 2.3, y + sin(i * 1.257) * 2.1, 1.5);
      oval(g, '#c9a7c0', x, y, 1.1);
    }
  } else if (v === 1) {
    // A keeper's lantern, left burning.
    glow(g, 0, -7, 13, '#ffc95a88');
    cut(g, '#ffd66e', 'M-4-1V-10H4V-1Z', plum, 1.3);
    cut(g, '#fffbe0', 'M-1.4-2Q-3-6 0-9 3-6 1.4-2Z');
    cut(g, '#c98a3a', 'M-6 1V-1.4H6V1ZM-5-10L-2-14H2L5-10Z', plum, 1.1);
    line(g, plum, 1.2, -2.4, -14, 0, -17, 2.4, -14);
  } else {
    cut(g, '#8a7fae', 'M-6 1L-4.6-8H4.6L6 1Z', plum, 1.2);
    cut(g, '#cfc4bf', 'M-7-8H7V-11H-7Z', plum, 1.2);
    line(g, '#b7aed2', 1.2, -3, -1, -2.4, -6);
  }
}

// ── Scenery ─────────────────────────────────────────────────────────────────

// Open water from the horizon down, in three flat inks, with light lying on it.
function ocean(g: Brush, far: string, mid: string, near: string, lit: string, dim: string, seed: number) {
  for (const [ink, y] of [[far, SEA], [mid, SEA - 16], [near, SEA - 44]] as const) {
    g.fillStyle = ink;
    g.fillRect(-4, -y, WIDE + 8, y + 60);
  }
  setFooting(near);
  for (let i = 0; i < 74; i++) {
    const d = grain(i + seed) ** 1.3, w = (6 + grain(i + seed + 90) * 26) * (0.5 + d * 1.5);
    put(g, grain(i + seed + 180) * WIDE, -SEA + 3 + d * 100, 60, () => cut(g, i % 3 ? lit : dim, `M${round(-w)} 0Q0-${1.2 + round(d * 2)} ${round(w)} 0 0 ${1.2 + round(d * 2)} ${round(-w)} 0Z`));
  }
}
function sail(g: Brush, x: number, y: number, s: number, hull: string, cloth: string, shade: string) {
  put(g, x, y, 30 * s, () => {
    g.scale(s, s);
    cut(g, cloth, 'M1-4V-34Q15-20 17-4Z');
    cut(g, shade, 'M-1-4V-29Q-10-16-13-4Z');
    cut(g, hull, 'M-17-3H20L14 4H-11Z');
  });
}
// A pillar of rock with the sea at its feet. `arch` cuts a doorway through it.
function stack(g: Brush, x: number, y: number, w: number, h: number, seed: number, ink: { rock: string; lit: string; dark: string; cap: string; capLit: string }, arch = 0) {
  put(g, x, y, w * 1.5, () => {
    const n = 7, L: number[] = [], R: number[] = [], M: number[] = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n, j = (k: number) => (grain(seed + i * 7 + k) - 0.5) * 0.2, v = -h + (h + 6) * u;
      L.push(-w * (0.74 + 0.34 * u ** 2 + j(0)), v + (i ? 0 : 3));
      R.push(w * (0.72 + 0.36 * u ** 2 + j(1)), v - (i ? 0 : 4));
      M.push(w * (0.16 + 0.1 * u + j(2) * 1.4), v);
    }
    const back = (p: number[]) => p.reduceRight<number[]>((out, _, i) => (i % 2 ? out : [...out, p[i], p[i + 1]]), []);
    poly(g, ink.rock, ...L, ...back(R));
    poly(g, ink.lit, ...L, ...back(M));
    poly(g, ink.dark, ...R, ...back(R.map((v, i) => (i % 2 ? v : v * (0.6 + 0.1 * grain(seed + i))))));
    // Beds of flint, slightly out of true.
    for (let i = 1; i < 9; i++) {
      const v = -h + (h * i) / 9, a = -w * (0.7 + 0.1 * grain(seed + i));
      for (let k = 0; k < 4; k++) if (grain(seed + i * 9 + k) > 0.35) line(g, ink.dark, 1.3, a + k * w * 0.4, v + k * 1.4, a + k * w * 0.4 + w * 0.22, v + k * 1.4 + 1);
    }
    cut(g, ink.cap, `M${round(-w * 0.86)} ${round(-h + 6)}Q${round(-w * 0.7)} ${round(-h - 7)} 0 ${round(-h - 8)}T${round(w * 0.86)} ${round(-h + 1)}L${round(w * 0.6)} ${round(-h + 9)} ${round(w * 0.42)} ${round(-h + 3)} ${round(w * 0.2)} ${round(-h + 12)} 0 ${round(-h + 4)} ${round(-w * 0.3)} ${round(-h + 13)} ${round(-w * 0.5)} ${round(-h + 5)}Z`);
    cut(g, ink.capLit, `M${round(-w * 0.8)} ${round(-h + 3)}Q${round(-w * 0.6)} ${round(-h - 6)} 0 ${round(-h - 7)}L${round(w * 0.3)} ${round(-h - 4)}Q${round(-w * 0.3)} ${round(-h - 2)} ${round(-w * 0.8)} ${round(-h + 3)}Z`);
    if (!arch) return;
    const door = (k: number) => `M${round(-w * 0.44 - k)} 8V${round(-arch * 0.55)}Q${round(-w * 0.4 - k)} ${round(-arch - k)} ${round(w * 0.06)} ${round(-arch - k)}T${round(w * 0.46)} ${round(-arch * 0.5)}V8Z`;
    cut(g, ink.dark, door(5));
    g.save();
    g.globalCompositeOperation = 'destination-out';
    cut(g, '#000', door(0));
    g.restore();
  });
}
const surf = (g: Brush, x: number, y: number, w: number, ink = '#f4fff6') =>
  put(g, x, y, w * 1.2, () => (cut(g, ink, `M${-w} 0Q${-w * 0.7}-5 ${-w * 0.4}-1T${w * 0.1}-2T${w * 0.6}-1T${w} 1Q0 5 ${-w} 0Z`)));

function beachBoat(g: Brush, x: number, y: number, s: number, hull: string, lit: string, dark: string, trim: string) {
  put(g, x, y, 90 * s, () => {
    g.scale(s, s);
    line(g, dark, 3, 2, -14, 6, -84);
    line(g, dark, 1, 6, -82, 46, -20);
    line(g, dark, 1, 6, -82, -40, -18);
    line(g, '#f3dcae', 5, -6, -66, 30, -60);
    for (let i = 0; i < 7; i++) {
      const u = (i + 0.5) / 7;
      cut(g, ['#e8604a', '#fff3d6', '#f0b54a'][i % 3], `M${round(6 + 40 * u)} ${round(-82 + 62 * u)}l7 1-5 8Z`);
    }
    cut(g, hull, 'M-46-20Q0-8 50-26 46-4 30 4H-28Q-42-4-46-20Z');
    cut(g, dark, 'M-36 0Q0 4 40-6 36 0 30 4H-28Q-33 3-36 0Z');
    cut(g, lit, 'M-46-20Q0-8 50-26L49-20Q0-3-44-14Z');
    cut(g, trim, 'M-43-10Q0 0 47-14L46-10Q0 5-41-6Z');
  });
}
function hut(g: Brush, x: number, y: number, s: number, a: string, b: string, roof: string, dark: string) {
  put(g, x, y, 30 * s, () => {
    g.scale(s, s);
    line(g, dark, 2, -9, 0, -9, 7);
    line(g, dark, 2, 9, 0, 9, 7);
    cut(g, a, 'M-13 1V-22L0-34 13-22V1Z');
    for (const u of [-10, -2, 6]) cut(g, b, `M${u} 1V${-24 - (6 - abs(u + 2) * 0.6)}h4V1Z`);
    cut(g, dark, 'M-4 1V-15H5V1Z');
    cut(g, roof, 'M-17-19L0-37 17-19 13-17 0-31-13-17Z');
  });
}

// A fan of coral, twig by twig.
function fan(g: Brush, ink: string, w: number, a: number, h: number, depth: number, seed: number) {
  const x = sin(a) * h, y = -cos(a) * h;
  line(g, ink, w, 0, 0, x, y);
  if (!depth) return;
  g.save();
  g.translate(x, y);
  for (const k of [-0.52, 0.02, 0.5]) if (k || depth % 2) fan(g, ink, max(1.4, w * 0.68), a + k * (0.8 + 0.5 * grain(seed + depth * 3 + k)), h * (0.66 + 0.16 * grain(seed + depth + k * 9)), depth - 1, seed * 1.7 + k);
  g.restore();
}
// Table coral: an umbrella pine of the sea bed.
function table(g: Brush, x: number, y: number, h: number, r: number, ink: { stem: string; under: string; body: string; lit: string; spot: string }, seed: number) {
  put(g, x, y, r * 1.6, () => {
    cut(g, ink.stem, `M${round(-r * 0.2)} 8Q${round(-r * 0.06)} ${round(-h * 0.5)} ${round(-r * 0.16)} ${round(-h)}H${round(r * 0.16)}Q${round(r * 0.05)} ${round(-h * 0.4)} ${round(r * 0.24)} 8Z`);
    line(g, ink.stem, r * 0.08, 0, -h * 0.52, r * 0.52, -h * 0.68);
    line(g, ink.under, r * 0.05, -r * 0.03, -4, -r * 0.05, -h * 0.9);
    for (const [u, v, s] of [[r * 0.6, -h * 0.66, 0.5], [r * 0.05, -h, 1], [-r * 0.34, -h - r * 0.17, 0.55], [r * 0.3, -h - r * 0.24, 0.4]]) at(g, u, v, (grain(seed + s * 9) - 0.5) * 0.1, (r * s) / 60, (r * s) / 60, () => {
      // Flat on top and ragged at the rim, with every polyp reaching for the light.
      cut(g, ink.under, 'M-60-3L-38 8-12 12 14 12 40 7 60-3 30 2 0 3-30 2-60-3Z');
      for (let k = -5; k <= 5; k++) line(g, ink.stem, 1.8, k * 3.4, 10, k * 10.4, 2);
      cut(g, ink.body, 'M-63-3L-54-9H54L63-3 40 3 0 5-40 3Z');
      for (let k = 0; k < 24; k++) {
        const q = -58 + k * 5 + grain(seed + k) * 3, t = 3.4 + grain(seed + k + 40) * 3.2;
        line(g, ink.body, 5.4, q, -6, q + q * 0.05, -7 - t);
        if (k < 15) oval(g, ink.lit, q + q * 0.05 - 0.8, -8 - t, 1.9, 1.6);
      }
      cut(g, ink.lit, 'M-58-5L-48-8.4H20L6-6-20-4.4Z');
      for (let k = 0; k < 9; k++) oval(g, ink.spot, -48 + k * 12, -1.6 + (k % 2) * 1.8, 1.3, 0.9);
    });
  });
}

export const scenes: Record<FarTheme, () => Scene> = {
  // The ferry side of the isles: chalk, bunting and a stiff clean breeze.
  shore: () => ({
    sky: ['#2f93b8', '#79c8d2', '#c6ebdc', '#fff2cd', '#ffe3b4'],
    bands: '#fffbe2',
    strips: [
      {
        pace: 0.05, tall: 270, fine: 1.75,
        draw(g) {
          // Home: the wood's own mountains, a long way back.
          for (const [x, w, h] of [[150, 90, 66], [240, 70, 46], [820, 80, 40], [900, 110, 58]]) put(g, x, -SEA + 2, w * 2, () => (cut(g, '#a4cfd2', `M${-w} 2L${-w * 0.4} ${-h * 0.6} ${-w * 0.2} ${-h * 0.5} 0 ${-h} ${w * 0.3} ${-h * 0.5} ${w * 0.5} ${-h * 0.62} ${w} 2Z`), cut(g, '#d3e8de', `M${-w} 2L${-w * 0.4} ${-h * 0.6} ${-w * 0.2} ${-h * 0.5} 0 ${-h} ${w * 0.06} ${-h * 0.5} ${-w * 0.16} 2Z`)));
          for (const [x, w, h] of [[480, 130, 34], [640, 76, 22], [36, 80, 20]]) put(g, x, -SEA + 2, w * 2, () => {
            cut(g, '#d8e6d8', `M${-w} 2L${-w * 0.92} ${-h * 0.7}Q${-w * 0.4} ${-h * 1.2} 0 ${-h}T${w * 0.8} ${-h * 0.6}L${w} 2Z`);
            cut(g, '#9cc7a6', `M${-w * 0.95} ${-h * 0.62}Q${-w * 0.4} ${-h * 1.3} 0 ${-h * 1.1}T${w * 0.8} ${-h * 0.64}L${w * 0.5} ${-h * 0.5} 0 ${-h * 0.7} ${-w * 0.5} ${-h * 0.62}Z`);
          });
          haze(g, '#fff0ca', -240, -SEA + 10, 'a8');
          ocean(g, '#7fd0cf', '#5cbcc6', '#48aebd', '#dcf7e6', '#3a9db0', 5000);
          for (const [x, y, s] of [[330, -150, 0.62], [716, -146, 0.86], [772, -153, 0.5], [120, -140, 1]]) sail(g, x, y, s, '#c5624a', '#fffaea', '#f3d6ac');
          fleck(g, '#ffffff40', 700, -270, 105);
        },
      },
      {
        pace: 0.14, tall: 350, fine: 2,
        draw(g) {
          const chalk = { rock: '#e2dcc6', lit: '#fffaea', dark: '#b3bfb6', cap: '#79b07a', capLit: '#b7d98a' };
          stack(g, 208, -92, 70, 196, 3, chalk, 96);
          stack(g, 300, -90, 26, 112, 11, chalk);
          stack(g, 640, -92, 34, 168, 23, chalk);
          stack(g, 694, -88, 22, 88, 31, chalk);
          stack(g, 930, -92, 82, 142, 41, chalk, 72);
          // Seabirds at home on every ledge.
          for (const [x, y] of [[176, -200], [234, -232], [630, -216], [652, -180], [900, -170], [958, -196], [296, -150]]) put(g, x, y, 10, () => (cut(g, '#ffffff', 'M-5 0Q-3-6 2-5 3-8 6-7L9-6 5-4Q4 0-5 0Z'), line(g, '#7d8c90', 1.3, -5, -0.6, 1, -2.4)));
          const shoal = roll(2.1, -88, 5);
          hill(g, '#86d6cd', shoal);
          for (const [x, w] of [[206, 92], [300, 40], [640, 50], [694, 36], [930, 106]]) surf(g, x, -89, w);
          hill(g, '#a5e0cd', (x) => shoal(x) + 15 + 3 * sin((x / WIDE) * TAU * 6));
          for (let i = 0; i < 22; i++) surf(g, grain(i + 5300) * WIDE, -78 + grain(i + 5340) * 26, 9 + grain(i) * 20, i % 2 ? '#e9fff0' : '#c9f0dc');
          haze(g, '#fff3d2', -170, -40, '70');
          fleck(g, '#ffffff38', 800, -350, 115);
        },
      },
      {
        pace: 0.3, tall: 250, fine: 2.5,
        draw(g) {
          const back = roll(4.6, -84, 24), front = roll(1.4, -58, 12);
          // Brinecombe itself, up its steps from the harbour.
          put(g, 352, -40, 230, () => {
            cut(g, '#ece2c6', 'M-176 10L-164-62-120-78-96-116-40-128 6-158 74-150 112-112 150-100 178-54 196 10Z');
            cut(g, '#cbbf9f', 'M196 10L178-54 150-100 112-112 74-150 60-140 82-104 74-70 104-44 112 10Z');
            cut(g, '#86b472', 'M-168-60L-120-80-96-118-40-130 6-160 74-152 112-114 150-102 182-52 150-88 108-100 70-136 10-144-36-114-88-102-112-68Z');
            for (const [a, b, c, d] of [[-150, -34, -40, -52], [-110, -72, 40, -88], [-40, -104, 90, -100]]) line(g, '#d3c5a2', 3, a, b, c, d);
          });
          for (const [x, y, s, wall, roof] of [
            [232, -86, 0.66, '#fff4dc', '#e0704c'], [274, -104, 0.6, '#ffd9b8', '#c65b47'], [318, -98, 0.7, '#fffaf0', '#5a9fae'], [300, -150, 0.6, '#ffe7a8', '#d0654a'], [350, -152, 0.68, '#fff4dc', '#e58a4e'],
            [396, -136, 0.62, '#bfe0dc', '#c65b47'], [440, -132, 0.7, '#fff4dc', '#5a9fae'], [368, -92, 0.62, '#ffcfb4', '#8a5a6a'], [414, -84, 0.66, '#fffaf0', '#e0704c'], [470, -88, 0.64, '#ffe7a8', '#c65b47'], [376, -186, 0.6, '#fffaf0', '#d0654a'],
          ] as const) cottage(g, x, y, s, wall, roof, '#94796a', '#5f97a4');
          put(g, 428, -190, 40, () => {
            // The chapel, for ships to steer by.
            cut(g, '#fffaf0', 'M-9 6V-30H9V6Z');
            cut(g, '#d9cdb2', 'M3 6V-30H9V6Z');
            cut(g, '#5a9fae', 'M-12-29L0-54 12-29Z');
            cut(g, '#94796a', 'M-3 6V-6Q0-10 3-6V6ZM-3-15V-20Q0-24 3-20V-15Z');
            line(g, '#d79a3c', 1.8, 0, -54, 0, -62);
          });
          hill(g, '#e5cf98', back);
          verge(g, back, '#a4b571', 9, 17, 5400);
          for (const [x, s, hullA, lit, dark, trim] of [[628, 0.9, '#2f8f9c', '#8bd3cc', '#1f6474', '#fff3d6'], [742, 1.05, '#d8604a', '#ff9f78', '#9a3f3c', '#ffe5b0']] as const) beachBoat(g, x, back(x) + 10, s, hullA, lit, dark, trim);
          [['#fffaf0', '#7cc3c4', '#e0704c'], ['#fffaf0', '#f2a37c', '#5a9fae'], ['#fff0c0', '#e9c062', '#c65b47'], ['#fffaf0', '#8fb98a', '#e58a4e'], ['#ffe3d2', '#e8837c', '#5a9fae']].forEach(([a, b, roof], i) => hut(g, 846 + i * 31, back(846 + i * 31) + 3, 0.98, a, b, roof, '#94796a'));
          hill(g, '#dcc083', front);
          verge(g, front, '#93a765', 7, 19, 5500);
          haze(g, '#fff0c4', -120, 20, '58');
          fleck(g, '#ffffff34', 900, -250, 121);
        },
      },
      {
        pace: 0.55, tall: 150, fine: 2.5,
        draw(g) {
          const top = roll(3.7, -58, 9);
          // Groynes, and nets left on them to dry.
          for (const x of [120, 470, 830]) put(g, x, top(x) + 6, 110, () => {
            for (let i = 0; i < 6; i++) cut(g, i % 2 ? '#7f6a5c' : '#937c69', `M${-66 + i * 25} 8V${-34 - (i % 3) * 7}h9V8Z`);
            line(g, '#6c594f', 5, -66, -20, 72, -24);
            for (let k = 0; k < 2; k++) {
              const u = -62 + k * 75;
              g.beginPath();
              g.moveTo(u, -40), g.quadraticCurveTo(u + 25, -8, u + 50, -40), g.quadraticCurveTo(u + 26, -28, u, -40);
              g.fillStyle = '#5b8f8f77';
              g.fill();
              for (let q = 1; q < 6; q++) line(g, '#4f8080', 1, u + q * 8.4, -38 + 7 * sin((q / 6) * PI) * 0.6, u + q * 8.4, -38 + 26 * sin((q / 6) * PI) ** 1.2);
              for (const q of [8, 25, 42]) oval(g, '#e27a4f', u + q, -40 + 24 * sin((q / 50) * PI) * 0.62, 3);
            }
          });
          hill(g, '#bda565', top);
          for (let i = 0; i < 17; i++) {
            const x = i * 60 + grain(i + 5600) * 36;
            put(g, x, top(x) + 5, 50, () => {
              for (let k = 0; k < 9; k++) at(g, (k - 4) * 2.4, 0, (k - 3) * 0.17 + 0.1, 1, 0.55 + 0.55 * grain(i * 9 + k), () => cut(g, k % 3 ? '#7f9758' : '#9fb468', 'M-2.4 2Q-3-18 5-36 3.6-16 2.4 2Z'));
            });
          }
          for (const x of [300, 640, 1000]) put(g, x, top(x) + 4, 30, () => {
            for (const [u, v] of [[-10, -20], [2, -28], [13, -18]]) (line(g, '#7f9758', 2.4, u * 0.3, 2, u, v), oval(g, '#d97f92', u, v, 6, 5), oval(g, '#f2abb0', u - 1.4, v - 1.4, 2.8, 2.1));
          });
          verge(g, top, '#8ba25e', 5, 20, 5700);
          fleck(g, '#fff2c050', 500, -150, 131);
        },
      },
    ],
  }),
  // The tide has gone out and left a forest standing.
  reef: () => ({
    sky: ['#123f66', '#1c6d8c', '#45a9ac', '#a5e3c6', '#f3f3cc'],
    bands: '#e9ffe6',
    strips: [
      {
        pace: 0.06, tall: 380, fine: 1.75,
        draw(g) {
          const rock = { rock: '#4b9fa9', lit: '#79c4bd', dark: '#367f92', cap: '#5cb3ac', capLit: '#a4e0c6' };
          stack(g, 150, -SEA + 6, 96, 188, 7, rock, 118);
          stack(g, 286, -SEA + 5, 30, 90, 17, rock);
          stack(g, 520, -SEA + 6, 44, 210, 27, rock);
          stack(g, 588, -SEA + 5, 26, 120, 37, rock);
          stack(g, 836, -SEA + 6, 104, 156, 47, rock, 92);
          haze(g, '#d6f5d3', -330, -SEA + 4, 'd0');
          ocean(g, '#a9ead0', '#74cdc4', '#54b5b9', '#efffe6', '#48a5b0', 5800);
          fleck(g, '#eafff040', 800, -380, 205);
        },
      },
      {
        pace: 0.15, tall: 360, fine: 2,
        draw(g) {
          const top = roll(1.8, -98, 16);
          const rose = { stem: '#8a5c92', under: '#7a4f8a', body: '#c1799f', lit: '#eeaab0', spot: '#ffd6bd' };
          const plumy = { stem: '#6b5a9a', under: '#5c4c8c', body: '#8f7bbb', lit: '#beaadb', spot: '#e6d6f2' };
          table(g, 76, top(76) + 10, 142, 84, rose, 3);
          table(g, 214, top(214) + 8, 78, 48, plumy, 8);
          table(g, 420, top(420) + 10, 176, 96, plumy, 14);
          table(g, 566, top(566) + 8, 104, 58, rose, 22);
          table(g, 742, top(742) + 10, 132, 78, rose, 31);
          table(g, 906, top(906) + 9, 164, 88, plumy, 40);
          hill(g, '#5f7fa8', top);
          hill(g, '#54719f', (x) => top(x) + 16 + 5 * sin((x / WIDE) * TAU * 5));
          // Rock pools, each with a piece of sky in it.
          for (let i = 0; i < 13; i++) put(g, i * 80 + 20 + grain(i + 5900) * 30, -74 + grain(i + 5920) * 16, 50, () => (oval(g, '#3f5d8c', 0, 1.4, 27, 5), oval(g, '#a6ead1', 0, 0, 25, 3.8), oval(g, '#e9ffe6', -6, -0.8, 11, 1.4)));
          haze(g, '#a8e6cd', -190, -40, '8c');
          fleck(g, '#eafff030', 800, -360, 215);
        },
      },
      {
        pace: 0.32, tall: 310, fine: 2.5,
        draw(g) {
          const top = roll(4.1, -64, 13);
          for (const [x, h, ink, seed, lean] of [[96, 38, '#d95f7f', 2, 0], [330, 30, '#e88a6c', 6, 0.1], [520, 42, '#a65a9c', 9, -0.1], [800, 40, '#d95f7f', 13, 0.08], [968, 28, '#e88a6c', 18, 0]] as const)
            put(g, x, top(x) + 8, 190, () => (g.save(), g.translate(3, 2), fan(g, '#6d3f7e', 10, lean, h, 5, seed), g.restore(), fan(g, ink, 8.4, lean, h, 5, seed)));
          // Tube sponges and one great clam.
          for (const [x, s] of [[210, 1.1], [664, 1.3], [890, 0.9]]) put(g, x, top(x) + 6, 60, () => {
            g.scale(s, s);
            for (const [u, h, w] of [[-20, 44, 9], [18, 58, 10], [-2, 78, 11]]) {
              cut(g, '#c98548', `M${u - w * 0.6} 6L${u - w} ${-h}H${u + w}L${u + w * 0.7} 6Z`);
              cut(g, '#f0b866', `M${u - w * 0.6} 6L${u - w} ${-h}H${u - w * 0.2}L${u - w * 0.1} 6Z`);
              oval(g, '#f7cf86', u, -h, w, 4.6);
              oval(g, '#7a4a4c', u, -h + 0.6, w - 3, 2.8);
            }
          });
          hill(g, '#434f86', top);
          put(g, 430, top(430) + 10, 90, () => {
            cut(g, '#33406f', 'M-62 4Q-66-30-30-34 0-44 34-34 66-28 60 4Z');
            cut(g, '#8a6bb0', 'M-60-6Q-52-46 0-50 54-46 62-6 46-16 32-6 16-18 0-6-16-18-32-6-46-16-60-6Z');
            cut(g, '#b79ad0', 'M-56-14Q-44-44 0-47 20-46 34-38 0-40-18-22-40-24-56-14Z');
            for (const u of [-34, -14, 10, 32]) line(g, '#6a4f95', 2, u * 0.5, -46, u, -14);
          });
          for (let i = 0; i < 20; i++) {
            const x = grain(i + 6000) * WIDE, r = 7 + grain(i + 6020) * 13;
            put(g, x, top(x) + 5, 30, () => {
              oval(g, '#39467a', 0, -r * 0.3, r * 1.2, r);
              oval(g, i % 3 ? '#5a63a0' : '#a4587f', -r * 0.1, -r * 0.42, r, r * 0.76);
              for (let k = 0; k < 3; k++) (g.beginPath(), g.arc(-r * 0.1, -r * 0.3, r * (0.3 + k * 0.24), PI * 1.15, PI * 1.85), (g.lineWidth = 1.6), (g.strokeStyle = i % 3 ? '#7f86bf' : '#d27f95'), g.stroke());
            });
          }
          haze(g, '#6fbfc4', -90, 20, '50');
          fleck(g, '#d8fff030', 800, -310, 225);
        },
      },
      {
        pace: 0.55, tall: 130, fine: 2.5,
        draw(g) {
          const top = roll(2.7, -56, 8);
          // Weed that has forgotten there is no water to hold it up.
          for (let i = 0; i < 34; i++) {
            const x = grain(i + 6100) * WIDE, h = 26 + grain(i + 6140) * 40;
            put(g, x, top(x) + 5, 40, () => {
              g.beginPath();
              g.moveTo(-3, 2);
              for (let k = 0; k <= 8; k++) g.lineTo(sin(k * 0.9 + i) * 4 - 3 + k * 0.3, (-h * k) / 8);
              for (let k = 8; k >= 0; k--) g.lineTo(sin(k * 0.9 + i) * 4 + 3 - k * 0.2, (-h * k) / 8 + 2);
              g.fillStyle = i % 3 ? '#2f4f7c' : '#3b6a8c';
              g.fill();
            });
          }
          hill(g, '#2c4070', top);
          for (let i = 0; i < 15; i++) {
            const x = i * 70 + grain(i + 6200) * 40;
            put(g, x, top(x) + 4, 30, () => {
              for (let k = 0; k < 7; k++) line(g, i % 2 ? '#4f88a4' : '#8a5590', 3, 0, 0, sin(-1.1 + k * 0.37) * 17, -cos(-1.1 + k * 0.37) * 17);
              oval(g, '#24365f', 0, 1, 10, 6);
            });
          }
          fleck(g, '#a8e6cd40', 500, -130, 235);
        },
      },
    ],
  }),
  // The Leaning Wreck, and all the others it leans on.
  wreck: () => ({
    sky: ['#2b3650', '#4a5c76', '#7f96a0', '#d6d2a8', '#f6e2a4'],
    bands: '#fff4c8',
    strips: [
      {
        pace: 0.05, tall: 330, fine: 1.75,
        draw(g) {
          // Showers walking along the horizon.
          for (const [x, w, k] of [[120, 90, 0.4], [470, 130, 0.5], [930, 100, 0.42]]) put(g, x, 0, 260, () => {
            for (let i = 0; i < 9; i++) {
              const u = -w + i * w * 0.23, t = w * (0.1 + 0.16 * grain(i + x));
              g.fillStyle = wash(g, -330, -SEA, '#5c6f8800', `#5c6f88${round(k * 210 * (0.35 + 0.65 * sin(((i + 1) / 10) * PI))).toString(16).padStart(2, '0')}`);
              g.beginPath();
              g.moveTo(u, -330), g.lineTo(u + t, -330), g.lineTo(u + t - w * 0.5, -SEA), g.lineTo(u - w * 0.5, -SEA), g.fill();
            }
          });
          for (const [x, a, s] of [[250, -0.18, 1], [340, 0.12, 0.7], [610, 0.24, 0.9], [760, -0.1, 0.75]]) put(g, x, -SEA + 4, 80, () => {
            g.rotate(a);
            g.scale(s, s);
            for (const [u, h] of [[-22, 60], [2, 84], [24, 56]]) (line(g, '#74808e', 2.4, u, 0, u, -h), line(g, '#74808e', 1.6, u - 12, -h * 0.72, u + 12, -h * 0.72), line(g, '#74808e', 1.4, u - 9, -h * 0.45, u + 9, -h * 0.45));
            cut(g, '#74808e', 'M-44-12Q0-2 48-16 40 8 20 10H-26Q-40 4-44-12Z');
          });
          haze(g, '#ecdcae', -250, -SEA + 6, '90');
          ocean(g, '#9aa89c', '#6e8794', '#587587', '#e9e6c0', '#486476', 6300);
          // White horses.
          for (let i = 0; i < 26; i++) {
            const d = grain(i + 6400);
            put(g, grain(i + 6440) * WIDE, -SEA + 10 + d * 74, 40, () => {
              const s = 0.5 + d;
              g.scale(s, s);
              cut(g, '#4c6b7e', 'M-30 4Q-10-14 8-12 18-10 14-2 24 0 34 4Z');
              cut(g, '#eef4ea', 'M-22 0Q-6-13 8-12 18-10 14-2 10-8 2-7-10-6-22 0Z');
            });
          }
          fleck(g, '#ffffff34', 700, -330, 305);
        },
      },
      {
        pace: 0.15, tall: 370, fine: 2,
        draw(g) {
          const top = roll(0.9, -92, 14);
          const ship = (x: number, s: number, lean: number) => put(g, x, top(x) + 18, 330, () => {
            g.rotate(lean);
            g.scale(s, s);
            const spar = '#544a5a', dark = '#443c50', cloth = '#cdbf9f', shade = '#a4967f';
            line(g, spar, 7, 128, -104, 208, -152);
            for (const [u, h, w] of [[-84, 214, 46], [2, 262, 58], [82, 196, 42]]) {
              line(g, spar, 7, u, -40, u - 4, -h);
              for (const [k, q] of [[0.88, 0.7], [0.62, 1]]) {
                line(g, spar, 4.4, u - w * q, -h * k + 3, u + w * q, -h * k - 3);
                // What the gulls have left of the sails.
                cut(g, cloth, `M${round(u - w * q * 0.9)} ${round(-h * k + 4)}L${round(u + w * q * 0.86)} ${round(-h * k - 1)}Q${round(u + w * q * 0.7)} ${round(-h * k + 26)} ${round(u + w * q * 0.8)} ${round(-h * k + 44 * q)}L${round(u + w * q * 0.4)} ${round(-h * k + 30 * q)} ${round(u + w * q * 0.2)} ${round(-h * k + 54 * q)} ${round(u - w * q * 0.1)} ${round(-h * k + 26 * q)} ${round(u - w * q * 0.5)} ${round(-h * k + 50 * q)} ${round(u - w * q * 0.56)} ${round(-h * k + 22 * q)}Z`);
                cut(g, shade, `M${round(u + w * q * 0.3)} ${round(-h * k)}L${round(u + w * q * 0.86)} ${round(-h * k - 1)}Q${round(u + w * q * 0.7)} ${round(-h * k + 26)} ${round(u + w * q * 0.8)} ${round(-h * k + 44 * q)}L${round(u + w * q * 0.4)} ${round(-h * k + 30 * q)}Z`);
              }
              for (const d of [-1, 1]) line(g, dark, 1.3, u - 4, -h + 4, u + d * 58, -84);
            }
            line(g, dark, 1.3, -2, -258, 206, -150);
            line(g, dark, 1.3, -2, -258, -88, -212);
            cut(g, '#c2503f', 'M-4-262q18-8 34 0l-11 7 10 9q-17-7-33-3Z');
            cut(g, '#6b5a60', 'M-172-132L-118-124-108-92H84L96-112 142-122Q146-58 110-20 60 18 0 18H-94Q-150 6-166-50-176-96-172-132Z');
            cut(g, '#514553', 'M-166-50Q-60-24 126-52 118-34 110-20 60 18 0 18H-94Q-150 6-166-50Z');
            cut(g, '#8d7a76', 'M-172-132L-118-124-108-92H84L96-112 142-122 141-112 100-103 88-82H-114L-124-114-171-122Z');
            for (const [y, k] of [[-66, 0.9], [-42, 0.86], [-14, 0.7]]) (g.beginPath(), g.moveTo(-168 * k, y), g.quadraticCurveTo(-20, y + 14, 132 * k, y - 6), (g.lineWidth = 2.4), (g.strokeStyle = '#443c50'), g.stroke());
            // Somebody is still aboard, and has the kettle on.
            for (const u of [-156, -140]) (glow(g, u + 5, -88, 20, '#ffcf6a88'), cut(g, '#443c50', `M${u}-100h12v20h-12Z`), cut(g, '#ffdc85', `M${u + 2}-98h8v16h-8Z`), line(g, '#443c50', 1.4, u + 6, -98, u + 6, -82));
            for (const u of [-70, -36, -2, 32, 66]) (cut(g, '#443c50', `M${u}-80h14v13h-14Z`), cut(g, '#2f2a3c', `M${u + 2}-78h10v9h-10Z`));
            // Stove in below the waterline.
            cut(g, '#332d40', 'M18-26L34-40 44-30 62-36 58-18 70-6 48 0 38 8 26-4 12-6Z');
            for (const u of [28, 42, 56]) line(g, '#6b5a60', 3, u, -34, u - 3, 4);
          });
          ship(250, 1, -0.13);
          ship(770, 0.74, 0.16);
          hill(g, '#7d8a8a', top);
          for (let i = 0; i < 20; i++) surf(g, grain(i + 6500) * WIDE, -84 + grain(i + 6540) * 24, 12 + grain(i) * 22, i % 2 ? '#d9e2d2' : '#a9b7b0');
          haze(g, '#e6d9ae', -170, -30, '80');
          fleck(g, '#ffffff2c', 800, -370, 315);
        },
      },
      {
        pace: 0.32, tall: 260, fine: 2.5,
        draw(g) {
          const top = roll(3.9, -62, 12);
          // Ribs of the old ones.
          for (const [x, s, n] of [[190, 1, 7], [720, 1.2, 8]]) put(g, x, top(x) + 12, 220, () => {
            g.scale(s, s);
            for (let i = 0; i < n; i++) {
              const u = (i - (n - 1) / 2) * 30, h = 150 - abs(i - (n - 1) / 2) * 13 - (i % 3 === 1 ? 44 : 0);
              for (const d of [1, -1]) for (const [w, ink] of [[12, '#39384e'], [5, d > 0 ? '#5c566a' : '#4b475c']] as const) {
                g.beginPath();
                g.moveTo(u, 6);
                g.bezierCurveTo(u + d * 46, -h * 0.2, u + d * 44, -h * 0.75, u + d * 20, -h);
                g.lineWidth = w;
                g.strokeStyle = ink;
                g.stroke();
              }
            }
            line(g, '#39384e', 14, -n * 17, 2, n * 17, -2);
          });
          // A crow's nest, a good deal lower than it was.
          put(g, 470, top(470) + 10, 120, () => {
            g.rotate(0.2);
            line(g, '#39384e', 13, 0, 10, 0, -190);
            line(g, '#5c566a', 4, -3, 6, -3, -186);
            cut(g, '#39384e', 'M-26-150H26L20-122H-20Z');
            for (const u of [-16, -5, 6, 16]) line(g, '#5c566a', 3, u, -148, u * 0.8, -124);
            line(g, '#39384e', 7, -50, -96, 50, -104);
            for (const [u, l] of [[-44, 40], [38, 58]]) line(g, '#39384e', 2, u, -98, u - 6, -98 + l);
            line(g, '#39384e', 2, 24, -100, 20, -76);
            glow(g, 19, -66, 26, '#ffc95a99');
            cut(g, '#ffd66e', 'M13-74H25L27-58H11Z');
            cut(g, '#39384e', 'M10-75L19-82 28-75ZM10-58H28V-54H10Z');
          });
          hill(g, '#3d4158', top);
          for (const [x, s] of [[330, 1], [372, 0.8], [900, 1.1], [944, 0.86]]) put(g, x, top(x) + 5, 40, () => {
            g.scale(s, s);
            cut(g, '#5a4a52', 'M-16 4Q-22-18-15-36H15Q22-18 16 4Z');
            cut(g, '#7a625e', 'M-14 2Q-19-18-13-34H-4Q-8-16-4 2Z');
            for (const y of [-29, -6]) line(g, '#2f2e42', 4, -18, y, 18, y);
          });
          for (let i = 0; i < 16; i++) {
            const x = grain(i + 6600) * WIDE, r = 12 + grain(i + 6620) * 20;
            put(g, x, top(x) + 8, 50, () => (poly(g, '#343850', -r * 1.4, 4, -r, -r * 0.7, -r * 0.2, -r * 1.2, r * 0.7, -r * 0.8, r * 1.3, 4), poly(g, '#525a74', -r, -r * 0.7, -r * 0.2, -r * 1.2, r * 0.2, -r * 0.9, -r * 0.5, -r * 0.4)));
          }
          verge(g, top, '#363a52', 6, 14, 6700);
          haze(g, '#8b99a0', -120, 20, '4c');
          fleck(g, '#f6e2a430', 800, -260, 325);
        },
      },
      {
        pace: 0.55, tall: 120, fine: 2.5,
        draw(g) {
          const top = roll(1.6, -54, 7);
          for (const x of [220, 690]) put(g, x, top(x) + 8, 70, () => {
            // An anchor nobody came back for.
            g.rotate(0.5);
            line(g, '#262b41', 9, 0, 0, 0, -66);
            line(g, '#262b41', 7, -18, -54, 18, -54);
            g.beginPath();
            g.arc(0, -74, 8, 0, TAU);
            g.lineWidth = 5;
            g.strokeStyle = '#262b41';
            g.stroke();
          });
          for (const x of [60, 430, 910]) put(g, x, top(x) + 4, 50, () => {
            for (let k = 0; k < 4; k++) (g.beginPath(), g.ellipse(0, -5 - k * 7, 27 - k * 2, 7, 0, 0, TAU), (g.lineWidth = 6), (g.strokeStyle = k % 2 ? '#4c4a5e' : '#3e3f55'), g.stroke());
          });
          hill(g, '#2b3047', top);
          for (let i = 0; i < 22; i++) {
            const x = grain(i + 6800) * WIDE, h = 14 + grain(i + 6830) * 24;
            put(g, x, top(x) + 5, 30, () => {
              for (const k of [-1, 0, 1]) (line(g, i % 2 ? '#3f4a50' : '#4c5a54', 3, k * 3, 2, k * 7, -h * 0.6, k * 5 + 3, -h), oval(g, i % 2 ? '#4d5a58' : '#5e6c5c', k * 5 + 3, -h, 3));
            });
          }
          fleck(g, '#e6d9ae30', 500, -120, 335);
        },
      },
    ],
  }),
  // Midnight. Longshanks has the lamp, and the ships are managing without.
  lamp: () => ({
    sky: ['#12122f', '#23265a', '#3d4684', '#746ea6', '#d79c92'],
    bands: '#fff0c4',
    strips: [
      {
        pace: 0.05, tall: 260, fine: 1.75,
        draw(g) {
          for (const [x, w, h] of [[90, 120, 50], [300, 80, 30], [540, 150, 62], [700, 90, 38], [930, 110, 46]]) put(g, x, -SEA + 2, w * 2, () => {
            cut(g, '#57548e', `M${-w} 2Q${-w * 0.7} ${-h * 0.9} ${-w * 0.2} ${-h}T${w * 0.5} ${-h * 0.5}T${w} 2Z`);
            for (let k = 0; k < 7; k++) oval(g, '#ffd98a', -w * 0.6 + grain(k + x) * w * 1.1, -4 - grain(k + x + 9) * h * 0.4, 1.5, 1.3);
          });
          haze(g, '#d79c92', -230, -SEA + 6, '84');
          ocean(g, '#8a7fae', '#50589a', '#3b4684', '#d5c4dc', '#2f3a74', 6900);
          sail(g, 420, -146, 0.8, '#2d2b5a', '#a79cc6', '#7a74ac');
          fleck(g, '#ffffff28', 600, -260, 405);
        },
      },
      {
        pace: 0.13, tall: 400, fine: 2,
        draw(g) {
          const rock = { rock: '#423f70', lit: '#5d5a92', dark: '#2f2c58', cap: '#4a5a80', capLit: '#7286a6' };
          stack(g, 180, -96, 40, 150, 5, rock);
          stack(g, 236, -92, 24, 82, 15, rock);
          stack(g, 850, -96, 74, 126, 25, rock, 66);
          stack(g, 958, -92, 26, 96, 35, rock);
          // The light itself, on its rock.
          put(g, LAMP.x, -92, 190, () => {
            g.scale(LAMP.s, LAMP.s);
            poly(g, rock.rock, -168, 12, -140, -34, -104, -48, -76, -92, -46, -104, 50, -106, 84, -78, 112, -40, 146, -22, 170, 12);
            poly(g, rock.lit, -168, 12, -140, -34, -104, -48, -76, -92, -46, -104, -14, -100, -40, -60, -62, -40, -70, 12);
            poly(g, rock.dark, 170, 12, 146, -22, 112, -40, 84, -78, 62, -90, 74, -50, 96, -20, 98, 12);
            for (const [a, b, c, d] of [[-120, -8, -40, -30], [-40, -30, 30, -52], [30, -52, -20, -76], [-20, -76, 10, -100]]) {
              line(g, '#8d86b4', 4, a, b, c, d);
              glow(g, c, d - 10, 13, '#ffc95a99');
              line(g, '#2f2c58', 1.8, c, d, c, d - 9);
              oval(g, '#ffe39a', c, d - 11, 2.6);
            }
            cut(g, '#a49bc0', 'M-27-102L-18-262H18L27-102Z');
            cut(g, '#7d749f', 'M6-102L5-262H18L27-102Z');
            for (const [y, h, w] of [[-122, 26, 26], [-172, 26, 23.4], [-222, 24, 20.6]]) (cut(g, '#a8566c', `M${-w} ${y}L${-w + 1.4} ${y - h}H${w - 1.4}L${w} ${y}Z`), cut(g, '#7c3d5a', `M${w * 0.24} ${y}L${w * 0.24} ${y - h}H${w - 1.4}L${w} ${y}Z`));
            for (const [x, y] of [[-6, -146], [4, -196], [-4, -244]]) (glow(g, x, y, 12, '#ffcf6a88'), cut(g, '#ffdf8c', `M${x - 3} ${y + 5}V${y - 2}Q${x} ${y - 7} ${x + 3} ${y - 2}V${y + 5}Z`));
            cut(g, '#ffdf8c', 'M-7-102V-116Q0-124 7-116V-102Z');
            cut(g, '#2f2c58', 'M-28-262H28V-269H-28Z');
            for (let u = -26; u <= 26; u += 7) line(g, '#8d86b4', 1.4, u, -269, u, -280);
            line(g, '#8d86b4', 1.8, -28, -280, 28, -280);
            glow(g, 0, -286, 74, '#ffd56a99');
            cut(g, '#ffe9a0', 'M-14-269V-302H14V-269Z');
            cut(g, '#fffbe4', 'M-7-271Q-10-286 0-300 10-286 7-271Z');
            for (const u of [-14, -5, 5, 14]) line(g, '#2f2c58', 2, u, -269, u, -302);
            cut(g, '#a8566c', 'M-20-301Q-14-320 0-322 14-320 20-301Z');
            cut(g, '#7c3d5a', 'M6-301Q8-316 0-322 14-320 20-301Z');
            line(g, '#2f2c58', 2.4, 0, -322, 0, -336);
            line(g, '#2f2c58', 1.8, -7, -331, 7, -331);
          });
          cottage(g, LAMP.x - 45, -158, 0.6, '#9a90b8', '#5a4a80', '#3a3566', '#ffd873');
          cottage(g, LAMP.x + 44, -154, 0.5, '#8d84ae', '#66416e', '#3a3566', '#ffd873');
          const shoal = roll(2.4, -88, 6);
          hill(g, '#4a5594', shoal);
          for (const [x, w] of [[LAMP.x, 134], [180, 56], [236, 38], [850, 94], [958, 42]]) surf(g, x, -88, w, '#b9b4dc');
          for (let i = 0; i < 22; i++) surf(g, grain(i + 7000) * WIDE, -80 + grain(i + 7040) * 26, 9 + grain(i) * 20, i % 2 ? '#8f8fc4' : '#6a71ac');
          haze(g, '#7a72aa', -150, -40, '60');
          fleck(g, '#ffffff24', 800, -400, 415);
        },
      },
      {
        pace: 0.31, tall: 280, fine: 2.5,
        draw(g) {
          const top = roll(5.1, -62, 11);
          // The old signal station: arches, stairs, and a lamp in every other one.
          const wall = '#2f2d5c', lit = '#4a4780', dark = '#25234c';
          for (const [x, n, h] of [[150, 3, 120], [700, 4, 146]]) put(g, x, top(x) + 14, 260, () => {
            const w = 58;
            const span = (n * w) / 2;
            cut(g, wall, `M${-span - 12} 6V${-h - 26}H${span + 12}V6Z`);
            cut(g, lit, `M${-span - 18} ${-h - 34}H${span + 18}V${-h - 24}H${-span - 18}Z`);
            cut(g, dark, `M${-span - 18} ${-h - 24}H${span + 18}V${-h - 18}H${-span - 18}Z`);
            g.save();
            g.globalCompositeOperation = 'destination-out';
            for (let i = 0; i < n; i++) cut(g, '#000', `M${-span + i * w + 9} 6V${-h * 0.62}Q${-span + i * w + w / 2} ${-h * 1.16} ${-span + i * w + w - 9} ${-h * 0.62}V6Z`);
            g.restore();
            for (let i = 0; i < n; i++) {
              const u = -span + i * w;
              line(g, lit, 3, u + 8, 4, u + 8, -h * 0.62);
              if (i % 2) continue;
              line(g, dark, 2, u + w / 2, -h * 0.86, u + w / 2, -h * 0.66);
              glow(g, u + w / 2, -h * 0.58, 34, '#ffc95a88');
              cut(g, '#ffd66e', `M${u + w / 2 - 6} ${-h * 0.66}h12l2 17h-16Z`);
              cut(g, dark, `M${u + w / 2 - 9} ${-h * 0.66}l9-8 9 8ZM${u + w / 2 - 9} ${-h * 0.66 + 17}h18v4h-18Z`);
            }
            for (let u = -span - 14; u <= span + 14; u += 14) line(g, wall, 3, u, -h - 34, u, -h - 50);
            line(g, wall, 3.4, -span - 16, -h - 50, span + 16, -h - 50);
          });
          // The lamp's clockwork, taken out and left in the weather.
          put(g, 432, top(432) + 4, 130, () => {
            for (const [x, y, r, n, ink] of [[0, -46, 46, 16, '#3a3768'], [62, -26, 26, 10, '#454178'], [-54, -16, 22, 9, '#454178']] as const) {
              for (let i = 0; i < n; i++) at(g, x, y, (i * TAU) / n, 1, 1, () => cut(g, ink, `M-5 ${-r + 2}L-3.4 ${-r - 7}H3.4L5 ${-r + 2}Z`));
              oval(g, ink, x, y, r);
              oval(g, '#25234c', x, y, r * 0.72);
              for (let i = 0; i < 5; i++) at(g, x, y, (i * TAU) / 5, 1, 1, () => line(g, ink, r * 0.16, 0, 0, 0, -r * 0.8));
              oval(g, '#8a6a4a', x, y, r * 0.2);
            }
          });
          hill(g, '#2a2852', top);
          for (let i = 0; i < 18; i++) {
            const x = grain(i + 7100) * WIDE, r = 9 + grain(i + 7120) * 15;
            put(g, x, top(x) + 7, 40, () => (poly(g, '#24224a', -r * 1.4, 4, -r, -r * 0.7, -r * 0.2, -r * 1.1, r * 0.7, -r * 0.8, r * 1.3, 4), poly(g, '#434076', -r, -r * 0.7, -r * 0.2, -r * 1.1, r * 0.2, -r * 0.8, -r * 0.5, -r * 0.4)));
          }
          verge(g, top, '#262450', 7, 13, 7200);
          haze(g, '#5a5690', -110, 20, '48');
          fleck(g, '#ffe0a024', 800, -280, 425);
        },
      },
    ],
  }),
};
// Where the lighthouse stands on its strip, how large it is drawn, and the height of its light.
const LAMP = { x: 520, s: 0.76, up: -92 - 286 * 0.76 };

// ── Air ─────────────────────────────────────────────────────────────────────

export function heavens(c: Brush, theme: FarTheme, view: View, horizon: number) {
  if (theme !== 'lamp') return;
  for (let i = 0; i < 58; i++) {
    const x = view.x + wrapAt(grain(i + 3300) * 900 - view.x * 0.02, view.w), y = view.y + grain(i + 3400) ** 1.4 * (horizon - view.y) * 0.8, s = 0.5 + grain(i + 3500);
    if (i % 8) faint(c, 0.5 + 0.35 * sin(view.t * 1.3 + i), () => ((c.fillStyle = '#fff6e0'), c.fillRect(x, y, s * 1.4, s * 1.4)));
    else glint(c, x, y, 3.6 + sin(view.t * 1.8 + i));
  }
}

// The beam, going round as it always has. It never flashes: ten slow seconds to a turn.
export function beam(c: Brush, view: View, from: number, foot: number, k: number) {
  const span = WIDE * k, turn = view.t * 0.62;
  for (let x = from + LAMP.x * k + floor((view.x - from - 900 * k) / span) * span; x < view.x + view.w + 900 * k; x += span) {
    const y = foot + LAMP.up * k;
    for (const s of [1, -1]) {
      const reach = 760 * k * cos(turn) * s, face = 0.62 + 0.38 * sin(turn) * s;
      if (abs(reach) < 12) continue;
      const g = c.createLinearGradient(x, 0, x + reach, 0);
      g.addColorStop(0, '#ffeeb0c0');
      g.addColorStop(0.3, '#ffe9a855');
      g.addColorStop(1, '#ffe9a800');
      faint(c, face * 0.62, () => {
        c.beginPath();
        c.moveTo(x, y - 7 * k), c.lineTo(x + reach, y - 66 * k), c.lineTo(x + reach, y + 74 * k), c.lineTo(x, y + 7 * k), c.closePath();
        c.fillStyle = g;
        c.fill();
      });
    }
    halo(c, '#ffe08a', x, y, (46 + 26 * abs(sin(turn))) * k);
  }
}

// Whatever is on the wind out here. Small and pale, so nobody mistakes it for a prize.
export function drift(c: Brush, theme: FarTheme, view: View, near: boolean) {
  const { t } = view;
  if (theme === 'wreck') {
    // Rain, driven the way the squall is going.
    const n = round((view.w * view.h) / (near ? 5200 : 3600)), long = near ? 26 : 15;
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const id = i + (near ? 700 : 0), e = grain(id + 73), pull = near ? 0.75 : 0.4;
      const x = view.x - 20 + wrapAt(grain(id + 61) * 3000 + 210 * t - view.x * pull, view.w + 40), y = view.y - 30 + wrapAt(grain(id + 67) * 3000 + (520 + 160 * e) * t - view.y * pull, view.h + 60);
      c.moveTo(x, y);
      c.lineTo(x - long * 0.36, y - long);
    }
    c.lineWidth = near ? 1.3 : 0.8;
    c.strokeStyle = near ? '#eef4ea66' : '#dfe8e255';
    c.stroke();
    return;
  }
  const n = round(((view.w * view.h) / 384 / 384) * (near ? 7 : 9));
  for (let i = 0; i < n; i++) {
    const id = i + (near ? 500 : 0), a = grain(id + 61), b = grain(id + 67), e = grain(id + 71), pull = near ? 0.75 : 0.4;
    const place = (vx: number, vy: number) => [view.x - 20 + wrapAt(a * 3000 + vx * t - view.x * pull, view.w + 40), view.y - 20 + wrapAt(b * 3000 + vy * t - view.y * pull, view.h + 40)];
    if (theme === 'shore') {
      // Thrift petals and salt.
      const [x, y] = place(26 + 16 * e, 6 + 8 * sin(i));
      if (i % 3) faint(c, 0.7, () => oval(c, '#fffdf0', x, y + 6 * sin(t + i), 0.7 + 0.6 * e));
      else at(c, x, y + 8 * sin(t * 0.9 + i), t * (0.6 + e) + i, 1, 0.4 + 0.6 * abs(sin(t * 1.6 + i)), () => cut(c, i % 2 ? '#ffc0c2' : '#fff6ea', 'M0-3Q3-2 2 1L0 3-2 1Q-3-2 0-3Z'));
    } else if (theme === 'reef') {
      const [x, y] = place(3 * sin(i), -14 - 16 * e), r = 1 + 2.2 * e, px = x + 5 * sin(t * 1.4 + i);
      faint(c, 0.6, () => {
        c.beginPath();
        c.arc(px, y, r, 0, TAU);
        c.lineWidth = 0.8;
        c.strokeStyle = '#eafff2';
        c.stroke();
        oval(c, '#ffffff', px - r * 0.35, y - r * 0.4, r * 0.24);
      });
    } else {
      // Moths, or dust, or sparks off the lamp: it is hard to say at this hour.
      const [x, y] = place(9 + 6 * e, -5 - 6 * e);
      faint(c, 0.35 + 0.4 * sin(t * 1.5 + i * 1.7) ** 2, () => (halo(c, '#ffd98a', x + 8 * sin(t * 0.9 + i), y, 6), oval(c, '#fff4cc', x + 8 * sin(t * 0.9 + i), y, 1)));
    }
  }
}

// The squall's own ceiling, rolling along the top of the screen.
export function stormfront(c: Brush, view: View, lay: (c: Brush, p: HTMLCanvasElement, view: View, from: number, top: number, w: number, h: number) => void) {
  let p = prints.get('storm');
  if (!p) {
    p = sheet(WIDE, 90, min(zoom, 2));
    const g = p.getContext('2d')!;
    g.scale(p.width / WIDE, p.height / 90);
    for (const [ink, lit, y, seed] of [['#43506a', '#5b6a84', 34, 7300], ['#2f3950', '#43506a', 14, 7340]] as const) {
      g.fillStyle = ink;
      g.fillRect(0, 0, WIDE, y);
      for (let i = 0; i < 22; i++) put(g, i * 46.5 + grain(i + seed) * 20, y - 4, 60, () => {
        const r = 17 + grain(i + seed + 40) * 21;
        oval(g, lit, 0, 0, r * 1.35, r * 0.72);
        oval(g, ink, 1, -3.4, r * 1.35, r * 0.72);
      });
    }
    prints.set('storm', p);
  }
  lay(c, p, view, view.x * 0.7 + view.t * 9, view.y - 26, WIDE, 90);
}

// ── Burrows ─────────────────────────────────────────────────────────────────

// Puffins dig too. So does anybody who has something to hide from the tide.
export function rooms({ g, p, rim, lamp, wood, woodLight, woodDark, linen, red, teal, pale, seam, room, lantern }: Den) {
  const coal = mixInk('#231d2e', p.deep, 0.2), amber = mixInk('#e8a03a', p.deep, 0.12), rust = mixInk('#c8653a', p.deep, 0.16);
  // A puffin in her armchair, turning the heel of a sock.
  room(112, 112, 78, 40, 3, () => {
    lantern(34, -26);
    cut(g, red, 'M-58 42V4Q-58-16-38-18-20-18-18 2V20H4Q10 20 10 27V42Z');
    cut(g, mixInk('#d4523a', '#ffb070', 0.3), 'M-18 20H4Q10 20 10 27H-18Z');
    cut(g, coal, 'M-46 26Q-52-4-36-14-20-14-18 4-16 20-22 28Z');
    cut(g, linen, 'M-32 26Q-36 6-28 0-20 0-18 10-18 22-22 28Z');
    cut(g, linen, 'M-36-4Q-34-13-26-12-20-10-20-4-26 2-36-4Z');
    cut(g, amber, 'M-21-10Q-10-9-9-1-16 1-22 0Z');
    cut(g, red, 'M-16-8.6Q-10-7-9-1-13 0-16-0.4Z');
    oval(g, coal, -26, -6, 1.6);
    line(g, linen, 1.6, -14, 8, -2, 14);
    line(g, linen, 1.6, -14, 14, -2, 8);
    cut(g, teal, 'M-6 11H4V26L10 32 6 36-6 27Z');
    // Her egg, by the stove, in a hat.
    cut(g, rim, 'M34 42V8H62V42Z');
    cut(g, '#ff9a3c', 'M39 34V20H57V34Z');
    cut(g, '#ffe08a', 'M43 34Q42 26 48 22 54 26 53 34Z');
    line(g, rim, 7, 48, 8, 48, -40);
    cut(g, linen, 'M18 42Q12 26 20 20 28 26 24 42Z');
    cut(g, red, 'M14 28Q14 18 20 16 27 18 26 28Z');
    oval(g, linen, 20, 15, 2.4);
  });
  // The ferryman's cellar. Everything in it fell off a ship.
  room(330, 192, 74, 36, 13, () => {
    lantern(30, -20);
    const barrel = (x: number, y: number, s: number) => at(g, x, y, 0, s, s, () => {
      cut(g, wood, 'M-13 0Q-17-14-12-28H12Q17-14 13 0Z');
      cut(g, woodLight, 'M-10-1Q-14-14-9-27H-3Q-7-14-4-1Z');
      for (const v of [-23, -5]) line(g, woodDark, 2.6, -14, v, 14, v);
    });
    barrel(-50, 36, 1);
    barrel(-22, 36, 1);
    barrel(-36, 9, 0.94);
    cut(g, woodDark, 'M-2 36V12H46V36Z');
    cut(g, wood, 'M0 34V22H44V34ZM-3 14Q0 2 22 1 44 2 47 14V20H-3Z');
    cut(g, lamp, 'M4 20Q8 12 14 16 20 9 26 15 34 10 40 20Z');
    cut(g, amber, 'M19 22H26V29H19Z');
    line(g, woodDark, 2.6, -3, 20, 47, 20);
    for (const [x, ink] of [[56, teal], [64, rust]] as const) cut(g, ink, `M${x - 3.4} 36V22L${x - 1.4} 17V11H${x + 1.4}V17L${x + 3.4} 22V36Z`);
  });
  // An anchor, a great way down, and the chain nobody could follow.
  put(g, 548, 118, 90, () => {
    g.rotate(-0.34);
    for (let i = 0; i < 9; i++) (g.beginPath(), g.ellipse(sin(i * 0.9) * 5, -54 - i * 11, i % 2 ? 2.6 : 5, 7, 0.2 * sin(i), 0, TAU), (g.lineWidth = 3), (g.strokeStyle = seam), g.stroke());
    for (const [ink, w, o] of [[rim, 15, 2], [pale, 9, 0]] as const) {
      line(g, ink, w, o, -38, o, 38);
      line(g, ink, w * 0.8, -22 + o, -24, 22 + o, -24);
      g.beginPath();
      g.arc(o, 0, 38, 0.45, PI - 0.45);
      g.lineWidth = w;
      g.strokeStyle = ink;
      g.stroke();
      g.beginPath();
      g.arc(o, -46, 8, 0, TAU);
      g.lineWidth = w * 0.6;
      g.stroke();
    }
    for (const s of [-1, 1]) at(g, s * 34, 16, s * 0.7, 1, 1, () => poly(g, pale, -9, 5, 0, -13, 9, 5));
  });
  put(g, 604, 238, 70, () => star(g, 0, 0, 13, mixInk('#e8785a', p.deep, 0.35), rim));
  put(g, 640, 262, 40, () => star(g, 0, 0, 8, pale, rim));
  // The isles' sorting office. Hermit crabs, who are always changing address themselves.
  room(742, 200, 84, 42, 23, () => {
    lantern(0, -30);
    cut(g, wood, 'M-72 44V-20H-28V44Z');
    for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) {
      oval(g, woodDark, -62 + k * 12.4, -11 + r * 14, 5.4, 5.8);
      if (grain(r * 4 + k + 90) > 0.3) (g.fillStyle = (r + k) % 3 ? linen : red), g.fillRect(-66 + k * 12.4, -11 + r * 14, 8, 4.4);
    }
    cut(g, woodLight, 'M16 14H72V19H16Z');
    cut(g, woodDark, 'M20 19H25V44H20ZM64 19H69V44H64Z');
    const crab = (x: number, y: number, s: number, shell: string, stripe: string) => at(g, x, y, 0, s, abs(s), () => {
      for (const u of [-4, 1, 6]) line(g, rust, 2, u, -3, u + 4, 0);
      cut(g, rust, 'M0-2Q2-11 10-11 16-9 14-3Z');
      line(g, rust, 2.6, 11, -5, 17, -9);
      cut(g, rust, 'M15-8Q16-15 21-14L19-10 23-9Q21-5 15-8Z');
      for (const u of [8, 12]) (line(g, rust, 1.4, u, -10, u + 1, -16), oval(g, linen, u + 1, -17, 2), oval(g, coal, u + 1.5, -17, 1));
      cut(g, shell, 'M-17-1Q-18-17-6-20 6-20 6-8 5 0-6 0Z');
      for (const u of [-13, -7, -1]) line(g, stripe, 1.8, u, -2, u + 3, -17);
      oval(g, stripe, -7, -10, 2.6);
    });
    crab(40, 14, 1.05, teal, linen);
    crab(-4, 44, -1.1, amber, rust);
    cut(g, linen, 'M58 14V7H69V14ZM30 14V9H38V14Z');
    cut(g, red, 'M36 44V30H56V44Z');
    line(g, lamp, 2, 46, 30, 46, 44);
    line(g, lamp, 2, 36, 37, 56, 37);
  });
  // An otter, who has a hammock and no plans.
  room(928, 108, 70, 38, 33, () => {
    lantern(0, -26);
    const fur = mixInk('#8a5a40', p.deep, 0.12), pelt = mixInk('#b98660', p.deep, 0.12);
    line(g, woodDark, 5, -54, 38, -54, -14);
    line(g, woodDark, 5, 54, 38, 54, -14);
    cut(g, fur, 'M-36 4Q-40-10-28-14-18-14-14-4 10 10 34 2L44-6 40 6Q20 20-10 16-30 14-36 4Z');
    cut(g, pelt, 'M-36-2Q-34-8-28-7-20-4-22 3-30 6-36-2Z');
    oval(g, coal, -36, -4, 2);
    line(g, coal, 1.4, -31, -9, -28, -7, -25, -9);
    oval(g, fur, -21, -13, 3);
    cut(g, teal, 'M-20 4Q10 14 36 2L32 20Q6 32-18 18Z');
    for (const u of [-8, 6, 20]) line(g, linen, 1.6, u, 9, u + 1, 23);
    g.beginPath();
    g.moveTo(-54, -8), g.quadraticCurveTo(0, 54, 54, -8);
    g.lineWidth = 2.4;
    g.strokeStyle = linen;
    g.stroke();
    cut(g, linen, 'M-18 38V29H-2V38Z');
    line(g, linen, 2, -2, 31, 3, 33, -2, 36);
    for (const [x, y] of [[-12, 24], [-7, 20]]) line(g, mixInk(linen, p.deep, 0.4), 1.3, x, y + 3, x + 2, y, x, y - 3);
    cut(g, pale, 'M20 34Q28 26 36 34L42 29V39L36 34Q28 42 20 34Z');
  });
}
