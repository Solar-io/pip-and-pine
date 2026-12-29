// The picture places, the start and the Lantern Tree. Each is one drawing used on the board and on
// its card, standing with its foot at 0,0. Only these carry an ink outline, like the pieces do, so
// they read as places to go and not as scenery.
import type { Place } from '../types';
import { crown, flower, pine, reeds, toadstool, wheat } from './flora';
import { type Pen, grain } from './ink';

const EDGE = '#43263a';
export const RIBBONS = ['#e2453b', '#f98b2e', '#ffd03a', '#55ad4c', '#2f8fd6', '#8d5bbd'] as const;

export function lantern(p: Pen, x: number, y: number, s: number, ink = '#e8502f') {
  p.lamp(x, y, 46 * s, '#ffb653', 0.9);
  p.at(x, y, s, () => {
    p.line(EDGE, 1.6, 0, -17, 0, -11);
    const d = 'M-9-7Q0-13 9-7Q14 2 9 9Q0 14-9 9Q-14 2-9-7Z';
    p.cut(ink, d);
    if (p.hour) {
      p.c.save();
      p.c.globalAlpha = p.hour === 1 ? 0.6 : 0.92;
      p.raw('#ffd76b', 'M-6-6Q0-9 6-6 9 2 6 8 0 11-6 8-9 2-6-6Z');
      p.raw('#fff6c4', 'M-3-4Q0-6 3-4 5 2 3 6 0 8-3 6-5 2-3-4Z');
      p.c.restore();
    } else p.cut('#ffffff66', 'M-7-5Q-3-9 1-9-5-3-5 6-10 1-7-5Z');
    p.cut(EDGE, 'M-6-9H6V-12H-6ZM-6 10H6V13H-6Z');
    p.line('#ffcf5c', 1.6, 0, 13, 0, 18);
  });
}

export function post(p: Pen, h: number, ink?: string) {
  p.shade(3, 1, 10, 3);
  p.cut('#7a4a37', `M-3 1V${-h}H3V1Z`, EDGE, 1.8);
  p.stroke(EDGE, 4.6, `M0 ${-h + 2}Q1 ${-h - 8} 13 ${-h - 6}`);
  p.stroke('#7a4a37', 2.2, `M0 ${-h + 2}Q1 ${-h - 8} 13 ${-h - 6}`);
  lantern(p, 13, -h + 12, 0.66, ink);
}

function planks(p: Pen, d: string, inks: [string, string], lines: string) {
  p.cut(inks[0], d, EDGE);
  p.stroke(inks[1], 1.6, lines);
}

function mushroom(p: Pen) {
  p.shade(6, 2, 88, 17, 0.26);
  toadstool(p, 0, '#f08d35', 1);
  p.at(-78, -2, 1, () => toadstool(p, 46, '#f3a03a', 4));
  p.at(80, 2, 1, () => toadstool(p, 60, '#a05ac0', 9));
  // Chimney first, so the cap sits on it.
  p.cut('#c98a6a', 'M30-150V-186H52V-136Z', EDGE);
  p.cut('#f0c09a', 'M26-184H56V-194H26Z', EDGE);
  p.cut('#f8e4bd', 'M-52 2C-60-26-54-56-44-84H46C56-58 62-26 54 2Q0 14-52 2Z', EDGE, 3);
  p.cut('#dcb588', 'M54 2C62-26 56-58 46-84H20C36-52 40-22 28 7Q44 6 54 2Z');
  p.cut('#f0cfa0', 'M-98-78C-62-54 62-54 98-78 62-104-62-104-98-78Z', EDGE, 3);
  p.stroke('#c99a70', 2, 'M-70-74L-40-86M-46-67L-26-85M-20-64L-10-84M10-64L8-84M38-66L24-85M66-72L42-86');
  p.cut('#e2452f', 'M-98-78C-104-128-56-170 0-170S104-128 98-78C62-96-62-96-98-78Z', EDGE, 3);
  p.cut('#b02a34', 'M98-78C104-128 62-168 14-170 56-150 72-118 62-88Q82-86 98-78Z');
  p.cut('#ff7d58', 'M-88-96C-86-132-50-160-12-163-46-146-66-124-74-98Z');
  for (const [x, y, rx, ry] of [[-52, -116, 15, 11], [-6, -142, 19, 11], [44, -124, 15, 12], [2, -104, 12, 7], [-80, -90, 7, 5], [78, -98, 8, 8]]) {
    p.oval('#cf9a86', x + 1, y + 2, rx, ry);
    p.oval('#fff6e0', x, y, rx, ry);
  }
  p.lamp(-30, -38, 40);
  p.lamp(36, -40, 40);
  p.pane('M-43-40A13 13 0 1 1-17-40A13 13 0 1 1-43-40Z', EDGE, 3);
  p.line(EDGE, 2, -30, -53, -30, -27);
  p.line(EDGE, 2, -43, -40, -17, -40);
  p.cut('#e08a4a', 'M-17 7V-34Q-17-54 2-54T21-34V7Z', EDGE, 3);
  planks(p, 'M-12 7V-34Q-12-49 2-49T16-34V7Z', ['#2f8f8c', '#1d6a6c'], 'M-3 6V-46M7 6V-46');
  p.oval('#ffd04a', 11, -20, 2.6);
  p.cut('#d8c4a4', 'M-20 14Q2 6 26 14 22 20 2 20T-20 14Z', EDGE, 2);
  p.at(38, -54, 0.9, () => p.cut('#6cae4c', 'M-14 12Q-16 4-8 4-8-4 0-2 8-6 10 3 18 4 15 12Z', EDGE, 2));
}

