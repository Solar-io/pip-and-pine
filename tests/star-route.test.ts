import { expect, test } from 'bun:test';
import { cost, maxHull, worlds, type Gear, type Patrol } from '../src/patrol/model';
import { advanceRoute, begin, choose, missions, steer, validRoute } from '../src/patrol/route';

// Route tests supply only combat's outputs, never run a second clock or spawner.
function hit(s: Patrol, kills: number) {
  s.score += kills * 100;
  s.kills += kills;
  advanceRoute(s, 'flying');
}
function clear(s: Patrol) {
  s.kills++;
  s.score += 1000;
  advanceRoute(s, 'clear');
}
function lose(s: Patrol) {
  s.hull = 0;
  advanceRoute(s, 'down');
}
function roundTrip(s: Patrol): Patrol {
  const copy = JSON.parse(JSON.stringify(s));
  expect(validRoute(copy)).toBe(true);
  return copy;
}

test('ten distinct routes keep a regular formation cadence and a safe run into each boss', () => {
  expect(missions.length).toBe(10);
  expect(missions.length).toBe(worlds.length);
  expect(new Set(missions.map(m => m.boss)).size).toBe(missions.length);
  expect(new Set(missions.map(m => m.tactics.join())).size).toBe(missions.length);
  expect(new Set(missions.map(m => m.beats.map(b => b.kind).join())).size).toBe(missions.length);
  const seen = new Set<string>();
  for (const [i, m] of missions.entries()) {
    expect(m.duration).toBeGreaterThanOrEqual(i ? 55 : 35);
    expect(m.duration).toBeLessThanOrEqual(i ? 90 : 50);
    expect(m.beats.at(-1)!.at).toBeLessThan(m.duration);
    expect(m.tip.length).toBeGreaterThan(10);
    expect(m.tactics.length).toBeGreaterThan(1);
    if (m.tactics.includes('guard')) expect(m.tip).toContain('Pulse');
    const timed = m.beats.filter(b => b.kind !== 'surge' && b.kind !== 'aegis');
    expect(m.beats.some(b => b.kind === 'surge')).toBeTrue();
    expect(m.beats.some(b => b.kind === 'aegis')).toBeTrue();
    for (const [j, b] of timed.entries()) {
      seen.add(b.kind);
      expect(b.at).toBe(j * 2);
      expect(b.x).toBeGreaterThanOrEqual(90);
      expect(b.x).toBeLessThanOrEqual(390);
      expect(['rock', 'vent', 'gate', 'repair', 'mine', 'courier'].includes(b.kind)).toBe(j % 2 === 1);
    }
    expect(m.beats.filter(b => b.kind === 'repair').length).toBeGreaterThanOrEqual(2);
  }
  expect([...seen].sort()).toEqual(['braid', 'courier', 'escort', 'gate', 'hook', 'mine', 'pincer', 'repair', 'rock', 'vee', 'vent', 'wall']);
});

test('ordered drags reverse at both walls; keyboard taps and held directions stop without drift', () => {
  const s = begin();
  expect([s.level, s.mission, s.x, s.y, s.hull]).toEqual([1, 0, 240, 620, 4]);
  const idle = { held: {}, pressed: {} };
  const dt = 1 / 60;
  steer(s, { ...idle, dragX: [300, -40.5], dragY: [-700, 15.5] }, dt);
  expect([s.x, s.y]).toEqual([417.5, 125.5]);
  steer(s, { ...idle, dragX: [-800, 23], dragY: [800, -17] }, dt);
  expect([s.x, s.y]).toEqual([45, 699]);
  steer(s, idle, dt);
  expect([s.x, s.y, s.vx]).toEqual([45, 699, 0]);
  steer(s, { held: { right: true }, pressed: { up: true } }, dt);
  expect(s.x).toBeGreaterThan(45);
  expect(s.y).toBeLessThan(699);
  steer(s, { held: { right: true, left: true }, pressed: {} }, dt);
  expect(s.vx).toBe(0);
  for (let i = 0; i < 180; i++) steer(s, { held: { left: true, down: true }, pressed: {} }, dt);
  expect([s.x, s.y, s.vx]).toEqual([22, 716, 0]);
  for (let i = 0; i < 180; i++) steer(s, { held: { right: true, up: true }, pressed: {} }, dt);
  expect([s.x, s.y, s.vx]).toEqual([458, 110, 0]);
});

test('boss launch preserves damage and charge, but retries roll back all post-checkpoint points', () => {
  const s = begin(2);
  s.hull = 1;
  s.charge = 3;
  s.time = missions[0].duration;
  s.seeds.push({ x: 240, y: 200, vx: 0, vy: 110 });
  s.hazards.push({ x: 120, y: 330, kind: 'rock', age: 1, r: 16 });
  s.boost = 11;
  hit(s, 13);
  advanceRoute(s, 'boss');
  expect(s.checkpoint).toEqual({ score: 1300, kills: 13 });
  expect([s.phase, s.time, s.hull, s.charge, s.boost]).toEqual(['boss', 0, 1, 3, 0]);
  expect([s.enemies, s.seeds, s.bolts, s.hazards, s.fx]).toEqual([[], [], [], [], []]);
  roundTrip(s);
  s.time = 9;
  s.attack = 2;
  s.tell = { kind: 'fan', age: -0.4, x: 100, y: 350 };
  hit(s, 2);
  lose(s);
  const retry = roundTrip(s);
  choose(retry, 'retry');
  expect([retry.phase, retry.time, retry.attack, retry.tell, retry.hull]).toEqual(['boss', 0, 0, null, 3]);
  expect([retry.score, retry.kills, retry.records[2].best]).toEqual([1300, 13, 1500]);
  roundTrip(retry);
  choose(s, 'restart');
  expect([s.phase, s.checkpoint, s.score, s.kills, s.charge]).toEqual(['flight', null, 0, 0, 0]);
  roundTrip(s);
});

