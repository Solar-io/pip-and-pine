// The spinner is a wagon wheel: ten painted wedges, ten spokes, a brass pointer. SVG, so it stays sharp and can be a button.
import { EDGE } from './folk';

export const WEDGE = [
  '#cf412c',
  '#f0862b',
  '#ffc53d',
  '#93b93a',
  '#358043',
  '#1d827c',
  '#3d79b8',
  '#5a56a8',
  '#a34a86',
  '#c4456a',
];
/** Two, three and four are pale, so their numerals are dark. */
export const numeral = (n: number) => (n > 1 && n < 5 ? EDGE : '#fff');
export function wheelArt() {
  const at = (r: number, deg: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`;
  };
  let wedges = '',
    spokes = '',
    studs = '';
  for (let i = 0; i < 10; i++) {
    const a = i * 36;
    wedges += `<path fill="${WEDGE[i]}" d="M0 0L${at(83, a - 18)}A83 83 0 0 1 ${at(83, a + 18)}Z"/><path fill="#fff" opacity=".16" d="M${at(83, a - 18)}A83 83 0 0 1 ${at(83, a + 18)}L${at(75, a + 18)}A75 75 0 0 0 ${at(75, a - 18)}Z"/>`;
    spokes += `<g transform="rotate(${a + 18})"><path fill="${EDGE}" d="M-3.600-20V-88H3.600V-20Z"/><path fill="#d49a5a" d="M-1.900-20V-88H1.900V-20Z"/></g>`;
    studs += `<circle cx="${at(92, a + 18).split(' ')[0]}" cy="${at(92, a + 18).split(' ')[1]}" r="2.300" fill="#ffd98a"/>`;
    wedges += `<text transform="rotate(${a}) translate(0 -58)" fill="${numeral(i + 1)}">${i + 1}</text>`;
  }
  return `<svg viewBox="-106 -122 212 230" aria-hidden="true"><ellipse cx="0" cy="96" rx="88" ry="11" fill="#1d2b2466"/><g class="oy-turning"><circle r="102" fill="${EDGE}"/><circle r="98.500" fill="#6d6470"/><circle r="96.500" fill="${EDGE}"/><circle r="95" fill="#c98a4a"/><circle r="88" fill="none" stroke="#e9b878" stroke-width="2"/>${studs}<circle r="85.500" fill="${EDGE}"/><g font-family="system-ui, sans-serif" font-weight="800" font-size="25" text-anchor="middle" dominant-baseline="central">${wedges}</g>${spokes}<circle r="24" fill="${EDGE}"/><circle r="21" fill="#d49a5a"/><circle r="15" fill="${EDGE}"/><circle r="12.600" fill="#ffc45e"/><circle cx="-3.500" cy="-3.500" r="4" fill="#fff0b8"/></g><path d="M-14-119H14L0-76Z" fill="#f36533" stroke="${EDGE}" stroke-width="4" stroke-linejoin="round"/><path d="M-8-115H2L-2-95Z" fill="#ff9d6a"/></svg>`;
}
/** The angle that brings `n` under the pointer. */
export const wheelAngle = (n: number) => -(n - 1) * 36;
