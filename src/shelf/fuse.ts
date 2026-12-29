import { at, cut, glint, gold, line, mirror, paper } from './ink';
import { coal, cream, dot, orange, rays, repeat, title } from './print';

const inked = (ink: string, d: string, w = 7) => `<path fill="${ink}" stroke="${coal}" stroke-width="${w}" stroke-linejoin="round" d="${d}"/>`;
const eyes = (look: number) =>
  repeat(2, (i) => at(i ? 21 : -21, 6, 0, 1, `<ellipse rx="9.5" ry="12.5" fill="${coal}"/>` + dot(look * 3.4, -4.5, 3.8, '#fff')));
// Each courier wears the round's own colours: a peaked cap, a brass badge and a knotted scarf.
const cap = (ink: string, lit: string, brim: string) =>
  inked(ink, 'M-57-8Q-62-66 0-67 62-66 57-8 0-29-57-8Z') + cut(lit, 'M-47-24Q-46-58-2-60-34-52-34-28Z') +
  inked(brim, 'M-60-7Q0-46 60-7 62 5 48 0 0-22-48 0-62 5-60-7Z', 6) + dot(0, -41, 14, coal) + dot(0, -41, 9.5, gold) + dot(-3, -44, 3, cream);
const scarf = (coat: string, ink: string, lit: string) =>
  inked(coat, 'M-40 58Q-72 74-74 130H74Q72 74 40 58Z') + inked(ink, 'M-45 49Q0 74 45 49L49 68Q0 95-49 68Z') + line(lit, 5, 'M-33 65Q0 78 34 65');

function fox() {
  return inked('#e2501f', 'M-52-22-62-93Q-24-84-10-46ZM52-22 62-93Q24-84 10-46Z') + cut('#5b1d22', 'M-45-42-52-79Q-32-72-23-48ZM45-42 52-79Q32-72 23-48Z') +
    scarf('#123f8c', '#1f6fd6', '#6db4ff') +
    inked('#f26a2a', 'M0-60C44-60 62-30 60 2 78 14 70 32 50 40 34 58 14 63 0 63-14 63-34 58-50 40-70 32-78 14-60 2-62-30-44-60 0-60Z') +
    cut(cream, 'M0 16Q22 0 47 19 57 27 45 38 28 58 0 58-28 58-45 38-57 27-47 19-22 0 0 16Z') + cut('#ff9d8a', 'M-52 22h15l-4 12h-10ZM52 22H37l4 12h10Z') +
    eyes(1) + cut(coal, 'M-10 23Q0 17 10 23 9 32 0 34-9 32-10 23Z') + inked('#b52a2f', 'M-15 40Q0 46 15 40 13 56 0 56-13 56-15 40Z', 4) +
    cap('#1f6fd6', '#6db4ff', '#123f8c');
}
function hare() {
  const ear = inked('#efd9b0', 'M-16 4Q-34-78-4-101 27-78 15 4Z') + cut('#f29a92', 'M-8-4Q-18-62-3-82 13-62 7-4Z') + cut('#a8743f', 'M-15-80Q-10-93-4-97 5-91 11-79-2-88-15-80Z');
  return at(-25, -43, -9, 0.78, ear) + at(31, -41, 27, 0.86, ear) + scarf('#8d1f22', '#dc3a2c', '#ff9a86') +
    inked('#f6e3bd', 'M0-60C42-60 60-32 59 0 74 14 66 33 50 40 36 59 14 63 0 63-14 63-36 59-50 40-66 33-74 14-59 0-60-32-42-60 0-60Z') +
    cut('#fff8e3', 'M0 20Q20 10 38 25 46 44 24 53 0 62-24 53-46 44-38 25-20 10 0 20Z') + cut('#ffac9c', 'M-54 20h16l-4 13h-10ZM54 20H38l4 13h10Z') +
    eyes(-1) + cut('#e2574c', 'M-9 23Q0 18 9 23 7 31 0 33-7 31-9 23Z') + inked('#b52a2f', 'M-14 40Q0 45 14 40 12 56 0 56-12 56-14 40Z', 4) + cut('#fff', 'M-5 42H5V48H-5Z') +
    cap('#dc3a2c', '#ff9a86', '#8d1f22');
}
// The firepot: a squat clay jar, a brass belt with an apple on it, and not much string left.
const pot = () =>
  inked('#1c3f4b', 'M-73 6C-73-34-42-52-29-56H29C42-52 73-34 73 6 73 48 40 71 0 71-40 71-73 48-73 6Z', 9) +
  cut('#2f6472', 'M-62 0C-60-30-38-43-24-47-40-32-46-16-46-2Z') + cut('#122c37', 'M50-34C74-8 74 40 32 61 58 34 60 0 50-34Z') +
  inked(gold, 'M-73 2Q0 32 73 2 74 18 69 30 0 58-69 30-74 18-73 2Z', 6) + cut('#ffe29a', 'M-66 9Q-30 22-4 23V29Q-36 27-66 15Z') +
  dot(0, 32, 21, coal) + dot(0, 32, 16, cream) +
  cut('#d8372b', 'M0 24Q9 18 12 28 11 43 0 42-11 43-12 28-9 18 0 24Z') + cut('#2f8a4e', 'M0 23Q1 15 10 16 9 23 0 23Z') +
  inked('#d98a35', 'M-35-72H35V-52H-35Z', 7) + cut('#ffc777', 'M-29-68H29V-62H-29Z');

export function fuse() {
  const crate = inked('#d58a3f', 'M-30-30H30V30H-30Z', 6) + cut('#8e4a24', 'M-23-23H23V23H-23Z') + line('#eeb066', 9, 'M-20 20 20-20') + line('#eeb066', 9, 'M-22-23V23M22-23V23');
  return paper('#762c29') + rays(151, 214, 105, '#c6472a') +
    cut(orange, 'M0 134 92 173 75 106 138 158 196 109 205 165 300 101 249 212 300 225 246 269 290 354 190 314 140 380 87 308 0 334 63 247 0 218 70 204Z') +
    cut(gold, 'M0 155 113 203 104 142 153 187 190 138 195 198 273 153 219 240 272 253 218 273 254 319 170 289 91 355 108 280 26 299 95 236Z') +
    cut('#4b1b22', 'M0 330Q150 302 300 330V380H0Z') +
    mirror(at(22, 332, -7, 0.98, crate) + at(-2, 290, 9, 0.7, crate)) +
    at(78, 229, -9, 0.9, fox()) + at(223, 231, 7, 0.9, hare()) +
    at(150, 311, 0, 0.86, pot()) +
    line(coal, 13, 'M150 250C143 232 159 224 152 202') + line('#f1c98c', 5, 'M150 250C143 232 159 224 152 202') +
    at(152, 180, 8, 1.35, cut(orange, 'M0-27 6-10 23-15 13 0 24 13 7 10 0 27-7 10-24 13-13 0-23-15-6-10Z') + cut(gold, 'M0-18 4-6 15-9 8 0 15 9 5 7 0 18-5 7-15 9-8 0-15-9-4-6Z') + dot(0, 0, 6, cream)) +
    glint(118, 134, 7, cream) + glint(181, 143, 5, cream) +
    title('FUSE', cream, 173, 24, 44, 5) + title('RUN', cream, 124, 77, 31, 0);
}
