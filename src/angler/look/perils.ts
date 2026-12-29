import type { HazardKind } from '../types';
import { coal, cream, glow, limb, oval, poly, red, tau, veil, type Brush } from './ink';
import { eye, fill, inside, part, rim, stamp, strokes, type Box, type Pose } from './sprite';

const hot = red + 'e0';
const swish = (t: number) => Math.sin(t * tau);

/** The jaws lead: a shark's own position is at its throat. */
const shark = (gape: number): Pose => (c, t) => {
  const s = swish(t),
    hull = part('M52-7Q36-23 6-29-30-34-66-15L-104-4.4V4.6Q-68 13-36 17-6 23 12 19L6 6 26 0 46 1Q51-2 52-7Z'),
    tail = part('M6 0Q-2-6-9-20-17-42-31-50-24-28-20-4-20 6-27 26-12 18 6 0Z', { x: -104, sx: 0.84 + 0.2 * Math.cos(t * tau), turn: s * 0.07 }),
    fin = part('M0-29Q-9-52-30-62-24-46-30-28Z'),
    small = part('M-68-14Q-74-23-84-25-80-16-82-10ZM-66 11Q-72 20-82 21-79 14-80 8Z'),
    paddle = part('M4 15Q-12 24-28 46-6 42 14 20Z', { turn: s * 0.05 }),
    jaw = part('M6 6Q16 9 40 8 38 18 24 22 12 23 2 18Z', { turn: gape });
  // The dark of the throat first.
  rim(c, hot, [hull, jaw, tail, fin, small, paddle], 3.4);
  fill(c, '#a3202b', part('M6 6 26-2 48 0 40 9Q24 22 6 19Z'));
  fill(c, '#3b5561', tail, fin, small, paddle);
  fill(c, '#d9d6be', jaw);
  fill(c, '#4f6d79', hull);
  inside(c, hull, () => {
    fill(c, '#3b5561', part('M-110-40H56V-19Q0-27-110-7Z'));
    fill(c, '#ece6cd', part('M-110 30H60V2Q30-4 8 2-20 9-110 3.4Z'));
  });
  for (let i = 0; i < 6; i++) poly(c, '#fffdf0', 48 - i * 6.6, -0.6 + i * 0.7, 44.8 - i * 6.6, 7.6 + i * 0.2, 41.6 - i * 6.6, 0.4 + i * 0.7);
  c.save();
  c.rotate(gape);
  for (let i = 0; i < 5; i++) poly(c, '#fffdf0', 38 - i * 6.4, 8.6, 35 - i * 6.4, 1.6, 31.8 - i * 6.4, 8.6);
  c.restore();
  strokes(c, '#26404b', 1.9, 'M-10-9Q-15 0-10 10M-17-9Q-22 0-17 9M-24-8Q-29 0-24 8');
  strokes(c, '#8fa7ab', 1.6, 'M-44-22-34-12M-48-17-39-9M2-22 12-17');
  oval(c, coal, 47, -10.4, 1.5, 1.1);
  eye(c, 28, -11.6, 4, '#ffd23f', 0.44, 0.24);
  poly(c, '#26404b', 19, -19.4, 36, -13.4, 35, -10, 20, -14.6);
};
const crab: Pose = (c, t) => {
  const s = swish(t),
    snap = 0.24 + 0.24 * Math.max(0, Math.sin(t * tau * 2)),
    shell = part('M-23-10-26-17-19-17Q-11-26 0-26 11-26 19-17L26-17 23-10Q17 0 0 1-17 0-23-10Z'),
    arms = [-1, 1].map((d) => part('M16-13Q28-12 30-24L24-26Q24-19 14-19Z', { sx: d })),
    claw = (d: number, a: number, k: string) => part(k, { x: 27 * d, y: -27, sx: d, turn: d * (-0.16 + a) }),
    upper = 'M-5 1Q-10-13 3-21 13-20 15-11 8-12 5-5Z',
    lower = 'M-3 3Q8 5 16-4 14-9 11-9 8-4 3-4Z',
    claws = [-1, 1].flatMap((d) => [claw(d, -snap * 0.7, upper), claw(d, snap * 0.5, lower)]),
    legs = [0, 1, 2].flatMap((i) => [-1, 1].map((d) => part('M10-7Q22-13 27 5L23 3Q19-6 9-3Z', { sx: d * (1.06 - i * 0.2), sy: 1 + i * 0.05, y: 3 + (i % 2 ? s : -s) * 1.6, turn: d * (i * 0.2 - 0.2) }))),
    stalks = part('M-9-24-10-35-6-35-5-24ZM9-24 10-35 6-35 5-24Z');
  rim(c, hot, [...legs, ...arms, ...claws, stalks, shell], 3);
  fill(c, '#a82f22', ...legs, ...arms);
  fill(c, '#e5432b', shell, ...claws, stalks);
  inside(c, shell, () => {
    fill(c, '#ff7a4a', part('M-26-30H26V-17Q0-25-26-15Z'));
    fill(c, '#a82f22', part('M-26 4H26V-7Q0 0-26-7Z'));
  });
  for (const [x, y, r] of [[-12, -13, 2], [12, -13, 2], [0, -20, 2.4], [-6, -17, 1.3], [7, -18, 1.3]]) oval(c, '#ffc08a', x, y, r, r * 0.8);
  eye(c, -8, -36, 4, '#fff6da', 0.52);
  eye(c, 8, -36, 4, '#fff6da', 0.52, -0.1);
  poly(c, '#7b1f18', -14, -42.5, -3, -38, -4, -35.6, -13, -39);
  poly(c, '#7b1f18', 14, -42.5, 3, -38, 4, -35.6, 13, -39);
  strokes(c, coal, 2.2, 'M-8-9Q0-13.6 8-9');
  poly(c, '#fff6da', -5, -11, -3.4, -7, -1.8, -11.6);
  poly(c, '#fff6da', 5, -11, 3.4, -7, 1.8, -11.6);
};
const boot: Pose = (c) => {
  const leg = part('M-14-21 7-23 8-3Q22-1 23 9L22 15-13 17-15 5Z'),
    sole = part('M-15 13 23 11 24 17 11 19 9 17-4 18-5 22-15 22Z');
  rim(c, hot, [leg, sole], 2.8);
  fill(c, '#3a2b28', sole);
  fill(c, '#8a5636', leg);
  inside(c, leg, () => {
    fill(c, '#6a3d29', part('M-20-26H-6V20H-20Z'));
    fill(c, '#b57a4c', part('M8-3Q22-1 23 9L15 9Q14 3 4 2Z'));
  });
  fill(c, '#d9a35f', part('M-15-22 8-24V-18L-15-16Z'));
  oval(c, coal, -5, 7, 3.8, 3.2);
  oval(c, '#cfe0c8', -5, 7, 1.6, 1.2);
  strokes(c, cream, 1.7, 'M3-13 9-11M3-8 10-6M4-3 12-2M9-11Q18-18 15-25');
  // The toe has come away from the sole.
  poly(c, coal, 12, 12, 24, 9, 24, 14);
  for (const x of [15, 18.5, 22]) poly(c, cream, x - 1, 11.4, x, 14, x + 1, 11);
};
const can: Pose = (c) => {
  const body = part('M-12-13Q0-17 12-13L13 14Q0 19-13 14Z'),
    lid = part('M-12-13Q-22-24-14-31-1-30 10-17Q0-19-12-13Z');
  rim(c, hot, [body, lid], 2.8);
  fill(c, '#c9d2cb', lid);
  strokes(c, '#7c8e90', 1.3, 'M-14-27Q-8-23-3-20');
  fill(c, '#b5c0ba', body);
  inside(c, body, () => {
    fill(c, '#7c8e90', part('M4-20H15V20H4Z'));
    fill(c, '#d8432c', part('M-14-7Q0-10 14-7V9L8 7 5 11 0 8-6 11-9 8-14 10Z'));
    fill(c, '#a02d23', part('M4-9H15V9L8 7 5 11 4 10Z'));
    strokes(c, '#7c8e90', 1.2, 'M-13 13Q0 17 13 13');
  });
  fill(c, '#41302c', part('M-11.4-13.4Q0-17 11.4-13.4 0-9.4-11.4-13.4Z'));
  poly(c, '#eef2e4', -11, -13, -8, -17, -6, -12, -2, -16, 0, -11.4, 4, -15.6, 6, -12, 10, -16, 11.4, -13, 4, -10.6, -5, -10.8);
  strokes(c, cream, 1.5, 'M-8 0H5M-5-3-4 3M-2-3-1 3M1-2.4 2 2.4M5 0 8-3V3Z');
  oval(c, cream, -8.4, 0, 2.2, 1.8);
};
const snag: Pose = (c) => {
  const trunk = part('M-20 14Q-12-4-14-20-18-34-32-43L-30-47Q-14-43-9-28-8-44-17-61L-12-63Q0-46 0-26 6-34 8-51L12.6-51Q14-34 8-20 20-22 34-36L37.4-32.6Q28-14 10-8 8 2 17 14Z'),
    thorns = part('M-23-39-32-31-19-34ZM-12-54-22-53-9-46ZM10-42 20-43 10.6-34ZM23-27 29-16 18-20.6ZM-14-16-25-13-13-7ZM10-6 21-1 9.6 3Z');
  rim(c, hot, [trunk, thorns], 3);
  fill(c, red, thorns);
  fill(c, '#5a3d2c', trunk);
  inside(c, trunk, () => {
    fill(c, '#37251e', part('M-24 16Q-14-4-17-20-22-36-36-44L-30-47Q-14-40-11-20-8 0-10 16ZM2 16Q2-10 4-22L9-20 8-8Q6 4 9 16Z'));
    strokes(c, '#8f6847', 2, 'M-4 12Q-6-10-5-26-6-42-12-56M4-18Q10-30 10.4-46M12-13Q24-18 33-31');
  });
  // The last angler's tackle, still up there.
  strokes(c, coal, 2.8, 'M-30-45Q-8-20 10-44');
  strokes(c, '#f3e4bf', 1.3, 'M-30-45Q-8-20 10-44');
  strokes(c, coal, 2.8, 'M34-34V-22');
  strokes(c, '#f3e4bf', 1.3, 'M34-34V-22');
  oval(c, coal, 34, -17, 5.4);
  oval(c, cream, 34, -17, 3.8);
  fill(c, red, part('M30.2-17Q30.4-20.8 34-20.8 37.6-20.8 37.8-17Z'));
};

