// The pictures on choice cards, mailbox cards and in the finale. Your own driver wears the job.
import type { Piece } from '../types';
import { BROW, CREAM, drawHead, DRIVER_IDS, DRIVERS, drawWagon, EDGE, HEADS, picture, spoked } from './folk';
import { ICONS } from './icons';
import { type Brush, cut, glow, line, oval, poly, wash } from './ink';
import { building, bush, fence, flowers, hive, LANDMARKS, orchardTree, pumpkins } from './land';
import { blend, type Light, lightAt } from './seasons';

type Draw = (c: Brush, L: Light, piece: Piece) => void;
/** Draw at a point, scaled and turned. */
function put(c: Brush, x: number, y: number, size: number, draw: () => void, turn = 0) {
  c.save();
  c.translate(x, y);
  if (turn) c.rotate(turn);
  c.scale(size, size);
  draw();
  c.restore();
}
/** Someone who is not the player: a visitor, a rival, a neighbor. */
const friend = (piece: Piece) => DRIVER_IDS[(DRIVER_IDS.indexOf(piece) + 3) % DRIVER_IDS.length];

function backdrop(c: Brush, w: number, h: number, s: number, ground = 0.7) {
  const L = lightAt(s);
  const y = h * ground;
  c.fillStyle = wash(c, 0, y, ...L.sky.slice(s > 1.5 ? 0 : 1));
  c.fillRect(0, 0, w, h);
  oval(c, `${L.halo}66`, w * 0.8, y * 0.42, h * 0.25);
  oval(c, L.sun, w * 0.8, y * 0.42, h * 0.145);
  c.fillStyle = blend(L.mid, L.fog, 0.3);
  c.beginPath();
  c.moveTo(0, y);
  c.quadraticCurveTo(w * 0.22, y - h * 0.28, w * 0.5, y - h * 0.08);
  c.quadraticCurveTo(w * 0.78, y - h * 0.26, w, y - h * 0.06);
  c.lineTo(w, y + 2);
  c.lineTo(0, y + 2);
  c.fill();
  c.fillStyle = L.ground;
  c.fillRect(0, y, w, h - y);
  oval(c, L.pale, w * 0.3, y + h * 0.06, w * 0.5, h * 0.05);
  return L;
}

