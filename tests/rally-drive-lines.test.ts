import { expect, test } from 'bun:test';
import type { Input } from '../src/contract';
import { courses, finish, lap, sample } from '../src/race/circuit';
import { rank, type Grid } from '../src/race/grid';
import { drive, grid, validGrid } from '../src/race/drive';

// No perfect-frame taps: choose a line every 200–400 ms, hold until the next decision.
function aim(s: Grid, jump: boolean) {
  const here = s.distance % lap;
  const bend = sample(s.course, s.distance + 14).bend;
  let lane = bend * 0.57;
  for (const f of courses[s.course].features) {
    const gap = (f.at - here + lap) % lap;
    if (gap > 39 || !gap) continue;
    if (f.kind === 'rock') {
      if (!s.flight && gap < 24 && Math.abs(s.lane - f.lane) < 0.36)
        return f.lane + 0.55 * Math.sign(s.lane - f.lane || 1);
      continue;
    }
    if (
      f.kind === 'boost' ||
      f.kind === 'pad' ||
      (jump && f.kind === 'ramp') ||
      (!jump && f.kind === 'box')
    ) {
      lane = f.lane;
      break;
    }
  }
  return lane;
}
function race(tier: number, period: number, offset: number, jump: boolean, course = 0) {
  const s = grid(course, tier);
  let input: Input = { held: {}, pressed: {} },
    close = 0,
    jumps = 0,
    drifts = 0;
  for (let f = 0; s.distance < finish && f < 8000; f++) {
    if ((f + offset) % period === 0) {
      const error = aim(s, jump) - s.lane;
      const held = {
        left: error < -0.12,
        right: error > 0.12,
        a: s.charge,
        b: !!s.item || !!s.threat,
        down: !jump && s.drift < 1 && Math.sign(error) * sample(course, s.distance).bend > 0.34,
      };
      // Items answer a fresh press, so tap on the decision frame.
      input = { held, pressed: { b: held.b } };
    }
    const flying = s.flight,
      sliding = s.drift;
    drive(s, input, 1 / 60);
    input = { ...input, pressed: {} };
    if (!flying && s.flight) jumps++;
    if (sliding === 1 && !s.drift && s.boost) drifts++;
    if (s.distance > 2 * lap && Math.abs(s.distance - Math.max(...s.rivals.map((r) => r.distance))) < 70)
      close++;
  }
  expect(s.distance).toBe(finish);
  expect(validGrid(s)).toBeTrue();
  return {
    tier,
    period,
    offset,
    jump,
    time: +s.time.toFixed(2),
    rank: rank(s),
    close: close / 60,
    jumps,
    drifts,
    gap: Math.round(s.distance - Math.max(...s.rivals.map((r) => r.distance))),
  };
}

test('sport: two gold lines with a lap-three challenger at thumb cadence', () => {
  for (const jump of [true, false]) {
    const results = [12, 18, 24].flatMap((period) =>
      [0, 4, 8, 11].map((offset) => race(1, period, offset, jump)),
    );
    const gold = results.filter(
      (r) => r.rank === 1 && r.time < 65 && (jump ? r.jumps >= 5 : r.drifts >= 1 && r.jumps <= 2),
    );
    expect(gold.length).toBeGreaterThanOrEqual(2);
    expect(gold.some((r) => r.close >= 6 && Math.abs(r.gap) < 70)).toBeTrue();
    expect(gold.some((r) => r.period >= 18)).toBeTrue();
    expect(results.some((r) => r.period === 24 && r.rank <= 2)).toBeTrue();
  }
});

test('three paces on every course', () => {
  courses.forEach((_, i) => {
    const results = [0, 1, 2].map((tier) => race(tier, 15, 0, true, i));
    expect(results[0].rank).toBe(1);
    // Compare unimpeded speed rather than how many hits happened on each run.
    const speeds = [0, 1, 2].map((tier) => {
      const s = grid(i, tier);
      s.distance = lap;
      for (let frame = 0; frame < 180; frame++) drive(s, { held: {}, pressed: {} }, 1 / 60);
      return s.speed;
    });
    expect(speeds[0]).toBeLessThan(speeds[1]);
    expect(speeds[1]).toBeLessThan(speeds[2]);
  });
});