function skep(p: Pen, x: number, y: number, s: number) {
  p.at(x, y, s, () => {
    p.cut('#f0b03a', 'M-26 0C-32-14-26-22-24-24-26-36-16-42-14-42-10-54 10-54 14-42 16-42 26-36 24-24 26-22 32-14 26 0Q0 8-26 0Z', EDGE, 3);
    p.cut('#cf8424', 'M26 0C32-14 26-22 24-24 26-36 16-42 14-42 12-48 8-51 4-51 14-36 16-16 10 4Q20 3 26 0Z');
    p.stroke('#fbd878', 3, 'M-22-10Q-6-4 6-6M-20-26Q-6-20 6-22M-11-40Q-3-37 4-38');
    p.stroke('#a8641c', 1.8, 'M-27-10Q0-1 27-10M-24-25Q0-17 24-25M-14-41Q0-36 14-41');
    p.oval(EDGE, 0, -8, 6, 6.6);
  });
}
function honeypot(p: Pen, x: number, y: number, s: number) {
  p.at(x, y, s, () => {
    p.cut('#d9793a', 'M-17 0C-26-10-24-26-15-31H15C24-26 26-10 17 0Q0 6-17 0Z', EDGE, 2.6);
    p.cut('#f3a25a', 'M-16-6C-20-14-19-24-13-28H-6C-13-20-13-10-9 0Z');
    p.cut('#ffc02e', 'M-18-32Q0-38 18-32C20-26 14-26 13-20 12-14 7-14 6-20 5-25 0-25-1-18-2-10-8-10-9-18-10-26-20-25-18-32Z', EDGE, 2.2);
    p.stroke('#fff0a8', 2.2, 'M-12-31Q0-34 10-31');
  });
}
function honey(p: Pen) {
  p.shade(4, 3, 84, 16, 0.26);
  p.cut('#8a5436', 'M-64 8C-46 0-42-20-44-60L-52-104-20-92-6-118H16L26-92 58-106 46-58C44-20 50-2 68 8 40 6 34 14 14 7 0 14-14 14-26 7-40 13-50 5-64 8Z', EDGE, 3);
  p.cut('#b87a4c', 'M-54 5C-38-8-36-24-38-60L-44-94-20-84C-30-50-30-22-28 5-38 10-46 4-54 5Z');
  p.stroke('#5f3728', 2, 'M30-80C32-54 30-26 40-4M-22-70C-24-40-20-20-24 0');
  p.lamp(0, -48, 60, '#ffb42e', 0.9);
  p.cut('#f0a92a', 'M-24-44C-26-72-12-84 3-84S30-70 26-42C24-20 14-12 2-12S-22-20-24-44Z', EDGE, 3);
  p.c.save();
  p.c.clip(new Path2D('M-22-44C-24-70-11-82 3-82S28-69 24-42C22-21 13-14 2-14S-20-21-22-44Z'));
  for (let j = 0; j < 7; j++)
    for (let i = 0; i < 5; i++) {
      const x = -26 + i * 13 + (j % 2) * 6.5;
      const y = -84 + j * 11.4;
      const d = `M${x} ${y - 6.6}L${x + 5.7} ${y - 3.3}V${y + 3.3}L${x} ${y + 6.6} ${x - 5.7} ${y + 3.3}V${y - 3.3}Z`;
      if (p.hour) p.raw((i * 3 + j) % 4 ? '#ffcb45' : '#fff0a0', d);
      else p.cut((i * 3 + j) % 4 ? '#ffcb45' : '#d9831e', d);
    }
  p.c.restore();
  p.cut('#ffbd2e', 'M-18-16C-8-8 10-8 20-18 22-8 16-6 16 4 16 13 6 13 6 4 6-2 0-2-1 6-2 16-11 15-11 5-11-4-20-6-18-16Z', EDGE, 2.4);
  p.stroke('#fff0a8', 2.4, 'M-7-2V6M10 0V5');
  crown(p, -52, -120, 38, 'gold', 3);
  crown(p, 56, -122, 40, 'gold', 8);
  crown(p, 2, -142, 50, 'gold', 5);
  p.stroke(EDGE, 2, 'M58-94V-82');
  skep(p, 58, -44, 0.76);
  honeypot(p, -66, 10, 0.86);
  honeypot(p, -40, 15, 0.62);
  for (const [x, y] of [[74, 8], [86, 4], [-90, 8]]) p.at(x, y, 1, () => flower(p, 4.4, '#fff7e4'));
}

