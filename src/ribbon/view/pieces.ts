// The six characters. Everything is drawn for this game, from constant strings only.
import type { Piece } from '../types';

export type Mood = 'calm' | 'glad' | 'glum';
export const INK = '#3a2130';
const CREAM = '#fff4d8';

/** The order they are offered in, and the color of each one's stand and badge. */
export const PIECES: Piece[] = ['fox', 'frog', 'owl', 'hedgehog', 'bunny', 'turtle'];
export const COAT: Record<Piece, string> = {
  fox: '#2b9c93',
  frog: '#f3b62f',
  owl: '#6f4fa6',
  hedgehog: '#d4502f',
  bunny: '#4a7fd0',
  turtle: '#e58a2d',
};

const p = (d: string, fill: string, edge = 0) =>
  `<path d="${d}" fill="${fill}"${edge ? ` stroke="${INK}" stroke-width="${edge}"` : ''}/>`;
const l = (d: string, ink: string, w: number) =>
  `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${w}"/>`;
const o = (x: number, y: number, rx: number, ry: number, fill: string, edge = 0) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"${edge ? ` stroke="${INK}" stroke-width="${edge}"` : ''}/>`;
const pair = (art: string) => art + `<g transform="scale(-1 1)">${art}</g>`;

/** Two eyes `x` either side of the middle. */
function eyes(mood: Mood, x: number, y: number, r = 5) {
  const one = (side: number) => {
    const cx = side * x;
    if (mood === 'glad') return l(`M${cx - r} ${y + r * 0.5}Q${cx} ${y - r * 1.3} ${cx + r} ${y + r * 0.5}`, INK, 3.2);
    const ball = o(cx, y, r * 0.86, r * 1.14, INK) + o(cx + r * 0.24, y - r * 0.44, r * 0.34, r * 0.38, '#fff');
    if (mood === 'calm') return ball + o(cx - r * 0.3, y + r * 0.5, r * 0.18, r * 0.18, '#ffffffb0');
    return ball + l(`M${cx - side * r * 0.9} ${y - r * 2.1}L${cx + side * r * 1.1} ${y - r * 1.5}`, INK, 2.8);
  };
  return `<g class="rw-eyes">${one(-1)}${one(1)}</g>`;
}
function mouth(mood: Mood, y: number, w = 6) {
  if (mood === 'glad') return p(`M${-w} ${y}Q0 ${y + 2} ${w} ${y}Q${w * 0.8} ${y + w * 1.5} 0 ${y + w * 1.5}T${-w} ${y}Z`, '#8c2b35', 2) + o(0, y + w * 1.05, w * 0.45, w * 0.3, '#f58a80');
  if (mood === 'glum') return l(`M${-w} ${y + 4}Q0 ${y - 2} ${w} ${y + 4}`, INK, 2.4);
  return l(`M${-w} ${y}Q${-w / 2} ${y + 4} 0 ${y}Q${w / 2} ${y + 4} ${w} ${y}`, INK, 2.4);
}
const blush = (x: number, y: number, ink = '#f2785c') => pair(o(x, y, 5, 3.2, ink + '88'));

// A round coat of spines from one cheek over the top to the other.
const SPINES = `M${Array.from({ length: 27 }, (_, i) => {
  const turn = ((148 + (i * 244) / 26) * Math.PI) / 180;
  const r = i % 2 ? 46 : 37;
  return `${(Math.cos(turn) * r).toFixed(1)} ${(-71 + Math.sin(turn) * r * 0.92).toFixed(1)}`;
}).join('L')}L18-46H-18Z`;

