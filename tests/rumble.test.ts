// Rumble Bowl's career, money, saves, thumbs and shapes. The driving itself is in rumble-race.test.ts.
import { expect, test } from 'bun:test';
import { sampler } from '../src/audio/effects';
import { games } from '../src/catalog';
import { checkpoint, create, decode, empty } from '../src/library';
import { bestLabel } from '../src/records';
import { bodies, bosses, eventOf, events, FIELD, lineup, ME, towns, type Look } from '../src/rumble/career';
import { buildArena } from '../src/rumble/gl/arena';
import { TRUCK_BONES, carMesh, pickupMesh, truckMesh } from '../src/rumble/gl/truck';
import type { Mesh } from '../src/rumble/gl/mesh';
import { BONES } from '../src/rumble/gl/shaders';
import { wheel, zone } from '../src/rumble/input';
import { earned, prizes, rivalsOf, startHeat, tick, trackOf } from '../src/rumble/race';
import { beaten, bodyOpen, buy, champion, initial, nextUp, open, parts, prices, settle, snapshot, townOpen, valid, wins, type RumbleState } from '../src/rumble/state';
import { idle, surfaceAt } from '../src/trucks';
import { lazy, play } from './rumble-bots';

const rumble = games.find((g) => g.id === 'rumble')!;
const race = (id: string) => eventOf(id)!;
/** Win everything up to, not including, an event. */
function until(id: string) {
  const s = initial();
  for (const e of events) {
    if (e.id === id) break;
    settle(s, e, 1, 0);
  }
  return s;
}

test('the tour opens a race at a time: top three for the final, the boss for the next town', () => {
  const s = initial();
  const can = () => events.filter((e) => open(s, e)).map((e) => e.id);
  expect(can()).toEqual(['marlow-1', 'marlow-2']);
  expect(nextUp(s).id).toBe('marlow-1');
  settle(s, race('marlow-1'), 3, 0);
  settle(s, race('marlow-2'), 4, 0);
  expect(can()).toEqual(['marlow-1', 'marlow-2']);
  expect(nextUp(s).id).toBe('marlow-2'); // the heat that is holding up the final
  expect(settle(s, race('marlow-2'), 2, 0).opened.map((e) => e.id)).toEqual(['marlow-3']);
  expect(nextUp(s).id).toBe('marlow-3');
  const second = settle(s, race('marlow-3'), 2, 0);
  expect([second.unlocked, second.opened.length, townOpen(s, 1), bodyOpen(s, 'hayrick')] as unknown[]).toEqual([null, 0, false, false]);
  const first = settle(s, race('marlow-3'), 1, 0);
  expect([first.unlocked, first.opened.map((e) => e.id)] as unknown[]).toEqual(['hayrick', ['calloway-1', 'calloway-2']]);
  expect([beaten(s, 0), townOpen(s, 1), bodyOpen(s, 'hayrick'), bodyOpen(s, 'chipvan')]).toEqual([true, true, true, false]);
  expect(nextUp(s).id).toBe('calloway-1'); // on to the new town, though two heats were never won
  settle(s, race('marlow-3'), 6, 0);
  expect(s.best['marlow-3']).toBe(1); // a bad night never takes anything back
});

test('winning the last final crowns the champion once', () => {
  const s = until('juniper-3');
  expect([champion(s), wins(s)] as unknown[]).toEqual([false, 11]);
  const r = settle(s, race('juniper-3'), 1, 0);
  expect([r.crowned, r.unlocked, champion(s), wins(s)] as unknown[]).toEqual([true, 'regent', true, 12]);
  expect(settle(s, race('juniper-3'), 1, 0).crowned).toBeFalse();
  expect(valid(s)).toBeTrue();
});

test('prize money grows with the place and the town, and buys parts until they run out', () => {
  for (const e of events) {
    const paid = prizes.map((_, i) => settle(until(e.id), e, i + 1, 0).prize);
    expect(paid.every((n, i) => n > 0 && (!i || n < paid[i - 1]))).toBeTrue();
  }
  const s = initial();
  expect([buy(s, 'engine'), s.cash, s.upgrades.engine] as unknown[]).toEqual([false, 0, 0]);
  settle(s, race('marlow-1'), 1, 45);
  expect(s.cash).toBe(prizes[0] + 45);
  expect([buy(s, 'engine'), s.cash, s.upgrades.engine] as unknown[]).toEqual([true, prizes[0] + 45 - prices[0], 1]);
  s.cash = 99_999;
  for (const p of parts) while (buy(s, p.id));
  expect(s.upgrades).toEqual({ engine: 4, tyres: 4, shocks: 4, nitro: 4 });
  expect(s.cash).toBe(99_999 - 4 * (300 + 600 + 1000 + 1500) + 300);
  settle(s, race('marlow-1'), 1, 99_999);
  expect(valid(s)).toBeTrue();
});

