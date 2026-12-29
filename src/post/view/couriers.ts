// The six couriers, drawn for this game. Only these constant strings are ever parsed as markup;
// names and saved text go through textContent. The coat and cap take the player's color (--own).
import { el } from '../../journeys/table';
import type { Piece } from '../types';

export const INK = '#2a2233';
const CREAM = '#fff8e6';

export function draw(box: string, body: string, cls = ''): SVGSVGElement {
  const host = el('span');
  host.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" class="${cls}" aria-hidden="true">${body}</svg>`;
  return host.firstElementChild as SVGSVGElement;
}

const both = (part: string) => `${part}<g transform="matrix(-1 0 0 1 64 0)">${part}</g>`;
const eye = (y: number, x = 22, r = 3.3) =>
  both(`<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"/>`) +
  `<g fill="#fff"><circle cx="${x + 1.1}" cy="${y - 1.2}" r="1.15"/><circle cx="${65.1 - x}" cy="${y - 1.2}" r="1.15"/></g>`;
const smile = (y: number, w = 4) =>
  `<path d="M${32 - w} ${y}Q${32 - w / 2} ${y + 2.6} 32 ${y}Q${32 + w / 2} ${y + 2.6} ${32 + w} ${y}" fill="none" stroke="${INK}" stroke-width="1.7" stroke-linecap="round"/>`;

// skin: every outlined shape, back to front, as [fill, path]. marks: drawn on top, without outline.
interface Face {
  back?: [string, string][]; // ears and horns, behind the head
  head: [string, string];
  marks: string;
}
const mirror = (d: string) => d.replace(/([MLHVCQSTZ])([^MLHVCQSTZ]*)/g, (_, c: string, rest: string) => {
  const n = rest.match(/-?\d*\.?\d+/g)?.map(Number) ?? [];
  return c + n.map((v, i) => (i % 2 ? v : 64 - v)).join(' ');
});
const pair = (ink: string, d: string): [string, string][] => [[ink, d], [ink, mirror(d)]];