/** Side view of the little bridge, for its card. On the board it is built along the ribbon. */
function bridge(p: Pen) {
  p.cut('#58b7c9', 'M-96 4C-60-14 60-14 96 4 70 24-70 24-96 4Z');
  p.stroke('#c9f1ec', 3, 'M-56 6q12-6 24 0t24 0M8 12q12-6 24 0t24 0M-14-2q10-5 20 0');
  p.cut('#79b557', 'M-106 6C-104-20-86-30-66-30-60-14-66 2-78 10-92 14-102 12-106 6ZM106 6C104-20 86-30 66-30 60-14 66 2 78 10 92 14 102 12 106 6Z', EDGE, 2.4);
  p.cut('#a65a38', 'M-86-24Q0-104 86-24L74-8Q46-34 0-36T-74-8Z', EDGE, 3);
  p.cut('#d9894f', 'M-86-24Q0-104 86-24L80-16Q0-90-80-16Z', EDGE, 2.4);
  for (let i = -5; i <= 5; i++) {
    const x = i * 13;
    const y = -64 + (i * i) * 1.26;
    p.line('#8a4a30', 1.8, x, y + 2, x * 0.96, y + 12);
  }
  for (let i = -3; i <= 3; i++) {
    const x = i * 24;
    const y = -64 + i * i * 4.3;
    p.cut('#fff3d6', `M${x - 4} ${y + 2}V${y - 34}H${x + 4}V${y + 2}Z`, EDGE, 2.2);
    p.oval('#e2453b', x, y - 36, 5.4, 5.4);
    p.ring(EDGE, 2, x, y - 36, 5.4);
  }
  p.stroke(EDGE, 7.4, 'M-72-48Q0-136 72-48');
  p.stroke('#fff3d6', 3.6, 'M-72-48Q0-136 72-48');
  p.at(-86, 0, 1, () => post(p, 66));
  p.at(86, 0, -1, () => post(p, 66), 1);
  p.at(-100, 14, 1, () => reeds(p, 40, 3));
  p.at(100, 16, 1, () => reeds(p, 34, 7));
}