// ---------- careers ----------
interface Job {
  hat(c: Brush): void; // drawn from the brow up
  prop(c: Brush): void; // beside the driver, about 60 units wide
  front?(c: Brush): void; // in place of the plain apron
}
const loaf = (c: Brush, x: number, y: number) => {
  oval(c, EDGE, x, y, 15, 10);
  oval(c, '#d98b3c', x, y, 12.6, 7.8);
  line(c, '#ffd98a', 2.4, x - 6, y - 3, x - 3, y + 3);
  line(c, '#ffd98a', 2.4, x + 1, y - 4, x + 4, y + 3);
};
const bee = (c: Brush, x: number, y: number) => {
  oval(c, '#ffffffcc', x - 1, y - 5, 4, 5);
  oval(c, EDGE, x, y, 6.4, 4.8);
  oval(c, '#ffc53d', x, y, 4.8, 3.4);
  line(c, EDGE, 1.8, x - 1, y - 3, x - 1, y + 3);
};
const JOBS: Record<string, Job> = {
  Baker: {
    hat(c) {
      cut(c, CREAM, 'M-12 1V-9Q-21-14-14-21-9-27-2-23 6-29 13-22 21-16 13-9V1Q0-3-12 1Z', EDGE, 1.9);
      cut(c, null, 'M-11-5Q1-8 12-5', '#d9cba8', 1.6);
    },
    prop(c) {
      for (const [x, y] of [
        [-14, 0],
        [12, 0],
        [-1, -11],
      ])
        loaf(c, x, y);
    },
  },
  Beekeeper: {
    hat(c) {
      cut(c, '#fffaec4d', 'M-23 1Q-27 24-19 33H22Q30 24 25 1Z', EDGE, 1.6);
      cut(c, null, 'M-14 3V32M-4 4V32M6 4V32M16 3V32M-24 12H27M-22 22H25', '#2a1c2c30', 0.8);
      cut(c, '#f1d27c', 'M-28 2Q0-9 31 2 14 8 1 7-14 8-28 2Z', EDGE, 1.9);
      cut(c, '#ffe59b', 'M-11 0Q-12-14 1-14 14-14 13 0 1 4-11 0Z', EDGE, 1.9);
      cut(c, '#8a5a33', 'M-11.500-4Q1-0.500 13.500-4V0Q1 4-11.500 0Z');
    },
    prop(c) {
      put(c, -2, 22, 0.98, () => hive(c, lightAt(1)));
      bee(c, 27, -30);
      bee(c, 8, -44);
      bee(c, 30, -6);
    },
  },
  Carpenter: {
    hat(c) {
      cut(c, '#ffc53d', 'M-14 1Q-14-15 1-15 15-15 15 1Z', EDGE, 1.9);
      cut(c, '#ffdf85', 'M-4 0V-14H6V0Z');
      cut(c, '#ffc53d', 'M-17 3Q0-3 22 3L20-1H-15Z', EDGE, 1.9);
    },
    prop(c) {
      cut(c, '#d49a5a', 'M-30-2H30V6H-30Z', EDGE, 2.4);
      put(c, 0, -12, 0.8, () => ICONS.tools(c));
    },
  },
  'Mail carrier': {
    hat(c) {
      cut(c, '#2f62a8', 'M-14 1V-6Q-19-17 0-18 20-17 15-6V1Q0-3-14 1Z', EDGE, 1.9);
      cut(c, '#1c3f74', 'M3 0Q17-3 26 5 14 7 3 4Z', EDGE, 1.8);
      cut(c, CREAM, 'M-5-13H8V-5H-5Z', EDGE, 1.3);
      cut(c, null, 'M-5-13 1.500-8.500 8-13', '#c93d2e', 1.6);
    },
    prop(c) {
      put(c, -10, -18, 0.62, () => ICONS.letter(c), -0.22);
      put(c, 11, -21, 0.62, () => ICONS.letter(c), 0.2);
      cut(c, null, 'M-24-8Q-28-44 0-44 28-44 24-8', EDGE, 5);
      cut(c, null, 'M-24-8Q-28-44 0-44 28-44 24-8', '#a9692c', 2.2);
      cut(c, '#8a4a2c', 'M-27-10H27V20Q0 28-27 20Z', EDGE, 2.6);
      cut(c, '#b06a3c', 'M-27-10H27L21 6Q0 12-21 6Z', EDGE, 2.2);
      oval(c, EDGE, 0, 8, 5);
      oval(c, '#ffc45e', 0, 8, 3.2);
    },
  },
  Fiddler: {
    hat(c) {
      cut(c, '#c93d2e', 'M7-9Q11-29 29-34 30-18 11-5Z', EDGE, 1.7);
      cut(c, null, 'M10-9 25-29', '#ffb3a0', 1.5);
      cut(c, '#3f7a3a', 'M-13 1Q-14-13 2-18 14-15 14 1Z', EDGE, 1.9);
      cut(c, '#2f5f2c', 'M-22 0Q-8 4 1 3 15 3 24-4 20 8 1 8-16 8-22 0Z', EDGE, 1.9);
      cut(c, '#ffc45e', 'M-13-4Q0 0 14-4V0Q0 4-13 0Z');
    },
    prop(c) {
      put(
        c,
        -4,
        0,
        1,
        () => {
          cut(c, '#5b3324', 'M-3.500-16H3.500V-44H-3.500Z', EDGE, 2);
          oval(c, EDGE, 0, -46, 6);
          oval(c, '#8a4a2c', 0, -46, 4);
          cut(
            c,
            '#c4692c',
            'M0 24Q-17 24-17 11-17 4-11 1-16-3-16-10-16-20 0-20 16-20 16-10 16-3 11 1 17 4 17 11 17 24 0 24Z',
            EDGE,
            2.6,
          );
          cut(c, '#e08a45', 'M-3 20Q-13 20-13 11-13 5-8 2-12-3-12-9-11-16-3-17Z');
          cut(c, null, 'M-7-2Q-10 4-6 9M7-2Q10 4 6 9', EDGE, 2);
          cut(c, null, 'M-1.500-40V15M1.500-40V15', CREAM, 0.9);
          cut(c, EDGE, 'M-6 12H6V16H-6Z');
        },
        0.42,
      );
      line(c, EDGE, 5, -28, 20, 30, -24);
      line(c, '#e8b468', 2.4, -28, 20, 30, -24);
      line(c, CREAM, 1.4, -26, 23, 32, -21);
    },
  },
  Shopkeeper: {
    hat(c) {
      cut(c, '#ffe59b', 'M-11-1V-14Q1-17 13-14V-1Z', EDGE, 1.9);
      cut(c, '#c32f22', 'M-11.500-8Q1-5 13.500-8V-2Q1 1-11.500-2Z');
      cut(c, '#ffd876', 'M-21 1Q1-6 23 1 12 5 1 4-10 5-21 1Z', EDGE, 1.9);
    },
    prop(c) {
      put(c, 0, 0, 1.12, () => ICONS.stall(c));
      for (const [x, ink] of [
        [-16, '#d8362a'],
        [-6, '#ffa83c'],
        [5, '#8fc650'],
        [15, '#d8362a'],
      ] as const) {
        oval(c, EDGE, x, 1, 5.6);
        oval(c, ink, x, 1, 4);
      }
    },
    front(c) {
      cut(c, CREAM, 'M-9 13Q0 19 10 13V40H-9Z', EDGE, 1.4);
      cut(c, null, 'M-5 17V40M1 18V40M7 16V40', '#2f8a5c', 2.2);
    },
  },
  Teacher: {
    hat(c) {
      cut(c, '#2c3b52', 'M-11-1V-9H13V-1Q1 4-11-1Z', EDGE, 1.8);
      cut(c, '#3e5273', 'M-22-10 1-19 24-10 1-2Z', EDGE, 1.8);
      cut(c, null, 'M1-10 19-6V4', '#ffc45e', 2.2);
      oval(c, '#ffc45e', 19, 6, 2.8, 4);
    },
    prop(c) {
      cut(c, '#2f6a5c', 'M-30-34H30V2H-30Z', '#c98a4a', 4.5);
      cut(c, null, 'M-20-22H4M-20-13H12M8-22 16-28 20-20', CREAM, 2.6);
      line(c, EDGE, 4, -20, 4, -26, 16);
      line(c, EDGE, 4, 20, 4, 26, 16);
    },
  },
  Vet: {
    hat(c) {
      cut(c, '#7ccdc2', 'M-13 1Q-16-14 1-15 17-14 15 1Q1-3-13 1Z', EDGE, 1.9);
      cut(c, CREAM, 'M-14.500 0Q1-4 16.500 0V4Q1 0-14.500 4Z', EDGE, 1.5);
      cut(c, '#c93d2e', 'M-1-12H3V-9H6V-6H3V-3H-1V-6H-4V-9H-1Z');
    },
    prop(c) {
      cut(c, '#8a4a2c', 'M-13-23Q-26-25-25-7-19-3-13-9ZM15-23Q28-25 27-7 21-3 15-9Z', EDGE, 2.2);
      cut(c, '#d9a066', 'M-17-9Q-17-30 1-30 19-30 19-9 18 7 1 7-16 7-17-9Z', EDGE, 2.4);
      cut(c, CREAM, 'M-3-29Q1-31 5-29L6-9Q14-6 10 2 1 8-8 2-12-6-4-9Z');
      oval(c, EDGE, -7, -13, 2.5, 3);
      oval(c, EDGE, 9, -13, 2.5, 3);
      oval(c, EDGE, 1, -6, 3.8, 2.8);
      cut(c, null, 'M1-3V0M-4 0Q-1 3 1 0 3 3 6 0', EDGE, 1.7);
      cut(c, '#d99b44', 'M-29 4H31L24 24H-22Z', EDGE, 2.6);
      cut(c, null, 'M-26 11H28M-24 18H26M-14 5V23M1 5V23M16 5V23', '#9c6226', 2);
    },
  },
  Doctor: {
    hat(c) {
      cut(c, null, 'M-15 0Q0-7 16 0', EDGE, 6);
      cut(c, null, 'M-15 0Q0-7 16 0', CREAM, 3);
      oval(c, EDGE, 6, -7, 8);
      oval(c, '#dfe9ec', 6, -7, 6);
      oval(c, '#7fa6ad', 6, -7, 2.2);
    },
    prop(c) {
      cut(c, '#8a4a2c', 'M-22-22H22V8H-22Z', EDGE, 2.6);
      cut(c, null, 'M-8-23V-29H8V-23', EDGE, 3.5);
      cut(c, CREAM, 'M-9-10H-3V-16H3V-10H9V-4H3V2H-3V-4H-9Z', EDGE, 1.5);
    },
    front(c) {
      cut(c, null, 'M-8 12Q-8 24 1 25 9 24 9 12M1 25V31', '#dfe9ec', 2.6);
      oval(c, '#ffc45e', 1, 32, 3.4);
    },
  },
  Engineer: {
    hat(c) {
      cut(c, null, 'M-16 0Q0-8 18-1', EDGE, 6.5);
      cut(c, null, 'M-16 0Q0-8 18-1', '#8a4a2c', 3.4);
      for (const x of [-4, 10]) {
        oval(c, EDGE, x, -6, 7.8);
        oval(c, '#ffc45e', x, -6, 6.2);
        oval(c, '#7fcfe0', x, -6, 4.4);
        oval(c, '#ffffff', x - 1.4, -7.6, 1.3);
      }
    },
    prop(c) {
      cut(c, '#2f62a8', 'M-31-32H31V10H-31Z', EDGE, 2.6);
      cut(c, null, 'M-24-2H24M-24-2Q-12-26 0-2M0-2Q12-26 24-2M-12-14V-2M12-14V-2M-24 3H24', '#dff0ff', 2);
      cut(c, null, 'M-24-26H-8M-24-21H-14', '#dff0ff', 1.8);
      cut(c, CREAM, 'M-35-35H-28V13H-35ZM28-35H35V13H28Z', EDGE, 2.2);
    },
  },
  Judge: {
    hat(c) {
      const curls: [number, number, number][] = [
        [-15, 25, 6],
        [-17, 14, 6.6],
        [-16, 3, 7],
        [-11, -7, 7.4],
        [-1, -11, 8],
        [10, -9, 7.4],
        [17, -2, 6],
      ];
      for (const [x, y, r] of curls) oval(c, EDGE, x, y, r + 1.7);
      for (const [x, y, r] of curls) oval(c, '#f4efe2', x, y, r);
      for (const [x, y, r] of curls) cut(c, null, `M${x - r * 0.4} ${y}Q${x} ${y - r * 0.7} ${x + r * 0.4} ${y}`, '#b9ae98', 1.4);
    },
    prop(c) {
      cut(c, '#6e4429', 'M-24 12H24V21H-24Z', EDGE, 2.4);
      put(
        c,
        0,
        -6,
        1,
        () => {
          cut(c, '#c98a4a', 'M-3-2H3V38H-3Z', EDGE, 2.2);
          cut(c, '#8a4a2c', 'M-19-16H19V4H-19Z', EDGE, 2.6);
          cut(c, '#ffc45e', 'M-13-16H-9V4H-13ZM9-16H13V4H9Z', EDGE, 1.2);
        },
        -0.95,
      );
    },
    front(c) {
      cut(c, CREAM, 'M-5 13H7L10 27 1 22-8 27Z', EDGE, 1.4);
    },
  },
  Stargazer: {
    hat(c) {
      cut(c, '#27407e', 'M-16 2Q-27-9-10-15 8-23 20-11 26-2 15 2 0-4-16 2Z', EDGE, 1.9);
      cut(c, '#3d5cab', 'M-15-6Q-6-15 8-14 0-9-12-3Z');
      cut(c, '#ffc45e', 'M9-14 11-9 16-8.500 12.500-5 13.500 0 9-2.500 4.500 0 5.500-5 2-8.500 7-9Z', EDGE, 1.3);
    },
    prop(c) {
      for (const [x, y] of [
        [-18, 22],
        [18, 22],
        [2, 24],
      ])
        line(c, EDGE, 5, 0, -14, x, y);
      put(
        c,
        0,
        -20,
        1,
        () => {
          cut(c, '#b3722e', 'M-30-6H2V6H-30Z', EDGE, 2.6);
          cut(c, '#e0a04a', 'M0-9H30V9H0Z', EDGE, 2.6);
          cut(c, '#ffd98a', 'M28-11H36V11H28Z', EDGE, 2.4);
          cut(c, null, 'M4-4H26', '#ffd98a', 3);
        },
        -0.62,
      );
    },
  },
};
/** Head and shoulders, at 1.34 units to a hundredth of the picture's height. */
function worker(c: Brush, kind: Piece, job: Job) {
  const [x, y, z] = BROW[kind];
  cut(c, DRIVERS[kind].own, 'M-17 40Q-18 11 0 9 18 11 18 40Z', EDGE, 2);
  if (job.front) job.front(c);
  else cut(c, CREAM, 'M-8 13Q0 19 9 13V40H-8Z', EDGE, 1.4);
  HEADS[kind](c);
  c.translate(x, y);
  c.scale(z, z);
  job.hat(c);
}
export function jobPicture(kind: Piece, name: string, season: number, w: number, h: number) {
  const job = JOBS[name];
  return picture(w, h, (c) => {
    backdrop(c, w, h, name === 'Stargazer' ? 3 : season, 0.72);
    const m = h / 100;
    put(c, w * 0.72, h * 0.8, m * 0.94, () => job.prop(c));
    put(c, w * 0.34, h * 0.56, m * 1.34, () => worker(c, kind, job));
  });
}

