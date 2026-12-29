// The deck: airmail cards with a big figure and a picture of what it does. The words beside the
// card come from the rules. Constant markup only.
import type { CardKind } from '../types';
import { draw, INK } from './couriers';

const RED = '#c8352b';
const BLUE = '#1f62ad';
const CREAM = '#fffaec';
const O = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;

const paw = (x: number, y: number, turn = 0, ink = INK) =>
  `<g transform="translate(${x} ${y}) rotate(${turn})" fill="${ink}"><ellipse cy="3" rx="7" ry="5.6"/><circle cx="-7" cy="-5" r="2.7"/><circle cy="-7.4" r="2.9"/><circle cx="7" cy="-5" r="2.7"/></g>`;
const steps = paw(-30, 12, 62) + paw(-3, 2, 62) + paw(24, -8, 62) + `<path d="M41-14L51-18M44-24L51-18L47-9" fill="none" ${O}/>`;
const back = `<path fill="${RED}" ${O} d="M46-9V9H-14V21L-42 0L-14-21V-9Z"/>`;
const hut = (x: number) =>
  `<g transform="translate(${x} 0)"><path fill="#ffce4a" ${O} d="M-16 20V-4L0-18L16-4V20Z"/><path fill="${INK}" d="M-6 20V6Q0-1 6 6V20Z"/></g>`;
const out = `${hut(-26)}<path fill="${CREAM}" ${O} d="M0-5H22V-15L44 3L22 21V11H0Z"/>`;
const PICTURES: Record<CardKind, string> = {
  '1': out,
  '2': `${hut(-34)}<path fill="none" ${O} d="M-8 3H8M2-4L9 3L2 10"/><path fill="none" stroke="${BLUE}" stroke-width="6" d="M46-6A16 16 0 1 0 48 8"/><path fill="${BLUE}" d="M36-6H53V-23Z"/>`,
  '3': steps,
  '4': back,
  '5': steps,
  '7': `<path fill="none" stroke="${INK}" stroke-width="10" stroke-linejoin="round" d="M-44 0H-12L10-13H26M-12 0L10 13H26"/><path fill="none" stroke="#ffce4a" stroke-width="5" stroke-linejoin="round" d="M-44 0H-12L10-13H26M-12 0L10 13H26"/><path fill="${INK}" d="M26-25L46-13L26-1ZM26 1L46 13L26 25Z"/>`,
  '8': steps,
  '10': `<g transform="translate(-16 0) scale(.86)">${steps}</g><path fill="${RED}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" d="M56-5V6H45V12L31 .5L45-11V-5Z"/>`,
  '11': `<path fill="${RED}" ${O} d="M-44-10H16V-20L42-3H-44Z"/><path fill="${BLUE}" ${O} d="M44 12H-16V22L-42 5H44Z"/>`,
  '12': steps,
  return: '',
};

const frame = `<rect x="3" y="3" width="144" height="200" rx="15" fill="${CREAM}" stroke="${INK}" stroke-width="3.4"/>
  <g fill="none" stroke-width="7"><rect x="12" y="12" width="126" height="182" rx="8" stroke="${RED}" stroke-dasharray="15 29"/><rect x="12" y="12" width="126" height="182" rx="8" stroke="${BLUE}" stroke-dasharray="15 29" stroke-dashoffset="22"/></g>`;
const stamp = `<g transform="translate(75 103) rotate(-7)"><rect x="-49" y="-54" width="98" height="108" rx="7" fill="none" stroke="${RED}" stroke-width="4"/><rect x="-43" y="-48" width="86" height="96" rx="4" fill="none" stroke="${RED}" stroke-width="1.8"/>
  <g fill="${RED}" font-family="system-ui,sans-serif" font-weight="900" text-anchor="middle"><text y="-20" font-size="22" textLength="76" lengthAdjust="spacingAndGlyphs">RETURN</text><text y="0" font-size="16">TO</text><text y="20" font-size="22" textLength="76" lengthAdjust="spacingAndGlyphs">SENDER</text></g>
  <path fill="${RED}" d="M34 31H-10V25L-32 34L-10 43V37H34Z"/></g>`;

export function cardFace(kind: CardKind): SVGSVGElement {
  const body =
    kind === 'return'
      ? stamp
      : `<text x="75" y="112" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="98" letter-spacing="-5" fill="${kind === '4' ? RED : '#173830'}">${kind}</text><g transform="translate(75 152)">${PICTURES[kind]}</g>`;
  return draw('0 0 150 206', frame + body, 'sp-card');
}
export const cardBack = () =>
  draw(
    '0 0 150 206',
    `<rect x="3" y="3" width="144" height="200" rx="15" fill="${RED}" stroke="${INK}" stroke-width="3.4"/><rect x="12" y="12" width="126" height="182" rx="8" fill="none" stroke="#ffe0a0" stroke-width="2.4" stroke-dasharray="7 5"/>
    <circle cx="75" cy="103" r="46" fill="#fff0cf" stroke="${INK}" stroke-width="3"/><clipPath id="sp-seal"><circle cx="75" cy="103" r="43"/></clipPath><g clip-path="url(#sp-seal)"><circle cx="92" cy="84" r="12" fill="#ffce4a"/><path fill="#2c7b74" d="M22 150L58 86L66 94L82 72L128 150Z"/><path fill="#fff" d="M82 72L66 94L74 100L81 92L88 102L99 101Z"/><path fill="none" stroke="#ffe0a0" stroke-width="5" stroke-linejoin="round" d="M50 146H92L64 131H94L76 118H90"/></g>
    <g fill="#ffe0a0"><path d="M34 36H60V54H34Z"/><path d="M90 152H116V170H90Z"/></g><g fill="none" stroke="${RED}" stroke-width="2"><path d="M34 36L47 46L60 36M90 152L103 162L116 152"/></g>`,
    'sp-card',
  );

const small = (d: string) =>
  draw('0 0 20 20', `<path d="${d}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`, 'sp-glyph');
export const arrowBack = () => small('M12 4L6 10L12 16');
export const letter = () =>
  draw('0 0 24 17', `<rect x="1.2" y="1.2" width="21.6" height="14.6" rx="2.4" class="sp-paper"/><path d="M2 2.4L12 9.6L22 2.4" fill="none" class="sp-fold"/>`, 'sp-letter');
/** A ladder and a chute side by side, for the setup page. */
export const updown = () =>
  draw(
    '0 0 40 44',
    `<g stroke="${INK}" stroke-linecap="round" fill="none"><path stroke-width="7" d="M7 41V4M18 41V4M7 12H18M7 22H18M7 32H18"/><path stroke="#e2a45c" stroke-width="3.4" d="M7 41V4M18 41V4M7 12H18M7 22H18M7 32H18"/><path stroke-width="11" d="M33 6C22 16 40 26 30 38"/><path stroke="#d8f1ea" stroke-width="8" d="M33 6C22 16 40 26 30 38"/><path stroke="#3fa3c4" stroke-width="4.4" d="M33 6C22 16 40 26 30 38"/></g>`,
  );
