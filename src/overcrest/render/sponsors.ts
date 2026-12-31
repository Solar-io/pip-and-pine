// Racing art: every sponsor here is made up, marks and all. Three wraps share one sheet, drawn once:
// a stock car, a formula car and an endurance racer. Clear parts of the sheet show the car's own paint.
import type { V3 } from './math';
import type { P2 } from './coach';
import { PART } from './bodies';

type Pen = CanvasRenderingContext2D;
const W = 2048, H = 3368;
const CREAM = '#fff6e2', NAVY = '#14213d', TOMATO = '#ef4130', SUN = '#ffc928', TEAL = '#0fa39c', LIME = '#d9f23a', CORAL = '#ff5a45', BLUE = '#2b45dc';
const HEAVY = "'Arial Black', 'Avenir Next Heavy', 'Helvetica Neue', Arial, sans-serif", TIGHT = "Impact, 'Arial Narrow Bold', 'Roboto Condensed', sans-serif", SERIF = "Georgia, 'Times New Roman', serif", ROUND = "'Arial Rounded MT Bold', 'Nunito', 'Trebuchet MS', sans-serif";

// ---- The brands ----
interface Brand { name: string; font: string; slant?: number; mark: (c: Pen, r: number, a: string, b: string) => void; under?: string; gap?: number }
const blob = (c: Pen, x: number, y: number, r: number, fill: string) => {
  c.fillStyle = fill;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
};
const shape = (c: Pen, pts: P2[], fill: string) => {
  c.fillStyle = fill;
  c.beginPath();
  for (const p of pts) c.lineTo(...p);
  c.closePath();
  c.fill();
};
const BOLT: P2[] = [[0.18, -0.72], [-0.42, 0.1], [-0.04, 0.1], [-0.2, 0.72], [0.44, -0.14], [0.05, -0.14]];
const BRANDS = {
  fizzwick: { name: 'FIZZWICK', font: `900 100px ${HEAVY}`, slant: -0.18, under: 'SODA', mark: (c, r, a, b) => {
    blob(c, 0, 0, r, a);
    blob(c, -r * 0.24, r * 0.26, r * 0.4, b);
    blob(c, r * 0.34, -r * 0.1, r * 0.25, b);
    blob(c, -r * 0.06, -r * 0.54, r * 0.17, b);
  } },
  quoll: { name: 'QUOLL', font: `900 100px ${HEAVY}`, under: 'BATTERIES', mark: (c, r, a, b) => {
    shape(c, Array.from({ length: 6 }, (_, i): P2 => [Math.sin((i / 6) * 6.283) * r * 1.08, Math.cos((i / 6) * 6.283) * r * 1.08]), a);
    shape(c, BOLT.map(([x, y]): P2 => [x * r, y * r]), b);
  } },
  brindlemoss: { name: 'BRINDLEMOSS', font: `900 100px ${TIGHT}`, under: 'MOTOR OIL', mark: (c, r, a, b) => {
    c.fillStyle = a;
    c.beginPath();
    c.moveTo(0, -r * 1.1);
    c.bezierCurveTo(r * 0.3, -r * 0.5, r * 0.8, -r * 0.1, r * 0.8, r * 0.32);
    c.arc(0, r * 0.32, r * 0.8, 0, Math.PI);
    c.bezierCurveTo(-r * 0.8, -r * 0.1, -r * 0.3, -r * 0.5, 0, -r * 1.1);
    c.fill();
    c.strokeStyle = b;
    c.lineWidth = r * 0.2;
    c.beginPath();
    c.arc(0, r * 0.3, r * 0.42, 0.3, 2.2);
    c.stroke();
  } },
  gripling: { name: 'GRIPLING', font: `900 100px ${TIGHT}`, slant: -0.22, under: 'TYRES', mark: (c, r, a, b) => {
    blob(c, 0, 0, r, a);
    blob(c, 0, 0, r * 0.56, b);
    c.strokeStyle = b;
    c.lineWidth = r * 0.12;
    for (let i = 0; i < 12; i++) {
      const t = (i / 12) * 6.283;
      c.beginPath();
      c.moveTo(Math.cos(t) * r * 0.74, Math.sin(t) * r * 0.74);
      c.lineTo(Math.cos(t + 0.16) * r * 1.02, Math.sin(t + 0.16) * r * 1.02);
      c.stroke();
    }
    blob(c, 0, 0, r * 0.24, a);
  } },
  marrowby: { name: "Marrowby's", font: `italic 900 100px ${SERIF}`, under: 'PIES', mark: (c, r, a, b) => {
    shape(c, [[-r, 0.1 * r], [r, 0.1 * r], [r * 0.72, r * 0.72], [-r * 0.72, r * 0.72]], a);
    c.fillStyle = a;
    c.beginPath();
    c.ellipse(0, r * 0.06, r, r * 0.62, 0, Math.PI, 0);
    c.fill();
    c.strokeStyle = b;
    c.lineWidth = r * 0.13;
    for (const x of [-0.36, 0, 0.36]) {
      c.beginPath();
      c.moveTo(x * r - r * 0.06, -r * 0.1);
      c.lineTo(x * r + r * 0.06, -r * 0.36);
      c.stroke();
    }
  } },
  toffle: { name: 'toffle', font: `900 100px ${ROUND}`, mark: (c, r, a, b) => {
    shape(c, [[-r * 0.4, 0], [-r * 1.1, -r * 0.55], [-r * 1.1, r * 0.55]], a);
    shape(c, [[r * 0.4, 0], [r * 1.1, -r * 0.55], [r * 1.1, r * 0.55]], a);
    blob(c, 0, 0, r * 0.62, a);
    c.strokeStyle = b;
    c.lineWidth = r * 0.14;
    c.beginPath();
    c.arc(0, 0, r * 0.3, 0.6, 5.2);
    c.stroke();
  } },
  humbledrum: { name: 'HUMBLEDRUM', font: `900 100px ${TIGHT}`, mark: (c, r, a, b) => {
    blob(c, 0, 0, r, a);
    blob(c, r * 0.38, -r * 0.16, r * 0.76, b);
    blob(c, r * 0.52, -r * 0.1, r * 0.17, a);
  } },
  wicketdobb: { name: 'WICKETDOBB', font: `900 100px ${HEAVY}`, under: 'TOOLS', mark: (c, r, a, b) => {
    c.fillStyle = a;
    c.fillRect(-r, -r, r * 2, r * 2);
    for (const x of [-0.5, 0, 0.5]) {
      c.fillStyle = b;
      c.fillRect(x * r - r * 0.13, -r * 0.62, r * 0.26, r * 1.24);
    }
    c.fillRect(-r * 0.72, -r * 0.62, r * 1.44, r * 0.2);
  } },
} satisfies Record<string, Brand>;
type Name = keyof typeof BRANDS;