/** The mill's wheel, turning about 0,0. */
export function wheel(p: Pen, r: number) {
  p.ring(EDGE, 11, 0, 0, r);
  p.ring('#a8673e', 6.4, 0, 0, r);
  p.ring(EDGE, 7, 0, 0, r * 0.62);
  p.ring('#c9854f', 3.4, 0, 0, r * 0.62);
  for (let i = 0; i < 10; i++)
    p.at(0, 0, 1, () => {
      p.line(EDGE, 6, 0, 0, 0, -r);
      p.line('#c9854f', 2.8, 0, 0, 0, -r);
      p.cut('#e3a565', `M-9 ${-r - 7}H9V${-r + 3}H-9Z`, EDGE, 2.2);
    }, 1, (i / 10) * Math.PI * 2);
  p.oval(EDGE, 0, 0, 8);
  p.oval('#ffd04a', 0, 0, 4.6);
}
export const WHEEL = { x: -66, y: -32, r: 36 };
function mill(p: Pen, bare = false) {
  p.shade(10, 3, 84, 15, 0.26);
  p.cut('#d9d0c0', 'M-42 4V-34H70V4Q14 12-42 4Z', EDGE, 3);
  for (const [x, y] of [[-32, -8], [-14, -20], [8, -6], [28, -22], [50, -10], [60, -26], [-30, -28], [42, -2]]) p.cut('#b3a798', `M${x} ${y}q8-6 15 0 1 7-7 7-9-1-8-7Z`);
  p.cut('#fbe9c4', 'M-38-34V-86H66V-34Z', EDGE, 3);
  p.cut('#e2c190', 'M44-34V-86H66V-34Z');
  p.stroke('#8a5236', 5, 'M-38-60H66M-10-86V-60M36-86V-60M-38-60L-14-36M66-60L44-36');
  p.cut('#c9502f', 'M-58-78L-26-138H54L86-78Q14-70-58-78Z', EDGE, 3);
  p.cut('#a03a2c', 'M54-138L86-78Q72-76 60-76L34-138Z');
  p.stroke('#ef8a55', 2.6, 'M-46-92H64M-39-106H62M-32-120H54');
  p.stroke('#8c2f28', 1.8, 'M-30-92V-78M-10-106V-92M10-92V-78M30-106V-92M0-120V-106M48-92V-78M-20-120V-106M22-136V-120');
  p.cut('#fbe9c4', 'M-2-96V-118L16-134 34-118V-96Z', EDGE, 2.6);
  p.cut('#e8743f', 'M-10-112L16-138 42-112 36-108 16-128-4-108Z', EDGE, 2.4);
  p.lamp(16, -110, 30);
  p.pane('M9-100V-112Q9-118 16-118T23-112V-100Z');
  p.lamp(50, -48, 34);
  p.pane('M44-40V-56H58V-40Z');
  p.line(EDGE, 2, 51, -56, 51, -40);
  p.cut('#8a5236', 'M-4 7V-30Q-4-46 12-46T28-30V7Z', EDGE, 3);
  p.stroke('#5f3728', 1.8, 'M5 6V-43M14 6V-45');
  p.oval('#ffd04a', 23, -18, 2.4);
  // Water runs down the chute onto the wheel.
  p.cut('#9a6242', 'M-96-84H-34V-74H-96Z', EDGE, 2.4);
  p.cut('#8fdbe2', 'M-96-87H-36V-82H-96Z');
  p.cut('#a9e6ea', 'M-98-87Q-108-86-107-66V2H-98V-66Q-98-78-92-82Z');
  if (!bare) p.at(WHEEL.x, WHEEL.y, 1, () => wheel(p, WHEEL.r));
  for (const [x, s] of [[78, 1], [92, 0.8]]) p.at(x, 6, s, () => {
    p.cut('#f3dcae', 'M-11 0C-15-12-12-20-6-24L-8-30H8L6-24C12-20 15-12 11 0Q0 5-11 0Z', EDGE, 2.2);
    p.stroke('#c98a4a', 2.4, 'M-7-24H7');
  });
  for (const x of [50, 62]) p.at(x, 12, 1, () => wheat(p, 32, x));
}

