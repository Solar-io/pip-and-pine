import { rank, ranks, red, suit, suitNames, suits } from './rules';

export function element<K extends keyof HTMLElementTagNameMap>(tag: K, classes: string, text?: string) {
  const el = document.createElement(tag);
  el.className = classes;
  if (text !== undefined) el.textContent = text;
  return el;
}
export const nameOf = (card: number) => `${ranks[rank(card) - 1]} of ${suitNames[suit(card)]}`;
export const color = (i: number) => i === 1 || i === 2 ? 'pc-red' : 'pc-black';

// Linocut suit shapes on a 20-unit square. No external font or image files.
const shapes = [
  'M-4 -2A4.6 4.6 0 1 1 4 -2A4.6 4.6 0 1 1 1 5Q1 8 5 10H-5Q-1 8 -1 5A4.6 4.6 0 1 1 -4 -2Z',
  'M0 -10Q4 -4 8 0Q4 4 0 10Q-4 4 -8 0Q-4 -4 0 -10Z',
  'M0 10C-2 6 -10 2 -10 -4C-10 -10 -3 -11 0 -6C3 -11 10 -10 10 -4C10 2 2 6 0 10Z',
  'M0 -10C2 -6 10 -2 10 3C10 8 4 9 1 5Q1 8 5 10H-5Q-1 8 -1 5C-4 9 -10 8 -10 3C-10 -2 -2 -6 0 -10Z'
];
const ns = 'http://www.w3.org/2000/svg';
function print(viewBox: string) {
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', viewBox);
  svg.setAttribute('aria-hidden', 'true');
  return svg;
}
function path(svg: SVGSVGElement, d: string, fill: string, transform = '') {
  const p = document.createElementNS(ns, 'path');
  p.setAttribute('d', d);
  p.setAttribute('fill', fill);
  if (transform) p.setAttribute('transform', transform);
  svg.append(p);
}
function portrait(svg: SVGSVGElement, card: number) {
  const r = rank(card);
  for (const transform of ['', 'rotate(180 30 46)']) {
    const cut = (d: string, fill: string) => path(svg, d, fill, transform);
    cut('M5 46L11 33L23 28L28 14L46 18L41 33L55 37V46Z', 'currentColor');
    cut('M27 13H41V20L46 25L41 26L39 31H32L25 26Z', '#ffe3ae');
    cut('M31 14L29 21L23 23L27 26L22 31L14 28L19 22L17 13Z M35 20H40L36 22Z', 'currentColor');
    if (r === 13) cut('M29 25L36 28L42 27L38 35L30 32Z', 'currentColor');
    if (r === 12) cut('M22 15Q9 27 22 34L14 35Q6 24 17 12Z', '#e89933');
    cut(r === 11 ? 'M14 17Q17 -2 43 12L43 16Z' : 'M17 15L13 5L24 10L30 2L36 9L45 4L43 15Z', '#f5ac37');
    cut('M16 15H43V17H16Z M11 45L20 34L27 41L23 46Z M30 46L44 34L48 36L36 46Z', '#ffce72');
    path(svg, shapes[suit(card)], '#fff8e6', `${transform} translate(20 40) scale(.38)`);
  }
}
function illustration(card: number) {
  const svg = print('0 0 60 92');
  const r = rank(card);
  const pip = (x: number, y: number, scale = .81) =>
    path(svg, shapes[suit(card)], 'currentColor', `translate(${x} ${y}) scale(${scale}) rotate(${y > 46 ? 180 : 0})`);
  if (r > 10) portrait(svg, card);
  else if (r === 1) {
    path(svg, 'M30 10L32 20H28Z M30 82L32 72H28Z M2 46L9 44V48Z M58 46L51 44V48Z', '#d49a40');
    pip(30, 46, 1.9);
  } else {
    const rows = r < 4 ? [30] : [14, 46];
    for (const x of rows) {
      pip(x, 12); pip(x, 80);
      if (r >= 9) { pip(x, 35); pip(x, 57); }
      else if (r >= 6) pip(x, 46);
    }
    if ([3, 5, 9].includes(r)) pip(30, 46);
    if ([7, 8, 10].includes(r)) pip(30, r === 10 ? 22 : 29);
    if ([8, 10].includes(r)) pip(30, r === 10 ? 70 : 63);
  }
  return svg;
}
export function face(card: number) {
  const face = element('span', `pc-card pc-face ${red(card) ? 'pc-red' : 'pc-black'}`);
  const index = element('span', 'pc-index', ranks[rank(card) - 1]);
  index.append(element('span', 'pc-suit', suits[suit(card)]));
  face.append(index, illustration(card), index.cloneNode(true));
  return face;
}
export function back() {
  const card = element('span', 'pc-card pc-back');
  const svg = print('0 0 60 92');
  for (const rotation of ['', 'rotate(180 30 46)']) {
    path(svg, 'M30 7L44 23H37L50 37H35L30 43L25 37H10L23 23H16Z', '#fbd383', rotation);
    path(svg, 'M30 16L32 27L39 32H31L30 36L29 32H21L28 27Z', '#114742', rotation);
    path(svg, 'M7 4L9 9L14 11L9 13L7 18L5 13L0 11L5 9Z M53 4L55 9L60 11L55 13L53 18L51 13L46 11L51 9Z', '#fff1c7', rotation);
  }
  path(svg, 'M30 34L42 46L30 58L18 46Z', '#fa713e');
  path(svg, 'M30 41L35 46L30 51L25 46Z', '#fff7d7');
  card.append(svg);
  return card;
}