/** A logo `wide` across, its middle at x, y. */
function logo(c: Pen, name: Name, x: number, y: number, wide: number, ink: string, a = ink, b = NAVY, o: { mark?: boolean; under?: boolean; line?: string; tall?: number } = {}) {
  const brand: Brand = BRANDS[name], { mark = true, under = false, line } = o;
  c.save();
  c.font = brand.font;
  c.textBaseline = 'alphabetic';
  c.textAlign = 'left';
  const text = c.measureText(brand.name).width, r = 46, lead = mark ? r * 2.5 : 0, k = Math.min(wide / (text + lead), o.tall ? o.tall / (under ? 118 : 84) : 9);
  c.translate(x, y);
  c.scale(k, k);
  c.translate(-(text + lead) / 2, under ? 14 : 36);
  if (mark) {
    c.save();
    c.translate(r * 1.05, -36);
    if (line) blob(c, 0, 0, r * 1.22, line);
    brand.mark(c, r, a, b);
    c.restore();
  }
  c.save();
  c.translate(lead, 0);
  if (brand.slant) c.transform(1, 0, brand.slant, 1, 0, 0);
  if (line) {
    c.strokeStyle = line;
    c.lineWidth = 20;
    c.lineJoin = 'round';
    c.strokeText(brand.name, 0, 0);
  }
  c.fillStyle = ink;
  c.fillText(brand.name, 0, 0);
  c.restore();
  if (under && brand.under) {
    c.font = `800 34px ${HEAVY}`;
    c.textAlign = 'right';
    c.fillText([...brand.under].join('\u200a'), lead + text, 42);
  }
  c.restore();
}
function digits(c: Pen, s: string, x: number, y: number, tall: number, fill: string, line: string, slant = -0.14) {
  c.save();
  c.translate(x, y);
  c.transform(1, 0, slant, 1, 0, 0);
  c.scale(tall / 74, tall / 74);
  c.font = `900 100px ${HEAVY}`;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.lineJoin = 'round';
  c.fillStyle = '#0003';
  c.fillText(s, 5, 42);
  c.strokeStyle = line;
  c.lineWidth = 17;
  c.strokeText(s, 0, 36);
  c.fillStyle = fill;
  c.fillText(s, 0, 36);
  c.restore();
}

