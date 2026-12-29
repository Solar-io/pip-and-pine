// Every picture in Tansy's Trail. The house look is a screenprint: flat cut-paper
// shapes, one plum key line around anything you can touch, a warm light from the
// upper left. Scenery and tiles are printed once into offscreen sheets; the hero and
// the guardians are drawn live so that they can stretch, lean and wave.
//
// This file holds the wood, its cast, and the engine that prints any land. The Saltwind
// Isles keep their lands in isles.ts, their creatures in isles-cast.ts and their chart in
// isles-map.ts; the pictures in buttons are in tokens.ts; shared tools are in press.ts.
import { MAP_H, MAP_W, TILE, type Actor, type Edges, type MapNode, type MapScene, type SideArt, type SideMapArt, type SideTokenArt, type Theme, type TileKind, type View } from '../art';
import { type Brush, cut, glow, grain, line, oval, poly, wash } from '../../runner/ink';
import * as isles from './isles';
import * as saltwind from './isles-cast';
import * as sea from './isles-map';
import { acorn, emberberry, honeycake, samara } from './pickups';
import {
  at, clamp, cottage, crate, crown, cut2d, EDGE, type Den, type Earth, faint, fern, fir, fleck, footing, glint, gold, halo, haze, hill, honey, inked, KEY, keyline, limb, looping, mix, mixInk,
  paper, peak, plum, print, prints, put, quarter, ring, roll, type Scene, setFooting, sheet, straw, tune, verge, WIDE, windmill, wrapAt, zoom,
} from './press';
import { token } from './tokens';

const { abs, ceil, cos, floor, hypot, max, min, PI, round, sin } = Math;
const TAU = PI * 2;

// ── The cast ────────────────────────────────────────────────────────────────
// Characters are drawn four times life size, feet at the origin, facing right.

const fur = '#ec6526', shade = '#b93a20', light = '#ffa24a', paw = '#6a2a26';
type Form = 'tansy' | 'tansy-big' | 'tansy-ember' | 'tansy-glide';
const coats = {
  'tansy-big': { cloth: '#1d8489', dark: '#125a66', light: '#56bdb0', trim: gold },
  'tansy-ember': { cloth: '#b3202f', dark: '#7a1730', light: '#f05a3c', trim: '#ffd35a' },
  'tansy-glide': { cloth: '#5d9a3c', dark: '#35692f', light: '#a4d052', trim: '#fff0b8' },
};

// The tail is a chain of joints, so it streams, trails and settles.
const girth = [8, 15, 22, 27, 30, 31, 30, 25, 16];
const bend = [0.16, 0.72, 0.62, 0.3, 0.04, -0.12, -0.42, -0.86, -1.02];
function tail(c: Brush, heading: number, curl: number, wave: number, beat: number, form: Form, t: number) {
  const joints: number[][] = [];
  let x = 0, y = 0, a = heading;
  for (let i = 0; i < 9; i++) {
    a += bend[i] * curl + wave * sin(beat - i * 0.62) * (0.3 + i * 0.09);
    joints.push([x, y, a]);
    x += cos(a) * 15.5;
    y += sin(a) * 15.5;
  }
  const tip = [x + cos(a) * 9, y + sin(a) * 9];
  const trace = (fat: number, shift: number, first: number, tuft: boolean) => {
    const p = (i: number, side: number, k = 1, on = 0) => {
      const [u, v, b] = joints[i];
      const r = girth[i] * (shift + side * fat * k);
      return [u - sin(b) * r + cos(b) * on, v + cos(b) * r + sin(b) * on] as const;
    };
    c.beginPath();
    c.moveTo(...p(first, 1));
    for (let i = first + 1; i < 9; i++) {
      const b = p(i, 1), m = p(i - 1, 1, 1.1, 8);
      c.quadraticCurveTo(...m, ...b);
    }
    c.quadraticCurveTo(...p(8, 1, 1, 10), tip[0], tip[1]);
    c.quadraticCurveTo(...p(8, -1, 1, 6), ...p(8, -1));
    for (let i = 7; i >= first; i--) {
      if (tuft && i > 1 && i < 8) {
        c.lineTo(...p(i, -1, 1.24, 9));
        c.quadraticCurveTo(...p(i, -1, 1.06, 2), ...p(i, -1, 0.98, -3));
      } else c.lineTo(...p(i, -1));
    }
    c.closePath();
  };
  trace(1, 0, 0, true);
  c.fillStyle = shade;
  c.fill();
  c.lineWidth = KEY;
  c.strokeStyle = plum;
  c.stroke();
  trace(0.74, 0.2, 0, true);
  c.fillStyle = fur;
  c.fill();
  trace(0.24, 0.5, 2, false);
  c.fillStyle = light;
  c.fill();
  if (form !== 'tansy-ember') return;
  trace(0.78, 0.04, 6, true);
  c.fillStyle = gold;
  c.fill();
  // The ember coat sets the end of the tail alight.
  at(c, tip[0], tip[1], a + PI / 2, 1, 1, () => {
    const lick = 1 + 0.16 * sin(t * 17);
    at(c, 0, 8, 0.2 * sin(t * 11), 1.1, lick * 1.1, () => {
      inked(c, '#ff7a22', 'M-17 6Q-26-14-10-26-10-16-4-14-8-34 6-46 4-28 14-20 18-24 17-30 28-10 15 6 0 14-17 6Z', 4.5);
      cut(c, gold, 'M-10 4Q-14-8-6-15-3-6 1-6-1-20 5-29 6-14 12-9 14 0 8 5-1 9-10 4Z');
      cut(c, '#fffbd0', 'M-4 3Q-6-4 1-13 2-4 6-2 6 4-4 3Z');
    });
  });
}

function boot(c: Brush, x: number, y: number, tilt: number, tall: boolean, far: boolean, trim: string) {
  at(c, x, y, tilt, 1, 1, () => {
    inked(c, tall ? (far ? '#5b2c2b' : '#7c3b30') : far ? '#572424' : paw, 'M-10-13Q-13 1-7 1H14Q23 0 17-8 10-14 5-15Z', 5);
    if (tall) line(c, trim, 4.5, -8, -14, 5, -15);
    else line(c, '#a24c3a', 3, 4, -10, 13, -6);
  });
}

function leg(c: Brush, x: number, hip: number, fx: number, fy: number, tilt: number, tall: boolean, far: boolean, trim: string) {
  const kx = (x + fx) / 2 + 3 - fy * 0.22, ky = (hip + fy) / 2 - 2;
  limb(c, far ? shade : fur, tall ? 15 : 13, x, hip, kx, ky, fx - 3, fy - 13);
  boot(c, fx, fy, tilt, tall, far, trim);
}

function arm(c: Brush, x: number, y: number, a: number, reach: number, elbow: number, ink: string, tone: string) {
  const mx = x + cos(a) * reach * 0.5, my = y + sin(a) * reach * 0.5;
  const hx = mx + cos(a + elbow) * reach * 0.55, hy = my + sin(a + elbow) * reach * 0.55;
  limb(c, ink, 12, x, y, mx, my, hx, hy);
  if (tone) line(c, tone, 3.5, x + 2, y - 3, mx + 2, my - 3);
  ring(c, paw, hx, hy, 7.5, 7, 5);
  return [hx, hy];
}

function ribbon(c: Brush, x: number, y: number, a: number, size: number, beat: number, flap: number) {
  for (const k of [1, 0]) {
    at(c, x, y, a + k * 0.34, size, size, () => {
      const w = (u: number) => sin(beat - u * 0.09 - k) * flap * (u / 40);
      c.beginPath();
      c.moveTo(2, -7);
      for (let u = 12; u <= 48; u += 12) c.lineTo(-u, w(u) - 9 - u * 0.06);
      c.lineTo(-41, w(44) + 1);
      c.lineTo(-52, w(52) + 9);
      for (let u = 36; u > 0; u -= 12) c.lineTo(-u, w(u) + 7);
      c.lineTo(2, 7);
      c.closePath();
      c.fillStyle = k ? honey : gold;
      c.fill();
      c.lineWidth = 5;
      c.strokeStyle = plum;
      c.stroke();
      if (!k) line(c, straw, 3, -4, -4, -16, w(16) - 5, -30, w(30) - 6);
    });
  }
}

function satchel(c: Brush, x: number, y: number, a: number, size: number) {
  at(c, x, y, a, size, size, () => {
    cut(c, paper, 'M-9-19L12-24 16-6-6-2Z', plum, 4);
    line(c, '#d8573a', 2.6, -5, -15, 3, -10, 10, -19);
    inked(c, '#9c5328', 'M-18-10H18V9Q18 16 11 16H-11Q-18 16-18 9Z', 5);
    inked(c, '#cf7f3a', 'M-19-12H19V-2Q14 7 0 7T-19-2Z', 5);
    line(c, '#f3b565', 3, -13, -8, 12, -8);
    oval(c, gold, 0, 3, 4.4);
  });
}

interface Look { eyes: 'open' | 'shut' | 'wide' | 'wince'; mouth: 'smile' | 'open' | 'grit'; ears: number; gaze: number }
function head(c: Brush, form: Form, look: Look, t: number, spin: number) {
  const coat = form === 'tansy' ? null : coats[form];
  const ear = (x: number, y: number, a: number, far: boolean) =>
    at(c, x, y, a, 1, 1, () => {
      // Tufted ears: the surest sign of a red squirrel.
      inked(c, far ? shade : fur, 'M-14 9C-20-8-16-22-10-31L-13-44-6-40-2-56 4-41 11-46 9-31C16-20 17-6 13 9Z');
      cut(c, far ? '#7a2a22' : '#94331f', 'M-10-31L-13-44-6-40-2-56 4-41 11-46 9-31 5-24 1-31-3-22-6-30Z');
      cut(c, far ? '#8a3024' : '#ffc08c', 'M-7 5Q-10-10-2-21 8-9 6 5Z');
      if (far) return;
      line(c, light, 3, -12, -3, -12, -13, -9, -22);
      cut(c, fur, 'M-11 3Q0-3 10 3L12 15H-12Z');
    });
  const fold = look.ears;
  ear(23, -25, 0.34 - fold * 1.2, true);
  inked(c, fur,
    'M-37 4C-41-24-20-37 5-37 30-37 44-21 43-3L48 4 42 7Q41 15 34 20L36 27 24 25Q12 32-4 28L-10 34-15 26-27 27-26 20-39 18-34 11-43 8Z');
  // Cream mask, warm shadow, and the light catching her brow.
  cut(c, shade, 'M-37 4Q-38-12-31-21-30 4-14 18L-15 25-26 26-25 20-38 18-33 11-42 8Z');
  cut(c, paper, 'M44-1L47 4 42 7Q40 16 33 20L35 26 24 24Q14 28 5 24-2 14 10 7L20 0Q30-8 44-1Z');
  cut(c, '#ffdcae', 'M-6-7C-6-24 18-24 20-7 18 7-4 8-6-7ZM22-7C22-23 40-23 41-7 40 6 23 6 22-7Z');
  line(c, light, 4.5, -27, -20, -15, -29, 4, -32, 20, -28);
  cut(c, light, 'M22-31Q27-22 27-14L31-28Z');
  oval(c, '#ff9c6e', -7, 13, 8, 5.4);
  oval(c, '#ff9a6b', 37, 13, 4.5, 4);
  const blink = look.eyes === 'shut';
  for (const [x, rx] of [[7, 8.6], [31, 6.4]]) {
    if (blink) line(c, plum, 5, x - rx, -5, x, -1, x + rx, -5);
    else if (look.eyes === 'wince') line(c, plum, 5.5, x - rx, -13, x + (x > 20 ? -4 : 5), -6, x - rx, 1);
    else {
      const ry = look.eyes === 'wide' ? 13 : 11.5;
      oval(c, '#2a1420', x + look.gaze, -7, rx, ry);
      oval(c, '#8d3d22', x + look.gaze + 0.6, -2, rx * 0.62, 5);
      oval(c, '#fffdf0', x + look.gaze + 2.4, -12, rx * 0.42, 4.2);
      oval(c, '#fffdf0', x + look.gaze - 3, -1, 1.7);
    }
  }
  if (look.mouth === 'open') {
    inked(c, '#8e1f2c', 'M14 11Q22 15 31 10 32 22 23 23 15 22 14 11Z', 4);
    cut(c, '#fffdf0', 'M18 12L28 12 27 17H19Z');
    oval(c, '#ff8061', 23, 20, 4, 2.4);
  } else if (look.mouth === 'grit') {
    inked(c, '#fffdf0', 'M12 12H33V19H12Z', 4);
    line(c, plum, 2.4, 19, 12, 19, 19);
    line(c, plum, 2.4, 26, 12, 26, 19);
  } else {
    line(c, plum, 4, 13, 11, 18, 15, 23, 12, 27, 15, 31, 11);
    cut(c, '#fffdf0', 'M20 14H26V20L23 21 20 20Z', plum, 2.4);
  }
  inked(c, '#54202a', 'M18 2Q23-1 29 2 28 9 23 10 19 8 18 2Z', 2);
  line(c, '#c37a6c', 2, 21, 3.5, 25, 3.5);
  if (coat) {
    // Courier's cap: soft crown, short peak, one brass button.
    inked(c, coat.cloth, 'M-31-22C-34-46-12-52 6-51 26-50 41-40 38-22Q14-34-31-22Z');
    cut(c, coat.dark, 'M-31-22Q-32-36-24-42-24-32-14-28Z');
    line(c, coat.light, 4, -14, -44, 4, -47, 18, -45);
    line(c, coat.trim, 5.5, -28, -25, -10, -30, 10, -31, 34, -26);
    inked(c, coat.dark, 'M12-31Q38-33 53-19 38-17 26-20 18-22 12-31Z', 5);
    ring(c, gold, 11, -39, 7, 7, 4);
    if (form === 'tansy-ember') cut(c, '#e1432b', 'M7-37Q7-42 12-45 12-41 15-39 15-34 11-34 8-34 7-37Z');
    else if (form === 'tansy-glide') cut(c, '#5d9a3c', 'M7-37Q9-44 16-43 14-35 7-37Z');
    else cut(c, '#b8651d', 'M8-41H15V-36H8Z');
    if (form === 'tansy-glide') rotor(c, 2, -56, t, spin);
  }
  ear(-22, -23, -0.42 - fold, false);
}

// The maple-seed cap. Two wings that lie back like leaves, or whirl.
function rotor(c: Brush, x: number, y: number, t: number, spin: number) {
  const wing = 'M0 4Q2-8 16-10 48-26 66-10 68 2 52 6 26 12 8 8Z';
  at(c, x, y, 0, 1, 1, () => {
    if (spin > 0.4) {
      faint(c, 0.34, () => oval(c, '#ffe9a3', 0, -9, 72, 13));
    }
    line(c, plum, 9, 0, 8, 0, -8);
    line(c, '#d99a34', 4, 0, 8, 0, -8);
    const a = spin > 0.4 ? cos(t * 34) : 1;
    for (const side of [-1, 1]) {
      const reach = side * (spin > 0.4 ? a || 0.05 : 0.78);
      at(c, 0, -8, spin > 0.4 ? 0 : side * -0.42, reach, spin > 0.4 ? 0.8 : 0.95, () => {
        inked(c, side > 0 ? '#e9a03a' : '#d9762f', wing);
        cut(c, '#ffd56e', 'M14-8Q44-22 62-9 40-13 14-3Z');
        line(c, '#a8501f', 2.6, 12, 2, 34, -4, 56, -5);
      });
    }
    ring(c, '#b9562a', 0, -9, 7, 6, 5);
  });
}

interface Rig {
  form: Form; pose: string; phase: number; rise: number; t: number; squash: number;
}
function tansy(c: Brush, r: Rig) {
  const { form, t, phase } = r;
  const tall = form !== 'tansy';
  const coat = tall ? coats[form as keyof typeof coats] : null;
  const trim = coat ? coat.trim : gold;
  const pose = r.pose;
  const still = pose === 'idle', moving = pose === 'walk' || pose === 'run';
  const air = pose === 'jump' || pose === 'fall' || pose === 'glide' || pose === 'fly' || pose === 'swim';
  const float = pose === 'glide' || pose === 'fly' || pose === 'swim';
  const duck = pose === 'duck' || pose === 'crouch';
  const run = pose === 'run';
  const breath = still ? sin(t * 2.6) : 0;
  const stride = moving ? (run ? 27 : 17) * (tall ? 1.15 : 1) : 0;
  const bob = moving ? abs(sin(phase)) * (run ? 7 : 4) : 0;
  const s = sin(phase), k = cos(phase);
  let hip = tall ? -44 : -22, neck = tall ? -106 : -50, crown = tall ? -141 : -79;
  if (duck) (hip = tall ? -30 : -18), (neck = tall ? -62 : -38), (crown = tall ? -88 : -58);
  const lean =
    pose === 'run' ? 0.17 : pose === 'walk' ? 0.05 : pose === 'jump' ? 0.08 : float ? 0.3 : pose === 'skid' ? -0.26
    : pose === 'hurt' ? -0.3 : pose === 'throw' ? 0.14 : pose === 'push' ? 0.2 : 0;

  c.save();
  // Squash on landing, stretch with speed; the volume stays about the same.
  const flat = r.squash;
  c.scale(1 + flat * 0.2, 1 - flat * 0.18);
  if (air && !float) c.scale(1 - abs(r.rise) * 0.05, 1 + abs(r.rise) * 0.07);
  if (pose === 'hurt') c.rotate(-0.12);
  c.translate(0, -bob);

  // Feet first: everything else hangs from the hips.
  const feet: number[][] = [];
  for (const side of [0, 1]) {
    const f = phase + side * PI;
    if (moving) feet.push([cos(f) * stride + 1, bob - max(0, -sin(f)) * (run ? 21 : 12), sin(f) < 0 ? 0.5 * -sin(f) * cos(f + 0.9) + 0.25 : 0]);
    else if (pose === 'jump') feet.push(side ? [20, -17, -0.35] : [-17, 3, 0.7]);
    else if (pose === 'fall') feet.push(side ? [16, -4 + 3 * sin(t * 12), -0.2] : [-13, -9 - 3 * sin(t * 12), 0.4]);
    else if (float) feet.push(side ? [-14, -6 + 3 * sin(t * 9), 0.9] : [-27, -12 - 3 * sin(t * 9), 1]);
    else if (pose === 'skid') feet.push(side ? [30, 0, -0.32] : [-8, 0, 0]);
    else if (pose === 'hurt') feet.push(side ? [24, -14, -0.6] : [0, 0, 0.2]);
    else if (pose === 'throw') feet.push(side ? [17, 0, 0] : [-17, 0, 0.2]);
    else feet.push(side ? [11, 0, 0] : [-11, 0, 0]);
  }
  const hx = float ? -8 : pose === 'skid' ? 4 : 0;
  const tx = hx - (tall ? 13 : 19), ty = hip + (tall ? 4 : 1);
  // Tail: heading is the way it leaves the hips.
  const [aim, curl, wave] = run ? [PI + 0.02, 0.4, 0.19]
    : pose === 'walk' ? [PI, 0.86, 0.1]
    : pose === 'jump' ? [PI - 0.72, 0.42, 0.08]
    : pose === 'fall' ? [PI + 0.42, 0.8, 0.12]
    : float ? [PI - 0.24, 0.26, 0.17]
    : pose === 'skid' ? [PI + 0.3, 1.05, 0.05]
    : pose === 'hurt' ? [PI + 0.5, 0.5, 0.2]
    : [PI - 0.04, 1, 0.05];
  at(c, tx, ty, 0, tall ? 1.2 : 1, tall ? 1.2 : 1, () =>
    tail(c, aim + (air ? r.rise * 0.2 : 0), curl, wave, moving ? phase * 2 : t * (float ? 14 : 2.2), form, t));

  const sway = moving ? k : 0;
  const sx = hx + sin(lean) * (hip - neck) + (tall ? 3 : 2), sy = neck + 15 + breath;
  const reach = tall ? 40 : 25;
  const sleeve = coat ? coat.cloth : fur, sleeveFar = coat ? coat.dark : shade;
  // Angles from "straight right"; near arm swings against the near leg.
  const arms = pose === 'jump' ? [2.5, -1.05] : pose === 'fall' ? [3.6, -0.5]
    : float ? [-0.25, -0.05] : pose === 'hurt' ? [3.7, -0.7] : pose === 'skid' ? [0.4, 2.7]
    : pose === 'throw' ? [2.6, -0.1] : pose === 'win' ? [2.4, -0.95 + 0.12 * sin(t * 8)]
    
    : duck ? [0.7, 0.4] : moving ? [1.57 + sway * (run ? 1.15 : 0.6), 1.57 - sway * (run ? 1.15 : 0.6)] : [1.25, 1.9 + breath * 0.04];
  const crook = moving ? (run ? -1.2 : -0.5) : pose === 'win' || pose === 'jump' ? 0.2 : -0.35;
  const far = () => arm(c, sx + 9, sy + 1, arms[1], reach * (pose === 'win' ? 1.4 : 1), crook, sleeveFar, '');
  if (pose !== 'win') far();
  leg(c, hx + 6, hip, feet[1][0], feet[1][1], feet[1][2], tall, true, trim);

  c.save();
  c.translate(hx, hip);
  c.rotate(lean);
  c.scale(1 + breath * 0.012, 1 + breath * 0.012);
  if (coat) {
    const h = neck - hip;
    at(c, 0, 0, 0, 1, h / -62, () => {
      inked(c, coat.cloth, 'M-29 12Q-29-34-15-64H17Q31-34 31 10 2 24-29 12Z');
      cut(c, coat.dark, 'M-29 12Q-29-34-15-64H-7Q-17-28-14 16Z');
      cut(c, coat.light, 'M9-62H16Q28-36 28-8 24-36 9-62Z');
      line(c, trim, 5.5, -28, 11, -10, 16, 10, 16, 30, 9);
      for (const y of [-40, -22, -4]) oval(c, trim, 17 + (y + 40) * 0.09, y, 3.6);
    });
  } else {
    const h = (neck - hip) / -28;
    at(c, 0, 0, 0, 1, h, () => {
      inked(c, fur, 'M-23 8Q-31-16-14-34H14Q31-16 25 6 2 18-23 8Z');
      cut(c, shade, 'M-23 8Q-31-16-14-34H-6Q-20-14-10 12Z');
      cut(c, paper, 'M3 11Q24 8 24-10 20-28 10-32-4-10 3 11Z');
    });
  }
  c.restore();
  leg(c, hx - 5, hip, feet[0][0], feet[0][1], feet[0][2], tall, false, trim);

  // Strap and bag ride on the near hip.
  const bx = hx - (tall ? 9 : 8) + sin(lean) * 6, by = hip - (tall ? 6 : 1) + bob * 0.5;
  line(c, plum, 8.5, sx + 8, neck + 8, bx, by - 6);
  line(c, '#cf7f3a', 4, sx + 8, neck + 8, bx, by - 6);
  satchel(c, bx, by, (moving ? s * 0.16 : 0) + (air ? -r.rise * 0.12 : 0), tall ? 0.98 : 0.74);

  // Neckerchief, the yellow of a tansy flower.
  const nx = sx - 2, ny = neck + 3;
  const streaming = moving || air || pose === 'skid';
  ribbon(c, nx - 13, ny + 1, (streaming ? 0.12 : -0.95) + (air ? -r.rise * 0.6 : 0) + (pose === 'jump' ? -0.5 : 0) + (pose === 'fall' ? 0.7 : 0),
    tall ? 0.95 : 0.78, t * (streaming ? 15 : 2.4), streaming ? 6 : 2);
  at(c, nx + 2, ny, lean * 0.6, tall ? 1.05 : 1, 1, () => {
    inked(c, gold, 'M-21-8Q0 0 22-9 28 2 21 9 2 18-20 9-27 0-21-8Z', 5);
    line(c, straw, 3.6, -15, -2, 0, 3, 15, -1);
    cut(c, honey, 'M-20 9Q2 17 21 9 23 6 23 3 2 13-22 4Z');
  });

  const look: Look = {
    eyes: pose === 'hurt' ? 'wince' : pose === 'win' ? 'shut' : air && !float ? 'wide' : (still || duck) && t % 3.4 > 3.24 ? 'shut' : 'open',
    mouth: pose === 'jump' || pose === 'win' || float ? 'open' : pose === 'hurt' || pose === 'skid' ? 'grit' : 'smile',
    ears: pose === 'jump' ? 0.5 : run ? 0.35 : pose === 'fall' ? -0.28 : float ? 0.4 : pose === 'hurt' ? 0.7 : still ? 0.03 * sin(t * 2.6) : 0,
    gaze: pose === 'fall' ? 1 : 0,
  };
  at(c, hx + sin(lean) * (hip - crown) * 0.92 + 1, crown + breath * 1.2, lean * 0.45 + (moving ? s * 0.03 : 0) + (pose === 'jump' ? -0.12 : 0) + (float ? -0.2 : 0),
    0.98, 0.98, () => head(c, form, look, t, float ? 1 : 0));

  if (pose === 'win') {
    // Delivered.
    const [px, py] = far();
    at(c, px + 5, py - 13, 0.18 + 0.1 * sin(t * 8), 1, 1, () => {
      inked(c, paper, 'M-20-15H20V12H-20Z', 5);
      line(c, '#d8573a', 3.4, -18, -13, 0, 1, 18, -13);
      oval(c, '#d8573a', 0, 2, 4.4);
    });
  }
  arm(c, sx - 8, sy + 3, arms[0], reach, crook, sleeve, coat ? coat.light : light);
  c.restore();
}

// Creatures. `step` runs 0..1 through one cycle and is quantised by the caller.
function snail(c: Brush, step: number, hurt: boolean) {
  const w = sin(step * TAU);
  const s = 1 + 0.07 * w;
  at(c, 0, 0, 0, s, 1, () => {
    inked(c, '#f3c878', 'M-54 0Q-56-7-40-12L4-18Q24-20 27-42 28-58 42-58 58-57 56-40 55-14 44-4 38 1 26 0Z');
    cut(c, '#d8924a', 'M-50 0Q-40-6-8-5 24-4 36-12 48-20 51-36 55-14 44-4 38 1 26 0Z');
    line(c, '#ffe9b0', 4, 32, -26, 34, -46, 41, -52);
  });
  for (const [x, a, l] of [[50, 0.3, 19], [38, -0.12, 22]]) {
    const sway = a + 0.1 * w;
    const ex = x + sin(sway) * l, ey = -52 - cos(sway) * l;
    limb(c, '#f3c878', 6, x, -50, ex, ey);
    ring(c, '#fffbe8', ex, ey - 2, 8.5, 9, 5);
    if (hurt) line(c, plum, 3, ex - 4, ey - 5, ex + 4, ey + 2);
    else {
      oval(c, plum, ex + 2.5, ey - 1, 4, 4.6);
      cut(c, '#d8924a', `M${ex - 8} ${ey - 3}Q${ex - 6} ${ey - 11} ${ex} ${ey - 11}T${ex + 8} ${ey - 4}Z`);
    }
  }
  line(c, plum, 4, 43, -30, 50, -31, 54, -34);
  oval(c, '#f0874e', 42, -36, 4.5, 3.5);
  at(c, -12, -10 - 1.5 * w, -0.06 + 0.03 * w, 1, 1, () => whorl(c, 0));
}

// The shell sits on its lip at the origin; `turn` rolls the spiral round.
function whorl(c: Brush, turn: number) {
  c.save();
  c.translate(0, -37);
  ring(c, '#1c6f7a', 0, 0, 41, 38);
  c.save();
  c.beginPath();
  c.ellipse(0, 0, 38, 35, 0, 0, TAU);
  c.clip();
  oval(c, '#2c9a96', -4, -5, 37, 34);
  c.rotate(turn);
  // Cream bands that wind in with the spiral.
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7;
    cut2(c, '#ffe2a0', a, 41, a + 0.27, 41, a + 0.75, 17, a + 0.62, 15);
  }
  c.beginPath();
  for (let i = 0; i <= 44; i++) {
    const a = i * 0.29, r = 41 - i * 0.92;
    const x = cos(-a) * r, y = sin(-a) * r;
    if (i) c.lineTo(x, y);
    else c.moveTo(x, y);
  }
  c.lineWidth = 6;
  c.strokeStyle = '#124650';
  c.stroke();
  oval(c, '#f08a4b', 0, 0, 7);
  c.restore();
  line(c, '#a8ead6', 5, -30, -10, -23, -22, -11, -29);
  c.restore();
  inked(c, '#ffd98c', 'M-36-8Q0 6 37-8 41 1 30 2H-30Q-41 1-36-8Z', 5);
}
// A curved band between two polar points.
function cut2(c: Brush, ink: string, a: number, r: number, b: number, s: number, d: number, u: number, e: number, v: number) {
  c.fillStyle = ink;
  c.beginPath();
  c.moveTo(cos(a) * r, sin(a) * r);
  c.lineTo(cos(b) * s, sin(b) * s);
  c.quadraticCurveTo(cos(b + 0.3) * (s + u) * 0.55, sin(b + 0.3) * (s + u) * 0.55, cos(d) * u, sin(d) * u);
  c.lineTo(cos(e) * v, sin(e) * v);
  c.quadraticCurveTo(cos(a + 0.2) * (r + v) * 0.52, sin(a + 0.2) * (r + v) * 0.52, cos(a) * r, sin(a) * r);
  c.fill();
}

