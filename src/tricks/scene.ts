// Two places to play: a lake by moonlight for Spades, an orchard at sunset for Hearts.
// Original linocut scenery in the manner of the box covers. Constant markup only.
import { place, ridge } from '../big-table';
import { bird, dot, grove, rays, repeat, tree } from '../shelf/print';

const SPADE = 'M0-100C6-78 42-46 42-18 42 6 14 10 5-8Q5 8 14 24H-14Q-5 8-5-8C-14 10-42 6-42-18-42-46-6-78 0-100Z';
const HEART = 'M0 34C-7 16-44-2-44-32-44-60-12-66 0-42 12-66 44-60 44-32 44-2 7 16 0 34Z';
/** A pine whose crown is the suit. */
const spadeTree = (x: number, y: number, h: number, ink: string) =>
  `<path fill="${ink}" transform="translate(${x} ${y}) scale(${h / 124})" d="${SPADE}"/>`;
/** An apple tree in the shape of the suit. */
const heartTree = (x: number, y: number, h: number, ink: string, trunk = ink) =>
  `<g transform="translate(${x} ${y}) scale(${h / 110})"><path fill="${ink}" transform="translate(0 -62) scale(.92)" d="${HEART}"/>
    <path fill="#ff9a6a" opacity=".34" d="M-33-92Q-30-106-18-105-32-98-29-82ZM8-99Q18-110 30-102 18-103 10-92ZM-22-70l9 11-3 2ZM20-78l5 13-4 0ZM2-60l7 9-4 2Z"/>
    <path fill="${trunk}" d="M-5 0Q-1-20-4-34L-19-54l4-3L-1-41 13-60l4 4L4-35Q3-18 7 0Z"/></g>`;

const night = {
  sky: '#17304c', glow: '#22466a', moon: '#ffe9b3', far: '#33587a', snow: '#b9cfd9', hill: '#1f4260', lake: '#2d6480', ink: '#0c1f33',
};
const stars = repeat(46, i => {
  const x = (i * 377) % 1600, y = 20 + (i * 97) % 300;
  return dot(x, y, i % 7 ? 1.7 : 3, i % 5 ? '#cfe0e6' : '#ffd98a');
});
const spadesLand = `<rect width="1600" height="500" fill="${night.sky}"/>
  ${stars}${dot(985, 262, 128, night.glow)}${dot(985, 262, 94, '#31587c')}${dot(985, 262, 66, night.moon)}
  <path fill="#f3cf86" opacity=".55" d="M962 226q18-9 32 3-3 15-19 13-14-3-13-16m43 38q15-3 20 8-4 11-16 9-9-6-4-17m-51 26q11-5 19 4-5 9-14 7-8-4-5-11"/>
  ${ridge([0, 350, 132, 262, 206, 326, 314, 214, 420, 316, 486, 268, 604, 352, 712, 286, 800, 338, 900, 246, 1004, 330, 1074, 284, 1190, 366, 1290, 246, 1396, 330, 1490, 282, 1600, 350], 420, night.far, night.snow, 292)}
  <path fill="${night.hill}" d="M0 402q148-62 300-22t300 16 280-6 330-10 390-22v142H0Z"/>
  ${grove(20, 416, [46, 62, 40, 70, 52, 66, 38, 58, 44, 50, 34, 42, 30], '#183651', 23)}${grove(1232, 410, [30, 44, 36, 52, 40, 60, 46, 66, 50, 70, 58, 64, 48, 60, 52], '#183651', 24)}
  <path fill="${night.lake}" d="M0 418q400-18 800-8t800-6v96H0Z"/>
  <path fill="#ffe2a0" d="M924 414h122l-20 5h-84Zm-22 14h170l-34 6H934Zm36 15h116l-22 6h-72Zm-52 16h190l-30 6H920Zm44 17h118l-26 6h-66Z" opacity=".85"/>
  <path fill="#6ea3b5" opacity=".6" d="m300 434 170-3-120 6Zm230 22 150-3-96 6Zm620-20 190-4-130 7Zm-840 44 210-4-150 7Z"/>
  ${spadeTree(434, 474, 150, night.ink)}${spadeTree(508, 486, 104, '#12293f')}${spadeTree(1172, 476, 138, night.ink)}${spadeTree(1108, 488, 88, '#12293f')}
  ${grove(-6, 492, [170, 120, 196, 140, 172, 126, 150, 104, 132, 92, 118], night.ink, 38)}${grove(1236, 492, [104, 136, 98, 152, 122, 178, 136, 190, 150, 206], night.ink, 40)}
  <path fill="${night.ink}" d="M0 470q240-26 470 4 70 12 130 26H0Zm1600-6q-250-18-420 10-80 12-140 26h560Z"/>`;