// ---------- houses ----------
const HOMES: Record<string, (c: Brush, L: Light) => void> = {
  'Tent by the Creek'(c, L) {
    const e = L.t(EDGE);
    cut(c, L.water, 'M-140 8Q-84-6-40 6 8 16 58 4 104-6 142 6V26H-140Z');
    cut(c, null, 'M-110 10Q-96 6-84 10M8 14Q24 10 38 13M86 7Q100 4 112 8', L.foam, 2.4);
    cut(c, L.t('#e6cfa0'), 'M6-104 92-88 112-4H70Z', e, 2.8);
    cut(c, L.t('#fff1d2'), 'M-66-4 6-104 74-4Z', e, 2.8);
    cut(c, L.t('#c93d2e'), 'M-66-4 6-104-26-4ZM74-4 6-104 38-4ZM52-95 72-91 96-4H84Z');
    cut(c, L.lamp > 0.2 ? '#ffd968' : L.t('#4b2f2c'), 'M-12-4 6-66 26-4Z', e, 2.4);
    line(c, e, 4, 6, -100, 6, -122);
    cut(c, L.t('#ffc45e'), 'M6-122 34-114 6-106Z', e, 2);
    line(c, e, 2, -66, -4, -84, 2);
    line(c, e, 2, 112, -4, 126, 0);
    for (const [x, turn] of [
      [-96, 0.35],
      [-96, -0.35],
    ])
      put(c, x, 0, 1, () => cut(c, L.t('#8a5a33'), 'M-16-4H16V3H-16Z', e, 1.8), turn);
    cut(c, '#f0862b', 'M-108-6Q-112-24-98-40-94-28-88-26-84-14-88-6Z', e, 1.8);
    cut(c, '#ffd968', 'M-102-6Q-102-18-96-24-91-14-93-6Z');
  },
  'Old Railway Car'(c, L) {
    const e = L.t(EDGE);
    const glass = L.lamp > 0.2 ? '#ffd968' : L.t('#3d5f70');
    line(c, L.t('#8a6a4a'), 6, -122, 2, 122, 2);
    line(c, e, 3, -122, -2, 122, -2);
    cut(c, L.t('#4a4653'), 'M58-112H70V-132H58ZM54-132H74V-138H54Z', e, 2);
    for (const x of [-74, -46, 46, 74]) spoked(c, x, -15, 13, 0.3, L.t('#8d8578'));
    cut(c, L.t('#a8321f'), 'M-104-24V-92H104V-24Z', e, 2.8);
    cut(c, L.t('#33504f'), 'M-112-90Q-104-114-74-116H74Q104-114 112-90Z', e, 2.8);
    cut(c, L.t('#ffc45e'), 'M-104-40H104V-35H-104ZM-104-86H104V-82H-104Z');
    for (const x of [-84, -56, 28, 56, 84]) cut(c, glass, `M${x - 9}-76H${x + 9}V-48H${x - 9}Z`, e, 2.6);
    cut(c, L.t('#fff1d2'), 'M-32-78H2V-24H-32Z', e, 2.6);
    cut(c, glass, 'M-26-72H-4V-52H-26Z', e, 2);
    oval(c, L.t('#ffc45e'), -5, -44, 2.6);
    cut(c, L.t('#8a5a33'), 'M-38-22H8V-16H-38ZM-44-12H14V-6H-44Z', e, 1.8);
    for (const x of [28, 56, 84]) {
      cut(c, L.t('#6e4429'), `M${x - 11}-48H${x + 11}V-42H${x - 11}Z`, e, 1.6);
      for (const d of [-7, 0, 7]) oval(c, L.t(d ? '#ff9ec0' : '#ffd24e'), x + d, -51, 4.4);
    }
  },
  Houseboat(c, L) {
    const e = L.t(EDGE);
    const glass = L.lamp > 0.2 ? '#ffd968' : L.t('#3d5f70');
    c.fillStyle = L.water;
    c.fillRect(-190, -22, 380, 60);
    line(c, e, 4, 80, -60, 80, -122);
    cut(c, L.t('#ffc45e'), 'M80-122 112-113 80-103Z', e, 2);
    cut(c, L.t('#4a4653'), 'M-54-92V-116H-40V-92Z', e, 2.2);
    cut(c, L.t('#fff1d2'), 'M-70-22V-74H60V-22Z', e, 2.8);
    cut(c, L.t('#c93d2e'), 'M-82-72H72L62-92H-72Z', e, 2.8);
    for (const x of [-48, -18]) {
      oval(c, e, x, -50, 12);
      oval(c, glass, x, -50, 9);
    }
    cut(c, L.t('#2f6a5c'), 'M8-66H30V-22H8Z', e, 2.4);
    cut(c, glass, 'M38-62H54V-42H38Z', e, 2.2);
    line(c, e, 3, 60, -44, 104, -44);
    for (const x of [74, 90, 104]) line(c, e, 3, x, -44, x, -24);
    cut(c, L.t('#34519f'), 'M-106-26H114Q108 4 80 6H-80Q-102 4-106-26Z', e, 2.8);
    cut(c, L.t(CREAM), 'M-103-17H110L108-11H-101Z');
    oval(c, e, 92, -16, 10);
    oval(c, L.t('#ff8a5c'), 92, -16, 8);
    oval(c, L.t('#34519f'), 92, -16, 3.6);
    cut(c, L.water, 'M-190 4Q-160-3-130 4-100 11-70 4-40-3-10 4 20 11 50 4 80-3 110 4 140 11 190 3V40H-190Z');
    cut(c, null, 'M-150 5Q-134-1-118 5M-58 6Q-42 0-26 6M34 8Q50 2 66 8M118 5Q132 0 146 5', L.foam, 2.6);
  },
  'Thatched Cottage'(c, L) {
    building(c, L, { a: 66, b: 84, h: 46, r: 56, wall: '#fff1d2', roof: '#d9a441', side: 2, chimney: true });
  },
  Treehouse(c, L) {
    cut(c, L.trunk, 'M-16 0Q-9-40-14-74L-46-104-38-112-8-88H8L40-116 48-108 16-74Q10-36 20 0Z');
    put(c, 0, -72, 0.8, () => building(c, L, { a: 56, b: 54, h: 46, r: 38, wall: '#e2a45e', roof: '#7c2d2a', side: 1 }));
    line(c, L.t(EDGE), 9, -56, -70, 56, -70);
    line(c, L.t('#c98a4a'), 5, -54, -70, 54, -70);
    const rung = L.t('#6e4429');
    for (let i = 0; i < 6; i++) line(c, rung, 3.5, 24, -8 - i * 11, 40, -8 - i * 11);
    line(c, rung, 3.5, 24, 0, 24, -68);
    line(c, rung, 3.5, 40, 0, 40, -68);
    cut(
      c,
      L.leafM,
      'M-74-104Q-84-124-64-134-58-156-34-150-24-126-44-118-50-100-74-104ZM40-132Q48-154 68-144 88-134 76-114 60-100 46-112 36-120 40-132Z',
    );
    cut(c, L.leafL, 'M-68-120Q-64-138-48-142-44-130-56-124ZM50-132Q60-142 70-134 66-124 56-124Z');
  },
  Windmill(c, L) {
    put(c, 2, 0, 0.78, () => LANDMARKS.mill(c, L, 1.6));
    put(c, 62, 4, 0.7, () => fence(c, L));
    put(c, 92, 8, 0.7, () => flowers(c, L, 5));
  },
  'Brick Farmhouse'(c, L) {
    building(c, L, { a: 76, b: 106, h: 74, r: 46, wall: '#c9583f', roof: '#4a4653', side: 3, chimney: true });
  },
  'Hilltop Manor'(c, L) {
    const e = L.t(EDGE);
    const wall = L.t('#f3e3c2');
    const glass = L.lamp > 0.2 ? '#ffd968' : L.t('#3d5f70');
    oval(c, L.dark, 0, 6, 142, 40);
    oval(c, L.pale, -6, 10, 134, 38);
    cut(c, L.t('#e6cfa0'), 'M-10-18H14L30 30H-26Z');
    put(c, 6, -20, 0.77, () => {
      building(c, L, { a: 62, b: 148, h: 72, r: 42, wall: '#f3e3c2', roof: '#3d5f70', side: 4, chimney: true });
      cut(c, wall, 'M-128 0V-104H-92V0Z', e, 2.6);
      cut(c, L.t('#3d5f70'), 'M-136-102-110-150-84-102Z', e, 2.8);
      line(c, e, 2.6, -110, -148, -110, -164);
      cut(c, L.t('#c93d2e'), 'M-110-164-92-158-110-152Z', e, 1.6);
      cut(c, glass, 'M-117-90H-103V-68H-117ZM-117-54H-103V-32H-117Z', e, 2.2);
    });
    put(c, -92, 4, 0.62, () => bush(c, L));
    put(c, 104, 2, 0.62, () => bush(c, L));
  },
};
export function housePicture(name: string, season: number, w: number, h: number) {
  return picture(w, h, (c) => {
    const L = backdrop(c, w, h, season, 0.76);
    const m = h / 172;
    c.translate(w * 0.5, h * 0.9);
    c.scale(m, m);
    HOMES[name](c, L);
    if (name !== 'Houseboat' && name !== 'Tent by the Creek') put(c, (-w * 0.4) / m, 4, 0.8, () => flowers(c, L, 3));
  });
}