test('winning every race pays for most of the garage by the last final', () => {
  const cost = parts.length * prices.reduce((a, b) => a + b);
  const earned = until('juniper-3').cash;
  expect(earned).toBeGreaterThan(cost * 0.6);
  expect(earned).toBeLessThan(cost * 1.1);
});

test('a race in progress is saved to the last decimal and carries on exactly', () => {
  const s = initial();
  const e = race('marlow-1');
  const heat = (s.heat = startHeat(e, s.upgrades));
  const thumb = (n: number) => ({ ...idle, gas: true, steer: Math.sin(n / 40) * 0.5, brake: n % 200 > 160, nitro: n % 300 > 250 });
  for (let n = 0; n < 1500; n++) {
    tick(e, heat, thumb(n));
    if (n % 100 === 0) {
      const saved = snapshot(s);
      expect([n, valid(saved), valid(JSON.parse(JSON.stringify(saved)))]).toEqual([n, true, true]);
    }
  }
  const copy = JSON.parse(JSON.stringify(snapshot(s))) as RumbleState;
  for (let n = 1500; n < 2400; n++) {
    tick(e, heat, thumb(n));
    tick(e, copy.heat!, thumb(n));
  }
  expect(snapshot(copy)).toEqual(snapshot(s));
});

test('a backup keeps the tour, the race and the shelf record', () => {
  const state = until('calloway-2');
  state.heat = startHeat(race('calloway-2'), state.upgrades);
  const book = empty();
  book.slots['solo:rumble'] = checkpoint(rumble, create(rumble, 'solo'), state);
  const loaded = decode(JSON.stringify(book), games).slots['solo:rumble'];
  expect(loaded.state).toEqual(state);
  expect(bestLabel('rumble', loaded.record!)).toBe('Best 4 wins');
  expect(loaded.record!.gold).toBeFalse();
  const fresh = create(rumble, 'solo', loaded);
  expect([fresh.state, fresh.record]).toEqual([initial(), { best: 4, gold: false }]);
  const all = until('');
  expect(checkpoint(rumble, create(rumble, 'solo'), all).record).toEqual({ best: 12, gold: true });
  book.slots['solo:rumble'] = { ...loaded, state: { ...state, cash: 1e9 } };
  expect(() => decode(JSON.stringify(book), games)).toThrow();
});

test('untrusted saves are refused unless every field is possible', () => {
  const good = until('calloway-1');
  good.heat = startHeat(race('calloway-1'), good.upgrades);
  expect(valid(good)).toBeTrue();
  const bad: Record<string, unknown>[] = [
    { kind: 'rumble-2' }, { cash: -1 }, { cash: 1.5 }, { cash: '900' }, { cash: 100_000 }, { cash: NaN },
    { upgrades: { engine: 5, tyres: 0, shocks: 0, nitro: 0 } }, { upgrades: { engine: 1 } }, { upgrades: [] },
    { body: 'regent' }, { body: 'chipvan' }, { body: '<img src=x onerror=alert(1)>' }, { body: 'toString' },
    { paint: 8 }, { paint: -1 }, { paint: '#fff' }, { raced: -2 }, { raced: 1e6 },
    { best: { nowhere: 1 } }, { best: { ...good.best, 'marlow-1': 0 } }, { best: { ...good.best, 'marlow-1': 7 } }, { best: [] },
    { best: { 'juniper-3': 1 } }, { best: { 'marlow-3': 1 } }, { best: JSON.parse('{"__proto__":1}') },
    { heat: undefined }, { heat: {} }, { heat: 'marlow-1' }, { extra: true },
  ];
  for (const change of bad) expect([change, valid({ ...good, ...change })]).toEqual([change, false]);
  for (const value of [null, 0, 'x', [], {}]) expect(valid(value)).toBeFalse();
});

