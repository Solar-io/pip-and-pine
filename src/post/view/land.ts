// The mountain as painted: terraces, trail squares, trees, the post office and the depot deck.
// Nothing here moves; scene.ts repaints it only when the light changes.
import { type Brush, cut, glow, grain, line, oval, poly } from '../../runner/ink';
import type { Spot } from '../types';
import { corner, DEPOT, SAFE, SIZE, SUMMIT } from './ground';
import { figureInk, type Light, shading } from './light';
import { ways } from './ways';

export type Tone = (ink: string) => string;
export interface Frame {
  left: number; // room beside the trail, in hundredths of a square
  right: number;
  px: number; // screen pixels in one hundredth, so small boards get larger figures
}
export interface Trail {
  ladders: ReadonlyMap<Spot, Spot>;
  chutes: ReadonlyMap<Spot, Spot>;
}

// Bottom to top: meadow, pine forest, rock, snow.
const ZONES = [
  { face: ['#d6e47f', '#c2d66b'], fringe: '#8fb044', side: '#a06f45', gap: '#7c9c3c', bank: '#9cbb50' },
  { face: ['#9ccb8c', '#86b979'], fringe: '#4c8a5b', side: '#6f4c3a', gap: '#2f6650', bank: '#3c7a5b' },
  { face: ['#f0d8b3', '#e2c49b'], fringe: '#c79f74', side: '#90684f', gap: '#80604c', bank: '#b8916d' },
  { face: ['#ffffff', '#e8f3f6'], fringe: '#ffffff', side: '#84a9c0', gap: '#a3c2d1', bank: '#dfebf0' },
];
const SAFE_FACE = ['#ffefbd', '#ffe39c'];

const FIR = 'M0-100L-9-80-5-81-17-60-10-62-25-38-16-40-33-12-20-15-36 5-6 1V14H6V1L36 5 20-15 33-12 16-40 25-38 10-62 17-60 5-81 9-80Z';
const FIR_LIT = 'M0-100L-9-80-5-81-17-60-10-62-25-38-16-40-33-12-20-15-36 5-12 1-3-28-9-30-1-58-5-59Z';
const FIR_SNOW = 'M0-100L-9-80-4-84 1-78 5-84 9-80ZM-17-60L-8-68-2-60 5-67 10-62 17-60 9-73H-9ZM-25-38L-15-48-6-39 3-47 12-41 25-38 14-54H-14ZM-33-12L-22-25-12-15 0-24 12-16 33-12 20-31H-20Z';
export function fir(c: Brush, l: Tone, x: number, y: number, tall: number, dark = '#1f5c4a', lit = '#3f8a5f', snow = false) {
  c.save();
  c.translate(x, y);
  c.scale(tall / 100, tall / 100);
  cut(c, l(dark), FIR);
  cut(c, l(lit), FIR_LIT);
  if (snow) cut(c, l('#fbffff'), FIR_SNOW);
  c.restore();
}
function rock(c: Brush, l: Tone, x: number, y: number, w: number, ink = '#a98468', lit = '#d8b690') {
  c.save();
  c.translate(x, y);
  c.scale(w / 100, w / 100);
  cut(c, l(ink), 'M-50 6L-42-22-18-44 14-48 40-28 50 6Z');
  cut(c, l(lit), 'M-42-22L-18-44 14-48 4-30-20-20-30 0-46 0Z');
  c.restore();
}
function round(c: Brush, ink: string, x: number, y: number, w: number, h: number, r: number) {
  c.fillStyle = ink;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}

