import { describe, expect, test } from 'bun:test';
import { LOOKS, ROSTER, STAGE_W, type FighterId } from '../src/fighter/contract';
import { moveOf, type MoveId } from '../src/fighter/moves';
import { APART, createMatch, effects, HP, idlePad, INTRO, poseOf, step, type Match, type Pad } from '../src/fighter/sim';
import { stick, swipe, SOLO, TWO } from '../src/fighter/input';

const press = (more: Partial<Pad> = {}): Pad => ({ ...idlePad(), ...more });
// A match already under way with the two a given distance apart, edge to edge.
function ready(a: FighterId = 'marlow', b: FighterId = 'marlow', apart = 10) {
  const m = createMatch([a, b], { seed: 3, humans: [true, true] });
  m.phase = 'fight';
  m.t = 100;
  const half = (LOOKS[a].width + LOOKS[b].width) / 4 + apart / 2;
  m.bodies[0].x = STAGE_W / 2 - half;
  m.bodies[1].x = STAGE_W / 2 + half;
  return m;
}
// Hold `guard` on the second chair while the first presses once, and watch.
function exchange(m: Match, attack: Partial<Pad>, guard: Partial<Pad> = {}, frames = 80) {
  step(m, [press(attack), press(guard)]);
  for (let i = 0; i < frames; i++) step(m, [idlePad(), press(guard)]);
  return HP - m.bodies[1].hp;
}
const attacks: Record<'punch' | 'kick' | 'lowpunch' | 'sweep' | 'uppercut', Partial<Pad>> = {
  punch: { punch: true },
  kick: { kick: true },
  lowpunch: { down: true, punch: true },
  sweep: { down: true, kick: true },
  uppercut: { down: true, x: 1, punch: true },
};

describe('blows and guards', () => {
  test('every blow lands on someone standing still', () => {
    for (const attack of Object.values(attacks)) expect(exchange(ready(), attack)).toBeGreaterThan(0);
  });
  test('lows are only stopped crouching', () => {
    for (const attack of [attacks.lowpunch, attacks.sweep]) {
      expect(exchange(ready(), attack, { block: true })).toBeGreaterThan(0);
      expect(exchange(ready(), attack, { block: true, down: true })).toBe(0);
    }
  });
  test('punches and kicks are stopped either way', () => {
    for (const attack of [attacks.punch, attacks.kick]) {
      expect(exchange(ready(), attack, { block: true })).toBe(0);
      expect(exchange(ready(), attack, { block: true, down: true })).toBe(0);
    }
  });
  test('jump attacks are only stopped standing', () => {
    for (const kick of [true, false]) {
      const jump = (guard: Partial<Pad>) => {
        const m = ready('marlow', 'marlow', 70);
        step(m, [press({ up: true, x: 1 }), press(guard)]);
        for (let i = 0; i < 90; i++) {
          const b = m.bodies[0];
          step(m, [press(b.y > 0 && b.vy < 3 && !b.airUsed ? (kick ? { kick: true } : { punch: true }) : {}), press(guard)]);
        }
        return HP - m.bodies[1].hp;
      };
      expect(jump({ block: true })).toBe(0);
      expect(jump({ block: true, down: true })).toBeGreaterThan(0);
    }
  });
  test('a throw beats either guard, and misses someone in the air or out of reach', () => {
    for (const down of [false, true]) expect(exchange(ready(), { grab: true }, { block: true, down })).toBeGreaterThan(8);
    expect(exchange(ready('marlow', 'marlow', 60), { grab: true })).toBe(0);
    const m = ready();
    for (let i = 0; i < 12; i++) step(m, [idlePad(), press({ up: true })]);
    expect(exchange(m, { grab: true }, {}, 20)).toBe(0);
  });
  test('punch and kick together, or a moment apart, are a throw', () => {
    const m = ready();
    step(m, [press({ punch: true, kick: true }), idlePad()]);
    expect(m.bodies[0].move).toBe('throw');
    const late = ready('marlow', 'marlow', 90);
    step(late, [press({ punch: true }), idlePad()]);
    step(late, [press({ kick: true }), idlePad()]);
    expect(late.bodies[0].move).toBe('throw');
  });
  test('a swipe made after the tap still gets its special once the blow is over', () => {
    for (const [button, wait] of [['punch', 9], ['kick', 9], ['kick', 20]] as const) {
      const late = (swiped: boolean) => {
        const m = ready('marlow', 'marlow', 200);
        step(m, [press({ [button]: true }), idlePad()]);
        for (let i = 0; i < wait; i++) step(m, [idlePad(), idlePad()]);
        step(m, [press({ special: true, swiped }), idlePad()]);
        const seen = new Set<string | null>();
        for (let i = 0; i < 60; i++) step(m, [idlePad(), idlePad()]), seen.add(m.bodies[0].move);
        return seen.has('special1');
      };
      expect([button, wait, late(true)]).toEqual([button, wait, true]);
    }
  });
  test('holding away guards only when something is coming', () => {
    const calm = ready('marlow', 'marlow', 80);
    const x = calm.bodies[1].x;
    for (let i = 0; i < 20; i++) step(calm, [idlePad(), press({ x: 1 })]);
    expect(calm.bodies[1].x).toBeGreaterThan(x + 10);
    expect(calm.bodies[1].act).toBe('back');
    expect(exchange(ready(), attacks.kick, { x: 1 })).toBe(0);
    expect(exchange(ready(), attacks.sweep, { x: 1, down: true })).toBe(0);
  });
  test('specials take a sliver through a guard', () => {
    const lost = exchange(ready('marlow', 'marlow', 120), { special: true }, { block: true });
    expect(lost).toBeGreaterThan(0);
    expect(lost).toBeLessThan(4);
  });
  test('a crouch-then-punch is the uppercut', () => {
    const m = ready('marlow', 'marlow', 80);
    for (let i = 0; i < 5; i++) step(m, [press({ down: true }), idlePad()]);
    step(m, [idlePad(), idlePad()]);
    step(m, [press({ punch: true }), idlePad()]);
    expect(m.bodies[0].move).toBe('uppercut');
  });
});

