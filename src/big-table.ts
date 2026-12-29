// The full-screen table shared by Spades, Hearts and Dominoes: a place to sit, four
// chairs around it, and the few movements that show who did what. See big-table.css.
import { element } from './cards/art';
import type { Mode } from './contract';
import { chairName } from './seats';
import { tree } from './shelf/print';

/** Markup from this source tree only. Never pass a name, a save or anything typed. */
export function drawing(classes: string, svg: string) {
  const box = element('span', classes);
  box.setAttribute('aria-hidden', 'true');
  box.innerHTML = svg;
  return box;
}

// Each chair keeps one emblem, so a player is recognised before the name is read.
const leaf = (x: number, y: number, turn: number, k = 1) =>
  `<path transform="translate(${x} ${y}) rotate(${turn}) scale(${k})" d="M0 0Q-5-6 0-13 5-6 0 0"/>`;
const berry = (x: number, y: number, r = 3.6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#7fa9e8"/><path fill="#e6efff" d="M${x - 1.6} ${y - 1.9}q1.4-1.3 2.8-.4l-2.2 1.7Z"/>`;
const emblems = [
  // An acorn: the pip in Pip & Pine.
  `<circle cx="24" cy="24" r="24" fill="#e2562b"/><path fill="#ffe9b8" d="M13 23H35Q35 36 24 42 13 36 13 23"/><path fill="#ffcf74" d="M27 23H35Q35 36 24 42 30 33 27 23"/><path fill="#5a2716" d="M10 23Q11 12 23 11V6H27V11Q37 12 38 23Z"/><path stroke="#a4552c" stroke-width="1.6" d="M15 22l5-9m1 9 6-10m1 10 5-8"/>`,
  `<circle cx="24" cy="24" r="24" fill="#1c6a55"/><g>${tree(24, 41, 34, '#ffefc7')}</g>`,
  `<circle cx="24" cy="24" r="24" fill="#2d3f74"/><path stroke="#a9d0b0" stroke-width="2.2" fill="none" d="M10 40Q22 30 37 10M20 31Q14 26 12 18M27 24Q35 25 40 22"/><g fill="#a9d0b0">${leaf(37, 11, 30)}${leaf(30, 19, -30)}${leaf(24, 27, 88, .9)}${leaf(17, 34, -50, .8)}${leaf(12, 19, -18, .8)}${leaf(40, 22, 74, .8)}</g>${berry(20, 21)}${berry(32, 30)}${berry(15, 29, 3)}`,
  `<circle cx="24" cy="24" r="24" fill="#b27a1d"/><path fill="#fff0c4" d="M24 7Q35 9 37 19 39 30 25 36L25 43H22.6L23 36Q9 31 11 19 14 9 24 7"/><path stroke="#b27a1d" stroke-width="1.8" fill="none" d="M24 11V36M24 19l7-5m-7 11 9-5m-9 11 7-4M24 19l-7-5m7 11-9-5m9 11-7-4"/>`,
];
export const medal = (chair: number) =>
  drawing('tb-medal', `<svg viewBox="0 0 48 48" fill="none">${emblems[chair]}</svg>`);

export interface Seated {
  chair: number;
  mode: Mode;
  you?: boolean; // the person at the bottom of a shared screen
  at: number; // 0 near you, then clockwise: 1 left, 2 across, 3 right
  tag?: string; // “Partner”
  info?: string; // public facts only
  bubble?: string; // what this chair just said or did
  active?: boolean;
  won?: boolean;
  share?: number; // 0–1, the ring around the emblem
}
export function seat(c: Seated) {
  const box = element('div', `tb-seat tb-at-${c.at}`);
  box.dataset.chair = String(c.chair);
  if (c.active) box.setAttribute('aria-current', 'true');
  if (c.won) box.dataset.won = 'true';
  const face = medal(c.chair);
  if (c.share !== undefined) {
    face.dataset.ring = 'true';
    face.style.setProperty('--share', String(Math.min(1, Math.max(0, c.share))));
  }
  const words = element('span', 'tb-words');
  words.append(element('strong', '', c.you ? 'You' : chairName(c.chair, c.mode)));
  if (c.tag) words.append(element('em', 'tb-tag', c.tag));
  if (c.info) words.append(element('span', 'tb-info', c.info));
  box.append(face, words);
  if (c.bubble) box.append(element('span', 'tb-bubble', c.bubble));
  return box;
}

/** The outer board. The scene runs to every edge; the table inside keeps to the clear part. */
export function bigTable(root: HTMLElement, id: string, view: HTMLElement) {
  const board = element('section', `tb-board tb-${id}`);
  board.dataset.game = id;
  const table = element('div', 'tb-table');
  board.append(view, table);
  root.replaceChildren(board);
  return { board, table };
}
/** A mountain range from peaks and valleys (x, y, x, y…), with snow on every summit above `line`. */
export function ridge(points: number[], foot: number, rock: string, snow: string, line: number) {
  const at = (i: number) => [points[2 * i], points[2 * i + 1]];
  const n = points.length / 2;
  let caps = '';
  for (let i = 1; i < n - 1; i++) {
    const [x, y] = at(i), [lx, ly] = at(i - 1), [rx, ry] = at(i + 1);
    if (y > line || y > ly || y > ry) continue;
    const left = (d: number) => x + (lx - x) * d / (ly - y), right = (d: number) => x + (rx - x) * d / (ry - y);
    const deep = 44 - (y % 9);
    caps += `M${x} ${y}L${left(deep).toFixed()} ${y + deep}l${(deep * .34).toFixed()}-9 5 15 ${(deep * .3).toFixed()}-19 7 12 9-13 8 21L${right(deep * .8).toFixed()} ${(y + deep * .8).toFixed()}Z`;
  }
  return `<path fill="${rock}" d="M${points[0]} ${points[1]}L${points.slice(2).join(' ')}V${foot}H${points[0]}Z"/><path fill="${snow}" d="${caps}"/>`;
}
/** Land and sky above, a table top below. */
export function place(id: string, land: string, mark = '') {
  const view = element('div', 'tb-scene');
  view.dataset.scene = id;
  view.setAttribute('aria-hidden', 'true');
  view.append(drawing('tb-land', `<svg viewBox="0 0 1600 500" preserveAspectRatio="xMidYMax slice" fill="none">${land}</svg>`));
  const top = element('div', 'tb-top');
  if (mark) top.append(drawing('tb-mark', mark));
  view.append(top);
  return view;
}

export const still = () => typeof window === 'undefined' || !window.matchMedia || matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Move something from where it was to where it now is. Nothing waits for this. */
export function glide(el: HTMLElement, from: DOMRect | undefined, ms: number, options: { delay?: number; lift?: boolean } = {}) {
  if (!from || !el.animate || still()) return;
  const to = el.getBoundingClientRect();
  if (!to.width || !from.width) return;
  const x = from.left + from.width / 2 - to.left - to.width / 2, y = from.top + from.height / 2 - to.top - to.height / 2;
  if (Math.abs(x) + Math.abs(y) < 1) return;
  const k = Math.min(3, from.width / to.width);
  el.animate([
    { transform: `translate(${x}px, ${y}px) scale(${k})`, ...(options.lift && { filter: 'drop-shadow(0 14px 9px #0007)' }) },
    { transform: 'none', ...(options.lift && { filter: 'drop-shadow(0 0 0 #0000)' }) },
  ], { duration: ms, delay: options.delay ?? 0, easing: 'cubic-bezier(.22,.8,.3,1)', fill: 'backwards' });
}
/** Carry something away, then remove it. */
export function sweep(el: HTMLElement, to: DOMRect | undefined, ms: number, delay = 0) {
  if (!to || !el.animate || still()) return el.remove();
  const from = el.getBoundingClientRect();
  const x = to.left + to.width / 2 - from.left - from.width / 2, y = to.top + to.height / 2 - from.top - from.height / 2;
  el.animate([{ transform: 'none', opacity: 1 }, { opacity: 1, offset: .6 }, { transform: `translate(${x}px, ${y}px) scale(.35)`, opacity: 0 }],
    { duration: ms, delay, easing: 'cubic-bezier(.5,0,.7,.4)', fill: 'both' }).onfinish = () => el.remove();
}
/** True when the last thing pressed was a key, so focus should follow the game. */
export const keyed = (board: HTMLElement) =>
  !!board.matches?.(':focus-within') && !!document.activeElement?.matches(':focus-visible');