function burr(c: Brush, step: number) {
  const w = sin(step * TAU);
  for (const side of [-1, 1]) {
    const f = step * TAU + (side > 0 ? 0 : PI);
    boot(c, side * 15 + cos(f) * 9, -max(0, -sin(f)) * 8, 0, false, side < 0, '');
  }
  at(c, 0, -48 + abs(w) * -3, w * 0.09, 1, 1, () => {
    // Hooked spines first, longest at the crown.
    for (let i = 0; i < 17; i++) {
      const a = (i / 17) * TAU + 0.12;
      const up = -sin(a);
      at(c, 0, 0, a, 1, 1, () => {
        const l = 50 + 7 * max(0, up) + (i % 2) * 4;
        inked(c, '#fff0bd', `M26-9L${l - 8}-4Q${l + 3}-3 ${l + 2} 6 ${l - 5} 2 ${l - 12} 5L26 10Z`, 5);
        cut(c, '#8c9a2c', `M24-8L${l - 17}-4 ${l - 21} 5 24 9Z`);
      });
    }
    ring(c, '#6f8026', 0, 0, 35, 34);
    cut(c, '#a3b338', 'M-31-4Q-29-31 0-32 26-31 31-6 12-18-6-16-22-14-31-4Z');
    line(c, '#d9dd66', 4, -23, -14, -13, -24, 2, -27);
    for (const [x, y] of [[-20, 13], [-12, 23], [1, 26], [14, 23], [24, 12], [-27, 2]]) cut(c, '#4d5a21', `M${x - 4} ${y - 3}L${x} ${y + 5} ${x + 4} ${y - 3}Z`);
    // Thistle tuft.
    inked(c, '#d13a6a', 'M-15-29L-24-54-13-45-8-62 1-47 11-61 13-45 24-51 15-28Q0-36-15-29Z', 5);
    cut(c, '#ff8a9b', 'M-7-34L-7-51 0-39 9-52 9-34 0-37Z');
    for (const [x, r] of [[2, 9], [22, 7.5]]) {
      ring(c, '#fffbe8', x, -1, r, r + 1, 4.5);
      oval(c, plum, x + 2, 1, 3.8, 4.6);
    }
    line(c, plum, 6.5, -9, -15, 9, -7);
    line(c, plum, 6.5, 33, -14, 17, -7);
    line(c, plum, 4.5, 4, 18, 11, 13, 17, 16, 24, 12);
  });
}

function puffball(c: Brush, squash: number, blink: boolean) {
  // squash: -1 tall and airborne, +1 flat on the ground.
  const sx = 1 + squash * 0.16, sy = 1 - squash * 0.18;
  for (const side of [-1, 1]) boot(c, side * 15 - 2, squash < -0.3 ? 5 : 0, squash < -0.3 ? 0.5 : 0, false, side < 0, '');
  at(c, 0, -5, 0, sx, sy, () => {
    inked(c, '#caa27a', 'M-20 2Q-27-20-21-30H21Q27-20 20 2 0 9-20 2Z');
    inked(c, '#f7e6c0', 'M-50-40C-56-78-28-100 0-100 30-100 56-78 50-42 46-20 24-14 0-14-26-14-46-20-50-40Z');
    cut(c, '#dfb988', 'M-50-40Q-52-56-46-68-44-34-14-28 20-24 50-46 47-20 24-14 0-14-26-14-46-20-50-40Z');
    cut(c, '#8c5278', 'M-10-99Q0-88 13-99 6-101 0-100-6-101-10-99Z');
    for (const [x, y, r] of [[-29, -79, 7.5], [-10, -85, 5], [27, -83, 6.5], [-41, -58, 4.6], [41, -62, 5], [9, -75, 4], [-22, -64, 3.4]]) {
      oval(c, '#b4719a', x, y, r, r * 0.84);
      oval(c, '#8c5278', x + 1, y + 1, r * 0.55, r * 0.45);
    }
    line(c, '#fffbe8', 4.5, -38, -72, -28, -88, -12, -94);
    for (const [x, r] of [[4, 7.5], [28, 6]]) {
      if (blink) line(c, plum, 4.5, x - r, -50, x, -47, x + r, -50);
      else {
        oval(c, plum, x, -50, r, r * 1.35);
        oval(c, '#fffdf0', x + 2, -55, r * 0.4);
      }
    }
    line(c, plum, 4.5, -6, -66, 8, -62);
    line(c, plum, 4.5, 34, -66, 23, -62);
    oval(c, '#ef8f72', -9, -38, 7, 4.5);
    oval(c, '#ef8f72', 38, -40, 5, 4);
    inked(c, '#7a2435', 'M9-37Q16-33 24-38 24-27 16-27 10-28 9-37Z', 3.5);
  });
}

function crow(c: Brush, step: number, down: boolean) {
  const beat = step * TAU, lift = sin(beat);
  const wing = (far: boolean) =>
    at(c, far ? 3 : -5, -50, far ? 0.1 : -0.06, 1, down ? -0.7 : 1, () => {
      const a = -0.24 - lift * 0.95;
      c.rotate(-a - 0.1);
      c.scale(1, 1);
      const ink = far ? '#252a48' : '#39436c';
      inked(c, ink, 'M-10 9C-2-22-22-44-54-62L-50-49-68-54-59-40-75-39-62-28-74-20-58-14-62-3-42-3-20 13Z');
      if (!far) {
        cut(c, '#6d7db0', 'M-14-2C-8-22-26-40-49-54L-45-44-40-39-26-22Z');
        line(c, '#a9b8df', 3.4, -17, -26, -30, -41, -45, -51);
      }
    });
  wing(true);
  // The mail thief always has somebody's letter.
  at(c, -2, -20, 0.16 + 0.1 * lift, 1, 1, () => {
    cut(c, paper, 'M-23-5H23V24H-23Z', plum, 5);
    line(c, '#d8573a', 3.6, -21, -3, 0, 12, 21, -3);
    oval(c, '#d8573a', 0, 13, 4.5);
    line(c, plum, 6, -8, -14, -5, -3, 2, -4);
    line(c, plum, 6, 6, -14, 8, -3, 14, -5);
  });
  inked(c, '#2c3355', 'M-30-41L-64-34-52-29-68-20-48-20-54-11-26-22Z');
  inked(c, '#323b63', 'M-34-32Q-26-58 6-66 18-82 37-78 54-74 53-58 50-40 28-24 4-12-18-20-30-24-34-32Z');
  cut(c, '#4d5a8a', 'M-26-34Q-14-54 12-60 24-74 38-72 26-62 18-48 0-34-26-34Z');
  cut(c, '#252a48', 'M-30-27Q0-20 28-35 44-44 51-56 48-38 28-24 4-12-18-20Z');
  inked(c, '#f3a734', 'M48-67Q70-66 78-51 64-53 49-53Z', 5);
  cut(c, '#c96a22', 'M50-57Q64-58 78-51 64-53 49-53Z');
  ring(c, '#fffbe8', 38, -62, 8.5, 8.5, 4);
  oval(c, plum, 41, -61, 4.2, 4.8);
  line(c, plum, 6, 26, -74, 46, -66);
  inked(c, '#323b63', 'M24-76L14-90 26-85 28-95 36-79Z', 4);
  wing(false);
}

function snapper(c: Brush, step: number, open: number) {
  // An old marsh turtle. The neck runs down out of sight into its log.
  const sway = sin(step * TAU);
  c.save();
  c.transform(1, 0, sway * 0.05, 1, 0, 0);
  inked(c, '#7f9a4c', 'M-33 30V6C-25-26-36-52-24-86L24-88C34-58 26-30 33 6V30Z');
  cut(c, '#57703a', 'M-33 30V6C-25-26-36-52-24-86H-11C-22-54-13-30-18 6V30Z');
  cut(c, '#f2d58d', 'M8 30V6C10-26 6-58 10-86L24-88C34-58 26-30 33 6V30Z');
  for (let i = 0; i < 5; i++) line(c, '#c79d5e', 4, 10, -68 + i * 19, 20, -64 + i * 19, 29, -69 + i * 19);
  for (let i = 0; i < 4; i++) cut(c, '#4c6134', `M${-31 + (i % 2)} ${-70 + i * 19}l-12 2 7 7-4 8 11-3Z`, plum, 4);
  // Head in profile, tipped up at whatever is overhead.
  c.translate(-6, -104 + sway * 2);
  c.rotate(-0.22 - open * 0.3);
  at(c, -14, 8, open * 0.62, 1, 1, () => {
    inked(c, '#8ea957', 'M-14-2L56-4Q64 4 54 12 34 28 6 27-18 24-22 8Z');
    cut(c, '#f2d58d', 'M-6 16Q24 22 56 6 38 26 8 26-6 24-6 16Z');
    cut(c, '#f0b645', 'M30-4L56-5Q64 4 54 12 42 14 34 8Z', plum, 4.5);
    cut(c, '#c2324a', 'M-2-3L30-4 34 4Q14 10-2-3Z');
  });
  inked(c, '#8ea957', 'M-38 14C-50-16-34-46 0-48 30-46 48-34 56-14L58 10Q48 4 42-2 20 6-14 9-22 18-38 14Z');
  cut(c, '#57703a', 'M-38 14C-46-6-42-24-32-35-34-10-24 0-14 9Q-22 18-38 14Z');
  cut(c, '#f0b645', 'M34-29Q50-24 56-14L58 12Q48 5 42-2L26-1Q28-20 34-29Z', plum, 4.5);
  line(c, '#fff0b0', 4, 41, -22, 48, -14, 50, -7);
  line(c, '#c8d777', 4.5, -24, -34, -12, -41, 6, -42);
  for (const [x, y, r] of [[-22, -20, 5], [-28, -6, 4], [-14, -30, 3.6]]) oval(c, '#57703a', x, y, r);
  ring(c, '#ffdf6b', 8, -20, 11, 10.5, 5);
  oval(c, plum, 11, -19, 4.4, 7);
  oval(c, '#fffdf0', 9, -23, 2.4);
  inked(c, '#7f9a4c', 'M-10-28Q4-42 27-26L23-20Q8-28-8-20Z', 4.5);
  line(c, plum, 3.6, 38, -20, 41, -18);
  c.restore();
}

function hoof(c: Brush, x: number, y: number, far: boolean, tilt = 0) {
  at(c, x, y, tilt, 1, 1, () => {
    if (far) inked(c, '#3f2830', 'M-25-60H22L25-12H-24Z', 8);
    else {
      // The near haunch runs up into the flank, so only its sides are inked.
      cut(c, '#6b443b', 'M-40-84Q-42-40-25-12H26Q42-40 39-84 0-100-40-84Z');
      cut(c, '#4b2e33', 'M14-12H26Q42-40 39-84L26-88Q30-44 14-12Z');
      line(c, plum, 8, -38, -58, -34, -34, -25, -12);
      line(c, plum, 8, 38, -58, 34, -34, 26, -12);
    }
    inked(c, far ? '#c39a6a' : '#efc684', 'M-27-18H26L30 1H4L1-9-3 1H-31Z', 7);
  });
}
const moss = '#7ba23a';
function boar(c: Brush, pose: string, phase: number, t: number) {
  const charge = pose === 'charge' || pose === 'run', paws = pose === 'paw', leap = pose === 'jump';
  const dizzy = pose === 'stunned' || pose === 'stun' || pose === 'hurt';
  const flop = pose === 'squashed' || pose === 'defeated' || pose === 'dead';
  const asleep = pose === 'sleep', spent = pose === 'rest', angry = charge || paws || pose === 'thorn';
  const walk = pose === 'walk' || charge;
  const step = charge ? 34 : 17;
  const breath = sin(t * (charge ? 13 : spent ? 7 : asleep ? 1.6 : 2.2)) * (spent ? 2.4 : asleep ? 1.8 : 1);
  const bob = walk ? abs(sin(phase)) * (charge ? 15 : 6) : breath * 2;
  c.save();
  if (flop) c.scale(1.08, 0.62);
  const foot = (x: number, i: number, far: boolean) => {
    const f = phase + i * PI;
    if (walk) hoof(c, x + cos(f) * step, -max(0, -sin(f)) * (charge ? 26 : 12), far, sin(f) < 0 ? 0.3 : 0);
    else if (leap) hoof(c, x + (x > 0 ? 14 : -14), -6, far, x > 0 ? -0.4 : 0.45);
    else if (paws && !far && x > 0) hoof(c, x + 22 * sin(t * 11), -max(0, cos(t * 11)) * 16, far, 0.25 * cos(t * 11));
    else hoof(c, x, 0, far);
  };
  foot(-74, 1, true);
  foot(74, 0, true);
  c.translate(0, -bob);
  if (charge) c.rotate(0.05 + 0.03 * sin(phase));
  // Tail, then the great hump.
  at(c, -146, -112, 0.3 * sin(t * 6), 1, 1, () => {
    line(c, plum, 17, 0, 0, -18, -12, -20, -34);
    line(c, '#6b443b', 8, 0, 0, -18, -12, -20, -34);
    inked(c, '#3a2430', 'M-26-30L-36-58-22-50-16-66-10-30Z', 6);
  });
  inked(c, '#6b443b', 'M-150-74C-162-150-118-206-48-216 22-224 92-196 122-146L128-54Q90-26 20-24L-92-26Q-140-34-150-74Z', 8);
  cut(c, '#4b2e33', 'M-150-74Q-152-110-142-138-126-72-52-58 40-46 126-78L128-54Q90-26 20-24L-92-26Q-140-34-150-74Z');
  for (const [x, y] of [[-116, -84], [-86, -66], [-52, -76], [-14, -62], [22, -74], [-100, -112], [-60, -108]])
    line(c, '#87584a', 6, x, y, x + 6, y + 13);
  // Something has been growing on him for a long time.
  at(c, -66, -206, -0.12 + 0.015 * breath, 1, 1, () => {
    line(c, plum, 16, 0, 8, 0, -22);
    line(c, '#8b5a3a', 7, 0, 8, 0, -22);
    inked(c, '#1f6a4c', 'M0-132L-20-94-12-96-31-64-20-67-40-28Q0-10 40-28L20-67 31-64 12-96 20-94Z', 7);
    cut(c, '#3f9a5b', 'M0-128L-17-95-8-98-27-65-14-68-34-31-6-26-2-60Z');
    cut(c, '#a9cf55', 'M0-126L-13-101-4-108ZM-10-90L-23-67-10-76ZM-14-60L-31-33-14-46Z');
  });
  at(c, 0, -214, 0.16, 1, 1, () => {
    inked(c, '#f3dfb4', 'M-8 10V-18H9V12Z', 6);
    inked(c, '#d8452f', 'M-28-14Q-26-46 2-46 29-44 29-14 0-6-28-14Z', 6);
    oval(c, paper, -10, -28, 6, 4.6);
    oval(c, paper, 10, -33, 5, 4);
    oval(c, paper, 18, -20, 4, 3);
  });
  inked(c, moss,
    'M-148-98C-156-160-112-208-46-218 26-226 92-198 122-146L112-118 97-140 88-112 71-138 56-116 40-150 22-118 4-146-14-126-30-156-48-122-66-148-84-116-101-138-116-104-131-122Z', 8);
  cut(c, '#4f7a2f', 'M-144-116L-131-122-116-104-101-138-84-116-66-148-48-122-30-156-14-126 4-146 22-118 40-150 56-116 71-138 88-112 97-140 112-118 118-140 98-158 80-142 60-164 42-166 22-148-2-164-28-172-48-148-70-164-100-154-120-134-136-140Z');
  for (const [x, y, w] of [[-108, -176, 26], [-22, -205, 34], [44, -196, 30], [84, -170, 16], [-132, -146, 12]])
    line(c, '#c9dd62', 7, x - w / 2, y + 6, x, y, x + w / 2, y + 4);
  if (pose === 'thorn') {
    // His back is up. Nobody lands on this.
    for (let i = 0; i < 9; i++) {
      const u = i / 8, x = mix(-138, 100, u), y = -120 - 104 * sin(mix(0.16, 0.86, u) * PI) ** 0.8;
      const h = 50 + 7 * sin(t * 9 + i * 1.7) + (i % 2) * 10;
      at(c, x, y, mix(-0.85, 0.62, u), 1, 1, () => {
        c.scale(1, h / 50);
        inked(c, '#b03348', 'M-12 10Q-5-20 2-52 8-20 13 10Z', 6);
        cut(c, '#ffe9b8', 'M-3-22L2-49 6-22Z');
      });
    }
  }
  for (const [x, y] of [[-92, -168], [28, -184], [66, -176]]) {
    oval(c, '#ffd96b', x, y, 6);
    oval(c, '#e8932b', x, y, 2.6);
  }
  foot(-98, 0, false);
  foot(48, 1, false);

  // Head: a brow like a rockslide, a snout like a barrel.
  const dip = asleep ? 34 : charge ? 26 : paws ? 20 : spent ? 24 : dizzy ? 14 : 0;
  at(c, 104, -112 + dip + breath * 2, (charge || paws ? 0.24 : asleep ? 0.16 : leap ? -0.22 : 0) + (dizzy ? 0.14 * sin(t * 7) : 0), 1, 1, () => {
    inked(c, '#54343a', 'M2-62L-10-104 14-96 34-60Z', 7);
    inked(c, '#744a3e', 'M-52-34C-50-74-12-88 26-72 48-62 58-44 62-24L68 34Q48 64 4 60-46 54-56 10Z', 8);
    cut(c, '#553539', 'M-56 10Q-54-10-48-24-34 28 14 36 44 38 68 24V34Q48 64 4 60-46 54-56 10Z');
    inked(c, '#a5694f', 'M20-26Q50-38 72-28 90-12 86 22 74 40 44 36 20 28 14 4 12-16 20-26Z', 7);
    inked(c, '#d9926c', 'M60-30Q86-28 90 0 90 28 70 32 52 24 50-2 52-24 60-30Z', 7);
    oval(c, plum, 66, -7, 5, 9);
    oval(c, plum, 80, -3, 4, 8);
    line(c, '#f7c39a', 4.5, 58, -19, 66, -24, 74, -22);
    // Mouth and tusks.
    line(c, plum, 7, 4, 32, 22, 42, 50, 44, 68, 38);
    inked(c, '#fff0c9', 'M18 42Q-2 26 4-10 12 14 38 26 40 38 34 44Z', 6);
    cut(c, '#dcb47c', 'M18 42Q4 30 4 10 14 28 38 32 38 40 34 44Z');
    inked(c, '#fff0c9', 'M58 40Q58 18 80 6 80 24 74 40Z', 6);
    if (dizzy || flop) {
      oval(c, paper, -4, -19, 16, 14);
      line(c, plum, 6, -12, -26, 4, -12);
      line(c, plum, 6, 4, -27, -12, -11);
    } else if (asleep) line(c, plum, 7, -20, -22, -6, -15, 10, -22);
    else {
      oval(c, '#321620', -5, -21, 17, 14);
      oval(c, angry ? '#ff5a2e' : '#ffcf4a', 0, -19, 9, 8);
      oval(c, plum, 3, -18, 3.6, 5);
      oval(c, '#fffdf0', 0, -22, 2.2);
    }
    inked(c, moss, 'M-46-46Q-20-68 10-48L34-28Q10-34-8-32-34-28-46-46Z', 7);
    cut(c, '#c9dd62', 'M-38-47Q-18-60 6-47L14-40Q-14-48-38-47Z');
    inked(c, '#744a3e', 'M-34-56Q-68-92-50-116-28-108-10-68Z', 7);
    cut(c, '#c67a5e', 'M-32-66Q-50-88-45-103-30-94-18-72Z');
    // Beard.
    inked(c, '#4f7a2f', 'M-42 38L-48 74-32 62-24 88-10 66 4 84 12 56Z', 7);
    cut(c, moss, 'M-36 42L-38 60-28 52-22 70-12 54 0 68 4 54Z');
  });
  if (charge || paws || spent) {
    for (let i = 0; i < 3; i++) {
      const u = (t * 2.4 + i / 3) % 1;
      faint(c, 1 - u, () => oval(c, paper, 206 + u * 48, -96 - u * 22 + i * 7, 7 + u * 15));
    }
  }
  if (asleep) {
    for (let i = 0; i < 3; i++) {
      const u = (t * 0.3 + i / 3) % 1, s = 0.7 + u;
      faint(c, sin(u * PI) * 1.4, () =>
        at(c, 150 + u * 40 + 9 * sin(u * 9), -190 - u * 110, 0.14, s, s, () => {
          line(c, plum, 13, -10, -13, 10, -13, -10, 11, 10, 11);
          line(c, paper, 5.5, -10, -13, 10, -13, -10, 11, 10, 11);
        }));
    }
  }
  if (dizzy) {
    for (let i = 0; i < 4; i++) {
      const a = t * 4 + (i * TAU) / 4;
      glint(c, 110 + cos(a) * 66, -232 + sin(a) * 15, 13, gold);
    }
  }
  c.restore();
}

// Things to pick up, stand on and post letters in. Origin at the centre of the box.
function seal(c: Brush) {
  inked(c, '#c0392b', 'M-20 22L-32 58-17 51-8 64 2 30ZM20 22L32 58 17 51 8 64-2 30Z', 5);
  c.beginPath();
  for (let i = 0; i <= 28; i++) {
    const a = (i / 28) * TAU, r = i % 2 ? 41 : 48;
    if (i) c.quadraticCurveTo(cos(a - 0.11) * 49, sin(a - 0.11) * 49 - 6, cos(a) * r, sin(a) * r - 6);
    else c.moveTo(cos(a) * r, sin(a) * r - 6);
  }
  c.closePath();
  c.fillStyle = '#ffbe2e';
  c.fill();
  c.lineWidth = KEY;
  c.strokeStyle = plum;
  c.stroke();
  oval(c, '#ffe07a', -3, -9, 37);
  oval(c, '#e2901f', 1, -4, 33);
  oval(c, '#ffc437', 0, -6, 32);
  // Stamped with a fir and its star.
  cut(c, '#a85a17', 'M2-29L-9-13-4-14-15 1-8 0-18 14H-1V21H6V14H21L11 0 18 1 8-14 13-13Z');
  cut(c, '#fff0a8', 'M0-32L-11-16-6-17-17-2-10-3-20 11H-3V18H3V11H19L9-3 16-2 6-17 11-16Z');
  line(c, '#fffbe2', 5, -33, -18, -26, -30, -15, -38);
}
function spark(c: Brush, t: number) {
  at(c, 0, 0, t * 9, 1, 1, () => {
    inked(c, '#ff6a22', 'M0-31Q4-12 14-18 10-5 30 0 11 4 17 15 4 11 0 31-4 11-15 17-11 4-30 0-10-5-16-15-4-11 0-31Z', 5);
    cut(c, gold, 'M0-20Q3-7 9-10 6-3 20 0 7 3 10 9 3 7 0 20-3 7-9 10-7 3-20 0-6-3-9-9-3-7 0-20Z');
    oval(c, '#fffbd0', 0, 0, 7);
  });
}
// Bouncy mushroom, feet at the origin. `press` flattens it.
function spring(c: Brush, press: number) {
  inked(c, '#f5e2b8', `M-22 0Q-26-18-18-${34 - press * 22}H18Q26-18 22 0Z`);
  cut(c, '#d9ae78', `M6 0Q12-16 6-${34 - press * 22}H18Q26-18 22 0Z`);
  for (let i = 0; i < 2; i++) line(c, plum, 3.4, -19, -8 - i * (9 - press * 5), 0, -4 - i * (9 - press * 5), 19, -8 - i * (9 - press * 5));
  at(c, 0, -24 + press * 20, 0, 1 + press * 0.12, 1 - press * 0.42, () => {
    inked(c, '#7b1f2e', 'M-62-8Q0 16 62-8 60 8 0 9-60 8-62-8Z', 5);
    inked(c, '#e2402f', 'M-66-10C-66-42-36-60 0-60 38-60 66-42 66-10 40 4-40 4-66-10Z');
    cut(c, '#a92632', 'M-66-10Q-66-18-63-26-40-4 4-6 44-8 65-20 67-14 66-10 40 4-40 4T-66-10Z');
    line(c, '#ff8d5c', 5, -49, -34, -33, -47, -12, -53);
    for (const [x, y, r] of [[-32, -28, 10], [4, -38, 12], [38, -26, 9], [-6, -12, 7], [-54, -14, 5]]) oval(c, '#fff4d8', x, y, r, r * 0.74);
  });
}
function lift(c: Brush, w: number) {
  // A slung raft of birch logs, any width, in world units, top left at the origin.
  const n = max(2, round(w / 14)), s = w / n;
  for (const x of [w * 0.18, w * 0.82]) {
    line(c, plum, 4, x, 14, x, 20);
    cut(c, moss, `M${x - 7} 15L${x - 4} 24 ${x} 18 ${x + 4} 26 ${x + 7} 15Z`, plum, 1.4);
  }
  cut(c, '#b3713a', `M2 8H${w - 2}V16H2Z`, plum, 1.6);
  for (let i = 0; i < n; i++) {
    oval(c, '#e9c58c', (i + 0.5) * s, 6, s / 2 - 0.2, 6);
    c.lineWidth = 1.6;
    c.strokeStyle = plum;
    c.stroke();
    oval(c, '#fff0cc', (i + 0.5) * s - 0.8, 5, s / 2 - 2.6, 3.7);
    oval(c, '#cf9a58', (i + 0.5) * s, 6, s * 0.17, 1.9);
  }
  for (const x of [w * 0.18, w * 0.82]) {
    for (const u of [-2.6, 0, 2.6]) {
      line(c, plum, 3.2, x + u, 0.4, x + u - 1, 15.4);
      line(c, '#f2d79c', 1.7, x + u, 0.4, x + u - 1, 15.4);
    }
  }
}
// Trail mailbox, feet at the origin, in quarter units.
function post(c: Brush, lit: boolean, t: number) {
  if (lit) halo(c, '#ffd65a', 0, -134, 150 + 6 * sin(t * 5));
  inked(c, '#8d5132', 'M-10 2L-8-104H8L11 2Z');
  cut(c, '#c07c44', 'M-6 0L-4-104H1L0 0Z');
  inked(c, moss, 'M-26 3Q-24-14-13-13-8-24 3-15 16-20 17-9 27-9 27 3Z', 5);
  cut(c, '#c9dd62', 'M-20-2Q-16-10-9-8-3-16 4-10L10-9Q-6-6-20-2Z');
  // Flag arm swings up when the post is lit.
  at(c, 36, -120, lit ? -0.04 + 0.05 * sin(t * 4) : 1.5, 1, 1, () => {
    line(c, plum, 11, 0, 0, 0, -52);
    line(c, '#e9c58c', 4, 0, 0, 0, -52);
    inked(c, lit ? '#ec4a30' : '#a35147', 'M1-56Q18-62 34-52L26-43 35-33Q18-40 1-32Z', 5);
  });
  inked(c, lit ? '#1f8d86' : '#5a7f80', 'M-42-102V-134Q-40-166-10-166H18Q46-164 46-134V-102Z');
  cut(c, lit ? '#14606a' : '#40606a', 'M14-104V-134Q14-158 2-164H18Q44-162 44-134V-104Z');
  line(c, lit ? '#8ce0c6' : '#a4c0b6', 5, -34, -128, -30, -148, -18, -158);
  inked(c, lit ? '#ffe58f' : '#33464f', 'M-34-108V-132Q-32-152-14-152 4-152 6-132V-108Z', 5);
  if (lit) {
    cut(c, paper, 'M-28-112V-134L2-138V-114Z', plum, 4);
    line(c, '#d8573a', 3, -26, -132, -12, -120, 1, -136);
  } else line(c, '#5d757c', 4, -27, -124, -1, -124);
  cut(c, '#c07c44', 'M-48-108H52V-98H-48Z', plum, 5);
  if (lit) {
    glint(c, -44, -170 + 3 * sin(t * 3), 11);
    glint(c, 48, -182 + 3 * sin(t * 3 + 2), 8);
  }
}
function goal(c: Brush, t: number, won: boolean, secret: boolean) {
  const [roof, roofLit, roofDark, cloth, clothDark, flame] = secret
    ? ['#4a4f93', '#8289cf', '#2f3268', '#8b5a86', '#5c3a63', '#b8f2dc']
    : ['#d5472e', '#ff8452', '#9d2b2c', '#2b8f83', '#17626a', '#ffb63a'];
  // The village post gate. 64 wide by 96 tall; the roof overhangs.
  for (const side of [-1, 1]) {
    at(c, side * 104, 0, 0, side, 1, () => {
      inked(c, '#7a4530', 'M-17 2L-14-262H13L18 2Z');
      cut(c, '#b06f3d', 'M-12 0L-9-262H-1L-1 0Z');
      for (const y of [-44, -96, -152, -206]) line(c, '#5e3128', 4, -6, y, 6, y + 5);
      inked(c, '#8b8578', 'M-30 3Q-34-22-14-24 4-32 22-20 34-14 30 3Z');
      cut(c, '#bdb39a', 'M-24-5Q-24-18-12-18L6-21Q-8-10-24-5Z');
    });
  }
  // A cloth runner between the posts, then the great letterbox lintel.
  inked(c, cloth, 'M-136-250H136V-206H-136Z');
  cut(c, clothDark, 'M-136-222H136V-206H-136Z');
  inked(c, '#123b44', 'M-58-240H58V-218H-58Z', 5);
  at(c, 0, -228, 0.02 * sin(t * 2), 1, 1, () => {
    cut(c, paper, 'M-34-6L30-12 34 20-30 26Z', plum, 5);
    line(c, '#d8573a', 4, -32, -4, 2, 12, 29, -10);
  });
  inked(c, roof, 'M-168-246L-128-306Q0-330 128-306L168-246Q0-268-168-246Z', 7);
  cut(c, roofLit, 'M-152-254L-122-298Q-90-306-54-310L-66-262Z');
  cut(c, roofDark, 'M168-246L128-306Q108-310 90-312L112-257Z');
  for (const x of [-108, -62, -18, 26, 70, 114]) line(c, roofDark, 5, x * 0.86, -308 + abs(x) * 0.06, x * 1.12, -258 + abs(x) * 0.05);
  line(c, secret ? '#c9cff5' : '#ffc06f', 6, -122, -301, -60, -312, 0, -315, 60, -312, 122, -301);
  // Bell above, lanterns either side.
  at(c, 0, -322, (won ? 0.5 : 0.09) * sin(t * (won ? 9 : 2)), 1, 1, () => {
    line(c, plum, 11, 0, 4, 0, -14);
    inked(c, gold, 'M-22-6Q-16-14-15-32 0-50 15-32 16-14 22-6 0 2-22-6Z', 5);
    line(c, '#fff3bd', 4, -9, -16, -7, -30);
    ring(c, '#b8651d', 0, -1, 5, 5, 4);
  });
  for (const side of [-1, 1]) {
    at(c, side * 70, -206, 0.1 * sin(t * 1.8 + side), 1, 1, () => {
      line(c, plum, 5, 0, 0, 0, 16);
      halo(c, secret ? '#7fe8c8' : '#ffc94a', 0, 32, 82);
      inked(c, flame, 'M-14 18H14L18 46H-18Z', 5);
      cut(c, secret ? '#f2fff6' : '#fff6b8', 'M-7 22H7L9 43H-9Z');
      inked(c, '#7a4530', 'M-19 18L-10 8H10L19 18Z', 4);
      inked(c, '#7a4530', 'M-20 45H20V52H-20Z', 4);
    });
  }
  if (secret) for (const [x, y, r] of [[-84, -284, 12], [-30, -296, 9], [62, -290, 13], [104, -276, 8]]) glint(c, x, y, r + 2 * sin(t * 3 + x), '#fff6d8');
  // Tansies and ferns at the feet.
  for (const side of [-1, 1]) at(c, side * 128, 2, 0, side * 0.9, 0.9, () => tansies(c));
}
function tansies(c: Brush) {
  for (const [x, h, a] of [[-14, 44, -0.2], [2, 60, 0.05], [18, 40, 0.3]]) {
    const tx = x + sin(a) * h, ty = -cos(a) * h;
    line(c, plum, 9, x, 0, tx, ty);
    line(c, '#4f8a3a', 4.5, x, 0, tx, ty);
    ring(c, gold, tx, ty, 10, 8, 4);
    oval(c, straw, tx - 3, ty - 2.5, 4, 3);
  }
  inked(c, '#4f8a3a', 'M-34 2Q-36-14-22-22-20-10-12-12-10-22-2-26 0-14 8-12 14-22 26-22 34-10 34 2Z', 5);
}

