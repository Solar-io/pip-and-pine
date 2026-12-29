import { expect, test } from 'bun:test';
import { brook, brookBudget, brookCues, brookLimit, brookPlace } from '../src/action/brook';
import { places } from '../src/action/brook-places';
import { sampler } from '../src/audio/effects';
import type { Strike } from '../src/audio/voices';
import { clear, clumsy, fresh, route, travel } from '../scripts/brook-balance';
import type { Keys } from '../src/contract';

type Hop = ReturnType<typeof brook.initial>;
function step(s: Hop, frames = 1, pressed: Keys = {}, held: Keys = {}) {
  for (let i = 0; i < frames; i++) brook.tick(s, { pressed: i ? {} : pressed, held }, 1 / 60);
}
const copy = (s: Hop): Hop => JSON.parse(JSON.stringify(s));
/** A rabbit set down somewhere in a level. */
const at = (level: number, row: number, x: number, more: Partial<Hop> = {}) => ({ ...fresh(level), row, x, ...more });
const levelOf = (news: string) => places.findIndex((p) => p.news === news) + 2;

test('Brook: fifteen different crossings, and each of levels 2 to 12 brings one new thing', () => {
  const maps = [0, 1, 3].map((mail) => ({ ...fresh(1), mail })).concat(places.map((_, i) => fresh(i + 2))).map(brookPlace);
  const shape = maps.map((p) => p.rows.map((r) => `${r.kind}${Math.sign(r.lane[0])}${r.stop ? 's' : ''}${r.turn ? 't' : ''}`).join());
  expect(new Set(shape).size).toBe(15);
  expect(new Set(maps.map((p) => p.name)).size).toBe(15);
  const news = places.slice(0, 11).map((p) => p.news!);
  expect(new Set(news).size).toBe(11);
  expect(places.flatMap((p) => p.friends.map((f) => f.kind))).toEqual(expect.arrayContaining(['robin', 'hedgehog', 'otter', 'badger', 'beaver']));
  // Nothing turns up before the level that introduces it.
  const seen = new Set<string>();
  for (const p of places.slice(0, 11)) {
    seen.add(p.news!);
    const here = [
      ...p.friends.map((f) => f.kind),
      ...(p.geese.length ? ['goose'] : []), ...(p.sheep.length ? ['sheep'] : []),
      ...(p.mud.length ? ['mud'] : []), ...(p.trout.length ? ['trout'] : []),
      ...(p.rows.some((r) => r.stop) ? ['float'] : []), ...(p.rows.some((r) => r.turn) ? ['tide'] : []),
    ];
    expect([p.name, here.every((thing) => seen.has(thing))]).toEqual([p.name, true]);
  }
  for (const p of places) {
    expect(p.rows).toHaveLength(12);
    expect([p.rows[0].kind, p.rows[7].kind, p.rows[11].kind]).toEqual(['grass', 'grass', 'grass']);
    for (const f of p.friends) expect(p.rows[f.row].kind).toBe('grass');
  }
  // After the last one they come round again, at the speed cap.
  expect(brookPlace(fresh(14)).name).toBe(brookPlace(fresh(2)).name);
});

test('Brook: every level can be finished with button presses alone, past the speed cap too', () => {
  for (const level of [...Array.from({ length: 14 }, (_, i) => i + 1), 17, 26]) {
    const r = clear(level);
    expect([level, r.letter, r.state?.level, r.state?.lives]).toEqual([level, 3, level + 1, 3]);
  }
});

test('Brook: the browser replay trace delivers six letters on a new route', () => {
  const trace = route(),
    taps = new Map(trace.taps),
    s = brook.initial();
  for (let frame = 0; frame < trace.frame; frame++) {
    const key = taps.get(frame);
    step(s, 1, key ? { [key]: true } : {});
    if (frame + 1 === trace.stamps[2]) expect(s.level).toBe(2);
  }
  expect([s.level, s.mail, s.lives]).toEqual([3, 0, 3]);
});