// ---------- the mountain behind the trail ----------
const reach = (y: number) => Math.min(1.15, 0.1 + 0.95 * Math.max(0, (y + 30) / (SIZE - 80)) ** 0.85);
function flank(c: Brush, l: Tone, f: Frame) {
  // On a phone the mountain fills the narrow edge. With room, it falls away and the valley shows.
  const edge = (y: number, side: number) => {
    const room = side < 0 ? f.left : f.right;
    const out = room < 70 ? room + 6 : room * reach(y) + 13 * (grain(Math.round(y / 34) * side) - 0.5);
    return side < 0 ? -out : SIZE + out;
  };
  const tops = [-14, 196, 396, 596];
  tops.forEach((top, i) => {
    const zone = ZONES[3 - i];
    c.fillStyle = l(zone.bank);
    c.beginPath();
    // Each lower band covers the edge of the one above it.
    const low = SIZE + DEPOT + 60;
    for (let y = top; y <= low; y += 10) c.lineTo(edge(y, -1) - i * 2, y);
    for (let y = low; y >= top; y -= 10) c.lineTo(edge(y, 1) + i * 2, y);
    for (let k = 26; k >= 0; k--) {
      const x = edge(top, -1) + ((edge(top, 1) - edge(top, -1)) * k) / 26;
      c.lineTo(x, top + (k % 2 ? -10 : 9) * (0.6 + grain(k + i * 40)));
    }
    c.fill();
    for (const side of [-1, 1]) {
      const room = side < 0 ? f.left : f.right;
      if (room < 70) continue;
      // Facets in the exposed rock, snow and turf.
      const [lit, shade] = [['#ffffff', '#b9d2df'], ['#dcb68e', '#8f694f'], ['#4f9068', '#2a6049'], ['#b9d26a', '#7ea043']][i];
      for (let n = 0; n < 7; n++) {
        const y = top + 26 + n * 26;
        const out = Math.abs(edge(y, side) - (side < 0 ? 0 : SIZE));
        const x = (side < 0 ? 0 : SIZE) + side * out * (0.35 + 0.55 * grain(n + i * 9 + side));
        const w = 16 + 34 * grain(n * 3 + i);
        poly(c, l(n % 2 ? lit : shade), x, y, x + w * 0.7, y + 9, x + w * 0.4, y + 26, x - w * 0.5, y + 17);
      }
    }
  });
}

