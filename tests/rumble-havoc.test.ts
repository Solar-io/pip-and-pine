// Wipeouts, hazards, the side roads and the saves that go with them.
import { expect, test } from 'bun:test';
import { eventOf, events, ME } from '../src/rumble/career';
import { causes, GRACE, WRECK } from '../src/rumble/havoc';
import { startHeat, tick, trackOf } from '../src/rumble/race';
import { initial, settle, valid, type RumbleState } from '../src/rumble/state';
import { fireAt, hazardAt, layouts, type HazardKind } from '../src/rumble/tracks';
import { idle, pointAt, STEP, type Input } from '../src/trucks';

/** The player alone on the road, everybody else parked far away. */
function alone(id = 'juniper-3') {
  const event = eventOf(id)!;
  const track = trackOf(event);
  const heat = startHeat(event, initial().upgrades);
  heat.count = 0;
  const me = heat.race.trucks[ME];
  const away = () => heat.race.trucks.forEach((t, i) => i !== ME && Object.assign(t, { x: 399 - i * 5, y: 399, vx: 0, vy: 0 }));
  const put = (x: number, y: number, heading: number, speed: number) =>
    Object.assign(me, { x, y, heading, vx: Math.cos(heading) * speed, vy: Math.sin(heading) * speed, z: 0, vz: 0, air: false });
  const wiped: string[] = [];
  const go = (input: Partial<Input>, ticks: number) => {
    for (let n = 0; n < ticks; n++) {
      away();
      tick(event, heat, { ...idle, gas: true, ...input });
      for (const e of heat.race.events) if (e.kind === 'wipe' && e.truck === ME) wiped.push(causes[e.value]);
    }
  };
  return { event, track, heat, me, put, go, wiped };
}

test('every listed jump and hazard found room on its course', () => {
  for (const e of events) {
    const track = trackOf(e),
      plan = layouts[e.layout];
    const listed = (name: string) => [...plan.features, plan.cut.feature].filter((f) => f === name).length;
    for (const kind of ['ball', 'fire', 'roller', 'oil'] as const) expect([e.id, kind, track.hazards.filter((h) => h.kind === kind).length]).toEqual([e.id, kind, listed(kind)]);
    expect([e.id, track.pits.length]).toEqual([e.id, listed('gap')]);
    expect([e.id, track.obstacles.length]).toEqual([e.id, 3 * (listed('cars') + listed('carjump'))]);
    expect(track.ramps.length).toBe(listed('kicker') + listed('sky') + listed('table') + 2 * (listed('double') + listed('gap')) + listed('carjump'));
    expect(track.hazards.length).toBeLessThanOrEqual(22); // one bone each
  }
});

test('each hazard knocks a truck over, and it is driving again within two seconds', () => {
  for (const kind of ['barrel', 'fire', 'ball', 'roller'] as HazardKind[]) {
    const event = events.find((e) => trackOf(e).hazards.some((h) => h.kind === kind))!;
    const r = alone(event.id);
    const h = r.track.hazards.find((x) => x.kind === kind)!;
    // Arrive while it is there: wait for a flame to be lit, meet a moving one where it will be.
    while (kind === 'fire' && fireAt(h, r.heat.race.time) < 1) r.heat.race.time += STEP;
    const at = hazardAt(h, r.heat.race.time);
    r.put(at.x, at.y, h.angle, 4);
    r.go({}, 1);
    expect([kind, r.wiped]).toEqual([kind, [kind]]);
    expect(r.me.crash).toBeGreaterThan(1.5);
    r.go({}, Math.ceil(WRECK / STEP) + 1);
    expect([kind, r.me.crash, r.heat.havoc.wreck[ME]]).toEqual([kind, 0, 0]);
    expect(Math.hypot(r.me.vx, r.me.vy)).toBeGreaterThan(8);
  }
  expect(WRECK).toBeLessThanOrEqual(2);
});

test('there is a moment’s grace afterwards, and oil spins without rolling', () => {
  const r = alone('marlow-1');
  const barrel = r.track.hazards.find((h) => h.kind === 'barrel')!;
  r.put(barrel.x, barrel.y, barrel.angle, 10);
  r.go({}, Math.ceil(WRECK / STEP) + 1);
  r.heat.havoc.down.fill(0);
  r.put(barrel.x, barrel.y, barrel.angle, 10);
  r.go({}, 2);
  expect(r.wiped).toEqual(['barrel']);
  expect(r.heat.havoc.safe[ME]).toBeGreaterThan(GRACE - 1);
  const o = alone('marlow-1');
  const oil = o.track.hazards.find((h) => h.kind === 'oil')!;
  o.put(oil.x, oil.y, oil.angle, 24);
  o.go({}, 40);
  expect(Math.abs(Math.atan2(Math.sin(o.me.heading - oil.angle), Math.cos(o.me.heading - oil.angle)))).toBeGreaterThan(0.6);
  expect(o.wiped).toEqual([]);
});