describe('combos', () => {
  test('a punch that lands flows into a kick then a special, counted and scaled', () => {
    const m = ready('pepper', 'marlow', 4);
    step(m, [press({ punch: true }), idlePad()]);
    let kicked = false,
      spun = false,
      best = 0;
    for (let i = 0; i < 100; i++) {
      const b = m.bodies[0];
      const next = b.connected === 'hit' && b.move === 'punch' && !kicked ? { kick: true } : b.connected === 'hit' && b.move === 'kick' && !spun ? { special: true } : {};
      if ('kick' in next) kicked = true;
      if ('special' in next) spun = true;
      step(m, [press(next), idlePad()]);
      if (m.combo.age < 2) best = Math.max(best, m.combo.count);
    }
    expect(best).toBeGreaterThanOrEqual(3);
    const flat = moveOf('pepper', 'punch').damage + moveOf('pepper', 'kick').damage + 3 * moveOf('pepper', 'special1').damage;
    expect(HP - m.bodies[1].hp).toBeLessThan(flat);
  });
  test('a blocked punch does not cancel', () => {
    const m = ready();
    step(m, [press({ punch: true }), press({ block: true })]);
    for (let i = 0; i < 9; i++) step(m, [press({ kick: i === 6 }), press({ block: true })]);
    expect(m.bodies[0].move).toBe('punch');
  });
  test('no string goes on for ever', () => {
    for (const id of ROSTER) {
      const m = ready(id, 'marlow', 4);
      let worst = 0;
      for (let i = 0; i < 900; i++) {
        step(m, [press(i % 2 ? {} : { special: true }), idlePad()]);
        worst = Math.max(worst, m.combo.count);
        m.bodies[1].hp = HP;
      }
      expect(worst).toBeLessThanOrEqual(10);
    }
  });
});

