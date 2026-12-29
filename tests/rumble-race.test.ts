// Stand-in players race every event, so the tour is winnable by driving and by nothing else.
import { expect, test } from 'bun:test';
import { events, eventOf, ME, type Event } from '../src/rumble/career';
import { flip, hang, startHeat, tick, trackOf, type Heat } from '../src/rumble/race';
import { idle, nitroCapacity, pointAt, project, type Input } from '../src/trucks';
import { lazy, people, person, play, type Skill } from './rumble-bots';

// What somebody who spends their winnings has bolted on by each night.
const garage = [0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4];
const field = (event: Event, skill: Skill, runs: number, upgrades = garage[events.indexOf(event)]) =>
  Array.from({ length: runs }, (_, i) => play(event, person(skill, i * 977 + 3), upgrades));
const count = (runs: ReturnType<typeof field>, place: number) => runs.filter((r) => r.finished && r.place <= place).length;

test('doing nothing, or holding any one thing down, never even finishes, fully upgraded or not', () => {
  events.forEach((event, i) => {
    // The rhythmic tappers take every third night: each race here is minutes long.
    for (const [name, driver] of Object.entries(lazy).filter(([name]) => !name.startsWith('tap') || i % 3 === 0))
      for (const upgrades of i ? [i % 2 ? 4 : 0] : [0, 4]) expect([event.id, name, upgrades, play(event, driver, upgrades).finished]).toEqual([event.id, name, upgrades, false]);
  });
}, 600_000);

test('somebody new always finishes the first race, often on the podium, and sometimes wins it', () => {
  const runs = field(events[0], people.newcomer, 12, 0);
  expect(runs.every((r) => r.finished)).toBeTrue();
  expect(count(runs, 3)).toBeGreaterThanOrEqual(6);
  expect(count(runs, 1)).toBeGreaterThanOrEqual(3);
  expect(Math.max(...runs.map((r) => r.time))).toBeLessThan(130); // two laps, each more than twice the old length
});

test('steering alone carries you through the first town and no further', () => {
  const wins = (from: number, to: number) => events.slice(from, to).reduce((n, e) => n + count(field(e, people.steerer, 5), 1), 0);
  expect(events.slice(0, 3).map((e) => count(field(e, people.steerer, 5), 3))).toEqual([5, 5, 5]); // always on the podium
  expect(wins(0, 3)).toBeGreaterThanOrEqual(3);
  expect(wins(5, 12) / (7 * 5)).toBeLessThan(0.25);
}, 600_000);

test('sliding, flipping and nitro together can win every final on the tour', () => {
  for (const event of events) {
    const runs = field(event, people.ace, 8);
    expect([event.id, runs.every((r) => r.finished), count(runs, 1) > 0, count(runs, 3) >= 4]).toEqual([event.id, true, true, true]);
  }
}, 600_000);

test('each move is worth learning: flips, slides and nitro all take time off', () => {
  const mean = (skill: Skill) => {
    let sum = 0;
    for (const e of [events[0], events[4], events[7]]) sum += field(e, skill, 6, 2).reduce((n, r) => n + r.time, 0) / 6;
    return sum;
  };
  const { ace } = people;
  const all = mean(ace);
  expect(mean({ ...ace, flip: false })).toBeGreaterThan(all);
  expect(mean({ ...ace, nitro: false, flip: false })).toBeGreaterThan(all + 3);
  expect(mean({ ...ace, slide: false })).toBeGreaterThan(all);
}, 600_000);

