// The lantern moth and the four who hunt it. Each hunter is one bold shape that hints at its
// habit: Bramble leans into the chase, Marigold stands guard behind a shield, Rosehip darts
// with its eyes on where you will be, and Mossback peeps out from under its shell.
import type { HunterId } from '../glow-model';
import { gleam, gold, ivory, line, mint, oval, poly, type Ink } from '../kit';
import { arc, curve, strand } from './look';

export type Mood = 'hunt' | 'flee' | 'dazed' | 'shy' | 'asleep';
const INK = '#1c1029';
const coats: Record<HunterId, readonly [face: string, shade: string, light: string]> = {
  bramble: ['#b583ff', '#6b3bb8', '#e3cfff'],
  marigold: ['#ff9a3d', '#c4521b', '#ffd9a0'],
  rosehip: ['#ff6f9f', '#b92d64', '#ffc6d8'],
  mossback: ['#9fd34a', '#4f8024', '#dcf6a0'],
};
const scared: readonly [string, string, string] = ['#3d86ea', '#1d4fa8', '#b8f3ff'];

/** Two eyes that look along dx, dy. `lid` closes them from above, 0 to 1. */
function gaze(c: Ink, x: number, y: number, gap: number, r: number, dx: number, dy: number, lid = 0, tilt = 0, face = INK) {
  for (const d of [-1, 1]) {
    oval(c, x + d * gap, y, r, r * 1.12, '#fffdf2', INK, 1.2);
    oval(c, x + d * gap + dx * r * 0.42, y + dy * r * 0.42, r * 0.5, r * 0.6, INK);
    oval(c, x + d * gap + dx * r * 0.42 - r * 0.16, y + dy * r * 0.42 - r * 0.26, r * 0.17, r * 0.17, '#ffffff');
    if (!lid) continue;
    c.save();
    c.beginPath();
    c.ellipse(x + d * gap, y, r + 0.7, r * 1.12 + 0.7, 0, 0, Math.PI * 2);
    c.clip();
    c.translate(x + d * gap, y - r * 1.2 + lid * r * 2.3);
    c.rotate(d * tilt);
    c.fillStyle = face;
    c.fillRect(-r * 2, -r * 3, r * 4, r * 3);
    c.fillStyle = INK;
    c.fillRect(-r * 2, -0.7, r * 4, 1.4);
    c.restore();
  }
}
/**
 * Hunter `id` around 0,0, a little larger than a tile. `dx, dy` is where it is going, and `t`
 * is the clock; a still picture passes 0.
 */