test('a doctored race is refused', () => {
  const s = until('calloway-1');
  const e = race('calloway-1');
  s.heat = startHeat(e, s.upgrades);
  for (let n = 0; n < 600; n++) tick(e, s.heat, { ...idle, gas: true });
  const good = JSON.stringify(snapshot(s));
  const with_ = (change: (h: any) => void) => {
    const copy = JSON.parse(good);
    change(copy.heat);
    return valid(copy);
  };
  expect(with_(() => {})).toBeTrue();
  const cheats: ((h: any) => void)[] = [
    (h) => (h.event = 'juniper-3'), (h) => (h.event = 'marlow-1'), (h) => (h.event = null), (h) => (h.count = 9), (h) => (h.crowd = 1e7), (h) => (h.spent = 1), (h) => (h.more = 1),
    (h) => (h.race.laps = 1), (h) => (h.race.time = -5), (h) => (h.race.rules.gravity = 2), (h) => (h.race.rules.tricks = 'yes'),
    (h) => h.race.trucks.pop(), (h) => h.race.trucks.push(h.race.trucks[0]), (h) => (h.race.trucks[ME].x = 1e9), (h) => (h.race.trucks[ME].x = null),
    (h) => (h.race.trucks[ME].upgrades.engine = 4), (h) => (h.race.trucks[ME].finish = 3), (h) => (h.race.trucks[ME].ai = h.race.trucks[0].ai), (h) => (h.race.trucks[0].ai = null),
    (h) => (h.race.trucks[0].name = '<b>'), (h) => delete h.race.trucks[0].vz, (h) => (h.race.trucks[ME].nitro = 50), (h) => (h.race.trucks[ME].progress = 8999),
    (h) => (h.race.finished = [ME]), (h) => (h.race.finished = [0]), (h) => (h.race.finished = [0, 0]), (h) => (h.race.crushed = []), (h) => (h.race.crushed[0] = 'x'), (h) => (h.race.pickups[0] = -1),
    (h) => (h.race.events = [{ kind: 'finish', truck: ME, value: 1 }]), (h) => (h.race.trucks = 'six'),
  ];
  cheats.forEach((cheat, i) => expect([i, with_(cheat)]).toEqual([i, false]));
});

test('every event has six named trucks, room for its jumps and cars, and a driver ends up racing', () => {
  const looks: Look = { body: 'pickup', paint: '#1f7a55', trim: '#ffd27a', number: 27 };
  expect(new Set(events.map((e) => e.id)).size).toBe(events.length);
  for (const e of events) {
    const track = trackOf(e);
    const field = lineup(e, looks);
    expect([e.id, field.length, new Set(field.map((l) => l.number)).size]).toEqual([e.id, FIELD, FIELD]);
    expect(rivalsOf(e)[ME]).toBeNull();
    if (e.boss) expect(rivalsOf(e)[ME + 1]).toBe(bosses[towns[e.town].boss]);
    expect(e.skills.length).toBe(FIELD - 1);
    expect(track.ramps.length).toBeGreaterThanOrEqual(2);
    expect(track.obstacles.length).toBeGreaterThanOrEqual(5);
    // Nothing worth having is out of reach.
    for (const p of [...track.pickups, ...track.obstacles]) {
      const heat = startHeat(e, initial().upgrades);
      expect([e.id, surfaceAt(track, { ...heat.race.trucks[ME], x: p.x, y: p.y })]).not.toEqual([e.id, 'grass']);
    }
  }
});

test('one thumb steers finely near the middle, and the right side is two big zones', () => {
  expect([wheel(0), wheel(3), wheel(-3)].map(Math.abs)).toEqual([0, 0, 0]);
  expect(wheel(16)).toBeGreaterThan(0.05);
  expect(wheel(16)).toBeLessThan(0.3);
  expect([wheel(52), wheel(400), wheel(-52)]).toEqual([1, 1, -1]);
  for (let x = 1; x < 60; x++) expect(wheel(x)).toBeGreaterThanOrEqual(wheel(x - 1));
  for (const [w, h] of [[393, 852], [852, 393], [320, 568], [568, 320], [1440, 900]]) {
    expect([zone(10, 10, w, h), zone(w / 2 - 1, h - 1, w, h)]).toEqual(['steer', 'steer']);
    // Where the pads are drawn is inside the zone they stand for, with space round them.
    const short = h <= 520;
    const [slide, nitro] = short ? [112, 88] : [122, 98];
    const low = 24 + slide / 2, high = (short ? 148 : 166) + nitro / 2;
    expect([w, h, zone(w - 20 - slide / 2, h - low, w, h), zone(w - 30 - nitro / 2, h - high, w, h)]).toEqual([w, h, 'slide', 'nitro']);
    expect(Math.min(h * 0.42, 190)).toBeGreaterThan(100);
  }
});