/** Waterfall, woods and buildings beside the trail, where the screen leaves room for them. */
function country(c: Brush, l: Tone, light: Light, f: Frame) {
  const lamp = light.lamp > 0.2;
  const glass = lamp ? '#ffd873' : l('#8fd0d6');
  if (f.right >= 110) {
    const at = (u: number) => SIZE + f.right * u;
    const w = Math.min(34, f.right * 0.16);
    // Meltwater drops from the rock, through the pines, into a tarn.
    cut2(c, l('#7fc7d9'), [at(0.2), 246, at(0.3), 240, at(0.36), 330, at(0.31), 420, at(0.45), 520, at(0.42), 650, at(0.42) - w, 650, at(0.36), 530, at(0.2), 430, at(0.25), 330]);
    cut2(c, l('#e9fbf9'), [at(0.23), 246, at(0.27), 243, at(0.31), 330, at(0.26), 424, at(0.4), 524, at(0.385), 650, at(0.36), 650, at(0.375), 530, at(0.225), 428, at(0.28), 330]);
    oval(c, l('#5f8a3e'), at(0.47), 706, f.right * 0.44, 38);
    oval(c, l('#4f9fb8'), at(0.47), 702, f.right * 0.39, 31);
    oval(c, l('#7cc6d4'), at(0.43), 696, f.right * 0.3, 20);
    for (const [u, y, s] of [[0.13, 660, 1], [0.8, 735, 0.8]] as const) rock(c, l, at(u), y, 30 * s, '#8b9a86', '#c9d3bd');
  }
  for (const side of [-1, 1]) {
    const room = side < 0 ? f.left : f.right;
    if (room < 70) continue;
    const at = (u: number) => (side < 0 ? 0 : SIZE) + side * room * u;
    const size = Math.min(1.35, room / 150);
    for (let i = 0; i < 7; i++) {
      const y = 60 + i * 24;
      fir(c, l, at(0.1 + 0.16 * grain(i + side * 3) + i * 0.02), y, (34 + 24 * grain(i * 7 + side)) * size, '#3c6f74', '#6ea29a', true);
    }
    for (let i = 0; i < 5; i++) {
      const y = 250 + i * 32;
      if (side < 0 || i % 2) rock(c, l, at(0.12 + 0.34 * grain(i * 5 + side)), y, (28 + 26 * grain(i + 2)) * size);
      else fir(c, l, at(0.08 + 0.05 * i), y, 44 * size, '#5e7850', '#8aa060');
    }
    // The pines crowd forward: far trees first.
    for (let i = 0; i < 17; i++) {
      const y = 424 + i * 11;
      const u = 0.06 + ((i * 0.37) % 0.86) * reach(y);
      if (side > 0 && u > 0.22 && u < 0.5) continue; // keep the falls in view
      fir(c, l, at(u), y + 22, (62 + 40 * grain(i * 11 + side)) * size, i % 3 ? '#1b5646' : '#174a42', i % 2 ? '#3c885d' : '#2f7a58');
    }
    for (let i = 0; i < 16; i++) {
      const y = 630 + 170 * grain(i * 13 + side);
      const x = at(0.06 + 0.92 * grain(i * 5 + side * 2));
      if (side > 0 && y < 748) continue;
      bloom(c, l, x, y, i, 0.8);
    }
  }
  if (f.left >= 110) {
    lookout(c, l, light, -f.left * 0.42, 392, Math.min(1.15, f.left / 170));
    house(c, l, glass, -f.left * 0.5, 748, Math.min(1.5, f.left / 118));
  }
}
function cut2(c: Brush, ink: string, points: number[]) {
  c.fillStyle = ink;
  c.beginPath();
  c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.fill();
}
/** The stationmaster's cottage. Its chimney top is at (24, -78) times the scale. */
function house(c: Brush, l: Tone, glass: string, x: number, y: number, s: number) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  oval(c, l('#7ea043'), 0, 0, 58, 9);
  cut(c, l('#6d3a2d'), 'M18-80H31V-46H18Z');
  cut(c, l('#fff0cf'), 'M-36 0V-36L0-62 36-36V0Z');
  cut(c, l('#e3c999'), 'M4 0V-59L36-36V0Z');
  cut(c, l('#8f3b2b'), 'M-46-32L0-70 46-32 39-25 0-56-39-25Z');
  cut(c, l('#c4553a'), 'M-46-32L0-70 6-65-41-26Z');
  for (const at of [-23, 14]) {
    cut(c, l('#5b3527'), `M${at - 2}-31H${at + 14}V-14H${at - 2}Z`);
    c.fillStyle = glass;
    c.fillRect(at, -29, 12, 13);
    line(c, l('#5b3527'), 1.8, at + 6, -29, at + 6, -16);
  }
  cut(c, l('#5b3527'), 'M-7 0V-20Q0-29 7-20V0Z');
  c.restore();
}
/** A fire lookout on stilts. */
function lookout(c: Brush, l: Tone, light: Light, x: number, y: number, s: number) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  cut(c, l('#5b3a2c'), 'M-24 0L-17-62H-11L-17 0ZM24 0L17-62H11L17 0ZM-20-8L16-54 19-50-17-4ZM20-8L-16-54-19-50 17-4Z');
  cut(c, l('#7c4b32'), 'M-34-62H34V-55H-34Z');
  cut(c, l('#f4cf92'), 'M-24-92H24V-62H-24Z');
  for (const at of [-17, -4, 9]) {
    c.fillStyle = light.lamp > 0.2 ? '#ffd873' : l('#8fd0d6');
    c.fillRect(at, -86, 9, 14);
  }
  line(c, l('#5b3a2c'), 2, -33, -72, 33, -72);
  for (let i = -33; i <= 33; i += 11) line(c, l('#5b3a2c'), 2, i, -72, i, -60);
  cut(c, l('#9a3f2c'), 'M-34-90L0-114 34-90Z');
  cut(c, l('#d2603f'), 'M-34-90L0-114 3-111-22-90Z');
  c.restore();
}

