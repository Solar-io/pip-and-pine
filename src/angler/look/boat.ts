import { at, coal, cream, cut, glow, limb, line, oval, poly, red, tau, veil, type Brush } from './ink';
import { inside, part, strokes } from './sprite';

export interface Pull {
  turn: number; // -1 to 1: which way the angler faces, part way while turning
  load: number; // 0 to 1: how hard the rod is bent
  dx: number; // where the line goes, from the boat
  dy: number;
  reel: number; // the crank's angle
  face: 'calm' | 'strain' | 'shock' | 'joy';
  t: number;
  night: number; // 0 to 1: how bright the stern lantern burns
}
/** The rod's tip from the boat's own waterline. The line starts here. */
export function rodTip(p: Pull): [number, number] {
  const far = Math.hypot(p.dx, p.dy) || 1,
    give = p.load * 30;
  return [p.turn * (47 - p.load * 7) + (p.dx / far) * give * 0.8, -98 + (p.dy / far) * give + p.load * 6];
}

const hull = 'M-71-27Q-64-10-50 9-26 15 0 15 26 15 50 9 64-10 71-27 40-13 0-13-40-13-71-27Z';
export function boat(c: Brush, p: Pull) {
  // The far gunwale and what is stowed inside.
  cut(c, '#6b3320', 'M-68-27Q-40-19 0-19 40-19 68-27 40-10 0-10-40-10-68-27Z');
  // Stern lantern on its pole.
  line(c, coal, 4.6, -57, -18, -57, -58, -47, -62);
  line(c, '#a8703f', 2.2, -57, -18, -57, -58, -47, -62);
  const swing = Math.sin(p.t * 1.3) * 0.12;
  at(c, -47, -62, swing, 1, () => {
    if (p.night) glow(c, 0, 10, 62, '#ffc85a' + veil(0.55 * p.night));
    cut(c, coal, 'M-7 3H7V6L6 18H-6L-7 6Z');
    cut(c, p.night ? '#fff0a8' : '#ffd97a', 'M-4.4 6.4H4.4L3.8 15.6H-3.8Z');
    cut(c, '#e0603a', 'M-6 4.6 0-1 6 4.6Z');
  });
  // The creel, with somebody's tail in it.
  at(c, 40, -17, 0.08, 1, () => {
    cut(c, coal, 'M-13-13H14L11 9H-10Z');
    cut(c, '#5fa0ae', 'M2-10Q0-20-7-25 1-24 4-20 7-25 14-25 8-20 7-10Z', coal, 2);
    cut(c, '#c98f4c', 'M-11-11H12L9.6 9H-9Z');
    for (const y of [-7, -2.4, 2.2]) line(c, '#8a5a2c', 1.3, -10, y, 11, y);
    line(c, '#8a5a2c', 1.3, -4, -11, -3, 9);
    line(c, '#8a5a2c', 1.3, 4, -11, 3.4, 9);
    cut(c, '#e6b468', 'M-12.4-12.4H13.4V-9H-12Z');
  });
  // The crew leans to the work.
  at(c, -13 * p.turn, -12, -p.load * 0.13 * p.turn, Math.sign(p.turn || 1) * Math.max(0.14, Math.abs(p.turn)), () => otter(c, p), 1);
}
export function hullside(c: Brush) {
  const body = part(hull);
  c.lineJoin = 'round';
  c.strokeStyle = coal;
  c.lineWidth = 3.6;
  c.stroke(body);
  c.fillStyle = '#c8682f';
  c.fill(body);
  inside(c, body, () => {
    // Clinker planks: each strake throws a shadow on the one below.
    cut(c, '#e58a45', 'M-74-30Q-40-13 0-13 40-13 74-30V-20Q40-5.4 0-5.4-40-5.4-74-20Z');
    cut(c, '#17655f', 'M-74-21.4Q-40-6.6 0-6.6 40-6.6 74-21.4V-14Q40-.6 0-.6-40-.6-74-14Z');
    cut(c, '#a34c24', 'M-74 4Q-40 7 0 7 40 7 74 4V20H-74Z');
    strokes(c, '#7c3319', 1.5, 'M-72-14Q-40-.8 0-.8 40-.8 72-14M-70-3Q-40 6.4 0 6.4 40 6.4 70-3');
    strokes(c, '#f4a964', 1.2, 'M-60 1Q-38 4.6-14 4.8M18 4.6Q40 3 56-1');
    for (let i = -5; i < 6; i++) oval(c, '#7c3319', i * 11.5, 2.4 - Math.abs(i) * 0.7, 0.9);
    cut(c, '#8f3f1f', 'M44-26 56 20 74 20V-30Z' + 'M-44-26-56 20-74 20V-30Z');
    cut(c, '#17655f', 'M46-17 52-4 74-14V-24ZM-46-17-52-4-74-14V-24Z');
  });
  // The shop's own mark on the strake.
  at(c, 0, -3.6, 0, 1, () => cut(c, cream, 'M-3-2.4 0-7.4 3-2.4 1.8-2.6 3.8.8H.7V2.4H-.7V.8H-3.8L-1.8-2.6Z'));
  strokes(c, coal, 6.4, 'M-72-27.4Q-40-13.4 0-13.4 40-13.4 72-27.4');
  strokes(c, '#ffd892', 3.4, 'M-72-27.4Q-40-13.4 0-13.4 40-13.4 72-27.4');
}

