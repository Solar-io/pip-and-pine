// The depth pass: third specials, the power meter and its super, finishing moves and Easy.
import { describe, expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { createBrain, think } from '../src/fighter/ai';
import { LOOKS, ROSTER, STAGE_W, type FighterId } from '../src/fighter/contract';
import { moveOf } from '../src/fighter/moves';
import { createMatch, effects, HP, idlePad, METER, poseOf, RING, SHOW, step, type Match, type Pad } from '../src/fighter/sim';
import { begin, FIGHTS, initial, setEasy, settle, valid } from '../src/fighter/state';
import { checkpoint, create, decode } from '../src/library';
import old from './fighter-old-saves.json';
import { climb, clumsy, foe, lazy, play } from './fighter-bots';

const all: FighterId[] = [...ROSTER, 'warden'];
const press = (more: Partial<Pad> = {}): Pad => ({ ...idlePad(), ...more });
function ready(a: FighterId = 'marlow', b: FighterId = 'marlow', apart = 10) {
  const m = createMatch([a, b], { seed: 3, humans: [true, true] });
  m.phase = 'fight';
  m.t = 100;
  const half = (LOOKS[a].width + LOOKS[b].width) / 4 + apart / 2;
  m.bodies[0].x = STAGE_W / 2 - half;
  m.bodies[1].x = STAGE_W / 2 + half;
  return m;
}
const run = (m: Match, frames: number, one: Partial<Pad> = {}, two: Partial<Pad> = {}) => {
  for (let i = 0; i < frames; i++) step(m, [press(one), press(two)]);
};
const lost = (m: Match, seat: 0 | 1) => HP - m.bodies[seat].hp;

test('every fighter has three differently named specials, a super and a finisher of their own', () => {
  const names = all.flatMap((id) => [...LOOKS[id].specials, LOOKS[id].super, LOOKS[id].finisher]);
  expect(new Set(names).size).toBe(all.length * 5);
  expect(new Set(all.map((id) => moveOf(id, 'special3').special)).size).toBe(all.length);
  const rules = games.find((g) => g.id === 'thunderbell')!.rules.join(' ').replaceAll('’', "'");
  for (const name of names) expect(rules).toContain(name);
});

describe('third specials', () => {
  test('each is asked for by its own button, or Special with down held', () => {
    for (const id of all)
      for (const ask of [{ special3: true }, { special: true, down: true }]) {
        const m = ready(id, 'marlow', 60);
        step(m, [press(ask), idlePad()]);
        expect([id, m.bodies[0].move]).toEqual([id, 'special3']);
        for (let i = 0; i < 260; i++) {
          step(m, [idlePad(), idlePad()]);
          for (const b of m.bodies) expect(b.x >= 0 && b.x <= STAGE_W && b.y >= 0).toBe(true);
          for (const seat of [0, 1] as const) expect(Number.isFinite(poseOf(m, seat).p)).toBe(true);
        }
        expect(m.bodies[0].act).toBe('idle');
        expect(m.shots).toEqual([]);
      }
  });
  test('Storm Shutter turns a blow back and swallows a shot, but not a grab', () => {
    const blow = ready();
    step(blow, [press({ special3: true }), press({ kick: true })]);
    run(blow, 40);
    expect([lost(blow, 0), lost(blow, 1) > 8]).toEqual([0, true]);
    const shot = ready('marlow', 'marlow', 120);
    step(shot, [idlePad(), press({ special: true })]);
    run(shot, 26);
    step(shot, [press({ special3: true }), idlePad()]);
    run(shot, 60);
    expect([lost(shot, 0), lost(shot, 1), shot.shots.length]).toEqual([0, 0, 0]);
    const grab = ready();
    step(grab, [press({ special3: true }), press({ grab: true })]);
    run(grab, 40);
    expect(lost(grab, 0)).toBeGreaterThan(8);
  });
  test('Ribbon Flip gets away and kicks as it goes', () => {
    const m = ready('tika');
    const x = m.bodies[0].x;
    step(m, [press({ special3: true }), idlePad()]);
    run(m, 80);
    expect(x - m.bodies[0].x).toBeGreaterThan(60);
    expect(lost(m, 1)).toBeGreaterThan(0);
  });
  test('Bear Hoist takes someone behind a guard, but not someone in the air', () => {
    for (const down of [false, true]) {
      const m = ready('bo', 'marlow', 40);
      step(m, [press({ special3: true }), press({ block: true, down })]);
      run(m, 70, {}, { block: true, down });
      expect(lost(m, 1)).toBeGreaterThan(14);
    }
    const air = ready('bo', 'marlow', 20);
    run(air, 10, {}, { up: true });
    step(air, [press({ special3: true }), idlePad()]);
    run(air, 30);
    expect(lost(air, 1)).toBe(0);
  });
  test('Honey Patch holds whoever walks in, and can be jumped', () => {
    const stuck = ready('yew', 'marlow', 150);
    step(stuck, [press({ special3: true }), idlePad()]);
    let held = 0;
    for (let i = 0; i < 90; i++) {
      step(stuck, [idlePad(), press({ x: -1 })]);
      if (stuck.bodies[1].act === 'hurt') held++;
    }
    expect(held).toBeGreaterThan(40);
    const over = ready('yew', 'tika', 130);
    step(over, [press({ special3: true }), idlePad()]);
    run(over, 16);
    run(over, 6, {}, { x: -1, up: true });
    run(over, 60, {}, { x: -1 });
    expect(lost(over, 1)).toBe(0);
  });
  test('Cuckoo Box waits before it springs', () => {
    const m = ready('rook', 'marlow', 90);
    step(m, [press({ special3: true }), idlePad()]);
    run(m, 30);
    expect(effects(m).find((fx) => fx.kind === 'cuckoo')?.armed).toBe(false);
    expect(lost(m, 1)).toBe(0);
    run(m, 60);
    expect(lost(m, 1)).toBeGreaterThan(0);
  });
  test('Flapjack Toss reaches far and comes down on top', () => {
    const hurt = (guard: Partial<Pad>) => {
      const m = ready('pepper', 'marlow', 170);
      step(m, [press({ special3: true }), press(guard)]);
      run(m, 120, {}, guard);
      return lost(m, 1);
    };
    expect(hurt({})).toBeGreaterThan(8);
    expect(hurt({ block: true })).toBeLessThan(4);
    expect(hurt({ block: true, down: true })).toBeGreaterThan(8);
  });
  test('Big Catch bursts up a step ahead and catches a jumper', () => {
    const m = ready('nils', 'marlow', 70);
    run(m, 12, {}, { up: true });
    step(m, [press({ special3: true }), idlePad()]);
    run(m, 40);
    expect(lost(m, 1)).toBeGreaterThan(8);
  });
  test('Earth Stamp runs both ways', () => {
    for (const side of [1, -1]) {
      const m = ready('warden', 'marlow', 90);
      m.bodies[1].x = m.bodies[0].x + side * 130;
      step(m, [press({ special3: true }), idlePad()]);
      // Turned the other way: one of the two still finds them.
      m.bodies[0].face = 1;
      run(m, 90);
      expect([side, lost(m, 1) > 0]).toEqual([side, true]);
    }
  });
});

describe('the meter and the super', () => {
  test('hitting and being hit both fill it, and it lasts into the next round', () => {
    const m = ready();
    step(m, [press({ kick: true }), idlePad()]);
    run(m, 40);
    const [a, b] = m.bodies;
    expect(a.meter).toBeGreaterThan(0);
    expect(b.meter).toBeGreaterThan(a.meter);
    const kept = [a.meter, b.meter];
    m.clock = 1;
    for (let i = 0; i < 400 && (m.phase as string) !== 'intro'; i++) step(m, [idlePad(), idlePad()]);
    expect([m.round, m.bodies[0].meter, m.bodies[1].meter]).toEqual([2, ...kept]);
  });
  test('nothing happens until it is full; then every fighter gets three blows and starts again from empty', () => {
    for (const id of all) {
      const early = ready(id, 'marlow', 90);
      early.bodies[0].meter = METER - 1;
      step(early, [press({ super: true }), idlePad()]);
      expect(early.bodies[0].move).toBeNull();
      const m = ready(id, 'marlow', 90);
      m.bodies[0].meter = METER;
      step(m, [press({ super: true }), idlePad()]);
      expect([m.bodies[0].move, m.bodies[0].meter]).toEqual(['super', 0]);
      expect(effects(m).find((fx) => fx.kind === 'flash')?.who).toBe(id);
      let blows = 0,
        hp = HP,
        seen = false;
      for (let i = 0; i < 260; i++) {
        step(m, [idlePad(), idlePad()]);
        seen ||= effects(m).some((fx) => fx.kind === 'super' && fx.who === id);
        if (m.bodies[1].hp < hp) blows++, (hp = m.bodies[1].hp);
      }
      expect([id, seen, blows, lost(m, 1) >= 16, m.bodies[0].meter]).toEqual([id, true, 3, true, 0]);
    }
  });
  test('its name goes up once, before the first blow, and not again each time one lands', () => {
    for (const id of all) {
      const m = ready(id, 'marlow', 20);
      m.bodies[0].meter = METER;
      step(m, [press({ super: true }), idlePad()]);
      let times = 0,
        up = false;
      for (let i = 0; i < 260; i++) {
        const now = effects(m).some((fx) => fx.kind === 'flash');
        if (now && !up) times++;
        up = now;
        step(m, [idlePad(), idlePad()]);
      }
      expect([id, times]).toEqual([id, 1]);
    }
  });
  test('the computer spends a full meter on Normal and never on Easy', () => {
    for (const easy of [false, true]) {
      let used = 0;
      for (let seed = 1; seed <= 12; seed++) {
        const m = createMatch(['marlow', 'warden'], { seed, humans: [true, false], easy });
        const brain = createBrain(1, 6, seed, easy);
        for (let i = 0; i < 3000 && m.phase !== 'done'; i++) {
          m.bodies[1].meter = METER;
          m.bodies[1].hp = m.bodies[0].hp = HP;
          step(m, [idlePad(), think(m, brain)]);
          if (m.bodies[1].move === 'super') used++;
        }
      }
      expect(used > 0).toBe(!easy);
    }
  });
});

describe('finishing moves', () => {
  const beaten = (id: FighterId) => {
    const m = createMatch([id, 'marlow'], { seed: 3, humans: [true, false], wins: [1, 0] });
    m.phase = 'fight';
    m.bodies[0].x = 340;
    m.bodies[1].x = 390;
    m.bodies[1].hp = 1;
    step(m, [press({ punch: true }), idlePad()]);
    for (let i = 0; i < 300 && (m.phase as string) !== 'finish'; i++) step(m, [idlePad(), idlePad()]);
    expect(m.phase as string).toBe('finish');
    return m;
  };
  test('one tap performs the winner’s own', () => {
    for (const id of all) {
      const m = beaten(id);
      run(m, 30);
      step(m, [press({ punch: true }), idlePad()]);
      expect([m.phase, m.rang, m.cues.includes('finisher')]).toEqual(['bell', true, true]);
      run(m, SHOW / 2);
      expect([poseOf(m, 0).pose, poseOf(m, 1).pose]).toEqual(['finisher', 'finished']);
      expect(effects(m).find((fx) => fx.kind === 'finisher')).toMatchObject({ who: id, x: m.bodies[1].x, from: m.bodies[0].x });
      run(m, SHOW);
      expect([m.phase, m.winner, poseOf(m, 0).p]).toEqual(['done', 0, 1]);
    }
  });
  test('missing it costs nothing', () => {
    const m = beaten('bo');
    run(m, RING + 200);
    expect([m.phase, m.winner, m.rang]).toEqual(['done', 0, false]);
  });
});

describe('Easy', () => {
  test('a slow, clumsy player climbs the whole ladder within a few tries a fight', () => {
    const tries = ROSTER.flatMap((me) => [1, 2, 3, 4].map((seed) => climb(me, seed, clumsy, true)));
    for (const t of tries) expect(Math.max(...t)).toBeLessThanOrEqual(10);
    const mean = (rung: number) => tries.reduce((sum, t) => sum + t[rung], 0) / tries.length;
    expect(mean(0)).toBeLessThan(1.3);
    expect(mean(6)).toBeLessThan(3);
  });
  const rate = (rung: number, easy: boolean) => {
    let won = 0;
    for (const me of ROSTER)
      for (let seed = 1; seed <= 12; seed++)
        if (play([me, rung === FIGHTS - 1 ? 'warden' : foe(me, seed)], rung, seed, clumsy(seed), easy).winner === 0) won++;
    return won / (ROSTER.length * 12);
  };
  test('the first fight is nearly always theirs, the boss about every other try, and neither on Normal', () => {
    expect(rate(0, true)).toBeGreaterThan(0.85);
    const boss = rate(6, true);
    expect(boss).toBeGreaterThan(0.4);
    expect(boss).toBeLessThan(0.85);
    expect(rate(0, false)).toBeLessThan(0.15);
    expect(rate(6, false)).toBeLessThan(0.05);
  });
  test('doing nothing still loses', () => {
    for (let rung = 0; rung < FIGHTS; rung++)
      for (const me of ROSTER) expect(play([me, foe(me, 1)], rung, 1, lazy('nothing', false), true).winner).toBe(1);
  });
  test('it is remembered, can be turned off, and keeps the medal for Normal', () => {
    const s = initial('solo');
    setEasy(s, true);
    begin(s, 'tika', Math.random);
    settle(s, true);
    expect([s.easy, s.run!.eased, valid(s, 'solo')]).toEqual([true, true, true]);
    setEasy(s, false);
    expect(['easy' in s, valid(s, 'solo')]).toEqual([false, true]);
    for (let i = 1; i < FIGHTS; i++) settle(s, true);
    expect([s.best, s.clean]).toEqual([FIGHTS, false]);
    setEasy(s, true);
    const game = games.find((g) => g.id === 'thunderbell')!;
    expect((create(game, 'solo', checkpoint(game, create(game, 'solo'), s)).state as typeof s).easy).toBe(true);
    const pair = initial('together');
    setEasy(pair, true);
    expect(pair.easy).toBeUndefined();
  });
  test('only a true flag is accepted from a backup', () => {
    const s = initial('solo');
    begin(s, 'bo', Math.random);
    for (const bad of [false, 1, 'yes']) {
      expect(valid({ ...s, easy: bad }, 'solo')).toBe(false);
      expect(valid({ ...s, run: { ...s.run!, eased: bad } }, 'solo')).toBe(false);
    }
    expect(valid({ ...initial('together'), easy: true }, 'together')).toBe(false);
  });
});

test('saves made before the depth pass load unchanged', () => {
  const books = Object.values(old.books);
  expect(books.length).toBe(4);
  for (const book of books) expect(decode(JSON.stringify(book), games)).toEqual(book as never);
});

test('a tap on SUPER! while being hit still fires it, whenever the tap lands', () => {
  // Busy with a slow move, then knocked out of it: tap before the blow, as it lands, and reeling.
  for (let tap = 1; tap < 30; tap++) {
    const m = ready();
    m.bodies[0].meter = METER;
    let fired = false;
    for (let i = 0; i < 200; i++) {
      step(m, [press({ special: i === 0, super: i === tap }), press({ punch: i === 0 })]);
      fired ||= m.bodies[0].move === 'super';
    }
    expect([tap, fired]).toEqual([tap, true]);
  }
});