// What the hero was doing a moment ago, so that poses melt into each other.
const last = { t: -9, pose: '', land: -9, rise: 0 };
// Puffs carry no age, so the first sighting of one starts its clock.
const bursts = new Map<string, { born: number; seen: number }>();

function burst(c: Brush, x: number, y: number, t: number) {
  const key = `${round(x)}|${round(y)}`;
  let b = bursts.get(key);
  if (!b || t < b.seen || t - b.seen > 0.15) {
    if (bursts.size > 40) bursts.clear();
    bursts.set(key, (b = { born: t, seen: t }));
  }
  b.seen = t;
  const u = clamp((t - b.born) / 0.36);
  const out = 1 - (1 - u) ** 3;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + grain(round(x) + i) * 0.7;
    const r = 26 + out * (44 + 26 * grain(i + 3));
    const s = (17 + 11 * grain(i + 9)) * (1 - u) ** 0.7;
    if (s < 1) continue;
    ring(c, i % 3 ? paper : '#ffd98a', cos(a) * r, sin(a) * r - out * 12, s, s * 0.9, 5);
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 1.3 + 0.5, r = 40 + out * 86;
    glint(c, cos(a) * r, sin(a) * r, 17 * (1 - u), gold);
  }
}

// Dust thrown along the ground when something heavy lands.
// The shockwave: bramble fangs tearing along the floor, curling the way they travel.
function shock(c: Brush, beat: number) {
  for (let i = 0; i < 3; i++) {
    const u = (beat + i / 3) % 1;
    faint(c, 0.8 * (1 - u), () => oval(c, i % 2 ? '#fff0c8' : '#e2a878', -34 - u * 46, -8 - u * 16, 15 - u * 7, 12 - u * 6));
  }
  for (let i = 0; i < 3; i++) {
    // Broken flags, thrown up and over.
    const u = (beat + i * 0.37) % 1;
    at(c, -24 + i * 22 + u * 16, -24 - 74 * sin(u * PI), u * 6 + i, 1, 1, () => inked(c, '#8a6a72', 'M-7-5L4-8 9 2-2 8Z', 4));
  }
  inked(c, '#5a1a2c', 'M-50 4L-44-14-30-10-20-26-4-18 8-34 26-20 40-24 58 4Z');
  for (const [x, tall, lean, late] of [[-30, 48, 14, 0], [-2, 74, 24, 2], [30, 92, 34, 4]]) {
    const h = tall * (0.9 + 0.12 * sin(beat * TAU + late)), tip = x + lean + 3 * sin(beat * TAU + late + 1);
    inked(c, '#c42233', `M${x - 15} 4Q${x - 16}${-h * 0.62} ${tip}${-h} ${x + 10}${-h * 0.5} ${x + 17} 4Z`);
    cut(c, '#ff6a35', `M${x - 10} 2Q${x - 11}${-h * 0.6} ${tip - 3}${-h * 0.93} ${x - 2}${-h * 0.45} ${x - 1} 2Z`);
    cut(c, '#fff3cf', `M${x + lean * 0.42 - 7}${-h * 0.72}Q${x + lean * 0.62}${-h * 0.92} ${tip}${-h} ${x + lean * 0.7 + 2}${-h * 0.8} ${x + lean * 0.42 + 6}${-h * 0.62}Z`);
  }
}

function actor(c: Brush, a: Actor, t: number) {
  const { kind, pose, w, h } = a;
  c.save();
  c.lineJoin = c.lineCap = 'round';
  if (a.flash) c.globalAlpha *= 0.34;
  c.translate(a.x + w / 2, a.y + h);
  const travel = a.x * a.face;
  // Cached frame of a cycle, `n` to the loop. Boxes are in world units.
  const frame = (tag: string, n: number, turn: number, x: number, y: number, bw: number, bh: number, draw: (g: Brush, u: number) => void) => {
    const i = ((floor(turn * n) % n) + n) % n;
    if (a.face < 0) c.scale(-1, 1);
    print(c, `${kind}${tag}|${i}`, x, y, bw, bh, quarter((g) => draw(g, i / n)));
  };
  // Pickups hang at the centre of their box.
  const hang = (r: number, draw: (g: Brush) => void) => {
    c.translate(0, -h / 2 + sin(t * 2.6 + a.x * 0.03));
    print(c, kind, -r, -r, r * 2, r * 2, quarter(draw));
  };
  switch (kind) {
    case 'tansy':
    case 'tansy-big':
    case 'tansy-ember':
    case 'tansy-glide': {
      const air = pose === 'jump' || pose === 'fall';
      if (t < last.t || t - last.t > 0.3) Object.assign(last, { pose, land: -9, rise: clamp(a.vy / 420, -1, 1) });
      else if (pose !== last.pose) {
        if (last.pose === 'fall' && !air) last.land = t;
        last.pose = pose;
      }
      const dt = clamp(t - last.t, 0, 0.05);
      last.t = t;
      last.rise += (clamp(a.vy / 420, -1, 1) - last.rise) * min(1, dt * 14);
      const age = t - last.land;
      const squash = age < 0.22 ? sin((age / 0.22) * PI) : pose === 'jump' ? -0.12 : 0;
      c.scale(a.face * 0.25, 0.25);
      tansy(c, { form: kind, pose, phase: travel * (kind === 'tansy' ? 0.17 : 0.135), rise: last.rise, t, squash });
      break;
    }
    case 'snail':
      if (pose === 'shell' || pose === 'slide') frame('shell', 16, abs(a.vx) < 1 ? 0 : a.x * 0.03, -13, -21, 26, 23, (g, u) => whorl(g, u * TAU));
      else if (pose === 'squashed') {
        c.scale(1.15, 0.5);
        frame('flat', 1, 0, -17, -24, 36, 27, (g) => snail(g, 0, true));
      } else frame('', 16, travel / 26, -17, -24, 36, 27, (g, u) => snail(g, u, false));
      break;
    case 'burr':
      if (pose === 'squashed') c.scale(1.2, 0.4);
      frame('', 16, travel / 24, -18, -31, 36, 34, burr);
      break;
    case 'puffball': {
      const press = pose === 'squashed' ? 2.6 : abs(a.vy) < 20 ? 0.5 + 0.5 * sin(t * 9) : -min(1, abs(a.vy) / 260);
      const step = round(press * 5) / 5;
      const blink = pose !== 'squashed' && (t + a.w) % 2.8 > 2.66;
      frame(`${step}${blink}`, 1, 0, -20, -34, 40, 42, (g) => puffball(g, step, blink));
      break;
    }
    case 'crow': {
      const down = pose === 'squashed' || pose === 'hurt';
      if (down) c.rotate(0.6 * a.face);
      frame(down ? 'down' : '', 12, t * 2.3 + a.w * 0.1, -24, -38, 48, 45, (g, u) => crow(g, u, down));
      break;
    }
    case 'snapper': {
      // The box grows out of the log, so the head rides its top and the log hides the rest.
      if (h < 1) break;
      const open = round((0.5 + 0.5 * sin(t * 7)) * 6) / 6;
      c.beginPath();
      c.rect(-40, -h - 60, 80, h + 61);
      c.ellipse(0, 1, 14, 5, 0, 0, TAU);
      c.clip();
      c.translate(0, 40 - h);
      frame(`${open}`, 8, t * 0.5, -18, -43, 38, 51, (g, u) => snapper(g, u, open));
      break;
    }
    case 'boar':
      c.scale(a.face * 0.25, 0.25);
      boar(c, pose, travel * 0.075, t);
      break;
    case 'acorn': {
      // Turns on its stem, so a row of them ripples.
      const turn = cos(t * 3.4 - a.x * 0.045);
      c.translate(0, -h / 2);
      c.scale(mix(0.42, 1, abs(turn)) * (turn < 0 ? -1 : 1), 1);
      print(c, 'acorn', -11, -14, 22, 27, quarter(acorn));
      const shine = (t * 0.7 - a.x * 0.004) % 1;
      if (shine > 0.86) glint(c, 4, -5, 5.5 * sin(((shine - 0.86) / 0.14) * PI));
      break;
    }
    case 'honeycake':
      hang(16, honeycake);
      break;
    case 'emberberry': {
      c.translate(0, -h / 2 + sin(t * 2.6));
      halo(c, '#ff9a2c', 0, 0, 24 + sin(t * 6));
      const i = floor(t * 14) % 14;
      print(c, `emberberry${i}`, -14, -18, 28, 34, quarter((g) => emberberry(g, (i / 14) * TAU)));
      break;
    }
    case 'samara':
      c.translate(0, -h / 2);
      c.rotate(0.2 * sin(t * 3 + a.x * 0.1));
      c.translate(0, h / 2);
      hang(16, samara);
      break;
    case 'seal': {
      const r = 17 + sin(t * 3);
      c.translate(0, -h / 2 + sin(t * 2));
      faint(c, 0.5, () => {
        for (let i = 0; i < 8; i++) {
          const tall = r + (i % 2) * 5;
          at(c, 0, 0, t * 0.5 + (i * TAU) / 8, 1, 1, () => poly(c, straw, -1.6, -13, 0, -tall, 1.6, -13));
        }
      });
      print(c, 'seal', -14, -15, 28, 32, quarter(seal));
      const u = (t * 0.6) % 1;
      if (u < 0.3) glint(c, -6 + u * 34, -8 + u * 30, 7 * sin((u / 0.3) * PI));
      break;
    }
    case 'spark':
      c.translate(0, -h / 2);
      c.scale(0.25, 0.25);
      for (let i = 3; i; i--) {
        faint(c, 0.55 - i * 0.13, () => oval(c, i % 2 ? '#ff8a22' : gold, -clamp(a.vx / 200, -1, 1) * i * 19, sin(t * 30 + i) * 4, 17 - i * 4));
      }
      spark(c, t);
      break;
    case 'spring':
      c.scale(0.25, 0.25);
      spring(c, pose === 'squashed' ? 1 : 0.06 + 0.06 * sin(t * 3 + a.x));
      break;
    case 'lift':
      c.translate(-w / 2, -h);
      print(c, `lift${round(w)}`, -2, -2, w + 4, h + 14, (g) => lift(g, w));
      break;
    case 'post':
      c.scale(0.25, 0.25);
      post(c, pose === 'lit' || pose === 'on', t);
      break;
    case 'goal':
      c.scale(0.25, 0.25);
      goal(c, t, pose === 'lit' || pose === 'won' || pose === 'done', pose === 'secret');
      break;
    case 'poof':
      if (pose === 'wave') frame('wave', 8, t * 2.6, -26, -30, 52, 34, shock);
      else {
        c.scale(0.25, 0.25);
        c.translate(0, -h * 2);
        burst(c, a.x, a.y, t);
      }
      break;
    default:
      if (kind === 'clam' && sill < Infinity) {
        const under = seen.get(spot(floor((a.x + w / 2) / TILE) * TILE, floor((a.y + h + 4) / TILE) * TILE));
        if (!under || t - under.t > 0.5) saltwind.post(c, 0, 0, sill - a.y - h);
      }
      saltwind.creature(c, a, t);
  }
  c.restore();
}

// ── Tiles ───────────────────────────────────────────────────────────────────

const lands: Record<Theme, Earth> = {
  ...isles.lands,
  meadow: {
    make: 'earth', soil: '#8f5735', dark: '#6b3b2a', light: '#ad7342', chip: '#d3a869', lip: '#6cab3a', lipLight: '#bfe05a', lipDark: '#3b7a36', ink: '#234a2b',
    deep: '#3d2226', block: '#dcb57c', blockDark: '#b07f4e', blockLight: '#f7dfae', wood: '#b9723a', woodDark: '#81462a', woodLight: '#e8a75c', water: '#2f9fb0', waterDeep: '#1c6f88', foam: '#d9fbf0',
  },
  hollow: {
    make: 'earth', soil: '#4c4867', dark: '#353253', light: '#676287', chip: '#8f8bb0', lip: '#2c9a86', lipLight: '#8df0c4', lipDark: '#1a6468', ink: '#142d42',
    deep: '#191a33', block: '#77759b', blockDark: '#545276', blockLight: '#a5a4c4', wood: '#8a5a4a', woodDark: '#5a3640', woodLight: '#bb8262', water: '#1f8d9c', waterDeep: '#135a75', foam: '#b6ffe9',
  },
  canopy: {
    make: 'bark', soil: '#8c5638', dark: '#673829', light: '#b0774a', chip: '#d49a5c', lip: '#a3b833', lipLight: '#eadb5c', lipDark: '#64832c', ink: '#37471f',
    deep: '#33211f', block: '#c98d4f', blockDark: '#95592f', blockLight: '#f0c27c', wood: '#a9673a', woodDark: '#743f2a', woodLight: '#dc9c58', water: '#3a9aa0', waterDeep: '#20677a', foam: '#e2fbe4',
  },
  marsh: {
    make: 'earth', soil: '#5f5539', dark: '#443e2f', light: '#7e7147', chip: '#a39660', lip: '#8c9c35', lipLight: '#dcd765', lipDark: '#54682f', ink: '#2c3a26',
    deep: '#232724', block: '#94916b', blockDark: '#696848', blockLight: '#c3bf90', wood: '#8d6a45', woodDark: '#5c4231', woodLight: '#bf9862', water: '#3f8a6f', waterDeep: '#265c54', foam: '#e6f0b0',
  },
  frost: {
    make: 'ice', soil: '#5f7a9c', dark: '#455c80', light: '#86a3c0', chip: '#b2cbdd', lip: '#f3f9fb', lipLight: '#ffffff', lipDark: '#a5c8df', ink: '#2c4466',
    deep: '#1f2f4c', block: '#93c3da', blockDark: '#5f93b8', blockLight: '#dcf4fa', wood: '#8a5b45', woodDark: '#5b3a38', woodLight: '#c08c66', water: '#3b84b0', waterDeep: '#24568a', foam: '#f4ffff',
  },
  keep: {
    make: 'stone', soil: '#74534f', dark: '#53373d', light: '#94706a', chip: '#b8948a', lip: '#d2ab86', lipLight: '#f6dcb0', lipDark: '#97705c', ink: '#3b2430',
    deep: '#271a26', block: '#9a7a78', blockDark: '#6d5058', blockLight: '#c9a9a0', wood: '#7f4b38', woodDark: '#54302f', woodLight: '#b5774f', water: '#7a3350', waterDeep: '#4a1f3c', foam: '#ffb385',
  },
};
let sill = Infinity; // the foot of the level, as of the last backdrop
const SPAN = 8 * TILE, PATCH = 4 * TILE; // the soil pattern repeats every eight tiles by four

// One seamless square of earth, wood, rock or masonry.
function soil(theme: Theme) {
  const key = `soil${theme}`;
  const ready = prints.get(key);
  if (ready) return ready;
  const p = lands[theme], s = sheet(SPAN, PATCH, zoom), g = s.getContext('2d')!;
  g.scale(s.width / SPAN, s.height / PATCH);
  g.lineJoin = g.lineCap = 'round';
  g.fillStyle = p.soil;
  g.fillRect(0, 0, SPAN, PATCH);
  const wrap = (x: number, y: number, draw: () => void) => {
    for (const u of [-SPAN, 0, SPAN]) for (const v of [-PATCH, 0, PATCH]) if (abs(x + u - 128) < 176 && abs(y + v - 64) < 110) at(g, x + u, y + v, 0, 1, 1, draw);
  };
  const r = (i: number) => grain(i + theme.length * 31);
  if (isles.isFar(theme) && isles.soil(g, theme, wrap)) {
    // Sand, coral and ship's timber print themselves.
  } else if (p.make === 'stone') {
    // Four courses of dressed stone, no two the same length.
    for (let row = 0; row < 8; row++) {
      let x = r(row) * 20;
      const y = row * 16;
      for (let i = 0; i < 10; i++) {
        const w = i < 9 ? 21 + r(row * 17 + i) * 8 : SPAN + r(row) * 20 - x;
        const tone = r(row * 19 + i * 3);
        wrap(x + w / 2, y + 8, () => {
          cut(g, p.dark, `M${-w / 2}-8H${w / 2}V8H${-w / 2}Z`);
          g.fillStyle = tone > 0.72 ? p.light : tone > 0.2 ? p.soil : mixInk(p.soil, p.dark, 0.45);
          g.beginPath();
          g.roundRect(-w / 2 + 0.9, -7.1, w - 1.8, 14.2, 3);
          g.fill();
          line(g, p.light, 1, -w / 2 + 4, -5.4, w / 2 - 7, -5.4);
          if (tone > 0.5) line(g, p.dark, 0.9, w * 0.2, -4, w * 0.12, 0, w * 0.22, 3);
        });
        x += w;
      }
    }
  } else if (p.make === 'bark') {
    for (let i = 0; i < 52; i++) {
      const y = (i * PATCH) / 52, x = r(i) * SPAN, w = 26 + r(i + 60) * 40;
      wrap(x, y, () => {
        g.strokeStyle = i % 3 ? p.dark : p.light;
        g.lineWidth = i % 3 ? 1.7 : 1.3;
        g.beginPath();
        g.moveTo(-w / 2, 0);
        g.bezierCurveTo(-w / 6, -3, w / 6, 3, w / 2, 0);
        g.stroke();
      });
    }
    for (const [x, y] of [[26, 44], [178, 100]]) wrap(x, y, () => {
      oval(g, p.dark, 0, 0, 11, 7);
      oval(g, p.light, 0, 0, 8.6, 5);
      oval(g, p.soil, 0, 0, 6, 3.2);
      oval(g, p.dark, 0.5, 0, 2.6, 1.4);
    });
  } else {
    // Broad strata first, then stones, then small life.
    for (let i = 0; i < 18; i++) {
      wrap(r(i) * SPAN, r(i + 20) * PATCH, () => {
        const w = 20 + r(i + 60) * 22;
        cut2d(g, i % 2 ? p.dark : mixInk(p.soil, p.light, 0.5), w, 5 + r(i + 80) * 5, i, p.make === 'ice');
      });
    }
    for (let i = 0; i < 22; i++) {
      wrap(r(i + 100) * SPAN, r(i + 130) * PATCH, () => {
        const s = 3 + r(i + 150) * 4.6;
        g.rotate((r(i + 170) - 0.5) * 1.2);
        if (p.make === 'ice') {
          poly(g, p.light, -s, s * 0.5, -s * 0.5, -s * 0.7, s * 0.7, -s * 0.6, s * 1.2, s * 0.3, s * 0.2, s * 0.8);
          poly(g, p.chip, -s, s * 0.5, -s * 0.5, -s * 0.7, s * 0.7, -s * 0.6, 0, 0);
        } else {
          oval(g, p.dark, 0.6, 0.9, s * 1.12, s * 0.78);
          oval(g, i % 4 ? p.light : p.chip, 0, 0, s, s * 0.7);
          oval(g, i % 4 ? p.chip : '#ffffff55', -s * 0.25, -s * 0.24, s * 0.45, s * 0.22);
        }
      });
    }
    for (let i = 0; i < 52; i++) wrap(r(i + 200) * SPAN, r(i + 230) * PATCH, () => oval(g, i % 3 ? p.dark : p.light, 0, 0, 0.8 + r(i) * 0.7));
    if (p.make === 'ice') {
      for (const [x, y] of [[34, 30], [172, 84]]) wrap(x, y, () => line(g, '#d8edf6', 1, -12, -8, -4, -2, -6, 6, 4, 10, 10, 18));
    } else {
      wrap(58, 92, () => {
        line(g, p.chip, 1.6, -20, -9, -9, -4, -2, -7, 8, 0, 20, -2);
        line(g, p.chip, 1.1, -9, -4, -6, 4, -10, 9);
        line(g, p.chip, 1.1, 8, 0, 11, 7);
      });
      // A snail shell somebody lost.
      wrap(100, 36, () => {
        oval(g, p.chip, 0, 0, 5.4, 5);
        g.strokeStyle = p.dark;
        g.lineWidth = 1.1;
        g.beginPath();
        for (let i = 0; i < 24; i++) g.lineTo(cos(i * 0.5) * (4.8 - i * 0.2), sin(i * 0.5) * (4.4 - i * 0.18));
        g.stroke();
      });
    }
  }
  prints.set(key, s);
  return s;
}
function groundTile(g: Brush, theme: Theme, e: Edges, col: number, row: number) {
  const p = lands[theme];
  const T = e.up ? -1 : 0, B = e.down ? 33 : 32, L = e.left ? -1 : 0, R = e.right ? 33 : 32;
  const c = (open: boolean) => (open ? 7 : 0);
  const corners = [c(!e.up && !e.left), c(!e.up && !e.right), c(!e.down && !e.right), c(!e.down && !e.left)];
  g.save();
  g.beginPath();
  g.roundRect(L, T, R - L, B - T, corners);
  g.clip();
  const s = soil(theme);
  for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) g.drawImage(s, (u * 8 - col) * TILE, (v * 4 - row) * TILE, SPAN, PATCH);
  // Shade gathers on the right and underneath; the left edge catches the sun.
  if (!e.right) poly(g, p.dark, 33, -1, 27, -1, 25, 8, 28, 15, 25, 23, 28, 33, 33, 33);
  if (!e.down) poly(g, p.dark, -1, 33, -1, 25, 6, 27, 13, 24, 21, 27, 27, 25, 33, 26, 33, 33);
  if (!e.left) line(g, p.light, 2.2, 2, e.up ? -2 : 8, 2, e.down ? 34 : 26);
  g.restore();
  g.lineWidth = 1.7;
  g.strokeStyle = plum;
  g.beginPath();
  if (!e.left) (g.moveTo(0, e.down ? 32.6 : 25), g.lineTo(0, e.up ? -0.6 : 6));
  if (!e.right) (g.moveTo(32, e.up ? -0.6 : 6), g.lineTo(32, e.down ? 32.6 : 25));
  if (!e.down) {
    g.moveTo(L, e.left ? 32 : 25);
    if (!e.left) g.quadraticCurveTo(0, 32, 7, 32);
    g.lineTo(e.right ? R : 25, 32);
    if (!e.right) g.quadraticCurveTo(32, 32, 32, 25);
  }
  g.stroke();
  if (e.up) return;
  if (isles.isFar(theme)) isles.crest(g, theme, e, col);
  else (p.make === 'stone' ? flags : turf)(g, p, e, col, theme);
}

