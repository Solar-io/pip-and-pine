import { expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { create, decode, empty, portable } from '../src/library';
import { medalEarned, trial } from '../src/medals';
import { beatenCount, firstKing, kings, powers, skins, words } from '../src/race/arena/depth';
import { riverControls } from '../src/race/arena/controls';
import { committed, royals, waters } from '../src/race/arena/kings';
import { move } from '../src/race/arena/motion';
import { start, swim } from '../src/race/arena/swim';
import { bloom, distance, pack, type Arena } from '../src/race/arena/world';
import { coil } from '../src/race/coil';
import { hunt, lazy, wise } from '../scripts/coil-kings';
import old from './coil-old-saves.json';
import { onTable } from './table-dom';

const game = games.find((g) => g.id === 'coil')!,
  cart = game.cabinet!;
const idle = { held: {}, pressed: {} };
const slot = (text: string) => decode(text, games).slots['solo:coil'];
function restore(state: unknown) {
  const book = empty();
  book.slots['solo:coil'] = { state, past: [], at: 1 };
  return slot(portable(book)!.backup).state as Arena;
}

// A still pool with just you, and a king placed by hand.
function duel(id: number) {
  const s = start();
  s.swimmers.length = 1;
  s.food = [];
  s.tick = firstKing + 1;
  const p = s.swimmers[0];
  Object.assign(p, { x: 1800, y: 1800, angle: 0, trail: [] });
  for (let d = 10; d <= 140; d += 10) p.trail.push(pack(1800 - d, 1800));
  s.depth!.king = {
    id,
    mode: 0,
    t: 100,
    body: { x: 2400, y: 2400, angle: 0, aim: 0, length: kings[id].length, trail: [pack(2390, 2400), pack(2380, 2400)], gap: 0, grace: 0, boost: false, burn: 0 },
  };
  return s;
}

test('a mid-run save recorded before kings existed loads and plays on exactly as it did', () => {
  const round = slot(old.arena);
  const s = round.state as Arena;
  expect(s.depth).toBeUndefined();
  expect(round.record).toEqual({ best: 70, gold: true });
  expect(cart.status(s)).not.toContain('Kings');
  for (let i = 0; i < 120; i++) cart.tick(s, idle, 1 / 60);
  expect(s).toEqual(old.after120 as unknown as Arena);
  // No king, power-up or skin ever appears in that game.
  s.tick = firstKing + 10;
  for (let i = 0; i < 700; i++) cart.tick(s, idle, 1 / 60);
  expect(s.depth).toBeUndefined();
});

test('New game from an old save adds the extras and keeps its records', () => {
  const s = slot(old.arena).state as Arena;
  const next = create(game, 'solo', { state: s, past: [], at: 1 }).state as Arena;
  expect(next.records).toEqual(s.records);
  expect(next.level).toBe(1);
  expect(next.depth).toMatchObject({ beaten: 0, skin: 0, king: null, drops: [] });
  expect(restore(next)).toEqual(next);
});

test('a classic square-board save from before still loads and runs on its own rules', () => {
  const s = slot(old.classic).state as ReturnType<typeof coil.initial>;
  const twin = structuredClone(s);
  for (let i = 0; i < 30; i++) {
    cart.tick(s, idle, 1 / 60);
    coil.tick(twin, idle, 1 / 60);
  }
  expect(s).toEqual(twin);
  expect((create(game, 'solo', { state: s, past: [], at: 1 }).state as Arena).depth).toBeDefined();
});

test('the first minute is the old game, tick for tick, until you take a power-up', () => {
  for (const seed of [721, 90, 4242]) {
    const now = start(0, undefined, seed),
      before = start(0, undefined, seed);
    delete before.depth;
    while (now.tick < firstKing - 1 && now.lives && !now.depth!.note.id) {
      const input = { ...idle, aim: now.tick * 0.08 };
      swim(now, input);
      swim(before, input);
      expect(now.depth!.king).toBeNull();
    }
    const { depth, ...rest } = now;
    if (!depth!.note.id) expect(rest).toEqual(before);
  }
});

test('kings arrive after a minute, the next one you have not beaten first', () => {
  for (const [beaten, id] of [[0, 0], [1, 1], [3, 2], [5, 1]]) {
    const s = start(0, undefined, 5, { beaten, skin: 0 });
    s.swimmers.length = 1;
    s.tick = firstKing - 2;
    waters(s);
    expect(s.depth!.king).toBeNull();
    s.tick = firstKing;
    waters(s);
    expect(s.depth!.king!.id).toBe(id);
    expect(words(s.depth!.note.id)![0]).toBe(`${kings[id].name} is here`);
  }
});

test('Old Bramble falls only when ringing the bloom and you lie straight across him', () => {
  const s = duel(0),
    p = s.swimmers[0],
    k = s.depth!.king!;
  const c = bloom(s);
  const place = () => Object.assign(k.body, { x: 1750, y: 1800 });
  // Away from the bloom he is watching: nothing happens.
  place();
  expect(committed(s)).toBeFalse();
  royals(s, false);
  expect(s.depth!.beaten).toBe(0);
  const dx = c.x - 1800,
    dy = c.y - 1800;
  p.x += dx;
  p.y += dy;
  p.trail = p.trail.map((t) => pack((t % 4096) + dx, Math.floor(t / 4096) + dy));
  Object.assign(k.body, { x: c.x - 80, y: c.y });
  expect(committed(s)).toBeTrue();
  const straight = [...p.trail];
  // Curled around itself, the same body is seen and dodged.
  p.trail = straight.map((_, i) => pack(p.x - 80 + 20 * Math.cos(i), p.y + 20 * Math.sin(i)));
  royals(s, false);
  expect(s.depth!.beaten).toBe(0);
  p.trail = straight;
  s.lives = 1;
  s.crash = 'rival';
  const length = p.length;
  expect(royals(s, false)).toBe('');
  expect(s.depth!.beaten).toBe(1);
  expect(s.depth!.king).toBeNull();
  expect(p.length).toBe(length + kings[0].reward);
  expect(s.lives).toBe(2);
  expect(String(s.crash)).toBe('');
  expect(s.food.length).toBeGreaterThan(0);
  expect(words(s.depth!.note.id)![0]).toBe('You beat Old Bramble!');
});

test('Duke Pike flashes on a fixed line, dashes through your body and is bumped while dizzy', () => {
  const s = duel(1),
    p = s.swimmers[0],
    k = s.depth!.king!;
  Object.assign(k, { t: 0 });
  Object.assign(k.body, { x: 1800, y: 2160 });
  waters(s);
  expect(k.mode).toBe(1);
  const line = k.body.angle;
  p.x = 2000;
  for (let i = 0; i < 90 && k.mode !== 2; i++) waters(s);
  for (let i = 0; i < 90 && k.mode !== 3; i++) waters(s);
  expect(k.body.angle).toBe(line);
  // He ends close enough beyond the spot to be reached before he wakes.
  expect(Math.sqrt(distance(k.body, { x: 1800, y: 1800 }))).toBeLessThan(k.t * 3);
  // His flank is harmless while dizzy; his head wins.
  Object.assign(p, { x: k.body.x, y: k.body.y + 120, trail: [] });
  k.body.trail = [pack(p.x, p.y)];
  expect(royals(s, false)).toBe('');
  expect(s.depth!.beaten).toBe(0);
  Object.assign(p, { x: k.body.x + 20, y: k.body.y });
  expect(royals(s, false)).toBe('');
  expect(s.depth!.beaten).toBe(2);
});

test('running into a king who sees you is a crash, and he leaves you to recover', () => {
  for (const id of [0, 1, 2]) {
    const s = duel(id);
    Object.assign(s.depth!.king!.body, { x: 1830, y: 1800 });
    if (id === 1) {
      // Duke Pike is only dangerous in mid-charge.
      expect(royals(s, false)).toBe('');
      s.depth!.king!.mode = 2;
    }
    expect(royals(s, false)).toBe('rival');
    expect(s.depth!.king).toBeNull();
    expect(s.depth!.due).toBeGreaterThan(s.tick);
    expect(s.depth!.beaten).toBe(0);
  }
});

test('crashing into anything else sends the king away as well, so you recover in clear water', () => {
  for (const id of [0, 1, 2]) {
    const s = duel(id);
    // Off the edge of the creek, with the king far away: the crash is on the bank, not on him.
    Object.assign(s.swimmers[0], { x: 0, y: 1800, angle: Math.PI, aim: Math.PI });
    const { lives } = s;
    swim(s, idle);
    expect(s.crash).toBe('bank');
    expect(s.lives).toBe(lives - 1);
    expect(s.depth!.king).toBeNull();
    expect(s.depth!.due).toBeGreaterThan(s.tick);
    expect(s.depth!.beaten).toBe(0);
  }
});

test('Queen Magpie will not dive while you loiter, then dives blind into a body that darts across', () => {
  const s = duel(2),
    p = s.swimmers[0],
    k = s.depth!.king!;
  k.t = 0;
  Object.assign(k.body, { x: 1800, y: 2300 });
  s.depth!.drops = [{ x: 1800, y: 1900, kind: 0 }];
  waters(s);
  expect(k.mode).toBe(0);
  Object.assign(p, { x: 1200, trail: [] });
  Object.assign(k.body, { x: 1800, y: 2300 });
  k.t = 0;
  waters(s);
  expect(k.mode).toBe(1);
  expect(committed(s)).toBeTrue();
  Object.assign(p, { x: 1900, y: 2100, trail: [] });
  for (let x = 1890; x >= 1700; x -= 10) p.trail.push(pack(x, 2100));
  for (let i = 0; i < 200 && !s.depth!.beaten; i++) {
    waters(s);
    royals(s, false);
  }
  expect(s.depth!.beaten).toBe(4);
});

test('lazy play does not beat the kings; knowing the habit does', () => {
  const seeds = [991, 1982, 2973, 3964, 4955, 5946, 6937, 7928];
  for (const [id] of kings.entries()) {
    for (const name of ['straight', 'circle', 'boost circle'])
      expect(seeds.filter((seed) => hunt(lazy[name], id, 0, seed).won)).toEqual([]);
    expect(seeds.filter((seed) => hunt(wise, id, 0, seed).won).length).toBeGreaterThanOrEqual(2);
  }
}, 120_000);

test('each power-up does what its words say', () => {
  const pool = () => {
    const s = start();
    s.swimmers.length = 1;
    s.food = [];
    return s;
  };
  for (const [kind, power] of powers.entries()) {
    const s = pool(),
      p = s.swimmers[0];
    s.depth!.drops = [{ x: p.x + 3, y: p.y, kind }];
    swim(s, idle);
    expect(s.depth!.drops).toEqual([]);
    expect(s.depth!.buffs[kind]).toBeGreaterThan(0);
    expect(words(s.depth!.note.id)).toEqual([`${power.name}!`, power.help]);
    for (let i = 0; i < power.ticks; i++) waters(s);
    expect(s.depth!.buffs[kind]).toBe(0);
  }
  // Bubble: a rival's body passes by. Without it, the same spot is a crash.
  for (const bubble of [0, 100]) {
    const s = start();
    const p = s.swimmers[0];
    s.swimmers[1] = { ...s.swimmers[1], x: p.x + 8, y: p.y, grace: 0 };
    s.depth!.buffs[0] = bubble;
    swim(s, idle);
    expect(s.lives).toBe(bubble ? 2 : 1);
  }
  const magnet = pool();
  magnet.depth!.buffs[1] = 100;
  magnet.food = [{ x: magnet.swimmers[0].x, y: magnet.swimmers[0].y + 100, value: 1 }];
  for (let i = 0; i < 30; i++) swim(magnet, idle);
  expect(magnet.swimmers[0].length).toBeGreaterThan(14);
  const dash = pool();
  dash.depth!.buffs[2] = 200;
  for (let i = 0; i < 64; i++) swim(dash, { held: { a: true }, pressed: {} });
  expect(dash.swimmers[0].length).toBe(14);
  expect(dash.swimmers[0].boost).toBeTrue();
  const frost = start(),
    thaw = start();
  frost.depth!.buffs[3] = 100;
  const from = { ...frost.swimmers[1] };
  swim(frost, idle);
  swim(thaw, idle);
  expect(distance(frost.swimmers[1], from)).toBeCloseTo(distance(thaw.swimmers[1], from) / 4, 3);
});

test('beaten kings and the chosen skin carry across runs and through a backup', () => {
  const s = start(2, undefined, 9);
  s.depth!.beaten = 1;
  s.depth!.skin = skins.findIndex((x) => x.name === 'Thornback');
  const back = restore(s);
  expect(back).toEqual(s);
  const next = cart.restart!(back) as Arena;
  expect([next.depth!.beaten, next.depth!.skin]).toEqual([1, 2]);
  expect(cart.status(next)).toContain(`Kings 1/${kings.length}`);
  expect(beatenCount(7)).toBe(3);
});

test('every skin has a goal that records or kings really meet', () => {
  const none = [0, 1, 2].map(() => ({ length: 14, crowns: 0 }));
  expect(skins.map((s) => s.earned(none, 0))).toEqual([true, false, false, false, false, false, false]);
  const all = [{ length: 60, crowns: 1 }, ...none.slice(1)];
  expect(skins.every((s) => s.earned(all, 7))).toBeTrue();
});

test('saves stay loadable through whole runs with kings on the water', () => {
  for (const id of [0, 1, 2]) {
    const s = start(1, undefined, 31 + id, { beaten: (1 << id) - 1, skin: 0 });
    s.tick = firstKing - 1;
    let met = false;
    for (let i = 0; i < 1500 && s.lives; i++) {
      const move = wise(s);
      swim(s, { held: move.boost ? { a: true } : {}, pressed: {}, aim: move.aim });
      met ||= !!s.depth!.king;
      if (i % 25 === 0) expect(restore(s)).toEqual(s);
    }
    expect(met).toBeTrue();
    expect(restore(s)).toEqual(s);
  }
}, 60_000);

test('imported kings, power-ups and skins are bounded, and their words never come from the save', () => {
  const s = duel(1);
  const fresh = start();
  fresh.depth!.king = s.depth!.king;
  const d = fresh.depth!,
    k = d.king!;
  expect(cart.valid(fresh)).toBeTrue();
  const bad: unknown[] = [
    null,
    [],
    { ...d, extra: 1 },
    { ...d, beaten: 8 },
    { ...d, beaten: '<img>' },
    { ...d, skin: 99 },
    { ...d, skin: 6 },
    { ...d, due: -1 },
    { ...d, drops: Array(4).fill({ x: 1, y: 1, kind: 0 }) },
    { ...d, drops: [{ x: 1, y: 1, kind: 4 }] },
    { ...d, drops: [{ x: 1e9, y: 1, kind: 0 }] },
    { ...d, buffs: [0, 0, 0] },
    { ...d, buffs: [1e9, 0, 0, 0] },
    { ...d, note: { id: 10 + skins.length, t: 0 } },
    { ...d, note: { id: 0, t: 1e9 } },
    { ...d, note: '<script>' },
    ...[
      { ...k, id: 3 },
      { ...k, mode: 4 },
      { ...k, id: 0, mode: 1 },
      { ...k, t: 1e9 },
      { ...k, name: '<b>' },
      { ...k, body: { ...k.body, length: 1e9 } },
      { ...k, body: { ...k.body, x: -5 } },
      { ...k, body: { ...k.body, trail: Array(100).fill(pack(k.body.x, k.body.y)) } },
      { ...k, body: { ...k.body, grace: 1 } },
    ].map((king) => ({ ...d, king })),
  ];
  for (const depth of bad) {
    expect(cart.valid({ ...fresh, depth })).toBeFalse();
    expect(() => restore({ ...fresh, depth })).toThrow('Invalid game');
  }
});

test('every state the game itself makes passes validation, tick after tick, in every current', () => {
  for (const level of [0, 1, 2] as const)
    for (const id of [0, 1, 2]) {
      const s = start(level, undefined, 500 + 7 * id + level, { beaten: (1 << id) - 1, skin: 0 });
      s.swimmers.length = 1;
      s.tick = firstKing - 1;
      const rivals = start(level).swimmers.slice(1);
      for (let i = 0; i < 4000 && s.lives; i++) {
        const turn = wise(s);
        swim(s, { held: turn.boost ? { a: true } : {}, pressed: {}, aim: turn.aim });
        // Validation wants the full field; the rivals stand by so the king gets a long run.
        const whole = { ...s, swimmers: [...s.swimmers, ...rivals] };
        if (!cart.valid(whole)) throw Error(`level ${level} king ${id} tick ${s.tick} mode ${s.depth!.king?.mode}`);
      }
    }
}, 120_000);

test('beaten kings and the skin survive switching current with the real buttons before Start', () =>
  onTable((page, outer) => {
    const node = (tag: string, name: string, parent: any) => {
      const n = document.createElement(tag);
      n.className = name;
      parent.append(n);
      return n as any;
    };
    const canvas = node('canvas', '', node('div', 'arc-stage', outer));
    canvas.after = () => {};
    node('span', '', node('button', 'arc-cover', outer));
    const pad = node('div', 'arc-pad', outer);
    pad.before = (child: any) => outer.append(child);
    const s = start(0, undefined, 3);
    s.depth!.beaten = 3;
    s.depth!.skin = 2;
    riverControls(outer, canvas, s, () => false, () => {}, () => {}, { side: 0, top: 0, bottom: 0 }, new AbortController().signal);
    for (const [level, name] of ['Quiet', 'Swift', 'Wild', 'Quiet'].entries()) {
      (page.button(name) as any).click();
      expect(s.level).toBe((level % 3) as 0 | 1 | 2);
      expect([s.depth!.beaten, s.depth!.skin]).toEqual([3, 2]);
      expect(cart.status(s)).toContain('Kings 2/3');
    }
    (page.button('Skins & kings') as any).click();
    expect(outer.textContent).toContain('shared by Quiet, Swift and Wild');
  }));

test('a real export of a new game, and of one with a beaten king, imports again in every current', () => {
  for (const level of [0, 1, 2] as const) {
    const fresh = start(level);
    const won = start(level, undefined, 8, { beaten: 1, skin: 2 });
    for (let i = 0; i < 120; i++) swim(won, idle);
    for (const state of [fresh, won]) {
      const book = empty();
      book.slots['solo:coil'] = create(game, 'solo');
      book.slots['solo:coil'].state = state;
      expect(slot(portable(book)!.backup).state).toEqual(state);
    }
  }
});

test('trail sampling never leaves a rounding crumb that a save cannot load', () => {
  const s = start();
  // 10 - 7.7 comes out a hair under 2.3, so this step used to end just below nothing.
  const r = s.swimmers[1];
  r.gap = 7.699999999999999;
  r.angle = r.aim = 0;
  move(r, 2.3, 0.1, false);
  r.trail.length = r.length;
  expect(r.gap).toBeGreaterThanOrEqual(0);
  // A save already written with such a crumb still opens.
  r.gap = -4.440892098500626e-16;
  expect(cart.valid(s)).toBeTrue();
  r.gap = -0.001;
  expect(cart.valid(s)).toBeFalse();
});

test('each board states only its own gold goal', () => {
  expect(trial('coil', start())!.goal).toBe('Hold first alone for 10 seconds.');
  expect(trial('coil', coil.initial())!.goal).toBe('Reach 35 links with a rival still swimming.');
  expect(medalEarned(game, start())).toBeFalse();
});
