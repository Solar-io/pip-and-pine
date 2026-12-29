// What makes Rumble Bowl a race and not a parade: long courses, a field that strings out and
// swaps places, and trucks that go over. Deliberately uses nothing but the race and the road,
// with its own plain driver, so it judges the game and not the game's idea of a driver.
import { expect, test } from 'bun:test';
import { eventOf, events, ME } from '../src/rumble/career';
import { done, startHeat, tick, trackOf } from '../src/rumble/race';
import { idle, pointAt, wrapAngle } from '../src/trucks';

/** Follows the middle of the road and uses the nitro on the straights. `stall` parks it for a while. */
function run(id: string, seed: number, stall?: [from: number, to: number]) {
  const event = eventOf(id)!;
  const track = trackOf(event);
  const up = event.town;
  const heat = startHeat(event, { engine: up, tyres: up, shocks: up, nitro: up });
  const me = heat.race.trucks[ME];
  const samples: { spread: number; order: number[]; leader: number }[] = [];
  let theirs = 0; // how far the best rival had got at 45 seconds
  let wipes = 0,
    mine = 0;
  for (let n = 0; !done(heat) && n < 60 * 300; n++) {
    const speed = Math.hypot(me.vx, me.vy);
    const to = pointAt(track, me.s + 8 + speed * 0.4);
    const off = wrapAngle(Math.atan2(to.y - me.y, to.x - me.x) - me.heading);
    const bend = Math.abs(wrapAngle(pointAt(track, me.s + 16 + speed).angle - pointAt(track, me.s).angle));
    const parked = stall && heat.race.time > stall[0] && heat.race.time < stall[1];
    tick(event, heat, parked ? { ...idle, brake: speed > 1 } : { ...idle, gas: true, steer: Math.max(-1, Math.min(1, off * 2.6 + Math.sin(n / 17 + seed) * 0.2)), nitro: bend < 0.3 });
    for (const e of heat.race.events) if ((e.kind as string) === 'wipe' || e.kind === 'botch') (wipes++, e.truck === ME && mine++);
    if (heat.count === 0 && heat.race.time <= 45) theirs = Math.max(...heat.race.trucks.filter((_, i) => i !== ME).map((t) => t.progress));
    if (n % 60 === 0 && heat.count === 0 && !heat.race.finished.length) {
      const way = heat.race.trucks.map((t, i) => [t.progress, i]).sort((a, b) => b[0] - a[0]);
      samples.push({ spread: way[0][0] - way[5][0], order: way.map((w) => w[1]), leader: way[0][0] });
    }
  }
  return { heat, samples, wipes, mine, theirs };
}
const nights = ['marlow-1', 'calloway-2', 'cinder-1', 'juniper-3'];
const races = nights.flatMap((id) => [1, 2, 3].map((seed) => ({ id, ...run(id, seed) })));
const mean = (of: (r: (typeof races)[number]) => number) => races.reduce((n, r) => n + of(r), 0) / races.length;
/** How many pairs of trucks changed places between one second and the next. */
const passes = (r: (typeof races)[number]) =>
  r.samples.slice(1).reduce((n, now, k) => {
    const was = r.samples[k].order;
    return n + now.order.reduce((m, a, i) => m + now.order.slice(i + 1).filter((b) => was.indexOf(a) > was.indexOf(b)).length, 0);
  }, 0);

test('every course is at least twice the length it was, with a side road', () => {
  // Lap lengths of the first edition, in metres.
  const before = { 'marlow-1': 397, 'marlow-2': 433, 'marlow-3': 397, 'calloway-1': 425, 'calloway-2': 560, 'calloway-3': 425, 'cinder-1': 512, 'cinder-2': 762, 'cinder-3': 512, 'juniper-1': 560, 'juniper-2': 536, 'juniper-3': 560 };
  for (const e of events) expect([e.id, trackOf(e).length > before[e.id as keyof typeof before] * 2]).toEqual([e.id, true]);
  for (const e of events) {
    const { from, to, points } = trackOf(e).cuts[0];
    const length = points.slice(1).reduce((n, p, i) => n + Math.hypot(p.x - points[i].x, p.y - points[i].y), 0);
    expect([e.id, to - from - length > 40]).toEqual([e.id, true]);
  }
});

test('the field strings out as a race goes on, and does not travel as one group', () => {
  const early = mean((r) => r.samples[8].spread),
    late = mean((r) => r.samples.at(-1)!.spread);
  expect(late).toBeGreaterThan(early * 2.5);
  expect(late).toBeGreaterThan(200);
  // After the first quarter minute, all six within 80 m of each other is rare.
  expect(mean((r) => r.samples.slice(15).filter((s) => s.spread < 80).length / (r.samples.length - 15))).toBeLessThan(0.08);
});

test('places keep changing hands, and the lead is not settled off the line', () => {
  expect(mean(passes)).toBeGreaterThan(15);
  expect(mean((r) => new Set(r.samples.map((s) => s.order[0])).size)).toBeGreaterThanOrEqual(2);
});

test('trucks wipe out, rivals and player alike, without it never stopping', () => {
  expect(mean((r) => r.wipes)).toBeGreaterThan(6);
  expect(mean((r) => r.wipes - r.mine)).toBeGreaterThan(4);
  expect(races.reduce((n, r) => n + r.mine, 0)).toBeGreaterThan(0);
  for (const r of races) expect([r.id, r.wipes < 70]).toEqual([r.id, true]);
});

test('nobody waits for a player who stops, and there is road enough to get places back', () => {
  let lost = 0,
    regained = 0;
  for (const id of ['marlow-1', 'calloway-2', 'cinder-1']) {
    const free = run(id, 1),
      held = run(id, 1, [20, 27]);
    // The rivals drive their own race: seven seconds of yours moves their times very little.
    expect(Math.abs(held.theirs - free.theirs)).toBeLessThan(free.theirs * 0.08);
    const places = held.samples.map((s) => s.order.indexOf(ME));
    const worst = Math.max(...places.slice(20, 35));
    lost += worst - places[19];
    regained += worst - Math.min(...places.slice(35));
  }
  expect(lost).toBeGreaterThan(3);
  expect(regained).toBeGreaterThan(0);
});