// Grass, moss, leaves or snow: one ragged strip that matches up across tiles.
function turf(g: Brush, p: Earth, e: Edges, col: number, theme: Theme) {
  const snow = theme === 'frost', from = e.left ? -1 : -3.4, to = e.right ? 33 : 35.4;
  const drop = (i: number) => {
    const n = grain((((col * 8 + i) % 64) + 64) % 64 + 700);
    return i % 2 ? 9 + n * (theme === 'canopy' ? 8 : 6) : 5.5 + n * 2;
  };
  const rise = (i: number) => {
    const n = grain((((col * 8 + i) % 64) + 64) % 64 + 900);
    return snow ? -1.6 - n * 1.6 : i % 2 ? -1 : -2.4 - n * 3.6;
  };
  const edge = (y: (i: number) => number, drift: number) => {
    // Right to left along the hanging fringe.
    if (!e.right) g.lineTo(to, 3), g.quadraticCurveTo(to + 0.6, 9 + drift, 32, 9 + drift);
    else g.lineTo(to, y(8) + drift);
    for (let i = 7; i >= 1; i--) {
      if (snow) g.quadraticCurveTo(i * 4 + 2, max(y(i), y(i + 1)) + drift + 1, i * 4, y(i) + drift);
      else g.lineTo(i * 4 + (i % 2 ? 0.8 : 0), y(i) + drift);
    }
    if (!e.left) g.lineTo(0, 9 + drift), g.quadraticCurveTo(from - 0.6, 9 + drift, from, 3);
    else g.lineTo(from, y(0) + drift);
  };
  const crest = () => {
    g.moveTo(from, e.left ? rise(0) : 2.5);
    for (let i = e.left ? 0 : 1; i <= (e.right ? 8 : 7); i++) {
      if (snow) g.quadraticCurveTo(i * 4 - 2, rise(i) - 0.8, i * 4, rise(i));
      else {
        g.lineTo(i * 4 - 1.7, -0.7);
        g.lineTo(i * 4 + (grain(i + col) - 0.5) * 3, rise(i));
        g.lineTo(i * 4 + 1.7, -0.7);
      }
    }
    if (!e.right) g.lineTo(to, 2.5);
    else g.lineTo(to, -0.7);
  };
  const strip = (ink: string, drift: number) => {
    g.beginPath();
    crest();
    edge(drop, drift);
    g.closePath();
    g.fillStyle = ink;
    g.fill();
  };
  strip(p.dark, 2.6);
  strip(p.lipDark, 0);
  strip(p.lip, -2.8);
  g.beginPath();
  crest();
  edge((i) => (i % 2 ? 3.4 : 1.6), snow ? -1 : 0);
  g.closePath();
  g.fillStyle = p.lipLight;
  g.fill();
  g.beginPath();
  crest();
  g.lineWidth = 1.5;
  g.strokeStyle = p.ink;
  g.stroke();
  g.beginPath();
  if (!e.left) (g.moveTo(from, 2.5), g.quadraticCurveTo(from - 0.4, 8, 0, 9));
  if (!e.right) (g.moveTo(to, 2.5), g.quadraticCurveTo(to + 0.4, 8, 32, 9));
  g.stroke();
  if (snow) for (const x of [6, 21]) line(g, '#cfe4f0', 1.2, x, 3.4, x + 5, 2.8);
}

// The keep is paved: worn flagstones with weeds in the joints.
function flags(g: Brush, p: Earth, e: Edges, col: number) {
  const from = e.left ? 0 : -3, to = e.right ? 32 : 35;
  const odd = ((col % 2) + 2) % 2;
  line(g, p.dark, 3, from + 1, 10.4, to - 1, 10.4);
  for (const [a, b] of odd ? [[from, 11], [11, to]] : [[from, 21], [21, to]]) {
    g.beginPath();
    g.roundRect(a + 0.3, -1.6, b - a - 0.6, 10.6, 2.6);
    g.fillStyle = p.lip;
    g.fill();
    g.lineWidth = 1.6;
    g.strokeStyle = p.ink;
    g.stroke();
    line(g, p.lipLight, 1.8, a + 3, 0.8, b - 3.4, 0.8);
    line(g, p.lipDark, 2.2, a + 2.6, 7, b - 2.6, 7);
    if (b - a > 16) line(g, p.lipDark, 1, a + 8, 2, a + 10, 5, a + 8.6, 7);
  }
  const x = odd ? 11 : 21;
  cut(g, '#7f9136', `M${x - 4} 9L${x - 2.4} 3 ${x - 0.6} 7 ${x}-4 ${x + 1.4} 6 ${x + 4}-1 ${x + 4} 9 ${x + 2} 14 ${x} 10 ${x - 2} 13Z`, p.ink, 1);
}

function blockTile(g: Brush, theme: Theme, e: Edges, v: number) {
  if (isles.isFar(theme)) return isles.block(g, theme, e, v);
  const p = lands[theme];
  crate(g, 5);
  g.fillStyle = p.block;
  g.fill();
  g.save();
  g.clip();
  poly(g, p.blockDark, 0, 32, 0, 27, 27, 27, 27, 0, 32, 0, 32, 32);
  if (p.make === 'bark') {
    // Squared timber, end grain out.
    oval(g, p.blockLight, 14, 14, 11, 11);
    for (const [r, ink] of [[9.2, p.block], [6.8, p.blockLight], [4.4, p.block], [2, p.blockDark]] as const) oval(g, ink, 14, 14, r, r);
    line(g, p.blockDark, 1.2, 14, 14, 20, 5);
  } else {
    poly(g, p.blockLight, 0, 0, 32, 0, 27.6, 4.4, 4.4, 4.4, 4.4, 27.6, 0, 32);
    g.fillStyle = v % 2 ? mixInk(p.block, p.blockLight, 0.22) : p.block;
    g.fillRect(4.4, 4.4, 22.6, 22.6);
    if (p.make === 'ice') {
      poly(g, '#ffffff66', 7, 20, 20, 7, 24, 7, 7, 24);
      line(g, p.blockDark, 1, 17, 25, 21, 20, 26, 19);
    } else {
      line(g, p.blockDark, 1.2, 8 + v * 3, 5, 10 + v * 3, 10, 7 + v * 3, 14);
      line(g, p.blockDark, 1.2, 25, 19 - v, 20, 21 - v, 18, 25);
      for (let i = 0; i < 2; i++) oval(g, p.blockDark, 7 + grain(i + v * 5) * 18, 7 + grain(i + 20 + v * 5) * 18, 0.9);
    }
    if (theme === 'keep') for (const x of [5.4, 26.6]) for (const y of [5.4, 26.6]) oval(g, plum, x, y, 1.9), oval(g, '#e0b48c', x - 0.4, y - 0.5, 1);
  }
  g.restore();
  keyline(g, 5);
  if (!e.up) topping(g, theme, 1, 31, 0.6);
}
// A little snow or moss settles on anything open to the sky.
function topping(g: Brush, theme: Theme, a: number, b: number, y: number) {
  if (isles.isFar(theme)) return isles.topping(g, theme, a, b, y);
  const p = lands[theme], w = b - a;
  if (theme === 'keep') return;
  if (theme === 'frost') {
    cut(g, p.lip, `M${a - 1} ${y + 3}Q${a}${y - 3} ${a + w * 0.3} ${y - 2.4}T${a + w * 0.7} ${y - 2.6}T${b + 1} ${y + 3}Q${b - 3} ${y + 7} ${b - 6} ${y + 3.4}T${a + w * 0.55} ${y + 4}T${a + w * 0.28} ${y + 3.6}T${a - 1} ${y + 3}Z`, p.ink, 1.3);
    return;
  }
  cut(g, p.lipDark, `M${a} ${y}L${a + 4} ${y - 2} ${a + w * 0.36} ${y - 1.6} ${a + w * 0.52} ${y}L${a + w * 0.42} ${y + 3} ${a + w * 0.34} ${y + 7} ${a + w * 0.26} ${y + 3} ${a + w * 0.16} ${y + 5.6} ${a + w * 0.08} ${y + 3} ${a} ${y + 5}Z`, p.ink, 1);
  line(g, p.lipLight, 1.3, a + 3, y - 0.4, a + w * 0.4, y - 0.2);
}

// Cordwood: a stack that comes down with one good knock.
function brickTile(g: Brush, theme: Theme, e: Edges, v: number) {
  const p = lands[theme];
  crate(g, 4);
  g.fillStyle = mixInk(p.woodDark, plum, 0.5);
  g.fill();
  const logs = v % 2
    ? [[8.6, 8.6, 7.3], [23.2, 8.8, 7.5], [8.4, 23.3, 7.6], [23.6, 23.4, 7.2]]
    : [[8.8, 8.8, 7.6], [23.6, 8.4, 7.1], [8.3, 23.6, 7.1], [23.3, 23.2, 7.7]];
  logs.forEach(([x, y, r], i) => {
    oval(g, p.wood, x, y, r);
    g.lineWidth = 1.4;
    g.strokeStyle = plum;
    g.stroke();
    oval(g, i % 3 ? p.woodLight : mixInk(p.woodLight, '#fff3d6', 0.35), x - 0.3, y - 0.3, r - 1.9);
    g.lineWidth = 0.9;
    g.strokeStyle = p.wood;
    g.beginPath();
    g.arc(x, y, r * 0.44, 0.4 + i, 5.4 + i);
    g.stroke();
    line(g, p.wood, 0.9, x, y, x + cos(i * 2) * r * 0.6, y + sin(i * 2) * r * 0.6);
  });
  oval(g, p.woodLight, 16, 16, 2.5);
  keyline(g, 4);
  if (!e.up) topping(g, theme, 1, 31, 0.6);
}

// A parcel with something inside; and the same parcel, delivered.
function prizeTile(g: Brush) {
  crate(g, 4.5);
  g.fillStyle = '#ffc23c';
  g.fill();
  g.save();
  g.clip();
  poly(g, '#ffe390', 0, 0, 32, 0, 28, 4, 4, 4, 4, 28, 0, 32);
  poly(g, '#dd8527', 0, 32, 4, 28, 28, 28, 28, 4, 32, 0, 32, 32);
  g.fillStyle = '#d8402f';
  g.fillRect(12.6, 0, 6.8, 32);
  g.fillRect(0, 12.6, 32, 6.8);
  g.fillStyle = '#ff7a50';
  g.fillRect(12.6, 0, 2, 32);
  g.fillRect(0, 12.6, 32, 2);
  g.restore();
  keyline(g, 4.5);
  // Wax seal, stamped with an acorn.
  g.beginPath();
  for (let i = 0; i <= 20; i++) g.lineTo(16 + cos((i / 20) * TAU) * (9.4 + 0.9 * sin(i * 2.4)), 16 + sin((i / 20) * TAU) * (9.4 + 0.9 * cos(i * 1.7)));
  g.closePath();
  g.fillStyle = '#fff0c4';
  g.fill();
  g.lineWidth = 1.5;
  g.stroke();
  cut(g, '#b9622a', 'M10.4 14.6Q10.4 9.6 15 9.2V7H17V9.2Q21.6 9.6 21.6 14.6Z');
  cut(g, '#e8932b', 'M11.4 15.8H20.6Q20.4 21.4 16 24.2 11.6 21.4 11.4 15.8Z');
}
function usedTile(g: Brush) {
  crate(g, 4.5);
  g.fillStyle = '#b1906a';
  g.fill();
  g.save();
  g.clip();
  poly(g, '#8f6e50', 0, 32, 4, 28, 28, 28, 28, 4, 32, 0, 32, 32);
  g.restore();
  poly(g, '#7d5c46', 4.6, 5, 27.4, 5, 16, 17);
  line(g, '#d0b188', 1.2, 4.6, 5, 16, 17, 27.4, 5);
  line(g, '#8f6e50', 1.2, 5, 27, 12, 20);
  line(g, '#8f6e50', 1.2, 27, 27, 20, 20);
  keyline(g, 4.5);
}

function ledgeTile(g: Brush, theme: Theme, left: boolean, right: boolean, v: number) {
  const p = lands[theme], a = left ? -1 : 0.8, b = right ? 33 : 31.2;
  if (!left) cut(g, p.woodDark, 'M5 9H11L8 17 5 20 3 15Z', plum, 1.3);
  if (!right) cut(g, p.woodDark, 'M27 9H21L24 17 27 20 29 15Z', plum, 1.3);
  g.beginPath();
  g.roundRect(a, 0.8, b - a, 11, [left ? 0 : 4, right ? 0 : 4, right ? 0 : 4, left ? 0 : 4]);
  g.fillStyle = p.wood;
  g.fill();
  g.save();
  g.clip();
  g.fillStyle = p.woodLight;
  g.fillRect(-1, 0, 34, 4);
  g.fillStyle = p.woodDark;
  g.fillRect(-1, 9, 34, 4);
  line(g, p.woodDark, 0.9, 6 + v * 4, 6.4, 17 + v * 3, 6.8);
  line(g, p.woodDark, 0.9, 1, 7.8, 5 + v, 7.6);
  g.restore();
  g.lineWidth = 1.6;
  g.strokeStyle = plum;
  g.beginPath();
  g.moveTo(left ? a : a + 4, 0.8);
  g.lineTo(right ? b : b - 4, 0.8);
  if (!right) g.quadraticCurveTo(b, 0.8, b, 5), g.lineTo(b, 8), g.quadraticCurveTo(b, 11.8, b - 4, 11.8);
  else g.moveTo(b, 11.8);
  g.lineTo(left ? a : a + 4, 11.8);
  if (!left) g.quadraticCurveTo(a, 11.8, a, 8), g.lineTo(a, 5), g.quadraticCurveTo(a, 0.8, a + 4, 0.8);
  g.stroke();
  // Rope lashing and whatever has drifted on to the board.
  for (const u of [0, 2.6]) (line(g, plum, 3, 15 + u, 0.8, 14.4 + u, 12), line(g, '#f2d79c', 1.6, 15 + u, 0.8, 14.4 + u, 12));
  topping(g, theme, left ? 0 : 1, right ? 32 : 31, 0.8);
}

function spikeTile(g: Brush, theme: Theme, e: Edges, v: number) {
  if (isles.isFar(theme)) return isles.spikes(g, theme, e, v);
  const ice = theme === 'frost', iron = theme === 'keep';
  const stem = ice ? '#7fb2d2' : iron ? '#5c4a5c' : '#8a2f45', dark = ice ? '#4c7ba6' : iron ? '#3d2f42' : '#5c1d36';
  const body = ice ? '#c5e8f5' : iron ? '#a7909a' : '#c4475a', tip = ice ? '#ffffff' : iron ? '#f2dccb' : '#ffe9b8';
  const thorn = (x: number, base: number, h: number, w: number, tilt: number) => {
    const u = x + tilt, s = h < 0 ? -1 : 1;
    cut(g, body, `M${x - w} ${base}Q${x - w * 0.3} ${base - h * 0.4} ${u} ${base - h}Q${x + w * 0.5} ${base - h * 0.4} ${x + w} ${base}Z`, plum, 1.6);
    poly(g, dark, x + w - 0.6, base, u + 0.2, base - h + s * 3, x + w * 0.2, base);
    poly(g, tip, u, base - h + s * 0.6, u - w * 0.36, base - h * 0.6, u + w * 0.36, base - h * 0.6);
  };
  const low = e.down ? 33 : 24, high = e.up ? -1 : e.down ? 21 : 9;
  if (!e.down) for (const [x, h, w, k] of [[5.5, -10, 3.4, -1], [16, -12, 3.8, 1], [26.5, -9, 3.4, 0]]) thorn(x, low - 3, h, w, k);
  if (!e.up) {
    for (const [x, h, w, k] of v % 2 ? [[4.6, 17, 4, -1.6], [15, 21, 4.8, 1.2], [26.6, 18, 4.3, 0.6]] : [[5.6, 19, 4.4, 1], [16.6, 17, 4.2, -1.4], [27, 21, 4.6, 0.6]]) {
      thorn(x, high + 4, e.down ? h : h * 0.62, w, k);
    }
  }
  if (iron) {
    g.fillStyle = stem;
    g.fillRect(-0.5, high + 1, 33, low - high - 1);
    line(g, plum, 1.6, -0.5, high + 1, 32.5, high + 1);
    line(g, '#8b7486', 1.3, 0, high + 3.4, 32, high + 3.4);
    for (const x of [8, 24]) oval(g, plum, x, high + 7, 1.7);
    if (!e.down) line(g, plum, 1.6, -0.5, low, 32.5, low);
    return;
  }
  // Two canes that weave from tile to tile.
  const mid = (low + high) / 2 + 1, amp = min(5, (low - high) / 2 - 1);
  for (const s of [1, -1]) {
    g.beginPath();
    g.moveTo(-1, mid);
    g.bezierCurveTo(5, mid + s * amp * 1.4, 11, mid + s * amp * 1.4, 16, mid);
    g.bezierCurveTo(21, mid - s * amp * 1.4, 27, mid - s * amp * 1.4, 33, mid);
    g.lineWidth = ice ? 7 : 6.4;
    g.strokeStyle = plum;
    g.stroke();
    g.lineWidth = ice ? 4.2 : 3.6;
    g.strokeStyle = s > 0 ? dark : stem;
    g.stroke();
  }
  if (e.down) line(g, dark, 3, -1, 31.4, 33, 31.4);
  if (!ice) for (const [x, y] of [[8, mid - 4], [23, mid + 4]]) cut(g, '#6f8f3c', `M${x} ${y}q4-5 8-2-3 5-8 2Z`, plum, 1);
}

// An upright hollow log. Two tiles across is usual, so the mouth is drawn over the join.
function logTile(g: Brush, theme: Theme, e: Edges, v: number) {
  const p = lands[theme], L = e.left ? -1 : 1, R = e.right ? 33 : 31;
  g.fillStyle = p.wood;
  g.fillRect(L, e.up ? -1 : 4, R - L, e.up ? 34 : 29);
  if (!e.left) (g.fillStyle = p.woodLight), g.fillRect(3.4, 4, 4, 29);
  if (!e.right) {
    g.fillStyle = p.woodDark;
    g.fillRect(21, e.up ? -1 : 4, 10, 34);
    g.fillStyle = mixInk(p.wood, p.woodDark, 0.5);
    g.fillRect(17, e.up ? -1 : 4, 4, 34);
  }
  for (let i = 0; i < 5; i++) {
    const x = 5 + i * 5.6 + v, y = grain(i + v * 7) * 14;
    line(g, i % 2 ? p.woodDark : mixInk(p.wood, p.woodDark, 0.6), 1.3, x, y, x + 0.8, y + 7, x - 0.4, y + 14);
  }
  if (v === 1 && e.up) {
    oval(g, plum, 15, 16, 5.6, 6.8);
    oval(g, p.woodLight, 15, 16, 4.2, 5.4);
    oval(g, p.woodDark, 15.4, 16.4, 2.4, 3.2);
  }
  g.lineWidth = 1.7;
  g.strokeStyle = plum;
  g.beginPath();
  if (!e.left) (g.moveTo(1, e.up ? -1 : 5), g.lineTo(1, 33));
  if (!e.right) (g.moveTo(31, e.up ? -1 : 5), g.lineTo(31, 33));
  g.stroke();
  if (e.up) return;
  const solo = e.left === e.right, cx = solo ? 16 : e.left ? 0 : 32, rx = solo && !e.left ? 17.6 : 34;
  g.save();
  g.beginPath();
  g.rect(e.left ? -1 : -6, -10, (e.left ? 1 : 6) + (e.right ? 33 : 38), 40);
  g.clip();
  // Rolled bark collar, sawn ring, and the dark inside.
  const collar = (y: number, r: number, h: number) => (g.beginPath(), g.ellipse(cx, y, r, h, 0, 0, TAU));
  g.beginPath();
  g.ellipse(cx, 12, rx, 6, 0, 0, PI);
  g.lineTo(cx - rx, 4);
  g.ellipse(cx, 4, rx, 6, 0, PI, TAU);
  g.closePath();
  g.fillStyle = p.wood;
  g.fill();
  g.stroke();
  g.save();
  g.clip();
  g.fillStyle = p.woodDark;
  g.fillRect(cx + rx * 0.45, 0, rx, 20);
  g.fillStyle = p.woodLight;
  g.fillRect(cx - rx + 2.4, 0, 4, 20);
  g.restore();
  collar(4, rx, 6);
  g.fillStyle = mixInk(p.woodLight, '#fff3d6', 0.42);
  g.fill();
  g.stroke();
  collar(4.2, rx - 3.6, 4.2);
  g.lineWidth = 1;
  g.strokeStyle = p.wood;
  g.stroke();
  collar(4.4, rx - 6.4, 3.2);
  g.fillStyle = '#241320';
  g.fill();
  g.restore();
  if (!e.left) topping(g, theme, -1, solo ? 33 : 30, 2.4);
}

// Small things that grow in the open. They nod in the wind and mean nothing.
function sprout(g: Brush, theme: Theme, v: number) {
  if (isles.isFar(theme)) return isles.sprout(g, theme, v);
  const p = lands[theme];
  if (theme === 'meadow' || theme === 'canopy') {
    if (v === 0) {
      for (const [x, y] of [[-5, -13], [1, -18], [6, -11]]) {
        line(g, p.ink, 1.6, x * 0.4, 1, x, y);
        oval(g, p.ink, x, y, 3.4, 2.7);
        oval(g, '#ffc83d', x, y, 2.5, 1.8);
        oval(g, '#fff0a0', x - 0.6, y - 0.5, 1, 0.7);
      }
      cut(g, p.lipDark, 'M-7 1Q-9-7-4-7 0-5 0 1 1-7 6-6 8-2 6 1Z');
    } else if (v === 1) {
      for (const a of [-0.9, -0.4, 0.1, 0.6, 1.05]) at(g, 0, 1, a, 1, 1, () => cut(g, a > 0 ? p.lipDark : p.lip, 'M-1.6 0Q-2.4-8 0-15 2.4-8 1.6 0Z', p.ink, 0.8));
    } else {
      line(g, p.ink, 1.5, 0, 1, 1, -9);
      for (let i = 0; i < 6; i++) oval(g, theme === 'canopy' ? '#ff9a4c' : '#fffbe8', 1 + cos(i * 1.05) * 3.3, -11 + sin(i * 1.05) * 3, 2);
      oval(g, '#f0a52b', 1, -11, 1.8);
      cut(g, p.lipDark, 'M0 1Q-7 0-8-5-2-6 0 1Z');
    }
  } else if (theme === 'hollow') {
    for (const [x, h, r] of v ? [[-5, 8, 4], [3, 14, 6]] : [[0, 10, 5.4], [8, 6, 3.4], [-7, 5, 3]]) {
      line(g, plum, 4, x, 1, x, -h);
      line(g, '#e9f3d2', 2.2, x, 1, x, -h);
      cut(g, v ? '#ffb84a' : '#6fe8c2', `M${x - r} ${-h}Q${x - r * 0.8} ${-h - r * 1.5} ${x} ${-h - r * 1.5}T${x + r} ${-h}Q${x} ${-h + 2} ${x - r} ${-h}Z`, plum, 1.2);
      line(g, '#fffbe0', 1, x - r * 0.5, -h - r * 0.7, x, -h - r * 1.1);
    }
  } else if (theme === 'marsh') {
    for (const [x, h] of [[-4, 17], [1, 25], [6, 14]]) {
      line(g, p.ink, 1.5, x * 0.5, 1, x, -h);
      if (v < 2) line(g, '#5f3527', 3.8, x, -h + 1, x, -h + 7), line(g, '#9b5d38', 1.4, x - 0.7, -h + 1, x - 0.7, -h + 6);
    }
    cut(g, p.lipDark, 'M-3 1Q-10-9-12-15-3-9 0 1 5-10 11-13 9-4 4 1Z', p.ink, 0.8);
  } else if (theme === 'frost') {
    line(g, '#5b3a38', 1.8, 0, 1, -1, -8, -5, -14);
    line(g, '#5b3a38', 1.4, -1, -7, 5, -12);
    line(g, '#ffffff', 1.4, -2, -9, -6, -15);
    line(g, '#ffffff', 1.4, 1, -10, 5, -13);
    if (v) for (const [x, y] of [[-3, -7], [3, -9], [-5, -11]]) oval(g, '#2c4466', x, y, 2.4), oval(g, '#e0402f', x, y, 1.6);
  } else {
    // A candle somebody keeps lit for the post.
    cut(g, '#f7e3bd', 'M-3 1V-8H3V1Z', plum, 1.3);
    if (v) cut(g, '#f7e3bd', 'M4 1V-4H8.5V1Z', plum, 1.3);
    cut(g, '#ffb02e', 'M0-8Q-4-11 0-18 4-11 0-8Z', '#a33b1f', 1);
    oval(g, '#fffbd0', 0, -11, 1.2, 2);
  }
}

// Every tile is remembered from the last time it was drawn: the contract reports only
// solid neighbours, and ledges and water care about the others.
const seen = new Map<number, { kind: TileKind; t: number }>();
const spot = (x: number, y: number) => round(x / TILE) * 4096 + round(y / TILE);
const kin = (kind: TileKind, x: number, y: number, t: number) => {
  const s = seen.get(spot(x, y));
  return !!s && s.kind === kind && abs(t - s.t) < 0.5;
};

// Whole device pixels, so that no hairline opens between tiles as the camera drifts.
const screen = { a: 1, e: 0, d: 1, f: 0 };
const snapX = (x: number) => (round(x * screen.a + screen.e) - screen.e) / screen.a;
const snapY = (y: number) => (round(y * screen.d + screen.f) - screen.f) / screen.d;

function tile(c: Brush, theme: Theme, kind: TileKind, x: number, y: number, edges: Edges, t: number) {
  // Below the level's foot the backdrop takes over, with its burrows.
  if (y >= sill) return;
  const col = round(x / TILE), row = round(y / TILE);
  const v = floor(grain(col * 7 + row * 13) * 3);
  const mask = +edges.up | (+edges.down << 1) | (+edges.left << 2) | (+edges.right << 3);
  const px = snapX(x), py = snapY(y);
  c.save();
  c.translate(px, py);
  const by = (kind: TileKind, across: number, up: number) => kin(kind, x + across * TILE, y - up * TILE, t);
  const full = (up: number) => t - (seen.get(spot(x, y - up * TILE))?.t ?? -9) < 0.5;
  const pool = (up: number, wet: boolean) => {
    const top = snapY(y - up * TILE) - py;
    c.save();
    c.translate(0, top);
    water(c, theme, x, wet, snapX(x + TILE) - px, snapY(y - up * TILE + TILE) - py - top, t, v);
    c.restore();
  };
  // Treasure and brambles in a pool leave holes in the level's water: close them over.
  const lid = edges.up || full(1);
  const hole = !lid && (by('water', 0, 2) || (by('water', -1, 1) && by('water', 1, 1)));
  if (hole) pool(1, full(2));
  if (kind === 'water') pool(0, lid || hole);
  else if (kind !== 'ground' && (by('water', -1, 0) || by('water', 1, 0)) && (by('water', -1, 1) || by('water', 1, 1))) pool(0, true);
  if (kind === 'ground') {
    const a = ((col % 8) + 8) % 8, b = ((row % 4) + 4) % 4;
    if (!edges.up && v < 3 && grain(col * 3 + 11) < 0.34) {
      c.save();
      c.translate(8 + grain(col) * 16, 0);
      c.transform(1, 0, 0.07 * sin(t * 1.7 + col * 1.3), 1, 0, 0);
      print(c, `sprout${theme}${v}`, -14, -28, 28, 31, (g) => sprout(g, theme, v));
      c.restore();
    }
    print(c, `${theme}${mask}|${a}|${b}`, -6, -8, 44, 46, (g) => groundTile(g, theme, edges, a, b));
    if (y + TILE >= sill - 1) print(c, `sill${theme}${a}`, -1, 31, 34, 20, (g) => fringe(g, theme, a));
  } else if (kind === 'prize') {
    print(c, 'prize', -2, -2, 36, 36, prizeTile);
    const u = (t * 0.55 - col * 0.06) % 1;
    if (u > 0 && u < 0.3) {
      c.beginPath();
      c.rect(2, 2, 28, 28);
      c.clip();
      const s = mix(-14, 44, u / 0.3);
      faint(c, 0.62, () => poly(c, '#fffbe2', s, 0, s + 7, 0, s - 9, 32, s - 16, 32));
    }
  } else if (kind === 'used') print(c, 'used', -2, -2, 36, 36, usedTile);
  else if (kind === 'ledge') {
    const l = edges.left || kin('ledge', x - TILE, y, t), r = edges.right || kin('ledge', x + TILE, y, t);
    print(c, `ledge${theme}${l}${r}${v}`, -4, -5, 40, 30, (g) => ledgeTile(g, theme, l, r, v));
  } else if (kind !== 'water') {
    const draw = { block: blockTile, brick: brickTile, spike: spikeTile, pipe: logTile }[kind];
    // A pit in the isles has sides; brambles just stop.
    const e = kind === 'spike' && isles.isFar(theme) ? { ...edges, left: kin('spike', x - TILE, y, t), right: kin('spike', x + TILE, y, t) } : edges;
    print(c, `${kind}${theme}${mask}${+e.left}${+e.right}|${v}`, -7, -8, 46, 48, (g) => draw(g, theme, e, v));
  }
  c.restore();
  const key = spot(x, y), was = seen.get(key);
  if (was) (was.kind = kind), (was.t = t);
  else seen.set(key, { kind, t });
}

// Earth crumbles into the dark below the last row.
function fringe(g: Brush, theme: Theme, col: number) {
  const s = soil(theme);
  g.beginPath();
  g.moveTo(-1, 30);
  for (let i = 0; i <= 8; i++) g.lineTo(i * 4.25 - 1, (i % 8 ? 36 + (i % 2) * 5 + 9 * grain(col * 8 + i + 300) : 38));
  g.lineTo(33, 30);
  g.closePath();
  g.save();
  g.clip();
  g.drawImage(s, -col * TILE, TILE, SPAN, PATCH);
  g.fillStyle = wash(g, 31, 47, lands[theme].dark + '22', lands[theme].deep + 'c0');
  g.fillRect(-1, 31, 34, 20);
  g.restore();
}

