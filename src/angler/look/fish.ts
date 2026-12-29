import type { Species } from '../types';
import { coal, cream, glow, limb, oval, poly, tau, veil, type Brush } from './ink';
import { eye, fill, inside, part, rim, stamp, strokes, type Box, type Pose } from './sprite';

const pale = '#fff3d3b8';
const swish = (t: number) => Math.sin(t * tau);
/** Seen from the side, a beating tail grows shorter and longer. */
const beat = (t: number) => 0.8 + 0.24 * Math.cos(t * tau);

const minnow: Pose = (c, t) => {
  const body = part('M19 .5Q13-7.6 1-7.8-9-7.4-15-1.8V2Q-8 7.6 2 7.6 13 7 19 .5Z'),
    tail = part('M2 0Q-4-3-11-9.4-7.6-3-8 0-7.6 3-11 9.4-4 3 2 0Z', { x: -14, sx: beat(t), turn: swish(t) * 0.16 }),
    top = part('M5-7Q0-12.6-6-11.6L-6-6Z');
  rim(c, pale, [body, tail, top], 2.4);
  fill(c, '#7fb6c4', tail, top);
  fill(c, '#f1f8ea', body);
  inside(c, body, () => {
    fill(c, '#2f7899', part('M-18-12H22V-1Q4-5.4-18-1Z'));
    fill(c, '#123f55', part('M-18-1.6Q0-4 14-1.4L13 .6Q0-1-18 .8Z'));
    fill(c, '#bfe0d8', part('M-18 10H20V3.4Q0 6.4-18 3Z'));
  });
  eye(c, 11.6, -1.4, 2.9);
};
const perch: Pose = (c, t) => {
  const body = part('M31 2Q27-5 18-10 9-17-2-16-13-14-24-3.6V3.6Q-15 10-4 13.6 10 16 21 10 28 7 31 2Z'),
    tail = part('M3 0Q-4-4-14-13-10-4-10.4 0-10 4-14 13-4 4 3 0Z', { x: -23, sx: beat(t), turn: swish(t) * 0.1 }),
    sail = part('M15-10L15.6-20.6 10-16.6 8-25 3-18.4-.6-26-4.4-18-9-23.6-11-14.6-16-17-15.6-8Z'),
    vent = part('M-6 12L-11 22-15 14.6-15 7ZM10 13 6 23 0 17 0 12Z');
  rim(c, pale, [body, tail, sail, vent]);
  fill(c, '#e8693a', tail, vent);
  fill(c, '#8f9b3d', sail);
  for (const [x, y, u, v] of [[13, -11, 15, -19], [6, -13, 8, -23], [-2, -14, -0.6, -24], [-9, -11, -9, -21]]) limb(c, '#4a5a2c', x, y, (x + u) / 2, (y + v) / 2, u, v, 1.8, 0.5);
  fill(c, '#dcb44a', body);
  inside(c, body, () => {
    fill(c, '#8a9a3a', part('M-26-20H32V-6Q6-9-26-3Z'));
    fill(c, '#ffeab0', part('M-26 20H32V7Q6 8-26 4Z'));
    for (const [x, h] of [[13, 7], [5, 9], [-4, 9], [-12, 7], [-19, 5]]) poly(c, '#33502f', x - 1, -20, x + 5.4, -20, x + 2, h);
  });
  strokes(c, '#7b5a24', 1.7, 'M17-8Q12 0 17 9M31 2.4 25 4.4');
  fill(c, '#e8693a', part('M10 4Q0 2-5 8 2 12 10 7Z', { y: swish(t) * 0.7 }));
  eye(c, 22.4, -3.2, 3.7, '#ffd766');
};
const darter: Pose = (c, t) => {
  const body = part('M36 .4Q23-6.4 8-7.6-9-7.4-26-1.8V2Q-9 8 9 7.6 23 6 36 .4Z'),
    tail = part('M4 0Q-3-2.4-20-14-12-4-13 0-12 4-20 14-3 2.4 4 0Z', { x: -25, sx: beat(t), turn: swish(t) * 0.12 }),
    fins = part('M12-7Q2-15-13-16-7-11-6-6.4ZM8 7Q0 14-12 15-7 11-6 6Z');
  rim(c, pale, [body, tail, fins], 2.7);
  fill(c, '#ff9f2e', tail, fins);
  fill(c, '#ffdb4d', body);
  inside(c, body, () => {
    fill(c, '#1c4f7a', part('M-30-12H12Q28-8 38 .6L20-1Q-6-5.4-30-1.4Z'));
    fill(c, '#fff4c8', part('M-30 12H38V2.4Q10 7-30 2.6Z'));
  });
  strokes(c, '#1c4f7a', 1.5, 'M18-3.4Q14.6 1 18 5M-20 .4 10 1.6');
  strokes(c, coal, 1.4, 'M36 .8 29 2.4');
  eye(c, 24.6, -1.4, 2.9, '#fff6da', 0.66);
};
const lanternfish: Pose = (c, t) => {
  const body = part('M22 5Q27-5 18-13 6-21-7-15-16-11-23-3V3.6Q-15 12-4 16 10 20 20 13 25 10 22 5Z'),
    tail = part('M3 0Q-3-3-12-10-10-3-10.6 0-10 3-12 10-3 3 3 0Z', { x: -22, sx: beat(t), turn: swish(t) * 0.12 }),
    jaw = part('M26 1Q30 10 21 15 10 20 4 14 12 13 14 6Z'),
    top = part('M2-16Q-2-23-12-22L-12-12Z');
  rim(c, '#9dffe0c0', [body, tail, jaw, top]);
  fill(c, '#5a7cc0', tail, top);
  fill(c, '#2c4078', body);
  inside(c, body, () => {
    fill(c, '#4865ab', part('M-26-22H28V-8Q4-14-26-3Z'));
    fill(c, '#1c2a55', part('M-26 22H28V11Q0 14-26 6Z'));
  });
  fill(c, '#24356a', jaw);
  // The underbite, all needles.
  for (const [x, y, h] of [[24, 3, 7], [20.4, 6, 8], [16.6, 8, 6]]) poly(c, '#f6ffe9', x - 1.9, y + 2.6, x + 0.4, y - h, x + 1.9, y + 1.6);
  for (let i = 0; i < 6; i++) oval(c, '#9dffe0', -15 + i * 5.6, 7 + Math.sin(i * 0.7) * 3.6, 1.45);
  fill(c, '#5a7cc0', part('M4 3Q-6 2-10 8-2 11 5 7Z', { y: swish(t) * 0.8 }));
  eye(c, 14, -5, 5.6, '#d9ffe9', 0.5, 0.26);
  strokes(c, coal, 3.6, 'M13-16Q20-31 33-26');
  strokes(c, '#5a7cc0', 1.8, 'M13-16Q20-31 33-26');
  oval(c, coal, 34, -24, 5.6);
  oval(c, '#fff8b0', 34, -24, 4.4);
};
const pike: Pose = (c, t) => {
  // The snout is the business end, so it leads: the body trails behind the bite.
  const body = part('M44 1Q36-4 26-6.6 12-14-10-15-42-15-68-4.4V4.6Q-40 13.6-10 13.6 12 13 26 8.4 36 6 44 1Z'),
    tail = part('M4 0Q-3-4-20-16-14-5-14 0-14 5-20 16-3 4 4 0Z', { x: -67, sx: beat(t), turn: swish(t) * 0.09 }),
    fins = part('M-36-13Q-44-28-60-27-54-18-55-8ZM-38 12Q-46 24-59 24-54 16-55 7ZM-2 13Q-10 24-20 23-16 17-14 12.6Z');
  rim(c, pale, [body, tail, fins]);
  fill(c, '#b9562f', tail, fins);
  for (const [x, y, u, v] of [[-42, -14, -53, -24], [-48, -11, -56, -20], [-43, 13, -53, 21]]) limb(c, '#7c3423', x, y, (x + u) / 2, (y + v) / 2, u, v, 1.8, 0.5);
  fill(c, '#7da04c', body);
  inside(c, body, () => {
    fill(c, '#3e6b41', part('M-72-20H48V-2Q8-8-72-2Z'));
    fill(c, '#f4e7b2', part('M-72 20H48V4Q0 9-72 4Z'));
    for (let i = 0; i < 15; i++) oval(c, '#e8e39a', 10 - i * 5.4, -6.6 + ((i * 5) % 11), 2.7, 1.5);
  });
  strokes(c, '#2a4a2e', 1.8, 'M15-9Q9 0 15 9');
  // A duck's bill full of teeth.
  strokes(c, coal, 1.8, 'M43.4 2Q34 3.8 23 4.8');
  for (let i = 0; i < 5; i++) poly(c, '#fffbe4', 40 - i * 3.8, 2.4 + i * 0.4, 38.4 - i * 3.8, 6 + i * 0.4, 36.8 - i * 3.8, 2.8 + i * 0.4);
  fill(c, '#5c8445', part('M10 4Q0 3-6 9 2 12 11 8Z', { y: swish(t) * 0.8 }));
  poly(c, '#2a4a2e', 16, -9.4, 28, -6.6, 27, -4.6, 17, -6.4);
  eye(c, 21.4, -3.4, 3.4, '#ffd23f', 0.5);
};
const koi: Pose = (c, t) => {
  const s = swish(t),
    body = part('M28 2Q25-7 13-11.6 0-16-13-11-22-7-28-2.6V3Q-20 9-10 12.6 4 16 15 11.6 25 8 28 2Z'),
    tail = part('M4 0Q-6-6-24-15-19-6-22-1-26 2-18 4-22 10-19 17-5 7 4 0Z', { x: -27, sx: beat(t), turn: s * 0.17 }),
    top = part('M10-11Q3-22-13-21-7-16-13-10Z'),
    veils = part('M9 10Q2 22-11 24-6 17-3 11ZM-12 11Q-18 20-28 20-23 14-21 8Z', { turn: s * 0.04 });
  rim(c, '#ffe9a8d0', [body, tail, top, veils]);
  fill(c, '#ffd9b4', tail, veils);
  fill(c, '#ff7a3d', top);
  c.strokeStyle = '#f0925a';
  for (const y of [-9, -3, 3, 9]) limb(c, '#f0925a', -27, 0, -36, y * 0.7, -45, y * 1.25, 1.3, 0.4);
  fill(c, '#fff6e2', body);
  inside(c, body, () => {
    fill(c, '#f04e23', part('M24-16Q26-5 18-2 11 0 10-6 4-12 8-18ZM2-18Q6-4-3-1-13 1-14-6-17-12-12-18ZM-17-12Q-16-1-21 1-27 1-30-4V-14ZM-2 16Q2 7 9 9 12 14 8 18Z'));
    fill(c, '#1c3036', part('M4-14Q8-9 4-7 0-9 1-14ZM-18 6Q-13 4-13 8-16 11-19 9Z'));
    c.strokeStyle = '#e9b98a66';
    c.lineWidth = 1;
    for (let i = 0; i < 6; i++) c.beginPath(), c.arc(4 - i * 6, 4, 5, -1, 1), c.stroke();
  });
  strokes(c, '#d98d5c', 1.6, 'M14-9Q10 1 14 9');
  fill(c, '#ffd9b4', part('M9 4Q0 4-5 12 5 14 11 8Z', { y: s }));
  strokes(c, coal, 1.4, 'M28 3Q29 8 25 10M26 5Q25 9 21 10');
  eye(c, 20, -2.6, 3.3);
};
const oldtom: Pose = (c, t) => {
  const s = swish(t),
    body = part('M53 3Q56-12 41-22 22-37-8-36-48-33-84-11L-100-5V7L-84 14Q-46 31-4 34 31 35 47 21 54 13 53 3Z'),
    tail = part('M6 0Q-5-8-31-34-23-20-27-14-19-8-24-1-18 6-27 13-22 20-30 32-5 9 6 0Z', { x: -99, sx: beat(t), turn: s * 0.08 }),
    sail = part('M10-34Q6-54-13-64L-13-54-27-60-26-49-39-51-40-31Z'),
    hem = part('M-34 27L-40 42-48 32-55 40-60 29-70 34-76 15Z'),
    stub = part('M-62-22Q-70-34-82-33-80-24-78-14Z');
  // Whiskers behind the head first.
  const whisk = (x: number, y: number, ex: number, ey: number, w: number) => {
    limb(c, coal, x, y, (x + ex) / 2 + 9, (y + ey) / 2 + s * 7, ex + s * 6, ey, w + 2.4, 0.5);
    limb(c, '#8d8c57', x, y, (x + ex) / 2 + 9, (y + ey) / 2 + s * 7, ex + s * 6, ey, w, 0.3);
  };
  rim(c, '#ffdf8be0', [body, tail, sail, hem, stub], 3.6);
  fill(c, '#6d6a3e', tail, sail, hem, stub);
  for (const [x, y, u, v] of [[4, -36, -11, -58], [-10, -36, -25, -56], [-24, -34, -37, -48]]) limb(c, '#3d4428', x, y, (x + u) / 2, (y + v) / 2, u, v, 2.6, 0.5);
  for (const y of [-22, -9, 9, 21]) limb(c, '#3d4428', -100, y * 0.2, -112, y * 0.6, -124, y, 2.6, 0.4);
  fill(c, '#66693d', body);
  inside(c, body, () => {
    fill(c, '#434d30', part('M-104-40H60V-14Q10-28-104-3Z'));
    fill(c, '#ddcb94', part('M-104 40H60V17Q10 27-20 22-60 17-104 9Z'));
    for (let i = 0; i < 24; i++) oval(c, i % 3 ? '#39422acc' : '#8f8d52cc', 18 - ((i * 23) % 112), -22 + ((i * 11) % 34), 2.6 + (i % 4) * 1.4, 2 + (i % 3));
    // Moss along the back, and old battles.
    fill(c, '#7f9a45', part('M-60-34Q-56-20-50-27-44-18-38-28-31-20-26-31-18-24-14-36Z'));
    strokes(c, '#cdbf8c', 1.8, 'M-20-6-34 8M-14-3-29 13M-6 0-20 16');
  });
  for (const [x, y, r] of [[-46, -20, 3.6], [-53, -14, 2.6], [-41, -13, 2.2]]) {
    oval(c, '#2c3322', x, y, r + 1);
    oval(c, '#efe2bb', x, y, r);
    oval(c, '#6b5c43', x, y, r * 0.42);
  }
  strokes(c, '#2c3322', 2.6, 'M10-25Q0-2 9 25');
  fill(c, '#7c7a48', part('M8 12Q-10 8-26 20-14 29-6 27 6 25 12 18Z', { y: s * 1.5 }));
  strokes(c, '#3d4428', 1.6, 'M4 15Q-8 14-20 20M6 19Q-4 20-13 25');
  // One enormous, unimpressed mouth.
  fill(c, coal, part('M54 2Q46 12 34 13 24 14 17 19 20 11 32 7 45 4 54 2Z'));
  fill(c, '#e7d6a2', part('M52 9Q45 17 33 17 24 18 17 20 26 26 38 23 49 19 52 9Z'));
  // Souvenirs: a lure and a length of somebody else's line.
  strokes(c, '#fff3d3', 1.3, `M33 15Q22 34 ${4 + s * 4} 39 -12 44 ${-20 + s * 5} 54`);
  strokes(c, coal, 3.6, 'M40 13Q45 24 38 25');
  strokes(c, '#ffc94f', 1.9, 'M40 13Q45 24 38 25');
  fill(c, coal, part('M35 22H43.6V38Q39 42 35 38Z'));
  fill(c, '#ef4e2e', part('M36.4 23.4H42.2V30H36.4Z'));
  fill(c, cream, part('M36.4 30H42.2V37Q39 39.6 36.4 37Z'));
  whisk(48, 4, 86, -14, 4.4);
  whisk(44, 12, 76, 27, 4);
  whisk(24, 21, 40, 50, 3.4);
  eye(c, 30, -11, 5, '#e9f0cf', 0.4, 0.2);
  poly(c, '#2c3322', 20, -20.6, 39, -14.6, 38, -10.4, 21, -14);
  strokes(c, '#cdbf8c', 1.6, 'M36-22 27-3');
};