// ---- Where each panel sits on the sheet ----
interface Panel { x: number; y: number; w: number; h: number; u: (p: V3) => number; v: (p: V3) => number }
const place = (q: Panel) => (p: V3): P2 => [(q.x + Math.max(0.002, Math.min(0.998, q.u(p))) * q.w) / W, (q.y + (1 - Math.max(0.004, Math.min(0.996, q.v(p)))) * q.h) / H];
const span = (a: number, b: number) => (v: number) => (v - a) / (b - a);
const long = (tail: number, nose: number, foot: number, top: number, y: number, h: number, side: number, half = 1): Panel => ({ x: 0, y, w: W * half, h, u: (p) => (side > 0 ? span(tail, nose) : span(nose, tail))(p[2]), v: (p) => span(foot, top)(p[1]) });
// Stock car: 5.12 m by 0.8 m at 400 dots a metre, both sides, then the top, the nose and the tail.
const S = { tail: 2.5, nose: -2.62, foot: 0.16, top: 0.96, k: 400 };
const F = { tail: 2.75, nose: -2.95, foot: 0.08, top: 1.0, k: W / 5.7 };
const NIGHT_PAINT = '#ffa80f', E = { tail: 2.6, nose: -2.7, foot: 0.1, top: 0.85, k: W / 5.3 };
const PANELS = {
  nightR: long(E.tail, E.nose, E.foot, E.top, 2368, 290, 1), nightL: long(E.tail, E.nose, E.foot, E.top, 2658, 290, -1),
  nightTop: { x: 0, y: 2948, w: 1536, h: 420, u: (p) => span(E.tail, E.nose)(p[2]), v: (p) => span(1, -1)(p[0]) },
  finR: { x: 1536, y: 2948, w: 512, h: 140, u: (p) => span(2.55, 0.55)(p[2]), v: (p) => span(0.62, 1.16)(p[1]) },
  finL: { x: 1536, y: 3088, w: 512, h: 140, u: (p) => span(0.55, 2.55)(p[2]), v: (p) => span(0.62, 1.16)(p[1]) },
  flap: { x: 1536, y: 3228, w: 512, h: 70, u: (p) => span(-0.9, 0.9)(p[0]), v: (p) => span(1.0, 1.2)(p[1]) },
  flapFront: { x: 1536, y: 3228, w: 512, h: 70, u: (p) => span(0.9, -0.9)(p[0]), v: (p) => Math.min(0.98, Math.max(0.02, span(1.075, 1.215)(p[1]))) },
  nightTail: { x: 1536, y: 3298, w: 512, h: 70, u: (p) => span(-0.6, 0.6)(p[0]), v: (p) => span(0.5, 0.66)(p[1]) },
  stockR: long(S.tail, S.nose, S.foot, S.top, 0, 320, 1), stockL: long(S.tail, S.nose, S.foot, S.top, 320, 320, -1),
  stockTop: { x: 0, y: 640, w: 1536, h: 600, u: (p) => span(S.tail, S.nose)(p[2]), v: (p) => span(1, -1)(p[0]) },
  stockNose: { x: 1536, y: 640, w: 512, h: 200, u: (p) => span(1, -1)(p[0]), v: (p) => span(0.14, 0.92)(p[1]) },
  stockTail: { x: 1536, y: 840, w: 512, h: 200, u: (p) => span(-1, 1)(p[0]), v: (p) => span(0.2, 0.98)(p[1]) },
  blade: { x: 1536, y: 1040, w: 512, h: 80, u: (p) => span(-0.9, 0.9)(p[0]), v: (p) => span(0.93, 1.13)(p[1]) },
  carR: long(F.tail, F.nose, F.foot, F.top, 1240, 330, 1), carL: long(F.tail, F.nose, F.foot, F.top, 1570, 330, -1),
  carTop: { x: 0, y: 1900, w: 1536, h: 300, u: (p) => span(F.tail, F.nose)(p[2]), v: (p) => span(0.56, -0.56)(p[0]) },
  wingBack: { x: 1536, y: 1900, w: 512, h: 150, u: (p) => span(-0.52, 0.52)(p[0]), v: (p) => span(0.79, 1.035)(p[1]) },
  wingTop: { x: 1536, y: 2050, w: 512, h: 150, u: (p) => span(0.52, -0.52)(p[0]), v: (p) => span(0.79, 1.035)(p[1]) },
  plateR: { x: 0, y: 2200, w: 400, h: 168, u: (p) => span(2.8, 2.05)(p[2]), v: (p) => span(0.4, 1.0)(p[1]) },
  plateL: { x: 400, y: 2200, w: 400, h: 168, u: (p) => span(2.05, 2.8)(p[2]), v: (p) => span(0.4, 1.0)(p[1]) },
  front: { x: 800, y: 2200, w: 736, h: 168, u: (p) => span(0.96, -0.96)(p[0]), v: (p) => span(-2.95, -2.15)(p[2]) },
} satisfies Record<string, Panel>;
export type PanelName = keyof typeof PANELS;
export const wrap = (name: PanelName) => ({ color: '#ffffff', part: PART.art, uv: place(PANELS[name]) });
/** Two-faced: each face finds the panel that reads the right way round from its own side. */
export const faced = (pick: (n: V3) => PanelName) => ({ color: '#ffffff', part: PART.art, uv: (p: V3, n: V3) => place(PANELS[pick(n)])(p) });