function water(c: Brush, theme: Theme, x: number, wet: boolean, w: number, h: number, t: number, v: number) {
  const p = lands[theme];
  c.globalAlpha *= 0.8;
  if (wet) {
    c.fillStyle = p.waterDeep;
    c.fillRect(0, 0, w, h);
    c.globalAlpha *= 0.4;
    const u = 6 * sin(t * 0.8 + x);
    line(c, p.foam, 1.2, 6 + u, 12 + v * 4, 14 + u, 11 + v * 4, 20 + u, 12.5 + v * 4);
    return;
  }
  const swell = (i: number, k: number) => 3.4 + k + 1.7 * sin(((x + i * 4) / 64) * TAU + t * 2) + 0.8 * sin(((x + i * 4) / 32) * TAU - t * 2.7);
  const wave = (k: number) => {
    c.beginPath();
    c.moveTo(0, swell(0, k));
    for (let i = 1; i <= 8; i++) c.lineTo((i * w) / 8, swell(i, k));
  };
  wave(0);
  c.lineTo(w, h);
  c.lineTo(0, h);
  c.closePath();
  c.fillStyle = p.waterDeep;
  c.fill();
  wave(0);
  for (let i = 8; i >= 0; i--) c.lineTo((i * w) / 8, swell(i, 6.5 + 2.5 * sin(i * 0.785 + x)));
  c.closePath();
  c.fillStyle = p.water;
  c.fill();
  c.globalAlpha = min(1, c.globalAlpha * 1.25);
  wave(0);
  c.lineWidth = 2;
  c.strokeStyle = p.foam;
  c.lineCap = 'butt';
  c.stroke();
}

// ── Scenery ─────────────────────────────────────────────────────────────────
interface Strip {
  pace: number; // 0 fixed to the glass, 1 fixed to the trail
  tall: number; // height above the foot
  foot: string; // the ink it ends in, carried on below the strip
  sheet: HTMLCanvasElement;
}
const scenes: Record<Theme, () => Scene> = {
  ...isles.scenes,
  // Early morning, the whole valley below: patchwork hills, mills, a village waking up.
  meadow: () => ({
    sky: ['#3a9db0', '#7fcbc4', '#d5ebc6', '#ffecbb', '#ffdca0'],
    bands: '#fff6d2',
    strips: [
      {
        pace: 0.07, tall: 350, fine: 1.75,
        draw(g) {
          for (const [x, w, h, s] of [[90, 150, 190, 3], [330, 180, 250, 11], [560, 130, 175, 23], [760, 190, 268, 37], [950, 140, 200, 41]]) peak(g, x, -84, w, h, s, '#74a9b0', '#a6cdc6', '#fff7e2');
          for (const [x, w, h, s] of [[200, 120, 110, 53], [450, 140, 130, 61], [670, 120, 105, 71], [880, 130, 120, 83]]) peak(g, x, -74, w, h, s, '#6ba39f', '#90c0ae', '');
          haze(g, '#ffe6b4', -220, -80);
          fleck(g, '#ffffff40', 700, -350, 5);
        },
      },
      {
        pace: 0.15, tall: 240, fine: 2,
        draw(g) {
          const back = roll(1.1, -128, 34), front = roll(3.4, -92, 26);
          for (let i = 0; i < 46; i++) {
            const x = grain(i + 300) * WIDE;
            fir(g, x, back(x) + 4, 24 + grain(i) * 22, '#6aa88c', '#8cc09a', i);
          }
          hill(g, '#a4cd8f', back);
          // Fields, stitched together.
          g.save();
          g.globalCompositeOperation = 'source-atop';
          for (let i = 0; i < 13; i++) put(g, i * 80 + 20, -104 + 12 * sin(i * 2), 90, () => {
            g.transform(1, 0, -0.9, 0.5, 0, 0);
            g.fillStyle = ['#e9d98a', '#8dc27d', '#c5d98a', '#f0c987'][i % 4];
            g.beginPath();
            g.roundRect(-30, -34, 62, 66, 8);
            g.fill();
            for (let k = 0; k < 6; k++) line(g, '#5f9c6a55', 2, -26, -28 + k * 11, 28, -28 + k * 11);
          });
          g.restore();
          cottage(g, 300, back(300) + 8, 0.62, '#fff2d2', '#dd6a42', '#a9604a', '#ffcf6b');
          cottage(g, 336, back(336) + 12, 0.52, '#fbe3b8', '#c85a3e', '#a05a48', '#ffcf6b');
          cottage(g, 268, back(268) + 10, 0.46, '#fff2d2', '#e2844a', '#a9604a', '#ffcf6b');
          windmill(g, 420, back(420) + 6, 0.92, '#fff0cf', '#cf5f41', '#9c6a58', '#fff8e4');
          windmill(g, 862, back(862) + 4, 0.7, '#f8e3bb', '#d9774a', '#9c6a58', '#fff8e4');
          hill(g, '#8fc384', front);
          for (let i = 0; i < 9; i++) {
            const x = 40 + i * 114 + grain(i) * 40;
            crown(g, x, front(x) + 5, 13 + grain(i + 5) * 8, '#74b27c', '#9dce86', '#5b9b74', i * 9, '#7d7a5c');
          }
          haze(g, '#ffedbd', -150, -50, 'b0');
          fleck(g, '#ffffff38', 800, -240, 9);
        },
      },
      {
        pace: 0.3, tall: 250, fine: 2.5,
        draw(g) {
          const back = roll(5.2, -88, 22), front = roll(0.4, -58, 16);
          for (let i = 0; i < 40; i++) {
            const x = (i < 15 ? 40 + grain(i + 7) * 210 : i < 28 ? 470 + grain(i + 7) * 180 : 800 + grain(i + 7) * 190), h = 62 + grain(i + 60) * 74;
            fir(g, x, back(x) + 8, h, i % 3 ? '#4d977a' : '#5aa37f', '#83bf83', i * 13);
          }
          hill(g, '#76b478', back);
          for (const [x, r, s] of [[318, 40, 3], [392, 31, 8], [735, 44, 15], [1000, 33, 27]]) crown(g, x, back(x) + 10, r, '#5da674', '#93c86f', '#458d6c', s, '#6f6a4e');
          hill(g, '#69ab74', front);
          // A lane with a fence, for the post to run beside.
          for (let i = 0; i < 26; i++) {
            const x = 440 + i * 15;
            if (x < 700) put(g, x, front(x), 20, () => line(g, '#d9c799', 3, 0, 4, 0, -15));
          }
          for (const dy of [-12, -6]) {
            g.beginPath();
            for (let x = 436; x < 700; x += 8) g.lineTo(x, front(x) + dy);
            g.lineWidth = 2;
            g.strokeStyle = '#d9c799';
            g.stroke();
          }
          verge(g, front, '#5d9f73', 7, 15, 40);
          haze(g, '#d9ecb0', -110, 20, '70');
          fleck(g, '#ffffff2c', 900, -250, 21);
        },
      },
      {
        pace: 0.55, tall: 150, fine: 2.5,
        draw(g) {
          const top = roll(2.2, -62, 9);
          for (let i = 0; i < 17; i++) {
            const x = i * 60 + grain(i + 3) * 40;
            if (i % 5 !== 2) crown(g, x, top(x) - 1, 19 + grain(i + 70) * 14, '#4a9268', '#6db06a', '#397c5f', i * 5 + 2);
          }
          for (const x of [150, 452, 770]) {
            // Foxgloves.
            for (const [dx, h] of [[0, 68], [15, 52], [-13, 46]]) put(g, x + dx, top(x) + 2, 40, () => {
              line(g, '#397c5f', 2.4, 0, 4, 0, -h);
              for (let k = 0; k < 7; k++) {
                const s = 5.6 - k * 0.6;
                cut(g, k % 2 ? '#e58d8a' : '#f3b19a', `M${k % 2 ? -1 : 1} ${round(-h + k * 6 + 4)}q${k % 2 ? -s : s}-1 ${k % 2 ? -s : s} ${round(s)}t${k % 2 ? s : -s}-2Z`);
              }
            });
          }
          hill(g, '#428965', top);
          for (const x of [70, 356, 610, 905]) fern(g, x, top(x) + 6, 46, '#3a7d5e', '#5ca268');
          verge(g, top, '#3f8564', 5, 21, 80);
          fleck(g, '#c9e58a50', 500, -150, 31);
        },
      },
    ],
  }),
  // Under the roots of the great oak: a lantern-lit cavern with its own still weather.
  hollow: () => ({
    sky: ['#142b45', '#1d5468', '#3c8f92', '#6fbcab', '#4b979a'],
    bands: '#c5fbdc',
    strips: [
      {
        pace: 0.08, tall: 400, fine: 1.75,
        draw(g) {
          // Far wall: arches opening on more light.
          hill(g, '#3f8c94', roll(0.7, -120, 30));
          for (const [x, w, h] of [[120, 74, 230], [380, 96, 290], [640, 70, 215], [880, 90, 262]]) put(g, x, 0, 260, () => {
            cut(g, '#3f8c94', `M${-w - 70} 0Q${-w - 46}-200 ${-w - 90}-400H${w + 90}Q${w + 44}-200 ${w + 76} 0H${w}Q${w + 6} ${-h} 0 ${-h}T${-w} 0Z`);
            cut(g, '#58a9a4', `M${-w - 8} 0Q${-w - 2} ${-h - 10} 0 ${-h - 10}L0 ${-h}Q${-w + 4} ${-h} ${-w} 0Z`);
          });
          for (let i = 0; i < 34; i++) {
            const x = grain(i + 800) * WIDE, h = 30 + grain(i + 820) * 90;
            put(g, x, -400, 20, () => cut(g, i % 2 ? '#3f8c94' : '#357f8a', `M-9 0Q-3 ${round(h * 0.5)} 0 ${round(h)} 3 ${round(h * 0.5)} 9 0Z`));
          }
          haze(g, '#a9e8cb', -210, -60, '90');
          fleck(g, '#d5fff030', 700, -400, 12);
        },
      },
      {
        pace: 0.17, tall: 400, fine: 2,
        draw(g) {
          const floor1 = roll(2.6, -98, 22);
          // Mushrooms as tall as houses.
          for (const [x, h, r, warm] of [[90, 150, 58, 1], [205, 92, 36, 0], [430, 178, 70, 0], [540, 104, 40, 1], [720, 138, 52, 0], [905, 168, 62, 1]]) put(g, x, floor1(x) + 8, 100, () => {
            cut(g, '#8fcdb6', `M-9 0Q-4 ${round(-h * 0.6)}-7 ${-h}H7Q5 ${round(-h * 0.5)} 12 0Z`);
            cut(g, '#5fa9a0', `M3 0Q1 ${round(-h * 0.6)} 2 ${-h}H7Q5 ${round(-h * 0.5)} 12 0Z`);
            at(g, 0, -h, 0, r / 50, r / 50, () => {
              cut(g, warm ? '#f3c07a' : '#a6ecc8', 'M-50 4Q0 24 50 4 30-4 0-4T-50 4Z');
              for (let k = -4; k <= 4; k++) line(g, warm ? '#c98a5a' : '#6fbda6', 1.4, k * 5, -2, k * 9.4, 9 - abs(k) * 1.2);
              cut(g, warm ? '#d97b55' : '#3f9d97', 'M-54 5C-54-28-26-46 0-46S54-28 54 5Q0-14-54 5Z');
              cut(g, warm ? '#f5a56a' : '#74cfb6', 'M-50 0C-48-24-24-41 0-41 12-41 22-38 30-32 4-36-30-24-50 0Z');
              for (const [u, v, s] of [[-22, -22, 5], [4, -31, 6], [27, -18, 4.6], [-38, -8, 3], [42, -4, 3]]) oval(g, warm ? '#ffe3a8' : '#d3ffe4', u, v, s, s * 0.7);
            });
          });
          hill(g, '#2f7680', floor1);
          // Roots the thickness of streets.
          for (const [x, w, d] of [[300, 26, 1], [610, 34, -1], [990, 28, 1]]) put(g, x, -400, 160, () => {
            cut(g, '#245f70', `M${-w * 1.9} 0Q${-w} 110 ${d * 26 - w * 0.6} 190T${d * 14 - 4} 330Q${d * 30 + w * 0.3} 230 ${d * 34 + w * 0.5} 170T${w * 2} 0Z`);
            line(g, '#3f8c94', 3, -w, 6, -w * 0.3 + d * 10, 100, d * 22 - w * 0.2, 180);
            for (const [w1, x0, y0, x1, y1, x2, y2] of [[8, d * 28, 130, d * 84, 190, d * 58, 292], [6, d * 20, 200, -d * 44, 232, -d * 24, 312], [4, d * 62, 200, d * 104, 226, d * 96, 280]]) {
              g.lineWidth = w1;
              g.strokeStyle = '#245f70';
              g.beginPath();
              g.moveTo(x0, y0);
              g.quadraticCurveTo(x1, y1, x2, y2);
              g.stroke();
            }
          });
          haze(g, '#8fdcc4', -140, -30, '80');
          fleck(g, '#d5fff02c', 800, -400, 44);
        },
      },
      {
        pace: 0.32, tall: 400, fine: 2.5,
        draw(g) {
          const top = roll(4.4, -68, 13);
          // Strings of lanterns, hung by whoever sweeps the place.
          for (const x of [0, 256, 512, 768]) put(g, x, -372, 300, () => {
            g.beginPath();
            g.moveTo(0, 0);
            g.quadraticCurveTo(128, 100, 256, 0);
            g.lineWidth = 2;
            g.strokeStyle = '#1c4c60';
            g.stroke();
            for (const u of [0.14, 0.32, 0.5, 0.68, 0.86]) {
              const lx = u * 256, ly = 200 * u * (1 - u);
              glow(g, lx, ly + 13, 26, '#ffd27a5c');
              line(g, '#1c4c60', 1.6, lx, ly, lx, ly + 6);
              cut(g, '#eaae58', `M${lx - 5} ${ly + 6}H${lx + 5}L${lx + 7} ${ly + 18}H${lx - 7}Z`);
              cut(g, '#ffe3a0', `M${lx - 2.4} ${ly + 8}H${lx + 2.4}L${lx + 3} ${ly + 16}H${lx - 3}Z`);
              cut(g, '#1c4c60', `M${lx - 7} ${ly + 7}L${lx} ${ly + 2} ${lx + 7} ${ly + 7}ZM${lx - 7.4} ${ly + 18}H${lx + 7.4}V${ly + 20}H${lx - 7.4}Z`);
            }
          });
          // Crystals and stones on the near bank.
          for (const [x, s] of [[70, 1], [350, 0.8], [590, 1.15], [860, 0.9]]) put(g, x, top(x) + 6, 70, () => {
            g.scale(s, s);
            for (const [a, h, w] of [[-0.42, 44, 9], [0.36, 50, 10], [0, 70, 12]]) at(g, 0, 0, a, 1, 1, () => {
              poly(g, '#4fb4ae', -w, 0, -w, -h + 12, 0, -h, w, -h + 12, w, 0);
              poly(g, '#9cf0d2', -w, 0, -w, -h + 12, 0, -h, -w * 0.2, -h + 16, -w * 0.2, 0);
            });
          });
          hill(g, '#225a6b', top);
          for (let i = 0; i < 26; i++) {
            const x = grain(i + 600) * WIDE, r = 3 + grain(i) * 5, h = 6 + grain(i + 50) * 16;
            put(g, x, top(x) + 3, 14, () => {
              line(g, '#5fa9a0', 2, 0, 0, 0, -h);
              cut(g, i % 3 ? '#54c2ab' : '#f0a65e', `M${-r} ${-h}Q${-r * 0.8} ${-h - r * 1.5} 0 ${-h - r * 1.5}T${r} ${-h}Z`);
            });
          }
          for (const x of [180, 470, 760]) fern(g, x, top(x) + 6, 44, '#1c4c60', '#2f7680');
          verge(g, top, '#225a6b', 8, 13, 5);
          haze(g, '#4fa6a4', -90, 20, '58');
          fleck(g, '#c5fbdc30', 700, -400, 66);
        },
      },
    ],
  }),
  // High in the old trees at the end of an autumn afternoon.
  canopy: () => ({
    sky: ['#e79a4e', '#f7c36c', '#fde2a0', '#fff3cb', '#f5e6ae'],
    bands: '#fffbe0',
    strips: [
      {
        pace: 0.06, tall: 420, fine: 1.75,
        draw(g) {
          for (let i = 0; i < 22; i++) {
            const x = i * 47 + grain(i + 5) * 26, w = 9 + grain(i + 25) * 13;
            put(g, x, 0, 40, () => cut(g, i % 2 ? '#e6cd8b' : '#dcc182', `M${-w} 10L${-w * 0.7}-420H${w * 0.7}L${w} 10Z`));
          }
          const top = roll(1.9, -128, 30);
          for (let i = 0; i < 30; i++) {
            const x = i * 34 + grain(i + 44) * 20;
            crown(g, x, top(x) - 4, 26 + grain(i + 14) * 20, '#d3c67c', '#ece09b', '#bfb26d', i * 7);
          }
          hill(g, '#cfc27a', top);
          for (let i = 0; i < 15; i++) crown(g, i * 70 + 20, -408 + grain(i) * 26, 40 + grain(i + 8) * 26, '#e0c67c', '#f3dd98', '#ceb06a', i * 3 + 100);
          haze(g, '#fff1c2', -260, -80, 'c0');
          fleck(g, '#ffffff38', 700, -420, 15);
        },
      },
      {
        pace: 0.16, tall: 420, fine: 2,
        draw(g) {
          // Trunks, a rope bridge between them, and one house with its lamp lit.
          for (const [x, w] of [[60, 24], [330, 34], [640, 28], [890, 38]]) put(g, x, 0, 220, () => {
            cut(g, '#b98a55', `M${-w * 1.5} 10Q${-w}-90 ${-w * 0.8}-420H${w * 0.8}Q${w}-90 ${w * 1.5} 10Z`);
            cut(g, '#9a6d48', `M${w * 0.24} 10Q${w * 0.3}-120 ${w * 0.3}-420H${w * 0.8}Q${w}-90 ${w * 1.5} 10Z`);
            for (let k = 0; k < 9; k++) line(g, '#d3a768', 2, -w * 0.5 + (k % 3) * w * 0.3, -30 - k * 42, -w * 0.46 + (k % 3) * w * 0.3, -54 - k * 42);
            line(g, '#b98a55', w * 0.5, w * 0.4, -238, w * 1.9, -282, w * 3, -286);
            line(g, '#b98a55', w * 0.42, -w * 0.4, -300, -w * 1.8, -336);
          });
          for (const [a, b, y] of [[84, 306, -170], [664, 860, -206]]) {
            for (const dy of [0, -17]) {
              g.beginPath();
              g.moveTo(a, y + dy);
              g.quadraticCurveTo((a + b) / 2, y + dy + 34, b, y + dy);
              g.lineWidth = dy ? 1.6 : 4.4;
              g.strokeStyle = '#84593f';
              g.stroke();
            }
            for (let i = 1; i < 16; i++) {
              const u = i / 16, x = mix(a, b, u), v = y + 68 * u * (1 - u);
              line(g, '#84593f', 1.2, x, v, x, v - 17);
            }
          }
          put(g, 330, -206, 120, () => {
            cut(g, '#84593f', 'M-62 2H62V9H-62Z');
            line(g, '#84593f', 4, -48, 8, -26, 40);
            line(g, '#84593f', 4, 48, 8, 26, 40);
            cut(g, '#f2d79a', 'M-40 2V-36H40V2Z');
            cut(g, '#c69a66', 'M22 2V-36H40V2Z');
            cut(g, '#c65b3a', 'M-52-32Q-24-48 0-78 26-48 52-32Z');
            cut(g, '#e98a4e', 'M-52-32Q-24-48 0-78L-10-32Z');
            cut(g, '#84593f', 'M-8 2V-18Q0-26 8-18V2Z');
            for (const u of [-27, 20]) (cut(g, '#84593f', `M${u - 2}-25h13v14h-13Z`), cut(g, '#ffe68c', `M${u}-23h9v10h-9Z`));
            for (let i = -60; i <= 60; i += 12) line(g, '#84593f', 1.6, i, 2, i, -11);
            line(g, '#84593f', 1.6, -61, -11, -41, -11);
            line(g, '#84593f', 1.6, 41, -11, 61, -11);
          });
          const top = roll(3.8, -92, 24);
          for (let i = 0; i < 24; i++) {
            const x = i * 43 + grain(i + 31) * 24;
            crown(g, x, top(x) - 2, 24 + grain(i + 9) * 20, i % 4 ? '#b7b160' : '#d3a552', i % 4 ? '#dcd27c' : '#eec673', i % 4 ? '#9a9852' : '#b58a48', i * 11);
          }
          hill(g, '#afab5e', top);
          for (const [x, y, r] of [[150, -330, 40], [245, -300, 34], [420, -296, 38], [555, -350, 46], [730, -296, 36], [790, -340, 40], [985, -300, 44], [30, -372, 40]])
            crown(g, x, y, r, '#c9ac56', '#ecd079', '#ab8e49', x);
          haze(g, '#fff0bb', -190, -40, 'a0');
          fleck(g, '#ffffff30', 800, -420, 25);
        },
      },
      {
        pace: 0.32, tall: 420, fine: 2.5,
        draw(g) {
          for (const [x, w] of [[215, 40], [770, 50]]) put(g, x, 0, 240, () => {
            cut(g, '#8c5f42', `M${-w * 1.7} 20Q${-w * 0.9}-70 ${-w * 0.8}-420H${w * 0.8}Q${w * 0.9}-70 ${w * 1.8} 20Z`);
            cut(g, '#734a38', `M${w * 0.2} 20Q${w * 0.35}-120 ${w * 0.3}-420H${w * 0.8}Q${w * 0.9}-70 ${w * 1.8} 20Z`);
            cut(g, '#ad7b50', `M${-w * 1.2} 14Q${-w * 0.72}-80 ${-w * 0.68}-420H${-w * 0.5}Q${-w * 0.56}-90 ${-w * 0.8} 14Z`);
            for (let k = 0; k < 14; k++) {
              const u = -w * 0.44 + (k % 4) * w * 0.32, v = -20 - k * 29;
              line(g, '#5f3b30', 2.4, u, v, u + 3, v - 14, u - 1, v - 30);
            }
            oval(g, '#5f3b30', -w * 0.1, -196, 11, 15);
            oval(g, '#ffd873', -w * 0.1, -194, 7, 10);
            for (const [k, s] of [[-128, 1], [-262, -1], [-300, 1]]) at(g, s * w * 0.72, k, 0, s, 1, () => {
              cut(g, '#d8a660', 'M-4 0Q18-9 26 0 18 9-4 7Z');
              cut(g, '#f3d08c', 'M-4 0Q18-9 26 0 10-2-4 2Z');
            });
          });
          const top = roll(0.9, -60, 13);
          for (let i = 0; i < 22; i++) {
            const x = i * 47 + grain(i + 71) * 26, warm = i % 5 === 1;
            crown(g, x, top(x), 20 + grain(i + 91) * 17, warm ? '#c98944' : '#839a4c', warm ? '#e9b25c' : '#b3bf62', warm ? '#a56b3b' : '#677f43', i * 17);
          }
          hill(g, '#76904a', top);
          verge(g, top, '#6f8a48', 6, 16, 33);
          for (const [x, y, r] of [[120, -396, 46], [200, -410, 40], [330, -404, 50], [690, -404, 44], [800, -412, 52], [900, -392, 40]])
            crown(g, x, y, r, '#8fa04c', '#c1c763', '#6f8344', x + 3);
          haze(g, '#f6e4a0', -120, 20, '50');
          fleck(g, '#fff6c040', 900, -420, 35);
        },
      },
    ],
  }),
  // Dusk on the water: a low red sun, stilt houses, reeds.
  marsh: () => ({
    sky: ['#3f6f78', '#7da08b', '#d9b583', '#f6a873', '#f7c790'],
    bands: '#ffe7b8',
    strips: [
      {
        pace: 0.06, tall: 260, fine: 1.75,
        draw(g) {
          const top = roll(2.8, -176, 14);
          for (let i = 0; i < 44; i++) {
            const x = i * 23.5 + grain(i + 2) * 14;
            fir(g, x, top(x) + 6, 30 + grain(i + 22) * 44, '#a08a78', '', i * 3);
          }
          hill(g, '#a08a78', top);
          haze(g, '#f8c08c', -240, -140, 'd0');
          // The lake, with the sun on it.
          setFooting('#eab183');
          g.fillStyle = footing;
          g.fillRect(-4, -156, WIDE + 8, 220);
          for (let i = 0; i < 60; i++) {
            const y = -153 + grain(i + 9) ** 1.4 * 90, w = 14 + grain(i + 19) * 60;
            put(g, grain(i + 29) * WIDE, y, 90, () => cut(g, i % 3 ? '#ffd9a0' : '#c98d74', `M${round(-w)} 0Q0-2.4 ${round(w)} 0 0 2.4 ${round(-w)} 0Z`));
          }
          fleck(g, '#ffffff30', 600, -260, 3);
        },
      },
      {
        pace: 0.16, tall: 270, fine: 2,
        draw(g) {
          const top = roll(1.4, -88, 9);
          const house = (x: number, s: number) => put(g, x, top(x) + 4, 110, () => {
            g.scale(s, s);
            for (const u of [-34, -12, 12, 34]) line(g, '#5d5a50', 4, u, 6, u * 0.92, -34);
            line(g, '#5d5a50', 2, -34, -2, 12, -30);
            cut(g, '#5d5a50', 'M-50-36H52V-30H-50Z');
            cut(g, '#c9a274', 'M-34-36V-70H30V-36Z');
            cut(g, '#93745c', 'M14-36V-70H30V-36Z');
            cut(g, '#7d5a4c', 'M-46-64Q-20-78-8-102L16-100Q24-78 44-64Z');
            cut(g, '#a87a58', 'M-46-64Q-20-78-8-102L-2-101-12-64Z');
            cut(g, '#ffdf83', 'M-24-60H-12V-46H-24ZM18-58H26V-46H18Z');
            cut(g, '#5d5a50', 'M-4-36V-56H8V-36ZM8-100V-114H15V-100Z');
            line(g, '#5d5a50', 2, 46, -36, 46, -56, 56, -56);
            glow(g, 56, -48, 18, '#ffcf6a99');
            cut(g, '#fff0a8', 'M53-55H59V-44H53Z');
          });
          house(230, 0.95);
          house(700, 1.15);
          // Willows trail in the water.
          for (const [x, r] of [[60, 58], [430, 70], [905, 64]]) put(g, x, top(x) + 6, 140, () => {
            cut(g, '#5f5a4c', `M-10 6Q-1-40-12-78L-26-104-18-108-4-88 4-120 12-118 7-84 24-104 30-98 10-70Q6-36 13 6Z`);
            for (const [u, v, w, d] of [[-0.86, 1.5, 0.42, 72], [0.84, 1.55, 0.44, 78], [-0.42, 1.95, 0.44, 88], [0.44, 2, 0.42, 82], [0, 2.2, 0.42, 58]]) {
              const x0 = u * r, y0 = -v * r, w0 = w * r;
              oval(g, '#6f7854', x0 + 2, y0 + 4, w0 * 1.06, w0 * 0.72);
              for (let k = 0; k < 9; k++) {
                const q = k / 8 - 0.5, sx = x0 + q * w0 * 2, fall = d * (0.55 + 0.6 * grain(k + x0 + r));
                g.fillStyle = k % 3 === 1 ? '#8b9262' : '#6f7854';
                g.beginPath();
                g.moveTo(sx - 4.5, y0);
                g.bezierCurveTo(sx - 3 + u * 10, y0 + fall * 0.5, sx + u * 12, y0 + fall * 0.8, sx + u * 9, y0 + fall);
                g.bezierCurveTo(sx + 4 + u * 12, y0 + fall * 0.7, sx + 6, y0 + fall * 0.4, sx + 4.5, y0);
                g.fill();
              }
              oval(g, '#8b9262', x0, y0, w0, w0 * 0.64);
              oval(g, '#a9ac70', x0 - w0 * 0.2, y0 - w0 * 0.16, w0 * 0.66, w0 * 0.36);
            }
          });
          hill(g, '#87865f', top);
          verge(g, top, '#757c57', 4, 26, 12);
          // Open water in front, and a heron who has seen it all.
          haze(g, '#f4bf8c', -130, -20, '90');
          put(g, 560, top(560) - 2, 40, () => {
            line(g, '#66655a', 1.8, -2, 6, -1, -22);
            line(g, '#66655a', 1.8, 4, 6, 3, -22);
            cut(g, '#ece3cf', 'M-20-18Q-10-38 8-36 10-46 6-52 4-62 12-64L30-58 14-56Q18-46 14-34 8-18-20-18Z');
            cut(g, '#8d8b86', 'M-20-18Q-10-34 6-31 2-20-20-18Z');
          });
          fleck(g, '#ffffff2c', 700, -270, 13);
        },
      },
      {
        pace: 0.33, tall: 190, fine: 2.5,
        draw(g) {
          const top = roll(4.9, -62, 10);
          for (let i = 0; i < 40; i++) {
            const x = grain(i + 210) * WIDE, h = 52 + grain(i + 240) * 62;
            put(g, x, top(x) + 6, 30, () => {
              const s = (grain(i + 260) - 0.5) * 14;
              g.beginPath();
              g.moveTo(0, 4);
              g.quadraticCurveTo(0, -h * 0.5, s, -h);
              g.lineWidth = 2.2;
              g.strokeStyle = '#566f50';
              g.stroke();
              if (i % 3) (line(g, '#6f4a3a', 7, s, -h + 2, s * 0.86, -h + 17), line(g, '#a87650', 2, s - 1.6, -h + 3, s * 0.86 - 1.6, -h + 14));
              else {
                g.fillStyle = '#6d8455';
                g.beginPath();
                g.moveTo(-2, 4), g.quadraticCurveTo(-6, -h * 0.5, s - 16, -h * 0.86), g.quadraticCurveTo(2, -h * 0.4, 3, 4), g.fill();
              }
            });
          }
          // An upturned punt.
          put(g, 330, top(330) + 4, 80, () => {
            cut(g, '#7c4f3f', 'M-52 4Q-40-20 0-22T54 4Z');
            cut(g, '#a8704f', 'M-52 4Q-40-20 0-22 16-22 26-19-16-14-30 4Z');
            line(g, '#5c3a34', 1.8, -36, -6, 36, -8);
          });
          hill(g, '#55725a', top);
          for (const x of [120, 560, 800]) fern(g, x, top(x) + 6, 42, '#4c6a52', '#738c58');
          verge(g, top, '#4c6a52', 5, 24, 77);
          haze(g, '#d9b07c', -100, 10, '48');
          fleck(g, '#ffe7b840', 600, -190, 23);
        },
      },
    ],
  }),
  // Blue hour above the snow line. The windows are the only warm thing for miles.
  frost: () => ({
    sky: ['#1f3f6b', '#3d6c97', '#86a9c0', '#e3bdb4', '#f7d9bd'],
    bands: '#fff1dc',
    strips: [
      {
        pace: 0.06, tall: 370, fine: 1.75,
        draw(g) {
          for (const [x, w, h, s] of [[60, 140, 225, 7], [250, 170, 280, 17], [470, 150, 205, 29], [690, 200, 296, 43], [900, 150, 235, 59]]) peak(g, x, -78, w, h, s, '#5f86ab', '#93b2cb', '#fdf3ee');
          for (const [x, w, h, s] of [[150, 120, 120, 67], [370, 130, 140, 73], [580, 120, 112, 87], [810, 140, 130, 97], [1000, 110, 118, 101]]) peak(g, x, -70, w, h, s, '#6d92b3', '#a5bfd2', '#eef3f5');
          haze(g, '#f3cfc0', -230, -80, 'd0');
          fleck(g, '#ffffff50', 900, -370, 6);
        },
      },
      {
        pace: 0.16, tall: 260, fine: 2,
        draw(g) {
          const back = roll(0.6, -124, 28), front = roll(3.1, -90, 20);
          for (let i = 0; i < 58; i++) {
            const x = grain(i + 410) * WIDE;
            fir(g, x, back(x) + 5, 36 + grain(i + 430) * 46, '#5b83a6', '#7ea0bd', i * 5, '#dfeaf1');
          }
          hill(g, '#cfdfe9', back);
          for (const [x, s] of [[210, 0.95], [262, 0.72], [640, 1.05], [900, 0.8]]) {
            const y = back(x) + 14;
            cottage(g, x, y, s, '#8a6a64', '#f7fbfc', '#54506a', '#ffcf62');
            put(g, x - 4 * s, y - 13 * s, 40, () => glow(g, 0, 0, 24 * s, '#ffc25a77'));
          }
          hill(g, '#b9d0de', front);
          for (let i = 0; i < 16; i++) {
            const x = i * 64 + grain(i + 470) * 40;
            fir(g, x, front(x) + 5, 44 + grain(i + 480) * 30, '#4b7396', '#6f94b3', i * 7 + 3, '#f2f8fa');
          }
          haze(g, '#eccfc6', -150, -40, '90');
          fleck(g, '#ffffff50', 900, -260, 16);
        },
      },
      {
        pace: 0.32, tall: 270, fine: 2.5,
        draw(g) {
          const top = roll(5.5, -66, 15);
          for (let i = 0; i < 26; i++) {
            const x = (i < 9 ? grain(i + 510) * 190 : i < 18 ? 400 + grain(i + 510) * 210 : 760 + grain(i + 510) * 200);
            fir(g, x, top(x) + 9, 92 + grain(i + 530) * 92, '#365c80', '#527ea2', i * 9 + 1, '#eef6f9');
          }
          hill(g, '#8fb0c8', top);
          hill(g, '#7a9fbb', (x) => top(x) + 13 + 5 * sin((x / WIDE) * TAU * 4));
          // Frozen falls.
          put(g, 330, top(330) + 14, 70, () => {
            cut(g, '#53789a', 'M-92 10L-86-30-64-58-40-96-12-88 20-104 52-90 72-52 90-28 98 10Z');
            cut(g, '#7ea3c0', 'M-92 10L-86-30-64-58-40-96-34-60-52-24-46 10Z');
            for (const [x, w, h, v] of [[-24, 9, 78, 0], [-8, 11, 88, 1], [12, 10, 92, 0], [30, 9, 80, 1], [44, 6, 62, 0]]) {
              cut(g, v ? '#dff3f8' : '#b4d9ea', `M${x - w} ${-h}Q${x} ${-h - 7} ${x + w} ${-h}L${x + w * 0.7} -22 ${x + w * 0.2} ${-4 - v * 8} ${x - w * 0.4} -16 ${x - w * 0.8} -30Z`);
              line(g, '#ffffff', 1.6, x - w * 0.4, -h + 6, x - w * 0.3, -h * 0.5);
            }
            cut(g, '#f7fbfc', 'M-70-54L-42-98-14-92 20-108 54-92 76-52Q66-66 54-68 44-92 30-78 18-92 6-80-6-94-18-78-30-90-38-74-56-72-70-54Z');
          });
          haze(g, '#d5d6dd', -110, 20, '50');
          fleck(g, '#ffffff60', 900, -270, 26);
        },
      },
      {
        pace: 0.55, tall: 120, fine: 2.5,
        draw(g) {
          const top = roll(2.4, -58, 8);
          for (let i = 0; i < 15; i++) {
            const x = i * 70 + grain(i + 550) * 40;
            put(g, x, top(x) + 4, 50, () => {
              const r = 15 + grain(i + 560) * 13;
              oval(g, '#446d91', 0, -r * 0.5, r * 1.35, r);
              cut(g, '#e4eff5', `M${round(-r * 1.36)} ${round(-r * 0.4)}Q${round(-r)} ${round(-r * 1.6)} 0 ${round(-r * 1.58)}T${round(r * 1.36)} ${round(-r * 0.4)}Q${round(r * 0.9)} ${round(-r * 0.9)} ${round(r * 0.5)} ${round(-r * 0.5)}T${round(-r * 0.4)} ${round(-r * 0.6)}T${round(-r * 1.36)} ${round(-r * 0.4)}Z`);
              if (i % 3 === 0) for (const [u, v] of [[-6, -4], [4, -7], [11, -2]]) oval(g, '#e0573f', u, v, 2.2);
            });
          }
          hill(g, '#5f89a9', top);
          fleck(g, '#ffffff70', 500, -120, 36);
        },
      },
    ],
  }),
  // Old Grumblemoss's fort, at the red end of the day.
  keep: () => ({
    sky: ['#4a2540', '#8d3a47', '#d8653f', '#f9a14e', '#ffd084'],
    bands: '#ffe6a4',
    strips: [
      {
        pace: 0.06, tall: 340, fine: 1.75,
        draw(g) {
          for (const [x, w, h, s] of [[110, 170, 200, 9], [360, 150, 165, 19], [600, 190, 230, 31], [860, 170, 190, 47]]) peak(g, x, -80, w, h, s, '#a04f4e', '#c96d52', '');
          const top = roll(1.2, -110, 22);
          for (let i = 0; i < 46; i++) {
            const x = i * 22.3 + grain(i + 1) * 12;
            fir(g, x, top(x) + 6, 34 + grain(i + 610) * 42, '#964a4b', '', i * 3 + 2);
          }
          hill(g, '#964a4b', top);
          haze(g, '#ffb263', -230, -70, 'c8');
          fleck(g, '#ffe0a040', 700, -340, 8);
        },
      },
      {
        pace: 0.15, tall: 360, fine: 2,
        draw(g) {
          const wall = '#86464d', dark = '#6b3644', lit = '#b0624f', pane = '#ffd873';
          const tower = (x: number, w: number, h: number, roof: boolean) => put(g, x, 0, 120, () => {
            cut(g, wall, `M${-w * 1.1} 10L${-w}${-h}H${w}L${w * 1.1} 10Z`);
            cut(g, dark, `M${w * 0.3} 10V${-h}H${w}L${w * 1.1} 10Z`);
            cut(g, lit, `M${-w * 1.1} 10L${-w}${-h}H${-w * 0.74}L${-w * 0.8} 10Z`);
            cut(g, wall, `M${-w * 1.28} ${-h - 16}H${w * 1.28}V${-h}H${w}V${-h + 7}H${-w}V${-h}H${-w * 1.28}Z`);
            cut(g, dark, `M${w * 0.3} ${-h - 16}H${w * 1.28}V${-h}H${w * 0.3}Z`);
            if (roof) {
              cut(g, '#59304a', `M${-w * 1.4} ${-h - 14}L0 ${-h - 18 - w * 2.6} ${w * 1.4} ${-h - 14}Z`);
              cut(g, '#8f4256', `M${-w * 1.4} ${-h - 14}L0 ${-h - 18 - w * 2.6} ${-w * 0.2} ${-h - 14}Z`);
              line(g, dark, 2, 0, -h - 16 - w * 2.6, 0, -h - 40 - w * 2.6);
              cut(g, '#e2553c', `M0 ${-h - 40 - w * 2.6}q14-5 30 3l-10 6 8 7q-14-5-28-1Z`);
            } else for (let i = -2; i <= 2; i++) cut(g, i > 0 ? dark : wall, `M${i * w * 0.52 - w * 0.18} ${-h - 27}h${w * 0.36}v14h${-w * 0.36}Z`);
            for (let k = 0; k < h / 62 - 0.6; k++) {
              const y = -h + 26 + k * 58, u = k % 2 ? w * 0.36 : -w * 0.3;
              glow(g, u, y + 7, 17, '#ffc25a77');
              cut(g, dark, `M${u - 5.5} ${y + 17}V${y + 3}Q${u} ${y - 6} ${u + 5.5} ${y + 3}V${y + 17}Z`);
              cut(g, pane, `M${u - 3.4} ${y + 15}V${y + 4}Q${u} ${y - 2} ${u + 3.4} ${y + 4}V${y + 15}Z`);
            }
            for (let k = 0; k < 9; k++) line(g, dark, 1.6, -w * 0.7 + grain(k + x) * w, -h + 12 + k * (h / 10), -w * 0.7 + grain(k + x) * w + 9, -h + 12 + k * (h / 10));
          });
          const curtain = (a: number, b: number, h: number) => {
            for (let x = a; x < b; x += 24) put(g, x, 0, 30, () => (cut(g, wall, `M0 10V${-h}H15V${-h + 9}H25V10Z`), cut(g, lit, `M0 ${-h}H15V${-h + 3}H0Z`)));
          };
          curtain(60, 560, 128);
          curtain(690, 1010, 116);
          tower(130, 24, 190, true);
          tower(330, 36, 252, true);
          tower(430, 22, 172, false);
          tower(545, 26, 214, true);
          tower(740, 30, 178, false);
          tower(905, 28, 226, true);
          // Gatehouse.
          put(g, 236, 0, 60, () => {
            cut(g, dark, 'M-30 10V-88Q0-124 30-88V10Z');
            glow(g, 0, -56, 50, '#ffb24a66');
            for (const u of [-18, -6, 6, 18]) line(g, wall, 2.6, u, 10, u, -96 + abs(u) * 0.6);
            for (const v of [-20, -48, -74]) line(g, wall, 2.6, -28, v, 28, v);
          });
          haze(g, '#ff9f58', -170, -30, 'a0');
          fleck(g, '#ffe0a034', 900, -360, 18);
        },
      },
      {
        pace: 0.32, tall: 240, fine: 2.5,
        draw(g) {
          const top = roll(3.3, -66, 14);
          // Brambles have the outer wall now.
          for (const [x, h, s] of [[80, 150, 1], [300, 190, -1], [520, 132, 1], [700, 176, -1], [930, 160, 1]]) put(g, x, top(x) + 20, 190, () => {
            for (const [w, ink] of [[13, '#5e3142'], [4, '#8a4650']] as const) {
              g.beginPath();
              g.moveTo(-60 * s, 20);
              g.bezierCurveTo(-76 * s, -h * 0.9, 10 * s, -h * 1.25, 44 * s, -h * 0.72);
              g.bezierCurveTo(66 * s, -h * 0.36, 10 * s, -h * 0.22, 4 * s, -h * 0.5);
              g.lineWidth = w;
              g.strokeStyle = ink;
              g.stroke();
            }
            for (let k = 0; k < 10; k++) {
              const u = k / 10, q = 1 - u;
              const bx = q ** 3 * -60 * s + 3 * q * q * u * -76 * s + 3 * q * u * u * 10 * s + u ** 3 * 44 * s;
              const by = q ** 3 * 20 + 3 * q * q * u * -h * 0.9 + 3 * q * u * u * -h * 1.25 + u ** 3 * -h * 0.72;
              at(g, bx, by, (k % 2 ? 1 : -1) * 1.1 + u * s, 1, 1, () => poly(g, '#5e3142', -5, 3, 0, -21, 5, 3));
            }
          });
          for (let i = 0; i < 24; i++) {
            const x = grain(i + 710) * WIDE;
            crown(g, x, top(x) + 1, 15 + grain(i + 720) * 15, '#643646', '#8a4a4c', '#4f2b3b', i * 13);
          }
          hill(g, '#5e3343', top);
          verge(g, top, '#57303f', 6, 17, 55);
          haze(g, '#d8653f', -110, 20, '48');
          fleck(g, '#ffce8a34', 800, -240, 28);
        },
      },
    ],
  }),
};