const dusk = { sky: '#f9b469', low: '#f58c57', band: '#ec6a50', sun: '#ffe6a6', far: '#b84a55', hill: '#8f3150', near: '#6c2342', ink: '#471530' };
const heartsLand = (sun: string) => `<rect width="1600" height="500" fill="${dusk.sky}"/>
  <path fill="${dusk.low}" d="M0 196q220-34 430-6t420-10 400 12 350-16v324H0Z"/>
  <path fill="${dusk.band}" d="M0 286q260-30 500-6t520-8 580-2v230H0Z"/>
  ${sun}
  <path fill="#ffdf9c" opacity=".7" d="M880 218q60-24 116-8 40-26 88 0 50-4 74 14H862Zm-640-44q44-22 88-6 36-20 74 6l40 8H226Zm980 66q36-16 70-4 28-14 58 4l38 8h-178Z"/>
  ${bird(842, 176, .9, dusk.near)}${bird(884, 158, .62, dusk.near)}${bird(916, 184, .5, dusk.near)}${bird(468, 236, .55, dusk.near)}
  <path fill="${dusk.far}" d="M0 380 118 300l96 52 128-86 110 84 112-40 138 74 120-66 130 58 116-82 128 76 104-54 118 66 182-72v190H0Z"/>
  <path fill="${dusk.hill}" d="M0 412q190-62 400-20t420 4 380-14 400 12v106H0Z"/>
  ${repeat(9, i => heartTree(60 + i * 62, 426 - (i % 3) * 5, 44 + (i % 4) * 6, '#a83a52', '#5b1c39'))}${repeat(9, i => heartTree(1010 + i * 66, 420 - (i % 3) * 4, 42 + (i % 4) * 6, '#a83a52', '#5b1c39'))}
  <path fill="${dusk.near}" d="M0 446q220-40 470-8t480 8 330-14 320 0v68H0Z"/>
  ${heartTree(452, 484, 158, '#d8463e', dusk.ink)}${heartTree(1140, 486, 146, '#d8463e', dusk.ink)}${heartTree(560, 494, 86, '#c13a45', dusk.ink)}${heartTree(1042, 494, 74, '#c13a45', dusk.ink)}
  ${heartTree(300, 492, 196, '#b93440', dusk.ink)}${heartTree(1300, 492, 200, '#b93440', dusk.ink)}${heartTree(140, 494, 168, '#a62c40', dusk.ink)}${heartTree(1466, 494, 176, '#a62c40', dusk.ink)}${heartTree(20, 494, 190, '#93263c', dusk.ink)}${heartTree(1590, 494, 190, '#93263c', dusk.ink)}
  <path fill="${dusk.ink}" d="M0 476q300-20 560 8t520 2 520-12v26H0Z"/>`;

const sun = rays(664, 318, 104, '#ffd27a') + dot(664, 318, 100, dusk.sun);
const mark = (d: string, extra = '') => `<svg viewBox="-100 -120 200 200" fill="currentColor"><path d="${d}"/>${extra}</svg>`;

export const spadesScene = () => place('spades', spadesLand,
  mark(SPADE, `<path d="M-66 40q66 22 132 0l-4 9q-62 20-124 0Z"/>`));
export function heartsScene(moon = false) {
  const view = place('hearts', heartsLand(moon ? '' : sun), mark(HEART));
  if (!moon) return view;
  // Shooting the moon turns the evening to night.
  view.dataset.moon = 'true';
  const rise = document.createElement('div');
  rise.className = 'tk-moonrise';
  view.insertBefore(rise, view.lastElementChild);
  return view;
}