const forms: Record<Exclude<HazardKind, 'jelly'>, { box: Box; pose: Pose; frames: number }> = {
  shark: { box: [-142, -69, 60, 54], pose: shark(0.1), frames: 14 },
  crab: { box: [-52, -58, 52, 16], pose: crab, frames: 14 },
  boot: { box: [-24, -31, 31, 28], pose: boot, frames: 1 },
  can: { box: [-24, -37, 20, 24], pose: can, frames: 1 },
  snag: { box: [-40, -70, 45, 18], pose: snag, frames: 1 },
};
export function peril(c: Brush, kind: Exclude<HazardKind, 'jelly'>, turn: number, roused = false) {
  const { box, pose, frames } = forms[kind];
  if (kind === 'shark' && roused) return stamp(c, 'shark-gape', [-142, -69, 60, 62], frames, turn, shark(0.42));
  stamp(c, kind, box, frames, turn, pose);
}
/** The jelly pulses and trails, so it is drawn live; there are never many. */
export function jelly(c: Brush, t: number, awake: number) {
  const p = Math.sin(t * 2.2),
    w = 21 + p * 2.4,
    h = 21 - p * 2.6;
  glow(c, 0, 4, 54, '#ff5f8f' + veil(0.24 + 0.1 * p + awake * 0.3));
  for (let i = -3; i < 4; i++) {
    const x = i * 5.2,
      a = Math.sin(t * 1.9 + i * 0.9) * 7,
      len = 44 - Math.abs(i) * 4 + p * 4;
    limb(c, coal, x, 4, x + a, 4 + len * 0.5, x * 1.35 - a, 4 + len, 4.8, 0.4);
    limb(c, i % 2 ? '#ff8fae' : '#ffd0d6', x, 4, x + a, 4 + len * 0.5, x * 1.35 - a, 4 + len, 2.6, 0.3);
  }
  const bell = () => {
    c.beginPath();
    c.moveTo(-w, 6);
    c.bezierCurveTo(-w - 1, -h * 1.36, w + 1, -h * 1.36, w, 6);
    for (let i = 0; i < 5; i++) c.quadraticCurveTo(w - (i + 0.5) * w * 0.4, 12 + (i % 2) * 2, w - (i + 1) * w * 0.4, 5.4);
    c.closePath();
  };
  c.lineJoin = 'round';
  for (const [ink, width] of [[hot, 6.2], [coal, 3]] as const) {
    bell();
    c.strokeStyle = ink;
    c.lineWidth = width;
    c.stroke();
  }
  bell();
  c.fillStyle = '#e63d74';
  c.fill();
  oval(c, '#ff84a3', -1, -5, w * 0.72, h * 0.52);
  oval(c, '#ffd5d8', -w * 0.34, -h * 0.5, w * 0.22, h * 0.16);
  // The warning is a spark between the arms.
  c.strokeStyle = '#fffbd6' + veil(0.4 + 0.6 * Math.max(0, Math.sin(t * 6)));
  c.lineWidth = 2;
  c.lineJoin = 'miter';
  c.beginPath();
  for (const d of [-1, 1]) {
    c.moveTo(d * 9, 15);
    c.lineTo(d * 14, 23);
    c.lineTo(d * 8, 25);
    c.lineTo(d * 13, 35);
  }
  c.stroke();
}