test('Brook: doing nothing or holding one direction never clears a level', () => {
  for (let level = 1; level <= 13; level++)
    for (const held of [{}, { up: true }, { left: true }, { right: true }, { down: true }] as Keys[])
      for (const delay of [0, 93, 217, 431]) {
        const s = fresh(level);
        step(s, delay);
        for (let i = 0; i < 60 * 120 && !brook.result(s); i++) step(s, 1, {}, held);
        // Where there is something new to read, the clock waits for a first hop that never comes.
        const reading = !!brookPlace(s).news && !(held.up || held.left || held.right);
        expect([level, held, s.level, !!brook.result(s)]).toEqual([level, held, level, !reading]);
      }
});

test('Brook: a slow player who presses late gets through all thirteen levels', () => {
  // Two presses a second, up to 150 ms late, a blind hop now and then.
  for (const seed of [3, 4]) expect([seed, travel({ ...clumsy, seed }, 14).level]).toEqual([seed, 14]);
}, 120000);

test('Brook: misses make a level kinder, and finishing it gives a life back', () => {
  const s = fresh(1);
  const limits = [s.remaining!];
  for (let miss = 0; miss < 2; miss++) {
    Object.assign(s, { row: 5, x: 20, time: 0, wait: 0 });
    for (let i = 0; i < 600 && s.lives === 3 - miss; i++) {
      s.row = 5;
      step(s);
    }
    limits.push(s.remaining!);
  }
  expect(limits).toEqual([1200, 1620, 2040]);
  expect(brookLimit(s)).toBe(2040);
  // The same trucks run slower: they fall behind where they would have been.
  Object.assign(s, { wait: 0, mail: 3, row: 0, dir: -13, x: 420, leap: 0.01 });
  step(s);
  expect([s.level, s.mail, s.lives, s.remaining]).toEqual([2, 0, 2, brookBudget(2, 0) + 420]);
  expect(brook.valid(copy(s))).toBeTrue();
});

test('Brook: the robin adds eight seconds, once for each letter', () => {
  const level = levelOf('robin');
  const s = at(level, 6, 140);
  step(s, 12, { left: true });
  expect([s.x, s.got, s.remaining]).toEqual([100, 1, brookBudget(level, 0) + 480 - 12]);
  step(s, 12, { left: true });
  step(s, 12, { right: true });
  expect(s.remaining).toBe(brookBudget(level, 0) + 480 - 36);
  expect(brookCues(s).met).toEqual(['robin']);
  expect(brook.valid(copy(s))).toBeTrue();
});

test('Brook: the hedgehog takes one bump and no more', () => {
  const s = at(levelOf('hedgehog'), 9, 300);
  step(s, 12, { right: true });
  expect([s.x, s.spike]).toEqual([340, 1]);
  // Stand in the road until something comes.
  for (let i = 0; i < 600 && !s.safe; i++) {
    s.row = 8;
    step(s);
  }
  expect([s.spike, s.lives, s.safe! > 2]).toEqual([0, 3, true]);
  expect(brook.valid(copy(s))).toBeTrue();
  for (let i = 0; i < 900 && s.lives === 3; i++) {
    s.row = 8;
    step(s);
  }
  expect(s.lives).toBe(2);
});

test('Brook: the otter fishes you out and puts you on a bank ahead', () => {
  const level = levelOf('otter');
  const rows = brookPlace(fresh(level)).rows;
  const wet = at(level, 6, 20, { otter: 1 });
  for (let i = 0; i < 600 && wet.otter; i++) step(wet);
  expect([rows[wet.row].kind, wet.row < 6, wet.lives, wet.otter]).toEqual(['grass', true, 3, 0]);
  expect((wet.x - 20) % 40).toBe(0);
  expect(brook.valid(copy(wet))).toBeTrue();
  const dry = at(level, 6, 20);
  for (let i = 0; i < 600 && dry.lives === 3; i++) step(dry);
  expect(dry.lives).toBe(2);
});

