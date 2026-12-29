import { PLACE, places, type PlaceId } from './model';

export interface Seam {
  at: number;
  from: PlaceId;
  to: PlaceId;
  name: string;
}
// The mark where one place gives way to the next. On a fork's own mark it stands a little
// before the signs, where there is never a gate, so the two are not in each other's way.
function seam(i: number): Seam {
  const mark = i * PLACE,
    to = places[i % places.length]!;
  return { at: (mark - 100) % 150 ? mark : mark - 12, from: places[(i - 1) % places.length]!.id, to: to.id, name: to.name };
}
/** The gateway in sight, from the moment it looms up until it has gone past the picture's edge. */
export function seamNear(t: number): Seam | undefined {
  for (let i = Math.max(1, Math.floor(t / PLACE)); ; i++) {
    const s = seam(i);
    if (s.at - t > 58) return;
    if (s.at - t > -10.4) return s;
  }
}
/** Nothing else spans the road just before a gateway: its sign must be read. */
export function overhead(mark: number): boolean {
  const i = Math.floor(mark / PLACE) + 1;
  return Math.min(Math.abs(seam(i).at - mark), Math.abs(seam(Math.max(1, i - 1)).at - mark)) > 34;
}