test('a gap jump is cleared at speed; crawl off it and you are in the junk', () => {
  const { track } = alone();
  const pit = track.pits[0];
  const ramp = track.ramps.find((q) => Math.hypot(q.x + Math.cos(q.angle) * q.length - pit.x, q.y + Math.sin(q.angle) * q.length - pit.y) < 1)!;
  // The crawl starts high up the ramp: from the foot it stalls before the lip.
  for (const [speed, up, wiped] of [[26, 0, []], [8, 8, ['pit']]] as const) {
    const r = alone();
    r.put(ramp.x + Math.cos(ramp.angle) * up, ramp.y + Math.sin(ramp.angle) * up, ramp.angle, speed);
    r.go(speed > 20 ? {} : { gas: false }, 150);
    expect([speed, r.wiped]).toEqual([speed, [...wiped]]);
    // Either way you come out the far side.
    expect((r.me.x - pit.x) * Math.cos(pit.angle) + (r.me.y - pit.y) * Math.sin(pit.angle)).toBeGreaterThan(pit.length);
  }
});

test('a hard blow in the side rolls the truck that took it', () => {
  const event = eventOf('marlow-1')!;
  const heat = startHeat(event, initial().upgrades);
  heat.count = 0;
  const [other, me] = [heat.race.trucks[0], heat.race.trucks[ME]];
  const p = pointAt(trackOf(event), 100);
  Object.assign(me, { x: p.x, y: p.y, heading: p.angle, vx: 0, vy: 0, s: 100 });
  const side = p.angle + Math.PI / 2;
  Object.assign(other, { x: p.x - Math.cos(side) * 3.4, y: p.y - Math.sin(side) * 3.4, heading: side, vx: Math.cos(side) * 24, vy: Math.sin(side) * 24, s: 100 });
  tick(event, heat, { ...idle });
  expect(heat.race.events.filter((e) => e.kind === 'wipe').map((e) => [e.truck, causes[e.value]])).toEqual([[ME, 'sideswipe']]);
});

test('the side road is credited as the loop it skips', () => {
  const r = alone('marlow-1');
  const { from, to, points } = r.track.cuts[0];
  const heading = Math.atan2(points[1].y - points[0].y, points[1].x - points[0].x);
  r.put(points[0].x, points[0].y, heading, 20);
  Object.assign(r.me, { s: from, progress: from });
  for (let n = 0; n < 600 && r.me.s < to - 2; n++) {
    // Steer along the side road itself.
    const next = points.find((p) => (p.x - r.me.x) * Math.cos(heading) + (p.y - r.me.y) * Math.sin(heading) > 9) ?? points.at(-1)!;
    const off = Math.atan2(next.y - r.me.y, next.x - r.me.x) - r.me.heading;
    r.go({ steer: Math.max(-1, Math.min(1, Math.atan2(Math.sin(off), Math.cos(off)) * 3)) }, 1);
  }
  expect(r.me.progress).toBeGreaterThan(to - 6);
  expect(r.me.wrong).toBe(0);
});

test('a race saved on the old courses still loads; a meddled new one does not', () => {
  const state: RumbleState = initial();
  settle(state, eventOf('marlow-1')!, 1, 0);
  const heat = startHeat(eventOf('marlow-2')!, state.upgrades);
  state.heat = heat;
  expect(valid(structuredClone(state))).toBeTrue();
  // The first edition's race had neither of these.
  const { course: _c, havoc: _h, ...old } = structuredClone(heat);
  old.race.pickups = [0, 0, 0];
  expect(valid({ ...structuredClone(state), heat: old })).toBeTrue();
  for (const change of [
    (h: any) => (h.course = 1),
    (h: any) => (h.havoc.wreck[0] = 9),
    (h: any) => (h.havoc.wipes = []),
    (h: any) => (h.havoc.down = h.havoc.down.slice(1)),
    (h: any) => (h.havoc.extra = 1),
    (h: any) => delete h.havoc,
  ]) {
    const copy = structuredClone(state);
    change(copy.heat);
    expect(valid(copy)).toBeFalse();
  }
});
