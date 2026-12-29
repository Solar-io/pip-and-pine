import type { Bleed } from '../../contract';
import type { Grid, Workshop, Ghost } from '../grid';
import { View } from './view';
import { panorama, season } from './valley';
import { track } from './track';
import { orchard, type Paint } from './orchard';
import { prizes } from './prizes';
import { karts } from './karts';

/** Host supplies the 2x transform and paints the instruments after the race. */
export function scene(
  c: CanvasRenderingContext2D,
  s: Grid,
  width: number,
  workshop: Workshop,
  ghost?: Ghost,
  bleed?: Bleed,
): void {
  const v = new View(c, s, width, bleed),
    p = season(s.course);
  c.save();
  panorama(v, p);
  track(v, p);
  const objects: { depth: number; draw: () => void }[] = [];
  const queue: Paint = (depth, draw) => objects.push({ depth, draw });
  orchard(v, p, queue);
  prizes(v, queue);
  karts(v, workshop, queue, ghost);
  objects.sort((a, b) => b.depth - a.depth);
  for (const o of objects) o.draw();
  c.restore();
}