// ---------- mailbox cards, in the deck's order ----------
const bunting = (c: Brush, y = -96) => {
  c.strokeStyle = EDGE;
  c.lineWidth = 1.8;
  c.beginPath();
  c.moveTo(-190, y - 14);
  c.quadraticCurveTo(0, y + 34, 190, y - 14);
  c.stroke();
  for (let i = 0; i < 19; i++) {
    const x = -180 + i * 20;
    const top = y + 10 - 24 * (x / 190) ** 2;
    poly(c, ['#c93d2e', '#fff6e4', '#ffc45e'][i % 3], x - 7, top, x + 7, top, x, top + 14);
  }
};
const plank = (c: Brush, half = 66) => cut(c, '#8a5a33', `M${-half} 0H${half}V-9H${-half}Z`, EDGE, 2.4);
const coin = (c: Brush, x: number, y: number, r = 12) => {
  oval(c, EDGE, x, y, r, r * 0.55);
  oval(c, '#ffc53d', x, y, r - 2.2, r * 0.55 - 1.8);
  oval(c, '#ffe59b', x - r * 0.15, y - 1, r * 0.4, r * 0.18);
};
const apple = (c: Brush, x: number, y: number, r = 13) => {
  oval(c, EDGE, x, y, r + 2, r + 1);
  oval(c, '#d8362a', x, y, r, r - 1);
  oval(c, '#ff8a7a', x - r * 0.35, y - r * 0.35, r * 0.28, r * 0.38);
  line(c, EDGE, 3, x, y - r + 1, x + 3, y - r - 6);
  cut(c, '#6fae3f', `M${x + 3} ${y - r - 3}q9-9 15-2-6 7-15 2Z`, EDGE, 1.4);
};
const jar = (c: Brush, fill: string) => {
  cut(c, '#e8f5ee', 'M-36-2Q-42-6-42-16V-62Q-42-74-30-78H30Q42-74 42-62V-16Q42-6 36-2Z', EDGE, 2.8);
  cut(c, fill, 'M-32-6Q-37-9-37-18V-58H37V-18Q37-9 32-6Z');
  cut(c, null, 'M-30-66V-16', '#ffffffcc', 4);
};
const boot = (c: Brush, x: number, ink: string) =>
  put(c, x, 0, 1, () => {
    cut(c, ink, 'M-10-44H8V-20Q22-18 24-8V-3H-10Z', EDGE, 2.4);
    cut(c, EDGE, 'M-11-4H25V1H-11Z');
    cut(c, CREAM, 'M-12-49H10V-41H-12Z', EDGE, 2);
    cut(c, null, 'M0-34H8M0-27H9', CREAM, 2);
  });
