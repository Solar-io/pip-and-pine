// What makes each yard its own place: the marks on its ground, the tops of its stone blocks, the
// wall around it and what is packed in its crates. Everything here is drawn around 0,0, the
// middle of a tile forty units wide.
import { box, gold, line, oval, poly, type Ink } from '../kit';
import { arc, at, facet, form, halo, hash, strand, vary, type Look, type Place } from './look';

/** Which side of the yard a wall tile stands on. */
export type Edge = 'top' | 'right' | 'bottom' | 'left' | 'corner';
type Dress = {
  tile(c: Ink, i: number, k: Look): void;
  /** On the top face of a block. `side` says which neighbours belong to the same block. */
  block(c: Ink, i: number, k: Look, side: { left: boolean; right: boolean; up: boolean; down: boolean }): void;
  /** On the front face of a block, `y` being its middle. */
  front?(c: Ink, i: number, k: Look, y: number): void;
  rim(c: Ink, i: number, k: Look, edge: Edge): void;
  /** What an open crate holds. */
  goods(c: Ink, k: Look): void;
};

// --- Small things that grow, burn or ring ------------------------------------------------
export function apple(c: Ink, x: number, y: number, r: number, skin = '#e8432c', ink = '#4a1420') {
  at(c, x, y, r / 8, () => {
    form(c, skin, ink, 1.3, 0, -5, 3, -9, 9, -7, 8.4, -0.5, 8, 5, 4, 8.6, 0, 7.4, -4, 8.6, -8, 5, -8.4, -0.5, -9, -7, -3, -9, 0, -5);
    strand(c, '#ffffff8c', 2, -5, -1, -5.4, -3.4, -4, -4.8, -2.6, -5);
    line(c, '#5c3420', 1.8, 0, -5, 1.4, -9);
    form(c, '#5fa845', ink, 0.8, 1.4, -7.5, 3, -11.5, 7, -11, 8, -10.4, 6.6, -7.4, 3.6, -6.6, 1.4, -7.5);
  });
}
export function flower(c: Ink, x: number, y: number, r: number, petal: string, heart: string, n = 5, spin = 0) {
  for (let j = 0; j < n; j++) {
    const a = (j * 2 * Math.PI) / n + spin;
    oval(c, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.5, r * 0.36, petal, undefined, 0, a);
  }
  oval(c, x, y, r * 0.32, r * 0.32, heart);
}
const poppy = (c: Ink, x: number, y: number, r: number) => {
  for (let j = 0; j < 4; j++) oval(c, x + Math.cos(j * 1.57 + 0.5) * r * 0.45, y + Math.sin(j * 1.57 + 0.5) * r * 0.45, r * 0.62, r * 0.55, j % 2 ? '#d93a2b' : '#ee5a3a');
  oval(c, x, y, r * 0.3, r * 0.3, '#3a1a22');
};
const tuft = (c: Ink, x: number, y: number, ink: string, h = 7, w = 1.6) => {
  line(c, ink, w, x - 4, y - h * 0.6, x - 1, y);
  line(c, ink, w, x, y - h, x, y);
  line(c, ink, w, x + 4, y - h * 0.7, x + 1, y);
};
function toadstool(c: Ink, x: number, y: number, r: number, cap: string, ink: string) {
  form(c, '#f6e6c4', ink, 0.9, x - r * 0.3, y, x - r * 0.26, y - r, x + r * 0.26, y - r, x + r * 0.3, y, x + r * 0.2, y + r * 0.2, x - r * 0.2, y + r * 0.2, x - r * 0.3, y);
  form(c, cap, ink, 0.9, x - r, y - r * 0.5, x - r * 0.9, y - r * 1.7, x + r * 0.9, y - r * 1.7, x + r, y - r * 0.5, x + r * 0.4, y - r * 0.2, x - r * 0.4, y - r * 0.2, x - r, y - r * 0.5);
  oval(c, x - r * 0.35, y - r * 0.95, r * 0.2, r * 0.16, '#fff6dc');
  oval(c, x + r * 0.3, y - r * 0.8, r * 0.16, r * 0.13, '#fff6dc');
}
/** Two leaves on a stalk. */
export function seedling(c: Ink, x: number, y: number, s: number, leaf = '#6cc04f', ink = '#24502f') {
  at(c, x, y, s, () => {
    strand(c, ink, 2, 0, 5, 0.4, 2, -0.4, 0, 0, -3);
    form(c, leaf, ink, 0.9, 0, -2, -2, -8, -9, -8, -10, -6, -8, -1, -3, 0, 0, -2);
    form(c, '#8ddb62', ink, 0.9, 0, -2, 2, -9, 9, -10, 10, -8, 9, -2, 3, 0, 0, -2);
  });
}
/** A round lettuce, seen from above. */
export function lettuce(c: Ink, x: number, y: number, r: number, turn = 0, leaf = ['#3f8a45', '#63b553', '#a2dc72']) {
  oval(c, x + 1, y + 2.5, r * 1.02, r * 0.9, '#2414105c');
  for (let j = 0; j < 7; j++) {
    const a = j * 0.898 + turn;
    oval(c, x + Math.cos(a) * r * 0.52, y + Math.sin(a) * r * 0.46, r * 0.5, r * 0.42, leaf[0], '#1f4a30', 1, a);
  }
  for (let j = 0; j < 5; j++) {
    const a = j * 1.257 + turn + 0.4;
    oval(c, x + Math.cos(a) * r * 0.28, y + Math.sin(a) * r * 0.25, r * 0.4, r * 0.32, leaf[1], undefined, 0, a);
  }
  oval(c, x, y, r * 0.3, r * 0.27, leaf[2]);
  arc(c, '#dff6a8', 1.1, x, y, r * 0.16, 2.6, 5.2);
}
export function fir(c: Ink, x: number, y: number, s: number, snow = true) {
  at(c, x, y, s, () => {
    box(c, -2.5, 8, 5, 8, 1, '#5a3a33');
    for (const [v, w] of [[9, 15], [0, 12], [-9, 8.5]] as const) {
      facet(c, '#2f6f73', '#173c4a', 1.4, -w, v + 1, 0, v - 15, w, v + 1, w * 0.4, v + 3.4, 0, v + 1.6, -w * 0.4, v + 3.4);
      if (snow) facet(c, '#f7fcff', '#f7fcff', 0.4, -w * 0.62, v - 4, 0, v - 15, w * 0.5, v - 5.6, w * 0.16, v - 4.4, -w * 0.1, v - 7, -w * 0.32, v - 2.6);
    }
  });
}
export function lantern(c: Ink, x: number, y: number, s: number) {
  at(c, x, y, s, () => {
    halo(c, 34, '255,196,92', 0.55);
    arc(c, '#25141a', 2, 0, -9, 4.4, Math.PI, 0);
    facet(c, '#ffd873', '#25141a', 1.8, -5.5, -6, 5.5, -6, 7, 7, -7, 7);
    oval(c, 0, 1.6, 3, 4.6, '#fff6cf');
    line(c, '#25141a', 1.6, 0, -6, 0, -3);
    box(c, -8.4, 6, 16.8, 4, 1.4, '#25141a');
    box(c, -6.6, -9, 13.2, 3.6, 1.4, '#25141a');
  });
}
export function bell(c: Ink, x: number, y: number, s: number, hot = false, swing = 0) {
  at(c, x, y, s, () => {
    c.rotate(swing);
    oval(c, 0, 11, 4.2, 4, hot ? '#ff5a2e' : '#8a4a20', '#32183a', 1.6);
    form(c, hot ? '#ffd55c' : '#f0b04a', '#32183a', 1.7, -13, 8, -7, 4, -10, -11, 0, -13, 10, -11, 7, 4, 13, 8, 8, 11.6, -8, 11.6, -13, 8);
    strand(c, '#fff3b8', 2.6, -6, 3, -6, -3, -4.6, -8, -1.6, -9.6);
    line(c, '#b06a24', 2, -10, 7, 10, 7);
    arc(c, '#32183a', 2, 0, -14.4, 2.6, 2.6, 6.8);
  });
}
/** A log end with its rings. */
function log(c: Ink, x: number, y: number, r: number, ink: string, ring: string, face: string, glow = false) {
  oval(c, x, y, r, r, face, ink, 1.8);
  oval(c, x, y, r * 0.62, r * 0.62, 'transparent', ring, 1.4);
  oval(c, x, y, r * 0.26, r * 0.26, glow ? '#ff9a3c' : ring);
  if (glow) arc(c, '#ff7a2c', 2.2, x, y, r * 0.8, 0.5, 3.1);
}