function otter(c: Brush, p: Pull) {
  const { t, face } = p,
    flap = Math.sin(t * 2.6) * 3,
    breath = Math.sin(t * 1.7) * 0.7;
  // Scarf ends stream behind.
  limb(c, coal, -8, -34, -20, -36 + flap, -31, -28 - flap, 11, 0.9);
  limb(c, red, -8, -34, -20, -36 + flap, -30, -28 - flap, 7.6, 0.9);
  limb(c, '#ffd892', -25, -31, -26, -30, -28, -29, 7, 1);
  const coat = part('M-17 6Q-23-20-12-32-2-39 8-33 17-22 16 6Z');
  strokes(c, coal, 3.8, 'M-17 6Q-23-20-12-32-2-39 8-33 17-22 16 6');
  c.fillStyle = '#f2b233';
  c.fill(coat);
  inside(c, coat, () => {
    cut(c, '#c98322', 'M-26 8V-40H-10Q-16-18-9 8Z');
    strokes(c, '#a86518', 1.4, 'M5-34Q9-14 7 6');
    for (const y of [-22, -13, -4]) oval(c, '#7b4a1a', 10.6, y, 1.4);
  });
  at(c, 0, breath, 0, 1, () => {
    // Head: broad cheeks, small ears, a wet nose.
    const head = 'M-14-43Q-15-57-1-59 14-58 17-49 23-46 22-41 18-34 5-33-11-33-14-43Z';
    strokes(c, coal, 3.8, head);
    cut(c, '#96613a', head);
    cut(c, '#6b4126', 'M-14-43Q-15-55-5-58-9-46-4-34-12-36-14-43Z');
    cut(c, '#f4dcae', 'M5-46Q14-50 21-46 23-41 18-37 9-32 3-37 0-43 5-46Z');
    cut(c, coal, 'M16-48.6Q21-50 24-47.4 24-44 20.4-43.4 16.6-44.6 16-48.6Z');
    oval(c, '#ffffffcc', 20, -47.4, 1.2, 0.7);
    strokes(c, '#f4dcaee0', 0.9, 'M10-40-1-38M10-38 1-34M12-37 5-32');
    if (face === 'shock') {
      for (const x of [5, 12.6]) oval(c, coal, x, -51, 3.6), oval(c, '#fffdf0', x, -51, 2.6), oval(c, coal, x + 0.4, -51, 1.1);
      cut(c, '#6b2320', 'M10-40Q15-43 18-40 18-34 14-34 10-35 10-40Z', coal, 1.2);
    } else if (face === 'strain') {
      strokes(c, coal, 2, 'M3-53 8.6-50 3.4-48M16-53 11.6-50 15.6-48.6');
      cut(c, '#fffbe8', 'M9-41 20-42 18.6-36.6 10-36.4Z', coal, 1.3);
      strokes(c, coal, 1, 'M12.6-41V-37M16-41.6V-37');
      oval(c, '#bfeef0', -4, -54 + ((t * 9) % 12), 1.6, 2.4);
    } else {
      const blink = (t % 4.3) < 0.13;
      if (blink || face === 'joy') strokes(c, coal, 2, 'M2.4-47.6Q5-51.4 8-47.6M11.8-48Q14-51 16.4-48.4');
      else {
        oval(c, '#f4dcae', 5.2, -48.6, 3.8, 3.9);
        oval(c, '#f4dcae', 13.6, -49, 3, 3.5);
        oval(c, coal, 5.8, -48.6, 2.7);
        oval(c, coal, 13.8, -49, 2.3);
        oval(c, '#fffdf0', 6.6, -49.6, 1);
        oval(c, '#fffdf0', 14.5, -49.9, 0.85);
      }
      strokes(c, coal, 1.5, face === 'joy' ? 'M20-43Q18-36 10-39' : 'M19.6-43.4Q18-39 11.6-40');
    }
    // A sou'wester a size too big.
    const hat = 'M-15-51Q-17-70 0-71 14-70 17-57 25-55 27-51 14-55 1-54-10-52-17-44-25-38-28-39-24-50-15-51Z';
    c.translate(-0.6, -2.6);
    strokes(c, coal, 3.8, hat);
    cut(c, '#ffc93c', hat);
    cut(c, '#d8932a', 'M-15-51Q-17-66-5-70.4-10-60-8-53.6-16-49-20-42-25-38-28-39-24-50-15-51Z');
    strokes(c, '#a86518', 1.7, 'M-13.6-54Q2-60 17-56.6');
    strokes(c, '#ffe79a', 2, 'M3-67Q10-65 12-60');
  });
  // Collar over the chin, then the working arm.
  strokes(c, coal, 9, 'M-9-33Q2-28 12-33');
  strokes(c, red, 5.8, 'M-9-33Q2-28 12-33');
}
/** Rod, reel and hands, inked in the boat's frame so they can bend toward the fish. */
export function rod(c: Brush, p: Pull) {
  const [x, y] = rodTip(p),
    s = p.turn,
    hx = 9 * s,
    hy = -32,
    bx = -5 * s,
    by = -16,
    mx = hx + 13 * s + (x - hx) * 0.24,
    my = hy - 47 + p.load * 9;
  limb(c, coal, bx, by, (bx + hx) / 2, (by + hy) / 2, hx + 4 * s, hy - 9, 7.6, 0.9);
  for (const [ink, w] of [[coal, 5.2], ['#8d4526', 2.9]] as const) limb(c, ink, hx, hy, mx, my, x, y, w, ink === coal ? 0.5 : 0.35);
  limb(c, '#e6b468', bx, by, (bx + hx) / 2, (by + hy) / 2, hx + 3 * s, hy - 8, 4.6, 0.9);
  for (const u of [0.42, 0.72]) {
    const px = (1 - u) ** 2 * hx + 2 * u * (1 - u) * mx + u * u * x,
      py = (1 - u) ** 2 * hy + 2 * u * (1 - u) * my + u * u * y;
    oval(c, '#ffe08a', px, py, 1.7);
  }
  oval(c, '#ffe08a', x, y, 2);
  // Sleeve and paw.
  limb(c, coal, -10 * s, -40, -2 * s, -27, hx, hy + 2, 12.5, 0.72);
  limb(c, '#f2b233', -10 * s, -40, -2 * s, -27, hx - s, hy + 2, 9, 0.72);
  oval(c, coal, hx + s, hy + 1, 6.2);
  oval(c, '#83502f', hx + s, hy + 1, 4.6);
  at(c, hx + 9 * s, hy - 3, 0, 1, () => {
    oval(c, coal, 0, 0, 6.4);
    oval(c, '#cfd8cc', 0, 0, 4.8);
    oval(c, '#6f8785', 0, 0, 2.6);
    line(c, coal, 2.2, 0, 0, Math.cos(p.reel) * 7.4, Math.sin(p.reel) * 7.4);
    oval(c, red, Math.cos(p.reel) * 7.8, Math.sin(p.reel) * 7.8, 2.2);
  });
}
/** A bright spoon and a hook, big enough to follow on a phone. */
export function tackle(c: Brush, x: number, y: number, size: number, bare: boolean, t: number, sting: boolean) {
  at(c, x, y, Math.sin(t * 1.9) * 0.09, size, () => {
    strokes(c, coal, 5.8, 'M0-9V3Q0 11-6 10-10 8-9 3');
    strokes(c, '#fffbe6', 2.6, 'M0-9V3Q0 11-6 10-10 8-9 3L-6.4 5');
    if (!bare) {
      cut(c, coal, 'M0-20.6Q5.8-15 0-5.4-5.8-15 0-20.6Z');
      cut(c, red, 'M0-19Q4.2-14.6 0-7-4.2-14.6 0-19Z');
      cut(c, cream, 'M0-19Q4-15.4 2.4-12.4L-2.4-12.4Q-4-15.4 0-19Z');
      const wag = Math.sin(t * 5) * 1.6;
      limb(c, coal, -8, 5, -13 + wag, 8, -9 - wag, 15, 4.8, 0.9);
      limb(c, '#ff9f8f', -8, 5, -13 + wag, 8, -9 - wag, 14.4, 2.6, 0.9);
    }
  });
  if (!sting) return;
  c.strokeStyle = '#fffbd6';
  c.lineWidth = 2;
  c.lineJoin = 'miter';
  c.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * tau + Math.floor(t * 12);
    c.moveTo(x + Math.cos(a) * 8, y + Math.sin(a) * 8);
    c.lineTo(x + Math.cos(a + 0.3) * 14, y + Math.sin(a + 0.3) * 14);
    c.lineTo(x + Math.cos(a) * 21, y + Math.sin(a) * 21);
  }
  c.stroke();
}
export function flag(c: Brush, ink: string, x: number, y: number, r: number, heading: number, n: number, t: number) {
  // A file of chevrons marching the way the fish is going.
  for (let i = 0; i < n; i++) {
    const u = (t * 1.5 + i / n) % 1;
    c.globalAlpha = Math.sin(u * Math.PI);
    at(c, x, y, heading, 1, () => {
      const d = r * (0.2 + u * 3.6);
      for (const [col, w] of [[coal, r * 0.62], [ink, r * 0.34]] as const) {
        c.strokeStyle = col;
        c.lineWidth = w;
        c.lineJoin = c.lineCap = 'round';
        c.beginPath();
        c.moveTo(d - r * 0.4, -r * 0.62);
        c.lineTo(d + r * 0.1, 0);
        c.lineTo(d - r * 0.4, r * 0.62);
        c.stroke();
      }
    });
  }
  c.globalAlpha = 1;
}
export const burst = (c: Brush, x: number, y: number, r: number, ink: string, n = 9) => {
  const pts: number[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (i / n) * Math.PI,
      d = r * (i % 2 ? 0.66 : 1);
    pts.push(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  poly(c, ink, ...pts);
};
