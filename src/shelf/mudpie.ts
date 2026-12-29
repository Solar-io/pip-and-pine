import { at, cut, line, paper } from './ink';
import { coal, cream, dot, repeat, title } from './print';

const dirt = '#8a4f2c', deep = '#4c2718', wet = '#6b3a22', crust = '#e9a548', brown = '#b8702b', sun = '#ffc21a', shade = '#d98f12';
const inked = (ink: string, d: string, w = 6) => `<path fill="${ink}" stroke="${coal}" stroke-width="${w}" stroke-linejoin="round" d="${d}"/>`;

// A late-summer field, flags out, the whole valley watching.
function field() {
  const flags = ['#e8482c', cream, '#1f8a8c', sun];
  const string = (x: number, y: number, dx: number, sag: number, n: number, from: number) =>
    line('#7a3d22', 2.5, `M${x} ${y}Q${x + dx / 2} ${y + sag * 2} ${x + dx} ${y}`) +
    repeat(n, (i) => {
      const t = (i + 0.5) / n;
      return at(x + dx * t, y + sag * 4 * t * (1 - t), (0.5 - t) * 22, 1, cut(flags[(i + from) % 4], 'M-7 0H7L0 17Z'));
    });
  return paper('#ffc777') + dot(152, 214, 158, '#ffd48b') + dot(152, 214, 124, '#ffe1a2') + dot(152, 214, 90, '#fff0c4') +
    cut('#e79a5a', 'M0 252Q44 214 96 236T196 226 300 240V330H0Z') +
    cut('#7fa04f', 'M0 268Q70 238 148 262T300 256V392H0Z') + cut('#5f8a43', 'M0 322Q70 306 150 318T300 312V392H0Z') +
    repeat(11, (i) => at(4 + i * 29, 268 - (i * 37) % 11, 0, 0.5 + ((i * 7) % 5) * 0.08, cut('#4f7a3d', 'M-16 0Q-30-16-14-30-10-50 6-46 26-44 22-24 32-6 16 0Z') + cut('#6b9446', 'M-12-10Q-20-24-6-32 0-44 10-38 2-24 8-10Z'))) +
    string(-6, 104, 156, 12, 8, 0) + string(150, 104, 156, 12, 8, 1);
}
// The biggest mud pie in the county, and what has just come out of it.
function dish() {
  return cut(coal, 'M4 306H296L268 392H32Z') + cut('#1f8a8c', 'M12 306H288L262 392H38Z') + cut('#176d73', 'M12 306H288L284 320H17Z') +
    repeat(9, (i) => line('#3ba3a0', 5, `M${40 + i * 27.5} 328L${52 + i * 24.5} 384`)) +
    `<ellipse cx="150" cy="303" rx="143" ry="27" fill="${coal}"/>` +
    repeat(26, (i) => {
      const a = (i / 26) * Math.PI * 2;
      return dot(150 + Math.cos(a) * 128, 301 + Math.sin(a) * 19, 13, coal);
    }) +
    repeat(26, (i) => {
      const a = (i / 26) * Math.PI * 2;
      return dot(150 + Math.cos(a) * 128, 300 + Math.sin(a) * 19, 10.5, i % 2 ? crust : '#f3b95f');
    }) +
    `<ellipse cx="150" cy="300" rx="121" ry="16" fill="${brown}"/><ellipse cx="150" cy="301" rx="115" ry="13.5" fill="${deep}"/>`;
}
function splash() {
  // Behind the truck: a crown of mud, thrown up and to the left.
  return inked(wet, 'M52 302C46 268 34 262 22 236 44 248 56 254 66 266 62 236 52 222 58 196 74 222 84 238 92 256 98 236 104 226 118 210 118 238 126 252 140 262 156 250 170 246 188 246 178 262 176 272 190 280 208 272 226 270 246 256 238 280 230 290 226 303Z', 5) +
    cut(dirt, 'M58 300C52 272 44 262 36 248 52 256 62 266 72 284 70 252 62 236 62 214 78 238 86 256 96 280 100 250 106 240 113 226 116 250 124 264 142 276 156 264 164 258 176 254 168 268 170 280 186 290 204 284 216 280 232 270 226 288 222 294 218 302Z') +
    line('#c98b56', 4, 'M64 226Q74 248 80 272M112 240Q108 262 112 282M40 254Q54 264 62 284');
}
const drop = (x: number, y: number, a: number, s: number) => at(x, y, a, s, inked(wet, 'M0-15C10-4 11 8 0 11-11 8-10-4 0-15Z', 4) + dot(-3, 3, 2.6, '#c98b56'));
const wheel = (x: number, y: number, s: number) =>
  at(x, y, 0, s, repeat(14, (i) => at(0, 0, (i * 360) / 14, 1, `<rect x="-8" y="-45" width="16" height="16" rx="4" fill="${coal}"/>`)) +
    dot(0, 0, 38, coal) + dot(0, 0, 33, '#3b3033') + dot(0, 0, 24, '#53464a') + dot(0, 0, 20, coal) + dot(0, 0, 17, cream) + dot(0, 0, 11, sun) +
    repeat(5, (i) => dot(Math.cos((i * Math.PI * 2) / 5) * 6.5, Math.sin((i * Math.PI * 2) / 5) * 6.5, 1.9, coal)) + dot(0, 0, 3, coal) +
    cut('#d9c79c', 'M-15 8A17 17 0 0 0 15 8 20 20 0 0 1-15 8Z'));

