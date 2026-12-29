import { expect, test } from 'bun:test';
import { ahead, bend, lap, pickup, place, rally, weapon } from '../src/race/rally';
import type { Key, Keys } from '../src/contract';

// Playtest line: chase gold, but take ramps and avoid obstacles first. Decisions
// are sampled less often than simulation ticks, with offset starts for each pace.
function run(period: number, offset: number, drift = false) {
  const s = rally.initial();
  let held: Keys = {},
    close = 0;
  for (let f = 0; f < 9000 && !rally.result(s); f++) {
    const pressed: Keys = {};
    if ((f + offset) % period === 0) {
      const feature = ahead(s.distance),
        gold = pickup(s.next),
        curve = bend(s.distance);
      let aim = 0.45 * bend(s.distance + 8);
      if (gold.distance - s.distance < 35)
        aim = s.charge && !s.action!.item ? weapon(s.next).lane : gold.lane;
      if (feature && feature.distance - s.distance < 26) {
        if (feature.kind === 'ramp') aim = feature.lane;
        else if (Math.abs(aim - feature.lane) < 0.42) aim = feature.lane + (feature.lane > 0 ? -0.5 : 0.5);
      }
      const next: Keys = { left: s.lane > aim + 0.06, right: s.lane < aim - 0.06, a: s.charge, b: true };
      if (drift && Math.abs(curve) > 0.42 && (s.action!.slide ?? 0) < 0.4 && !s.boost && !s.action!.air) {
        next.down = true;
        next.left = curve < 0;
        next.right = curve > 0;
      }
      for (const k of Object.keys(next) as Key[]) if (next[k] && !held[k]) pressed[k] = true;
      held = next;
    }
    rally.tick(s, { held, pressed }, 1 / 60);
    if (s.distance >= 2 * lap && Math.abs(s.distance - Math.max(...s.rivals.map((r) => r.distance))) < 70)
      close++;
  }
  expect(rally.result(s)).not.toBeNull();
  expect(rally.valid(s)).toBeTrue();
  return { won: place(s) === 1, close };
}

test('pickup and ramp specialist still has a challenger for six seconds on lap three', () => {
  for (let offset = 0; offset < 6; offset++) expect(run(6, offset).close).toBeGreaterThanOrEqual(360);
});
test('400 ms decisions still allow a win with and without drift', () => {
  for (const drift of [false, true]) {
    const wins = Array.from({ length: 12 }, (_, i) => run(24, i, drift)).filter((r) => r.won).length;
    expect(wins).toBeGreaterThanOrEqual(drift ? 5 : 10);
  }
});

test('collecting gold announces readiness; using it starts the boost', () => {
  const s = rally.initial();
  for (let f = 0; f < 240 && !s.charge; f++) rally.tick(s, { held: {}, pressed: {} }, 1 / 60);
  expect(rally.status(s)).toContain('Boost ready');
  expect(s.action!.message).toBe('Boost ready');
  expect(s.boost).toBe(0);
  rally.tick(s, { held: { a: true }, pressed: { a: true } }, 1 / 60);
  expect(s.action!.message).toBe('Boost');
  expect(s.boost).toBeGreaterThan(1);
  expect(s.charge).toBeFalse();
});
