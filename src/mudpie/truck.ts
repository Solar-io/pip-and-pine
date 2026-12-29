// Monster trucks, built up in slices from the ground so that one set of drawings can turn,
// tip, lean and sit down on its springs in any direction.
import { type Brush, LIFT, darker, disc, key, lighter, sheet } from './ink';

export interface Kit {
  paint: string;
  trim: string;
  hub: string;
  crest: 'lamps' | 'stacks' | 'ears' | 'rounds';
  number: string;
}
/** In the order of `drivers`. Yours is the only bright yellow thing on any circuit. */
export const kits: Kit[] = [
  { paint: '#ffc21a', trim: '#fff6dc', hub: '#fff6dc', crest: 'lamps', number: '1' },
  { paint: '#cf3a2c', trim: '#f6d9bd', hub: '#e9a58c', crest: 'stacks', number: '4' },
  { paint: '#2f73b8', trim: '#dcecf0', hub: '#9cc6de', crest: 'ears', number: '7' },
  { paint: '#7a4487', trim: '#ecd9e6', hub: '#c39bcb', crest: 'rounds', number: '9' },
];
const LONG = 6.4,
  BROAD = 3.4; // one slice, metres
const TYRE = 0.98; // wheel radius
const TREAD = 0.94;
const AXLE = { front: 1.55, rear: -1.62, out: 1.34 };
const TOP = 3.5;

interface Slice {
  h: number;
  body: HTMLCanvasElement | null;
  mud: HTMLCanvasElement | null;
}
export interface Rig {
  kit: Kit;
  slices: Slice[];
  wheels: { h: number; phases: HTMLCanvasElement[] }[];
  shadow: HTMLCanvasElement;
}
function plate(c: Brush, x: number, y: number, w: number, h: number, r: number, ink: string) {
  c.fillStyle = ink;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}
