import { at, cut, glint, gold, line, paper } from './ink';
import { bird, coal, cream, dot, repeat, title } from './print';

const fur = '#b9622b', shade = '#7d3823', light = '#f0a552', milk = '#fff1d2', paw = '#5b2724';
const coral = '#ff5a48', fold = '#c9343c', aqua = '#46dfe6', sea = '#12a3c2', deep = '#0a5a80', olive = '#7fb03c', moss = '#3c6f3c';
const inked = (ink: string, d: string, w = 6) => `<path fill="${ink}" stroke="${coal}" stroke-width="${w}" stroke-linejoin="round" d="${d}"/>`;
const round = (ink: string, w: number, d: string) => `<path stroke="${ink}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`;
const limb = (ink: string, w: number, d: string) => round(coal, w + 9, d) + round(ink, w, d);
const n = (v: number) => Math.round(v * 10) / 10;
const pearl = (x: number, y: number, r: number) => dot(x, y, r + 2.6, coal) + dot(x, y, r, '#ffe3d6') + dot(x - r * .16, y - r * .16, r * .74, '#fffdf4') + dot(x - r * .32, y - r * .38, r * .24, '#fff');

const X = 146, Y = 238, R = 84; // the loop

// Noon, going past very fast.
function noon() {
  const wedge = (i: number) => {
    const a = i * Math.PI / 12 - .06, b = a + Math.PI / 24;
    return `M${X} ${Y}L${n(X + Math.cos(a) * 420)} ${n(Y + Math.sin(a) * 420)} ${n(X + Math.cos(b) * 420)} ${n(Y + Math.sin(b) * 420)}Z`;
  };
  const stack = (x: number, w: number, top: number, trunk: string, leaf: string, lit: string) =>
    cut(trunk, `M${x - w * .4} 290C${x - w * .3} ${top + 80} ${x - w * .5} ${top + 40} ${x - w * .4} ${top}H${x + w * .4}C${x + w * .5} ${top + 40} ${x + w * .3} ${top + 90} ${x + w * .44} 290Z`) +
    cut(leaf, `M${x - w * .62} ${top + 12}Q${x - w * .8} ${top - 6} ${x - w * .5} ${top - 10} ${x - w * .4} ${top - 30} ${x - w * .1} ${top - 24} ${x + w * .2} ${top - 38} ${x + w * .4} ${top - 16} ${x + w * .74} ${top - 14} ${x + w * .62} ${top + 12} ${x + w * .3} ${top + 24} ${x} ${top + 14} ${x - w * .3} ${top + 26} ${x - w * .62} ${top + 12}Z`) +
    cut(lit, `M${x - w * .5} ${top - 2}Q${x - w * .4} ${top - 24} ${x - w * .08} ${top - 17} ${x - w * .3} ${top - 12} ${x - w * .5} ${top - 2}Z`);
  return paper('#26b3cb') + cut('#5fd0d2', repeat(24, wedge)) + dot(X, Y, 128, '#a5e8d2') + dot(X, Y, 112, '#dcf5c8') + dot(X, Y, 98, '#fff4bd') +
    stack(22, 58, 176, '#2f9fae', '#2aa67d', '#6fdc84') + stack(280, 62, 162, '#2f9fae', '#2aa67d', '#6fdc84') +
    cut(sea, 'M0 270H300V380H0Z') + cut('#5fe0dc', 'M0 270H64Q40 276 0 277ZM300 270H232Q260 277 300 278Z');
}

// A great shell with the river running round the inside of it.
function half(side: 1 | -1) {
  const arc = (r: number) => `M${X} ${Y - r}A${r} ${r} 0 0 ${side > 0 ? 1 : 0} ${X} ${Y + r}`;
  const stripe = n((Math.PI * R) / 8);
  const ring = (ink: string, r: number, w: number, dash = '', cap = 'butt') => `<path stroke="${ink}" stroke-width="${w}" stroke-linecap="${cap}"${dash && ` stroke-dasharray="${dash}"`} d="${arc(r)}"/>`;
  return repeat(8, (i) => {
    const a = -Math.PI / 2 + side * (i + .5) * Math.PI / 8, x = n(X + Math.cos(a) * (R + 16)), y = n(Y + Math.sin(a) * (R + 16));
    return dot(x, y, 11, coal) + dot(x, y, 7, i % 2 ? '#ffb52e' : milk);
  }) +
    ring(coal, R, 38) + ring(milk, R, 29) + ring('#ffb52e', R, 29, `${stripe} ${stripe}`) + ring('#ffffff80', R + 9, 4) + ring('#b5522a59', R - 10, 9) +
    ring(coal, R - 21, 19) + ring('#21a9d0', R - 21, 11) + ring(aqua, R - 23, 5) + ring('#fff', R - 18, 2.6, '26 15 8 18', 'round');
}