// ---- What the buttons mean -------------------------------------------------------------
function rolling(id = 'marlow-1') {
  const event = eventOf(id)!;
  const heat = startHeat(event, { engine: 0, tyres: 0, shocks: 0, nitro: 0 });
  heat.count = 0;
  const me = heat.race.trucks[ME];
  const go = (input: Partial<Input>, ticks: number, until?: () => boolean) => {
    for (let n = 0; n < ticks && !until?.(); n++) tick(event, heat, { ...idle, gas: true, ...input });
  };
  return { event, heat, me, go, speed: () => Math.hypot(me.vx, me.vy) };
}
/** Everybody else waits on the far side of the lap, out of the way. */
function clear({ event, heat }: ReturnType<typeof rolling>) {
  const track = trackOf(event);
  heat.race.trucks.forEach((t, i) => {
    if (i === ME) return;
    const s = track.length * 0.5 + i * 14;
    const p = pointAt(track, s);
    Object.assign(t, { x: p.x, y: p.y, heading: p.angle, s });
  });
}
/** Alone in the air over a straight, high enough for one flip. */
function flying(): ReturnType<typeof rolling> {
  const r = rolling();
  clear(r);
  Object.assign(r.me, { air: true, z: 0.5, vz: 11, vx: Math.cos(r.me.heading) * 24, vy: Math.sin(r.me.heading) * 24, nitro: 0 });
  return r;
}
const landed = (heat: Heat) => () => heat.race.events.some((e) => e.truck === ME && (e.kind === 'land' || e.kind === 'trick' || e.kind === 'botch'));

test('a landed flip fills the nitro and pays; a bad one costs most of the speed', () => {
  const good = flying();
  expect(hang(good.me)).toBeGreaterThan(1.2);
  good.go({ brake: true }, 200, () => flip(good.me).turns > 0.9 && flip(good.me).safe);
  good.go({}, 200, landed(good.heat));
  expect([good.heat.stunts, good.me.nitro === nitroCapacity(good.me.upgrades), good.heat.crowd]).toEqual([1, true, 40]);
  const kept = good.speed();
  const bad = flying();
  bad.go({ brake: true }, 200, () => flip(bad.me).turns > 0.42);
  // Let go upside down with the ground coming up.
  bad.me.z = 0.05;
  bad.me.vz = -9;
  bad.go({}, 5, landed(bad.heat));
  bad.go({}, 10);
  expect([bad.heat.stunts, bad.me.nitro, bad.heat.crowd]).toEqual([0, 0, 0]);
  expect(bad.speed()).toBeLessThan(kept * 0.6);
});

test('a light turn with Slide starts a slide, and a button held too long never brakes', () => {
  const r = rolling();
  clear(r);
  r.go({ nitro: true }, 90);
  r.go({ brake: true, steer: 0.2 }, 3);
  expect(r.me.drifting).toBeTrue();
  r.go({ brake: true, steer: 0.5 }, 30);
  const fast = r.speed();
  r.go({ brake: true, steer: 0 }, 20); // straightened up, thumb still down
  expect(r.me.drifting).toBeFalse();
  expect(r.speed()).toBeGreaterThan(fast * 0.95);
  r.go({}, 2);
  r.go({ brake: true }, 20); // a fresh press going straight is the brakes
  expect(r.speed()).toBeLessThan(fast * 0.75);
});

test('driving over a parked car flattens it for good, for a little nitro and a cheer', () => {
  const { event, heat, me, go } = rolling();
  const track = trackOf(event);
  const car = track.obstacles[3]; // on the far side, before anybody else gets there
  const { angle } = pointAt(track, project(track, car).s);
  Object.assign(me, { x: car.x - Math.cos(angle) * 6, y: car.y - Math.sin(angle) * 6, vx: Math.cos(angle) * 22, vy: Math.sin(angle) * 22, heading: angle, nitro: 0 });
  go({}, 60, () => heat.race.crushed[3]);
  expect([heat.race.crushed[3], me.nitro, heat.crowd]).toEqual([true, 0.5, 20]);
  go({}, 120);
  expect(heat.race.crushed[3]).toBeTrue();
});

test('a truck stuck against a wall is put back on the course facing the right way', () => {
  const { heat, me, go } = rolling();
  go({}, 60);
  me.heading += Math.PI;
  me.vx = me.vy = 0;
  let back = false;
  for (let n = 0; n < 600 && !back; n++) {
    go({ steer: 0.05 }, 1); // somebody at the wheel
    back = heat.race.events.some((e) => e.kind === 'reset' && e.truck === ME) || me.wrong === 0 && n > 200;
  }
  expect(back).toBeTrue();
  go({}, 120);
  expect(me.wrong).toBeLessThan(0.5);
});
