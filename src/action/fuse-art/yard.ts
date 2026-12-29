// The yard itself: ground, stone and the wall around it. It is printed once for each yard and
// light on a sheet of its own, so a frame costs one drawImage however rich the ground is.
import { YARDS } from '../fuse-yards';
import { border, x, y } from '../grid';
import { box, line, oval, type Ink } from '../kit';
import { dress, seedling, type Edge } from './dress';
import { arc, at, facet, hash, look, mass, stamp, vary, type Look } from './look';

const SIZE = 520;
/** How far the top of a block stands above its foot. */
const LIFT = 9;
const solid = (n: number) => (i: number) => {
  const u = i % 13,
    v = Math.floor(i / 13);
  return u > 0 && u < 12 && v > 0 && v < 12 && YARDS[n]!.map[i] === '#';
};
const edgeOf = (i: number): Edge => {
  const u = i % 13,
    v = Math.floor(i / 13);
  if ((u === 0 || u === 12) && (v === 0 || v === 12)) return 'corner';
  return v === 0 ? 'top' : v === 12 ? 'bottom' : u === 0 ? 'left' : 'right';
};
const fill = (c: Ink, ink: string) => {
  c.fillStyle = ink;
  c.fill();
};

/** Mud or ice, in one sheet with a bank around it. */
function pool(c: Ink, n: number, k: Look) {
  const [body, light, edge] = k.pool!;
  const wet = (i: number) => YARDS[n]!.map[i] === '~';
  const ice = k.id === 'pond';
  mass(c, wet, -1.5, 15, ice ? 0 : 1, 9);
  fill(c, ice ? '#ffffff' : '#7f9a58');
  mass(c, wet, 1.4, 13, 0, 9);
  fill(c, edge);
  mass(c, wet, 2.4, 12.5, ice ? 2.6 : 3, 9);
  fill(c, body);
  c.save();
  mass(c, wet, 3.4, 12, 2.6, 9);
  c.clip();
  for (let i = 0; i < 169; i++) {
    if (!wet(i)) continue;
    at(c, x(i), y(i), 1, () => {
      if (ice) {
        // Long low light on it, and the marks of a whole winter of skates.
        facet(c, '#b6e8f8', '#b6e8f8', 0, -26, 20, -6, -20, 6, -20, -14, 20);
        facet(c, light, light, 0, -9, 20, 11, -20, 14, -20, -6, 20);
        const a = vary(i, 1, 0, 6);
        if (hash(i, 2) < 0.62) arc(c, '#ffffff', 1.4, vary(i, 3, -10, 10), vary(i, 4, -10, 10), vary(i, 5, 9, 18), a, a + 1.9);
        if (hash(i, 6) < 0.24) {
          line(c, '#4e9dc7', 1.5, -12, vary(i, 7, -10, 4), -3, vary(i, 8, -4, 6), 4, vary(i, 9, -8, 8), 14, vary(i, 10, -8, 10));
          line(c, '#4e9dc7', 1.2, -3, vary(i, 8, -4, 6), 0, vary(i, 11, 8, 14));
        }
      } else {
        for (let j = 0; j < 2; j++) {
          const u = vary(i, j, -13, 13),
            v = vary(i, j + 4, -12, 12);
          oval(c, u, v, 11, 4.6, '#8a6146');
          arc(c, light, 1.8, u, v + 1, 8, 3.7, 5.5);
        }
        oval(c, vary(i, 9, -12, 12), vary(i, 10, -12, 12), 3.6, 3, '#8f674b', edge, 1.3);
        if (hash(i, 11) < 0.4) {
          const u = vary(i, 12, -9, 9),
            v = vary(i, 13, -9, 9);
          oval(c, u, v, 4.6, 3.8, '#a27a55', edge, 1.4);
          oval(c, u - 1.4, v - 1.4, 1.4, 1, '#ecd0a4');
        }
      }
    });
  }
  c.restore();
}