const pie = (c: Brush, x: number, y: number, ink: string) =>
  put(c, x, y, 1, () => {
    cut(c, null, 'M-14-34Q-20-42-13-50M2-36Q-4-44 3-52M18-34Q12-42 19-50', '#ffffffaa', 3);
    cut(c, '#c9d3d6', 'M-42-10H42L34 4H-34Z', EDGE, 2.4);
    cut(c, '#e0a04a', 'M-44-10Q-42-32 0-32 42-32 44-10 22-4 0-6-22-4-44-10Z', EDGE, 2.4);
    cut(c, ink, 'M-24-16-14-25-6-17ZM-4-15 5-26 13-16ZM16-15 23-23 31-14Z', EDGE, 1.4);
  });
/** size: smaller for tall drawings, so nothing loses its top. */
interface Sheet {
  season: number;
  draw: Draw;
  trees: boolean;
  size: number;
}
const fair = (season: number, draw: Draw, trees = true, size = 1): Sheet => ({ season, draw, trees, size });
const CARD_ART: Sheet[] = [
  fair(2, (c) => {
    bunting(c);
    plank(c);
    oval(c, EDGE, 0, -44, 57, 39);
    for (const [x, r, ink] of [
      [-34, 22, '#c4541a'],
      [34, 22, '#c4541a'],
      [-18, 25, '#e56a1e'],
      [18, 25, '#e56a1e'],
      [0, 24, '#f98a30'],
    ] as const)
      oval(c, ink, x, -44, r, 36);
    oval(c, '#ffb052', -10, -56, 8, 18);
    cut(c, '#4e7a2e', 'M-6-80Q-8-96 8-100L12-92Q6-88 7-79Z', EDGE, 2.2);
    cut(c, '#6fae3f', 'M8-84Q24-100 40-88 30-76 12-80Z', EDGE, 2);
    rosette(c, 40, -30, '1st');
  }),
  fair(
    1,
    (c) => {
      cut(c, '#8a5a33', 'M-190-70H190V-58H-190ZM-190-44H190V-32H-190Z', EDGE, 2.4);
      jar(c, '#e8f5ee');
      for (const [x, y] of [
        [-20, -10],
        [4, -9],
        [24, -11],
        [-10, -20],
        [14, -21],
        [-24, -28],
        [2, -31],
        [24, -33],
        [-12, -41],
        [12, -44],
      ])
        coin(c, x, y);
      cut(c, '#6d6470', 'M-34-90H34V-76H-34Z', EDGE, 2.4);
      for (const [x, y] of [
        [-70, -4],
        [-60, -11],
        [66, -4],
        [86, -5],
        [74, -12],
      ])
        coin(c, x, y);
    },
    false,
  ),
  fair(2, (c) => {
    plank(c, 84);
    put(c, 0, -8, 1, () => {
      jar(c, '#8a3a1c');
      cut(c, CREAM, 'M-28-50H28V-20H-28Z', EDGE, 2);
      apple(c, 0, -34, 9);
      cut(c, '#c93d2e', 'M-46-76Q-40-94 0-94 40-94 46-76L36-70 24-76 12-70 0-76-12-70-24-76-36-70Z', EDGE, 2.4);
      cut(c, null, 'M-34-80Q0-72 34-80', '#ffc45e', 3.4);
    });
    apple(c, -66, -22);
    apple(c, 64, -22);
    apple(c, 88, -21, 11);
  }),
  fair(
    1,
    (c) => {
      line(c, EDGE, 7, 0, -112, -44, 2);
      line(c, EDGE, 7, 0, -112, 44, 2);
      cut(c, '#ffc45e', 'M-64-104H64V-22H-64Z', EDGE, 2.8);
      cut(c, '#9ed8ce', 'M-55-95H55V-31H-55Z', EDGE, 2);
      cut(c, '#8fc650', 'M-54-48Q0-58 54-46V-32H-54Z');
      for (const x of [-22, -12, 10, 20]) line(c, EDGE, 4.6, x, -48, x, -37);
      cut(c, '#fffaec', 'M-30-72Q-30-80-20-80H22Q30-80 29-68V-54Q28-46 20-46H-22Q-30-46-30-56Z', EDGE, 2.2);
      cut(c, '#4b3a40', 'M-16-80Q-18-66-6-66 6-68 4-80ZM12-58Q22-64 28-58 28-48 20-47 10-48 12-58Z');
      cut(c, '#4b3a40', 'M20-84Q12-90 14-80 18-76 24-79ZM42-84Q50-90 48-80 44-76 38-79Z', EDGE, 1.8);
      cut(c, '#fffaec', 'M22-88Q31-93 40-88L39-72Q31-64 23-72Z', EDGE, 2.2);
      oval(c, EDGE, 31, -70, 10.4, 7);
      oval(c, '#ff9fb0', 31, -70, 8.4, 5);
      for (const x of [27, 35]) {
        oval(c, EDGE, x, -82, 1.8);
        oval(c, EDGE, x + 0.5, -70, 1.1);
      }
      line(c, EDGE, 9, -72, -20, 72, -20);
      line(c, '#c98a4a', 5, -72, -20, 72, -20);
    },
    false,
    0.94,
  ),
  fair(
    2,
    (c) => {
      cut(c, '#7c2d2a', 'M-190-160H190V10H-190Z');
      for (let i = -9; i < 10; i++) cut(c, '#6b2523', `M${i * 22 - 4}-160H${i * 22 + 4}V10H${i * 22 - 4}Z`);
      line(c, EDGE, 2, 0, -122, -22, -96);
      line(c, EDGE, 2, 0, -122, 22, -96);
      oval(c, EDGE, 0, -54, 46, 54);
      oval(c, '#ffc45e', 0, -54, 43.5, 51.5);
      oval(c, EDGE, 0, -54, 36, 44);
      oval(c, '#9ed8ce', 0, -54, 34, 42);
      cut(c, '#5a56a8', 'M-28-28Q-24-42 0-42 24-42 28-28 18-12 0-12-18-12-28-28Z', EDGE, 2);
      put(c, -2, -58, 1.02, () => {
        drawHead(c, 'hedgehog');
        cut(c, CREAM, 'M-22 4Q-30-26-2-26 16-26 16-12-2-18-10-4-12 6-14 12Z', EDGE, 1.8);
        for (let i = 0; i < 7; i++) oval(c, '#ffd9e0', 14 - i * 4.6, -13 - Math.sin((i / 6) * Math.PI) * 2.5 + i * i * 0.75, 3.4);
        cut(c, null, 'M3-1A6 6 0 1 0 15-1 6 6 0 1 0 3-1', '#ffc45e', 1.8);
      });
      for (let i = 0; i < 6; i++) oval(c, CREAM, -16 + i * 6.6, -30 + Math.sin((i / 5) * Math.PI) * 5, 3);
    },
    false,
  ),
  fair(1, (c) => {
    cut(c, '#ef8130', 'M-14-6-24 0H-4ZM12-6 2 0H22Z', EDGE, 2);
    line(c, '#ef8130', 5, -8, -18, -12, -4);
    line(c, '#ef8130', 5, 12, -18, 14, -4);
    cut(
      c,
      '#fffaec',
      'M-62-52-46-40Q-34-58-6-56 12-56 22-66 30-76 24-92 22-108 38-112 54-110 54-96 54-88 48-84 50-58 40-36 28-14 0-14-34-14-46-32Z',
      EDGE,
      2.8,
    );
    cut(c, '#dfe5ea', 'M-36-36Q-14-54 12-42 6-22-14-22-30-24-36-36Z', EDGE, 2);
    oval(c, EDGE, 41, -99, 2.8);
    cut(c, '#ef8130', 'M52-104 76-100 74-90 53-91Z', EDGE, 2);
    put(
      c,
      78,
      -92,
      1,
      () => {
        cut(c, '#2c3b52', 'M-12-17H12V17H-12Z', EDGE, 2.4);
        cut(c, '#7fcfe0', 'M-8-12H8V9H-8Z');
        cut(c, null, 'M-6 6 2-10M0 8 7-4', '#ffffffaa', 1.6);
      },
      0.3,
    );
    cut(c, null, 'M96-116 104-124M100-104 111-106', EDGE, 3);
  }),
  fair(2, (c) => {
    for (const [x, y, r] of [
      [-62, -34, 34],
      [62, -34, 34],
      [0, -26, 26],
    ] as const)
      spoked(c, x, y, r, x / 60);
    spoked(c, 2, -78, 28, 0.5);
    cut(c, '#6d6470', 'M88-6 122-22 126-15 92 2Z', EDGE, 2);
  }),
  fair(2, (c) => {
    cut(c, '#4a4653', 'M34-78V-108H42V-78Z', EDGE, 2.2);
    cut(c, '#c93d2e', 'M-58-88H-4V-44H66Q78-44 78-30V-20H-58Z', EDGE, 2.8);
    cut(c, '#e2573a', 'M4-62H62Q74-62 74-50H4Z', EDGE, 2.2);
    cut(c, '#4a4653', 'M-66-94H4V-86H-66Z', EDGE, 2.2);
    cut(c, '#9ed8ce', 'M-48-82H-14V-56H-48Z', EDGE, 2);
    cut(c, '#ffc45e', 'M66-42H76V-32H66Z', EDGE, 1.8);
    spoked(c, -34, -30, 32, 0.2, '#ffc45e');
    spoked(c, 58, -18, 18, 0.6, '#ffc45e');
    put(
      c,
      112,
      -34,
      1,
      () => {
        line(c, EDGE, 6, 0, 16, 0, 36);
        line(c, '#c98a4a', 3, 0, 16, 0, 36);
        oval(c, EDGE, 0, 0, 20);
        oval(c, CREAM, 0, 0, 17);
        label(c, '30', 0, 1, 18);
      },
      0.12,
    );
  }),
  fair(
    2,
    (c) => {
      for (const [x, y] of [
        [-24, -118],
        [2, -126],
        [30, -116],
      ]) {
        line(c, EDGE, 9, x * 0.25, -52, x, y);
        line(c, '#8a5a33', 5, x * 0.25, -52, x, y);
        line(c, '#ffc45e', 8, x * 0.96, y + 4, x, y);
      }
      line(c, EDGE, 8, 38, -30, 78, 0);
      line(c, '#8a5a33', 4.4, 38, -30, 78, 0);
      line(c, EDGE, 7, -34, -48, -72, -74);
      line(c, '#8a5a33', 3.6, -34, -48, -72, -74);
      cut(c, '#a8321f', 'M-46-46Q-44-72 0-68 48-66 48-36 44-4 4-4-46-6-46-46Z', EDGE, 2.8);
      cut(c, null, 'M-26-66V-9M-4-68V-4M18-66V-5M-46-48H48M-44-28H47', '#2f6a5c', 4);
      cut(c, null, 'M-15-67V-6M8-68V-4M-45-38H48', '#ffc45e', 1.8);
      for (const [x, y] of [
        [-104, -84],
        [104, -72],
        [84, -104],
      ]) {
        oval(c, EDGE, x, y, 6.5, 5);
        line(c, EDGE, 3, x + 5, y, x + 5, y - 24);
        line(c, EDGE, 4, x + 5, y - 24, x + 15, y - 18);
      }
    },
    true,
    0.84,
  ),
  fair(
    0,
    (c) => {
      bunting(c);
      plank(c, 76);
      cut(c, '#ffd9e0', 'M-54-9V-44H54V-9Z', EDGE, 2.6);
      cut(
        c,
        CREAM,
        'M-54-46Q-54-52-48-52H48Q54-52 54-46V-38Q46-28 38-38 30-28 22-38 14-28 6-38-2-28-10-38-18-28-26-38-34-28-42-38-50-30-54-38Z',
        EDGE,
        2,
      );
      cut(c, '#f5a3b6', 'M-34-52V-78H34V-52Z', EDGE, 2.6);
      cut(c, CREAM, 'M-34-80Q-34-84-28-84H28Q34-84 34-80V-74Q26-66 18-74 10-66 2-74-6-66-14-74-22-66-30-74Z', EDGE, 2);
      for (const [x, ink] of [
        [-22, '#2a8f83'],
        [-7, '#c93d2e'],
        [8, '#3d79b8'],
        [22, '#f0862b'],
      ] as const) {
        cut(c, ink, `M${x - 3}-84V-100H${x + 3}V-84Z`, EDGE, 1.6);
        glow(c, x, -108, 14, '#ffd968cc');
        oval(c, '#ffb23c', x, -107, 3.4, 6);
      }
    },
    true,
    0.9,
  ),
  fair(1, (c) => {
    line(c, EDGE, 8, -46, 0, -34, -62);
    line(c, EDGE, 8, 46, 0, 34, -62);
    line(c, '#8a5a33', 4, -46, 0, -34, -62);
    line(c, '#8a5a33', 4, 46, 0, 34, -62);
    cut(c, '#ffc45e', 'M-48-62-30-98H30L48-62 30-26H-30Z', EDGE, 2.8);
    cut(c, '#c93d2e', 'M-39-80H39L48-62 39-44H-39L-48-62Z', EDGE, 2.2);
    label(c, 'RAFFLE', 0, -61, 19, CREAM);
    line(c, EDGE, 5, 48, -62, 66, -62, 66, -44);
    oval(c, EDGE, 66, -41, 6);
    for (const [x, y, a, ink] of [
      [-86, -10, -0.3, '#ffd9e0'],
      [-100, -34, 0.4, '#9ed8ce'],
      [92, -12, 0.35, '#ffd98a'],
      [104, -40, -0.3, '#ffd9e0'],
    ] as const)
      put(
        c,
        x,
        y,
        1,
        () => {
          cut(c, ink, 'M-16-9H16V-3A3 3 0 0 0 16 3V9H-16V3A3 3 0 0 0-16-3Z', EDGE, 2);
          cut(c, null, 'M-7-4H7M-7 2H3', EDGE, 1.8);
        },
        a,
      );
  }),
  fair(2, (c) => {
    cut(
      c,
      CREAM,
      'M-104-48H104L112-14 96-22 80-14 64-22 48-14 32-22 16-14 0-22-16-14-32-22-48-14-64-22-80-14-96-22-112-14Z',
      EDGE,
      2.6,
    );
    cut(c, null, 'M-84-46-90-20M-50-46-54-18M-16-46-18-16M18-46 18-18M52-46 56-18M86-46 92-20', '#c93d2e', 3);
    for (const x of [-90, 90]) line(c, EDGE, 7, x, -18, x, 0);
    put(c, -56, -50, 0.86, () => pie(c, 0, 0, '#8a2a4a'));
    cut(c, '#d98b3c', 'M-14-48Q-18-72 14-74 46-72 42-48Z', EDGE, 2.4);
    cut(c, null, 'M0-66 6-56M14-68 20-58M28-66 33-57', '#ffd98a', 3);
    put(c, 76, -48, 0.9, () => pumpkins(c, lightAt(2)));
    for (const x of [-98, 98]) {
      cut(c, CREAM, `M${x - 3}-48V-72H${x + 3}V-48Z`, EDGE, 1.8);
      oval(c, '#ffb23c', x, -78, 3.4, 6);
    }
  }),
  fair(1, (c) => {
    plank(c, 104);
    put(c, -72, -9, 0.96, () => {
      boot(c, -14, '#2f62a8');
      boot(c, 8, '#3d79b8');
    });
    put(c, -4, -9, 0.84, () => {
      boot(c, -14, '#a8321f');
      boot(c, 8, '#cf412c');
    });
    put(c, 56, -9, 0.7, () => {
      boot(c, -14, '#2f6a5c');
      boot(c, 8, '#2a8f83');
    });
  }),
  fair(
    1,
    (c, _, piece) => {
      put(c, 12, -52, 0.92, () => drawHead(c, piece, 'child', 1));
      put(c, -26, -50, 0.86, () => drawHead(c, piece, 'child', 1));
      for (const x of [-58, 58]) line(c, EDGE, 7, x, 0, x, -104);
      for (const x of [-58, 58]) line(c, '#c98a4a', 3.4, x, 0, x, -104);
      cut(c, CREAM, 'M-70-116H70V-92H-70Z', EDGE, 2.6);
      label(c, 'LEMONADE', 0, -103, 18);
      cut(c, '#ffd24e', 'M-66-38H66V0H-66Z', EDGE, 2.8);
      cut(c, '#fff0b8', 'M-44-37H-26V-1H-44ZM-8-37H10V-1H-8ZM28-37H46V-1H28Z');
      cut(c, '#8a5a33', 'M-72-42H72V-34H-72Z', EDGE, 2.2);
      cut(c, '#fff6a8', 'M36-66H56L53-42H39Z', EDGE, 2.2);
      cut(c, null, 'M56-60Q66-58 62-50 60-47 55-48', EDGE, 2.4);
      oval(c, EDGE, -50, -48, 9, 7.5);
      oval(c, '#ffd24e', -50, -48, 7, 5.6);
    },
    true,
    0.9,
  ),
  fair(2, (c, L) => {
    put(c, -6, 0, 0.8, () => building(c, L, { a: 76, b: 110, h: 62, r: 50, wall: '#fff1d2', roof: '#5b4a4a', side: 3 }));
    cut(c, '#2a1c2c', 'M16-74 30-78 36-68 24-62 12-66Z');
    for (let i = 0; i < 26; i++) {
      const x = -180 + i * 14 + (i % 3) * 5;
      const y = -132 + ((i * 37) % 92);
      line(c, '#dff0ffcc', 2.6, x, y, x - 6, y + 18);
    }
    put(c, 100, 0, 1, () => {
      cut(c, '#8fa3ad', 'M-18-30H18L13 0H-13Z', EDGE, 2.4);
      oval(c, EDGE, 0, -30, 18, 5);
      oval(c, '#5d9fca', 0, -30, 15, 3.4);
      cut(c, '#5d9fca', 'M0-56Q8-44 0-40-8-44 0-56Z', EDGE, 1.6);
    });
  }),
  fair(3, (c, L) => {
    put(c, -20, 0, 0.78, () =>
      building(c, L, { a: 78, b: 104, h: 68, r: 50, wall: '#fff1d2', roof: '#b5432c', side: 3, chimney: true }),
    );
    line(c, EDGE, 6, 96, 0, 96, -56);
    cut(c, '#c93d2e', 'M62-66H130V-36H62Z', EDGE, 2.6);
    label(c, 'ROOM', 96, -50, 19, CREAM);
  }),
  fair(
    0,
    (c) => {
      glow(c, 0, -66, 92, '#ffe68acc');
      for (let i = 0; i < 7; i++) {
        const a = Math.PI + (i / 6) * Math.PI;
        line(c, '#f0862b', 5, Math.cos(a) * 58, -70 + Math.sin(a) * 50, Math.cos(a) * 74, -70 + Math.sin(a) * 62);
      }
      cut(c, '#ffe68a', 'M-18-30Q-20-46-32-58-40-72-32-90-20-110 0-110 20-110 32-90 40-72 32-58 20-46 18-30Z', EDGE, 2.8);
      cut(c, null, 'M-8-32V-60L-14-70-6-76 0-68 6-76 14-70 8-60V-32', '#c4541a', 3);
      cut(c, '#8fa3ad', 'M-18-30H18V-12Q14-2 0-2-14-2-18-12Z', EDGE, 2.4);
      cut(c, null, 'M-17-22H17M-17-14H16', EDGE, 2);
    },
    false,
    0.86,
  ),
  fair(1, (c, _, piece) => {
    put(c, -30, -46, 1.35, () => worker(c, friend(piece), JOBS.Carpenter));
    put(c, 54, -34, 1.25, () => ICONS.tools(c));
    cut(c, '#d49a5a', 'M18-8H104V2H18Z', EDGE, 2.4);
  }),
  fair(
    2,
    (c, _, piece) => {
      cut(c, '#2f62a8', 'M-96-8Q-50-26 0-10 50-26 96-8V2H-96Z', EDGE, 2.4);
      cut(c, CREAM, 'M-90-16Q-48-34 0-18 48-34 90-16V-4Q48-20 0-6-48-20-90-4Z', EDGE, 2.4);
      cut(c, null, 'M0-18V-6', EDGE, 2.4);
      put(
        c,
        6,
        -72,
        1,
        () => {
          cut(c, '#fffdf4', 'M-46-36H46V36H-46Z', EDGE, 2.6);
          cut(c, '#e6c999', 'M-39-29H39V18H-39Z', EDGE, 1.6);
          c.save();
          c.beginPath();
          c.rect(-38, -28, 76, 45);
          c.clip();
          put(c, -14, 0, 0.86, () => drawHead(c, piece));
          put(c, 16, 3, 0.8, () => drawHead(c, piece, 'spouse'));
          c.restore();
          cut(c, '#c98a4a44', 'M-39-29H39V18H-39Z');
        },
        -0.12,
      );
    },
    false,
    0.94,
  ),
  fair(
    2,
    (c, L, piece) => {
      cut(c, L.t('#8a5a33'), 'M66 0V-88Q66-108 90-108 114-108 114-88V0Z', EDGE, 2.6);
      put(c, -26, 0, 1.02, () => drawWagon(c, friend(piece), { season: 2, lamp: 1, spouse: true }));
      oval(c, '#ffc45e', 106, -46, 3.6);
    },
    true,
    0.8,
  ),
  fair(
    1,
    (c) => {
      for (const x of [-96, -66, 66, 98]) {
        oval(c, EDGE, x, -9, 18, 13);
        oval(c, '#7cb24a', x, -9, 15.6, 10.8);
        cut(c, null, `M${x - 9} -6Q${x} -20 ${x + 9} -6M${x} -18V-3`, '#c8e08c', 2.2);
      }
      for (const x of [-26, -14, 18, 30]) line(c, EDGE, 6, x, -20, x, 0);
      cut(
        c,
        '#f4ecdc',
        'M-42-56-52-68-44-70-36-60H22L34-84Q36-94 48-94L66-82Q70-72 58-70L50-68 40-34Q36-16 22-16H-26Q-42-18-42-42Z',
        EDGE,
        2.8,
      );
      cut(c, '#8a7a68', 'M42-92Q28-104 14-94 26-94 36-84ZM50-92Q44-112 28-112 40-104 44-90Z', EDGE, 2);
      cut(c, '#f4ecdc', 'M34-82 20-76 32-72Z', EDGE, 1.8);
      cut(c, CREAM, 'M56-70 58-54 50-66Z', EDGE, 1.6);
      oval(c, EDGE, 50, -84, 2.8);
      cut(c, '#7cb24a', 'M62-76Q78-88 84-74 74-68 62-72Z', EDGE, 1.8);
    },
    false,
  ),
  fair(2, (c, L, piece) => {
    put(c, -34, 0, 0.8, () => drawWagon(c, friend(piece), { season: 2, lamp: 1 }), -0.05);
    const post = (x: number, turn: number) =>
      put(c, x, 0, 1, () => cut(c, L.t(CREAM), 'M-6 0V-52L0-60 6-52V0Z', EDGE, 2.4), turn);
    line(c, EDGE, 9, 52, -34, 86, -14);
    line(c, CREAM, 5, 52, -34, 86, -14);
    line(c, EDGE, 9, 78, -40, 150, -40);
    line(c, CREAM, 5, 78, -40, 150, -40);
    post(58, 0.7);
    post(92, 0.16);
    post(118, 0);
    post(142, 0);
    cut(c, null, 'M48-66 40-80M62-70 62-86M74-62 86-72', '#ffc45e', 4);
  }),
  fair(2, (c) => {
    bunting(c);
    plank(c, 108);
    pie(c, -52, -13, '#8a2a4a');
    pie(c, 52, -13, '#c4541a');
    rosette(c, 0, -34, '?');
  }),
  fair(1, (c, _, piece) => {
    put(c, 44, -22, 0.6, () => drawWagon(c, friend(piece), { season: 1, turn: 9 }));
    put(c, -44, 2, 0.84, () => drawWagon(c, piece, { season: 1, turn: 4 }));
    cut(c, null, 'M-112-30H-134M-108-16H-126M-110-46H-124', '#ffffffcc', 4);
    line(c, EDGE, 6, 112, 0, 112, -112);
    line(c, '#e8b468', 2.8, 112, 0, 112, -112);
    cut(c, CREAM, 'M112-106H152V-78H112Z', EDGE, 2.4);
    for (let i = 0; i < 8; i++) if ((i + (i >> 2)) % 2) cut(c, EDGE, `M${112 + (i % 4) * 10} ${i > 3 ? -92 : -106}h10v14h-10Z`);
  }),
];
function label(c: Brush, text: string, x: number, y: number, size: number, ink = EDGE) {
  c.font = `800 ${size}px system-ui, sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = ink;
  c.fillText(text, x, y + size * 0.05);
}
function rosette(c: Brush, x: number, y: number, text: string) {
  cut(c, '#2f6fb5', `M${x - 6} ${y + 6}l-6 26 10-6 6 9 4-25Z`, EDGE, 2);
  oval(c, EDGE, x, y, 16);
  oval(c, '#2f6fb5', x, y, 13.5);
  oval(c, CREAM, x, y, 9);
  label(c, text, x, y, 10, '#2f6fb5');
}
/** A drawing on open ground, with a tree on each side when there is room for them. */
function scene(w: number, h: number, sheet: Sheet, piece: Piece) {
  return picture(w, h, (c) => {
    const L = backdrop(c, w, h, sheet.season, 0.7);
    const m = h / 130;
    c.translate(w / 2, h * 0.88);
    c.scale(m, m);
    if (sheet.trees && w / m > 250)
      for (const [x, size] of [
        [-w / m / 2 + 22, 0.62],
        [w / m / 2 - 20, 0.66],
      ])
        put(c, x, -16, size, () => orchardTree(c, L, Math.round(x) + 300));
    c.scale(sheet.size, sheet.size);
    sheet.draw(c, L, piece);
  });
}
export const cardPicture = (card: number, piece: Piece, w: number, h: number) => scene(w, h, CARD_ART[card], piece);

// ---------- the finale ----------
/** Loan notes on the fire. */
export const hearthPicture = (piece: Piece, w: number, h: number) =>
  scene(
    w,
    h,
    fair(
      3,
      (c) => {
        cut(c, '#7c4a3a', 'M-190-130H190V20H-190Z');
        for (let r = 0; r < 11; r++)
          for (let i = -7; i < 8; i++) cut(c, null, `M${i * 28 + (r % 2) * 14} ${-128 + r * 13}h26`, '#5f352c', 2);
        cut(c, '#8a5a33', 'M-92-112H92V-98H-92Z', EDGE, 2.8);
        cut(c, '#2a1c2c', 'M-66 2V-60Q-66-88 0-88 66-88 66-60V2Z', '#4b2f2c', 5);
        glow(c, 0, -22, 86, '#ff9a45aa');
        cut(c, '#c93d2e', 'M-40-2Q-52-34-30-58-26-40-16-44-14-74 4-84 4-58 18-52 26-56 28-66 48-36 40-2Z');
        cut(c, '#ff9a45', 'M-28-2Q-36-26-20-42-14-26-6-34-4-52 6-62 8-42 18-36 34-22 28-2Z');
        cut(c, '#ffe68a', 'M-14-2Q-18-18-4-30 0-20 6-24 18-14 14-2Z');
        put(c, -16, -46, 0.62, () => ICONS.bill(c), -0.3);
        put(c, 22, -40, 0.62, () => ICONS.bill(c), 0.35);
        cut(c, '#6e4429', 'M-48-8H48V2H-48Z', EDGE, 2.4);
      },
      false,
    ),
    piece,
  );
export const chestPicture = (open: boolean, piece: Piece, w: number, h: number) =>
  scene(
    w,
    h,
    fair(3, (c) => {
      plank(c, 92);
      if (open) {
        glow(c, 0, -62, 96, '#ffe68acc');
        cut(c, '#a9692c', 'M-52-62Q-50-104 0-106 50-104 52-62Z', EDGE, 2.8);
        cut(c, '#5b2b2a', 'M-46-62Q-42-94 0-96 42-94 46-62Z');
        for (const [x, y] of [
          [-30, -60],
          [-10, -64],
          [12, -64],
          [32, -60],
          [0, -56],
          [-20, -55],
          [21, -55],
        ])
          coin(c, x, y, 14);
      } else {
        cut(c, '#c98a4a', 'M-54-48Q-56-84-22-86H22Q56-84 54-48Z', EDGE, 2.8);
        cut(c, '#ffd257', 'M-37-86H-27V-48H-37ZM27-86H37V-48H27Z', EDGE, 1.8);
      }
      cut(c, '#a9692c', 'M-54-50H54V-9H-54Z', EDGE, 2.8);
      cut(c, '#ffd257', 'M-37-50H-27V-9H-37ZM27-50H37V-9H27Z', EDGE, 1.8);
      cut(c, '#ffd257', 'M-12-58H12V-34Q0-24-12-34Z', EDGE, 2.2);
      oval(c, EDGE, 0, -42, 4);
    }),
    piece,
  );
export const childrenPicture = (piece: Piece, spouse: boolean, kids: number, w: number, h: number) =>
  scene(
    w,
    h,
    fair(3, (c) => put(c, -4, 0, 1.06, () => drawWagon(c, piece, { spouse, kids, season: 3, lamp: 1, waving: true, t: 0.6 }))),
    piece,
  );
export { backdrop };