export function hunter(c: Ink, id: HunterId, mood: Mood, dx: number, dy: number, t: number) {
  const flee = mood === 'flee',
    out = mood === 'dazed' || mood === 'asleep',
    [face, shade, light] = flee ? scared : coats[id];
  const bob = out ? 0 : Math.sin(t * 7) * 1.1;
  // A scared one looks back over its shoulder.
  const lx = flee ? -dx : dx,
    ly = flee ? -dy : dy;
  oval(c, 0, 15, 15, 4.6, '#05050f70');
  c.save();
  c.translate(flee ? Math.sin(t * 40) * 0.7 : 0, bob);
  if (id === 'bramble') {
    // Thorns stream out behind, wherever it runs.
    c.save();
    c.transform(1, 0, -dx * 0.16, 1, 0, 0);
    strand(c, INK, 7.4, -dx * 9, 9, -dx * 20, 13, -dx * 24, 3 + dy * -9, -dx * 19 - (dx ? 0 : 13), -7 - dy * 5);
    strand(c, face, 4, -dx * 9, 9, -dx * 20, 13, -dx * 24, 3 + dy * -9, -dx * 19 - (dx ? 0 : 13), -7 - dy * 5);
    for (const [grow, color] of [[1.6, INK], [0, shade]] as const) {
      c.beginPath();
      for (let i = 0; i < 22; i++) {
        const a = (i * Math.PI) / 11 + Math.PI / 2,
          r = (i % 2 ? 19.5 : 13.5) + grow;
        c.lineTo(r * Math.cos(a), r * 0.92 * Math.sin(a) + 1);
      }
      c.closePath();
      c.fillStyle = color;
      c.fill();
    }
    for (const d of [-1, 1]) {
      poly(c, INK, d * 15.5, 0, d * 17.5, -23, d * 1, -12);
      poly(c, face, d * 13.6, -2, d * 15.6, -19, d * 3, -10.6);
      poly(c, light, d * 12, -7, d * 13.7, -14.6, d * 7.4, -10);
    }
    oval(c, 0, 1, 14, 12.6, face, INK, 1.8);
    oval(c, 0, 7, 7.4, 5, light);
    if (out) shut(c, 0, -1);
    else gaze(c, 0, -2, 6, 4.8, lx, ly, flee ? 0 : 0.24, -0.42, face);
    oval(c, 0, 4.6, 1.9, 1.4, INK);
    if (!flee && !out) poly(c, '#ffffff', 2, 8, 5.4, 7.4, 4.2, 11.4);
    c.restore();
  } else if (id === 'marigold') {
    // Square on its feet, with a marigold on its head and a bloom on its shield.
    for (const d of [-1, 1]) oval(c, d * 7.4, 13.5, 6, 3.8, shade, INK, 1.8);
    c.beginPath();
    c.roundRect(-16, -12.5, 32, 26, 9);
    c.fillStyle = face;
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 2;
    c.stroke();
    for (const i of [0, 6, 1, 5, 2, 4, 3]) {
      const a = Math.PI + (i * Math.PI) / 6;
      oval(c, 10.6 * Math.cos(a), -11.5 + 7.6 * Math.sin(a), 4.9, 4.9, i % 2 ? light : flee ? face : '#ffbe3d', INK, 1.4);
    }
    oval(c, 0, -13, 6.6, 5, shade);
    if (out) shut(c, 0, -3.5);
    else gaze(c, 0, -3.5, 6.2, 4.5, lx, ly, flee ? 0 : 0.42, 0, face);
    if (!flee && !out) for (const d of [-1, 1]) line(c, INK, 2.6, d * 2.4, -8.6, d * 11.5, -8.6);
    curve(c, INK, -9.4, 3, -9.4, 3, 9.4, 3, 9.4, 3, 9.6, 12, 4, 16, 0, 17.6, -4, 16, -9.6, 12, -9.4, 3);
    curve(c, light, -7.8, 4.4, -7.8, 4.4, 7.8, 4.4, 7.8, 4.4, 7.8, 11, 3.4, 14.4, 0, 15.7, -3.4, 14.4, -7.8, 11, -7.8, 4.4);
    gleam(c, 0, 9.4, 4.8, shade);
  } else if (id === 'rosehip') {
    // A dart: pointed crown ahead, leaf wings swept back.
    c.save();
    c.transform(1, 0, -dx * 0.3, 1, 0, 0);
    const beat = Math.sin(t * 16) * 3;
    for (const d of [-1, 1]) {
      const back = -dx * 4;
      curve(c, INK, d * 7, -3, d * 15 + back, -14 - beat, d * 25 + back, -10 - beat, d * 24 + back, 1, d * 19, 9, d * 10, 8, d * 7, -3);
      curve(c, light, d * 8, -2, d * 15 + back, -11 - beat, d * 22 + back, -8 - beat, d * 21.6 + back, 1, d * 17, 6, d * 11, 6, d * 8, -2);
      strand(c, shade, 1.2, d * 9, 0, d * 13, -3, d * 17 + back, -4 - beat, d * 20 + back, -2 - beat);
    }
    curve(c, INK, 0, -24, 5, -17, 14.6, -13, 14.6, 1, 14.6, 11, 7, 17, 0, 17, -7, 17, -14.6, 11, -14.6, 1, -14.6, -13, -5, -17, 0, -24);
    curve(c, face, 0, -20, 4, -15, 12.7, -12, 12.7, 1, 12.7, 10, 6, 15, 0, 15, -6, 15, -12.7, 10, -12.7, 1, -12.7, -12, -4, -15, 0, -20);
    curve(c, shade, -11.6, 5, -8, 12, 8, 12, 11.6, 5, 10, 12, 5, 15, 0, 15, -5, 15, -10, 12, -11.6, 5);
    for (const [x, y] of [[-9, -15.5], [0, -26], [9, -15.5]]) poly(c, INK, x * 0.3 - 3.4, -12, x, y, x * 0.3 + 3.4, -12);
    for (const [x, y] of [[-8, -14.4], [0, -23], [8, -14.4]]) poly(c, flee ? light : '#7cc75b', x * 0.3 - 2, -12.4, x, y, x * 0.3 + 2, -12.4);
    if (out) shut(c, 0, 0);
    else gaze(c, dx * 1.6, 0, 5.4, 4.7, lx * 1.25, ly * 1.25);
    if (!flee && !out) line(c, INK, 2, dx * 1.6 + 2.6, -7.4, dx * 1.6 + 9, -9.6);
    c.restore();
  } else {
    // Low and wide. Shy, it draws its head in and only the eyes are left.
    const shy = mood === 'shy',
      lead = dx || 0.0001 * dy || 1,
      side = Math.sign(lead);
    for (const d of [-1, 1]) oval(c, d * 9, 13, 5.2, 3.6, shade, INK, 1.8);
    if (!shy) {
      oval(c, side * 8, 6.4, 11.4, 9, light, INK, 1.8);
    }
    const drop = shy ? 3.4 : 0;
    curve(c, INK, -20.4, 9 + drop, -21, -8 + drop, -11, -18.6 + drop, 0, -18.6 + drop, 11, -18.6 + drop, 21, -8 + drop, 20.4, 9 + drop, 12, 5 + drop, -12, 5 + drop, -20.4, 9 + drop);
    curve(c, face, -18.4, 6.4 + drop, -18.6, -7 + drop, -10, -16.6 + drop, 0, -16.6 + drop, 10, -16.6 + drop, 18.6, -7 + drop, 18.4, 6.4 + drop, 11, 2.8 + drop, -11, 2.8 + drop, -18.4, 6.4 + drop);
    for (const [x, y, r] of [[-9, -6, 4.2], [1, -10.4, 4.6], [10, -5, 4], [-1, -1.6, 3.2]]) oval(c, x, y + drop, r, r * 0.8, shade + 'b0');
    for (const [x, y] of [[-14, -9], [-5, -15], [7, -14.6], [15, -7]]) poly(c, light, x - 2, y + drop + 2, x, y + drop - 3, x + 2, y + drop + 2);
    strand(c, INK, 3.4, 0, -16 + drop, 0, -20 + drop, 1, -23 + drop, 3, -25 + drop);
    strand(c, flee ? light : '#5fae4c', 1.6, 0, -16 + drop, 0, -20 + drop, 1, -23 + drop, 3, -25 + drop);
    oval(c, 4.6, -25.4 + drop, 3, 3, flee ? light : '#fff1a8', INK, 1.3);
    if (out) shut(c, side * 8, 9.4);
    else if (shy) {
      curve(c, INK, -13, 12.4, -12, 5.4, 12, 5.4, 13, 12.4, 8, 15.4, -8, 15.4, -13, 12.4);
      gaze(c, 0, 10.4, 5, 3.7, lx, 0.5);
    } else {
      gaze(c, side * 8, 5.4, 4.6, 4.3, lx, ly);
      for (const d of [-1, 1]) oval(c, side * 8 + d * 8, 9.6, 2, 1.2, flee ? mint : '#ff9f8f');
    }
  }
  if (flee) oval(c, 14, -11, 1.9, 3, '#e4fbff', INK, 0.9);
  c.restore();
  if (mood === 'dazed')
    for (let i = 0; i < 3; i++) {
      const a = t * 2.6 + (i * Math.PI * 2) / 3;
      gleam(c, 17 * Math.cos(a), -19 + 5 * Math.sin(a), 4.4, i ? ivory : gold);
    }
}
function shut(c: Ink, x: number, y: number) {
  for (const d of [-1, 1]) arc(c, INK, 2, x + d * 5.6, y - 1.6, 3.4, 0.35, Math.PI - 0.35);
}
/** What the dark leaves of a hunter: eyes in its own colour and its own shape. */
export function eyeshine(c: Ink, id: HunterId, x: number, y: number) {
  const [face, , light] = coats[id];
  for (const d of [-1, 1]) {
    const gap = id === 'mossback' ? 4.4 : id === 'marigold' ? 7 : 6;
    c.save();
    c.translate(x + d * gap, y + (id === 'mossback' ? 5 : -2));
    oval(c, 0, 0, 7.4, 6.4, face + '30');
    if (id === 'bramble') poly(c, face, -d * 4.6, 3.4, -d * 4.2, -0.8, d * 5, -4.6, d * 4.2, 2.6);
    else if (id === 'marigold') poly(c, face, -4.4, -2.6, 4.4, -2.6, 4.4, 2, 2.4, 3.6, -2.4, 3.6, -4.4, 2);
    else if (id === 'rosehip') oval(c, 0, 0, 3.6, d < 0 ? 3 : 5, face);
    else oval(c, 0, 0, 3.4, 3.4, face);
    oval(c, 0, 0.4, 1.5, 1.7, light);
    c.restore();
  }
}