function driver() {
  // A hedgehog with her goggles down, having the best day of the year.
  return inked('#5a3424', 'M-24 8L-31 2-25-3-32-12-23-14-26-25-15-23-13-33-4-27 4-35 9-25 17-26 17-15 10 14-10 18Z', 4) +
    inked('#f2c793', 'M-9-14Q6-24 17-12L27-2Q29 3 23 6 14 16 1 15-10 10-9-14Z', 4) + dot(27, 0, 4.6, coal) +
    line(coal, 7, 'M-14-10L16-13') + line('#e8482c', 3.6, 'M-14-10L16-13') +
    inked('#bff0ea', 'M-1-17H17Q20-11 17-5H1Q-3-10-1-17Z', 4) + dot(9, -10, 3.4, coal) + dot(10.4, -11.4, 1.2, '#fff') +
    line(coal, 3, 'M9 6Q15 9 20 5');
}
function truck() {
  const body = 'M-104 4L-100-28H-34L-24-64Q-22-69-16-69H24Q30-69 33-65L52-30 92-24Q102-22 104-12L106 12Q106 19 98 19H-96Q-104 18-104 4Z';
  return line(coal, 13, 'M-62 22L-52 34M62 22L56 34') + line('#a99a88', 6, 'M-62 22L-52 34M62 22L56 34') +
    // Bed rail, roof lamps and a flag on the whip.
    line(coal, 11, 'M-46-28V-58H-86L-92-28') + line(cream, 5, 'M-46-28V-58H-86L-92-28') +
    line(coal, 4, 'M-96-26Q-100-60-104-84') + inked('#e8482c', 'M-104-86Q-122-94-138-86-130-79-134-68-116-68-101-73Z', 4) +
    repeat(3, (i) => inked('#fff6c8', `M${-6 + i * 14}-70a6 6 0 0 1 12 0Z`, 4)) +
    inked(sun, body, 7) + cut(shade, 'M-101 2H105L105 12Q105 16 98 16H-96Q-101 15-101 2Z') +
    cut('#ffe07a', 'M-97-25H-32L-22-62Q-20-66-15-66H23L-14-62-26-20-97-19ZM54-27L90-21Q97-20 99-14L52-21Z') +
    // The window, and who is in it.
    inked('#2f6a72', 'M-16-60H20L38-30H-24Z', 5) + cut('#5fa9a8', 'M-14-57H-2L-14-33H-20Z') + at(6, -39, 6, 0.98, driver()) + line(coal, 6, 'M-25-29H40') +
    cut(cream, 'M-101-14H-46L-38-4H104V3H-42L-50-7H-102Z') + dot(-6, -2, 17, coal) + dot(-6, -2, 14, cream) + cut(coal, 'M-11-9L-4-13H-1V6H3V10H-12V6H-7V-6L-11-4Z') +
    inked('#fff6c8', 'M92-17H102L104-6H93Z', 4) + inked('#efe4cf', 'M98 2H114Q118 9 113 17H96Z', 5) +
    cut(wet, 'M-103 6Q-92-4-86 6-78 12-70 4-60-2-54 10-46 18-34 12-24 6-18 18H-96Q-103 17-103 6ZM40 18Q46 6 56 12 66 2 76 10 86 6 92 18Z') +
    // Arches.
    cut(coal, 'M-100 22A42 38 0 0 1-22 22ZM22 22A42 38 0 0 1 100 22Z') + wheel(-61, 40, 1.03) + wheel(61, 40, 1.03);
}
export const mudpie = () =>
  field() + dish() + splash() + at(158, 198, -17, 1, truck()) +
  // In front: more mud than is strictly necessary.
  inked(wet, 'M70 306C60 290 48 288 38 276 58 278 70 280 82 288 80 272 76 264 82 250 94 268 102 280 116 284 132 276 142 276 156 268 152 284 158 292 172 296 184 290 194 290 206 284 200 296 196 302 184 309 150 318 104 317 70 306Z', 5) +
  cut(dirt, 'M78 304C72 294 64 290 56 284 70 286 80 290 90 296 90 280 86 274 86 264 96 280 106 290 120 292 132 286 140 284 148 278 146 292 156 300 174 304 146 312 106 312 78 304Z') +
  drop(24, 206, -38, 0.9) + drop(42, 172, -20, 0.62) + drop(10, 262, -56, 0.6) + drop(262, 262, 40, 0.86) + drop(282, 232, 30, 0.55) + drop(248, 288, 62, 0.5) +
  title('MUDPIE', '#8f2f1c', 244, 26, 46, 8) + title('DERBY', '#8f2f1c', 132, 77, 27, 3);