/** Water, pads and lotus flowers inside an oval. */
export function lilies(p: Pen, rx: number, ry: number, seed: number) {
  p.oval('#7a5a3c', 0, 4, rx + 9, ry + 8);
  p.oval('#cdb07a', 0, 1, rx + 7, ry + 6);
  p.oval('#2f8fa6', 0, 0, rx, ry);
  p.oval('#47adbb', -rx * 0.05, ry * 0.08, rx * 0.93, ry * 0.86);
  p.oval('#7fd0cf', -rx * 0.18, -ry * 0.1, rx * 0.62, ry * 0.5);
  p.stroke('#d9f7ee', 2.4, `M${-rx * 0.5} ${-ry * 0.3}q9-5 18 0t18 0M${rx * 0.2} ${ry * 0.4}q9-5 18 0t18 0M${-rx * 0.3} ${ry * 0.62}q8-4 16 0`);
  if (p.hour === 2) for (let i = 0; i < 9; i++) p.oval('#fff9d0', (grain(seed + i) - 0.5) * rx * 1.4, (grain(seed - i) - 0.5) * ry * 1.3, 1.4, 1);
}
export function pad(p: Pen, r: number, turn: number) {
  p.at(0, 0, 1, () => {
    const d = `M0 0L${r} ${-r * 0.24}A${r} ${r} 0 1 0 ${r * 0.8} ${r * 0.56}Z`;
    p.at(1, 3, 1, () => p.cut('#1c6a6e', d));
    p.cut('#4fae58', d);
    p.stroke('#96d676', 1.6, `M0 0L${-r * 0.7} 0M0 0L${-r * 0.4} ${-r * 0.6}M0 0L${-r * 0.4} ${r * 0.6}`);
  }, 0.62, turn);
}
export function lotus(p: Pen, r: number, ink = '#f58bb0') {
  p.lamp(0, -r * 0.4, r * 1.7, '#ff9ccb', 0.5);
  p.at(0, 0, r / 20, () => {
    p.cut('#d9608f', 'M-20-6Q-22 4 0 6T20-6L10-2 12-16 0-4-12-16-10-2Z', EDGE, 1.8);
    p.cut(ink, 'M-19-8Q-20 5-3 5-14-2-19-8ZM19-8Q20 5 3 5 14-2 19-8Z');
    p.cut(ink, 'M-13-18Q-19 0 0 5-2-10-13-18ZM13-18Q19 0 0 5 2-10 13-18Z', EDGE, 1.6);
    p.cut('#ffd3e0', 'M0-23Q-12-8 0 5 12-8 0-23Z', EDGE, 1.6);
    p.oval('#ffd04a', 0, 1, 3.4, 2.4);
  });
}
function pond(p: Pen) {
  p.at(0, -22, 1, () => lilies(p, 92, 44, 4));
  for (const [x, y, r, a] of [[-52, -30, 20, 0.5], [44, -42, 17, 2.4], [58, -8, 22, 3.6], [-20, -2, 17, 5]]) p.at(x, y, 1, () => pad(p, r, a));
  p.at(-6, -30, 1, () => lotus(p, 36));
  p.at(58, -12, 1, () => lotus(p, 17, '#ffb65c'));
  p.at(-54, -34, 1, () => lotus(p, 15));
  p.at(-92, 0, 1, () => reeds(p, 74, 2));
  p.at(92, -8, 1, () => reeds(p, 88, 6));
  p.at(10, 14, 1, () => duck(p));
}
export function duck(p: Pen) {
  p.cut('#ffd95a', 'M-18-6C-16-14-8-14-2-13-2-24 4-30 11-30S23-24 21-16C20-12 18-10 18-6 17 4 8 8-2 8S-20 4-24-10Q-21-6-18-6Z', EDGE, 2.4);
  p.cut('#f0a92a', 'M-12-4Q-2-10 6-2-2 5-12-4Z');
  p.cut('#f07a2c', 'M20-23L30-20 20-16Z', EDGE, 1.8);
  p.oval(EDGE, 14, -22, 1.9, 2.3);
}