/** The truck cut through at height h, nose to the right. False where there is nothing. */
function cut(c: Brush, h: number, thick: number, kit: Kit): boolean {
  const { paint, trim } = kit;
  const caps = (level: number) => h + thick > level; // near enough the top to be seen from above
  let any = false;
  const put = (...a: [number, number, number, number, number, string]) => {
    plate(c, ...a);
    any = true;
  };
  if (h >= 0.7 && h < 1.2) {
    put(-2.35, -0.62, 4.7, 1.24, 0.2, '#38282a');
    for (const x of [AXLE.front, AXLE.rear]) put(x - 0.16, -1.3, 0.32, 2.6, 0.1, '#5a4744');
  }
  if (h >= 0.95 && h < 1.5) {
    put(2.35, -1.05, 0.42, 2.1, 0.2, h > 1.3 ? '#efe4cf' : '#a99a88');
    put(-2.85, -0.95, 0.3, 1.9, 0.12, '#8d7c70');
  }
  if (h >= 1.15 && h <= 2.05) {
    const low = Math.max(0, 1.85 - h) / 0.7;
    const band = h > 1.42 && h < 1.62;
    put(-2.65, -1.26, 5.15, 2.52, 0.46, band ? trim : darker(paint, 0.12 + low * 0.34));
    if (h > 1.6 && h < 1.86) {
      for (const y of [-1.06, 0.62]) put(2.18, y, 0.34, 0.44, 0.1, '#fff4c4');
      for (const y of [-1.06, 0.7]) put(-2.67, y, 0.2, 0.36, 0.06, '#ff6a4a');
    }
    if (caps(1.96)) {
      put(-2.65, -1.26, 5.15, 2.52, 0.46, paint);
      plate(c, 0.72, -1.1, 1.62, 2.2, 0.34, lighter(paint, 0.24));
      plate(c, 0.72, -0.42, 1.74, 0.26, 0.05, trim);
      plate(c, 0.72, 0.16, 1.74, 0.26, 0.05, trim);
      plate(c, -2.44, -1.02, 1.44, 2.04, 0.2, '#3a2826');
      for (let i = 0; i < 4; i++) plate(c, -2.3 + i * 0.36, -0.94, 0.1, 1.88, 0.04, '#5b4038');
    }
  }
  if (h > 2 && h < 2.3) put(1.25, -0.34, 0.66, 0.68, 0.14, h > 2.18 ? '#38282a' : darker(paint, 0.2));
  if (h > 2 && h < 2.84) {
    const t = (h - 2) / 0.84;
    const nose = 0.98 - t * 0.46,
      tail = -1.02 + t * 0.14,
      side = 1.14 - t * 0.14;
    put(tail, -side, nose - tail, side * 2, 0.24, darker(paint, 0.18));
    if (t > 0.1 && t < 0.92) {
      plate(c, nose - 0.3, -side + 0.16, 0.32, side * 2 - 0.32, 0.08, t > 0.5 ? '#86b7bd' : '#4d7f8c');
      plate(c, tail + 0.24, -side - 0.02, nose - tail - 0.7, side * 2 + 0.04, 0.05, t > 0.55 ? '#5d8f99' : '#2f5360');
      plate(c, tail - 0.02, -side + 0.3, 0.14, side * 2 - 0.6, 0.04, '#2f5360');
      plate(c, tail + 0.14, -side + 0.06, nose - tail - 0.5, side * 2 - 0.12, 0.05, darker(paint, 0.18));
    }
  }
  if (h >= 2.8 && h < 3.02) {
    put(-0.92, -1.02, 1.46, 2.04, 0.3, caps(2.94) ? lighter(paint, 0.3) : darker(paint, 0.08));
    if (caps(2.9)) {
      plate(c, -0.9, -0.42, 1.42, 0.26, 0.04, trim);
      plate(c, -0.9, 0.16, 1.42, 0.26, 0.04, trim);
      disc(c, -0.24, 0, 0.5, '#fff9e8');
      c.save();
      c.translate(-0.24, 0);
      c.rotate(-Math.PI / 2);
      c.scale(0.01, 0.01);
      c.fillStyle = key;
      c.font = 'bold 84px Georgia, serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(kit.number, 0, 5);
      c.restore();
    }
  }
  // A roll hoop behind the cab, and whatever the driver has bolted on top.
  if (h > 2 && h < 2.92) for (const y of [-1.02, 0.82]) put(-1.42, y, 0.2, 0.2, 0.1, h > 2.7 ? '#efe4cf' : '#7d6c62');
  if (h >= 2.78 && h < 2.96) put(-1.42, -1.02, 0.2, 2.04, 0.1, '#efe4cf');
  if (kit.crest === 'lamps' && h > 3 && h < 3.36) {
    put(0.16, -0.96, 0.3, 1.92, 0.1, '#4a3634');
    for (let i = 0; i < 4; i++) disc(c, 0.4, -0.72 + i * 0.48, 0.19, '#fffbe0');
  }
  if (kit.crest === 'stacks' && h > 2 && h < 3.42)
    for (const y of [-0.92, 0.92]) {
      disc(c, -1.86, y, 0.23, h > 3.26 ? '#40302e' : h > 2.8 ? '#f2e6d2' : '#a4958a');
      any = true;
    }
  if ((kit.crest === 'ears' || kit.crest === 'rounds') && h > 3) {
    const t = (h - 3) / 0.5;
    const r = kit.crest === 'ears' ? 0.26 - t * 0.08 : Math.sqrt(Math.max(0, 1 - t * t)) * 0.36;
    if (t < 1 && r > 0)
      for (const y of [-0.62, 0.62]) {
        disc(c, -0.24 - (kit.crest === 'ears' ? t * 0.5 : 0), y, r, t > 0.7 ? lighter(paint, 0.5) : paint);
        any = true;
      }
  }
  return any;
}
function splashes(c: Brush, h: number) {
  c.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 26; i++) {
    const a = Math.sin(i * 12.9898 + h * 3) * 43758.5453,
      b = Math.sin(i * 78.233 + 4) * 12543.853;
    const x = (a - Math.floor(a) - 0.5) * 5.6,
      y = (b - Math.floor(b) - 0.5) * 2.7;
    const rim = Math.max(Math.abs(x) / 2.7, Math.abs(y) / 1.3);
    disc(c, x, y, (h < 1.8 ? 0.5 : 0.1 + rim * 0.26) * (0.6 + (i % 5) * 0.14), i % 3 ? '#4d3020' : '#6b4630');
  }
  c.globalCompositeOperation = 'source-over';
}

