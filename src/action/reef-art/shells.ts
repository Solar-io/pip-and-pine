// What the reef is built of. Every shell fills the 55 by 29 box the bubble bounces off, so what
// you see is what you hit: an outline, a thick near side, and a lid with the creature on it.
import { box, eyes, gleam, gold, ivory, line, oval, poly, type Ink } from '../kit';
import { arc, curve, strand, type Look, type Place } from './look';

const INK = '#10283a';
function block(c: Ink, lid: string, side: string, light: string, ink = INK) {
  box(c, -0.5, -0.5, 56, 30.5, 9.5, ink);
  box(c, 1.4, 2, 52.2, 25.8, 7.8, side);
  box(c, 1.4, 1.4, 52.2, 22.6, 7.8, lid);
  line(c, light, 2, 9, 3.4, 46, 3.4);
}
/** Keep the creature on its lid. */
function lid(c: Ink, draw: () => void) {
  c.save();
  c.beginPath();
  c.roundRect(1.4, 1.4, 52.2, 22.6, 7.8);
  c.clip();
  draw();
  c.restore();
}

const PINK = '#ff9d92',
  ROSE = '#e0697a',
  WINE = '#b8465f',
  BLUSH = '#ffd8c9';
/** One hit, no surprises: always pink, but each group of reefs has its own kind. */
const plain: Record<Place, (c: Ink) => void> = {
  // A scallop, fanned from its hinge.
  shoals(c) {
    for (let i = -4; i <= 4; i++) {
      const a = i * 0.29,
        b = a + 0.29;
      if (i % 2) poly(c, ROSE, 27.5, 27, 27.5 + 44 * Math.sin(a - 0.145), 27 - 34 * Math.cos(a - 0.145), 27.5 + 44 * Math.sin(b - 0.145), 27 - 34 * Math.cos(b - 0.145));
    }
    arc(c, BLUSH, 2.4, 27.5, 32, 21, Math.PI * 1.17, Math.PI * 1.83);
    oval(c, 27.5, 24.5, 9, 5.4, WINE);
    oval(c, 27.5, 24.6, 6, 3, BLUSH);
  },
  // A whelk lying on its side.
  kelp(c) {
    curve(c, ROSE, 6, 12.5, 14, 0, 30, 1, 50, 9, 53, 12, 53, 15, 48, 17, 32, 26, 14, 25, 6, 12.5);
    for (const [x, h] of [[17, 9.4], [26, 9.2], [34.5, 7], [41.5, 5]]) curve(c, BLUSH, x, 12.8 - h, x + 5, 12.8 - h * 0.5, x + 5, 12.8 + h * 0.5, x, 12.8 + h, x + 1.6, 12.8 + h * 0.4, x + 1.6, 12.8 - h * 0.4, x, 12.8 - h);
    oval(c, 12, 13, 5, 5.6, WINE);
    arc(c, BLUSH, 1.8, 12.4, 13, 2.6, 0.4, 4.8);
  },
  // A limpet, seen from above.
  urchins(c) {
    oval(c, 27.5, 13, 21, 10.4, ROSE);
    for (let i = 0; i < 14; i++) {
      const a = (i * Math.PI) / 7;
      line(c, i % 2 ? BLUSH : WINE, 1.9, 27.5 + 6 * Math.cos(a), 12.4 + 3 * Math.sin(a), 27.5 + 19 * Math.cos(a), 13 + 9 * Math.sin(a));
    }
    oval(c, 27.5, 12, 6.4, 3.8, WINE);
    oval(c, 26.6, 11, 3.4, 1.8, BLUSH);
  },
  // A polished cowrie with its row of teeth.
  stones(c) {
    oval(c, 27.5, 12.6, 22, 10, ROSE);
    oval(c, 26, 9.4, 17, 5.4, PINK);
    curve(c, WINE, 9, 14.5, 18, 11.4, 36, 11.4, 46, 14.5, 36, 18, 18, 18, 9, 14.5);
    for (let i = 0; i < 7; i++) line(c, BLUSH, 2.1, 14 + i * 4.5, 12.4, 14 + i * 4.5, 16.6);
    line(c, '#fff3ea', 2, 14, 6.6, 22, 5);
  },
  // A nautilus, striped by the current.
  currents(c) {
    curve(c, ROSE, 6, 15, 6, 2, 24, 0, 36, 4, 46, 7, 51, 13, 50, 19, 40, 25, 12, 26, 6, 15);
    for (const [x, t] of [[27, 0], [34, 2], [41, 5]]) curve(c, BLUSH, x, 3 + t * 0.6, x + 5, 5 + t * 0.6, x + 5, 12, x - 1, 17, x + 1, 12, x + 1, 7, x, 3 + t * 0.6);
    oval(c, 17, 13, 8.4, 7.4, BLUSH);
    arc(c, WINE, 2.2, 17, 13, 5.2, 0.6, 5.6);
    oval(c, 18, 13.4, 2.1, 2, WINE);
  },
  // A moon snail, lit from inside.
  abyss(c) {
    oval(c, 27.5, 13, 21, 10.6, WINE);
    oval(c, 27.5, 12, 18.6, 9, ROSE);
    arc(c, '#ffe7a8', 2.6, 27, 12.6, 6.2, 3.3, 8.6);
    arc(c, '#ffe7a8', 2.2, 28, 12.4, 1.9, 2.4, 7);
    for (const [x, y] of [[11, 11], [14.5, 17], [41, 7.4], [44, 13.4], [39.6, 18]]) oval(c, x, y, 1.9, 1.7, '#ffe7a8');
  },
};
const others: Record<string, (c: Ink) => void> = {
  // A clam just open: the pearl on its tongue is what it lets go of. The wavy lip matters, since
  // a round pearl in a plain slit looks like an eye.
  m(c) {
    block(c, '#62dcc0', '#1c8f86', '#d6fff0');
    lid(c, () => {
      curve(c, '#0a4250', 3, 8, 14, 8, 41, 8, 52, 8, 48, 27, 7, 27, 3, 8);
      curve(c, '#ff9d92', 11, 18, 18, 14, 37, 14, 44, 18, 37, 24, 18, 24, 11, 18);
      oval(c, 27.5, 15.2, 6.2, 6, ivory);
      oval(c, 29, 17, 3.7, 3, '#bfe6df');
      gleam(c, 25.4, 14.4, 2.8, '#ffffff');
      for (let i = -3; i <= 3; i++) {
        const x = 27.5 + i * 7.6;
        oval(c, x, 7.4, 4.3, 5.4 - Math.abs(i) * 0.5, '#1c8f86');
        oval(c, x, 6, 4, 5.2 - Math.abs(i) * 0.5, '#62dcc0');
        line(c, '#36b3a2', 1.8, x, 7, 27.5 + i * 6.2, 1);
      }
      line(c, '#d6fff0', 2, 9, 3.4, 46, 3.4);
    });
  },
  // A gold crab, square on, claws up.
  g(c) {
    block(c, gold, '#c97a26', '#fff0b8');
    for (const d of [-1, 1]) {
      const x = 27.5 + d * 19;
      oval(c, x, 12.6, 6.8, 7, '#c97a26');
      oval(c, x, 12, 5.8, 6, '#ff9d3f');
      poly(c, gold, x - 2.6, 3, x, 11.4, x + 2.6, 3);
      line(c, '#c97a26', 2, 27.5 + d * 11, 17, 27.5 + d * 14, 20.4);
    }
    oval(c, 27.5, 13.4, 11.4, 8.4, '#c97a26');
    oval(c, 27.5, 12.6, 10.4, 7.6, '#ff9d3f');
    for (const d of [-1, 1]) {
      oval(c, 27.5 + d * 4.6, 9.6, 3.5, 3.9, ivory);
      oval(c, 27.5 + d * 4.1, 10.4, 1.7, 2.2, INK);
    }
    arc(c, '#8a4317', 1.7, 27.5, 14.4, 3, 0.4, Math.PI - 0.4);
  },
  // The sun that sets off its links.
  o(c) {
    block(c, '#fb6a3a', '#b13a2c', '#ffc59a');
    lid(c, () => {
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        poly(c, i % 2 ? '#ffb347' : '#ffdc72', 27.5 + 11 * Math.cos(a - 0.2), 12.6 + 9 * Math.sin(a - 0.2), 27.5 + 27 * Math.cos(a), 12.6 + 17 * Math.sin(a), 27.5 + 11 * Math.cos(a + 0.2), 12.6 + 9 * Math.sin(a + 0.2));
      }
    });
    oval(c, 27.5, 12.8, 10.6, 9.6, '#b13a2c');
    oval(c, 27.5, 12.4, 9.4, 8.6, '#ffe083');
    eyes(c, 27.5, 11.4, 3.6, '#7c2b1c');
    arc(c, '#7c2b1c', 1.6, 27.5, 13.6, 2.9, 0.3, Math.PI - 0.3);
    for (const d of [-1, 1]) oval(c, 27.5 + d * 6.6, 14.6, 1.7, 1.2, '#ff9d63');
  },
  // Rock: two hits. The same stone, split, after the first.
  r: (c) => rock(c, false),
  R: (c) => rock(c, true),
  // Something is asleep in here, and it will fall out.
  u(c) {
    block(c, '#c6a3e8', '#7a56a8', '#efe0ff');
    oval(c, 27.5, 13, 19, 9.6, '#7a56a8');
    for (let i = 0; i < 18; i++) {
      const a = (i * Math.PI) / 9,
        r = i % 2 ? 1 : 0.82;
      line(c, '#2c1240', 2.2, 27.5, 13, 27.5 + 20 * r * Math.cos(a), 13 + 10.4 * r * Math.sin(a));
    }
    oval(c, 27.5, 13, 9.4, 7.8, '#2c1240');
    oval(c, 26.6, 11.4, 6.4, 4.4, '#47205f');
    for (const d of [-1, 1]) arc(c, '#ff8d9c', 1.8, 27.5 + d * 3.6, 12.4, 2, 0.2, Math.PI - 0.2);
  },
};
function rock(c: Ink, split: boolean) {
  block(c, '#a9b4bd', '#5d6b78', '#e8eef0');
  lid(c, () => {
    poly(c, '#8d9aa6', 0, 26, 0, 13, 9, 8, 20, 12, 25, 26);
    poly(c, '#97a4af', 32, 0, 55, 0, 55, 15, 44, 17, 36, 10);
    poly(c, '#c3ccd2', 12, 0, 31, 0, 35, 9, 20, 11, 10, 7);
    poly(c, '#8d9aa6', 26, 26, 35, 15, 45, 18, 48, 26);
  });
  // A cuff of barnacles: this one wears armour.
  for (const [x, y, r] of split ? [[8.4, 17.6, 3.4]] : [[8.4, 17.6, 3.6], [15.4, 19.4, 2.8], [46.4, 7.4, 3.6], [39.6, 5.4, 2.6]]) {
    oval(c, x, y, r + 1, r * 0.9 + 1, '#5d6b78');
    oval(c, x, y - 0.4, r, r * 0.86, '#eef0e4');
    oval(c, x, y - 0.4, r * 0.42, r * 0.4, '#4a5763');
  }
  if (!split) return;
  const crack = [31, -0.4, 26, 6.4, 33, 11.4, 25, 17.4, 30, 23, 27.4, 29.6];
  line(c, INK, 6.4, ...crack);
  line(c, INK, 4, 33, 11.4, 42, 14, 46, 20.4);
  line(c, INK, 4, 25, 17.4, 17, 14, 13.4, 8.4);
  line(c, '#ffc067', 2.8, ...crack);
  line(c, '#ffc067', 1.6, 34, 11.8, 41.6, 14.4);
  line(c, '#ffc067', 1.6, 24, 17, 17.6, 13.8);
}
export function shell(c: Ink, kind: string, place: Look) {
  if (kind !== 'p') return others[kind]?.(c);
  block(c, PINK, WINE, '#fff0e4');
  lid(c, () => plain[place.id](c));
}
/** The colour a shell has from far away, for the reef map. */
export const dye: Record<string, string> = { p: PINK, g: gold, o: '#fb6a3a', m: '#62dcc0', r: '#a9b4bd', u: '#c6a3e8' };

/** A golden cord between two linked shells, tied over the gap. `x`,`y` to `u`,`w` are middles. */
export function cord(c: Ink, x: number, y: number, u: number, w: number, glow: number) {
  const at = (k: number) => [x + (u - x) * k, y + (w - y) * k] as const;
  const p = [...at(0.35), ...at(0.65)];
  line(c, INK, 9, ...p);
  line(c, '#ffb52e', 5.6, ...p);
  c.globalAlpha = glow;
  line(c, '#fffbe0', 2.6, ...p);
  c.globalAlpha = 1;
  const [a, b] = at(0.5);
  oval(c, a, b, 4.6, 4.6, '#fff3b8', INK, 1.8);
}
/** Light round a shell that a sun can reach. */
export function halo(c: Ink) {
  c.beginPath();
  c.roundRect(0.6, 0.6, 53.8, 28.2, 8.6);
  c.strokeStyle = '#fff2ae';
  c.lineWidth = 2.2;
  c.stroke();
}