function burrow(p: Pen, bare = false) {
  p.shade(4, 4, 98, 16, 0.2);
  p.at(-58, -58, 1, () => pine(p, 84, true, 5));
  p.at(62, -52, 1, () => pine(p, 66, true, 8));
  p.cut('#8a6a5a', 'M34-104L36-142H50L52-92Z', EDGE, 2.8);
  p.cut('#f7fcfb', 'M30-138Q43-152 56-138 56-134 43-134T30-138Z', EDGE, 2.4);
  p.cut('#eef7f6', 'M-104 6C-104-62-56-114 2-114S106-62 104 6Q0 18-104 6Z', EDGE, 3);
  p.cut('#c3dae6', 'M104 6C106-62 62-112 14-114 60-88 74-40 62 10 80 9 94 8 104 6Z');
  p.cut('#a9c7da', 'M-104 6C-104-10-101-26-95-40-90-18-70-8-52-10-60 2-50 10-40 12-64 11-88 9-104 6Z');
  p.cut('#9a6242', 'M-46 12V-34C-46-66-24-80 0-80S46-66 46-34V12Q0 16-46 12Z', EDGE, 3);
  p.cut('#ffffff', 'M-54-32C-56-74-26-92 0-92S56-74 54-32C50-40 46-34 42-42 38-62 20-70 0-70S-38-62-42-42C-46-34-50-40-54-32Z', EDGE, 2.4);
  p.cut('#2f9a72', 'M-30 13V-30C-30-52-14-62 0-62S30-52 30-30V13Z', EDGE, 3);
  p.stroke('#1f6e58', 2, 'M-14 12V-56M0 12V-60M14 12V-56');
  p.lamp(0, -36, 34);
  p.pane('M-9-36A9 9 0 1 1 9-36A9 9 0 1 1-9-36Z', EDGE, 2.6);
  p.line(EDGE, 1.8, 0, -45, 0, -27);
  p.line(EDGE, 1.8, -9, -36, 9, -36);
  p.oval('#ffd04a', 20, -16, 3);
  for (const x of [-72, 72]) {
    p.lamp(x, -34, 34);
    p.pane(`M${x - 11}-34A11 11 0 1 1 ${x + 11}-34A11 11 0 1 1 ${x - 11}-34Z`, EDGE, 2.8);
    p.line(EDGE, 1.8, x, -45, x, -23);
    p.cut('#ffffff', `M${x - 15}-36Q${x}-56 ${x + 15}-36 ${x}-46 ${x - 15}-36Z`, EDGE, 2);
  }
  if (!bare) p.at(-88, 14, 0.8, () => snowman(p));
  lantern(p, 41, -56, 0.8);
}
export function snowman(p: Pen) {
  p.shade(3, 2, 22, 6);
  p.oval(EDGE, 0, -14, 19.5, 17.5);
  p.oval('#ffffff', 0, -14, 17, 15);
  p.oval(EDGE, 0, -40, 14.6, 13.6);
  p.oval('#ffffff', 0, -40, 12.2, 11.2);
  p.cut('#c3dae6', 'M4 0Q18-6 15-20 12-6 4 0ZM4-29Q14-34 11-44 9-34 4-29Z');
  p.stroke(EDGE, 2.4, 'M-18-20L-32-32M18-20L32-30');
  p.cut('#e2453b', 'M-13-31Q0-25 13-31L14-25Q0-19-14-25ZM5-25L12-24 11-10 5-13Z', EDGE, 1.8);
  p.cut('#f98b2e', 'M0-40L14-37 0-35Z', EDGE, 1.4);
  p.oval(EDGE, -4, -43, 1.7);
  p.oval(EDGE, 5, -43, 1.7);
  p.cut('#4b3a5c', 'M-14-50H14V-54H9V-68H-9V-54H-14Z', EDGE, 1.8);
}

/** A great spool, the ribbon running off it onto the path. */
export function spool(p: Pen) {
  p.shade(4, 3, 40, 10, 0.28);
  p.cut('#c98a52', 'M-34-2V-12Q-34-22 0-22T34-12V-2Q34 8 0 8T-34-2Z', EDGE, 3);
  p.cut('#e2453b', 'M-25-12V-62Q0-50 25-62V-12Q0 0-25-12Z', EDGE, 3);
  p.cut('#b02a34', 'M25-12V-62Q18-58 10-57V-6Q18-8 25-12Z');
  p.stroke('#ff8a70', 2.2, 'M-24-50Q0-38 22-50M-24-38Q0-26 22-38M-24-26Q0-14 22-26');
  p.cut('#c98a52', 'M-34-66V-74Q-34-84 0-84T34-74V-66Q34-54 0-54T-34-66Z', EDGE, 3);
  p.oval(EDGE, 0, -74, 34, 10.5);
  p.oval('#e9b57a', 0, -74, 31.5, 8.6);
  p.oval(EDGE, 0, -74, 8, 3);
}

export function cake(p: Pen) {
  p.cut('#fff6e0', 'M-16 0V-14H16V0Q0 6-16 0Z', EDGE, 2.2);
  p.cut('#f58bb0', 'M-17-13Q0-8 17-13V-18Q0-23-17-18Z', EDGE, 2);
  p.cut('#fff6e0', 'M-10-18V-28H10V-18Q0-14-10-18Z', EDGE, 2);
  p.cut('#e2453b', 'M-11-27Q0-23 11-27V-31Q0-35-11-31Z', EDGE, 1.8);
  p.line('#ffd04a', 2.6, 0, -32, 0, -40);
  p.lamp(0, -43, 18);
  p.oval(p.hour ? '#fff2a8' : '#ffb02e', 0, -43, 2.2, 3.6);
}