/** The lantern moth. `lean` is its sideways heading and `bright` how much light it carries. */
export function moth(c: Ink, lean: number, t: number, bright = 1) {
  const beat = 0.86 + 0.16 * Math.sin(t * 15);
  c.save();
  c.rotate(lean * 0.16);
  c.translate(0, Math.sin(t * 5) * 1.1);
  for (const d of [-1, 1]) {
    c.save();
    c.scale(d * beat, 1);
    // Small teal wings under great cream ones.
    curve(c, INK, 2, 2, 12, 2, 21, 8, 18.6, 16, 15, 21.6, 6, 17, 2, 9);
    curve(c, '#4fc3ae', 3, 4, 11, 4, 18.6, 9, 16.8, 15, 13.6, 18.8, 7, 15, 3, 9);
    oval(c, 12.4, 12, 2.6, 2.4, '#d9fff0');
    curve(c, INK, 1, 1, 4, -18, 18, -24, 24.4, -16.6, 28, -8, 20, 6.6, 1, 6);
    curve(c, '#fff3d2', 3, 0.6, 6, -15, 17.6, -20.8, 22.4, -15, 25, -8, 18, 4, 3, 3.6);
    curve(c, '#ff9450', 10.4, -3.4, 11, -10, 15.4, -14.4, 19.4, -12.4, 21, -8, 17, -2, 10.4, -3.4);
    oval(c, 16.2, -8, 2.7, 3.2, INK);
    oval(c, 15.6, -9, 1.1, 1.2, '#ffffff');
    c.restore();
    strand(c, INK, 2, d * 3, -12, d * 4, -18, d * 7, -21, d * 10.4, -21.6);
    oval(c, d * 11, -21.6, 2.4, 2.4, gold, INK, 1);
  }
  // The lantern hangs where a tail would be: brass ring, warm glass, brass foot.
  oval(c, 0, 10, 8.6, 9.4, INK);
  oval(c, 0, 10, 7, 7.8, bright > 0.5 ? '#ffc93f' : '#8a6a52');
  oval(c, 0, 10.6, 4.4, 5.2, bright > 0.5 ? '#fff6bd' : '#b8926a');
  line(c, '#8a4a2a', 2.2, -6.4, 3.8, 6.4, 3.8);
  line(c, '#8a4a2a', 2.4, -3.6, 18.4, 3.6, 18.4);
  oval(c, 0, -5, 9.8, 8.8, '#ff8b3c', INK, 1.8);
  oval(c, 0, -3.4, 7.8, 6.2, '#ffe9c4');
  for (const d of [-1, 1]) {
    oval(c, d * 3.7, -4.4, 2.5, 3.1, INK);
    oval(c, d * 3.7 - 0.7, -5.6, 0.9, 1, '#ffffff');
    oval(c, d * 6.6, -1, 1.5, 0.9, '#ff9f8a');
  }
  arc(c, INK, 1.1, 0, -1.8, 1.7, 0.35, Math.PI - 0.35);
  c.restore();
}
