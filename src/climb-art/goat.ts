// Old Thistle, the big goat: a shaggy ibex in a woven blanket with a brass bell. He tosses rocks
// from his horns, scrapes and steams before he charges, sits down hard when he is bonked, and is
// a good loser. Drawn facing right from the middle of his hooves.
import { clamp, cut, ease, line, outline, oval, placed, ring, type Brush } from './ink';
import { boulder } from './route';
import type { Scene } from './stage';

const coat = { light: '#fdf5e4', mid: '#e3d8dc', shade: '#b3a3bf', far: '#8d7c9f', hoof: '#3b2d3d' };
type Mood = 'sulk' | 'strain' | 'cross' | 'ram' | 'daze' | 'glad';
type Look = { x: number; y: number };

function leg(c: Brush, x: number, y: number, swing: number, far: boolean, bent = 0) {
  placed(c, x, y, () => {
    // In half steps, so a bending knee reuses a dozen shapes instead of parsing new ones.
    const h = 22 - Math.round(bent * 2) / 2;
    cut(c, outline, `M-6.500 -3L-5 ${h - 8} -6.500 ${h + 1}H7L5.500 ${h - 8} 7 -3Z`);
    cut(c, far ? coat.far : coat.mid, `M-4.500 -3L-3.200 ${h - 6}H4L5 -3Z`);
    if (!far) cut(c, coat.light, `M-4.500 -3L-3.200 ${h - 6}H-0.500L0.500 -3Z`);
    cut(c, coat.hoof, `M-4 ${h - 6}H5L5.600 ${h - 0.6}H-5Z`);
    line(c, '#7a6478', 1.1, `M-3 ${h - 4.600}h6`);
  }, 1, 1, swing);
}
function bell(c: Brush, x: number, y: number, swing: number) {
  placed(c, x, y, () => {
    cut(c, '#e7a92f', 'M-6 9Q-6 -1 0 -2Q6 -1 6 9L8 11H-8Z', outline, 2);
    cut(c, '#ffe28a', 'M-4 8Q-4 1 -1 0L-1 8Z');
    oval(c, outline, 0, 13, 2.5);
  }, 1, 1, swing);
}
/** A woven blanket: the one bright thing he owns. */
function blanket(c: Brush, turn = 0) {
  placed(c, 0, 0, () => {
    cut(c, '#b7304f', 'M-23 -61Q-10 -65 4 -62L6 -33 1 -36 -3 -32 -8 -36 -12 -32 -17 -35 -21 -31Z', outline, 2.2);
    cut(c, '#e2574f', 'M-23 -61Q-10 -65 4 -62L4.500 -56Q-9 -59 -22.700 -55Z');
    line(c, '#ffd35c', 2, 'M-21 -48L-16.500 -52 -12 -48 -7.500 -52 -3 -48 1.500 -52 5 -49');
    line(c, '#7fe0c8', 1.8, 'M-20.500 -42Q-9 -45 5 -42');
    line(c, '#ffd35c', 2.2, 'M-20 -32v4M-12 -32v4M-3 -32v4M5 -33v4');
  }, 1, 1, turn);
}

