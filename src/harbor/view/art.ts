// Everything here is drawn for this game. Only these constant strings are ever parsed as markup;
// names, sums and saved text go through textContent.
import { el } from '../../journeys/table';
import type { Deck, Piece } from '../types';

const INK = '#182e35';
const CREAM = '#fffaec';

export function draw(box: string, body: string, cls = ''): SVGSVGElement {
  const host = el('span');
  host.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" class="${cls}" aria-hidden="true">${body}</svg>`;
  return host.firstElementChild as SVGSVGElement;
}

// body: the filled outline. limbs: stroked outline and its width. detail: drawn over the full
// piece. cut: the few marks kept on the small one-color owner mark.
interface Shape {
  body: string;
  limbs?: [string, number];
  detail: string;
  cut: string;
}
const SHAPES: Record<Piece, Shape> = {
  gull: {
    body: 'M4 43C15 41 18 29 27 26 31 24 32 22 32 17 32 9 37 4 43 4S54 9 54 15C54 28 53 43 40 49 28 54 14 50 4 43ZM51 11L64 17 51 21Z',
    limbs: ['M30 50V59H35M39 50V59H44',3.6],
    detail: `<path fill="#ffc45e" d="M53 11.7L63 17 52.5 20.5Z"/><path fill="${CREAM}" d="M9 43C20 41 25 32 39 31 41 41 31 47 20 46.5Z"/><path d="M19 44Q29 43 35 36" fill="none" stroke="${INK}" stroke-width="1.6" opacity=".55"/><circle cx="45" cy="13" r="4.4" fill="${CREAM}"/><circle cx="45.5" cy="13" r="2.5" fill="${INK}"/>`,
    cut: '<path d="M12 43C22 41 26 34 39 33 40 40 31 45 21 45Z"/><circle cx="45" cy="13" r="3"/>',
  },
  crab: {
    body: 'M12 42C12 31 20 26 32 26S52 31 52 42C52 51 43 56 32 56S12 51 12 42ZM4 18C4 10 9 5 16 4L15 14 25 10C27 18 22 26 14 26 8 26 4 23 4 18ZM60 18C60 10 55 5 48 4L49 14 39 10C37 18 42 26 50 26 56 26 60 23 60 18Z',
    limbs: ['M14 24L19 33M50 24L45 33M15 46L6 50M18 51L10 58M49 46L58 50M46 51L54 58',4.4],
    detail: `<g fill="${CREAM}"><circle cx="25" cy="34" r="5.4"/><circle cx="39" cy="34" r="5.4"/></g><g fill="${INK}"><circle cx="26" cy="35" r="2.5"/><circle cx="38" cy="35" r="2.5"/></g><path d="M25 46Q32 52 39 46" fill="none" stroke="${CREAM}" stroke-width="3" stroke-linecap="round"/>`,
    cut: '<circle cx="25" cy="36" r="4"/><circle cx="39" cy="36" r="4"/><path d="M24 46h16v3.6H24Z"/>',
  },
  // A hand lantern: a wide carrying loop, side tubes and a round glass. No tapering tower.
  lantern: {
    body: 'M27 14H37V21H27ZM20 20H44L48 27H16ZM21 26C10 31 10 45 21 50H43C54 45 54 31 43 26ZM13 49H51L49 60H15Z',
    limbs: ['M14 28C4 -9 60 -9 50 28M17 27C6 30 6 46 16 52M47 27C58 30 58 46 48 52',3.4],
    detail: `<path fill="${CREAM}" d="M23 30C16 33 16 43 23 46H41C48 43 48 33 41 30Z"/><path fill="#f36533" d="M32 30C39 37 37 45 32 45S25 37 32 30Z"/><path fill="#ffc45e" d="M32 37C35 41 34 44 32 44S29 41 32 37Z"/><path d="M17 38H26M38 38H47" stroke="${INK}" stroke-width="1.8"/><path d="M17 54H47" stroke="${CREAM}" stroke-width="2"/>`,
    cut: '<path fill-rule="evenodd" d="M23 29C15 33 15 43 23 47H41C49 43 49 33 41 29ZM32 30C26 37 27 44 32 44S38 37 32 30Z"/>',
  },
  octopus: {
    body: 'M12 26C12 12 21 4 32 4S52 12 52 26C52 33 49 37 49 42 50 48 57 45 60 50 62 56 53 60 46 56 43 54 41 52 40 50 40 55 41 60 36 60.5 31 61 32 55 32 52 32 55 33 61 28 60.5 23 60 24 55 24 50 23 52 21 54 18 56 11 60 2 56 4 50 7 45 14 48 15 42 15 37 12 33 12 26Z',
    detail: `<g fill="${CREAM}"><circle cx="24" cy="29" r="6.2"/><circle cx="40" cy="29" r="6.2"/><circle cx="24" cy="13" r="2.3"/><circle cx="32" cy="10" r="1.8"/></g><g fill="${INK}"><circle cx="25" cy="30" r="2.9"/><circle cx="39" cy="30" r="2.9"/></g><path d="M27 40Q32 44 37 40" fill="none" stroke="${CREAM}" stroke-width="2.8" stroke-linecap="round"/>`,
    cut: '<circle cx="24" cy="29" r="4.8"/><circle cx="40" cy="29" r="4.8"/>',
  },
  teapot: {
    body: 'M15 38C15 27 23 21 33 21S51 27 51 38 44 57 33 57 15 49 15 38ZM23 21Q33 11 43 21ZM28 11a5 5 0 1 0 10 0a5 5 0 1 0-10 0ZM19 47C9 45 11 33 2 27L10 21C17 26 17 33 23 36ZM23 54H43V60H23Z',
    limbs: ['M48 30C62 26 63 46 48 47',5.5],
    detail: `<path fill="${CREAM}" d="M15.5 34Q33 41 50.5 34L51 42Q33 50 15.4 42Z"/><g fill="var(--own)"><circle cx="24" cy="41" r="2.3"/><circle cx="33" cy="42.3" r="2.3"/><circle cx="42" cy="41" r="2.3"/></g><path d="M24 21.5H42" stroke="${INK}" stroke-width="1.8"/>`,
    cut: '<path d="M15 34Q33 41 51 34V39.5Q33 47 15 39.5ZM22 20h22v2.6H22Z"/>',
  },
  whale: {
    body: 'M3 41C3 29 13 23 26 23 38 23 44 30 47 38 50 34 49 29 45 25 41 22 38 19 38 13 45 12 50 15 52 20 54 15 58 12 63 13 63 21 60 25 57 29 59 47 48 57 28 57 13 57 3 51 3 41Z',
    limbs: ['M23 19V13M23 12Q18 3 12 9M23 12Q28 3 34 9',4],
    detail: `<path fill="${CREAM}" d="M4 45C13 49 24 49 36 45 35 53 27 56.5 20 55.8 11 54.5 5 51 4 45Z"/><circle cx="16" cy="37" r="4.4" fill="${CREAM}"/><circle cx="16" cy="37.5" r="2.4" fill="${INK}"/>`,
    cut: '<circle cx="16" cy="37" r="3.6"/><path d="M5 45Q20 51 37 45L35 49Q20 54 7 49Z"/>',
  },
};
const outline = (shape: Shape, grow: number, ink: string) =>
  `<g fill="${ink}" stroke="${ink}" stroke-linejoin="round" stroke-linecap="round" stroke-width="${grow}"><path d="${shape.body}"/>${
    shape.limbs ? `<path fill="none" stroke-width="${shape.limbs[1] + grow}" d="${shape.limbs[0]}"/>` : ''
  }</g>`;