test('Brook: the badger holds the road and the beaver holds the rafts, for a while', () => {
  for (const [news, field, row] of [['badger', 'halt', 4], ['beaver', 'calm', 2]] as const) {
    const level = levelOf(news),
      friend = brookPlace(fresh(level)).friends[0];
    const s = at(level, friend.row, friend.x - 40);
    step(s, 12, { right: true });
    expect(s[field]!).toBeGreaterThan(3.7);
    const lane = () => at(level, row, 0, { ...copy(s), row, x: 0 });
    // Ride or stand somewhere that is well for the whole of the hold.
    const places = Array.from({ length: 110 }, (_, i) => 20 + i * 4).filter((x) => {
      const t = { ...lane(), x };
      step(t, 180);
      return t.lives === 3 && t.row === row && t.x === x;
    });
    expect([news, places.length > 0]).toEqual([news, true]);
    step(s, 360);
    expect(s[field]).toBe(0);
    expect(field === 'halt' ? s.lagR! : s.lagW!).toBeCloseTo(field === 'halt' ? 4 : 5, 1);
    expect(brook.valid(copy(s))).toBeTrue();
  }
});

test('Brook: a goose honks and you stand still a moment, without losing a life', () => {
  const s = at(levelOf('goose'), 4, 220);
  for (let i = 0; i < 900 && !s.dizzy; i++) step(s);
  expect([s.lives, s.row, s.dizzy! > 1.5]).toEqual([3, 4, true]);
  step(s, 30, { up: true }, { up: true });
  expect(s.row).toBe(4);
  expect(brook.valid(copy(s))).toBeTrue();
  step(s, 60);
  step(s, 12, { up: true });
  expect(s.row).toBe(3);
});

test('Brook: a sheep is in the way until it wanders off', () => {
  const level = levelOf('sheep');
  const sheep = brookPlace(fresh(level)).sheep[0];
  const s = at(level, sheep.row, sheep.x - 40);
  step(s, 12, { right: true });
  expect([s.x, s.baa! > 0, s.lives]).toEqual([sheep.x - 40, true, 3]);
  expect(brook.valid(copy(s))).toBeTrue();
  s.time = sheep.rest * 1.6;
  step(s, 12, { right: true });
  expect(s.x).toBe(sheep.x);
});

test('Brook: a hop out of mud is slow', () => {
  const level = levelOf('mud');
  const muddy = at(level, 7, 220),
    dry = at(level, 7, 300);
  step(muddy, 14, { left: true });
  step(dry, 14, { left: true });
  expect([dry.leap, muddy.leap > 0.3]).toEqual([0, true]);
  step(muddy, 16);
  expect(muddy.leap).toBe(0);
});

test('Brook: a milk float stands and goes, and a turning current comes back', () => {
  for (const [news, row] of [['float', 4], ['tide', 1]] as const) {
    const s = fresh(levelOf(news));
    expect(brookPlace(s).rows[row][news === 'float' ? 'stop' : 'turn']).toBeTrue();
    if (news === 'float') {
      // Where the float would hit you: unchanged while it stands, moved once it drives.
      const hits = (time: number) => Array.from({ length: 80 }, (_, i) => 30 + i * 5).filter((x) => {
        const t = at(levelOf(news), row, x, { time });
        step(t);
        return t.lives < 3;
      });
      expect(hits(1.7).length).toBeGreaterThan(0);
      expect(hits(2.8)).toEqual(hits(1.7));
      expect(hits(3.8)).not.toEqual(hits(3.3));
    } else {
      // A rider drifts one way, then back to where they began.
      const rider = at(levelOf(news), row, 0);
      const x = Array.from({ length: 80 }, (_, i) => 40 + i * 5).find((x) => {
        const t = { ...copy(rider), x };
        step(t, 8 * 60);
        return t.lives === 3 && t.row === row;
      })!;
      rider.x = x;
      step(rider, 240);
      const turned = rider.x;
      step(rider, 240);
      expect(turned - x).toBeGreaterThan(150);
      expect(rider.x).toBeCloseTo(x, 0);
    }
  }
});

