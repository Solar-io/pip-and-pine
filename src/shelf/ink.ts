import { coal, cream, dot, repeat } from './print';

export const gold = '#ffbf43';
export const paper = (ink: string) => `<rect width="300" height="380" fill="${ink}"/>`;
export const cut = (ink: string, d: string) => `<path fill="${ink}" d="${d}"/>`;
export const line = (ink: string, w: number, d: string) => `<path stroke="${ink}" stroke-width="${w}" d="${d}"/>`;
export const at = (x: number, y: number, angle: number, scale: number, art: string) =>
  `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${art}</g>`;
export const mirror = (art: string) => art + `<g transform="translate(300 0) scale(-1 1)">${art}</g>`;
export const glint = (x: number, y: number, r: number, ink = cream) =>
  at(x,y,0,r/10,cut(ink,'M0-10 2-2 8 0 2 2 0 10-2 2-8 0-2-2Z'));

export function die(x: number, y: number, angle: number, size: number, value: number, face = cream, pip = coal) {
  const spots = value === 6 ? [0,2,3,5,6,8] : [...(value%2 ? [4] : []), ...(value>1 ? [0,8] : []), ...(value>3 ? [2,6] : [])];
  return at(x,y,angle,size,`<rect x="-36" y="-32" width="72" height="75" rx="12" fill="${coal}"/>
    <rect x="-35" y="-36" width="70" height="70" rx="11" fill="${face}" stroke="${coal}" stroke-width="3"/>
    ${repeat(spots.length,i=>dot((spots[i]%3-1)*20,(Math.floor(spots[i]/3)-1)*20-1,value===1?11:6.9,pip))}`);
}