// Foot at 0,0. Heads sit around y -72. `body` is drawn first, then `head`.
interface Look {
  body: string;
  head(mood: Mood): string;
}
const LOOKS: Record<Piece, Look> = {
  fox: {
    body:
      p('M12-10C30-6 45-18 46-36 47-48 42-55 36-62 35-50 32-44 26-38 19-31 15-24 8-20Z', '#ef7b2d', 3) +
      p('M46-36C47-48 42-55 36-62 35.500-54 34-49 31-44 36-46 41-42 46-36Z', CREAM) +
      p('M15-13C28-13 38-21 41-33 34-25 25-20 14-19Z', '#c9531f') +
      p('M-19-3C-25-24-17-46 0-46S25-24 19-3Q0 5-19-3Z', '#ef7b2d', 3) +
      p('M-10-1C-13-18-8-32 0-32S13-18 10-1Q0 3-10-1Z', CREAM) +
      p('M12-1C19-14 19-30 12-41 22-34 23-14 18-3Z', '#c9531f') +
      pair(p('M15-37C24-34 26-22 21-15 17-12 13-15 14-20Z', '#5a2b2c', 2.4)) +
      pair(o(9, -1, 8, 4.600, '#5a2b2c', 2.4)),
    head: (mood) =>
      pair(
        p('M-33-80L-36-111Q-36-117-31-114L-9-97Z', '#ef7b2d', 3) + p('M-29-88L-31-105-15-95Z', '#5a2b2c') + p('M-31-105L-26-94-29-88Z', '#8a3f34'),
      ) +
      p('M-36-70C-36-91-19-100 0-100S36-91 36-70C36-61 25-55 14-49 6-45-6-45-14-49-25-55-36-61-36-70Z', '#ef7b2d', 3) +
      p('M-30-83C-22-96-8-98 4-97-8-94-18-90-25-79Z', '#ffa54e') +
      p('M-34.500-69C-24-73-13-70-7-61Q0-54 7-61C13-70 24-73 34.500-69 33-61 24-56 14-50.500 6-47-6-47-14-50.500-24-56-33-61-34.500-69Z', CREAM) +
      p('M-3-97Q0-84 3-97Z', CREAM) +
      eyes(mood, 14, -73, 5.4) +
      blush(24, -63) +
      p('M-5.500-62Q0-66 5.500-62 4-56.500 0-56 -4-56.500-5.500-62Z', INK) +
      mouth(mood, -54, 5) +
      p('M-21-46Q0-37 21-46L23-38Q0-28-23-38Z', '#2b9c93', 2.600) +
      p('M8-39L20-35 21-15 14-19 8-13Z', '#2b9c93', 2.600) +
      l('M-18-42Q0-34 18-42M12-32L17-31', '#7fd6c4', 2),
  },
  frog: {
    // A yellow raincoat, buttoned up.
    body:
      pair(p('M9-10C28-14 32-4 27 0 20 4 9 3 6 0Z', '#5cae3c', 3) + l('M18-1L20-5M23-1L24-4', '#2f7030', 1.800)) +
      p('M-23-5C-25-26-17-45 0-45S25-26 23-5Q0 4-23-5Z', '#ffc93c', 3) +
      p('M10-1C18-14 19-30 11-42 23-33 25-15 22-5Z', '#e09a1c') +
      p('M-18-8C-20-24-14-38-6-41-13-30-15-20-14-6Z', '#ffe58c') +
      l('M0-40V-2', '#b36c14', 2.200) + o(-5, -28, 2.400, 2.400, '#b36c14') + o(-5, -15, 2.400, 2.400, '#b36c14') +
      pair(p('M17-37C27-32 29-22 26-14L17-15C18-22 18-26 14-31Z', '#ffc93c', 2.600) + o(22, -12, 5, 4.500, '#5cae3c', 2.400)),
    head: (mood) =>
      p('M-38-66C-40-82-28-90-14-90H14C28-90 40-82 38-66 36-52 20-46 0-46S-36-52-38-66Z', '#6cc044', 3) +
      pair(o(-20, -91, 13.500, 13.500, '#6cc044', 3)) +
      p('M-31-88H31V-75H-31Z', '#6cc044') +
      p('M-32-76C-28-86-14-88 0-88-12-84-24-80-28-68Z', '#a3e06b') +
      p('M-34-60C-24-52-10-52 0-52S24-52 34-60C28-50 16-47 0-47S-28-50-34-60Z', '#d9f0a0') +
      pair(o(-20, -92, 9.500, 9.500, '#fffbe8')) +
      eyes(mood, 19, -91.500, 6) +
      blush(28, -66, '#e8843c') +
      pair(o(3, -72, 1.300, 1.600, '#2f7030')) +
      (mood === 'glad'
        ? p('M-20-66Q0-61 20-66 14-51 0-51T-20-66Z', '#8c2b35', 2.600) + o(0, -54.500, 8, 3.200, '#f58a80')
        : mood === 'glum'
          ? l('M-15-57Q0-65 15-57', INK, 2.800)
          : l('M-20-65Q0-52 20-65', INK, 2.800)) +
      // A leaf for a hat.
      p('M-15-101C-8-114 12-116 24-104 12-96-4-95-15-101Z', '#2f8a4c', 2.600) + l('M-13-101Q4-108 20-104M-15-101L-21-98', '#a3e06b', 1.800),
  },
  owl: {
    body:
      pair(p('M4-2L3 4M9-3V4M14-2L15 3', 'none') + l('M5-3L3 3M9-3V4M13-3L15 3', '#e8932c', 3.400)) +
      p('M-25-22C-26-42-14-50 0-50S26-42 25-22C24-6 12 0 0 0S-24-6-25-22Z', '#7d5bb4', 3) +
      p('M-15-20C-16-36-8-42 0-42S16-36 15-20C14-8 8-3 0-3S-14-8-15-20Z', '#f3dcb9') +
      l('M-8-30q4 4 8 0t8 0M-11-22q3.500 4 7 0t7 0 7 0M-8-14q4 4 8 0t8 0', '#c08a58', 2) +
      pair(p('M-22-40C-36-34-36-14-26-6-20-12-17-24-17-34Z', '#5b3e8e', 3) + l('M-29-28Q-26-22-28-14M-24-30Q-21-22-24-13', '#a184d3', 1.800)),
    head: (mood) =>
      p('M-34-68C-36-80-38-94-34-108-24-104-17-101-11-98H11C17-101 24-104 34-108 38-94 36-80 34-68 31-53 16-46 0-46S-31-53-34-68Z', '#7d5bb4', 3) +
      pair(p('M-32-101C-26-98-20-96-15-95-22-92-28-87-32-80-34-88-34-94-32-101Z', '#a184d3')) +
      p('M-8-97L0-86 8-97Z', '#5b3e8e') +
      pair(p('M-1-74C-1-86-10-89-17-88-28-87-32-78-31-69-30-58-20-53-12-55-5-57-1-64-1-74Z', '#f3dcb9')) +
      pair(o(-15.500, -72, 13, 13, '#fffbe8', 3.200) + l('M-26-79A13 13 0 0 1-16-85', '#ffd76a', 2.400)) +
      l('M-3-75Q0-78 3-75', INK, 3) +
      eyes(mood, 15, -71.500, 7) +
      p('M-5.500-66Q0-70 5.500-66L0-54Z', '#f59d2f', 2.400) +
      (mood === 'glad' ? p('M-4-59L0-50 4-59Z', '#8c2b35', 2) : '') +
      // A small red bow tie.
      p('M0-44L-13-50V-37ZM0-44L13-50V-37Z', '#dd4038', 2.400) + o(0, -44, 3.600, 3.600, '#ff7a5e', 2),
  },
  hedgehog: {
    body:
      p('M-25-24C-31-20-29-16-33-11-27-11-27-6-28-2-22-4-18 1-14 3H14C18 1 22-4 28-2 27-6 27-11 33-11 29-16 31-20 25-24 24-40 14-48 0-48S-24-40-25-24Z', '#7c4a35', 3) +
      p('M-17-3C-20-24-12-41 0-41S20-24 17-3Q0 5-17-3Z', '#f4cf9d', 2.400) +
      p('M8-1C14-14 13-28 7-39 18-32 19-14 15-3Z', '#dba871') +
      pair(p('M13-32C21-30 22-22 18-17 14-15 11-18 11-22Z', '#f4cf9d', 2.400)) +
      pair(o(9, 0, 7.600, 4.400, '#c9854f', 2.400)),
    head: (mood) =>
      p(SPINES, '#7c4a35', 3) +
      l('M-36-66L-30-64M-32-78L-26-73M-23-88L-19-81M-11-94L-9-87M4-95L4-88M17-90L14-83M28-80L23-75M36-68L30-66', '#b87a52', 2.600) +
      p('M-30-66C-29-81-16-86-8-80Q0-74 8-80C16-86 29-81 30-66 31-54 16-46 0-46S-31-54-30-66Z', '#f4cf9d', 2.600) +
      p('M-25-73C-20-81-12-81-8-76-14-77-20-75-23-68Z', '#ffe6c2') +
      pair(o(-31, -73, 6.500, 6.500, '#c9854f', 2.400)) +
      eyes(mood, 13, -67, 5.200) +
      blush(22, -58) +
      o(0, -60, 5.600, 4.600, INK) + o(-1.600, -61.600, 1.800, 1.200, '#ffffffa0') +
      mouth(mood, -53, 4.500) +
      // An acorn cap, stalk up.
      p('M-20-90C-19-104-10-109 0-109S19-104 20-90Q0-83-20-90Z', '#d4502f', 2.800) +
      l('M-17-95Q0-89 17-95M-13-101Q0-96 13-101', '#f58b5a', 2) + l('M0-109Q1-115 6-117', INK, 4),
  },
  bunny: {
    body:
      o(17, -9, 8, 8, '#fffdf2', 2.600) +
      p('M-19-3C-25-24-17-46 0-46S25-24 19-3Q0 5-19-3Z', '#f7e6d6', 3) +
      // Blue dungarees.
      p('M-20-3C-22-10-22-16-21-22Q0-15 21-22C22-16 22-10 20-3Q0 5-20-3Z', '#4a7fd0', 2.600) +
      p('M-11-20L-10-33H10L11-20Q0-16-11-20Z', '#4a7fd0', 2.400) +
      l('M-10-32L-17-42M10-32L17-42', '#4a7fd0', 4) + l('M0-15V1M-17-9Q-10-7-6-10M6-10Q10-7 17-9', '#2c558f', 1.800) +
      pair(o(7, -30, 1.900, 1.900, '#ffd23e')) +
      pair(p('M16-37C24-34 26-24 22-18 18-15 14-18 14-22Z', '#f7e6d6', 2.400)) +
      pair(o(9, 0, 8.500, 4.600, '#f7e6d6', 2.400)),
    head: (mood) =>
      pair(
        p('M-20-86C-30-98-31-126-22-131-12-134-5-112-6-92Z', '#f7e6d6', 3) + p('M-19-93C-25-104-25-121-20-124-14-125-10-110-10-97Z', '#f29a97'),
      ) +
      p('M-34-68C-34-88-18-97 0-97S34-88 34-68C34-54 18-46 0-46S-34-54-34-68Z', '#f7e6d6', 3) +
      p('M-29-77C-24-90-12-94 0-94-12-90-20-85-24-71Z', '#fffdf2') +
      p('M-19-58C-14-64-6-64 0-59 6-64 14-64 19-58 16-50 8-47.500 0-47.500S-16-50-19-58Z', '#fffdf2') +
      eyes(mood, 14, -73, 5.600) +
      blush(24, -62, '#ef7f86') +
      p('M-4.500-65Q0-68 4.500-65 3-60 0-60T-4.500-65Z', '#e0626c', 1.800) +
      mouth(mood, -57, 5) +
      l('M-24-57L-38-60M-24-53L-37-51M24-57L38-60M24-53L37-51', '#b99a88', 1.600) +
      // A daisy behind one ear.
      `<g transform="translate(21 -91)">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-6" rx="4" ry="5.500" fill="#ffd23e" stroke="${INK}" stroke-width="1.800" transform="rotate(${a})"/>`).join('')}${o(0, 0, 3.600, 3.600, '#e8762c')}</g>`,
  },
  turtle: {
    body:
      p('M-31-18C-32-38-18-50 0-50S32-38 31-18C30-5 16 1 0 1S-30-5-31-18Z', '#b5612a', 3) +
      l('M-27-32L-19-27M27-32L19-27M-29-14L-21-14M29-14L21-14', '#e9a25a', 3) +
      p('M-18-3C-22-22-14-42 0-42S22-22 18-3Q0 4-18-3Z', '#ffe2a0', 2.600) +
      l('M-15-27Q0-22 15-27M-17-14Q0-9 17-14', '#dba14d', 2.200) +
      pair(p('M17-33C28-30 31-20 26-14 21-11 16-15 15-20Z', '#3fa899', 2.600)) +
      pair(o(11, 0, 8.500, 5, '#3fa899', 2.600) + l('M8 1V4M12 1V4', '#1d6a66', 1.600)),
    head: (mood) =>
      p('M-31-69C-31-86-17-94 0-94S31-86 31-69C31-54 17-45 0-45S-31-54-31-69Z', '#4fbfa9', 3) +
      p('M-26-74C-22-86-10-90 2-90-10-86-18-80-21-68Z', '#93e3c6') +
      p('M-27-60C-18-52 18-52 27-60 23-50 12-46 0-46S-23-50-27-60Z', '#cdf0cf') +
      eyes(mood, 13, -71, 5.400) +
      blush(22, -61, '#f2785c') +
      pair(o(2.600, -62, 1.200, 1.500, '#1d6a66')) +
      mouth(mood, -56, 7) +
      // A straw hat.
      p('M-41-84C-34-92-20-88 0-88S34-92 41-84C34-75 18-77 0-77S-34-75-41-84Z', '#f6cf63', 2.800) +
      p('M-22-86C-22-104-13-109 0-109S22-104 22-86Q0-80-22-86Z', '#f6cf63', 2.800) +
      p('M-22.500-92Q0-85 22.500-92V-85Q0-78-22.500-85Z', '#d4502f', 2) +
      l('M-15-99Q0-95 15-99M-32-83Q-26-82-24-81M32-83Q26-82 24-81', '#c9912f', 2),
  },
};

/** A chunky pawn on a painted wooden stand. The stand touches the ground at 0,0. */
export function pawn(id: Piece, mood: Mood = 'calm') {
  const coat = COAT[id];
  const look = LOOKS[id];
  return `<g stroke-linecap="round" stroke-linejoin="round"><path d="M-31-7V1A31 10.500 0 0 0 31 1V-7Z" fill="${coat}" stroke="${INK}" stroke-width="3"/><path d="M-29 2A29 9 0 0 0 29 2L29-2A29 9 0 0 1-29-2Z" fill="${INK}" opacity=".25"/><ellipse cy="-7" rx="31" ry="10" fill="${coat}" stroke="${INK}" stroke-width="3"/><path d="M-25-9A26 7 0 0 1 10-14" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2.600"/><g class="rw-figure" transform="translate(0 -9)">${look.body}<g class="rw-head">${look.head(mood)}</g></g></g>`;
}
export const PAWN_BOX = '-50 -145 100 162';

/** Just the face, for badges. */
export const face = (id: Piece, mood: Mood = 'calm') =>
  `<g stroke-linecap="round" stroke-linejoin="round" transform="translate(0 ${id === 'bunny' ? 84 : 77}) scale(${id === 'bunny' ? 0.92 : 1})">${LOOKS[id].head(mood)}</g>`;
export const FACE_BOX = '-50 -50 100 100';