const FACES: Record<Piece, Face> = {
  fox: {
    back: pair('#ee7424', 'M10 27L7 0Q18 3 28 14Z'),
    head: ['#ee7424', 'M7 28Q9 11 32 11T57 28Q57 37 45 43Q38 50 32 50T19 43Q7 37 7 28Z'],
    marks:
      both(`<path fill="#5a2733" d="M12.5 18L10.8 5.5Q17 8 21.5 13.5Z"/><path fill="${CREAM}" d="M8.2 29Q15 27 20 33Q25 39.5 32 40V49Q26 49 20 42.3 9.4 37 8.2 29Z"/>`) +
      eye(29.5) +
      `<ellipse cx="32" cy="42" rx="4.2" ry="3.2" fill="${INK}"/>`,
  },
  hare: {
    back: pair('#d8bb94', 'M19 20Q6 -5 12 -13Q15 -17 20 -13Q28 -5 29 14Z'),
    head: ['#d8bb94', 'M10 30Q10 12 32 12T54 30Q54 49 32 49T10 30Z'],
    marks:
      both(`<path fill="#f3a493" d="M20.5 12Q11.5 -5 15 -10.5Q22 -7 25.5 9Z"/><path fill="${CREAM}" d="M32 35Q18 31 17 40Q18 48.5 32 48.2Z"/><path d="M15 38.5L6.5 37M15.5 42L7.5 43.5" stroke="${INK}" stroke-width="1.2" stroke-linecap="round" opacity=".7"/>`) +
      eye(28.5, 20.5, 3.6) +
      `<path fill="#e56a62" d="M28 34.6H36Q35.5 38.6 32 39.4Q28.5 38.6 28 34.6Z"/><path fill="#fff" stroke="${INK}" stroke-width="1.2" d="M29.4 41.5H34.6V46.6H29.4ZM32 41.5V46.6"/>`,
  },
  badger: {
    back: pair('#3b3646', 'M9 24Q0 17 6 10Q13 4 19 13Z'),
    head: [CREAM, 'M8 29Q9 11 32 11T56 29Q56 39 44 44Q39 51 32 51T20 44Q8 39 8 29Z'],
    marks:
      both(`<path fill="${CREAM}" d="M8.6 18.5Q5.5 15 8.5 12.4Q12 10.4 14.5 14Z"/><path fill="#3b3646" d="M14 16.6Q20 12 27.4 11.4L28 31Q25 42.5 18.6 42.6 9.2 37.6 8.6 30Q8.8 21.4 14 16.6Z"/><circle cx="20.8" cy="29.6" r="5" fill="${CREAM}"/>`) +
      eye(29.9, 21.2, 3.3) +
      `<path fill="${INK}" d="M26.8 42.4Q32 39.6 37.2 42.4Q36.6 47.4 32 48Q27.4 47.4 26.8 42.4Z"/><ellipse cx="31" cy="43" rx="1.8" ry=".9" fill="#fff" opacity=".7"/>`,
  },
  goat: {
    back: [...pair('#c08a4c', 'M22 19Q19 -2 4 -8Q4 -13 11 -12Q29 -7 31 15Z'), ...pair('#efe3cb', 'M14 23Q2 16 -4 22Q-1 33 13 32Z')],
    head: ['#f7eedb', 'M12 24Q13 11 32 11T52 24Q52 35 43 43Q41 50 32 50T21 43Q12 35 12 24Z'],
    marks:
      both(`<path d="M20 5Q24.5 3.4 27.6 1.6M15.4 -3Q19 -4.6 21.6 -6.6" stroke="#7f5528" stroke-width="1.8" stroke-linecap="round"/><path fill="#eeb7a4" d="M11.4 25Q3.6 20.6 -.4 23.4Q2.6 29 11.6 29Z"/><ellipse cx="21.6" cy="28" rx="5.2" ry="4.7" fill="#ffc845" stroke="${INK}" stroke-width="1.7"/><rect x="18.2" y="26.3" width="6.8" height="3.7" rx="1.8" fill="${INK}"/><circle cx="23.2" cy="26.8" r="1" fill="#fff"/>`) +
      `<path fill="#dcc09c" d="M22.6 42Q24 36.4 32 36.4T41.4 42Q40.4 49 32 49T22.6 42Z"/>` +
      both(`<ellipse cx="28.4" cy="40.6" rx="1.5" ry="1.9" fill="${INK}"/>`) +
      smile(44.4, 3.6),
  },
  owl: {
    back: pair('#8a5632', 'M9 27L5 -1Q18 4 27 13Z'),
    head: ['#8a5632', 'M7 30Q7 10 32 10T57 30Q57 51 32 51T7 30Z'],
    marks:
      `<path fill="#f7dfb2" d="M32 24Q26 15.6 18.4 17.4Q9 20 9.4 31Q11 42 22 43Q29 43 32 38Q35 43 42 43Q53 42 54.6 31Q55 20 45.6 17.4Q38 15.6 32 24Z"/>` +
      both(`<circle cx="21" cy="29.6" r="8.2" fill="#ffc531" stroke="${INK}" stroke-width="1.8"/>`) +
      eye(29.6, 21.4, 4.7) +
      `<path fill="#f1892d" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round" d="M32 32L36 38Q34 43.6 32 45Q30 43.6 28 38Z"/>`,
  },
  marmot: {
    back: pair('#a4683a', 'M10 24Q2 17 7 10.6Q14 6 19 13Z'),
    head: ['#a4683a', 'M5 33Q7 11 32 11T59 33Q59 50 32 50T5 33Z'],
    marks:
      both(`<path fill="#e9a77c" d="M10.4 18.4Q7.4 15.4 9.6 13Q12.6 11.4 14.8 14.4Z"/><path fill="#f4d9ab" d="M32 32.6Q17 29.4 14.4 40Q17 48.6 32 48.8Z"/><path fill="#f4d9ab" d="M7 34Q6.8 41 12 45Q9 39 9.6 33.4Z"/>`) +
      `<path fill="#774522" d="M32 11.6Q20 11.6 14.6 18.4Q24 17.6 28 25L32 32L36 25Q40 17.6 49.4 18.4Q44 11.6 32 11.6Z"/>` +
      eye(28.6, 19.6, 3.5) +
      `<ellipse cx="32" cy="34" rx="4.9" ry="3.5" fill="${INK}"/><path fill="#fff" stroke="${INK}" stroke-width="1.5" d="M28 39.6H36V47Q32 48.6 28 47ZM32 39.6V47.6"/>`,
  },
};