const rigs = new Map<string, Rig>();
/** `scale` is device pixels to the metre. */
export function rig(kit: Kit, scale: number): Rig {
  scale = Math.min(64, Math.max(4, Math.round(scale * 2) / 2));
  const id = kit.paint + scale;
  const found = rigs.get(id);
  if (found) return found;
  if (rigs.size > 11) rigs.clear();
  const count = Math.max(12, Math.min(64, Math.ceil((TOP * LIFT * scale) / 1.7)));
  const thick = TOP / count;
  const cell = (w: number, h: number): [HTMLCanvasElement, Brush] => {
    const [canvas, c] = sheet(w * scale, h * scale);
    c.setTransform(canvas.width / w, 0, 0, canvas.height / h, canvas.width / 2, canvas.height / 2);
    return [canvas, c];
  };
  const slices: Slice[] = [];
  const wheels: Rig['wheels'] = [];
  for (let i = 0; i < count; i++) {
    const h = i * thick;
    const [body, c] = cell(LONG, BROAD);
    const some = cut(c, h, thick, kit);
    let mud: HTMLCanvasElement | null = null;
    if (some && scale < 34 && h > 1 && h < 3.05) {
      const [canvas, m] = cell(LONG, BROAD);
      m.save();
      cut(m, h, thick, kit);
      splashes(m, h);
      m.restore();
      mud = canvas;
    }
    if (some) slices.push({ h, body, mud });
    if (h < TYRE * 2) {
      const half = Math.sqrt(Math.max(0.02, TYRE * TYRE - (h - TYRE) ** 2));
      const phases = [0, 1, 2].map((phase) => {
        const [canvas, w] = cell(2.2, 1.3);
        const tone = h > TYRE * 1.5 ? '#4b3f40' : h > TYRE ? '#352a2c' : '#261c1f';
        plate(w, -half, -TREAD / 2, half * 2, TREAD, 0.12, tone);
        w.fillStyle = h > TYRE ? '#6f6060' : '#403335';
        for (let x = -1.2; x < 1.2; x += 0.45) {
          const at = x + (phase * 0.45) / 3;
          if (Math.abs(at) < half - 0.08) for (const y of [-TREAD / 2, 0.06]) w.fillRect(at, y, 0.17, TREAD / 2 - 0.06);
        }
        const rim = 0.5 ** 2 - (h - TYRE) ** 2;
        if (rim > 0) for (const y of [-TREAD / 2 - 0.03, TREAD / 2 - 0.11]) plate(w, -Math.sqrt(rim), y, Math.sqrt(rim) * 2, 0.14, 0.03, h > TYRE ? kit.hub : darker(kit.hub, 0.22));
        return canvas;
      });
      wheels.push({ h, phases });
    }
  }
  const [shadow, s] = cell(7.6, 5.4);
  // Soft edges without the blur filter, which phones lack.
  for (let i = 0; i < 12; i++) {
    const grow = 0.62 - i * 0.075;
    plate(s, -2.7 - grow, -1.75 - grow, 5.4 + grow * 2, 3.5 + grow * 2, 0.7 + grow, 'rgba(33,14,20,0.078)');
  }
  const made = { kit, slices, wheels, shadow };
  rigs.set(id, made);
  return made;
}