// ---------- small things that grow on the squares ----------
function bloom(c: Brush, l: Tone, x: number, y: number, seed: number, s = 1) {
  const [petal, eye] = [['#ffffff', '#ffc53d'], ['#ee5f45', '#7c2a24'], ['#ffd84f', '#d1742a'], ['#f7a5a0', '#fff3c9']][Math.floor(grain(seed) * 4)];
  line(c, l('#5c8a37'), 2.6 * s, x, y, x + 1.5 * s, y - 13 * s);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + seed;
    oval(c, l(petal), x + 1.5 * s + Math.cos(a) * 4.4 * s, y - 16 * s + Math.sin(a) * 4.4 * s, 3.5 * s);
  }
  oval(c, l(eye), x + 1.5 * s, y - 16 * s, 3 * s);
}
function growth(c: Brush, l: Tone, zone: number, x: number, y: number, seed: number) {
  const pick = Math.floor(grain(seed * 3) * 4);
  if (zone === 0) {
    if (pick === 3) for (const d of [-5, 0, 5]) line(c, l('#86a83f'), 2.6, x + d * 0.5, y, x + d * 1.4, y - 11);
    else {
      bloom(c, l, x, y, seed);
      if (pick) bloom(c, l, x - 13, y + 5, seed + 9, 0.8);
    }
  } else if (zone === 1) {
    if (pick === 0) {
      cut2(c, l('#fff0d2'), [x - 3.5, y, x - 2.5, y - 9, x + 2.5, y - 9, x + 3.5, y]);
      c.fillStyle = l('#d9492f');
      c.beginPath();
      c.ellipse(x, y - 9, 10, 9, 0, Math.PI, 0);
      c.fill();
      oval(c, l('#fff3dc'), x - 4, y - 12, 2);
      oval(c, l('#fff3dc'), x + 3.5, y - 13.5, 1.8);
    } else fir(c, l, x, y, 30 + 12 * grain(seed), '#2f7355', '#5ba46d');
  } else if (zone === 2) {
    rock(c, l, x, y, 22 + 10 * grain(seed), '#b08a68', '#fbe6c4');
    if (pick > 1) rock(c, l, x - 14, y + 4, 13, '#a07a5b', '#e8cda3');
  } else if (pick === 0) {
    oval(c, l('#b4cedd'), x + 2, y + 1, 13, 4.5);
    oval(c, l('#8fb4c8'), x, y - 6, 10.2);
    oval(c, l('#8fb4c8'), x, y - 18, 7.6);
    oval(c, l('#ffffff'), x, y - 6, 8.6);
    oval(c, l('#ffffff'), x, y - 18, 6);
    line(c, l('#ee7f36'), 2.6, x, y - 18, x + 7, y - 17);
    oval(c, l('#2a2233'), x - 2.2, y - 20, 1.1);
    oval(c, l('#2a2233'), x + 2.2, y - 20, 1.1);
    line(c, l('#d9492f'), 3, x - 5, y - 12.4, x + 5, y - 12.4);
  } else fir(c, l, x, y, 28 + 12 * grain(seed), '#457a7c', '#7fb0a8', true);
}