const CAP = 'M21 15.6Q20.6 4 32 4T43 15.6Q32 11.4 21 15.6Z';
const VISOR = 'M17.4 17.4Q32 8.8 46.6 17.4Q46 21 32 18.2T17.4 17.4Z';
const COAT = 'M20 49Q32 44.6 44 49Q51 60 51.6 74Q32 80.6 12.4 74Q13 60 20 49Z';
const FEET = 'M18 73Q17 80 24.6 80Q30 80 30 74ZM46 73Q47 80 39.4 80Q34 80 34 74Z';
const cap = (own: string, ink: string) =>
  `<path fill="${own}" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round" d="${CAP}"/><path fill="${INK}" d="${VISOR}"/><path fill="#ffce4a" d="M32 6.4L37 8.8Q36.6 12.4 32 13.6Q27.4 12.4 27 8.8Z"/>`;

const shapes = (id: Piece) => [...(FACES[id].back ?? []), FACES[id].head];
const face = (id: Piece) =>
  `<g stroke="${INK}" stroke-width="2.6" stroke-linejoin="round">${shapes(id)
    .map(([ink, d]) => `<path fill="${ink}" d="${d}"/>`)
    .join('')}</g>${FACES[id].marks}`;
const satchel = `<path d="M22 49.5L43 66" stroke="#5c3520" stroke-width="3.2"/><g stroke="${INK}" stroke-width="2" stroke-linejoin="round"><path fill="#b5713a" d="M34 61L51 58.6L53 71L36.4 73.6Z"/><path fill="${CREAM}" d="M36.4 58.8L48.6 57L49.4 62.4L37.2 64.2Z"/></g><path d="M37.4 59.4L43.4 62L48 58" fill="none" stroke="${INK}" stroke-width="1.3"/>`;

/** The whole courier, 64 wide, feet at 78. Used on the board, the setup screen and the shelf cover. */
export function figure(id: Piece, own: string): string {
  const halo = [...shapes(id).map(([, d]) => d), CAP, COAT, FEET].map((d) => `<path d="${d}"/>`).join('');
  const goatee = id === 'goat' ? `<path fill="${CREAM}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" d="M26.6 48Q28 60 32.4 63Q36.6 58 37.4 48Z"/>` : '';
  return `<g class="sp-halo" fill="${CREAM}" stroke="${CREAM}" stroke-width="9.5" stroke-linejoin="round">${halo}</g><g stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"><path fill="#4a3038" d="${FEET}"/><path fill="${own}" d="${COAT}"/></g><path fill="#fff" opacity=".17" d="M20.6 50.6Q14.6 60 14 73L20 74.6Q19.6 61 24.6 49.6Z"/>${satchel}<path fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" d="M18.6 58Q15.6 64 18 69"/>${goatee}${face(id)}${cap(own, INK)}`;
}

/** A pawn on the board: the courier with a shadow in its player's color. */
export const pawn = (id: Piece) =>
  draw(
    '-8 -18 80 104',
    `<ellipse class="sp-shadow" cx="32" cy="77" rx="29" ry="8.4"/>${figure(id, 'var(--own)')}`,
  );

/** The head alone, for name plates, buttons and the log. */
export const head = (id: Piece) =>
  draw(id === 'hare' ? '-4 -18 72 72' : id === 'goat' ? '-6 -15 76 76' : '0 -4 64 60', `${face(id)}${cap('var(--own)', INK)}`, 'sp-head');