/** The finish. About 330 wide and 350 tall, ribbons wound round its trunk. */
export function lanternTree(p: Pen) {
  p.shade(-8, 4, 104, 19, 0.3);
  p.lamp(0, -170, 250, '#ffb24d', 0.42);
  // Branches behind the leaves.
  p.cut('#7a4a3a', 'M-92 16C-60 6-46-10-46-44-44-86-62-120-104-150L-96-160C-60-140-40-126-30-104-28-140-40-176-62-204L-50-210C-20-180-8-150-4-124 2-160 14-196 40-222L50-214C28-184 22-150 24-112 38-138 66-156 104-166L108-154C70-138 48-112 46-60 46-18 54 4 96 14 64 14 50 24 28 16 12 26-10 26-26 16-46 26-66 14-92 16Z', EDGE, 3.4);
  p.cut('#a8694c', 'M-70 12C-46 2-36-16-36-44-36-76-44-104-70-128-40-110-24-92-20-60-18-30-24-4-30 12-46 18-56 10-70 12Z');
  p.cut('#5c3430', 'M30 12C16-20 18-60 30-100 34-120 60-142 90-152 60-128 42-100 42-56 42-22 46 0 66 11 52 12 44 18 30 12Z');
  // Six ribbons wind up the trunk.
  RIBBONS.forEach((ink, i) => {
    const y = -8 - i * 15;
    const w = 42 - Math.min(i, 3) * 1.6;
    p.cut(ink, `M${-w} ${y - 4}Q0 ${y + 12} ${w} ${y - 10}V${y - 21}Q0 ${y + 1} ${-w} ${y - 15}Z`, EDGE, 1.8);
  });
  const leaf = 'night';
  for (const [x, y, r, s] of [[-118, -172, 60, 1], [112, -178, 62, 2], [-70, -232, 66, 3], [72, -238, 66, 4], [0, -276, 72, 5], [-4, -204, 62, 6], [-154, -204, 40, 7], [150, -214, 40, 8]]) crown(p, x, y, r, leaf, s);
  // Strings of lanterns.
  const hang = [[-160, -160, 1], [-128, -126, 0.9], [-92, -150, 1.1], [-58, -172, 0.86], [-26, -148, 1], [26, -158, 0.92], [60, -140, 1.1], [94, -136, 0.9], [128, -132, 1], [162, -168, 0.9], [-104, -210, 0.8], [-40, -226, 0.92], [14, -214, 0.8], [56, -222, 0.92], [110, -216, 0.86], [-66, -272, 0.76], [2, -282, 0.9], [66, -276, 0.76], [-10, -326, 0.7]];
  hang.forEach(([x, y, s], i) => {
    p.line(EDGE, 1.4, x, y - 14 * s, x, y - 34 * s);
    lantern(p, x, y, s * 1.15, RIBBONS[(i * 5) % 6]);
  });
  p.at(0, -352, 1, () => {
    p.lamp(0, 0, 60, '#ffe27a');
    const d = 'M0-24L6.500-8 23-7 10 4 14.500 20 0 11-14.500 20-10 4-23-7-6.500-8Z';
    if (p.hour) p.raw('#ffe887', d, EDGE, 3);
    else p.cut('#ffd03a', d, EDGE, 3);
  });
  // A bow at the foot.
  p.cut('#e2453b', 'M0-6C-14-24-40-26-42-10S-16 8 0-2C16 8 42 6 42-10S14-24 0-6Z', EDGE, 2.6);
  p.cut('#e2453b', 'M-4-2L-22 26-12 24-6 30 2 0ZM4-2L22 26 12 24 6 30-2 0Z', EDGE, 2.4);
  p.oval(EDGE, 0, -4, 9, 8);
  p.oval('#ff7d58', 0, -4, 6.6, 5.6);
}

export const PICTURES: Record<Place, (p: Pen, bare?: boolean) => void> = { mushroom, honey, bridge, mill, pond, burrow };
/** Room each picture needs: width, height above the foot. */
export const ROOM: Record<Place, [number, number]> = {
  mushroom: [200, 196],
  honey: [196, 194],
  bridge: [212, 110],
  mill: [210, 142],
  pond: [204, 100],
  burrow: [212, 156],
};