describe('every fighter', () => {
  const all: FighterId[] = [...ROSTER, 'warden'];
  test('both specials do what their names say without leaving the stage', () => {
    for (const id of all)
      for (const slot of ['special', 'special2'] as const) {
        const kind = moveOf(id, slot === 'special' ? 'special1' : 'special2').special!;
        const m = ready(id, 'marlow', ['dash', 'charge'].includes(kind) ? 130 : 60);
        const from = m.bodies[0].x;
        let flew = 0,
          moved = 0,
          shots = 0;
        step(m, [press({ [slot]: true }), idlePad()]);
        expect(m.bodies[0].move).toBe(slot === 'special' ? 'special1' : 'special2');
        for (let i = 0; i < 200; i++) {
          step(m, [idlePad(), idlePad()]);
          flew = Math.max(flew, m.bodies[0].y);
          moved = Math.max(moved, Math.abs(m.bodies[0].x - from));
          shots = Math.max(shots, m.shots.length);
          for (const b of m.bodies) expect(b.x >= 0 && b.x <= STAGE_W && b.y >= 0).toBe(true);
          expect(Math.abs(m.bodies[0].x - m.bodies[1].x)).toBeLessThanOrEqual(APART + 1);
          for (const seat of [0, 1] as const) expect(Number.isFinite(poseOf(m, seat).p)).toBe(true);
          for (const fx of effects(m)) expect([fx.x, fx.y, fx.w, fx.h, fx.p].every(Number.isFinite)).toBe(true);
        }
        expect(m.bodies[0].act).toBe('idle');
        if (kind !== 'teleport') expect(HP - m.bodies[1].hp).toBeGreaterThan(0);
        if (['rise', 'dive', 'vault'].includes(kind)) expect(flew).toBeGreaterThan(40);
        if (['dash', 'charge', 'teleport'].includes(kind)) expect(moved).toBeGreaterThan(50);
        if (['projectile', 'quake', 'bees', 'ice', 'toll', 'stone', 'flame', 'hook'].includes(kind)) expect(shots).toBe(1);
      }
  });
  test('the ice and the quake are low, the stone is overhead', () => {
    for (const [id, slot] of [['nils', 'special2'], ['bo', 'special']] as const) {
      const lost = (guard: Partial<Pad>) => exchange(ready(id, 'marlow', 90), { [slot]: true }, guard, 120);
      expect(lost({ block: true, down: true })).toBeLessThan(lost({ block: true }));
    }
    const stone = (guard: Partial<Pad>) => exchange(ready('warden', 'marlow', 90), { special2: true }, guard, 120);
    expect(stone({ block: true })).toBeLessThan(stone({ block: true, down: true }));
  });
  test('the hook pulls them in', () => {
    const m = ready('nils', 'marlow', 150);
    exchange(m, { special: true }, {}, 50);
    expect(Math.abs(m.bodies[1].x - m.bodies[0].x)).toBeLessThan(70);
  });
  test('the charge walks through one blow', () => {
    const m = ready('bo', 'marlow', 90);
    step(m, [press({ special2: true }), idlePad()]);
    for (let i = 0; i < 60; i++) step(m, [idlePad(), press({ punch: i === 12 })]);
    expect(m.bodies[1].hp).toBeLessThan(HP - 10);
  });
  test('they differ in speed, weight, strength and reach', () => {
    const walk = (id: FighterId) => {
      const m = ready(id, 'marlow', 200);
      const x = m.bodies[0].x;
      for (let i = 0; i < 30; i++) step(m, [press({ x: 1 }), idlePad()]);
      return m.bodies[0].x - x;
    };
    expect(walk('tika')).toBeGreaterThan(walk('bo') * 1.5);
    // Strength is kept close, so no draw of fighter decides a climb.
    expect(exchange(ready('pepper', 'marlow'), attacks.punch)).toBeGreaterThan(exchange(ready('rook', 'marlow'), attacks.punch));
    expect(exchange(ready('marlow', 'rook'), attacks.kick)).toBeGreaterThan(exchange(ready('marlow', 'tika'), attacks.kick));
    expect(moveOf('rook', 'kick' as MoveId).reach).toBeGreaterThan(moveOf('tika', 'kick').reach);
  });
});

