// Small helpers shared by the setup page and the table. Only constant drawings are parsed as
// markup; names and sentences always go through textContent.
import { el } from '../../journeys/table';
import type { Card, Piece, Place } from '../types';
import { penFor } from './ink';
import { RIBBON_SET } from './marks';
import { COAT, FACE_BOX, type Mood, PAWN_BOX, face, pawn } from './pieces';
import { PICTURES, ROOM } from './places';
import { emblem } from './world';

export { el };
export function svg(box: string, body: string, cls = ''): SVGSVGElement {
  const host = el('span');
  host.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" class="${cls}" aria-hidden="true">${body}</svg>`;
  return host.firstElementChild as SVGSVGElement;
}
export const figure = (id: Piece, mood: Mood = 'calm') => svg(PAWN_BOX, pawn(id, mood), 'rw-pawn-art');
export function badge(id: Piece, mood: Mood = 'calm') {
  const node = el('span', 'rw-badge');
  node.style.setProperty('--coat', COAT[id]);
  node.append(svg(FACE_BOX, face(id, mood)));
  return node;
}

// ---------- cards: 100 by 140 ----------
const EDGE = '#43263a';
const BACK = `<rect x="1.500" y="1.500" width="97" height="137" rx="11" fill="#1f6f73" stroke="${EDGE}" stroke-width="3"/><rect x="7" y="7" width="86" height="126" rx="7" fill="none" stroke="#ffe3a6" stroke-width="2" stroke-dasharray="5 4" stroke-linecap="round"/><path d="M50 7V133M7 70H93" stroke="#2f9a94" stroke-width="13"/><path d="M50 7V133M7 70H93" stroke="#e5473c" stroke-width="9"/><path d="M47.500 7V133M7 67.500H93" stroke="#ff8a72" stroke-width="1.600"/><g stroke="${EDGE}" stroke-width="2.600" stroke-linejoin="round"><path fill="#c93636" d="M46 72L30 100 42 97 48 107 53 76ZM54 72L70 100 58 97 52 107 47 76Z"/><path fill="#e5473c" d="M50 70C34 44 12 46 12 62S34 86 50 70C66 86 88 78 88 62S66 44 50 70Z"/><path fill="#97202f" stroke="none" d="M46 69C38 58 26 55 22 62 26 70 38 72 46 69ZM54 69C62 58 74 55 78 62 74 70 62 72 54 69Z"/><rect x="41" y="61" width="18" height="18" rx="6" fill="#ff8a72"/></g>`;
export const cardBack = () => svg('0 0 100 140', BACK, 'rw-back');

const swatch = (colour: 0 | 1 | 2 | 3 | 4 | 5, y: number, h: number, mark: number) => {
  const { ink, deep, pale, mark: d } = RIBBON_SET[colour];
  return `<g transform="translate(50 ${y})"><rect x="-38" y="${-h / 2 + 3}" width="76" height="${h}" rx="6" fill="${deep}"/><rect x="-38" y="${-h / 2}" width="76" height="${h}" rx="6" fill="${ink}"/><rect x="-38" y="${-h / 2}" width="9" height="${h}" rx="4" fill="${pale}"/><path d="M-26 ${-h / 2 + 4.500}H33M-26 ${h / 2 - 4.500}H33" stroke="#fffbe9" stroke-opacity=".75" stroke-width="1.700" stroke-dasharray="4 4" stroke-linecap="round"/><g transform="translate(3 0) scale(${mark})"><path d="${d}" transform="translate(0 1.800)" fill="${deep}"/><path d="${d}" fill="#fffbe9" stroke="${deep}" stroke-width="1.700" stroke-linejoin="round"/></g></g>`;
};
const PAPER = `<rect x="1.500" y="1.500" width="97" height="137" rx="11" fill="#fffaf0" stroke="${EDGE}" stroke-width="3"/>`;

/** Behind each picture card: sky, far hill, ground. */
const GROUNDS: Record<Place, [string, string, string]> = {
  mushroom: ['#bfe8d2', '#7fbf78', '#4f9a63'],
  honey: ['#fff0b8', '#e8cd58', '#c2a83e'],
  bridge: ['#bfe9ee', '#a6d779', '#74b25e'],
  mill: ['#ffe2ae', '#f4b85c', '#dc9242'],
  pond: ['#cdeee0', '#9ad48c', '#5fae72'],
  burrow: ['#a9d5e6', '#f4fbfb', '#cfe4ee'],
};
export function cardFace(card: Card): HTMLElement {
  const node = el('span', 'rw-face');
  if (card.kind !== 'place') {
    const art = card.kind === 'one' ? swatch(card.colour, 70, 76, 2.35) : swatch(card.colour, 39, 53, 1.65) + swatch(card.colour, 101, 53, 1.65);
    node.append(svg('0 0 100 140', PAPER + art));
    return node;
  }
  const canvas = el('canvas');
  const k = 5;
  canvas.width = 100 * k;
  canvas.height = 140 * k;
  const c = canvas.getContext('2d');
  if (c) {
    const p = penFor(c, 0);
    const [sky, far, near] = GROUNDS[card.place];
    c.scale(k, k);
    p.cut('#fffaf0', 'M12.500 1.500H87.500Q98.500 1.500 98.500 12.500V127.500Q98.500 138.500 87.500 138.500H12.500Q1.500 138.500 1.500 127.500V12.500Q1.500 1.500 12.500 1.500Z', EDGE, 3);
    c.save();
    c.clip(new Path2D('M14 8H86Q92 8 92 14V126Q92 132 86 132H14Q8 132 8 126V14Q8 8 14 8Z'));
    p.poly(sky, 0, 0, 100, 0, 100, 140, 0, 140);
    p.oval('#ffffff', 26, 26, 11, 5);
    p.oval('#ffffff', 34, 23, 8, 5);
    p.cut(far, 'M0 72Q28 54 58 66T100 60V140H0Z');
    p.cut(near, 'M0 92Q44 76 100 90V140H0Z');
    const [w, h] = ROOM[card.place];
    const s = Math.min(82 / w, 78 / h);
    p.at(50, 98, s, () => PICTURES[card.place](p));
    c.restore();
    // The same small picture as on the landing.
    p.oval(EDGE, 50, 116, 17.5, 15.5);
    p.oval('#ffcf5c', 50, 116, 15.8, 13.8);
    p.oval('#fff6de', 50, 116, 13.4, 11.6);
    p.at(50, 116, 0.46, () => emblem(p, card.place, (ink) => ink));
  }
  node.append(canvas);
  return node;
}

/** What a card shows, for people who listen instead of look. */
export const cardWords = (card: Card) => (card.kind === 'place' ? '' : `${card.kind === 'one' ? 'One' : 'Two'} ${RIBBON_SET[card.colour].name}${card.kind === 'one' ? '' : 's'}`);

export const HAND = `<path d="M17 4a4.500 4.500 0 0 1 9 0V22L38 25Q44 27 43 33L41 45Q40 50 35 50H21Q17 50 14 46L4 32Q2 28 6 26T13 28L17 32Z" fill="#fffaf0" stroke="${EDGE}" stroke-width="3" stroke-linejoin="round"/>`;