// A cardboard standee in its owner's color: ink edge, cream border, slotted base. 64 wide, foot at 74.
export const figure = (id: Piece, own: string) => {
  const shape = SHAPES[id];
  return `${outline(shape, 10.5, INK)}${outline(shape, 6.5, CREAM)}<path d="M8 62H56Q61 62 61 67V70Q61 74 56 74H8Q3 74 3 70V67Q3 62 8 62Z" fill="${own}" stroke="${INK}" stroke-width="2.6"/><path d="M9 65.5H55" stroke="${CREAM}" stroke-width="1.8" opacity=".7" stroke-linecap="round"/>${outline(shape, 0, own)}${shape.detail.replaceAll('var(--own)', own)}`;
};
export const standee = (id: Piece) =>
  draw(
    '-5 -6 74 86',
    `<ellipse class="hh-shadow" cx="32" cy="74" rx="33" ry="7" fill="#0c3033" opacity=".45"/>${figure(id, 'var(--own)')}`,
  );

// One color on the owner's plate. Still reads at 14 pixels.
export const mark = (id: Piece) =>
  draw('-1 -1 66 66', `${outline(SHAPES[id], 0, CREAM)}<g fill="var(--own)">${SHAPES[id].cut}</g>`);

const O = `stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;
const ICONS = {
  ferry: `<g ${O}><path fill="#852c28" d="M29 6h7v11h-7Z"/><path fill="${CREAM}" d="M13 16H38L41 29H8Z"/><path fill="none" d="M14 23h4m4 0h4m4 0h4"/><path fill="#f36533" d="M3 29H45L39 41H9Z"/></g><path d="M2 45q5.5-4 11 0t11 0 11 0 11 0" fill="none" stroke="#1e7f8b" stroke-width="2.6"/>`,
  ice: `<g ${O}><path fill="#c9eef0" d="M7 20 22 13 41 18V36L26 44 7 38Z"/><path fill="#8fd0cf" d="M26 25 41 18V36L26 44Z"/><path fill="none" d="M7 20 26 25V44"/><path fill="none" stroke-width="3.4" d="M13 15Q10 5 24 4T35 15"/></g>`,
  bottle: `<g ${O} transform="rotate(28 24 24)"><path fill="#b8e0c6" d="M19 12H29V18Q36 21 36 28V42Q36 45 33 45H15Q12 45 12 42V28Q12 21 19 18Z"/><path fill="#d49a5a" d="M20 4H28V12H20Z"/><path fill="${CREAM}" d="M18 27H30V40H18Z"/><path d="M21 31h6m-6 4h4" fill="none" stroke-width="1.8"/></g>`,
  dues: `<g ${O}><path fill="#ffc45e" d="M5 33c0-4 24-4 24 0v7c0 4-24 4-24 0Z"/><path fill="none" d="M5 33c0 4 24 4 24 0"/><path fill="#ffc45e" d="M5 25c0-4 24-4 24 0v8c0 4-24 4-24 0Z"/><path fill="#ffe3a6" d="M5 25c0 4 24 4 24 0s-24-4-24 0Z"/><path fill="${CREAM}" d="M24 5 43 9 39 27 32 21"/><path fill="none" stroke-width="2" d="M29 11l9 2m-8 3 7 1.5"/></g>`,
  arrow: `<path fill="${CREAM}" ${O} d="M46 17V31H23V41L3 24 23 7V17Z"/>`,
  mooring: `<g ${O}><path fill="#d49a5a" d="M8 12h7v31H8ZM33 12h7v31h-7Z"/><path fill="${CREAM}" d="M14 19Q24 41 34 19L31 18Q24 32 17 18Z"/></g><path d="M1 45q6-4 12 0t12 0 12 0 11 0" fill="none" stroke="#1e6f7b" stroke-width="2.8"/>`,
  whistle: `<g ${O}><path fill="#ffc45e" d="M4 17H29V11H44V22H35A14 14 0 1 1 9 27L4 26Z"/><circle cx="21" cy="30" r="5" fill="${INK}"/><path fill="none" stroke-width="3" d="M9 9 6 4m9 3V2m7 6 3-5"/></g>`,
  light: `<path fill="#ffe59a" d="M19 11 1 4V19ZM29 11 47 4V19Z"/><g ${O}><path fill="${CREAM}" d="M18 17H30L34 45H14Z"/><path fill="#c93d2e" d="M16.9 25H31.1L32.3 33H15.7Z"/><path fill="#ffc45e" d="M18 8H30V17H18Z"/><path fill="#852c28" d="M15 8 24 2 33 8Z"/><path d="M14 17H34"/></g>`,
  fund: `<g ${O}><circle cx="24" cy="12" r="8.5" fill="#ffc45e"/><path fill="none" stroke-width="2" d="M24 8v8"/><path fill="#d49a5a" d="M7 23H41V41Q41 45 37 45H11Q7 45 7 41Z"/><path fill="#852c28" d="M4 17H44V26H4Z"/><path stroke-width="3.6" stroke="${CREAM}" d="M17 21.5H31"/><circle cx="24" cy="35" r="4.6" fill="${CREAM}"/></g>`,
  // A candle, so it is not mistaken for the lantern piece.
  lamp: `<g ${O}><path fill="#f5a04a" d="M24 3C31 10 30 17 24 17S17 10 24 3Z"/><path fill="${CREAM}" d="M18 19H30V38H18Z"/><path fill="none" stroke-width="2" d="M24 17v4"/><path fill="#852c28" d="M8 38H40Q38 46 24 46T8 38Z"/><path fill="none" stroke-width="3" d="M39 39Q47 36 44 31T35 32"/></g>`,
};
export type Icon = keyof typeof ICONS;
export const icon = (id: Icon) => draw('0 0 48 48', ICONS[id], 'hh-art');
const NAMED: Record<string, Icon> = { Lighthouse: 'light', 'Ice House': 'ice', 'Harbor Dues': 'dues', 'Lamp Tax': 'lamp' };
export function spaceIcon(space: { kind: string; name: string; deck?: Deck }): Icon {
  if (space.kind === 'ferry') return 'ferry';
  if (space.kind === 'card') return space.deck!;
  if (space.kind === 'start') return 'arrow';
  if (space.kind === 'rest') return 'mooring';
  if (space.kind === 'gotojail') return 'whistle';
  return NAMED[space.name] ?? 'dues';
}

export const bars = () =>
  draw(
    '0 0 100 100',
    `<path fill="#14474b" d="M14 9H86V56H14Z"/><path d="M23 6V62M38 6V62M53 6V62M68 6V62M80 6V62" stroke="${CREAM}" stroke-width="5"/><path d="M8 9H92" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`,
    'hh-art',
  );

const house = () =>
  draw(
    '0 0 16 16',
    `<path d="M2.6 7.5V15H13.4V7.5L8 2.5Z" fill="${CREAM}" stroke="${INK}" stroke-width="1.5"/><path d="M.9 8.6 8 1.8 15.1 8.6" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/><path d="M6.6 10.5h2.8V15H6.6Z" fill="${INK}"/>`,
  );
const hotel = () =>
  draw(
    '0 0 32 20',
    `<path d="M16 1V6M16 1.2l6 1.8-6 1.8" stroke="${INK}" stroke-width="1.3" fill="#ffc45e"/><path d="M3 8H29V19H3Z" fill="#c93d2e" stroke="${INK}" stroke-width="1.6"/><path d="M1.5 8 6 5H26L30.5 8Z" fill="${CREAM}" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/><path d="M6 11h3v3H6Zm17 0h3v3h-3Zm-11 0h3v3h-3Zm5 0h3v3h-3Zm-3 4.5h4V19h-4Z" fill="${CREAM}"/>`,
    'hh-hotel',
  );
/** 1 to 4 houses, or 5 for a hotel. */
export const homes = (count: number) => (count === 5 ? [hotel()] : Array.from({ length: count }, house));

export const cross = () =>
  draw('0 0 14 14', `<path d="M2 2 12 12M12 2 2 12" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`);
export const tick = () =>
  draw(
    '0 0 18 18',
    '<path d="M3 9.5 7.5 14 15 4.5" fill="none" stroke="#175748" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  );
export const chevron = (back: boolean) =>
  draw(
    '0 0 16 16',
    `<path d="${back ? 'M10 3 5 8l5 5' : 'M6 3l5 5-5 5'}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  );