// ---------- the trail ----------
function terrace(c: Brush, l: Tone, f: Frame, row: number) {
  const zone = ZONES[row >> 1];
  const y = (7 - row) * 100;
  round(c, l(zone.gap), -9, y + 1, SIZE + 18, 99, 15);
  if (row === 7) return;
  // The bend up to the next row: a short flight of steps at the end of this one.
  const side = row % 2 ? -1 : 1;
  const out = Math.min(27, (side < 0 ? f.left : f.right) - 3);
  const x = side < 0 ? 0 : SIZE;
  c.save();
  c.translate(x, y);
  c.scale(side, 1);
  const bend = (grow: number) => {
    c.beginPath();
    c.moveTo(-14, 84 + grow);
    c.lineTo(out - 12, 84 + grow);
    c.quadraticCurveTo(out + grow, 80, out + grow, 58);
    c.lineTo(out + grow, -58);
    c.quadraticCurveTo(out + grow, -80, out - 12, -82 - grow);
    c.lineTo(-14, -82 - grow);
    c.fill();
  };
  c.fillStyle = l(zone.gap);
  bend(4);
  c.fillStyle = l('#e8c78f');
  bend(-1);
  for (let k = 0; k < 7; k++) {
    c.fillStyle = l(k % 2 ? '#c99a5e' : '#d9ae72');
    c.fillRect(1, 44 - k * 15, out - 4, 9);
  }
  c.restore();
}
function fringe(c: Brush, x: number, y: number, seed: number, deep: number, sharp: boolean) {
  // Turf, moss or snow hanging over the front edge of a square.
  c.beginPath();
  c.moveTo(x + 4, y - 8);
  c.lineTo(x + 4, y);
  for (let i = 0; i < 8; i++) {
    const a = x + 4 + i * 11.5;
    const drop = deep * (0.35 + 0.65 * grain(seed + i));
    if (sharp) {
      c.lineTo(a + 5.7, y + drop);
      c.lineTo(a + 11.5, y);
    } else c.quadraticCurveTo(a + 5.7, y + drop * 1.7, a + 11.5, y);
  }
  c.lineTo(x + 96, y - 8);
  c.fill();
}
function square(c: Brush, l: Tone, spot: Spot, busy: boolean) {
  const { x, y } = corner(spot);
  const row = 7 - y / 100;
  const zone = row >> 1;
  const { face, side, fringe: turf } = ZONES[zone];
  const safe = spot >= SAFE;
  const shade = (x / 100 + row) % 2;
  round(c, l(side), x + 3, y + 40, 94, 57, 11);
  c.fillStyle = '#00000022';
  c.fillRect(x + 6, y + 92, 88, 3);
  c.fillStyle = l(safe ? '#e9b64c' : turf);
  fringe(c, x, y + 84, spot * 17, zone === 2 ? 5 : 10, zone < 2);
  round(c, l((safe ? SAFE_FACE : face)[shade]), x + 3, y + 4, 94, 82, 11);
  c.save();
  c.globalAlpha = 0.55;
  round(c, l(safe ? '#fffaf0' : zone === 3 ? '#ffffff' : zone === 2 ? '#fff0d6' : '#ecf4b4'), x + 9, y + 7, 82, 4, 2);
  c.restore();
  // Tracks show which way the trail runs.
  c.fillStyle = l(zone === 3 ? '#a8c6d6' : turf);
  c.globalAlpha = safe ? 0 : zone === 3 ? 0.8 : 0.5;
  const way = row % 2 ? -1 : 1;
  for (const [px, py] of [[-15, 5], [6, -7]]) {
    const at = x + 57 + way * px;
    c.beginPath();
    c.ellipse(at, y + 47 + py, 4.8, 4, 0, 0, 7);
    for (const d of [-5, 0, 5]) c.ellipse(at + way * 7.4 - way * Math.abs(d) * 0.35, y + 47 + py + d, 2, 1.7, 0, 0, 7);
    c.fill();
  }
  c.globalAlpha = 1;
  if (!busy && !safe && spot > 1 && grain(spot * 7) > 0.42) growth(c, l, zone, x + 82, y + 26, spot);
}
function figures(c: Brush, l: Tone, f: Frame, spot: Spot) {
  const { x, y } = corner(spot);
  const row = 7 - y / 100;
  // One choice of ink for the whole row, so neighbors never differ.
  const [ink, edge] = figureInk(l((spot >= SAFE ? SAFE_FACE : ZONES[row >> 1].face)[1]));
  c.font = `800 ${Math.max(25, 11.5 / f.px)}px system-ui, sans-serif`;
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  c.lineJoin = 'round';
  c.lineWidth = 7;
  c.strokeStyle = edge;
  c.strokeText(String(spot), x + 9, y + 79);
  c.fillStyle = ink;
  c.fillText(String(spot), x + 9, y + 79);
}