const stages = new Map<Theme, { zoom: number; k: number; sky: string[]; bands: string; strips: Strip[]; cellar: HTMLCanvasElement }>();
const DEEP = 340; // units of earth drawn under the trail

function stage(theme: Theme, k: number) {
  const ready = stages.get(theme);
  if (ready && ready.zoom === zoom && ready.k === k) return ready;
  stages.delete(theme);
  // Two worlds at most: a level and the room behind a log.
  while (stages.size > 1) stages.delete(stages.keys().next().value!);
  const plan = scenes[theme]();
  const strips = plan.strips.map(({ pace, tall, fine, draw }) => {
    const s = min(fine, zoom * k), p = sheet(WIDE, tall, s), g = p.getContext('2d')!;
    g.scale(p.width / WIDE, p.height / tall);
    g.translate(0, tall);
    g.lineJoin = g.lineCap = 'round';
    draw(g);
    return { pace, tall, foot: footing, sheet: p };
  });
  const s = min(zoom, 2), below = sheet(WIDE, DEEP, s), g = below.getContext('2d')!;
  g.scale(below.width / WIDE, below.height / DEEP);
  g.lineJoin = g.lineCap = 'round';
  cellar(g, theme);
  const made = { zoom, k, sky: plan.sky, bands: plan.bands, strips, cellar: below };
  stages.set(theme, made);
  return made;
}

// Lays a repeating sheet across the view on whole device pixels.
function lay(c: Brush, p: HTMLCanvasElement, view: View, from: number, top: number, w: number, h: number) {
  const y0 = snapY(top), y1 = snapY(top + h);
  for (let x = from + floor((view.x - from) / w) * w; x < view.x + view.w; x += w) {
    const x0 = snapX(x);
    c.drawImage(p, x0, y0, snapX(x + w) - x0, y1 - y0);
  }
}

// Down here everybody is at home. The rooms are lit low: thumbs rest on this part of a phone.
function cellar(g: Brush, theme: Theme) {
  const p = lands[theme], top = mixInk(p.dark, p.deep, 0.62), low = mixInk(p.deep, '#0c0a12', 0.45);
  g.fillStyle = wash(g, 0, DEEP, top, p.deep, low);
  g.fillRect(0, 0, WIDE, DEEP);
  const seam = mixInk(p.dark, p.deep, 0.3), pale = mixInk(p.soil, p.deep, 0.42);
  for (let i = 0; i < 24; i++) put(g, grain(i + 1000) * WIDE, 14 + grain(i + 1040) * (DEEP - 40), 110, () => {
    g.globalAlpha = 0.5;
    cut2d(g, i % 2 ? seam : low, 34 + grain(i + 1060) * 58, 5 + grain(i + 1080) * 8, i, p.make === 'ice' || p.make === 'stone');
    g.globalAlpha = 1;
  });
  for (let i = 0; i < 46; i++) put(g, grain(i + 1100) * WIDE, 8 + grain(i + 1150) * (DEEP - 20), 20, () => {
    const s = 2.5 + grain(i + 1200) * 6;
    g.rotate(grain(i) - 0.5);
    oval(g, low, 0.8, 1.2, s * 1.1, s * 0.8);
    oval(g, seam, 0, 0, s, s * 0.72);
    oval(g, pale, -s * 0.2, -s * 0.24, s * 0.5, s * 0.24);
  });
  // Roots find their way down from the trail.
  for (const [x, h, s] of [[52, 120, 1], [250, 84, -1], [452, 150, 1], [668, 96, -1], [842, 126, 1], [1002, 70, -1]]) put(g, x, 0, 80, () => {
    for (const [dx, k, w] of [[0, 1, 7], [16 * s, 0.62, 4], [-14 * s, 0.5, 3.4]]) {
      g.beginPath();
      g.moveTo(dx * 0.4, -4);
      g.bezierCurveTo(dx, h * k * 0.3, dx + 24 * s, h * k * 0.5, dx + 8 * s, h * k);
      g.lineWidth = w;
      g.strokeStyle = pale;
      g.stroke();
    }
  });
  const den = mixInk(mixInk(p.soil, '#d98a45', 0.45), p.deep, 0.32), denLow = mixInk(den, p.deep, 0.45), rim = mixInk(p.deep, '#0c0a12', 0.3);
  const lamp = '#ffc765', wood = mixInk(p.wood, p.deep, 0.15), woodLight = mixInk(p.woodLight, p.deep, 0.18), woodDark = mixInk(p.woodDark, p.deep, 0.3);
  const linen = mixInk('#f7e6c4', p.deep, 0.16), red = mixInk('#d4523a', p.deep, 0.14), teal = mixInk('#3f9a90', p.deep, 0.2);
  // Tunnels between the rooms.
  for (const [a, b, u, v] of [[112, 118, 330, 196], [330, 196, 548, 112], [548, 112, 742, 206], [742, 206, 928, 112], [928, 112, 1136, 118]]) {
    for (const off of [0, -WIDE]) {
      for (const [w, ink] of [[34, rim], [27, denLow]] as const) {
        g.beginPath();
        g.moveTo(a + off, b + 18);
        g.bezierCurveTo(mix(a, u, 0.4) + off, b + 34, mix(a, u, 0.6) + off, v + 22, u + off, v + 18);
        g.lineWidth = w;
        g.strokeStyle = ink;
        g.stroke();
      }
    }
  }
  const room = (x: number, y: number, w: number, h: number, seed: number, draw: () => void) => put(g, x, y, w + 30, () => {
    const shape = (fat: number) => {
      g.beginPath();
      g.moveTo(-w - fat, h + fat);
      g.bezierCurveTo(-w * 1.12 - fat, -h * 0.4, -w * 0.7, -h - fat - grain(seed) * 8, -w * 0.1, -h - fat);
      g.bezierCurveTo(w * 0.6, -h * 1.1 - fat, w * 1.14 + fat, -h * 0.4, w + fat, h + fat);
      g.quadraticCurveTo(0, h + 7 + fat, -w - fat, h + fat);
      g.closePath();
    };
    shape(6);
    g.fillStyle = rim;
    g.fill();
    shape(0);
    g.fillStyle = den;
    g.fill();
    g.save();
    g.clip();
    // Dug by hand: scrape marks, then a swept floor.
    for (let i = 0; i < 12; i++) line(g, denLow, 1.6, -w + grain(seed + i) * w * 2, -h + grain(seed + i + 30) * h * 1.5, -w + grain(seed + i) * w * 2 + 9, -h + grain(seed + i + 30) * h * 1.5 + 4);
    g.fillStyle = denLow;
    g.beginPath();
    g.ellipse(0, h + 5, w * 1.2, 13, 0, 0, TAU);
    g.fill();
    draw();
    g.restore();
  });
  const lantern = (x: number, y: number) => {
    line(g, rim, 1.4, x, y - 22, x, y);
    glow(g, x, y + 7, 54, lamp + '66');
    cut(g, woodDark, `M${x - 6} ${y}L${x} ${y - 5} ${x + 6} ${y}ZM${x - 6} ${y + 14}H${x + 6}V${y + 16.5}H${x - 6}Z`);
    cut(g, lamp, `M${x - 4.6} ${y}H${x + 4.6}L${x + 6} ${y + 14}H${x - 6}Z`);
    cut(g, '#fff4c4', `M${x - 2} ${y + 3}H${x + 2}L${x + 2.6} ${y + 11}H${x - 2.6}Z`);
  };
  const home: Den = { g, p, den, rim, lamp, wood, woodLight, woodDark, linen, red, teal, pale, seam, room, lantern };
  if (isles.isFar(theme)) isles.rooms(home);
  else rooms(home);
  // Print grain, then the dark closes in again.
  g.save();
  for (let i = 0; i < 700; i++) {
    g.fillStyle = i % 2 ? '#ffffff0f' : '#00000026';
    g.fillRect(grain(i + 2000) * WIDE, grain(i + 2900) * DEEP, 1 + grain(i) * 2, 1);
  }
  g.restore();
  g.fillStyle = wash(g, 0, DEEP, p.deep + '66', p.deep + '22', low + '55', low + 'ee');
  g.fillRect(0, 0, WIDE, DEEP);
}

// Who lives under the wood.
function rooms({ g, p, rim, lamp, wood, woodLight, woodDark, linen, red, teal, pale, seam, room, lantern }: Den) {
  // The mole, who works nights.
  room(112, 112, 78, 40, 3, () => {
    lantern(38, -26);
    cut(g, woodDark, 'M-62 42V8H-56V26H20V14H26V42H20V36H-56V42Z');
    cut(g, linen, 'M-56 27V16Q-46 10-36 16V27Z');
    cut(g, '#4d4258', 'M-52 20Q-52 2-36 2-22 4-20 20Z');
    cut(g, '#e39a86', 'M-24 9Q-15 8-15 13-19 18-26 16Z');
    line(g, '#1d1626', 1.6, -34, 9, -30, 11, -27, 9);
    cut(g, teal, 'M-52 9Q-48-8-34-1-36-14-60-12-56-4-52 9Z');
    oval(g, linen, -60, -11, 3.4);
    cut(g, red, 'M-32 28Q-30 11-10 11H14Q21 12 21 28Z');
    for (let i = 0; i < 4; i++) cut(g, i % 2 ? linen : lamp, `M${-22 + i * 11} ${15 + (i % 2) * 5}h7v6h-7z`);
    cut(g, woodDark, 'M46 42V24H66V42H62V28H50V42Z');
    cut(g, linen, 'M50 24V16H58V24ZM58 18h4v4h-4z');
    cut(g, woodLight, 'M-20-24H2V-8H-20Z');
    cut(g, teal, 'M-18-22H0V-10H-18Z');
    cut(g, linen, 'M-15-10L-9-19-4-10Z');
  });
  // Winter stores.
  room(330, 192, 74, 36, 13, () => {
    lantern(-40, -22);
    for (const [y, n] of [[-6, 4], [16, 5]] as const) {
      g.fillStyle = woodDark;
      g.fillRect(-6, y + 8, 66, 4);
      for (let i = 0; i < n; i++) {
        const x = i * 13;
        cut(g, i % 3 ? mixInk('#e8b04a', p.deep, 0.2) : red, `M${x} ${y + 8}V${y - 4}H${x + 9}V${y + 8}Z`);
        g.fillStyle = linen;
        g.fillRect(x - 0.6, y - 7, 10.2, 3.6);
      }
    }
    for (let i = 0; i < 16; i++) {
      const row = i < 7 ? 0 : i < 12 ? 1 : i < 15 ? 2 : 3, at0 = i - [0, 7, 12, 15][row];
      const x = -64 + row * 4.4 + at0 * 8.8, y = 34 - row * 8;
      cut(g, mixInk('#e39a34', p.deep, 0.12), `M${x - 4.4} ${y - 3}Q${x - 4} ${y + 4} ${x} ${y + 6} ${x + 4} ${y + 4} ${x + 4.4} ${y - 3}Z`);
      cut(g, wood, `M${x - 5} ${y - 2}Q${x - 4.6} ${y - 7} ${x} ${y - 7.4}T${x + 5} ${y - 2}Z`);
    }
  });
  // Something very old, still curled up.
  put(g, 548, 118, 80, () => {
    oval(g, rim, 0, 0, 48, 45);
    oval(g, pale, -1, -2, 42, 39);
    g.strokeStyle = seam;
    for (let i = 0; i < 30; i++) {
      const a = i * 0.34, r = 41 - i * 1.18;
      g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(cos(a) * r - 1, sin(a) * r * 0.93 - 2);
      g.lineTo(cos(a + 0.12) * r * 0.7 - 1, sin(a + 0.12) * r * 0.65 - 2);
      g.stroke();
    }
    g.lineWidth = 3.4;
    g.strokeStyle = rim;
    g.beginPath();
    for (let i = 0; i < 70; i++) g.lineTo(cos(i * 0.21) * (42 - i * 0.6) - 1, sin(i * 0.21) * (39 - i * 0.56) - 2);
    g.stroke();
  });
  put(g, 604, 238, 70, () => {
    line(g, pale, 3, -40, 0, 22, 0);
    for (let i = 0; i < 8; i++) line(g, pale, 2.2, -28 + i * 6, -10 + abs(i - 5), -25 + i * 6, 0, -28 + i * 6, 10 - abs(i - 5));
    cut(g, pale, 'M20-11Q42-12 48 2 34 13 20 10ZM-38 0L-54-13-49 0-54 13Z');
    oval(g, rim, 34, -2, 2.6);
  });
  // Sorting office. The mice are always one bag behind.
  room(742, 200, 84, 42, 23, () => {
    lantern(4, -30);
    cut(g, wood, 'M-72 44V-22H-26V44Z');
    for (let r = 0; r < 5; r++) for (let k = 0; k < 4; k++) {
      g.fillStyle = woodDark;
      g.fillRect(-69 + k * 10.6, -19 + r * 12, 9, 9.6);
      if (grain(r * 4 + k + 70) > 0.35) (g.fillStyle = (r + k) % 4 ? linen : red), g.fillRect(-67.6 + k * 10.6, -15 + r * 12 + (k % 2), 6.6, 5);
    }
    cut(g, woodLight, 'M18 16H68V21H18Z');
    cut(g, woodDark, 'M22 21H27V44H22ZM60 21H65V44H60Z');
    cut(g, linen, 'M46 16L48 8H62L61 16ZM50 8L52 2H63L62 8Z');
    const mouse = (x: number, y: number, s: number) => at(g, x, y, 0, s, 1, () => {
      cut(g, mixInk('#b59a86', p.deep, 0.1), 'M-8 0Q-9-15 0-17 1-26 9-24L17-18Q14-12 8-12 9-4 7 0Z');
      oval(g, mixInk('#d9a08e', p.deep, 0.1), 0, -23, 4.6, 5);
      oval(g, '#1d1626', 10, -20, 1.4);
      line(g, mixInk('#d9a08e', p.deep, 0.2), 1.6, -8, -2, -17, -4, -20, -11);
    });
    mouse(28, 16, 1);
    mouse(-8, 44, -1);
    cut(g, teal, 'M-6 38Q-8 26-15 27-23 28-22 40Z');
    cut(g, red, 'M4 44V31H20V44Z');
    line(g, lamp, 2, 12, 31, 12, 44);
    line(g, lamp, 2, 4, 37, 20, 37);
  });
  // A chair, a fire, a good book.
  room(928, 108, 70, 38, 33, () => {
    cut(g, rim, 'M20 40V2Q36-16 52 2V40Z');
    cut(g, pale, 'M12 40V-2H18V40ZM54 40V-2H60V40ZM10-8H62V0H10Z');
    glow(g, 36, 26, 46, '#ff9a3c77');
    cut(g, '#ff8a32', 'M24 36Q22 20 32 10 33 18 37 16 38 8 42 6 41 18 48 24 50 32 47 36Z');
    cut(g, '#ffe08a', 'M30 36Q28 26 35 20 38 26 42 25 44 32 41 36Z');
    cut(g, red, 'M-52 38V6Q-50-10-36-10-24-8-24 6V18H-6Q0 18 0 25V38H-6V34H-46V38Z');
    cut(g, mixInk('#d4523a', '#ffb070', 0.3), 'M-24 18H-6Q0 18 0 25H-24Z');
    cut(g, linen, 'M-22 12L-12 8-2 12V20L-12 16-22 20Z');
    cut(g, woodDark, 'M-68 38V22H-58V38Z');
  });
}