test('Brook: a trout only tips you in as it leaps', () => {
  const level = levelOf('trout');
  const fish = brookPlace(fresh(level)).trout[0];
  // Wait on a raft over the marked water: nothing happens between leaps.
  let calm = 0,
    struck = 0;
  for (let start = 0; start < 44; start++) {
    const s = at(level, fish.row, fish.x, { time: start / 10 });
    step(s);
    if (s.lives === 3) calm++;
    else if (brookCues(s).trout) struck++;
  }
  expect(calm).toBeGreaterThan(0);
  expect(struck).toBeGreaterThan(0);
});

test('Brook: friends and animals are heard once each', () => {
  const heard: string[] = [];
  const listen = sampler('brook');
  const play: Strike = (voice, hz) => heard.push(`${voice}:${hz}`);
  const hear = (s: Hop, first: string) => {
    heard.length = 0;
    listen(s, 0, play);
    listen(s, 1, play);
    return heard.filter((note) => note === first).length;
  };
  const s = fresh(levelOf('robin'));
  listen(s, 0, play);
  expect(hear({ ...copy(s), got: 1 }, 'glass:1568')).toBe(1);
  expect(hear({ ...copy(s), dizzy: 1.5 }, 'reed:370')).toBe(1);
  expect(hear({ ...copy(s), baa: 0.5 }, 'reed:233')).toBe(1);
  expect(hear({ ...copy(s), safe: 2.4 }, 'wood:180')).toBe(1);
  hear({ ...copy(s), row: 5, otter: 1 }, '');
  expect(hear({ ...copy(s), row: 4, otter: 0 }, 'splash:300')).toBe(1);
});

test('Brook: saves from any moment of any level load back, and nonsense is refused', () => {
  for (let level = 1; level <= 13; level++) {
    const s = fresh(level);
    for (let i = 0; i < 900 && !brook.result(s); i++) {
      step(s, 1, i % 23 === 0 ? ([{ up: true }, { left: true }, { right: true }][(i / 23) % 3] as Keys) : {});
      if (i % 7 === 0) expect([level, i, brook.valid(copy(s))]).toEqual([level, i, true]);
    }
  }
  const s = fresh(levelOf('robin'));
  for (const bad of [
    { got: 2 }, { got: -1 }, { spike: 2 }, { otter: 0.5 }, { safe: 3 }, { halt: 9 }, { calm: -1 }, { lagR: Infinity },
    { lagW: '1' }, { dizzy: 2 }, { baa: 1 }, { remaining: brookBudget(2, 0) + 481 }, { extra: 1 }, { course: 2 },
  ]) expect([bad, brook.valid({ ...s, ...bad })]).toEqual([bad, false]);
  const { got, ...missing } = s;
  expect(brook.valid(missing)).toBeFalse();
});

test('Brook: every place paints finite shapes, keeps the pen balanced and changes nothing', () => {
  let depth = 0;
  const pen = new Proxy(
    { createLinearGradient: () => ({ addColorStop() {} }), save: () => depth++, restore: () => depth-- },
    {
      get: (o, k) => Reflect.get(o, k) ?? ((...args: unknown[]) => {
        if (args.some((n) => typeof n === 'number' && !Number.isFinite(n))) throw Error(`bad ${String(k)}`);
      }),
    },
  ) as unknown as CanvasRenderingContext2D;
  for (let level = 1; level <= 13; level++)
    for (const time of [0, 3.1, 4.3, 9.6]) {
      const s = { ...fresh(level), time, spike: 1, otter: 1, safe: 1, halt: 1, calm: 1, dizzy: 1.2, baa: 0.4 };
      const before = copy(s);
      brook.paint(pen, s);
      brook.surround!.paint(pen, s, { left: -200, top: -90, right: 680, bottom: 600 });
      expect(copy(s)).toEqual(before);
      expect(depth).toBe(0);
    }
});