export function printYard(c: Ink, n: number, dusky: boolean) {
  const k = look[n]!,
    map = YARDS[n]!.map,
    d = dress[k.id],
    block = solid(n);
  box(c, 0, 0, SIZE, SIZE, 0, k.floor[0]);
  for (let i = 0; i < 169; i++) {
    if (border(i) || map[i] === '~') continue;
    const u = i % 13,
      v = Math.floor(i / 13);
    if ((u + v) % 2 === 0) box(c, u * 40, v * 40, 40, 40, 0, k.floor[1]);
  }
  for (let i = 0; i < 169; i++) if (!border(i) && map[i] !== '~') at(c, x(i), y(i), 1, () => d.tile(c, i, k));
  if (k.pool) pool(c, n, k);

  // Blocks: a shadow, an outline, the front and then the top.
  mass(c, block, 1, 6, 7, 0);
  fill(c, '#1a0f2038');
  c.save();
  c.translate(3, 0);
  mass(c, block, 1, 6, 4, 0);
  fill(c, '#1a0f2030');
  c.restore();
  const [ink, side, top, lit] = k.block;
  for (let q = 1.5; q >= -LIFT; q -= 1.5) {
    mass(c, block, 1, 7.5, q, 0);
    fill(c, ink);
  }
  for (let q = 0; q >= -LIFT + 2; q -= 1.5) {
    mass(c, block, 3, 6, q, 0);
    fill(c, side);
  }
  mass(c, block, 2.6, 6, -LIFT + 1.4, 0);
  fill(c, ink);
  mass(c, block, 3, 6, -LIFT, 0);
  fill(c, lit);
  mass(c, block, 3, 6, -LIFT + 1.6, 0);
  c.save();
  c.clip();
  mass(c, block, 3, 6, -LIFT, 0);
  fill(c, top);
  c.restore();
  for (let i = 14; i <= 154; i++) {
    if (!block(i)) continue;
    const near = { left: block(i - 1), right: block(i + 1), up: block(i - 13), down: block(i + 13) };
    at(c, x(i), y(i) - LIFT, 1, () => d.block(c, i, k, near));
    if (!near.down) at(c, x(i), y(i), 1, () => d.front?.(c, i, k, 11.4));
  }
  wall(c, k);
  if (dusky) {
    c.save();
    c.globalCompositeOperation = 'multiply';
    box(c, 0, 0, SIZE, SIZE, 0, k.dusk);
    c.restore();
  }
}

/** The wall around the yard. Its near face shows only along the top, where it looks at us. */
function wall(c: Ink, k: Look) {
  const d = dress[k.id],
    [ink, side, top, lit] = k.rim;
  // The wall's own shade lies on the ground inside it.
  c.beginPath();
  c.rect(30, 30, 460, 460);
  c.roundRect(44, 51, 438, 426, 12);
  c.fillStyle = '#1a0f2030';
  c.fill('evenodd');
  const ring = (a: number, b: number, w: number, h: number, r: number, tone: string) => {
    c.beginPath();
    c.rect(-2, -2, SIZE + 4, SIZE + 4);
    c.roundRect(a, b, w, h, r);
    c.fillStyle = tone;
    c.fill('evenodd');
  };
  ring(40, 42, 440, 434, 10, ink);
  ring(37.5, 39.5, 445, 439, 11, side);
  ring(37.5, 28, 445, 450.5, 11, ink);
  ring(36, 26, 448, 454, 12, lit);
  ring(34, 24, 452, 457.6, 12, top);
  for (let i = 0; i < 169; i++) {
    const edge = border(i) ? edgeOf(i) : null;
    if (!edge) continue;
    c.save();
    // Ornament stays on the wall and never hangs into a lane.
    c.beginPath();
    c.rect(-2, -2, SIZE + 4, SIZE + 4);
    c.roundRect(39, 30, 442, 446, 10);
    c.clip('evenodd');
    at(c, x(i), y(i), 1, () => d.rim(c, i, k, edge));
    c.restore();
  }
}

let sheet: { key: string; canvas: HTMLCanvasElement } | undefined;
/** Everything in yard `n` that never moves. */
export function yard(c: Ink, n: number, dusky: boolean, density = 3) {
  if (typeof document === 'undefined') return printYard(c, n, dusky);
  const key = `${n}${dusky}`;
  if (sheet?.key !== key) {
    const canvas = sheet?.canvas ?? document.createElement('canvas');
    canvas.width = canvas.height = SIZE * density;
    const pen = canvas.getContext('2d')!;
    pen.scale(density, density);
    printYard(pen, n, dusky);
    sheet = { key, canvas };
  }
  c.drawImage(sheet.canvas, 0, 0, SIZE, SIZE);
}