function towel() {
  const spot = (t: number, v: number) => `${n(20 - 128 * t)} ${n(-28 - 30 * t + 9 * Math.sin(t * 6.6) + v * (13 + 8 * t))}`;
  const run = (a: number, b: number, v: number) => Array.from({ length: 9 }, (_, i) => spot(a + (b - a) * i / 8, v)).join(' ');
  const band = (a: number, b: number, top = -1) => `M${run(a, b, top)} ${run(b, a, 1)}Z`;
  return repeat(6, (i) => { const [x, y] = spot(1, -.86 + i * .345).split(' ').map(Number); return line(coal, 8, `M${x} ${y}l-10-3`) + line(milk, 3.6, `M${x} ${y}l-10-3`); }) +
    inked(coral, band(0, 1)) + repeat(4, (i) => cut(milk, band(.1 + i * .235, .1 + i * .235 + .125))) + cut(fold + '66', band(0, 1, .35)) + line(coal, 5, band(0, 1));
}

function pim() {
  const lens = (x: number, rx: number) => at(x, -9, 0, 1, `<ellipse rx="${rx + 6}" ry="19" fill="${coal}"/><ellipse rx="${rx + 2.6}" ry="15.600" fill="${gold}"/><ellipse rx="${rx - 1}" ry="12" fill="#1a8fa6"/><ellipse cy="1.500" rx="${rx - 2}" ry="10.500" fill="${aqua}"/>`);
  const ear = (x: number, y: number, r: number) => dot(x, y, r + 3, coal) + dot(x, y, r, fur) + dot(x + 1, y + 1, r * .55, shade);
  const head = ear(25, -34, 6.5) +
    inked(fur, 'M-39 6C-43-24-18-39 9-38 35-37 47-21 46-5L55 1Q59 14 47 19 37 33 14 33-16 35-38 24T-39 6Z') +
    cut(shade, 'M-34 6Q-35-14-27-24-28 8-4 26L12 29Q-16 31-31 19-34 14-34 6Z') + round(light, 4.5, 'M-14-31Q4-37 20-32') +
    cut(milk, 'M8 10Q20-4 42-2L51 2Q53 13 43 16 34 29 14 29-2 24 8 10Z') +
    line(coal, 13, 'M-37-6Q-12-20 4-16') + line('#1d7f92', 7, 'M-37-6Q-12-20 4-16') +
    lens(37, 8) + lens(12, 14) + dot(17, -7, 7.4, '#2a1420') + dot(20, -11, 2.7, '#fff') + dot(40, -7, 5, '#2a1420') + dot(42, -11, 1.9, '#fff') +
    cut('#e6fffa', 'M1-14Q5-21 12-21L4-5Q0-8 1-14Z') + round(coal, 5, 'M-1-29L19-26M33-26L45-30') +
    inked('#8e1f2c', 'M14 16Q30 20 44 14 43 28 30 30 18 29 14 16Z', 3.6) + cut('#fff', 'M19 18.5Q30 21 40 17L38 21H22Z') + cut('#ff8061', 'M22 27Q30 21 37 26 30 31 22 27Z') +
    inked('#4a1c26', 'M42-1Q54-4 58 5 55 13 47 11 41 7 42-1Z', 3) + dot(-3, 14, 6, '#ff8f7a99') + dot(20, 11, 1.4, shade) + dot(26, 12.5, 1.4, shade) + ear(-31, -23, 8) +
    round(coal, 2.2, 'M10 20L-8 21M11 24L-4 30M47 19L62 24M45 23L56 32');
  const foot = (x: number, y: number, a: number) => at(x, y, a, 1, inked(paw, 'M-9-9Q10-13 17-3 19 7 8 9L-10 9Z', 5) + line('#8f4d3c', 3, 'M-4-4Q4-7 9-3'));
  return inked(fur, 'M-40-20C-66-22-88-4-108-6-124-8-132-24-146-36-146-6-128 20-102 26-78 30-56 24-36 20Z') + cut(shade, 'M-143-24C-134-4-116 10-96 10-74 10-58 2-38 6L-36 17C-58 22-78 27-102 23-126 18-142-2-143-24Z') + round(light, 4.5, 'M-112-1C-92 0-78-12-54-13') +
    // Far limbs.
    limb(shade, 14, 'M-24 14L-34 40-54 52') + foot(-62, 55, 160) + limb(shade, 14, 'M46-2L78 2 96-8') + foot(100, -10, -26) +
    towel() +
    inked(fur, 'M-56-2C-54-36-16-42 16-40 50-38 64-20 58 4 50 26 18 28-6 26-34 30-58 24-56-2Z') + cut(shade, 'M-53-2Q-53-22-38-30-44 0-26 16-6 22 30 20 4 25-8 23-34 26-54 20T-53-2Z') +
    cut(milk, 'M-8 23C10 12 34 20 55 4 48 22 20 26-8 23Z') + line(light, 5, 'M-34-32Q-10-38 12-36') +
    limb(fur, 18, 'M-38 10L-60 30-82 36') + foot(-94, 38, 168) + dot(-34, 4, 15, fur) + limb(fur, 16, 'M42 6L68 28 92 24') + foot(100, 23, -8) + dot(38, 2, 14, fur) +
    inked(coral, 'M14-42Q30-46 44-36 50-16 42 2 30 8 22-2 32-22 14-42Z', 5) + cut(milk, 'M37-33Q44-28 45-20L33-18Q33-26 30-33Z') +
    at(64, -46, 5, 1.04, head);
}