export const bill = () =>
  draw(
    '0 0 56 32',
    `<rect x="1.5" y="1.5" width="53" height="29" rx="4" fill="#d6e8c0" stroke="${INK}" stroke-width="2.2"/><rect x="6" y="6" width="44" height="20" rx="2" fill="none" stroke="#4f8a52" stroke-width="1.5"/><circle cx="28" cy="16" r="7" fill="#4f8a52"/><path d="M28 11.5v9M31 13.5h-4.5a1.7 1.7 0 0 0 0 3h3a1.7 1.7 0 0 1 0 3H25" stroke="${CREAM}" stroke-width="1.5" fill="none"/>`,
  );

export const deckPile = (deck: Deck) =>
  draw(
    '0 0 100 74',
    `<rect x="7" y="10" width="90" height="61" rx="8" fill="#0f3d40"/><rect x="4" y="6" width="90" height="61" rx="8" fill="${CREAM}" stroke="${INK}" stroke-width="2"/><rect x="2" y="2" width="90" height="61" rx="8" fill="${deck === 'bottle' ? '#2f9a94' : '#f5a04a'}" stroke="${INK}" stroke-width="2.4"/><rect x="8" y="8" width="78" height="49" rx="4" fill="none" stroke="${CREAM}" stroke-width="1.5" stroke-dasharray="4 3"/><g transform="translate(26 12) scale(.86)">${ICONS[deck]}</g>`,
  );

