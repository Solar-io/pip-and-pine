// The six ribbon colors. Each has its own symbol, so color is never the only clue.
import type { Colour } from '../types';

export interface Ribbon {
  name: string;
  ink: string;
  deep: string; // edge and shadow
  pale: string; // sheen
  mark: string; // drawn about 0,0 in a 24-unit box
}
export const RIBBON_SET: Record<Colour, Ribbon> = {
  0: { name: 'red heart', ink: '#e5473c', deep: '#97202f', pale: '#ff8a72', mark: 'M0 10.5C-17 0-12.5-11.5-5.5-11.5-2.5-11.5-.8-9.6 0-7.600.8-9.6 2.5-11.5 5.5-11.5 12.5-11.5 17 0 0 10.5Z' },
  1: { name: 'orange sun', ink: '#f98a2b', deep: '#ab4a12', pale: '#ffbd6b', mark: SUN() },
  2: { name: 'yellow star', ink: '#ffd034', deep: '#a8740c', pale: '#ffeb94', mark: 'M0-12.5L3.6-4.3 12.3-3.7 5.7 2.2 7.8 11 0 6.3-7.8 11-5.7 2.2-12.3-3.7-3.6-4.3Z' },
  3: { name: 'green leaf', ink: '#54ae4b', deep: '#22693a', pale: '#98da76', mark: 'M12-12C-5-13-14-5-10 6L-13.5 10.5-11 13-6.5 9.5C6 13 14 2 12-12ZM-7 6.5L4.5-5' },
  4: { name: 'blue drop', ink: '#3192da', deep: '#155393', pale: '#83cdf6', mark: 'M0-13C5-5 10 0 10 5A10 9.5 0 0 1-10 5C-10 0-5-5 0-13Z' },
  5: { name: 'purple moon', ink: '#9560c4', deep: '#522b80', pale: '#c9a0ea', mark: 'M4-12A12 12 0 1 0 11.5 5.5 10 10 0 0 1 4-12Z' },
};
function SUN() {
  const rays = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? 7.6 : 12.6;
    return `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
  });
  return `M${rays.join('L')}Z`;
}