interface Cut {
  box: Box;
  pose: Pose;
  beat: number; // tail beats a second at an easy pace
  mouth: number; // how far the lips lead the fish's own position
}
export const cuts: Record<Species, Cut> = {
  minnow: { box: [-32, -18, 25, 15], pose: minnow, beat: 2.6, mouth: 18 },
  perch: { box: [-46, -32, 38, 29], pose: perch, beat: 1.7, mouth: 30 },
  darter: { box: [-54, -23, 42, 22], pose: darter, beat: 3.2, mouth: 35 },
  lanternfish: { box: [-41, -37, 44, 25], pose: lanternfish, beat: 1.4, mouth: 25 },
  pike: { box: [-96, -34, 50, 30], pose: pike, beat: 1.6, mouth: 42 },
  koi: { box: [-60, -28, 36, 31], pose: koi, beat: 1.1, mouth: 27 },
  oldtom: { box: [-142, -71, 98, 62], pose: oldtom, beat: 0.8, mouth: 50 },
};
export function fish(c: Brush, kind: Species, turn: number, haze = '') {
  const { box, pose } = cuts[kind];
  stamp(c, kind, box, 14, turn, pose, haze);
}
/** What a lantern does to dark water. */
export function lantern(c: Brush, x: number, y: number, t: number) {
  const s = 0.78 + 0.22 * Math.sin(t * 2.1 + x * 0.01);
  glow(c, x, y, 46 * s, '#e8ffa0' + veil(0.42 * s));
  glow(c, x, y, 15, '#fffbd0' + veil(0.8));
}