// ---------- the two ends ----------
/** Stands on square 64 with its feet at (0, 0). */
export function office(c: Brush, l: Tone, light: Light) {
  const lit = light.lamp > 0.15;
  cut(c, l('#7a4634'), 'M20-128H35V-88H20Z');
  cut(c, l('#fbffff'), 'M17-131H38V-124H17Z');
  cut(c, l('#ffe7bd'), 'M-42 0V-62L0-104 42-62V0Z');
  cut(c, l('#eec888'), 'M8 0V-96L42-62V0Z');
  cut(c, l('#7b3b2c'), 'M-44 0H-37V-62H-44ZM37 0H44V-62H37ZM-44-64H44V-57H-44Z');
  cut(c, l('#d9452f'), 'M-40-64L0-104 40-64Z');
  cut(c, l('#8d2b22'), 'M-55-54L0-112 55-54 47-47 0-96-47-47Z');
  cut(c, l('#fbffff'), 'M-58-56Q-52-66-42-72L0-117 42-72Q53-66 58-56 50-52 44-60 38-70 30-68 22-80 12-88L0-102-14-86Q-22-84-28-70-36-72-43-60-50-52-58-56Z');
  // The letter over the door.
  cut(c, l('#fff8e6'), 'M-17-88H17V-66H-17Z');
  c.lineJoin = 'round';
  line(c, l('#8d2b22'), 2.4, -17, -88, 0, -75, 17, -88);
  line(c, l('#8d2b22'), 2.4, -17, -88, 17, -88, 17, -66, -17, -66, -17, -88);
  for (const at of [-32, 17]) {
    cut(c, l('#7b3b2c'), `M${at - 2}-48H${at + 17}V-24H${at - 2}Z`);
    c.fillStyle = lit ? '#ffdb78' : l('#8ed1d8');
    c.fillRect(at, -46, 15, 20);
    line(c, l('#7b3b2c'), 2, at + 7.5, -46, at + 7.5, -26);
    line(c, l('#7b3b2c'), 2, at, -36, at + 15, -36);
    cut(c, l('#fbffff'), `M${at - 4}-24H${at + 19}V-20H${at - 4}Z`);
  }
  cut(c, l('#7b3b2c'), 'M-13 0V-34Q0-50 13-34V0Z');
  c.fillStyle = lit ? '#ffcf66' : l('#b8573c');
  c.fillRect(-9, -31, 18, 31);
  oval(c, l('#4a2a22'), 5, -15, 2);
}
function finish(c: Brush, l: Tone, f: Frame) {
  // Pennants over the safe squares, from the sign to the post office door.
  const from = 596;
  const to = 104;
  const sag = (x: number) => -30 + 64 * ((x - to) / (from - to)) * (1 - (x - to) / (from - to));
  line(c, l('#6d4a37'), 5, from, 6, from, -40);
  c.beginPath();
  for (let x = to; x <= from; x += 12) c.lineTo(x, sag(x));
  c.lineWidth = 2.4;
  c.strokeStyle = l('#5b3a2c');
  c.stroke();
  const colors = ['#d9452f', '#ffce4a', '#2f7fb8', '#fff8e6'];
  for (let i = 0; i < 16; i++) {
    const x = to + 14 + i * 30;
    if (x > from - 16) break;
    poly(c, l(colors[i % 4]), x - 9, sag(x - 9), x + 9, sag(x + 9), x, sag(x) + 20);
  }
  const size = Math.max(25, 11.5 / f.px);
  c.font = `800 ${size}px system-ui, sans-serif`;
  const wide = c.measureText('Safe').width + 44;
  const [x, y, tall] = [from - wide / 2 + 14, -58, size + 13];
  c.lineJoin = 'round';
  poly(c, l('#4a2f24'), x - 19, y + tall / 2, x + 3, y - 4, x + wide + 3, y - 4, x + wide + 3, y + tall + 4, x + 3, y + tall + 4);
  poly(c, l('#ffce4a'), x - 13, y + tall / 2, x + 5, y, x + wide, y, x + wide, y + tall, x + 5, y + tall);
  c.fillStyle = figureInk(l('#ffce4a'), 0.2)[0];
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.fillText('Safe', x + 22, y + tall / 2 + 1.5);
}
function deck(c: Brush, l: Tone, f: Frame) {
  const [x0, x1, y0] = [-f.left - 4, SIZE + f.right + 4, SIZE + 8];
  c.fillStyle = l('#6d4a37');
  c.fillRect(x0, y0, x1 - x0, DEPOT);
  for (let i = 0; i * 26 < DEPOT; i++) {
    c.fillStyle = l(i % 2 ? '#c48d58' : '#d29d66');
    c.fillRect(x0, y0 + 6 + i * 26, x1 - x0, 23.5);
    for (let k = 0; k < 9; k++) {
      const x = x0 + (x1 - x0) * grain(i * 9 + k);
      c.fillStyle = l('#8a5c3a');
      c.fillRect(x, y0 + 6 + i * 26, 2.4, 23.5);
      oval(c, l('#7a4f33'), x + 6, y0 + 12 + i * 26, 1.6);
    }
  }
  c.fillStyle = l('#efc288');
  c.fillRect(x0, y0 + 5, x1 - x0, 3.4);
}