// ---- The art ----
function stockSide(c: Pen, dir: 1 | -1) {
  // Metres to dots: `to` follows the car, so stripes sweep back on both sides while words stay readable.
  const k = S.k, to = (z: number): number => (dir > 0 ? S.tail - z : z - S.nose) * k, up = (y: number) => (S.top - y) * k;
  const band = (pts: P2[], fill: string) => shape(c, pts.map(([z, y]): P2 => [to(z), up(y)]), fill);
  // A splash: cream first, tomato inside it, sunshine along the edge.
  const wave = (z: number): P2[] => [[2.6, 1], [z - 0.5, 1], [z - 0.12, 0.82], [z - 0.42, 0.72], [z + 0.12, 0.58], [z - 0.16, 0.46], [z + 0.42, 0.34], [z + 0.2, 0.26], [z + 0.62, 0.1], [2.6, 0.1]];
  band(wave(-0.62), CREAM);
  band(wave(-0.42), SUN);
  band(wave(-0.27), TOMATO);
  for (const [z, y, r] of [[-0.95, 0.42, 0.05], [-1.02, 0.6, 0.032], [-0.98, 0.3, 0.026], [-0.86, 0.76, 0.028], [-2.2, 0.7, 0.03], [-2.32, 0.52, 0.05], [-2.12, 0.4, 0.024]]) blob(c, to(z), up(y), r * k, CREAM);
  band([[2.6, 0.27], [-2.7, 0.27], [-2.7, 0.1], [2.6, 0.1]], NAVY);
  digits(c, '64', to(0.05), up(0.595), 0.46 * k, SUN, NAVY);
  // Behind the back wheel: the bubbles over the name, and a second backer under it.
  for (const [dx, dy, r] of [[0, 0, 0.085], [-0.12, 0.03, 0.045], [0.11, -0.05, 0.034]]) blob(c, to(1.98 + dx), up(0.76 + dy), r * k, CREAM);
  logo(c, 'fizzwick', to(1.985), up(0.59), 0.47 * k, CREAM, CREAM, TOMATO, { mark: false });
  logo(c, 'quoll', to(1.985), up(0.455), 0.4 * k, SUN, SUN, NAVY);
  // Small print behind the front wheel.
  const rows: [Name, string, string][] = [['gripling', NAVY, CREAM], ['toffle', TOMATO, CREAM], ['wicketdobb', BLUE, CREAM], ['humbledrum', NAVY, SUN], ['marrowby', TOMATO, CREAM], ['brindlemoss', '#1f6b3a', CREAM]];
  rows.forEach(([name, ground, ink], i) => {
    const x = to(-0.89 + (i % 2) * 0.0) , y = up(0.8 - i * 0.084), w = 0.3 * k, h = 0.074 * k;
    c.fillStyle = CREAM;
    c.fillRect(x - w / 2 - 3, y - h / 2 - 2, w + 6, h + 4);
    c.fillStyle = ground;
    c.fillRect(x - w / 2, y - h / 2, w, h);
    logo(c, name, x, y, w * 0.9, ink, ink, ground, { tall: h * 0.72 });
  });
  logo(c, 'brindlemoss', to(0.1), up(0.215), 1.2 * k, CREAM, SUN, NAVY, { tall: 0.07 * k });
  logo(c, 'gripling', to(-2.13), up(0.215), 0.34 * k, SUN, SUN, NAVY, { tall: 0.06 * k });
}
function stockTop(c: Pen) {
  const k = 300, to = (z: number) => (S.tail - z) * k, across = (x: number) => 300 + x * k; // x to the right of the car runs down the sheet
  shape(c, [[0, 0], [to(0.6), 0], [to(0.2), 120], [to(0.5), 200], [to(0), 300], [to(0.5), 400], [to(0.2), 480], [to(0.6), 600], [0, 600]], TOMATO);
  c.save();
  c.globalCompositeOperation = 'destination-over';
  c.translate(to(0) - to(0.16), 0);
  shape(c, [[0, 0], [to(0.6), 0], [to(0.2), 120], [to(0.5), 200], [to(0), 300], [to(0.5), 400], [to(0.2), 480], [to(0.6), 600], [0, 600]], CREAM);
  c.restore();
  const facing = (z: number, x: number, turn: number, draw: () => void) => {
    c.save();
    c.translate(to(z), across(x));
    c.rotate(turn);
    draw();
    c.restore();
  };
  // Bonnet: read from the front. Boot: read from behind. Roof: read from the stand.
  for (const [z, x, r] of [[-1.1, -0.62, 0.06], [-1.25, 0.66, 0.045], [-2.2, 0.6, 0.07], [-2.3, -0.55, 0.05], [-1.0, 0.7, 0.03], [-2.05, -0.7, 0.03]]) blob(c, to(z), across(x), r * k, CREAM);
  facing(-1.72, 0, -Math.PI / 2, () => {
    blob(c, 0, 0, 0.42 * k, TOMATO);
    blob(c, 0, 0, 0.38 * k, CREAM);
    c.fillStyle = TOMATO;
    c.fillRect(-0.74 * k, -0.17 * k, 1.48 * k, 0.34 * k);
    logo(c, 'fizzwick', 0, 0, 1.36 * k, CREAM, SUN, TOMATO, { tall: 0.24 * k });
  });
  facing(0.36, 0, 0, () => digits(c, '64', 0, 0, 0.6 * k, SUN, NAVY));
  facing(2.0, 0, Math.PI / 2, () => logo(c, 'gripling', 0, 0, 1.0 * k, CREAM, SUN, NAVY, { tall: 0.17 * k }));
}
function stockEnds(c: Pen) {
  c.save();
  c.translate(1536, 640);
  logo(c, 'quoll', 256, 104, 170, CREAM, SUN, NAVY, { tall: 34 });
  c.translate(0, 200);
  c.fillStyle = TOMATO;
  c.fillRect(0, 0, 512, 200);
  c.fillStyle = NAVY;
  c.fillRect(0, 158, 512, 42);
  logo(c, 'fizzwick', 256, 112, 400, CREAM, SUN, TOMATO, { tall: 62 });
  digits(c, '64', 256, 50, 34, SUN, NAVY);
  c.translate(0, 200);
  c.fillStyle = NAVY;
  c.fillRect(0, 0, 512, 80);
  logo(c, 'brindlemoss', 256, 40, 430, CREAM, SUN, NAVY, { tall: 48 });
  c.restore();
}
function carSide(c: Pen, dir: 1 | -1) {
  const k = F.k, to = (z: number) => (dir > 0 ? F.tail - z : z - F.nose) * k, up = (y: number) => (F.top - y) * (330 / (F.top - F.foot));
  const band = (pts: P2[], fill: string) => shape(c, pts.map(([z, y]): P2 => [to(z), up(y)]), fill);
  // Lime rises from the nose, sweeps the pod and climbs the engine cover; coral follows it.
  band([[-3, 0.1], [-3, 0.42], [-2.1, 0.44], [-1.2, 0.47], [-0.72, 0.42], [-0.5, 0.1]], LIME);
  band([[1.05, 0.05], [0.72, 0.36], [1.02, 0.64], [0.9, 1.02], [2.8, 1.02], [2.8, 0.05]], CREAM);
  band([[1.13, 0.05], [0.8, 0.36], [1.1, 0.64], [0.98, 1.02], [2.8, 1.02], [2.8, 0.05]], LIME);
  band([[-3, 0.4], [-2.76, 0.4], [-2.76, 0.1], [-3, 0.1]], CORAL);
  logo(c, 'quoll', to(0.2), up(0.43), 0.92 * k, CREAM, LIME, BLUE, { tall: 0.17 * k });
  logo(c, 'fizzwick', to(1.66), up(0.71), 0.92 * k, NAVY, CORAL, CREAM, { tall: 0.16 * k });
  digits(c, '71', to(0.72), up(0.73), 0.17 * k, CREAM, NAVY);
  logo(c, 'gripling', to(-0.98), up(0.55), 0.42 * k, CREAM, LIME, BLUE, { tall: 0.075 * k });
  logo(c, 'toffle', to(-2.36), up(0.345), 0.44 * k, NAVY, CORAL, LIME, { tall: 0.09 * k });
  logo(c, 'brindlemoss', to(0.4), up(0.875), 0.26 * k, CREAM, LIME, BLUE, { tall: 0.05 * k });
}
function carTop(c: Pen) {
  const k = 1536 / 5.7, to = (z: number) => (F.tail - z) * k;
  shape(c, [[to(-1.1), 150], [to(-1.9), 118], [to(-3), 60], [to(-3), 240], [to(-1.9), 182]], LIME);
  shape(c, [[to(0.98), 0], [to(1.3), 150], [to(0.98), 300], [0, 300], [0, 0]], LIME);
  c.fillStyle = CORAL;
  c.fillRect(to(-2.76), 0, 200, 300);
  c.save();
  c.translate(to(-1.12), 150);
  c.rotate(-Math.PI / 2);
  digits(c, '71', 0, 0, 52, CREAM, NAVY);
  c.restore();
}
function carWings(c: Pen) {
  c.save();
  c.translate(1536, 1900);
  c.fillStyle = BLUE;
  c.fillRect(0, 0, 512, 300);
  logo(c, 'quoll', 256, 76, 430, LIME, CREAM, BLUE, { tall: 88 });
  logo(c, 'quoll', 256, 226, 430, LIME, CREAM, BLUE, { tall: 88 });
  c.restore();
  for (const x of [0, 400]) {
    c.save();
    c.translate(x, 2200);
    c.fillStyle = CORAL;
    c.fillRect(0, 0, 400, 168);
    logo(c, 'fizzwick', x ? 214 : 186, 62, 268, CREAM, NAVY, CREAM, { tall: 52 });
    logo(c, 'wicketdobb', x ? 214 : 186, 122, 220, NAVY, NAVY, CREAM, { tall: 26 });
    c.restore();
  }
  c.save();
  c.translate(800, 2200);
  c.fillStyle = BLUE;
  c.fillRect(0, 0, 736, 168);
  c.fillStyle = CORAL;
  c.fillRect(0, 0, 110, 168);
  c.fillRect(626, 0, 110, 168);
  logo(c, 'marrowby', 215, 100, 170, CREAM, LIME, BLUE, { tall: 50 });
  logo(c, 'marrowby', 521, 100, 170, CREAM, LIME, BLUE, { tall: 50 });
  c.restore();
}
function nightSide(c: Pen, dir: 1 | -1) {
  const k = E.k, to = (z: number) => (dir > 0 ? E.tail - z : z - E.nose) * k, up = (y: number) => (E.top - y) * k;
  const band = (pts: P2[], fill: string) => shape(c, pts.map(([z, y]): P2 => [to(z), up(y)]), fill);
  // Dusk to dark: night sweeps up from the sill towards the tail, with a cream line along its edge.
  band([[-1.3, 0.1], [-0.75, 0.3], [0.2, 0.42], [1.0, 0.56], [1.6, 0.72], [2.2, 0.9], [2.7, 0.9], [2.7, 0.1]], CREAM);
  band([[-1.15, 0.1], [-0.68, 0.26], [0.2, 0.375], [1.0, 0.505], [1.6, 0.66], [2.3, 0.88], [2.7, 0.88], [2.7, 0.1]], NAVY);
  band([[-3, 0.1], [-3, 0.24], [-2.0, 0.2], [-1.9, 0.1]], NAVY);
  blob(c, to(0.74), up(0.4), 0.205 * k, NAVY);
  blob(c, to(0.74), up(0.4), 0.185 * k, CREAM);
  digits(c, '38', to(0.74), up(0.4), 0.2 * k, NAVY, CREAM, 0);
  logo(c, 'humbledrum', to(0.06), up(0.25), 0.88 * k, CREAM, SUN, NAVY, { tall: 0.15 * k });
  logo(c, 'brindlemoss', to(2.12), up(0.5), 0.4 * k, CREAM, SUN, NAVY, { tall: 0.07 * k });
  logo(c, 'quoll', to(2.12), up(0.38), 0.34 * k, CREAM, SUN, NAVY, { tall: 0.07 * k });
  logo(c, 'toffle', to(-0.14), up(0.49), 0.36 * k, NAVY, CORAL, SUN, { tall: 0.085 * k });
}
function nightTop(c: Pen) {
  // In metres: z towards the nose runs right, x to the right of the car runs down.
  const kz = 1536 / 5.3, kx = 210;
  const lay = (pts: P2[], fill: string) => shape(c, pts.map(([z, x]): P2 => [(E.tail - z) * kz, (1 + x) * kx]), fill);
  for (const s of [1, -1]) {
    lay([[2.7, 0], [2.7, s], [1.35, s], [1.75, s * 0.55], [1.2, 0]], CREAM);
    lay([[2.7, 0], [2.7, s], [1.5, s], [1.87, s * 0.55], [1.32, 0]], NAVY);
    lay([[-2.8, 0], [-2.8, s * 0.3], [-0.95, s * 0.44], [-0.95, 0]], NAVY);
    lay([[-0.95, s * 0.44], [-2.8, s * 0.3], [-2.8, s * 0.345], [-0.95, s * 0.495]], CREAM);
  }
  const facing = (z: number, x: number, turn: number, draw: () => void) => {
    c.save();
    c.translate((E.tail - z) * kz, (1 + x) * kx);
    c.scale(kz / 100, kx / 100);
    c.rotate(turn);
    draw();
    c.restore();
  };
  facing(-1.7, 0, -Math.PI / 2, () => {
    blob(c, 0, 0, 21.5, CREAM);
    digits(c, '38', 0, 0, 23, NAVY, CREAM, 0);
  });
  facing(-2.18, 0, -Math.PI / 2, () => logo(c, 'humbledrum', 0, 0, 50, CREAM, SUN, NAVY, { tall: 9 }));
  facing(-1.68, 0.78, -Math.PI / 2, () => logo(c, 'marrowby', 0, 0, 34, NAVY, CORAL, SUN));
  facing(-1.68, -0.78, -Math.PI / 2, () => logo(c, 'gripling', 0, 0, 34, NAVY, NAVY, SUN));
}
function nightBits(c: Pen) {
  c.save();
  c.translate(1536, 2948);
  for (const y of [0, 140]) {
    c.fillStyle = NAVY;
    c.fillRect(0, y, 512, 140);
    logo(c, 'quoll', y ? 279 : 233, y + 40, 200, CREAM, SUN, NAVY, { tall: 32 });
  }
  c.fillStyle = SUN;
  c.fillRect(0, 280, 512, 70);
  logo(c, 'humbledrum', 256, 315, 430, NAVY, NAVY, SUN, { tall: 46 });
  c.fillStyle = NAVY;
  c.fillRect(0, 350, 512, 70);
  logo(c, 'fizzwick', 256, 385, 400, CREAM, CORAL, CREAM, { tall: 44 });
  c.restore();
}
let made: HTMLCanvasElement | undefined;
export function racingArt() {
  if (made) return made;
  const sheet = (made = document.createElement('canvas'));
  sheet.width = W;
  sheet.height = H;
  const c = sheet.getContext('2d')!;
  const at = (x: number, y: number, w: number, h: number, draw: () => void) => {
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    c.translate(x, y);
    draw();
    c.restore();
  };
  at(0, 0, W, 320, () => stockSide(c, 1));
  at(0, 320, W, 320, () => stockSide(c, -1));
  at(0, 640, 1536, 600, () => stockTop(c));
  stockEnds(c);
  at(0, 1240, W, 330, () => carSide(c, 1));
  at(0, 1570, W, 330, () => carSide(c, -1));
  at(0, 1900, 1536, 300, () => carTop(c));
  carWings(c);
  at(0, 2368, W, 290, () => nightSide(c, 1));
  at(0, 2658, W, 290, () => nightSide(c, -1));
  at(0, 2948, 1536, 420, () => nightTop(c));
  nightBits(c);
  return made;
}
export { TEAL as STOCK_PAINT, BLUE as FORMULA_PAINT, NIGHT_PAINT };