const horn = 'M-9 -14Q-12 -34 -29 -37Q-42 -38 -50 -26Q-38 -31 -28 -25Q-17 -20 -14 -4Q-5 -5 4 -11Q3 -19 -1 -22Q-6 -21 -9 -14Z';
function horns(c: Brush, far: boolean) {
  if (far) {
    placed(c, 9, -1, () => {
      cut(c, '#a8743a', horn, outline, 2.6);
      line(c, '#6b4327', 1.6, 'M-13 -17L-20 -13M-17 -25L-24 -18M-24 -31L-28 -23M-34 -34L-35 -26');
    }, 0.94);
    return;
  }
  cut(c, '#e2a245', horn, outline, 2.8);
  cut(c, '#ffd98a', 'M-10 -15Q-13 -33 -29 -35Q-40 -36 -46 -29Q-36 -34 -27 -30Q-17 -26 -13 -12Z');
  line(c, '#8f5a2a', 2, 'M-9 -13L-14 -8M-11 -21L-18 -15M-15 -28L-22 -20M-22 -33L-27 -24M-31 -35L-33 -25M-40 -33L-40 -26');
}
function eye(c: Brush, x: number, y: number, r: number, mood: Mood, look: Look, blink: boolean, side: number, t: number) {
  if (mood === 'glad' || blink) {
    line(c, outline, 2.2, mood === 'glad' ? `M${x - r + 0.5} ${y + 1}Q${x} ${y - r} ${x + r - 0.5} ${y + 1}` : `M${x - r + 0.5} ${y}H${x + r - 0.5}`);
    return;
  }
  oval(c, outline, x, y, r + 1.6, r + 1.9);
  oval(c, mood === 'cross' ? '#ffe48a' : '#fffdf2', x, y, r, r + 0.3);
  if (mood === 'daze') {
    // Round and round.
    for (const [k, a] of [[r * 0.74, 0], [r * 0.38, 2]]) ring(c, outline, 1.3, x, y, k, t * 6 * side + a, t * 6 * side + a + 4.6);
    return;
  }
  // A goat's pupil is a bar, and it follows the climber.
  const px = x + look.x * r * 0.42,
    py = y + look.y * r * 0.4;
  oval(c, mood === 'cross' || mood === 'ram' ? '#f0562c' : '#e9a13a', px, py, r * 0.62, r * 0.66);
  c.fillStyle = outline;
  c.fillRect(px - r * 0.5, py - r * 0.2, r, r * 0.42);
}
function head(c: Brush, x: number, y: number, turn: number, mood: Mood, look: Look, t: number, still: boolean) {
  const blink = !still && mood === 'sulk' && t % 4.1 > 3.95,
    chew = !still && mood === 'sulk' ? Math.sin(t * 5.2) * Math.max(0, Math.sin(t * 0.9)) : 0,
    flick = still ? 0 : mood === 'daze' ? Math.sin(t * 5) * 0.25 : t % 3.3 > 3 ? Math.sin(t * 40) * 0.3 : 0;
  placed(c, x, y, () => {
    horns(c, true);
    // Beard first, so the jaw sits on it.
    placed(c, 13, 13, () => {
      cut(c, outline, 'M-8 -4L9 -4 6 8 1 21 -4 9Z');
      cut(c, coat.mid, 'M-6 -4L7 -4 4 7 1 17 -3 7Z');
      cut(c, '#b7304f', 'M-4 7.500L5 7 4 10.500 -3 11Z');
    }, 1, 1, -turn * 0.62 + chew * 0.05);
    placed(c, -9, -4, () => {
      cut(c, coat.mid, 'M3 -4Q-9 -10 -20 1Q-9 7 3 4Z', outline, 2.4);
      cut(c, '#e59a94', 'M-1 -1Q-8 -5 -14 0.500Q-7 3 -1 2Z');
    }, 1, 1, 0.25 + flick);
    cut(c, coat.light, 'M-12 -9Q-9 -20 4 -20Q16 -20 20 -10L29 3Q33 12 25 17Q16 21 7 15L-7 12Q-15 4 -12 -9Z', outline, 2.8);
    cut(c, coat.mid, 'M-12 -4Q-15 5 -7 12L7 15Q3 8 -4 6Q-11 2 -12 -4Z');
    // A pale, wide muzzle.
    placed(c, 0, chew * 0.8, () => {
      cut(c, '#f0b9a4', 'M14 4Q22 -2 28 3Q33 11 25 16Q17 20 11 14Q9 8 14 4Z');
      oval(c, outline, 19.500, 6, 1.7, 1.3);
      oval(c, outline, 27, 5.500, 1.5, 1.3);
      if (mood === 'sulk') {
        line(c, outline, 1.8, 'M14 14Q20 11 27 13');
        line(c, '#7fae4a', 1.8, 'M25 13Q33 15 38 9');
        oval(c, '#ffd35c', 38.500, 8, 2.4);
      } else if (mood === 'strain') {
        cut(c, '#fffdf2', 'M14 11Q20 9 28 10L27 15Q20 16 15 15Z', outline, 1.6);
        line(c, outline, 1, 'M18.500 10V15M23 10V15M14 13H27');
      } else if (mood === 'daze') {
        cut(c, '#5a2430', 'M15 11Q21 9 27 11Q25 18 19 17Z', outline, 1.6);
        cut(c, '#ff7f8c', 'M18 14Q22 12 24 15L23 23Q20 26 18 22Z', outline, 1.4);
      } else if (mood === 'glad') line(c, outline, 2, 'M13 11Q19 18 28 11');
      else line(c, outline, 2, 'M13 15Q19 10 27 13');
    });
    const wide = mood === 'strain' || mood === 'daze' ? 5.2 : 4.6;
    eye(c, 14.500, -6, wide * 0.9, mood, look, blink, -1, t);
    eye(c, 3, -5, wide, mood, look, blink, 1, t);
    // Brows do most of the talking.
    const brow = { sulk: 'M-5 -11L8 -9M10.500 -9.500L20 -12', strain: 'M-5 -15L7 -12M11 -12L20 -15', cross: 'M-6 -14L8.500 -7M11 -7L18 -12', ram: 'M-5 -13L8.500 -7M11 -7L17 -11', daze: 'M-5 -11L6 -15M12 -15L20 -11', glad: 'M-4 -12Q2 -16 8 -13M11 -13Q15 -16 20 -13' }[mood];
    line(c, outline, 5.4, brow);
    line(c, mood === 'cross' ? '#8a4a4a' : '#8d7c9f', 2, brow);
    if (mood === 'glad') for (const px of [-3, 17]) oval(c, '#ff9a8c', px, 1, 3.2, 1.9);
    // Forelock.
    cut(c, coat.light, 'M-4 -18Q-5 -27 4 -26Q3 -23 7 -25Q12 -24 10 -17Q8 -12 5 -16Q3 -11 0 -16Q-3 -13 -4 -18Z', outline, 2);
    horns(c, false);
  }, 1, 1, turn);
}
const wool = 'M-36 -50Q-41 -58 -31 -61Q-20 -66 -8 -62Q6 -64 17 -61Q31 -58 30 -44Q31 -34 26 -27L22 -19 18 -26 13 -16 8 -24 2 -15 -4 -23 -10 -14 -15 -23 -21 -15 -26 -24 -33 -17Q-37 -26 -37 -34Q-41 -42 -36 -50Z';
const under = 'M-37 -36Q-28 -28 -14 -31T10 -32Q22 -32 30 -42Q31 -33 26 -27L22 -19 18 -26 13 -16 8 -24 2 -15 -4 -23 -10 -14 -15 -23 -21 -15 -26 -24 -33 -17Q-37 -26 -37 -36Z';
function body(c: Brush, rage: number) {
  cut(c, coat.light, 'M-33 -55Q-45 -62 -46 -51Q-41 -52 -40 -46L-33 -46Z', outline, 2.6);
  cut(c, coat.light, wool, outline, 3);
  cut(c, coat.shade, under);
  cut(c, coat.mid, 'M-37 -40Q-26 -33 -12 -36T12 -37Q24 -38 30 -47L30 -41Q22 -31 10 -31T-14 -30Q-28 -27 -37 -35Z');
  line(c, coat.shade, 1.8, 'M12 -54q4 3 3 7M20 -56q4 4 2 8M-30 -53q-4 4 -2 9M11 -44q4 2 3 6');
  if (rage > 0) {
    c.save();
    c.globalAlpha = rage * 0.42;
    cut(c, '#ff5a2a', wool);
    c.restore();
  }
}
/** Sat down with his legs out. */
function sitting(c: Brush, sway: number) {
  cut(c, coat.light, 'M-29 -8Q-44 -10 -41 -20Q-35 -18 -30 -19Z', outline, 2.6);
  leg(c, 5, -20, 0.12, true);
  cut(c, coat.light, 'M-33 -5Q-41 -22 -30 -39Q-19 -58 3 -61Q22 -63 25 -48Q27 -34 20 -21L17 -13 12 -19 7 -10 1 -16 -5 -5 -12 -10 -18 -2 -25 -7Z', outline, 3);
  cut(c, coat.shade, 'M-34 -22Q-22 -16 -8 -22T21 -36Q23 -28 20 -21L17 -13 12 -19 7 -10 1 -16 -5 -5 -12 -10 -18 -2 -25 -7 -33 -5Q-37 -14 -34 -22Z');
  placed(c, -3, 2, () => blanket(c, -0.34), 0.92);
  // A hind leg stuck out in front, sole up.
  line(c, outline, 13, 'M-16 -7H13');
  line(c, coat.light, 8.5, 'M-16 -7H12');
  cut(c, coat.hoof, 'M11 -14H18Q21 -7 18 0H11Z', outline, 1.6);
  leg(c, 15, -22, -0.1 + sway * 0.04, false);
}

