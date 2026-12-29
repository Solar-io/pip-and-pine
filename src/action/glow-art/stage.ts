// Everything that moves or changes during a maze: lights, buds, blooms, gates, tunnel mouths,
// the golden light and the dark. Small pictures are drawn once and stamped from then on.
import { GATE, gateFlips, gateOpen, TILE, tx, ty, type Grove, type Maze } from '../glow-model';
import { box, gleam, gold, ivory, line, mint, oval, poly, type Ink } from '../kit';
import { arc, at, curve, type Look } from './look';
import { isPath } from './print';
import { sleeper } from './props';

const sheets = new Map<string, HTMLCanvasElement>();
/** A picture `r` units around 0,0, kept on its own little sheet. */
export function stamp(c: Ink, name: string, x: number, y: number, r: number, draw: (c: Ink) => void, scale = 1, density = 3) {
  if (typeof document === 'undefined') return at(c, x, y, scale, () => draw(c));
  let sheet = sheets.get(name);
  if (!sheet) {
    sheet = document.createElement('canvas');
    sheet.width = sheet.height = Math.ceil(2 * r * density);
    const pen = sheet.getContext('2d')!;
    pen.scale(density, density);
    pen.translate(r, r);
    draw(pen);
    sheets.set(name, sheet);
  }
  const q = r * scale;
  c.drawImage(sheet, x - q, y - q, 2 * q, 2 * q);
}
/** Soft light: strongest in the middle, nothing at the rim. */
export function halo(c: Ink, r: number, rgb: string, strength: number) {
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, `rgba(${rgb},${strength})`);
  g.addColorStop(0.35, `rgba(${rgb},${strength * 0.5})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(-r, -r, 2 * r, 2 * r);
}

// --- Lights -----------------------------------------------------------------------------
function spark(c: Ink) {
  oval(c, 0, 0.6, 8.6, 8.6, '#00000030');
  halo(c, 15, '255,206,92', 0.62);
  oval(c, 0, 0, 5.4, 5.4, '#ffb52e');
  oval(c, 0, 0, 4.3, 4.3, '#ffdf7e');
  oval(c, -1, -1.2, 2.3, 2.3, '#fffbe2');
}
/** A bud that has opened: the same light, now in the heart of a flower. */
function woken(c: Ink) {
  oval(c, 0, 1.6, 17, 15.6, '#00000038');
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    oval(c, 9.4 * Math.cos(a), 9 * Math.sin(a), 7.6, 5.4, i % 2 ? '#ffffff' : '#dcebfb', '#4a6f94', 1.2, a);
  }
  oval(c, 0, 0, 7.4, 7, '#ffeeb8', '#4a6f94', 1);
  spark(c);
}
function bloom(c: Ink) {
  halo(c, 30, '255,176,48', 0.75);
  for (const [w, h, color] of [[7.4, 11.4, '#8a3d12'], [6.2, 10.2, '#ffb62e']] as const)
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      oval(c, 10 * Math.sin(a), 10 * Math.cos(a), w, h, color, undefined, 0, -a);
    }
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    oval(c, 9 * Math.sin(a), 9 * Math.cos(a), 2.6, 7, '#ffe08a', undefined, 0, -a);
  }
  oval(c, 0, 0, 7.4, 7.4, '#f27a1d', '#8a3d12', 1.2);
  gleam(c, 0, 0, 11, ivory);
}
/** Where a bloom was: folded leaves, so a picked bed still shows on the map. */
function spent(c: Ink) {
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + 0.5;
    oval(c, 7 * Math.sin(a), 7 * Math.cos(a), 3, 6.6, i % 2 ? '#7f9a6a8c' : '#5f7f628c', undefined, 0, -a);
  }
  oval(c, 0, 0, 3.4, 3.4, '#c98b3ea0');
}
/** A small flower with a light in it: how a finished maze shows every path. */
function aglow(c: Ink) {
  halo(c, 22, '255,204,96', 0.5);
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
    oval(c, 6.6 * Math.cos(a), 6.6 * Math.sin(a), 5.2, 3.8, '#fff1c4', '#d98a2c', 1, a);
  }
  oval(c, 0, 0, 3.6, 3.6, '#ff9d2e');
}
export function lights(c: Ink, s: Grove, m: Maze, t: number, target: number | undefined) {
  for (let i = 0; i < s.lights.length; i++) {
    const was = m.cells[i];
    if (was !== '.' && was !== 'o' && was !== '*') continue;
    const now = s.lights[i],
      x = tx(m, i),
      y = ty(m, i);
    if (now === '.') {
      if (was === 'o') stamp(c, 'woken', x, y, 20, woken, 1 + 0.03 * Math.sin(t * 3 + i));
      else stamp(c, 'spark', x, y, 16, spark, 1 + 0.07 * Math.sin(t * 3 + i * 1.7));
    } else if (now === 'o') {
      const nod = 0.07 * Math.sin(t * 1.4 + i);
      if (nod) {
        c.save();
        c.translate(x, y + 15);
        c.rotate(nod);
        stamp(c, 'bud', 0, -15, 24, bud);
        c.restore();
      } else stamp(c, 'bud', x, y, 24, bud);
    } else if (now === '*') {
      c.save();
      c.translate(x, y);
      c.rotate(t * 0.35);
      stamp(c, 'bloom', 0, 0, 31, bloom, 1 + 0.06 * Math.sin(t * 4));
      c.restore();
      if (target === i) arc(c, mint, 3, x, y, 21 + Math.sin(t * 6), 0, Math.PI * 2);
    } else if (was === '*' && s.stage === 'play') stamp(c, 'spent', x, y, 16, spent);
    else if (s.stage === 'clear' || s.stage === 'done') stamp(c, 'aglow', x, y, 23, aglow, was === '*' ? 1.45 : 0.95);
  }
}
const bud = (c: Ink) => {
  oval(c, 0, 13, 11, 4, '#00000048');
  at(c, 0, 15, 0.74, () => sleeper(c, '#ffffff', '#9cc4de', '#3f8f74'));
};
/** The way to a bloom that can still be reached: mint beads running toward it. */
export function trail(c: Ink, points: readonly number[], t: number) {
  if (points.length < 4) return;
  line(c, '#53f7d540', 13, ...points);
  c.setLineDash([0.1, 11]);
  c.lineDashOffset = -t * 34;
  line(c, '#c4ffe4', 4.6, ...points);
  c.setLineDash([]);
}

// --- Gates ----------------------------------------------------------------------------
/** The last seconds before the gates trade places, when every one of them shows it. */
export const WARN = 1.5;
export const sun = { face: '#ffcb45', deep: '#a8651a', pale: '#fff0b4' },
  moon = { face: '#6fd2ff', deep: '#1f5f9b', pale: '#e2f7ff' };
export function emblem(c: Ink, kind: 'A' | 'B', r: number) {
  const { face, deep, pale } = kind === 'A' ? sun : moon;
  oval(c, 0, 0, r, r, deep, '#1c1029', r * 0.18);
  if (kind === 'A') {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      poly(c, face, r * 0.82 * Math.cos(a), r * 0.82 * Math.sin(a), r * 0.5 * Math.cos(a + 0.4), r * 0.5 * Math.sin(a + 0.4), r * 0.5 * Math.cos(a - 0.4), r * 0.5 * Math.sin(a - 0.4));
    }
    oval(c, 0, 0, r * 0.46, r * 0.46, pale);
  } else {
    curve(c, pale, r * 0.16, -r * 0.74, -r * 0.9, -r * 0.7, -r * 0.9, r * 0.7, r * 0.16, r * 0.74, -r * 0.3, r * 0.34, -r * 0.3, -r * 0.34, r * 0.16, -r * 0.74);
    gleam(c, r * 0.36, 0, r * 0.4, face);
  }
}
const ease = (v: number) => v * v * (3 - 2 * v);
/**
 * Two leaves that meet in the middle of the path. Open, they stand back in the hedge and a
 * ring on the floor runs down. In the last seconds an open gate creeps shut over a coral
 * floor, while a shut one shakes and lets light through.
 */
export function gates(c: Ink, m: Maze, time: number, still: boolean) {
  const left = gateFlips(time),
    since = GATE - left,
    u = left < WARN ? 1 - left / WARN : 0,
    flash = !still && Math.floor(time * 8) % 2 === 0;
  for (let i = 0; i < m.cells.length; i++) {
    const cell = m.cells[i];
    if (cell !== 'A' && cell !== 'B') continue;
    const open = gateOpen(cell, time),
      { face, deep, pale } = cell === 'A' ? sun : moon,
      along = isPath(m, i - 1) && isPath(m, i + 1);
    // How far shut: 0 is clear, 1 is barred. A flip finishes in a fifth of a second.
    const settle = still ? 1 : ease(Math.min(1, since / 0.2));
    let shut = open ? (u ? 0.3 + 0.36 * ease(u) : 0.66 * (1 - settle)) : 0.72 + 0.28 * settle - 0.3 * ease(u);
    if (!open && u && !still) shut += 0.04 * Math.sin(time * 46);
    c.save();
    c.translate(tx(m, i), ty(m, i));
    if (open) {
      const alarm = u > 0;
      box(c, -17, -17, 34, 34, 7, alarm ? (flash ? '#ff6a4c' : '#c2402f') : face + '3c');
      arc(c, '#1c102970', 6, 0, 0, 10.6, 0, Math.PI * 2);
      arc(c, alarm ? ivory : face, 4, 0, 0, 10.6, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * left) / GATE);
    } else box(c, -18, -18, 36, 36, 6, '#0d0a1cb8');
    c.save();
    if (!along) c.rotate(Math.PI / 2);
    if (!open && u) box(c, -7, -20, 14, 40, 3, flash ? '#ffffff' : pale);
    for (const d of [-1, 1]) {
      const reach = 21 - 21 * shut;
      if (shut > 0.05) {
        // One leaf: a solid board in the gate's colour with two dark straps across it.
        c.beginPath();
        c.roundRect(-13, d > 0 ? reach : -21, 26, 21 - reach, 3);
        c.fillStyle = face;
        c.fill();
        c.strokeStyle = '#1c1029';
        c.lineWidth = 2.2;
        c.stroke();
        line(c, deep, 2.4, -8.4, d * (reach + 3), -8.4, d * 17);
        line(c, deep, 2.4, 8.4, d * (reach + 3), 8.4, d * 17);
        line(c, pale, 1.6, -3, d * (reach + 3.4), 3, d * (reach + 3.4));
      }
      // The post it slides out of.
      box(c, -14.6, d * 20 - 5.4, 29.2, 10.8, 4, '#1c1029');
      box(c, -13, d * 20 - 3.9, 26, 7.8, 3, deep);
      box(c, -13, d * 20 - 3.9, 26, 3.6, 2, face);
    }
    c.restore();
    if (!open) {
      const beat = u && !still ? 1 + 0.1 * Math.sin(time * 18) : 1;
      at(c, 0, 0, beat, () => stamp(c, `gate-${cell}`, 0, 0, 11, (pen) => emblem(pen, cell, 9), 1, 4));
      arc(c, u && flash ? '#ff6a4c' : ivory, 2.6, 0, 0, 11.6, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * left) / GATE);
    }
    c.restore();
  }
}

// --- Tunnels ----------------------------------------------------------------------------
/** The hole in the hedge, drawn over whoever is going in or coming out. */
export function mouths(c: Ink, m: Maze, k: Look) {
  for (let i = 0; i < m.cells.length; i++) {
    if (m.cells[i] !== 'T') continue;
    const d = i % m.n ? 1 : -1;
    c.save();
    c.translate(tx(m, i), ty(m, i));
    c.scale(d, 1);
    stamp(c, `mouth-${k.twist}`, 0, 0, 34, (pen) => mouth(pen, k));
    c.restore();
  }
}
// Drawn as the right-hand mouth. The left one is its mirror image.
function mouth(c: Ink, k: Look) {
  box(c, 8, -25, 26, 49, 0, k.top);
  for (const [y, x] of [[-20, 24], [-9, 30], [3, 26], [14, 30], [21, 22]]) oval(c, x, y, 5, 3, k.leaf + 'c0', undefined, 0, y);
  oval(c, 6, 0, 13.6, 25.6, k.ink);
  // A ring of stones, or of whatever this grove builds with.
  for (let j = 0; j < 9; j++) {
    const a = Math.PI / 2 + 0.16 + (j * (Math.PI - 0.32)) / 8;
    oval(c, 6 + 10.4 * Math.cos(a), 22 * Math.sin(a), 4.6, 5.2, j % 2 ? k.tip : k.rim, k.ink, 1.2, a);
  }
  oval(c, 8, 0, 10, 18.6, '#05040c');
  oval(c, 12, 0, 6.4, 13, '#75edc62e');
  oval(c, 14.6, 0, 3.6, 8, '#75edc64a');
}

// --- Light and dark ------------------------------------------------------------------------
/** Golden light over the whole maze. It flickers before it goes. */
export function golden(c: Ink, size: number, left: number, still: boolean) {
  const last = left < 1.6;
  if (last && !still && Math.floor(left * 7) % 2) return;
  c.fillStyle = '#ffb63c1f';
  c.fillRect(0, 0, size, size);
  for (const [w, color] of [[16, '#ffc4532e'], [7, '#ffd97a66']] as const) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.strokeRect(TILE - 2, TILE - 2, size - 2 * TILE + 4, size - 2 * TILE + 4);
  }
}
/** Night, but for a pool of lantern light. `r` is where it ends. */
export function night(c: Ink, k: Look, size: number, x: number, y: number, r: number) {
  const g = c.createRadialGradient(x, y, r * 0.5, x, y, r);
  g.addColorStop(0, `rgba(${k.veil},0)`);
  g.addColorStop(0.55, `rgba(${k.veil},.34)`);
  g.addColorStop(1, `rgba(${k.veil},.955)`);
  c.fillStyle = g;
  c.fillRect(0, 0, size, size);
}
/** Warm light around the moth itself. */
export function glow(c: Ink, x: number, y: number, bright: boolean) {
  c.globalCompositeOperation = 'lighter';
  stamp(c, 'glow', x, y, 100, (pen) => halo(pen, 100, '255,150,60', 0.34), bright ? 1.5 : 0.9, 1);
  c.globalCompositeOperation = 'source-over';
}
export function mist(c: Ink, k: Look, size: number) {
  c.fillStyle = `rgba(${k.veil},.42)`;
  c.fillRect(0, 0, size, size);
  for (let i = 0; i < 9; i++) stamp(c, 'mist', size * ((i * 0.37) % 1), size * (0.08 + 0.105 * i), 200, (pen) => {
    pen.scale(1, 0.3);
    halo(pen, 200, '206,226,238', 0.44);
  }, 1.1, 0.5);
}

/** A light picked up leaves a few motes; a bloom, a catch or a knock leaves a ring of petals. */
export function puffs(c: Ink, s: Grove) {
  for (const { x, y, life, hot } of s.fx) {
    const left = life / 0.42,
      out = 1 - left * left;
    c.globalAlpha = left;
    if (hot) arc(c, '#ffd98a', 5 * left + 1, x, y, 12 + 34 * out, 0, Math.PI * 2);
    const n = hot ? 10 : 5;
    for (let i = 0; i < n; i++) {
      const a = (i * Math.PI * 2) / n + x,
        r = (hot ? 14 : 8) + (hot ? 34 : 13) * out;
      oval(c, x + r * Math.cos(a), y + r * Math.sin(a), (hot ? 5 : 2.6) * left, (hot ? 5 : 2.6) * left, i % 2 ? '#ffd45f' : ivory);
    }
  }
  c.globalAlpha = 1;
}
/** What a caught hunter was worth, larger each time the prize doubles. */
export function prize(c: Ink, field: number, points: number, life: number, x: number, y: number) {
  const row = Math.round(Math.log2(points / 200));
  const age = 1 - life,
    grow = Math.min(1, age * 7),
    size = (25 + row * 5) * (0.6 + 0.4 * grow);
  c.globalAlpha = Math.min(1, life * 3);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.strokeStyle = '#1c1029';
  c.lineWidth = 6;
  c.font = `800 ${size}px system-ui`;
  const text = `+${points.toLocaleString('en-US')}`,
    // Clear of the moth's face: above it, or below when the maze's top edge is near.
    v = y > TILE * 2.6 ? y - 42 - (row && 14 + row * 5) - age * 18 : y + 44 + age * 14;
  x = Math.max(74, Math.min(field - 74, x));
  c.strokeText(text, x, v);
  c.fillStyle = [gold, '#ffd98a', '#ffb0c4', '#b8fff0'][row] ?? gold;
  c.fillText(text, x, v);
  if (row > 0) {
    c.font = `800 ${size * 0.55}px system-ui`;
    c.strokeText(`×${2 ** row}`, x, v + size * 0.85);
    c.fillStyle = ivory;
    c.fillText(`×${2 ** row}`, x, v + size * 0.85);
  }
  c.globalAlpha = 1;
}
