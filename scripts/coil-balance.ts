// bun scripts/coil-balance.ts — Quiet, 90 seconds or two crashes. No boost or lookahead.
import { start, swim } from '../src/race/arena/swim';
import { bloom, bloomRadius, distance, hazard, point, type Arena } from '../src/race/arena/world';

// Reconsider every fifth of a second. Favor food close ahead, avoid visible
// bodies and land. Compare chasing the map flower with favoring rich spills.
function steer(s: Arena, chase: boolean) {
  const prize = bloom(s);
  const [p] = s.swimmers;
  const food = s.food.filter((f) => distance(f, p) < 430 ** 2);
  const risks = s.swimmers.flatMap((r, i) =>
    [...(i ? [r] : []), ...r.trail.slice(i ? 0 : 6).map(point)].filter((q) => distance(q, p) < 220 ** 2),
  );
  let best = -Infinity, aim = p.angle;
  for (let i = -12; i <= 12; i++) {
    const angle = p.angle + i * 0.115;
    const x = Math.cos(angle), y = Math.sin(angle);
    let score = -Math.abs(i * 0.115) * 7;
    for (let d = 30; d <= 165; d += 22) {
      const q = { x: p.x + d * x, y: p.y + d * y };
      if (hazard(q, 36)) score -= 12000 / d;
      for (const r of risks) if (distance(q, r) < 33 ** 2) score -= 7000 / d;
    }
    for (const f of food) {
      const turn = angle - Math.atan2(f.y - p.y, f.x - p.x);
      const diff = Math.atan2(Math.sin(turn), Math.cos(turn));
      const weight = chase ? (distance(f, prize) < bloomRadius ** 2 ? 2.5 : 1) : f.value > 1 ? 2 : 1;
      score += 1500 / (20 + Math.sqrt(distance(f, p))) * weight * f.value / (1 + diff ** 2 * 75);
    }
    if (chase) score += Math.cos(angle - Math.atan2(prize.y - p.y, prize.x - p.x)) * 9;
    if (score > best) {
      best = score;
      aim = angle;
    }
  }
  return aim;
}

for (const chase of [true, false]) {
  const crowns: number[] = [];
  for (let i = 1; i <= 14; i++) {
    const seed = i * 12345;
    const s = start(0, undefined, seed);
    while (s.tick < 90 * 60 && s.lives && s.lead < 600) {
      swim(s, { held: {}, pressed: {}, aim: s.tick % 12 ? undefined : steer(s, chase) });
    }
    const result = s.lead === 600 ? 'crown' : s.lives ? 'timeout' : s.crash;
    if (result === 'crown') crowns.push(s.tick);
    console.log(chase ? 'bloom' : 'spill', seed, result, s.tick, (s.tick / 60).toFixed(2));
  }
  console.log(`${crowns.length}/14 crowns; ${crowns.filter((t) => t < 45 * 60).length} before 45s`);
  if (!crowns.length || crowns.some((t) => t < 45 * 60)) process.exitCode = 1;
}