describe('rounds and the bell', () => {
  const finish = (m: Match, seat: 0 | 1) => {
    m.bodies[1 - seat].hp = 1;
    m.bodies[1 - seat].safe = 0;
    step(m, [press(seat === 0 ? { punch: true } : {}), press(seat === 1 ? { punch: true } : {})]);
    for (let i = 0; i < 12; i++) step(m, [idlePad(), idlePad()]);
  };
  const until = (m: Match, done: () => boolean, pad: Partial<Pad> = {}) => {
    for (let i = 0; i < 1000 && !done(); i++) step(m, [press(i % 2 ? {} : pad), idlePad()]);
  };
  test('two rounds take the match, and the winner rings the bell', () => {
    const m = ready();
    finish(m, 0);
    expect([m.phase, m.wins]).toEqual(['over', [1, 0]]);
    until(m, () => m.phase === 'intro');
    expect([m.round, m.bodies[1].hp]).toEqual([2, HP]);
    for (let i = 0; i < INTRO; i++) step(m, [idlePad(), idlePad()]);
    m.bodies[0].x = 340;
    m.bodies[1].x = 388;
    finish(m, 0);
    expect(m.winner).toBe(0);
    until(m, () => m.phase === 'finish');
    expect(m.bodies[1].act).toBe('dizzy');
    until(m, () => m.phase === 'bell', { punch: true });
    expect(m.rang).toBe(true);
    until(m, () => effects(m).some((fx) => fx.kind === 'bell'));
    expect(m.phase).toBe('bell');
    until(m, () => m.phase === 'done');
    expect([m.phase, m.bodies[1].act]).toEqual(['done', 'down']);
  });
  test('a window left alone ends without the bell; the computer rings it by itself', () => {
    for (const human of [true, false]) {
      const m = createMatch(['marlow', 'bo'], { seed: 1, humans: [human, false], wins: [1, 0] });
      m.phase = 'fight';
      m.bodies[0].x = 340;
      m.bodies[1].x = 392;
      finish(m, 0);
      until(m, () => m.phase === 'done');
      expect<unknown[]>([m.phase, m.rang]).toEqual(['done', !human]);
    }
  });
  test('the clock gives the round to the fuller bar', () => {
    const m = ready('marlow', 'marlow', 200);
    m.bodies[0].hp = 40;
    m.clock = 1;
    step(m, [idlePad(), idlePad()]);
    expect([m.phase, m.wins]).toEqual(['over', [0, 1]]);
  });
  test('the same seed and presses give the same fight', () => {
    const run = () => {
      const m = createMatch(['yew', 'rook'], { seed: 9 });
      for (let i = 0; i < 900; i++) step(m, [press({ x: i % 90 < 60 ? 1 : 0, punch: i % 31 === 0 }), press({ kick: i % 43 === 0 })]);
      return JSON.stringify(m);
    };
    expect(run()).toBe(run());
  });
});

describe('controls', () => {
  test('the left pad walks, jumps, crouches and finds the uppercut corner', () => {
    expect(stick(40, 0)).toEqual({ x: 1, up: false, down: false });
    expect(stick(0, -40)).toEqual({ x: 0, up: true, down: false });
    expect(stick(0, 40)).toEqual({ x: 0, up: false, down: true });
    expect(stick(30, 30)).toEqual({ x: 1, up: false, down: true });
  });
  test('a swipe is read against the way the fighter faces', () => {
    expect(swipe(10, 0, 1)).toBeNull();
    expect(swipe(50, 0, 1)).toBe('special');
    expect(swipe(50, 0, -1)).toBe('grab');
    expect(swipe(0, -50, 1)).toBe('special2');
    expect(swipe(0, 50, -1)).toBe('special3');
  });
  test('the documented keys are bound, and two players never share one', () => {
    expect(['KeyJ', 'KeyK', 'KeyL', 'KeyU', 'KeyI', 'KeyO', 'KeyH'].map((c) => SOLO[c][1])).toEqual(['punch', 'kick', 'block', 'special', 'special', 'special2', 'grab']);
    expect(['Semicolon', 'KeyM'].map((c) => SOLO[c][1])).toEqual(['special3', 'super']);
    expect(['KeyY', 'KeyB'].map((c) => TWO[c][0])).toEqual([0, 0]);
    expect(['KeyJ', 'KeyM', 'Numpad7', 'Numpad8'].map((c) => TWO[c][0])).toEqual([1, 1, 1, 1]);
    expect(['KeyF', 'KeyG', 'KeyH', 'KeyR', 'KeyT', 'KeyV'].map((c) => TWO[c][0])).toEqual([0, 0, 0, 0, 0, 0]);
    expect(['KeyK', 'KeyL', 'Semicolon', 'KeyI', 'KeyO', 'KeyU', 'ArrowUp'].map((c) => TWO[c][0])).toEqual([1, 1, 1, 1, 1, 1, 1]);
    for (const map of [SOLO, TWO]) expect(map.KeyP ?? map.Escape).toBeUndefined();
  });
});