// Somebody down there still has most of them.
function pike() {
  const teeth = (x0: number, y0: number, x1: number, y1: number, count: number, drop: number) => repeat(count, (i) => {
    const a = i / count, b = (i + 1) / count, x = (t: number) => n(x0 + (x1 - x0) * t), y = (t: number) => n(y0 + (y1 - y0) * t);
    return `M${x(a)} ${y(a)}L${x(b)} ${y(b)} ${x((a + b) / 2)} ${n(y((a + b) / 2) + drop)}Z`;
  });
  const crown = inked(gold, 'M-22 10L-26-14-11-3 0-22 11-3 26-14 22 10Q0 16-22 10Z', 5) + line('#fff0b0', 3, 'M-17 5Q0 10 17 5') + pearl(-26, -16, 3.6) + pearl(0, -25, 4.2) + pearl(26, -16, 3.6);
  return at(256, 297, 8, .92, crown) +
    inked('#8e1f2c', 'M158 352L236 340 306 352V384H190Z') +
    inked(olive, 'M306 392H214L150 376Q138 370 146 362 188 372 232 366L306 380Z') + cut(cream, teeth(156, 365, 222, 368, 7, -11)) +
    inked(olive, 'M306 302C284 292 256 296 240 312 206 320 174 328 142 338 130 344 140 353 172 356Q206 352 236 352L306 366Z') +
    cut(moss, 'M142 346Q190 346 236 340 276 344 306 356V363L236 349C206 349 172 353 142 350Z') + cut('#d9ea72', 'M160 336Q204 324 240 316 254 302 280 299 258 312 246 322 206 328 160 336Z') +
    cut(cream, teeth(146, 352, 230, 351, 9, 12)) + dot(154, 341, 2.4, coal) + dot(208, 334, 4, moss) + dot(224, 340, 3, moss) + dot(286, 330, 5, moss) + dot(296, 344, 3.5, moss) +
    dot(258, 321, 15, coal) + dot(258, 321, 11, '#ffe45c') + dot(253, 323, 5, coal) + dot(251.500, 321, 1.6, '#fff') + cut(moss, 'M240 309Q258 300 277 313L275 322Q258 312 242 318Z') + line(coal, 5, 'M241 317Q258 311 276 322');
}

function river() {
  const curl = 'M' + repeat(34, (i) => { const a = 2.6 + i * .27, r = 17 * (1 - i / 38); return `${n(40 + Math.cos(a) * r * 1.1)} ${n(328 + Math.sin(a) * r)} `; });
  return inked('#23b9d3', 'M-8 302C16 280 44 282 62 298 84 316 112 316 142 304 176 290 206 302 226 306 256 312 282 300 308 290V392H-8Z') +
    line('#fff', 8, 'M-4 300C16 282 44 284 61 299 84 318 113 318 143 306 176 293 204 304 224 308') +
    cut(aqua, 'M0 314C18 298 40 300 56 314 82 334 116 328 146 318 170 310 188 314 204 320 176 318 156 326 134 334 98 344 66 338 48 324 32 312 16 314 0 326Z') +
    cut(deep, 'M0 350C30 336 62 352 92 356 122 360 140 350 160 352L300 366V380H0Z') + cut('#0d7a9e', 'M0 338C30 326 62 342 92 346 112 348 128 344 140 340L150 352C120 362 70 352 48 348 30 344 14 346 0 352Z') +
    round('#fff', 5.5, curl) + dot(80, 340, 4, '#fff') + dot(96, 352, 2.6, '#fff') + dot(116, 342, 3, '#fff');
}

function name() {
  const word = (text: string, ink: string, width: number, y: number, h: number, arc: number) =>
    `<g stroke="${coal}" stroke-width="11" stroke-linejoin="round" transform="translate(0 3)">${title(text, coal, width, y, h, arc)}</g>` + title(text, ink, width, y, h, arc);
  return word('PEARL', cream, 204, 25, 44, 6) + word('RUSH', gold, 158, 75, 38, 5);
}

export function rush() {
  return noon() + bird(40, 112, .6, '#fff') + bird(62, 100, .4, '#fff') +
    half(1) + half(-1) + at(150, 238, -9, .93, pim()) +
    river() + pike() +
    pearl(247, 121, 7) + pearl(270, 141, 8.5) + glint(262, 108, 6, '#fff') + glint(280, 163, 6, '#fff') +
    name();
}