// ── Air ─────────────────────────────────────────────────────────────────────

const suns: Record<Theme, { x: number; up: number; r: number; ink: string; ray: string } | null> = {
  ...isles.suns,
  meadow: { x: 0.7, up: 150, r: 27, ink: '#fffbe6', ray: '#fff3c0' },
  hollow: null,
  canopy: { x: 0.3, up: 190, r: 34, ink: '#fffdf0', ray: '#fff6cc' },
  marsh: { x: 0.62, up: 78, r: 46, ink: '#ff8560', ray: '#ffc08a' },
  frost: { x: 0.24, up: 215, r: 22, ink: '#fffaf0', ray: '#dbe7f0' },
  keep: { x: 0.56, up: 128, r: 60, ink: '#ffe9a0', ray: '#ffc06a' },
};
const clouds: Record<Theme, [string, string, number] | null> = {
  ...isles.clouds,
  meadow: ['#fffaea', '#ffdcb0', 1], hollow: null, canopy: ['#fffbe4', '#ffe3a4', 0.5], marsh: ['#ffc79a', '#c98f82', 0.7],
  frost: ['#f3cfc6', '#9fb0ca', 0.8], keep: ['#ff9c5c', '#9c3f48', 0.9],
};
const puffs = [
  'M-74 8Q-70-6-52-5-50-22-30-21-18-42 6-34 20-46 38-31 56-30 56-12 74-12 78 4 84 10 74 12H-66Q-78 13-74 8Z',
  'M-58 8Q-54-8-36-8-26-28-4-22 14-34 28-16 50-16 54 2 64 10 52 12H-50Q-62 13-58 8Z',
  'M-96 8Q-60-2-40-3-22-17 0-10 22-18 44-6 70-6 98 5 60 12 20 11-20 14-96 8Z',
];
const shades = [
  'M-74 8Q-70-1-52 1-34-4-26-2-10-12 10-4 28-12 42-3 62-6 78 4 84 10 74 12H-66Q-78 13-74 8Z',
  'M-58 8Q-52-1-36 1-18-8-2-2 16-9 30-1 48-4 54 2 64 10 52 12H-50Q-62 13-58 8Z',
  'M-96 8Q-60 2-40 3-20-2 0 1 26-2 46 2 70 1 98 5 60 12 20 11-20 14-96 8Z',
];

function sky(c: Brush, theme: Theme, view: View, scene: { sky: string[]; bands: string }, horizon: number, k: number) {
  const { t } = view;
  c.fillStyle = wash(c, view.y, horizon, ...scene.sky);
  c.fillRect(view.x, view.y, view.w, max(0, horizon - view.y) + 160);
  if (theme === 'frost') {
    for (let i = 0; i < 46; i++) {
      const x = view.x + wrapAt(grain(i + 3000) * 900 - view.x * 0.02, view.w), y = view.y + grain(i + 3100) ** 1.5 * (horizon - view.y) * 0.7;
      const s = 0.5 + grain(i + 3200) * 0.9;
      if (i % 9) faint(c, 0.55 + 0.35 * sin(t * 1.4 + i), () => ((c.fillStyle = '#fff8ea'), c.fillRect(x, y, s * 1.4, s * 1.4)));
      else glint(c, x, y, 3.4 + sin(t * 2 + i));
    }
  }
  if (isles.isFar(theme)) isles.heavens(c, theme, view, horizon);
  const sun = suns[theme];
  if (sun) {
    const x = view.x + view.w * sun.x - view.x * 0.012 + clamp(view.x * 0.012, 0, view.w * 0.2), y = horizon - sun.up * k, r = sun.r * k;
    // Flat rings of light, the way a poster would cut them.
    at(c, x, y, 0, r / 27, r / 27, () => {
      halo(c, sun.ray, 0, 0, 150);
      for (const [q, a] of [[112, 0.13], [80, 0.17], [54, 0.24], [37, 0.36]]) faint(c, a, () => oval(c, scene.bands, 0, 0, q + sin(t * 0.7 + q) * 1.2));
      oval(c, sun.ink, 0, 0, 27);
      if (theme === 'frost' || theme === 'lamp') {
        faint(c, 0.4, () => (oval(c, '#c9d6e2', -8, -7, 6), oval(c, '#c9d6e2', 9, 5, 8), oval(c, '#c9d6e2', -4, 13, 4)));
      }
      if (theme === 'marsh' || theme === 'keep' || theme === 'wreck') faint(c, 0.35, () => oval(c, '#fff0b8', -4, -5, 20));
    });
  }
  const air = clouds[theme];
  if (air) {
    const [lit, dim, k2] = air, room = max(90, horizon - view.y - 120 * k), n = clamp(round(room / 58), 3, 9), span = view.w + 320;
    for (let i = 0; i < n; i++) {
      const flat = theme === 'meadow' || theme === 'canopy' || theme === 'shore' ? i % 3 : 2;
      const s = (0.62 + grain(i + 41) * 0.7) * (0.7 + 0.3 * k), far = 0.02 + grain(i + 43) * 0.04;
      const x = view.x - 160 + wrapAt(grain(i + 47) * 1700 + t * (2 + 4 * grain(i + 53)) - view.x * far, span);
      const y = view.y + 26 + ((i + 0.3 + 0.5 * grain(i + 59)) / n) * room;
      at(c, x, y, 0, i % 2 ? -s : s, s, () => faint(c, k2, () => print(c, `cloud${theme}${flat}`, -102, -50, 204, 68, (g) => (cut(g, lit, puffs[flat]), cut(g, dim, shades[flat])))));
    }
  }
}

// The low sun, or the moon, broken up on the water.
function glitter(c: Brush, theme: 'marsh' | 'shore' | 'lamp', view: View, y: number, k: number) {
  const [a, b] = { marsh: ['#ffcf96', '#ff9a70'], shore: ['#fff8dd', '#e4f6e6'], lamp: ['#fff3cf', '#b9b4e0'] }[theme];
  const x = view.x + view.w * suns[theme]!.x - view.x * 0.012 + clamp(view.x * 0.012, 0, view.w * 0.2);
  for (let i = 0; i < 9; i++) {
    const w = (40 - i * 2.6 + 7 * sin(view.t * 1.3 + i * 1.8)) * k;
    faint(c, 0.75 - i * 0.05, () => oval(c, i % 2 ? a : b, x + 5 * sin(view.t * 0.8 + i), y + i * 7 * k, w, 1.7 * k));
  }
}

// Whatever is adrift on the wind today. Small and pale, so nobody mistakes it for a prize.
function drift(c: Brush, theme: Theme, whole: View, near: boolean) {
  // Nothing blows about underground.
  const view = { ...whole, h: min(whole.h, sill - 50 - whole.y) };
  if (view.h < 40) return;
  if (isles.isFar(theme)) return isles.drift(c, theme, view, near);
  const { t } = view, n = round(((view.w * view.h) / 384 / 384) * (near ? 7 : 9));
  for (let i = 0; i < n; i++) {
    const id = i + (near ? 500 : 0), a = grain(id + 61), b = grain(id + 67), e = grain(id + 71), pull = near ? 0.75 : 0.4;
    const w = view.w + 40, h = view.h + 40;
    const place = (vx: number, vy: number) => [view.x - 20 + wrapAt(a * 3000 + vx * t - view.x * pull, w), view.y - 20 + wrapAt(b * 3000 + vy * t - view.y * pull, h)];
    if (theme === 'meadow') {
      // Dandelion clocks.
      if (i % 2) continue;
      const [x, y] = place(11 + 8 * e, 4 * sin(t * 0.5 + i));
      at(c, x, y, 0.4 * sin(t + i), 1, 1, () => {
        line(c, '#fff9e2', 0.7, 0, 0, 0, 5);
        for (const q of [-0.9, -0.45, 0, 0.45, 0.9]) line(c, '#fff9e2', 0.7, 0, 0, sin(q) * 4, -cos(q) * 4);
      });
    } else if (theme === 'hollow') {
      const [x, y] = place(3 * sin(i), -7 - 8 * e);
      const s = 1 + 1.3 * e, pulse = 0.35 + 0.35 * sin(t * 1.6 + i * 2);
      faint(c, pulse * 0.5, () => oval(c, '#8ff5cf', x, y, s * 2.6));
      faint(c, pulse + 0.3, () => oval(c, '#e6ffe9', x, y, s));
    } else if (theme === 'canopy') {
      const [x, y] = place(-14 - 10 * e, 24 + 16 * e);
      at(c, x + 10 * sin(t * 1.3 + i), y, t * (0.8 + e) + i, 1, 0.35 + 0.65 * abs(sin(t * 1.9 + i)), () =>
        cut(c, ['#e08a3a', '#f0b94c', '#c9652f'][i % 3], 'M0-5Q4-3 5 1 2 1 1 4L0 7-1 4Q-2 1-5 1-4-3 0-5Z'));
    } else if (theme === 'marsh') {
      const [x, y] = place(6 * sin(i * 3), 3 * cos(i));
      const px = x + 12 * sin(t * 0.7 + i), py = y + 9 * sin(t * 1.1 + i * 2), on = clamp(sin(t * 1.7 + i * 1.9) * 1.6);
      if (on > 0.02) faint(c, on, () => (halo(c, '#ffe27a', px, py, 8), oval(c, '#fffbd0', px, py, 1.4)));
    } else if (theme === 'frost') {
      const [x, y] = place(-8 - 14 * e, 26 + 26 * e);
      faint(c, 0.55 + 0.4 * e, () => oval(c, '#ffffff', x + 7 * sin(t * 1.2 + i), y, 0.9 + 1.3 * e));
    } else {
      const [x, y] = place(12 + 10 * e, -26 - 30 * e);
      faint(c, 0.5 + 0.45 * sin(t * 6 + i), () => oval(c, i % 3 ? '#ffb24a' : '#ffe9a0', x + 6 * sin(t * 2 + i), y, 0.8 + 0.9 * e));
    }
  }
}

function birds(c: Brush, theme: Theme, view: View, horizon: number) {
  if (theme === 'hollow' || theme === 'reef' || theme === 'lamp') return;
  const ink = { shore: '#3f8a9c', wreck: '#39445e', meadow: '#4c8b93', canopy: '#a97c46', marsh: '#6d5f66', frost: '#4a6a90', keep: '#5a2c40' }[theme];
  const x = view.x - 80 + wrapAt(view.t * 13 - view.x * 0.05 + 220, view.w + 260), y = horizon - 150 - (horizon - view.y) * 0.24;
  for (let i = 0; i < 5; i++) {
    const beat = sin(view.t * 5 + i * 1.3) * (sin(view.t * 0.6 + i) > 0 ? 1 : 0.25);
    at(c, x + i * 17 - (i % 2) * 7, y + (i % 2 ? 11 : 0) + i * 4 + 3 * sin(view.t + i), 0.06, 0.55, 0.4 + 0.35 * beat, () =>
      cut(c, ink, 'M-19-6Q-8-9 0 1 8-9 19-6 8-4 2 4L0 7-2 4Q-8-4-19-6Z'));
  }
}

// Rock over the hollow, boughs over the canopy: a frame along the top edge.
function eaves(c: Brush, theme: Theme, view: View) {
  if (theme === 'wreck') return isles.stormfront(c, view, lay);
  if (theme !== 'hollow' && theme !== 'canopy') return;
  const rock = theme === 'hollow', ink = rock ? '#12263c' : '#7f9145', roof = sill - 384;
  const y = rock ? max(view.y - 12, roof - 14) : view.y - 14;
  if (y > view.y) {
    // Solid rock above the ceiling, seamed like the earth below.
    c.fillStyle = ink;
    c.fillRect(view.x, view.y, view.w, y - view.y + 4);
    let slab = prints.get('slab');
    if (!slab) {
      slab = sheet(WIDE, 172, min(zoom, 2));
      const g = slab.getContext('2d')!;
      g.scale(slab.width / WIDE, slab.height / 172);
      g.lineJoin = g.lineCap = 'round';
      for (let i = 0; i < 30; i++) put(g, grain(i + 4000) * WIDE, grain(i + 4040) * 160, 120, () => cut2d(g, i % 2 ? '#1a3650' : '#0d1c30', 30 + grain(i + 4080) * 62, 5 + grain(i + 4120) * 9, i, true));
      for (let i = 0; i < 34; i++) put(g, grain(i + 4200) * WIDE, grain(i + 4240) * 160, 20, () => {
        const s = 2.5 + grain(i + 4280) * 5;
        oval(g, '#0d1c30', 0.8, 1.2, s * 1.1, s * 0.8);
        oval(g, i % 4 ? '#24506a' : '#2f7680', 0, 0, s, s * 0.72);
      });
      for (const [x, v] of [[150, 104], [470, 70], [790, 118], [960, 52]]) put(g, x, v, 40, () => {
        for (const [a, h] of [[-0.6, 15], [0.5, 17], [0, 24]]) at(g, 0, 0, a, 1, 1, () => (poly(g, '#2f8f92', -4, 0, -4, -h + 5, 0, -h, 4, -h + 5, 4, 0), poly(g, '#6fd6c0', -4, 0, -4, -h + 5, 0, -h, -0.6, 0)));
      });
      prints.set('slab', slab);
    }
    lay(c, slab, view, 0, y - 168, WIDE, 172);
  }
  const key = `eaves${theme}`;
  let p = prints.get(key);
  if (!p) {
    p = sheet(WIDE, 74, min(zoom, 2));
    const g = p.getContext('2d')!;
    g.scale(p.width / WIDE, p.height / 74);
    g.lineJoin = g.lineCap = 'round';
    g.fillStyle = ink;
    g.fillRect(0, 0, WIDE, 9);
    for (let i = 0; i < 40; i++) {
      const x = i * 25.6 + grain(i + 81) * 14, h = 14 + grain(i + 83) * (rock ? 48 : 20);
      if (rock) {
        put(g, x, 0, 30, () => cut(g, i % 3 ? ink : '#1a3650', `M-18 0Q-6 ${round(h * 0.4)} 0 ${round(h)} 5 ${round(h * 0.4)} 18 0Z`));
        if (i % 5 === 0) put(g, x + 9, 0, 20, () => (line(g, '#1f6470', 1.6, 0, 0, 2, h * 0.7), oval(g, '#7ff0c8', 2, h * 0.7 + 2, 2.2)));
      } else crown(g, x, 2, 15 + grain(i + 87) * 13, i % 4 ? ink : '#b98f42', i % 4 ? '#a9b858' : '#dfb75a', i % 4 ? '#65793c' : '#946c37', i * 3);
    }
    if (rock) {
      g.fillStyle = ink;
      g.fillRect(0, 0, WIDE, 9);
    } else fleck(g, '#ffffff24', 260, 0, 7);
    prints.set(key, p);
  }
  lay(c, p, view, view.x * (rock ? 0 : 0.2), y, WIDE, 74);
}

function backdrop(c: Brush, theme: Theme, view: View, levelHeight: number) {
  tune(c);
  if (sill !== levelHeight) seen.clear();
  sill = levelHeight;
  const m = c.getTransform();
  screen.a = m.a || 1;
  screen.d = m.d || 1;
  screen.e = m.e;
  screen.f = m.f;
  const tall = view.h > view.w;
  const k = tall ? 1.3 : max(1, round((view.h / 400) * 20) / 20);
  const scene = stage(theme, k);
  // How far the camera has climbed above its resting height. Distant things climb with it.
  const rise = max(0, (tall ? view.h * 0.36 : 0) - (view.y + view.h - sill));
  const horizon = sill - 96 * k - rise * 0.94;
  c.save();
  c.lineJoin = c.lineCap = 'round';
  sky(c, theme, view, scene, horizon, k);
  scene.strips.forEach((s, i) => {
    const h = s.tall * k;
    // Tree trunks have no tops to show, however high she climbs.
    const bottom = min(sill - rise * (1 - s.pace), theme === 'canopy' ? view.y + 6 + h : sill);
    lay(c, s.sheet, view, view.x * (1 - s.pace), bottom - h, WIDE * k, h);
    if (bottom < sill) {
      c.fillStyle = s.foot;
      c.fillRect(view.x, snapY(bottom) - 0.5, view.w, sill - bottom + 1);
    }
    if (i === 0) {
      birds(c, theme, view, horizon);
      if (theme === 'marsh' || theme === 'shore' || theme === 'lamp') glitter(c, theme, view, bottom - (theme === 'marsh' ? 150 : isles.SEA - 4) * k, k);
    }
    if (theme === 'lamp' && i === 1) isles.beam(c, view, view.x * (1 - s.pace), bottom, k);
    if (i === scene.strips.length - 2) drift(c, theme, view, false);
  });
  if (theme === 'hollow' || theme === 'canopy' || theme === 'reef') beams(c, theme, view);
  // Light runs out at the bottom of a drop.
  const deep = mixInk(lands[theme].dark, lands[theme].deep, 0.62);
  c.fillStyle = wash(c, sill - 74, sill, deep + '00', deep + '99', deep);
  c.fillRect(view.x, sill - 74, view.w, 75);
  const under = view.y + view.h - sill;
  if (under > 0) {
    lay(c, scene.cellar, view, 0, sill, WIDE, DEEP);
    if (under > DEEP) {
      c.fillStyle = mixInk(lands[theme].deep, '#0c0a12', 0.45);
      c.fillRect(view.x, sill + DEEP - 1, view.w, under - DEEP + 2);
    }
  }
  eaves(c, theme, view);
  drift(c, theme, view, true);
  c.restore();
}

// Shafts of light between the trunks, or down a crack in the roof.
function beams(c: Brush, theme: Theme, view: View) {
  const cool = theme !== 'canopy', ink = cool ? '#c9ffe2' : '#fff6c8', foot = min(view.y + view.h, sill - 40);
  c.fillStyle = wash(c, view.y, foot, ink + (cool ? '3a' : '4c'), ink + '00');
  for (let i = 0; i < 4; i++) {
    const x = view.x + wrapAt(i * 260 + 90 - view.x * 0.22, view.w + 320) - 120, w = 26 + 26 * grain(i + 91), lean = 150 * (cool ? 0.5 : 1);
    faint(c, 0.62 + 0.38 * sin(view.t * 0.5 + i * 2), () => {
      c.beginPath();
      c.moveTo(x, view.y);
      c.lineTo(x + w, view.y);
      c.lineTo(x + w * 2.1 - lean, foot);
      c.lineTo(x - w * 0.6 - lean, foot);
      c.fill();
    });
  }
}

// ── The map ─────────────────────────────────────────────────────────────────
// One picture of the whole valley, with room to spare around the 640 x 480 frame so
// that any screen is filled. Landmarks stand just behind the place they belong to.

const chart = { key: '', scale: 0, sheet: null as HTMLCanvasElement | null };
type Spot = { x: number; y: number };
const homes: Record<string, [number, number]> = {
  meadow: [62, 372], house: [74, 250], hollow: [160, 310], canopy: [226, 390], oak: [312, 318], moon: [282, 190],
  marsh: [400, 364], frost: [472, 280], gale: [530, 372], keep: [578, 226],
};

