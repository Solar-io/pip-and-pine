import { roadSpeed } from './combat';
import { gap, locate, maps, totals } from './maps';
import { HEIGHT, WIDTH, type Battle, type Point } from './model';

// Return one snapshot. The sight asks again each frame until the player points somewhere.
export function leadAim(b: Pick<Battle, 'map' | 'enemies'>, blockSpeed?: number): Point {
  let aim = maps[b.map].hazard.center;
  let least = Infinity;
  for (const e of b.enemies) {
    const remaining = totals[b.map][e.route] - e.distance;
    if (e.hp <= 0 || remaining >= least) continue;
    const point = locate(b.map, e);
    if (point[0] < 0 || point[0] > WIDTH || point[1] < 0 || point[1] > HEIGHT) continue;
    // Leave 850 ms of real time to press Enter, following this road around bends.
    // The wall lasts five game seconds, so even an immediate 2× cast has time.
    if (blockSpeed) {
      const zone = maps[b.map].hazard;
      const pace = roadSpeed(b.map, e, gap(point, zone.center) <= zone.radius);
      const lead = pace * 0.85 * blockSpeed;
      aim = locate(b.map, { route: e.route, distance: e.distance + Math.min(remaining, lead) });
    } else aim = point;
    least = remaining;
  }
  return aim;
}