const eyesOn = (x: number, y: number, facing: number, to: Look): Look => {
  const dx = (to.x - x) * facing,
    dy = to.y - y,
    far = Math.hypot(dx, dy) || 1;
  return { x: dx / far, y: dy / far };
};
/** `since` is how long he has held a beaten pose, for the moment he goes down. */
export function goat(c: Brush, g: Scene['goat'], to: Look, t: number, since: number, still: boolean) {
  const k = g.fight ? 0.94 : 0.66,
    y = g.fight ? g.y : g.y - 15,
    p = g.progress,
    look = eyesOn(g.x, y - 56 * k, g.facing, to);
  if (g.fight) oval(c, '#1a0f16a0', g.x, g.y, 36, 3.2);
  if (g.pose === 'tell') lane(c, g, still);
  placed(c, g.x, y, () => {
    const breath = still ? 0 : Math.sin(t * 2.3) * 0.7;
    if (g.pose === 'idle' || g.pose === 'windup') {
      // Dip, scoop, and up on the horns; then he leans back to let fly.
      const lift = g.pose === 'windup' ? ease(clamp(p / 0.45)) : 0,
        crouch = lift * 7,
        strain = lift && !still ? Math.sin(t * 38) * 0.7 * p : 0;
      c.translate(g.fight ? strain - 2 : strain - 9, 0);
      leg(c, 9, -22 + crouch, 0.05, true, crouch);
      leg(c, -17, -22 + crouch, -0.05, true, crouch);
      c.save();
      c.translate(0, crouch + breath);
      body(c, 0);
      blanket(c);
      c.restore();
      leg(c, 19, -22 + crouch, g.pose === 'windup' ? 0.16 : 0, false, crouch);
      leg(c, -27, -22 + crouch, g.pose === 'windup' ? -0.14 : 0, false, crouch);
      line(c, outline, 8, 'M14 -57Q24 -44 32 -42');
      line(c, '#b7304f', 4.6, 'M14 -57Q24 -44 32 -42');
      bell(c, 27, -42 + crouch, still ? 0 : Math.sin(t * 2.3) * 0.1 + strain * 0.2);
      const scoop = g.pose === 'windup' ? Math.sin(clamp(p / 0.45) * Math.PI) : 0,
        toss = g.pose === 'windup' ? ease(clamp((p - 0.86) / 0.14)) : 0;
      head(c, 31 + scoop * 6 + toss * 3, -56 + crouch + breath + scoop * 14, scoop * 0.62 - lift * 0.18 + toss * 0.4, g.pose === 'windup' ? 'strain' : 'sulk', look, t, still);
      if (g.pose === 'windup') {
        const a = clamp(p / 0.45);
        boulder(c, 52 - ease(a) * 42 + toss * 12, -14 - Math.sin(a * Math.PI * 0.5) * 62 + crouch * 0.6, p * 2.4, 1 / k);
      }
    } else if (g.pose === 'tell') {
      // Head down, haunches up, one hoof raking the boards.
      const low = ease(clamp(p * 3)),
        shake = still ? 0 : Math.sin(t * 46) * (0.4 + p * 1.5),
        rake = still ? 0.3 : Math.sin(t * 15);
      c.translate(shake - 2 - low * 2, 0);
      leg(c, 9, -22 + low * 6, 0.22 * low, true, low * 6);
      leg(c, -17, -23, -0.12, true);
      placed(c, 0, 0, () => {
        body(c, 0.35 + p * 0.65);
        blanket(c);
      }, 1, 1, low * 0.13);
      leg(c, -27, -23, -0.2, false);
      leg(c, 19, -20 + low * 4, 0.35 - rake * 0.55, false, 4);
      if (!still)
        for (let i = 0; i < 4; i++) {
          const a = (t * 2.2 + i * 0.25) % 1;
          oval(c, '#f3e2c4', 10 - a * 34, -3 - a * 13 - (i % 2) * 4, 5.5 * (1 - a) + 1);
        }
      head(c, 32 + low * 5, -54 + low * 24, low * 1.02, 'cross', { x: 0.7, y: -0.5 }, t, still);
      steam(c, 44, -16, t, still);
    } else if (g.pose === 'charge' || g.pose === 'back') {
      // Low and narrow enough to jump: mostly horns and hooves.
      const ram = g.pose === 'charge',
        run = still ? 0.6 : g.x / (ram ? 13 : 10),
        bob = still ? 0 : Math.abs(Math.sin(run)) * 3;
      if (ram && !still) trail(c, t);
      c.translate(ram ? -24 : -14, -bob);
      for (const [x, far, phase] of [[14, true, 0.6], [-22, true, 3.4]] as const) leg(c, x, -16, Math.sin(run + phase) * 0.95, true, 6);
      placed(c, 0, 0, () => {
        body(c, ram ? 0.9 : 0);
        blanket(c);
      }, 1.06, 0.7);
      for (const [x, phase] of [[21, 0], [-29, 2.8]] as const) leg(c, x, -16, Math.sin(run + phase) * 0.95, false, 6);
      if (ram) head(c, 33, -22, 1.9, 'ram', { x: 0.2, y: -1 }, t, still);
      else {
        head(c, 36, -35, 0.42, 'sulk', { x: -1, y: 0 }, t, still);
        bell(c, 24, -26, still ? 0 : Math.sin(run) * 0.5);
      }
    } else if (g.pose === 'dizzy') {
      const sway = still ? 0 : Math.sin(t * 3.6);
      sitting(c, sway);
      bell(c, 18, -44, sway * 0.4);
      head(c, 17 + sway * 4, -57 + Math.abs(sway) * 2, -0.12 + sway * 0.2, 'daze', look, t, still);
      // One good lump, and the stars he is seeing.
      for (let i = 0; i < 4; i++) {
        const a = (still ? 0 : t * 4) + (i * Math.PI) / 2;
        star(c, 10 + Math.cos(a) * 36, -91 + Math.sin(a) * 7, Math.sin(a) > 0 ? 7 : 5, i % 2 ? '#fff27a' : '#ffffff');
      }
    } else {
      // Beaten: down with a bump, then the white flag.
      const drop = still ? 1 : clamp(since / 0.35),
        raise = still ? 1 : ease(clamp((since - 0.5) / 0.4)),
        wave = still ? 0.1 : Math.sin(t * 4) * 0.16;
      c.translate(0, -Math.sin(drop * Math.PI) * 20);
      if (raise > 0)
        placed(c, -28, -26, () => {
          c.scale(raise, raise);
          line(c, outline, 5.5, 'M0 6V-46');
          line(c, '#c9713a', 2.6, 'M0 6V-46');
          cut(c, '#fffdf2', 'M1 -46Q10 -52 18 -46T34 -47L32 -26Q24 -22 17 -27T1 -26Z', outline, 2.4);
          line(c, '#c9c0cf', 1.6, 'M7 -40Q14 -44 20 -40M8 -33Q14 -36 24 -33');
        }, 1, 1, wave - 0.2);
      sitting(c, 0);
      bell(c, 18, -44, still ? 0 : Math.sin(t * 2) * 0.1);
      head(c, 17, -57 + breath, -0.06, since < 0.5 && !still ? 'daze' : 'glad', look, t, still);
    }
  }, g.facing * k, k);
  if (g.pose === 'tell') {
    // The warning stands beside him: the top bridge is close under the edge of the field.
    const pop = still ? 1 : 1 + Math.sin(p * 34) * 0.1;
    placed(c, clamp(g.x + g.facing * 92, 16, 484), 52, () => {
      cut(c, '#ffe366', 'M-5.500 -26H5.500L3.500 2H-3.500Z', outline, 3);
      oval(c, outline, 0, 11, 6.2);
      oval(c, '#ffe366', 0, 11, 4.4);
    }, pop);
  }
}
/** Arrows light up one after another along the bridge he is about to cross. */
function lane(c: Brush, g: Scene['goat'], still: boolean) {
  c.save();
  for (let i = 0; i < 6; i++) {
    const on = clamp(g.progress * 7 - i * 0.8),
      x = g.x + g.facing * (74 + i * 34);
    if (on <= 0 || x < 12 || x > 488) continue;
    c.globalAlpha = on * (still ? 1 : 0.78 + 0.22 * Math.sin(g.progress * 26 - i));
    placed(c, x, g.y - 9, () => cut(c, '#ff6a3d', 'M-10 -10L5 0 -10 10 -3 0Z', '#fff0c4', 2), g.facing, 1);
  }
  c.restore();
}
function steam(c: Brush, x: number, y: number, t: number, still: boolean) {
  for (let i = 0; i < 4; i++) {
    const a = still ? 0.3 + i * 0.2 : (t * 1.9 + i * 0.5) % 1;
    c.save();
    c.globalAlpha = 0.9 * (1 - a);
    oval(c, '#ffffff', x + a * 20, y + (i % 2 ? 4 : -5) * (1 + a), 2.5 + a * 6);
    c.restore();
  }
}
function trail(c: Brush, t: number) {
  for (let i = 0; i < 6; i++) {
    const a = (t * 2.6 + i / 6) % 1;
    oval(c, i % 2 ? '#f3e2c4d0' : '#d9bd97c0', -58 - a * 42, -5 - a * 15 + (i % 3) * 3, 8.5 * (1 - a) + 2);
  }
  line(c, '#fff4d9', 3, 'M-66 -40h-26M-62 -28h-38M-66 -16h-24');
}
export function star(c: Brush, x: number, y: number, r: number, ink: string) {
  placed(c, x, y, () => cut(c, ink, 'M0 -10L2.800 -3.200 10 -3 4.400 1.600 6.400 8.800 0 4.600 -6.400 8.800 -4.400 1.600 -10 -3 -2.800 -3.200Z', outline, 2), r / 10);
}
/** His face alone, for the plaque under the bridge. */
export function goatFace(c: Brush, x: number, y: number, k: number, beaten: boolean) {
  placed(c, x, y, () => head(c, 0, 0, 0, beaten ? 'glad' : 'cross', { x: 0.4, y: 0 }, 0, true), k);
}