/** Lamps, lit from sunset on. Kept apart from the paint so their light adds up. */
export function lamps(f: Frame): { x: number; y: number; r: number }[] {
  const out = [{ x: 50, y: 40, r: 150 }];
  for (let row = 0; row < 7; row++) out.push({ x: row % 2 ? 4 : SIZE - 4, y: (7 - row) * 100 - 18, r: 92 });
  if (f.left >= 110) out.push({ x: -f.left * 0.5, y: 720, r: 130 }, { x: -f.left * 0.42, y: 308, r: 90 });
  return out;
}
function lantern(c: Brush, l: Tone, on: boolean, x: number, y: number) {
  line(c, l('#4a2f24'), 5, x, y + 40, x, y - 4);
  cut2(c, l('#3a2a2a'), [x - 9, y - 4, x, y - 14, x + 9, y - 4]);
  c.fillStyle = on ? '#ffdf80' : l('#fff0c0');
  c.fillRect(x - 6.5, y - 4, 13, 14);
  c.fillStyle = l('#3a2a2a');
  c.fillRect(x - 8.5, y + 9, 17, 4);
}

export function paintLand(c: Brush, trail: Trail, light: Light, f: Frame) {
  const l = shading(light);
  const ends = new Set([...trail.ladders, ...trail.chutes].flat());
  flank(c, l, f);
  country(c, l, light, f);
  for (let row = 7; row >= 0; row--) terrace(c, l, f, row);
  for (let spot = SUMMIT; spot > 0; spot--) square(c, l, spot, ends.has(spot));
  // The parts people steer by stay bright when the ground goes dark.
  const bright = shading(light, 0.55);
  ways(c, bright, trail);
  finish(c, bright, f);
  for (let row = 0; row < 7; row++) lantern(c, l, light.lamp > 0.15, row % 2 ? 4 : SIZE - 4, (7 - row) * 100 - 22);
  c.save();
  c.translate(50, 74);
  c.scale(1.06, 1.06);
  office(c, l, light);
  c.restore();
  deck(c, l, f);
  if (light.lamp > 0.02) {
    c.save();
    c.globalCompositeOperation = 'screen';
    c.globalAlpha = light.lamp;
    for (const p of lamps(f)) {
      glow(c, p.x, p.y, p.r, '#ff9d3a90');
      glow(c, p.x, p.y, p.r * 0.36, '#ffe08ac0');
    }
    c.restore();
  }
  for (let spot = 1; spot < SUMMIT; spot++) figures(c, l, f, spot);
}