// --- The eight yards ------------------------------------------------------------------------
export const dress: Record<Place, Dress> = {
  cider: {
    tile(c, i, k) {
      const h = hash(i, 1);
      for (let j = 0; j < 3; j++) tuft(c, vary(i, j + 3, -13, 13), vary(i, j + 8, -9, 15), j ? k.mark : '#e6f0a8', 5 + j);
      if (h < 0.16) for (let j = 0; j < 3; j++) flower(c, vary(i, j + 20, -12, 12), vary(i, j + 26, -12, 12), 4.4, '#fffaf0', '#f5b83d', 6, j);
      else if (h > 0.86) oval(c, 8, -6, 4, 2.2, '#dd8f3a', '#9c5a28', 0.8, 0.7);
    },
    block(c, i, k) {
      // Split granite: three planes, a seam and a shoulder of moss.
      facet(c, '#a6c2b7', k.block[2], 0, -15, -13, 3, -14, -5, 0, -15, 6);
      facet(c, '#789893', k.block[2], 0, 15, -8, 15, 12, -3, 12, 3, 1);
      line(c, k.block[1], 1.7, -5, 0, 3, 1, 8, -6);
      line(c, k.block[1], 1.7, 3, 1, 1, 9);
      line(c, k.block[3], 2, -14, -10, -12, -13.4, 5, -13.6);
      const m = hash(i, 2) > 0.5 ? 1 : -1;
      for (let j = 0; j < 5; j++) oval(c, m * vary(i, j + 5, 7, 15), vary(i, j + 11, 5, 12), 4.4, 3, j % 2 ? '#79b454' : '#4f8f48');
    },
    front(c, i, k, y) {
      line(c, '#38514f', 1.8, -9, y - 3, -7, y + 3);
      line(c, '#38514f', 1.8, 7, y - 3, 6, y + 3);
      tuft(c, vary(i, 4, -14, 14), y + 6, '#5f9447', 6);
    },
    rim(c, i, k, edge) {
      // An apple hedge on a timber footing.
      for (let j = 0; j < 9; j++) {
        const u = vary(i, j, -18, 18),
          v = vary(i, j + 30, edge === 'top' ? -18 : -17, edge === 'top' ? 6 : 16),
          a = vary(i, j + 50, 0, 3);
        oval(c, u, v, 9.5, 5.4, ['#1f5a40', '#2f7d4d', '#3f9656'][j % 3], '#123c30', 1.1, a);
        line(c, '#83c766', 1.2, u - 4 * Math.cos(a), v - 4 * Math.sin(a), u + 5 * Math.cos(a), v + 5 * Math.sin(a));
      }
      if (hash(i, 9) < 0.68) apple(c, vary(i, 10, -7, 7), vary(i, 11, -8, 2), 9, i % 5 ? '#ea442c' : '#f3b33f');
      else for (let j = 0; j < 2; j++) flower(c, vary(i, j + 12, -11, 11), vary(i, j + 15, -11, 4), 6, '#ffeef0', '#f3a53a', 5, j);
    },
    goods(c) {
      for (const [x, y, k] of [[-7, -10, 0], [7, -10, 1], [0, -3, 0], [-8, 1, 1], [8, 1, 0]] as const) apple(c, x, y, 6.6, k ? '#f3b33f' : '#ea442c');
    },
  },
  meadow: {
    tile(c, i, k) {
      const h = hash(i, 1);
      for (let j = 0; j < 7; j++) {
        const u = vary(i, j + 2, -17, 13),
          v = vary(i, j + 12, -8, 18);
        strand(c, j % 3 ? k.mark : '#fff3b4', 1.7, u, v, u + 1, v - 5, u + 3, v - 8, u + 6, v - 10);
      }
      if (h < 0.15) poppy(c, vary(i, 21, -9, 9), vary(i, 22, -9, 9), 5);
      else if (h > 0.87) flower(c, vary(i, 23, -9, 9), vary(i, 24, -9, 9), 5.4, '#5b7fe0', '#f6e9a0', 6);
    },
    block(c, i, k) {
      // Old standing stones, some with a spiral cut into them.
      facet(c, '#cbbd99', k.block[2], 0, 15, -6, 15, 11, -6, 12, 4, 3);
      line(c, k.block[3], 2.4, -13, -8, -10, -13, 6, -13);
      if (hash(i, 3) > 0.34)
        for (const [r, a, b] of [[7.4, 0.3, 4.9], [4.6, 1.4, 6.4], [2, 2.6, 7]] as const) arc(c, '#9a8764', 2, -1, -1, r, a, b);
      else line(c, '#9a8764', 2, -9, 2, -2, -4, 3, 3, 10, -4);
      for (let j = 0; j < 4; j++) oval(c, vary(i, j + 6, -13, 13), vary(i, j + 16, -10, 10), 2.4, 1.8, j % 2 ? '#e3a63c' : '#a8b25c');
    },
    front(c, i, k, y) {
      line(c, '#85704f', 1.6, -4, y - 3, -5, y + 4);
      tuft(c, -13, y + 7, '#a88b2c', 9, 2);
      tuft(c, 12, y + 7, '#8e8a34', 8, 2);
      if (i % 2) poppy(c, vary(i, 7, -9, 9), y + 4, 4.6);
    },
    rim(c, i, k, edge) {
      // A split rail fence with the whole summer leaning on it.
      const deep = edge === 'top' ? 7 : 16;
      for (let j = 0; j < 8; j++) {
        const u = vary(i, j, -19, 15),
          v = vary(i, j + 30, -8, deep);
        strand(c, j % 2 ? '#7d8f36' : '#d5d472', 2.2, u, v, u + 1, v - 6, u + 3, v - 9, u + 5, v - 12);
      }
      const rail = (a: number, tone: string) => {
        const p = edge === 'left' || edge === 'right' ? [a, -21, a + 1, 21] : [-21, a, 21, a + 1];
        line(c, '#4a2c17', 7.4, ...p);
        line(c, tone, 4.4, ...p);
      };
      if (edge !== 'corner') {
        rail(edge === 'top' ? -10 : -8, '#c98a4c');
        rail(edge === 'top' ? 1 : 7, '#b3743c');
      }
      if (i % 2 === 0 || edge === 'corner') {
        box(c, -6.5, -18, 13, edge === 'top' ? 25 : 33, 4, '#4a2c17');
        box(c, -4.6, -16, 9.2, edge === 'top' ? 21 : 29, 3, '#a86a36');
        oval(c, 0, -14, 4.8, 3, '#e4ae6c');
      }
      const h = hash(i, 19);
      if (h < 0.4) poppy(c, vary(i, 20, 8, 15), vary(i, 21, -10, 3), 6.4);
      else if (h < 0.7) flower(c, vary(i, 22, -15, -8), vary(i, 23, -8, 4), 9, '#ffcf3f', '#7a4218', 9);
      else flower(c, vary(i, 24, 7, 14), vary(i, 25, -8, 4), 6.6, '#6f8fec', '#f6e9a0', 6);
    },
    goods(c) {
      box(c, -12, -15, 24, 20, 2, '#e8b93f');
      for (let j = 0; j < 12; j++) line(c, j % 3 ? '#fbe08a' : '#b9862a', 1.6, vary(j, 1, -11, 5), vary(j, 2, -14, 4), vary(j, 3, -5, 11), vary(j, 4, -14, 4));
      poppy(c, -5, -8, 5);
      flower(c, 6, -2, 5.4, '#5b7fe0', '#f6e9a0', 6);
    },
  },
  cellar: {
    tile(c, i, k) {
      // Worn flags, two to a tile, each laid its own way.
      const half = hash(i, 1) > 0.5;
      const flag = (x: number, y: number, w: number, h: number, j: number) => {
        box(c, x, y, w, h, 4, hash(i, j) > 0.5 ? '#bca49b' : '#a18883');
        line(c, '#cdb8ab', 1.4, x + 4, y + 2, x + w - 5, y + 2);
      };
      if (half) {
        flag(-18.5, -18.5, 37, 17.5, 2);
        flag(-18.5, 1, 37, 17.5, 3);
      } else {
        flag(-18.5, -18.5, 17.5, 37, 4);
        flag(1, -18.5, 17.5, 37, 5);
      }
      const h = hash(i, 6);
      if (h < 0.22) line(c, k.mark, 1.5, -12, vary(i, 7, -10, 10), -4, vary(i, 8, -10, 10), 1, vary(i, 9, -10, 10));
      else if (h > 0.86) for (let j = 0; j < 4; j++) line(c, '#e0bd74', 1.5, vary(i, j + 10, -12, 6), vary(i, j + 14, -10, 10), vary(i, j + 18, -4, 13), vary(i, j + 22, -10, 10));
      else if (h > 0.78) {
        oval(c, 1, 3, 12, 7, '#c9803c');
        oval(c, -2, 1, 6, 2.6, '#f0b765');
      }
    },
    block(c, i, k) {
      for (const y of [-12, -4, 4]) {
        line(c, '#a34f3b', 1.5, -16, y, 16, y);
        for (const u of (y + 12) % 16 ? [-8, 8] : [-14, 0, 14]) line(c, '#a34f3b', 1.5, u, y, u, y + 7);
      }
      line(c, k.block[3], 1.8, -15, -14.5, 15, -14.5);
      if (hash(i, 3) > 0.76) lantern(c, 0, -3, 1);
      else if (hash(i, 3) < 0.2) {
        oval(c, 0, -1, 9, 7, '#7a3a2c');
        oval(c, 0, -1, 7, 5.2, '#4a2420');
      }
    },
    front(c, _, k, y) {
      line(c, '#6c2b26', 1.5, -17, y, 17, y);
      for (const u of [-9, 4]) line(c, '#6c2b26', 1.5, u, y - 5, u, y);
      for (const u of [-2, 11]) line(c, '#6c2b26', 1.5, u, y, u, y + 5);
    },
    rim(c, i, k, edge) {
      // Racked barrels, end on. Every fourth has its tap out, and a lamp hangs between some.
      const y = edge === 'top' ? -6 : 0;
      box(c, -20, y - 20, 40, 40, 0, '#3a2122');
      oval(c, 0, y, 18, 17.6, '#8f5a33', '#24131a', 2);
      for (let j = -2; j <= 2; j++) line(c, '#6d4026', 1.4, j * 6.4, y - Math.sqrt(256 - j * j * 41) + 1, j * 6.4, y + Math.sqrt(256 - j * j * 41) - 1);
      oval(c, 0, y, 16, 15.6, 'transparent', '#c8c0b2', 2.6);
      oval(c, 0, y, 16, 15.6, 'transparent', '#5c5358', 1);
      oval(c, 0, y, 11.5, 11.2, 'transparent', '#b87a45', 1.6);
      if (i % 4 === 1) {
        box(c, -3, y + 1, 6, 9, 2, '#24131a');
        box(c, -6, y - 1.4, 12, 4.4, 2, gold);
      } else if (i % 5 === 2) lantern(c, 0, y - 1, 0.9);
      else {
        oval(c, 0, y, 3.4, 3.4, '#4c2c20');
        arc(c, '#e2ae74', 1.6, 0, y, 13.6, 3.6, 4.8);
      }
    },
    goods(c) {
      box(c, -13, -16, 26, 22, 2, '#3d2320');
      for (const [x, y, k] of [[-8, -11, 0], [0, -11, 1], [8, -11, 0], [-8, -1, 1], [0, -1, 0], [8, -1, 1]] as const) {
        oval(c, x, y, 4.2, 4.2, k ? '#4f8a58' : '#7c4a86', '#1c1016', 1);
        oval(c, x, y, 2, 2, '#e8c79a');
        arc(c, '#ffffff8c', 1, x, y, 3, 3.4, 4.8);
      }
    },
  },
  bog: {
    tile(c, i, k) {
      const h = hash(i, 1);
      for (let j = 0; j < 4; j++) oval(c, vary(i, j + 2, -14, 14), vary(i, j + 7, -14, 14), 4, 2.6, j % 2 ? k.mark : '#b9d38a');
      if (h < 0.14) {
        toadstool(c, -6, 8, 6, '#e6a13c', '#3b2320');
        toadstool(c, 4, 11, 4.4, '#e6a13c', '#3b2320');
      } else if (h > 0.8)
        for (let j = 0; j < 3; j++) {
          oval(c, 7 + Math.cos(j * 2.1) * 3.4, -6 + Math.sin(j * 2.1) * 3.4, 3.6, 3.2, '#5f8f47');
        }
      else tuft(c, vary(i, 9, -12, 12), vary(i, 10, -4, 12), '#5f8a47', 9, 1.8);
    },
    block(c, i, k) {
      // A hummock: moss, ferns and lamp-bright toadstools.
      for (let j = 0; j < 6; j++) oval(c, vary(i, j, -10, 10), vary(i, j + 10, -9, 8), 6.4, 4.4, ['#8fb271', '#668a5a', '#a4c67c'][j % 3]);
      if (hash(i, 2) > 0.45) {
        toadstool(c, -5, 5, 8, '#e8783a', '#26181c');
        toadstool(c, 7, 8, 5.6, '#f0ab4a', '#26181c');
      } else
        for (const a of [-1, 1])
          for (let j = 0; j < 4; j++) {
            strand(c, '#2f5a3a', 1.7, 0, 9, a * 3, 4 - j * 3, a * (5 + j), -1 - j * 3, a * (9 + j), -j * 3.4);
          }
      line(c, k.block[3], 2, -13, -11, -8, -13.4, 5, -13.4);
    },
    front(c, i, k, y) {
      for (const u of [-11, -3, 6, 13]) strand(c, '#2b4238', 2.2, u, y - 5, u - 2, y - 1, u + 3, y + 1, u + vary(i, u + 20, -3, 3), y + 5);
    },
    rim(c, i, k, edge) {
      // Reeds and roots standing in black water.
      const base = edge === 'top' ? 5 : 17;
      strand(c, '#0f2b30', 7, -20, base - 4, -8, base - 20, 6, base + 4, 20, base - 12);
      strand(c, '#58785c', 4, -20, base - 4, -8, base - 20, 6, base + 4, 20, base - 12);
      for (let j = 0; j < 6; j++) {
        const u = vary(i, j, -17, 17),
          h = vary(i, j + 9, 15, 25);
        strand(c, j % 2 ? '#4f8f62' : '#8fc27c', 2.6, u, base, u, base - h * 0.4, u + 2, base - h * 0.8, u + vary(i, j + 20, -5, 6), base - h);
      }
      for (let j = 0; j < 2; j++) {
        const u = vary(i, j + 40, -14, 14),
          v = base - vary(i, j + 44, 16, 22);
        line(c, '#8fc27c', 2, u, base, u, v);
        box(c, u - 3.6, v - 8, 7.2, 14, 3.6, '#2a1814');
        box(c, u - 2.4, v - 6.8, 4.8, 11.6, 2.4, '#9c5a34');
      }
      if (hash(i, 50) > 0.7) {
        c.save();
        c.translate(vary(i, 51, -10, 10), base - 22);
        halo(c, 9, '230,255,150', 0.8);
        oval(c, 0, 0, 1.8, 1.8, '#fbffd0');
        c.restore();
      }
    },
    goods(c) {
      box(c, -13, -16, 26, 22, 2, '#3a241d');
      toadstool(c, -6, -2, 7, '#e8783a', '#26181c');
      toadstool(c, 6, -6, 5.6, '#f0ab4a', '#26181c');
      toadstool(c, 6, 5, 5.6, '#e8783a', '#26181c');
    },
  },
  pond: {
    tile(c, i, k) {
      const h = hash(i, 1);
      for (let j = 0; j < 2; j++) {
        const u = vary(i, j + 3, -11, 11),
          v = vary(i, j + 9, -11, 11);
        strand(c, k.mark, 2.4, u - 6, v, u - 2, v + 3, u + 3, v + 3, u + 7, v - 1);
      }
      if (h < 0.18)
        for (let j = 0; j < 3; j++) {
          oval(c, -9 + j * 8, 6 - j * 6, 2.6, 3.4, '#aac6d9', undefined, 0, 0.8);
          for (const n of [-2, 2]) oval(c, -6.4 + j * 8 + n, 2 - j * 6 + n * 0.6, 1.1, 1.3, '#aac6d9');
        }
      else if (h > 0.82) for (let j = 0; j < 4; j++) oval(c, vary(i, j + 14, -13, 13), vary(i, j + 18, -13, 13), 1.4, 1.4, '#ffffff');
    },
    block(c, i, k) {
      // Rock under a hand of snow.
      strand(c, '#cfe2ee', 3, -10, 6, -4, 9.6, 5, 9.6, 12, 4);
      oval(c, -4, -5, 7, 3.4, '#ffffff');
      if (hash(i, 3) > 0.6) fir(c, 0, -10, 0.92);
      else if (hash(i, 3) < 0.25) for (let j = 0; j < 3; j++) oval(c, -5 + j * 5, 1 - (j % 2) * 4, 2.6, 2.6, '#d8402f', '#5a1c26', 1);
    },
    front(c, i, k, y) {
      line(c, '#476a89', 1.7, -6, y - 2, -8, y + 5);
      line(c, '#476a89', 1.7, 6, y, 9, y + 5);
      for (const [u, h] of [[-14, 6], [-9, 9], [-3, 5], [3, 8], [10, 5], [14, 8]] as const) poly(c, '#f3fbff', u - 3, y - 7, u + 3, y - 7, u, y - 6 + h);
    },
    rim(c, i, k, edge) {
      const y = edge === 'top' ? -4 : 0;
      for (let j = 0; j < 3; j++) {
        oval(c, -13 + j * 13, y + vary(i, j, 5, 10), 12, 9, '#c3dbe9');
        oval(c, -13 + j * 13, y + vary(i, j, 5, 10) - 2.6, 11.6, 8, '#ffffff');
      }
      if (i % 2 || edge === 'corner') fir(c, vary(i, 5, -4, 4), y - 2, vary(i, 6, 0.95, 1.12));
      else {
        for (let j = 0; j < 4; j++) oval(c, vary(i, j + 8, -10, 10), y + vary(i, j + 12, -10, 2), 2.8, 2.8, '#d8402f', '#5a1c26', 1);
        strand(c, '#4f6f63', 1.8, -10, y + 5, -6, y - 4, 2, y - 6, 9, y - 11);
      }
    },
    goods(c) {
      box(c, -13, -16, 26, 22, 2, '#5b8fb0');
      for (const [x, y] of [[-7, -10], [6, -10], [0, -5], [-8, 0], [7, 1]] as const) {
        oval(c, x, y, 6.6, 6.2, '#ffffff', '#7fa9c4', 1);
        arc(c, '#c5dcea', 1.6, x, y, 4, 0.4, 2);
      }
    },
  },
  nursery: {
    tile(c, i, k) {
      // Drilled soil: a dark furrow, a crumbled ridge, and something coming up in most of them.
      for (const y of [-10, 10]) {
        strand(c, k.mark, 5, -20, y + 5, -8, y + 6.4, 6, y + 3.6, 20, y + 5);
        for (let j = 0; j < 5; j++) oval(c, -17 + j * 8.6 + vary(i, j + y + 20, -2, 2), y - 3 + vary(i, j + y + 40, -1.4, 1.4), 3.4, 2.4, j % 2 ? '#c08c5e' : '#b57f52');
      }
      const h = hash(i, 1);
      if (h < 0.62) for (const u of h < 0.4 ? [-10, 9] : [vary(i, 4, -9, 9)]) seedling(c, u, h < 0.2 ? 9 : -9, 0.78);
      else if (h > 0.9) {
        line(c, '#5c3a24', 2, 5, 10, 5, 0);
        facet(c, '#fff8e2', '#5c3a24', 1, -2, -8, 12, -8, 12, 1, -2, 1);
        oval(c, 5, -3.6, 2.6, 2.6, '#e8563a');
      }
    },
    block(c, i, k, side) {
      // A clay trough of black soil with one good head of something in each foot of it.
      const l = side.left ? -20 : -13.5,
        r = side.right ? 20 : 13.5,
        t = side.up ? -20 : -12.5,
        b = side.down ? 20 : 8.5;
      c.beginPath();
      c.roundRect(l, t, r - l, b - t, [side.left || side.up ? 0 : 5, side.right || side.up ? 0 : 5, side.right || side.down ? 0 : 5, side.left || side.down ? 0 : 5]);
      c.fillStyle = '#4b2e22';
      c.fill();
      for (let j = 0; j < 4; j++) oval(c, vary(i, j + 3, -10, 10), vary(i, j + 8, -9, 6), 1.6, 1.2, '#7d5438');
      const h = hash(i, 2);
      if (h < 0.62) lettuce(c, 0, -2, 11, h * 9, h < 0.2 ? ['#7a3558', '#a4507a', '#e5a3bd'] : undefined);
      else if (h < 0.82) for (const [x, y] of [[-7, 2], [6, -5], [5, 6]] as const) seedling(c, x, y, 0.85);
      else {
        flower(c, -5, -5, 9, '#ffce45', '#7a4218', 9);
        flower(c, 6, 3, 8, '#ff8f6b', '#7a2a22', 8);
      }
    },
    front(c, _, k, y) {
      line(c, '#d9774a', 2, -18, y - 4, 18, y - 4);
      line(c, '#7f3a22', 1.4, -18, y + 1, 18, y + 1);
    },
    rim(c, i, k, edge) {
      // Greenhouse frames, white painted, with the plants pressing at the glass.
      const y = edge === 'top' ? -7 : 0,
        h = edge === 'top' ? 13 : 18;
      box(c, -17, y - h, 34, 2 * h, 3, '#22433c');
      box(c, -15.6, y - h + 1.4, 31.2, 2 * h - 2.8, 2, '#8fd0bd');
      for (let j = 0; j < 5; j++) oval(c, vary(i, j, -10, 10), y + vary(i, j + 9, -h * 0.3, h - 5), 6.4, 4, ['#3f9458', '#5fb563', '#2f7a50'][j % 3], undefined, 0, vary(i, j + 15, 0, 3));
      if (i % 3 === 0) oval(c, vary(i, 20, -7, 7), y + vary(i, 21, -4, 5), 3.8, 3.8, '#ff7a4a', '#8a2a22', 1);
      facet(c, '#ffffff6e', '#fff', 0, -13, y + h - 5, -2, y - h + 3, 5, y - h + 3, -8, y + h - 5);
      line(c, '#fffdf2', 3, 0, y - h + 1, 0, y + h - 1);
      if (edge !== 'top') line(c, '#fffdf2', 3, -16, y, 16, y);
    },
    goods(c) {
      box(c, -13, -16, 26, 22, 2, '#4b2e22');
      for (const [x, y] of [[-7, -7], [6, -8], [0, 1], [-9, 3], [8, 2]] as const) seedling(c, x, y, 0.72);
    },
  },
  kiln: {
    tile(c, i, k) {
      // Baked ground. Where it has split, the fire below still shows.
      const h = hash(i, 1);
      if (h < 0.34) {
        const p = [-15, vary(i, 2, -10, 10), -6, vary(i, 3, -8, 8), 3, vary(i, 4, -10, 6), 15, vary(i, 5, -9, 12)];
        line(c, '#46343a', 4, ...p);
        line(c, '#f0793a', 1.7, ...p);
        line(c, '#46343a', 3.4, p[4], p[5], p[4] + 3, p[5] + 9);
        line(c, '#ffb65a', 1.3, p[4], p[5], p[4] + 3, p[5] + 9);
      } else if (h < 0.55) for (let j = 0; j < 4; j++) facet(c, '#4c3d44', '#4c3d44', 0.6, vary(i, j, -13, 11), vary(i, j + 5, -12, 12), vary(i, j, -13, 11) + 4, vary(i, j + 5, -12, 12) - 2, vary(i, j, -13, 11) + 5, vary(i, j + 5, -12, 12) + 2);
      else {
        oval(c, vary(i, 6, -8, 8), vary(i, 7, -8, 8), 9, 6, '#9a8c92');
        oval(c, vary(i, 8, -10, 10), vary(i, 9, -10, 10), 4, 2.6, k.mark);
      }
    },
    block(c, i, k) {
      line(c, k.block[3], 2, -14, -10, -12, -13.4, 9, -13.4);
      if (hash(i, 3) > 0.5) {
        // A stoke hole.
        c.save();
        c.translate(0, -1);
        halo(c, 19, '255,120,40', 0.6);
        c.restore();
        oval(c, 0, -1, 10.5, 8, '#241418', '#1a0f13', 1.5);
        oval(c, 0, 0.6, 8.4, 5.4, '#f2622a');
        oval(c, 0, 1.4, 5, 3, '#ffc85a');
        for (const u of [-5, 0, 5]) line(c, '#1f1216', 2, u, -8, u, 6);
      } else {
        for (const [x, y, r] of [[-7, -5, 6.4], [6, -6, 5.6], [0, 4, 6]] as const) log(c, x, y, r, '#1d1217', '#6d4f50', '#3b2a30', r > 6.2);
      }
    },
    front(c, i, k, y) {
      line(c, '#1f1418', 1.5, -17, y, 17, y);
      for (const u of [-8, 6]) line(c, '#1f1418', 1.5, u, y - 5, u, y);
      if (i % 3 === 0) line(c, '#ff8a3c', 1.8, -2, y + 3, 4, y + 3);
    },
    rim(c, i, k, edge) {
      const y = edge === 'top' ? -7 : 0;
      box(c, -20, y - 20, 40, 40, 0, '#20141a');
      for (const [j, [x, v]] of ([[-10, -9.5], [10, -10], [-10.4, 10], [10, 9.6]] as const).entries()) {
        const glow = hash(i, j) > 0.86;
        log(c, x, y + v, 9.4, '#140b10', glow ? '#a8482a' : '#7a5444', glow ? '#4a2620' : ['#59403a', '#4a3533', '#684a3e'][(i + j) % 3], glow);
      }
    },
    goods(c) {
      box(c, -13, -16, 26, 22, 2, '#241418');
      for (const [x, y, k] of [[-7, -9, 0], [5, -10, 1], [0, -2, 0], [-8, 1, 1], [8, 0, 0]] as const) {
        facet(c, k ? '#4d3d45' : '#3a2c33', '#140b10', 1.2, x - 6, y, x - 2, y - 5, x + 5, y - 3, x + 5, y + 3, x - 2, y + 5);
        if (k) line(c, '#ff8a3c', 1.8, x - 2, y + 2, x + 3, y);
      }
    },
  },
  tower: {
    tile(c, i, k) {
      const u = i % 13,
        v = Math.floor(i / 13);
      if (u === 6 || v === 6) {
        // The bell's own road, inlaid through the middle.
        box(c, -20, -20, 40, 40, 0, '#a096cc');
        const rail = (p: number[]) => line(c, '#e9c777', 2.4, ...p);
        if (v === 6) for (const y of [-15, 15]) if (u !== 6) rail([-20, y, 20, y]);
        if (u === 6) for (const x of [-15, 15]) if (v !== 6) rail([x, -20, x, 20]);
        if (u === 6 && v === 6) {
          oval(c, 0, 0, 18, 18, '#6a5ea8', '#e9c777', 2.4);
          bell(c, 0, -1, 0.86);
        } else facet(c, '#c6bdea', '#c6bdea', 0, 0, -6, 6, 0, 0, 6, -6, 0);
        return;
      }
      line(c, '#d9d5ee', 1.6, -18, -18.4, 18, -18.4);
      line(c, k.mark, 1.4, -18.6, 18.6, 18.6, 18.6, 18.6, -18);
      const h = hash(i, 1);
      if (h < 0.18) facet(c, '#a79dd0', '#a79dd0', 0, 0, -9, 9, 0, 0, 9, -9, 0);
      else if (h > 0.86) line(c, k.mark, 1.6, -12, -6, -4, 0, 0, 8, 8, 10);
    },
    block(c, i, k) {
      box(c, -12, -11.5, 24, 19, 3, '#5b4f97');
      box(c, -10.6, -9.6, 21.2, 16, 2, '#7166ad');
      line(c, k.block[3], 2, -14, -10, -13, -13.6, 11, -13.6);
      if (hash(i, 3) > 0.42) facet(c, '#f0c766', '#3a2f6b', 1.2, 0, -8.6, 2, -3.4, 7.6, -3.4, 3.2, 0, 5, 5.6, 0, 2.4, -5, 5.6, -3.2, 0, -7.6, -3.4, -2, -3.4);
      else bell(c, 0, -2, 0.5);
    },
    front(c, _, k, y) {
      for (const u of [-11, 0, 11]) box(c, u - 3.6, y - 3, 7.2, 8, 3.4, '#352c68');
    },
    rim(c, i, k, edge) {
      const y = edge === 'top' ? -7 : 0,
        h = edge === 'top' ? 12 : 17;
      if (i % 2 || edge === 'corner') {
        box(c, -18, y - h - 1, 36, 2 * h + 2, 4, k.block[0]);
        box(c, -16.4, y - h + 0.6, 32.8, 2 * h - 1.2, 3, '#8a7ec6');
        box(c, -12, y - h + 4.6, 24, 2 * h - 9.2, 2, '#6f63ab');
        line(c, '#cdc3f2', 2, -14, y - h + 2.6, 13, y - h + 2.6);
        if (edge === 'corner') bell(c, 0, y - 1, 0.86);
      } else {
        box(c, -21, y - h + 3, 42, 2 * h - 6, 0, '#2c2458');
        strand(c, '#d9a94e', 2.6, -20, y - 7, -10, y - 1, 10, y - 1, 20, y - 7);
        if (i % 4 === 0) bell(c, 0, y + 1, 0.62);
        else {
          // A lit window far below.
          facet(c, '#ffcf6b', '#1a1440', 1.4, -4, y + 6, -4, y - 1, 0, y - 5, 4, y - 1, 4, y + 6);
        }
      }
    },
    goods(c) {
      box(c, -13, -16, 26, 22, 2, '#33204a');
      bell(c, 0, -3.4, 0.8);
    },
  },
};