export interface Pose {
  x: number; // where it stands on the glass, CSS pixels
  y: number;
  up: number; // metres off the ground it casts its shadow on
  angle: number; // on the glass
  steer: number;
  pitch: number; // nose up
  roll: number; // right side up
  sag: number; // springs: metres the body has sunk
  droop: number; // wheels hanging, metres
  phase: number; // how far the wheels have turned
  grime: number; // 0 clean to 1 caked
}
export const stood: Pose = { x: 0, y: 0, up: 0, angle: 0, steer: 0, pitch: 0, roll: 0, sag: 0, droop: 0, phase: 0, grime: 0 };

/** The light is up and to the left, so a truck in the air leaves its shadow behind to the lower right. */
export function drawShadow(c: Brush, r: Rig, p: Pose, k: number, ratio: number) {
  const far = p.up;
  const cos = Math.cos(p.angle),
    sin = Math.sin(p.angle);
  const size = 1 + far * 0.02;
  c.globalAlpha = Math.max(0.3, 0.95 - far * 0.07);
  c.setTransform(ratio * cos * size, ratio * sin * size, -ratio * sin * size, ratio * cos * size, ratio * (p.x + (0.42 + far * 0.62) * k), ratio * (p.y + (0.3 + far * 0.4) * k));
  c.drawImage(r.shadow, -3.8 * k, -2.7 * k, 7.6 * k, 5.4 * k);
  c.setTransform(ratio, 0, 0, ratio, 0, 0);
  c.globalAlpha = 1;
}
export function drawTruck(c: Brush, r: Rig, p: Pose, k: number, ratio: number) {
  const cos = Math.cos(p.angle),
    sin = Math.sin(p.angle);
  const cp = Math.cos(p.pitch),
    sp = Math.sin(p.pitch),
    cr = Math.cos(p.roll),
    sr = Math.sin(p.roll);
  const R = ratio;
  // A flat slice at height h, tipped by pitch and roll, seen from above and a little in front.
  const lay = (h: number, ox: number, oy: number, turn: number) => {
    const x0 = ox * cp - h * sp,
      y0 = oy * cr - h * sr,
      up = ox * sp + oy * sr + h * cp * cr + p.up;
    const ct = Math.cos(turn),
      st = Math.sin(turn);
    // columns of the plain body transform, then the wheel's own steering
    const ax = cos * cp,
      ay = sin * cp - LIFT * sp,
      bx = -sin * cr,
      by = cos * cr - LIFT * sr;
    c.setTransform(R * (ax * ct + bx * st), R * (ay * ct + by * st), R * (bx * ct - ax * st), R * (by * ct - ay * st), R * (p.x + (cos * x0 - sin * y0) * k), R * (p.y + (sin * x0 + cos * y0 - LIFT * up) * k));
  };
  const turns = Math.floor((((p.phase / 0.15) % 3) + 3) % 3);
  const corners = [
    [AXLE.front, -AXLE.out, p.steer * 0.5],
    [AXLE.front, AXLE.out, p.steer * 0.5],
    [AXLE.rear, -AXLE.out, 0],
    [AXLE.rear, AXLE.out, 0],
  ];
  for (const w of r.wheels)
    for (const [x, y, turn] of corners) {
      lay(w.h - p.droop, x, y, turn);
      c.drawImage(w.phases[turns], -1.1 * k, -0.65 * k, 2.2 * k, 1.3 * k);
    }
  for (const slice of r.slices) {
    lay(slice.h - p.sag, 0, 0, 0);
    c.drawImage(slice.body!, (-LONG / 2) * k, (-BROAD / 2) * k, LONG * k, BROAD * k);
    if (slice.mud && p.grime > 0.06) {
      c.globalAlpha = Math.min(0.85, p.grime);
      c.drawImage(slice.mud, (-LONG / 2) * k, (-BROAD / 2) * k, LONG * k, BROAD * k);
      c.globalAlpha = 1;
    }
  }
  c.setTransform(R, 0, 0, R, 0, 0);
}