// --- Crates ----------------------------------------------------------------------------------
/** One crate. All eight yards nail them the same way: wood, a frame and a brace mean it breaks. */
function crate(c: Ink, k: Look, kind: 0 | 1 | 2) {
  const [ink, front, frame, board] = k.crate;
  box(c, -16, 6, 37, 15, 5, '#1a0f2040');
  box(c, -19, -22, 38, 41.5, 5, ink);
  box(c, -17.2, 0, 34.4, 17.8, 3.4, front);
  line(c, ink + '8c', 1.4, -15.6, 13.4, 15.6, 13.4);
  box(c, -17.2, -20.2, 34.4, 30, 3.4, frame);
  line(c, '#ffe2ab', 1.8, -14.6, -18.6, 14.6, -18.6);
  for (const u of [-10, 10]) box(c, u - 2.6, 10.6, 5.2, 7, 1, frame);
  if (kind === 2) dress[k.id].goods(c, k);
  else {
    box(c, -12.8, -15.8, 25.6, 21.4, 1.6, ink);
    for (let j = 0; j < 4; j++) box(c, -12 + j * 6.1, -15, 5.5, 19.8, 1, board);
    if (kind === 0) {
      line(c, ink, 8.4, -10, -13, 10, 3);
      line(c, ink, 8.4, 10, -13, -10, 3);
      line(c, front, 5.6, -10, -13, 10, 3);
      line(c, frame, 5.6, 10, -13, -10, 3);
      line(c, '#ffe2ab', 1.4, 9.4, -14.4, -8, -0.6);
    } else {
      line(c, ink, 8.4, -11, -5, 11, -5);
      line(c, frame, 5.6, -11, -5, 11, -5);
      line(c, '#ffe2ab', 1.4, -10, -6.6, 10, -6.6);
    }
  }
  for (const u of [-14.8, 14.8]) for (const v of [-17.6, 7.4]) oval(c, u, v, 1.3, 1.3, ink);
  if (k.id === 'pond') {
    // Fresh snow lies along the back and hangs over the front.
    c.beginPath();
    c.moveTo(-17, -9);
    c.bezierCurveTo(-19, -24, -14, -24, -4, -23);
    c.bezierCurveTo(6, -25, 19, -25, 17, -12);
    c.bezierCurveTo(12, -8, 10, -15, 4, -14);
    c.bezierCurveTo(-2, -13, -4, -16, -8, -13);
    c.bezierCurveTo(-11, -10, -14, -7, -17, -9);
    c.fillStyle = '#ffffff';
    c.fill();
    c.strokeStyle = '#a9c9dc';
    c.lineWidth = 1.2;
    c.stroke();
  }
}
export function crateAt(c: Ink, n: number, i: number, dusky: boolean, px = x(i), py = y(i), size = 1) {
  const k = look[n]!,
    h = hash(i, 40),
    kind = h < 0.56 ? 0 : h < 0.78 ? 1 : 2;
  stamp(c, `fuse:crate:${n}:${kind}:${dusky}`, px, py, 25, (pen) => {
    crate(pen, k, kind);
    if (!dusky) return;
    pen.globalCompositeOperation = 'source-atop';
    pen.globalAlpha = 0.24;
    box(pen, -25, -25, 50, 50, 0, k.dusk);
    pen.globalAlpha = 1;
    pen.globalCompositeOperation = 'source-over';
  }, size);
}
/** Where a crate is growing back: a shoot, a sapling, then the crate itself pushing up. */
export function regrowing(c: Ink, n: number, i: number, wait: number, whole: number, t: number, dusky: boolean) {
  const k = Math.max(0, Math.min(1, 1 - wait / whole)),
    a = x(i),
    b = y(i);
  oval(c, a, b + 8, 11, 5.4, '#6b4530');
  oval(c, a, b + 7, 8, 3.4, '#8a5c3e');
  if (k > 0.72) {
    const grown = Math.min(1, (k - 0.72) / 0.28);
    c.globalAlpha = 0.35 + 0.4 * grown;
    crateAt(c, n, i, dusky, a + Math.sin(t * 26) * grown * 1.2, b + 9 * (1 - grown), 0.55 + 0.38 * grown);
    c.globalAlpha = 1;
  }
  at(c, a, b + 5, 1, () => seedling(c, 0, 0, 0.75 + k * 0.9), Math.sin(t * 2 + i) * 0.08);
}