export function scene() {
  const cottage = (x: number, y: number, s: number, wall: string) =>
    `<g transform="translate(${x} ${y}) scale(${s})"><path fill="${wall}" d="M-24 0V-44L0-68 24-44V0Z"/><path fill="${INK}" d="M-31-41 0-76 31-41 23-37 0-62-23-37ZM-15-33h10v13h-10Zm20 0h10v13H5ZM-5-15H6V0H-5Z"/></g>`;
  const waves = Array.from(
    { length: 44 },
    (_, i) =>
      `<path d="M${(i * 137) % 590} ${290 + ((i * 53) % 300)}q8-6 16 0t16 0" fill="none" stroke="${i % 4 ? '#d5f0db' : '#1e7f8b'}" stroke-width="3" opacity=".75"/>`,
  ).join('');
  const art = draw(
    '0 0 600 600',
    `<path fill="#a9dcd6" d="M0 0H600V260H0Z"/><circle cx="506" cy="92" r="46" fill="#fff1c4"/><path fill="#78b3a6" d="M0 205Q80 150 160 188T330 168 470 190 600 158V262H0Z"/><path fill="#4d9187" d="M0 232Q90 195 190 222T400 212 600 214V262H0Z"/>${cottage(54, 246, 0.82, CREAM)}${cottage(98, 248, 1.05, '#f36533')}${cottage(146, 247, 0.8, '#ffc45e')}${cottage(420, 247, 0.84, '#f0988f')}${cottage(466, 248, 1.02, CREAM)}${cottage(512, 247, 0.76, '#ffab66')}<g transform="translate(562 246)"><path fill="${CREAM}" d="M-11-92H11L17 0H-17Z"/><path fill="#c93d2e" d="M-12.5-72H12.5L14-50H-14ZM-15-30H15L16.5-10H-16.5Z"/><path fill="${INK}" d="M-16-98H16V-90H-16ZM-13-116 0-130 13-116Z"/><path fill="#ffc45e" d="M-9-116H9V-98H-9Z"/></g><path fill="#62b4b8" d="M0 260H600V600H0Z"/><path fill="#d9a866" d="M0 244H600V262H0Z"/><path stroke="#8a5432" stroke-width="3" d="M0 262H600M40 246v30m90-30v30m90-30v30m160-30v30m90-30v30m90-30v30"/>${waves}<g transform="translate(300 292)"><path fill="${INK}" d="M-62-8H64L46 18H-46Z"/><path fill="#f36533" d="M-58-4H60L53 5H-51Z"/><path fill="${CREAM}" d="M-38-8V-32H28L40-8Z"/><path fill="${INK}" d="M-30-26h12v9h-12Zm18 0H0v9h-12Zm18 0h12v9H6Z"/><path fill="#852c28" d="M-4-32V-54H10V-32Z"/><path fill="#ffc45e" d="M-4-48H10v6H-4Z"/></g><g font-family="Georgia,serif" font-weight="700" text-anchor="middle" font-size="62"><text x="300" y="82" fill="#153e35" textLength="250" lengthAdjust="spacingAndGlyphs">Harbor</text><text x="300" y="142" fill="#852c28" textLength="250" lengthAdjust="spacingAndGlyphs">Houses</text></g>`,
    'hh-scene',
  );
  art.setAttribute('preserveAspectRatio', 'xMidYMin slice');
  return art;
}