test('one upgrade per dock, no bank farming on retry, and a valid win on all three levels', () => {
  const plan: Gear[] = ['shell', 'coil', 'lance', 'fork', 'shell', 'coil', 'shell', 'coil', 'fork'];
  let previous: Patrol | undefined;
  for (const level of [0, 1, 2] as const) {
    const s = begin(level, previous);
    expect(s.records.filter(r => r.cleared === 10).length).toBe(level);
    if (previous) expect(s.records[0]).not.toBe(previous.records[0]);
    for (let i = 0; i < missions.length; i++) {
      expect([s.mission, s.phase, s.entry, s.score, s.kills, s.charge]).toEqual([i, 'flight', 1500 * i, 1500 * i, 0, 0]);
      expect(s.hull).toBe(maxHull(s));
      expect(cost(s)).toBe(8 - s.rig.coil);
      hit(s, 2);
      lose(s);
      roundTrip(s);
      choose(s, 'retry');
      expect([s.phase, s.score, s.kills]).toEqual(['flight', s.entry, 0]);
      hit(s, 5);
      advanceRoute(s, 'boss');
      lose(s);
      choose(s, 'restart');
      expect([s.mission, s.score, s.checkpoint]).toEqual([i, i * 1500, null]);
      hit(s, 5);
      advanceRoute(s, 'boss');
      s.charge = 2;
      clear(s);
      roundTrip(s);
      expect(s.records[level]).toEqual({ cleared: i + 1, best: (i + 1) * 1500 });
      if (i === 9) break;
      expect(s.phase).toBe('dock');
      if (s.rig.shell === 3) {
        choose(s, 'shell');
        expect(s.phase).toBe('dock');
      }
      choose(s, plan[i]);
      choose(s, 'fork'); // stale second tap
      expect(Object.values(s.rig).reduce((a, b) => a + b)).toBe(i + 1);
      roundTrip(s);
    }
    expect(s.phase).toBe('won');
    const final = roundTrip(s);
    advanceRoute(s, 'down');
    choose(s, 'retry');
    choose(s, 'lance');
    expect(s).toEqual(final);
    previous = s;
  }
  const fresh = begin(1, previous);
  expect(fresh.records).toEqual(previous!.records);
  expect(fresh.score).toBe(0);
  expect(fresh.rig).toEqual({ fork: 0, lance: 0, shell: 0, coil: 0 });
});

test('malformed saves cannot mint upgrades, forge checkpoints, or strand the pilot in a menu', () => {
  const s = begin();
  function reject(patch: object) {
    expect(validRoute({ ...s, ...patch })).toBe(false);
  }
  for (const key of ['patrol', 'level', 'mission', 'phase', 'rig', 'entry', 'score', 'checkpoint', 'records']) {
    reject({ [key]: undefined });
  }
  reject({ patrol: true });
  reject({ phase: 'paused' });
  reject({ mission: -1 });
  reject({ level: 3 });
  reject({ level: 0.5 });
  reject({ rig: { ...s.rig, fork: 1 } });
  reject({ rig: { ...s.rig, coil: -1, shell: 1 } });
  reject({ rig: { ...s.rig, extra: 0 } });
  reject({ records: Array(3) });
  reject({ records: [s.records[0], null, s.records[2]] });
  reject({ records: [...s.records.slice(0, 2), { cleared: 11, best: 11000 }] });
  reject({ records: [...s.records.slice(0, 2), { cleared: 1, best: 0 }] });
  reject({ records: [...s.records.slice(0, 2), { cleared: 0, best: 0, extra: 0 }] });
  reject({ phase: 'boss' });
  reject({ phase: 'down' });
  reject({ hull: 0 });
  reject({ score: Infinity });
  reject({ entry: -100 });
  const impossible = begin();
  hit(impossible, 71); // ten formations of at most seven ships
  expect(validRoute(impossible)).toBe(false);
  advanceRoute(impossible, 'boss');
  expect(validRoute(impossible)).toBe(false);
  hit(s, 3);
  advanceRoute(s, 'boss');
  reject({ checkpoint: { score: 100, kills: 3 } });
  reject({ checkpoint: { score: 400, kills: 4 } });
  reject({ checkpoint: { score: 300, kills: 3, extra: true } });
  reject({ phase: 'flight' });
  clear(s);
  reject({ phase: 'won' });
  reject({ checkpoint: null });
  reject({ records: begin().records });
  choose(s, 'fork');
  reject({ mission: 0 });
  reject({ entry: 0 });
  reject({ score: 0 });
  reject({ rig: { ...s.rig, fork: 4 }, mission: 4 });
});