function paintChart(g: Brush, scene: MapScene) {
  const where = (id: string): Spot => scene.nodes.find((n) => n.id === id) ?? { x: homes[id][0], y: homes[id][1] };
  const has = (id: string) => scene.nodes.some((n) => n.id === id);
  const node = (id: string) => scene.nodes.find((n) => n.id === id);
  const L = -EDGE.left, W = MAP_W + EDGE.left + EDGE.right;
  g.fillStyle = wash(g, -110, 120, '#8fcdc6', '#d9ebc8', '#ffe9b9');
  g.fillRect(L, -EDGE.top, W, 420);
  glow(g, 470, 60, 210, '#fff6d2');
  oval(g, '#fffbe8', 470, 46, 20);
  // Mountains along the back.
  for (const [x, w, h, s] of [[-210, 90, 100, 5], [-90, 100, 128, 11], [40, 90, 104, 17], [160, 105, 142, 23], [300, 92, 112, 31], [420, 110, 150, 37], [560, 98, 122, 43], [690, 104, 140, 53], [820, 96, 112, 61]])
    peak(g, x, 150, w, h, s, '#7eaeb2', '#acd0c7', '#fff7e2');
  g.fillStyle = wash(g, 40, 160, '#ffe9b900', '#ffeec6d0');
  g.fillRect(L, 40, W, 130);
  // Land, laid down in cut sheets from the back to the front.
  const sheetOf = (ink: string, lit: string, y: (x: number) => number) => {
    for (const [tone, dy] of [[lit, 0], [ink, 3]] as const) {
      g.fillStyle = tone;
      g.beginPath();
      g.moveTo(L, MAP_H + EDGE.bottom);
      for (let x = L; x <= L + W; x += 10) g.lineTo(x, y(x) + dy);
      g.lineTo(L + W, MAP_H + EDGE.bottom);
      g.fill();
    }
  };
  const ridge = (seed: number, y: number, a: number) => (x: number) => y - a * (sin(x / 71 + seed) * 0.6 + sin(x / 29 + seed * 3) * 0.3 + sin(x / 13 + seed) * 0.1);
  const far = ridge(1, 146, 15);
  for (let i = 0; i < 150; i++) {
    const x = L + (i / 150) * W + grain(i) * 7;
    fir(g, x, far(x) + 4, 16 + grain(i + 5) * 16, '#79ad93', '#9cc7a2', i);
  }
  sheetOf('#a5cd8c', '#c3dd9d', far);
  sheetOf('#9ac781', '#b9d994', ridge(4, 214, 13));
  sheetOf('#8fbf77', '#add28a', ridge(2, 300, 12));
  sheetOf('#85b76f', '#a5cc82', ridge(6, 402, 10));

  // Each country has its own ground.
  const patch = (p: Spot, rx: number, ry: number, seed: number, rim: string, ink: string) => at(g, p.x, p.y, 0, 1, 1, () => {
    at(g, 0, 3, 0, 1, 1, () => cut2d(g, rim, rx, ry, seed, false));
    cut2d(g, ink, rx, ry, seed, false);
  });
  const meadow = where('meadow'), hollow = where('hollow'), canopy = where('canopy'), marsh = where('marsh'), frost = where('frost'), gale = where('gale'), keep = where('keep'), oak = where('oak'), house = where('house');
  patch({ x: hollow.x, y: hollow.y - 6 }, 62, 40, 3, '#55857a', '#6d9f8b');
  patch({ x: canopy.x, y: canopy.y - 8 }, 66, 40, 5, '#a89340', '#c6b557');
  patch({ x: oak.x, y: oak.y }, 50, 32, 21, '#74a45f', '#9ccb74');
  patch({ x: frost.x, y: frost.y - 16 }, 74, 52, 8, '#a9c7d8', '#eef6f8');
  patch({ x: gale.x + 14, y: gale.y + 2 }, 76, 42, 9, '#b99a55', '#dcc981');
  patch({ x: keep.x + 8, y: keep.y - 8 }, 78, 48, 12, '#6f3f49', '#a4625a');
  // Ploughed strips by the first village.
  for (let i = 0; i < 7; i++) at(g, meadow.x - 62 + (i % 4) * 34, meadow.y + 24 + floor(i / 4) * 17, 0, 1, 1, () => {
    g.transform(1, 0, -0.6, 0.55, 0, 0);
    g.fillStyle = ['#f0d583', '#a8cf76', '#e7b96e', '#cfe08c'][i % 4];
    g.beginPath();
    g.roundRect(-14, -13, 29, 27, 4);
    g.fill();
    for (let k = 0; k < 5; k++) line(g, '#7a8f4a66', 1.2, -12, -10 + k * 5, 13, -10 + k * 5);
  });

  // The river: snow to marsh to sea.
  const flow = [[376, 160], [354, 200], [376, 236], [366, 282], [398, 326], [marsh.x + 4, marsh.y + 24], [440, 440], [418, 500], [450, 780]];
  for (const [w, ink] of [[17, '#4f8f7c'], [13, '#2f9fb0'], [4, '#9be0dc']] as const) {
    g.beginPath();
    g.moveTo(flow[0][0], flow[0][1]);
    for (let i = 1; i < flow.length - 1; i++) g.quadraticCurveTo(flow[i][0], flow[i][1], (flow[i][0] + flow[i + 1][0]) / 2, (flow[i][1] + flow[i + 1][1]) / 2);
    g.lineTo(flow[8][0], flow[8][1]);
    g.lineCap = 'butt';
    g.lineWidth = w;
    g.strokeStyle = ink;
    if (w === 4) g.setLineDash([12, 17]);
    g.stroke();
    g.setLineDash([]);
    g.lineCap = 'round';
  }
  patch({ x: marsh.x + 6, y: marsh.y + 24 }, 62, 27, 14, '#54704a', '#8aa35a');
  patch({ x: marsh.x + 6, y: marsh.y + 25 }, 50, 19, 15, '#24788a', '#3aa3a6');
  for (const [u, v] of [[-26, 24], [-6, 33], [22, 20], [34, 30]]) (oval(g, '#2f6f4c', marsh.x + u, marsh.y + v + 1, 6.4, 3), oval(g, '#93bf58', marsh.x + u, marsh.y + v, 6, 2.6));

  const quay = node('quay');
  if (quay) sea.bay(g, quay);

  // Roads. Trodden ones are sand and stones; the rest are only a line of pegs.
  for (const pass of [0, 1, 2]) for (const r of scene.paths) {
    const a = node(r.from), b = node(r.to);
    if (!a || !b) continue;
    if (r.open && pass < 2) line(g, pass ? '#f3dca4' : '#a47c4c', pass ? 8 : 11.5, a.x, a.y, b.x, b.y);
    if (pass < 2) continue;
    const n = round(hypot(b.x - a.x, b.y - a.y) / 11);
    for (let i = 1; i < n; i++) {
      const x = mix(a.x, b.x, i / n), y = mix(a.y, b.y, i / n);
      if (r.open) oval(g, '#cfa868', x + (grain(i) - 0.5) * 3, y + (grain(i + 9) - 0.5) * 3, 2.1, 1.4);
      else (oval(g, '#5d7f5a', x, y + 0.8, 2.5, 1.7), oval(g, '#e3e6bd', x, y, 2.2, 1.5));
    }
  }

  // Everything that stands up, back to front.
  const things: { y: number; draw: () => void }[] = [];
  const add = (p: Spot, dx: number, dy: number, draw: () => void) => things.push({ y: p.y + dy, draw: () => at(g, p.x + dx, p.y + dy, 0, 1, 1, draw) });
  const clear: [number, number, number][] = scene.nodes.map((n) => [n.x, n.y + 2, 21]);
  const keepOff = (p: Spot, dx: number, dy: number, r: number) => clear.push([p.x + dx, p.y + dy, r]);

  add(meadow, -36, -14, () => windmill(g, 0, 0, 0.86, '#fff0cf', '#cf5f41', '#8a5a50', '#fff8e4'));
  add(meadow, 50, 3, () => (cottage(g, 0, 0, 0.5, '#fff2d2', '#dd6a42', '#8f5146', '#ffcf6b'), cottage(g, 22, 4, 0.42, '#fbe3b8', '#c85a3e', '#8f5146', '#ffcf6b')));
  keepOff(meadow, -36, -22, 22), keepOff(meadow, 60, -4, 24), keepOff(meadow, 0, 32, 40), keepOff(meadow, -56, 30, 26);
  // Nutmeg keeps a tidy house, with a kettle always on.
  add(house, 0, -5, () => {
    cut(g, plum, 'M-31 5V-22L-36-24 0-61 36-24 31-22V5Z');
    cut(g, '#fff0cf', 'M-28 3V-24L0-50 28-24V3Z');
    cut(g, '#d9b98a', 'M12 3V-39L28-24V3Z');
    cut(g, '#c9503a', 'M-36-22L0-59 36-22 28-19 0-46-28-19Z');
    cut(g, '#f08a55', 'M-36-22L0-59 0-46-28-19Z');
    cut(g, plum, 'M14-46V-62H23V-37Z');
    cut(g, '#a65b45', 'M16-46V-60H21V-41Z');
    cut(g, plum, 'M-7 4V-13Q0-22 7-13V4Z');
    cut(g, '#1d8489', 'M-5 3V-12Q0-18 5-12V3Z');
    for (const x of [-20, 13]) (cut(g, plum, `M${x - 1}-17h10v11h-10Z`), cut(g, '#ffd873', `M${x}-16h8v9h-8Z`), line(g, plum, 1, x + 4, -16, x + 4, -7));
    ring(g, '#ffd873', 0, -31, 4.4, 4.4, 1.6);
  });
  keepOff(house, 0, -26, 36);
  add(hollow, 4, -13, () => {
    cut(g, plum, 'M-41 5Q-46-26-22-37 2-52 24-36 46-22 40 5Z');
    cut(g, '#5c7f86', 'M-38 3Q-42-24-20-34 2-48 22-33 42-20 37 3Z');
    cut(g, '#7ea9a2', 'M-38 3Q-42-24-20-34-4-44 12-39-14-30-20-12-22-2-24 3Z');
    cut(g, '#6fa86a', 'M-31-24Q-24-42 0-45 24-44 36-20 26-27 20-20 12-30 4-22-6-32-14-20-22-28-31-24Z');
    cut(g, plum, 'M-15 4Q-18-20 2-22 20-19 17 4Z');
    glow(g, 1, -5, 22, '#6ff0c8cc');
    cut(g, '#ffd27a', 'M-3-2Q-3-8 2-8T7-2V4H-3Z');
    for (const [x, y, s] of [[-26, 4, 1], [27, 4, 1.25], [-33, 4, 0.7]]) at(g, x, y, 0, s, s, () => (cut(g, '#f7e6c4', 'M-2 0V-8H2V0Z'), cut(g, '#e2603f', 'M-7-7Q-6-16 0-16T7-7Z', plum, 1.2)));
  });
  keepOff(hollow, 4, -24, 38);
  add(canopy, 2, -13, () => {
    g.scale(0.8, 0.8);
    for (const [x, h, r, s] of [[-34, 58, 21, 4], [32, 62, 22, 9], [0, 78, 25, 2]]) {
      line(g, plum, 11, x, 3, x, -h + 8);
      line(g, '#a2673f', 7, x, 3, x, -h + 8);
      line(g, '#c98d55', 2, x - 2, 1, x - 2, -h + 8);
      crown(g, x, -h, r, s === 9 ? '#d99a3c' : '#b5a83c', s === 9 ? '#f4c863' : '#e0d366', s === 9 ? '#a8692f' : '#7f8432', s);
    }
    for (const dy of [0, -5]) (g.beginPath(), g.moveTo(-34, -26 + dy), g.quadraticCurveTo(-17, -16 + dy, 0, -26 + dy), g.quadraticCurveTo(17, -16 + dy, 32, -26 + dy), (g.lineWidth = dy ? 1 : 2.6), (g.strokeStyle = plum), g.stroke());
    cut(g, plum, 'M-14-34H15V-48L0-61-15-48Z');
    cut(g, '#f2d79a', 'M-11-36H12V-48H-11Z');
    cut(g, '#c65b3a', 'M-15-47L0-60 16-47Z');
    cut(g, '#ffe68c', 'M-7-45H-1V-39H-7ZM4-45H9V-39H4Z');
  });
  keepOff(canopy, 0, -34, 40);
  // The Tall Oak: a town of its own.
  add(oak, 2, -12, () => {
    g.scale(0.76, 0.76);
    cut(g, plum, 'M-25 6Q-14-10-14-40L-34-58-28-64-10-52-8-70H9L11-50 27-64 34-57 15-38Q14-10 27 6 12 1 0 7-12 1-25 6Z');
    cut(g, '#a2673f', 'M-19 3Q-10-12-10-42L-6-68H7L9-42Q10-12 20 3 10 0 0 4-10 0-19 3Z');
    cut(g, '#c98d55', 'M-13 2Q-6-14-6-42L-4-66H0Q-2-20-5 2Z');
    crown(g, 0, -84, 45, '#5f9f4d', '#a4cf5c', '#3d7a43', 7);
    crown(g, -34, -66, 24, '#5f9f4d', '#a4cf5c', '#3d7a43', 13);
    crown(g, 35, -68, 25, '#57964a', '#93c455', '#3d7a43', 19);
    cut(g, plum, 'M-6 5V-8Q0-15 6-8V5Z');
    cut(g, '#ffd873', 'M-4 4V-7Q0-12 4-7V4Z');
    for (const [x, y] of [[-3, -30], [3, -48], [-14, -78], [17, -88], [30, -66]]) (oval(g, plum, x, y, 4, 4.6), oval(g, '#ffe68c', x, y, 2.5, 3.1));
  });
  keepOff(oak, 0, -46, 42);
  if (has('moon')) {
    const moon = where('moon');
    patch({ x: moon.x, y: moon.y - 4 }, 46, 28, 17, '#4f6f8a', '#7f9fb0');
    add(moon, 0, -14, () => {
      g.beginPath();
      g.arc(0, -13, 17, 0.5, TAU - 1.1);
      g.arc(7, -17, 13.5, TAU - 0.9, 0.62, true);
      g.closePath();
      g.fillStyle = '#eafff2';
      g.fill();
      g.lineWidth = 2;
      g.strokeStyle = plum;
      g.stroke();
      for (const [x, y, s] of [[-29, 2, 1], [26, 3, 1.1], [-20, -28, 0.8], [30, -18, 0.8]]) at(g, x, y, 0, s, s, () => {
        line(g, '#3f6a63', 1.8, 0, 3, 0, -6);
        for (let i = 0; i < 5; i++) at(g, 0, -8, (i * TAU) / 5, 1, 1, () => cut(g, '#f3f0ff', 'M0 0Q-4-4 0-8 4-4 0 0Z', '#5c6a9a', 0.9));
        oval(g, gold, 0, -8, 1.6);
      });
    });
    keepOff(moon, 0, -18, 38);
  }
  add(marsh, 36, -10, () => {
    for (const u of [-14, -4, 6, 15]) line(g, plum, 3, u, 7, u, -8);
    cut(g, plum, 'M-22-8H23V-13H18V-28H24L4-49-22-28H-17V-13H-22Z');
    cut(g, '#d9b07c', 'M-15-12V-28H16V-12Z');
    cut(g, '#8a5a48', 'M-20-28L4-47 22-28Z');
    cut(g, '#b57d56', 'M-20-28L4-47-4-28Z');
    cut(g, '#ffe07f', 'M-9-25H-2V-17H-9ZM6-25H12V-17H6Z');
  });
  add(marsh, -34, 14, () => {
    for (const [x, h] of [[-8, 24], [-2, 32], [5, 26], [11, 18]]) (line(g, '#3f5a3c', 1.8, x * 0.6, 3, x, -h), line(g, '#6b3f30', 4.4, x, -h, x, -h + 7));
  });
  keepOff(marsh, 36, -26, 28), keepOff(marsh, 6, 24, 48);
  add(frost, 6, -15, () => {
    cut(g, plum, 'M-54 8L-42-26-30-34-14-66-2-56 14-82 34-48 44-40 58 8Z');
    cut(g, '#6d92b3', 'M-50 5L-39-24-28-31-13-61-2-51 14-76 32-46 41-37 53 5Z');
    cut(g, '#a5c4d8', 'M-50 5L-39-24-28-31-13-61-8-40-16-14-14 5ZM-2-51L14-76 14-48 4-26 6-51Z');
    cut(g, '#ffffff', 'M-38-26L-28-31-13-61-2-51 14-76 32-46 40-38 30-36 24-46 16-36 8-52-1-34-10-46-20-26-28-30-34-18Z');
    // The slide itself.
    cut(g, plum, 'M3-46Q24-30 4-16T8 9H26Q4-2 22-16T12-48Z');
    cut(g, '#9fe3f2', 'M5-44Q26-28 7-14T11 7H22Q3-3 19-16T10-46Z');
    line(g, '#ffffff', 1.8, 11, -40, 16, -26, 11, -12, 12, 3);
  });
  keepOff(frost, 6, -34, 52);
  add(gale, 26, -14, () => {
    cut(g, plum, 'M-32 14L-28-14-16-22-10-42 12-46 24-34 38-30 44 14Z');
    cut(g, '#c08a56', 'M-29 12L-25-12-13-20-7-39 11-43 22-31 35-28 40 12Z');
    cut(g, '#e3b476', 'M-29 12L-25-12-13-20-7-39 2-41-4-18-12-8-10 12Z');
    cut(g, '#9ccb74', 'M-10-40Q0-48 12-45L24-33 38-29 34-25 22-28 10-39-2-36Z');
  });
  keepOff(gale, 26, -24, 40);
  add(keep, 8, -16, () => {
    const tower = (x: number, w: number, h: number, roof: number) => at(g, x, 0, 0, 1, 1, () => {
      cut(g, plum, `M${-w - 3} 6V${-h}H${-w - 5}V${-h - 9}H${w + 5}V${-h}H${w + 3}V6Z`);
      cut(g, '#a7787a', `M${-w} 4V${-h}H${w}V4Z`);
      cut(g, '#7a4f5a', `M${w * 0.2} 4V${-h}H${w}V4Z`);
      cut(g, '#c39a90', `M${-w - 2} ${-h - 1}V${-h - 7}H${w + 2}V${-h - 1}Z`);
      cut(g, plum, `M${-w - 7} ${-h - 7}L0 ${-h - 10 - roof} ${w + 7} ${-h - 7}Z`);
      cut(g, '#5a3358', `M${-w - 3} ${-h - 9}L0 ${-h - 6 - roof} ${w + 3} ${-h - 9}Z`);
      cut(g, '#8f5178', `M${-w - 3} ${-h - 9}L0 ${-h - 6 - roof} ${-w * 0.2} ${-h - 9}Z`);
      cut(g, '#ffc24d', `M-2.6 ${-h + 17}V${-h + 9}Q0 ${-h + 5} 2.6 ${-h + 9}V${-h + 17}Z`, plum, 1.2);
    });
    tower(-28, 8, 34, 22);
    tower(30, 9, 42, 25);
    cut(g, plum, 'M-24 6V-30H-16V-24H-8V-30H8V-24H16V-30H24V6Z');
    cut(g, '#a7787a', 'M-21 4V-27H-19V-21H-5V-27H5V-21H19V-27H21V4Z');
    tower(2, 10, 56, 28);
    cut(g, plum, 'M-10 6V-8Q1-22 12-8V6Z');
    cut(g, '#ff9a3c', 'M-7 5V-7Q1-17 9-7V5Z');
    for (const x of [-3, 1, 5]) line(g, plum, 1.4, x, 5, x, -12);
    for (const s of [-1, 1]) {
      for (const [w, ink] of [[6, plum], [3, '#8a3148']] as const) {
        g.beginPath();
        g.moveTo(s * 52, 8);
        g.bezierCurveTo(s * 58, -34, s * 26, -34, s * 34, -12);
        g.bezierCurveTo(s * 38, 0, s * 20, 2, s * 18, 8);
        g.lineWidth = w;
        g.strokeStyle = ink;
        g.stroke();
      }
      for (const [x, y, a] of [[53, -8, 1.2], [44, -26, 0.2], [33, -18, -1.3]]) at(g, s * x, y, s * a, 1, 1, () => poly(g, plum, -3, 1, 0, -10, 3, 1));
    }
  });
  keepOff(keep, 8, -46, 58);
  if (quay) {
    add(quay, -2, -7, () => sea.jetty(g));
    for (const [x, y, r] of [[30, -4, 48], [96, 0, 74], [190, 4, 104], [280, 6, 106], [340, 6, 104]]) keepOff(quay, x, y, r);
  }
  // The spring rises among firs.
  for (const [x, h] of [[362, 26], [372, 36], [382, 30], [391, 22]]) things.push({ y: 166, draw: () => fir(g, x, 166, h, '#4b8f72', '#84bb80', x) });

  // Woods wherever there is room, each in the manner of the country round it.
  const seats = Object.entries(homes).map(([id]) => [id, where(id)] as const);
  for (let row = 0; row < 28; row++) for (let col = 0; col < 48; col++) {
    const i = row * 48 + col;
    const x = L + 6 + col * 25 + grain(i + 5000) * 17 + (row % 2) * 12, y = 164 + row * 22 + grain(i + 5500) * 13;
    if (y > MAP_H + EDGE.bottom) continue;
    const inside = x > -14 && x < MAP_W + 14 && y < MAP_H - 6;
    if (inside && grain(i + 6000) < 0.36) continue;
    if (clear.some(([u, v, r]) => hypot(x - u, (y - v) * 1.15) < r + 9)) continue;
    let blocked = false;
    for (const r of scene.paths) {
      const a = node(r.from), b = node(r.to);
      if (!a || !b) continue;
      const k = clamp(((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / ((b.x - a.x) ** 2 + (b.y - a.y) ** 2));
      const d = hypot(x - mix(a.x, b.x, k), y - mix(a.y, b.y, k));
      // A tree must not hide the road behind it either.
      if (d < 15 || (y > mix(a.y, b.y, k) && d < 30)) blocked = true;
    }
    for (let j = 1; j < flow.length && !blocked; j++) if (hypot(x - (flow[j][0] + flow[j - 1][0]) / 2, y - (flow[j][1] + flow[j - 1][1]) / 2) < 25 || hypot(x - flow[j][0], y - flow[j][1]) < 20) blocked = true;
    if (blocked) continue;
    let land = 'meadow', best = 1e9;
    for (const [id, p] of seats) {
      const d = hypot(x - p.x, (y - p.y) * 1.3);
      if (d < best) (best = d), (land = id);
    }
    const front = clamp((y - 440) / 210), s = 1 + front * 1.5;
    const h = (20 + grain(i + 6500) * 15) * s;
    things.push({
      y,
      draw: () => {
        const ink = (a: string, b = '#1c5548') => mixInk(a, b, front);
        if (best > 78 || front > 0.1) {
          if (grain(i + 7000) < 0.26 && front < 0.5) crown(g, x, y, 8.5 * s, ink('#63a162'), ink('#97c96a', '#2f7a58'), ink('#47835a', '#123f3a'), i, '#7a5a42');
          else fir(g, x, y, h, ink('#3f8567', '#153f3a'), ink('#74b06d', '#24604e'), i);
        } else if (land === 'frost') fir(g, x, y, h, '#44749a', '#6b97b6', i, '#ffffff');
        else if (land === 'keep') (line(g, '#54323f', 2.4, x, y, x + 1, y - h * 0.5, x - 4, y - h * 0.86), line(g, '#54323f', 1.6, x + 1, y - h * 0.45, x + 6, y - h * 0.75));
        else if (land === 'canopy') crown(g, x, y, 8.5, i % 3 ? '#b5a83c' : '#d98f3c', i % 3 ? '#e0d366' : '#f4c065', i % 3 ? '#7f8432' : '#a8622f', i, '#7a4f36');
        else if (land === 'gale') (line(g, '#8a7a45', 1.4, x, y, x + 5, y - 9), line(g, '#8a7a45', 1.4, x + 2, y, x + 9, y - 6), line(g, '#efe0a0', 1.2, x + 1, y, x + 7, y - 8));
        else if (land === 'marsh') (line(g, '#4c6a3e', 1.6, x, y, x + 1, y - 12), line(g, '#6b3f30', 3.4, x + 1, y - 12, x + 1, y - 7), line(g, '#4c6a3e', 1.6, x + 2, y, x + 5, y - 9));
        else if (land === 'meadow') (oval(g, '#63a162', x, y - 2, 5, 3.4), oval(g, i % 2 ? gold : '#fff6dc', x - 1.6, y - 4, 1.4), oval(g, i % 2 ? gold : '#fff6dc', x + 2.4, y - 3, 1.4));
        else crown(g, x, y, 8, '#63a162', '#97c96a', '#47835a', i, '#7a5a42');
      },
    });
  }
  things.sort((a, b) => a.y - b.y).forEach((o) => o.draw());
  // Morning mist over the far woods; dusk already under the near ones.
  g.fillStyle = wash(g, 500, MAP_H + EDGE.bottom, '#0f2f2f00', '#0f2f2f66', '#0f2f2fee');
  g.fillRect(L, 500, W, EDGE.bottom);
  g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 1400; i++) {
    g.fillStyle = i % 2 ? '#ffffff20' : '#143a3018';
    g.fillRect(L + grain(i + 8000) * W, -EDGE.top + grain(i + 9500) * 920, 1 + grain(i) * 1.8, 1);
  }
  g.globalCompositeOperation = 'source-over';
}

function marker(g: Brush, n: MapNode) {
  // A wax seal on a flat stone; the state is in the shape as well as the colour.
  const { state, kind } = n;
  oval(g, '#143a3055', 1, 4, 18, 9.5);
  cut2d(g, plum, 18.6, 12, 4, false);
  cut2d(g, state === 'locked' ? '#a7b09b' : '#f3e3bd', 16.8, 10.2, 4, false);
  if (state === 'locked') {
    cut(g, '#6e7a6d', 'M-5 0V-4Q-5-9 0-9T5-4V0H7V7H-7V0ZM-2.6 0H2.6V-4Q2.6-6.6 0-6.6T-2.6-4Z');
    return;
  }
  const ink = kind === 'keep' ? '#c8324a' : kind === 'secret' ? '#5b66b8' : kind === 'house' ? '#e8932b' : kind === 'quay' ? '#2a6fa8' : state === 'done' ? '#1f8d86' : '#ec5a34';
  const lit = kind === 'keep' ? '#ef6a70' : kind === 'secret' ? '#98a2ea' : kind === 'house' ? '#ffc75c' : kind === 'quay' ? '#6fb4dc' : state === 'done' ? '#5cc7b0' : '#ff9060';
  g.beginPath();
  for (let i = 0; i <= 22; i++) {
    const a = (i / 22) * TAU, r = i % 2 ? 11.4 : 12.8;
    g.lineTo(cos(a) * r, -2 + sin(a) * r * 0.82);
  }
  g.closePath();
  g.fillStyle = ink;
  g.fill();
  g.lineWidth = 1.7;
  g.strokeStyle = plum;
  g.stroke();
  oval(g, lit, -0.8, -3, 8.8, 7);
  oval(g, ink, 0, -2, 8, 6.3);
  if (kind === 'house') cut(g, paper, 'M0-8L7-2H5V3H-5V-2H-7Z');
  else if (kind === 'quay') at(g, 0, -2, 0, 1, 1, () => cut(g, paper, sea.anchor));
  else if (state === 'done') line(g, paper, 2.8, -4.6, -2, -1.2, 1.4, 5, -5.4);
  else if (kind === 'keep') cut(g, paper, 'M-6-7L-3-3.6 0-8 3-3.6 6-7 5 2H-5Z');
  else if (kind === 'secret') cut(g, paper, 'M2-7Q-6-6-5-1T3 3Q-2 1-2-2T2-7Z');
  else cut(g, paper, 'M-6-6H6V2H-6Z', '', 0), line(g, ink, 1.5, -5, -5, 0, -1, 5, -5);
}

function map(c: Brush, scene: MapScene, t: number) {
  const m = c.getTransform(), scale = clamp(ceil(hypot(m.a, m.b) * 2) / 2, 1, 2);
  const key = scene.nodes.map((n) => `${n.id}${round(n.x)},${round(n.y)}`).join() + scene.paths.map((p) => p.from + p.to + p.open).join();
  if (chart.key !== key || chart.scale !== scale || !chart.sheet) {
    const w = MAP_W + EDGE.left + EDGE.right, h = MAP_H + EDGE.top + EDGE.bottom;
    chart.sheet = sheet(w, h, scale);
    const g = chart.sheet.getContext('2d')!;
    g.scale(scale, scale);
    g.translate(EDGE.left, EDGE.top);
    g.lineJoin = g.lineCap = 'round';
    looping(false);
    try {
      (scene.world === 2 ? sea.paint : paintChart)(g, scene);
    } finally {
      looping(true);
    }
    Object.assign(chart, { key, scale });
  }
  c.save();
  c.lineJoin = c.lineCap = 'round';
  const abroad = scene.world === 2;
  c.fillStyle = abroad ? sea.SKY : '#8fcdc6';
  c.fillRect(-2000, -2000, 5000, 2000 - EDGE.top + 1);
  c.fillStyle = abroad ? sea.DEEP : '#143a35';
  c.fillRect(-2000, MAP_H + EDGE.bottom - 1, 5000, 2000);
  c.fillRect(-2000, 160, 5000, MAP_H + EDGE.bottom - 160);
  c.drawImage(chart.sheet, -EDGE.left, -EDGE.top, chart.sheet.width / scale, chart.sheet.height / scale);
  const node = (id: string) => scene.nodes.find((n) => n.id === id);

  if (abroad) sea.alive(c, scene, t);
  // Flags, smoke and a kite: the valley is awake.
  const house = node('house'), keep = node('keep'), gale = node('gale'), quay = abroad ? undefined : node('quay');
  if (house) for (let i = 0; i < 4; i++) {
    const u = (t * 0.22 + i / 4) % 1;
    faint(c, (1 - u) * 0.8, () => oval(c, '#fffaea', house.x + 19 + 7 * sin(u * 5 + t * 0.4), house.y - 68 - u * 34, 3 + u * 6));
  }
  if (keep) for (const [x, y] of [[-20, -84], [10, -112], [38, -94]]) at(c, keep.x + x, keep.y + y, 0, 1, 1, () => {
    const w = 2.4 * sin(t * 5 + x);
    line(c, plum, 1.6, 0, 12, 0, -6);
    c.beginPath();
    c.moveTo(0, -6);
    c.quadraticCurveTo(7, -8 + w, 15, -5 - w);
    c.lineTo(11, -2);
    c.lineTo(15, 2 - w);
    c.quadraticCurveTo(7, 1 + w, 0, 2);
    c.closePath();
    c.fillStyle = '#e8503a';
    c.fill();
    c.lineWidth = 1.2;
    c.strokeStyle = plum;
    c.stroke();
  });
  if (gale) {
    const kx = gale.x + 52 + 9 * sin(t * 1.1), ky = gale.y - 104 + 6 * sin(t * 1.7);
    c.beginPath();
    c.moveTo(gale.x + 40, gale.y - 58);
    c.quadraticCurveTo(gale.x + 38, gale.y - 84, kx, ky);
    c.lineWidth = 0.9;
    c.strokeStyle = plum;
    c.stroke();
    at(c, kx, ky, 0.5 + 0.2 * sin(t * 1.4), 1, 1, () => (cut(c, '#ffd35a', 'M0-12L8 0 0 13-8 0Z', plum, 1.6), cut(c, '#ec5a34', 'M0-10L6.4 0H0ZM0 0V11L-6.4 0Z')));
    for (let i = 0; i < 3; i++) {
      const u = (t * 0.34 + i / 3) % 1, x = gale.x - 44 + u * 96, y = gale.y - 34 - i * 13;
      faint(c, sin(u * PI) * 0.9, () => {
        c.beginPath();
        c.moveTo(x - 24, y + 2);
        c.bezierCurveTo(x - 8, y - 4, x + 6, y + 5, x + 14, y - 3);
        c.bezierCurveTo(x + 17, y - 9, x + 7, y - 10, x + 9, y - 4);
        c.lineWidth = 2;
        c.strokeStyle = '#fffaea';
        c.stroke();
      });
    }
  }
  if (quay) at(c, quay.x + 27, quay.y - 18 + sin(t * 1.3), 0.03 * sin(t * 1.1), -0.8, 0.8, () => sea.ferry(c, t));
  // Clouds keep the far side of the valley to themselves until there is a way in.
  for (const n of scene.nodes) {
    if (n.state !== 'locked') continue;
    for (const [dx, dy, s, q] of [[-22, -40, 0.42, 0], [20, -26, 0.46, 1], [-8, -12, 0.36, 1]]) {
      const x = n.x + dx + 5 * sin(t * 0.35 + n.x + dx), y = n.y + dy;
      at(c, x, y, 0, s, s, () => faint(c, 0.86, () => print(c, `mist${q}`, -102, -50, 204, 68, (g) => (cut(g, '#fffaea', puffs[q]), cut(g, '#d5e4d3', shades[q])))));
    }
  }
  for (const n of scene.nodes) {
    at(c, n.x, n.y, 0, 1, 1, () => {
      const door = n.kind === 'house' || n.kind === 'quay';
      if (n.state === 'open' && !door) {
        const u = (t * 0.6) % 1;
        faint(c, 0.9 * (1 - u), () => {
          c.beginPath();
          c.ellipse(0, 0, 17 + u * 13, 11 + u * 9, 0, 0, TAU);
          c.lineWidth = 2.6;
          c.strokeStyle = '#fff0a8';
          c.stroke();
        });
      }
      print(c, `marker${n.kind}${n.state}`, -22, -18, 44, 36, (g) => marker(g, n));
      if (n.state === 'locked' || door) return;
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 8.4, y = 15.5 - abs(i - 1) * -0.6;
        oval(c, plum, x, y, 3.9);
        oval(c, i < n.seals ? gold : '#8a6a5c', x, y, 2.6);
        if (i < n.seals) oval(c, '#fff3bd', x - 0.7, y - 0.8, 0.9);
      }
    });
  }
  const { hero } = scene, here = node(scene.at);
  // Look where she is going: remembered from the last step she took.
  const dx = hero.x - walkway.x;
  if (abs(dx) > 0.05) walkway.face = dx > 0 ? 1 : -1;
  walkway.x = hero.x;
  oval(c, '#143a3066', hero.x, hero.y - 1, 13, 4.5);
  at(c, hero.x, hero.y - 2, 0, walkway.face * 0.31, 0.31, () =>
    tansy(c, { form: 'tansy', pose: hero.walking ? 'run' : 'idle', phase: t * 13, rise: 0, t, squash: 0 }));
  if (here && !hero.walking) label(c, here);
  c.restore();
}
const walkway = { x: 0, face: 1 as 1 | -1 };

// The name of the place she has stopped at, on a ribbon below it.
function label(c: Brush, n: MapNode) {
  c.font = '700 13px Georgia, serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const w = c.measureText(n.name).width / 2 + 11, x = clamp(n.x, w + 10, MAP_W - w - 10), y = n.y + (n.id === 'quay' ? -57 : 34); // Gale Run is just under the quay
  at(c, x, y, 0, 1, 1, () => {
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(s * (w - 4), -5), c.lineTo(s * (w + 11), -3), c.lineTo(s * (w + 6), 4), c.lineTo(s * (w + 11), 12), c.lineTo(s * (w - 4), 11), c.closePath();
      c.fillStyle = '#c9862f';
      c.fill();
      c.lineWidth = 1.6;
      c.strokeStyle = plum;
      c.stroke();
    }
    c.beginPath();
    c.roundRect(-w, -10, w * 2, 20, 3);
    c.fillStyle = paper;
    c.fill();
    c.stroke();
    c.fillStyle = plum;
    c.fillText(n.name, 0, 0.6);
  });
}

export const art: SideArt & SideMapArt & SideTokenArt = { backdrop, tile, actor, map, token };