test('a whole race sounds like one: every cue is a real voice, nothing is too loud or too busy', () => {
  const e = race('marlow-1');
  const heat = startHeat(e, initial().upgrades);
  const cue = sampler('rumble');
  let now = 0,
    recent: number[] = [],
    busiest = 0;
  const heard = new Set<string>();
  const play = (voice: string, hz: number, level: number, delay = 0) => {
    heard.add(voice);
    expect([Number.isFinite(hz) && hz > 20 && hz < 4000, level > 0 && level < 0.35, delay >= 0 && delay < 1]).toEqual([true, true, true]);
    recent.push(now);
  };
  const names = ['light', 'go', 'jump', 'land', 'thud', 'crush', 'bump', 'tap', 'wall', 'botch', 'boost', 'nitro', 'can', 'coin', 'trick', 'lap', 'last', 'win', 'over'];
  for (let n = 0; n < 2400; n++) {
    now += 1 / 60;
    tick(e, heat, { ...idle, gas: true, steer: Math.sin(n / 30) * 0.4 });
    const me = heat.race.trucks[ME];
    cue({ cues: n % 40 ? [] : [names[(n / 40) % names.length]], speed: Math.hypot(me.vx, me.vy) + 6, load: (n % 100) / 75, slide: me.drifting, air: me.air, rival: 0.7 }, now, play);
    recent = recent.filter((t) => t > now - 1);
    busiest = Math.max(busiest, recent.length);
  }
  expect(heard.size).toBeGreaterThan(8);
  expect(busiest).toBeLessThan(60);
  const before = recent.length;
  cue({ cues: [], speed: 0, load: 0, slide: true, air: false, rival: 1 }, now + 5, play);
  expect(recent.length).toBe(before); // parked is silent
});

// ---- Shapes -------------------------------------------------------------------------
function inspect(mesh: Mesh, bones: number) {
  const bytes = mesh.buffer();
  const view = new DataView(bytes.buffer as ArrayBuffer, bytes.byteOffset, bytes.byteLength);
  const stride = bytes.byteLength / mesh.count;
  let bad = 0,
    top = 0;
  for (let i = 0; i < mesh.count; i++) {
    for (let k = 0; k < 3; k++) {
      const v = view.getFloat32(i * stride + k * 4, true);
      if (!Number.isFinite(v) || Math.abs(v) > 1500) bad++;
    }
    top = Math.max(top, view.getUint8(i * stride + 24));
  }
  expect([bad, mesh.count % 3, top < bones]).toEqual([0, 0, true]);
  return mesh.count / 3;
}
test('trucks are solid, light enough for a phone, and every wheel has a bone to ride on', () => {
  expect(TRUCK_BONES).toBeLessThanOrEqual(BONES);
  for (const body of bodies) {
    const n = inspect(truckMesh(body), TRUCK_BONES);
    expect(n).toBeGreaterThan(300);
    expect(n).toBeLessThan(4000);
  }
  inspect(carMesh(7), BONES);
  inspect(pickupMesh(['nitro', 'cash']), BONES);
});
test('every arena is built from finite triangles and stays inside a phone’s budget', () => {
  for (const e of events) {
    const arena = buildArena(trackOf(e), towns[e.town], 7);
    const n = inspect(arena.solid, 1) + inspect(arena.ground, 1) + inspect(arena.land, 1) + arena.crowd.count / 3;
    expect([e.id, n < 60_000]).toEqual([e.id, true]);
    expect(arena.lamps.length).toBeGreaterThanOrEqual(4);
  }
});
test('a truck left to itself runs out of time and is paid nothing', () => {
  for (const e of events) {
    const heat = play(e, lazy.nothing, 4).heat;
    expect(heat.race.trucks[ME].finish).toBeNull();
    expect(earned(heat, e)).toBe(false);
  }
  const s = initial();
  const r = settle(s, race('marlow-1'), 6, 65, false);
  expect([r.prize, r.crowd, r.record, s.cash, Object.keys(s.best).length]).toEqual([0, 0, false, 0, 0]);
  expect(valid(structuredClone(s))).toBe(true);
}, 600_000);
test('out of time with half the laps done is still paid', () => {
  const e = race('marlow-1');
  const heat = startHeat(e, initial().upgrades);
  const me = heat.race.trucks[ME];
  const lapLength = trackOf(e).length;
  me.progress = lapLength * (Math.ceil(e.laps / 2) - 1) + 1;
  expect(earned(heat, e)).toBe(false);
  me.progress += lapLength;
  expect(earned(heat, e)).toBe(true);
});
