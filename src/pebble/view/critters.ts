// The six critters. Each has its own outline and its own color, and stands for its player on the
// board, in the camp and nest, on the panel and in the log. Only constants below become markup.
import { el } from '../../journeys/table';
import type { Critter } from '../types';

export const CRITTERS: Critter[] = ['duck', 'frog', 'crab', 'turtle', 'snail', 'otter'];

const INK = '#33212b';
const CREAM = '#fff8e6';

export function draw(box: string, body: string, cls = ''): SVGSVGElement {
  const host = el('span');
  host.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" class="${cls}" aria-hidden="true">${body}</svg>`;
  return host.firstElementChild as SVGSVGElement;
}

// solids: outlined shapes from back to front, as [fill, path]. limbs: outlined strokes behind them,
// as [color, width, path]. detail: everything drawn inside the outlines.
interface Drawing {
  limbs?: [string, number, string][];
  solids: [string, string][];
  detail: string;
}

const eye = (x: number, y: number, r = 6) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"/><circle cx="${x + r * 0.32}" cy="${y - r * 0.36}" r="${r * 0.38}" fill="#fff"/>`;
const smile = (d: string, w = 4) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const flat = (fill: string, d: string) => `<path fill="${fill}" d="${d}"/>`;
const whiskers = (d: string) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" opacity=".7"/>`;
const blush = (x: number, y: number, ink: string) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="4" fill="${ink}"/>`;

const DRAWINGS: Record<Critter, Drawing> = {
  duck: {
    solids: [
      ['#f0862a', 'M46 104Q46 113 34 114H62Q58 109 56 103ZM72 104Q73 113 62 114H90Q85 109 82 102Z'],
      ['#ffcb3a', 'M12 58Q9 40 20 39Q28 54 48 55Q44 44 44 36A28 28 0 1 1 86 60Q100 68 98 84Q94 108 58 108Q18 107 12 58Z'],
      ['#f7892b', 'M94 33Q101 27 113 32Q120 36 115 42Q107 50 94 48Q89 41 94 33Z'],
    ],
    detail:
      flat('#ffe384', 'M50 28Q55 14 71 13Q60 20 56 34Q52 36 50 28ZM18 47Q27 62 46 62Q26 68 17 57Z') +
      flat('#eba01f', 'M16 80Q34 98 60 97Q84 97 97 84Q92 105 58 105Q26 105 16 80Z') +
      flat('#eba01f', 'M36 70Q56 60 76 72Q72 92 52 91Q36 88 36 70Z') +
      flat('#ffdf73', 'M36 69Q56 60 75 71Q70 84 52 82Q38 80 36 69Z') +
      flat('#c95d1c', 'M94 41Q105 43 116 38Q113 47 98 48.500Q93 46 94 41Z') +
      eye(79, 33, 6.6) + blush(72, 46, '#f79a45'),
  },
  frog: {
    solids: [
      ['#4f9a31', 'M8 98Q4 74 26 74L36 108Q8 116 8 98ZM112 98Q116 74 94 74L84 108Q112 116 112 98Z'],
      ['#74bf3e', 'M28 72H92Q100 108 60 109Q20 108 28 72Z'],
      ['#74bf3e', 'M22 34A15.500 15.500 0 0 1 52 27Q60 25 68 27A15.500 15.500 0 0 1 98 34Q108 44 106 58Q102 84 60 84Q18 84 14 58Q12 44 22 34Z'],
      ['#5caa36', 'M30 98Q44 96 46 106Q46 113 34 113H16Q18 101 30 98ZM90 98Q76 96 74 106Q74 113 86 113H104Q102 101 90 98Z'],
    ],
    detail:
      flat('#d8ec9a', 'M42 82Q60 88 78 82Q82 106 60 106Q38 106 42 82Z') +
      flat('#a5dc62', 'M22 48Q30 38 42 40Q26 44 23 58Q19 56 22 48ZM52 31Q60 29 68 31Q60 35 52 31Z') +
      `<circle cx="37" cy="31" r="10.500" fill="${CREAM}"/><circle cx="83" cy="31" r="10.500" fill="${CREAM}"/>` +
      eye(39, 32, 6.800) + eye(81, 32, 6.800) + smile('M34 58Q60 80 86 58', 4.500) +
      blush(28, 62, '#f39a6b') + blush(92, 62, '#f39a6b') + flat(INK, 'M55 50h3v3h-3zM62 50h3v3h-3z'),
  },
  crab: {
    limbs: [
      ['#c9361f', 8, 'M30 84L10 88L6 100M34 94L18 102L16 112M90 84L110 88L114 100M86 94L102 102L104 112'],
      ['#e94a2c', 9, 'M30 72Q16 70 16 54M90 72Q104 70 104 54'],
      ['#e94a2c', 7, 'M48 58V42M72 58V42'],
    ],
    solids: [
      ['#e94a2c', 'M20 82Q20 54 60 54T100 82Q98 108 60 108T20 82Z'],
      ['#e94a2c', 'M4 44Q-1 22 18 12L20 30L34 16Q42 38 26 50Q12 56 4 44ZM116 44Q121 22 102 12L100 30L86 16Q78 38 94 50Q108 56 116 44Z'],
      [CREAM, 'M38 38a10 10 0 1 0 20 0a10 10 0 1 0-20 0ZM62 38a10 10 0 1 0 20 0a10 10 0 1 0-20 0Z'],
    ],
    detail:
      flat('#ff7d57', 'M28 76Q34 61 60 60Q50 66 40 70Q34 78 28 76ZM6 38Q5 26 14 20Q12 32 12 42ZM114 38Q115 26 106 20Q108 32 108 42Z') +
      flat('#ffd0a8', 'M34 96Q60 88 86 96Q76 105 60 105T34 96Z') +
      eye(50, 39, 6) + eye(70, 39, 6) + smile('M46 79Q60 92 74 79', 4.500) + blush(34, 82, '#ffa07a') + blush(86, 82, '#ffa07a'),
  },
  turtle: {
    solids: [
      ['#8fd0b4', 'M22 90H44V108Q44 113 32 113T20 108ZM66 90H88V108Q88 113 76 113T64 108ZM12 84Q-1 88 3 98Q14 100 22 94Z'],
      ['#8fd0b4', 'M84 88Q86 66 86 56A17.500 17.500 0 1 1 116 66Q112 72 110 78Q106 96 84 96Z'],
      ['#2473b8', 'M10 88Q8 38 52 34Q94 36 98 88Q52 98 10 88Z'],
      ['#ffd98a', 'M6 86Q52 98 100 86Q106 96 96 100Q54 108 10 100Q0 96 6 86Z'],
    ],
    detail:
      flat('#4a9fe0', 'M18 72Q22 44 48 40Q34 48 32 66Q24 78 18 72Z') +
      `<path d="M42 50H64L74 67L62 84H42L32 67ZM42 50L36 38M64 50L72 40M74 67L95 66M62 84L66 93M42 84L38 93M32 67L12 68" fill="none" stroke="#134c80" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>` +
      flat('#c0ead2', 'M90 54Q93 44 103 43Q95 50 95 62Q89 62 90 54Z') +
      eye(106, 54, 5.600) + smile('M104 67Q111 69 115 62', 3.600) + blush(97, 66, '#f3a98a'),
  },
  snail: {
    limbs: [['#ffdca6', 7, 'M94 56L86 28M102 56L110 30']],
    solids: [
      ['#ffdca6', 'M4 108Q6 92 30 92L72 92Q82 88 82 70Q82 50 98 50Q114 52 113 74Q111 112 82 113H12Q3 113 4 108Z'],
      ['#e2518f', 'M10 62A38 38 0 1 1 86 62A38 37 0 0 1 48 99A38 37 0 0 1 10 62Z'],
      [CREAM, 'M77 24a9 9 0 1 0 18 0a9 9 0 1 0-18 0ZM102 26a9 9 0 1 0 18 0a9 9 0 1 0-18 0Z'],
    ],
    detail:
      flat('#ff8fbb', 'M16 60Q16 32 44 28Q26 38 24 62Q22 74 16 60Z') +
      `<path d="M76 66Q74 90 48 89Q23 86 24 61Q27 39 49 40Q68 42 66 62Q63 78 48 76Q36 74 37 61Q40 51 50 53Q56 56 53 63" fill="none" stroke="#8f1f55" stroke-width="5.500" stroke-linecap="round"/>` +
      flat('#f4bd78', 'M14 104H80Q96 104 104 92Q98 110 82 110H14Q8 107 14 104Z') +
      eye(87, 24, 5.200) + eye(110, 26, 5.200) + smile('M96 76Q104 82 110 74', 3.800) + blush(92, 72, '#f59a86'),
  },
  otter: {
    solids: [
      ['#7a4426', 'M74 110Q104 116 116 98Q128 76 116 60Q108 62 106 74Q102 92 76 92Z'],
      ['#7a4426', 'M27 47a9 9 0 1 1 5-16ZM93 47a9 9 0 1 0-5-16Z'],
      ['#a5613a', 'M36 60Q24 112 42 112H78Q96 112 84 60Z'],
      ['#a5613a', 'M24 44Q24 13 60 13T96 44Q98 74 60 74T24 44Z'],
      ['#7a4426', 'M28 114Q28 103 41 103T55 114ZM65 114Q65 103 79 103T92 114Z'],
    ],
    detail:
      flat('#c98650', 'M34 30Q40 18 58 18Q46 24 42 34Q35 39 34 30Z') +
      flat('#ffe9c6', 'M60 41Q92 33 93 52Q91 72 60 72T27 52Q28 33 60 41ZM43 76Q60 82 77 76Q84 104 60 104T43 76Z') +
      flat(INK, 'M50 42Q60 36 70 42Q69 51 60 53T50 42Z') + smile('M60 52V57M48 57Q54 64 60 57Q66 64 72 57', 3.600) +
      whiskers('M44 53L22 49M44 58L23 60M76 53L98 49M76 58L97 60') +
      eye(41, 35, 5.600) + eye(79, 35, 5.600) +
      `<path d="M35 88Q48 96 58 88Q72 96 85 88" fill="none" stroke="#7a4426" stroke-width="9" stroke-linecap="round"/>` +
      flat('#ff9d7a', 'M48 86Q51 76 60 76T72 86Q67 97 60 97T48 86Z') + `<path d="M54 80L58 95M66 80L62 95M60 77V95" stroke="#c9513b" stroke-width="2"/>`,
  },
};

const outline = (d: Drawing, ink: string, extra: number) =>
  (d.limbs ?? []).map(([, w, p]) => `<path d="${p}" fill="none" stroke="${ink}" stroke-width="${w + extra}"/>`).join('') +
  d.solids.map(([, p]) => `<path d="${p}" fill="${ink}" stroke="${ink}" stroke-width="${extra}"/>`).join('');

/** The whole critter, with a pale edge so it reads against water at any hour. */
export function critter(id: Critter, cls = ''): SVGSVGElement {
  const d = DRAWINGS[id];
  const body =
    (d.limbs ?? []).map(([ink, w, p]) => `<path d="${p}" fill="none" stroke="${INK}" stroke-width="${w + 9}"/><path d="${p}" fill="none" stroke="${ink}" stroke-width="${w}"/>`).join('') +
    d.solids.map(([ink, p]) => `<path d="${p}" fill="${ink}" stroke="${INK}" stroke-width="4.500"/>`).join('');
  return draw(
    '-9 0 138 122',
    `<g stroke-linejoin="round" stroke-linecap="round">${outline(d, CREAM, 14)}${body}</g>${d.detail}`,
    `pb-critter ${cls}`,
  );
}
