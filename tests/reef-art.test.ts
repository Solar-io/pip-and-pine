import { expect, test } from 'bun:test';
import { reef } from '../src/action/reef';
import { gift, urchin } from '../src/action/reef-art/crew';
import { guardian, guardianOf } from '../src/action/reef-art/guardians';
import { look } from '../src/action/reef-art/look';
import { shell } from '../src/action/reef-art/shells';
import { returnsLeft } from '../src/action/reef-art/stage';
import { boards, floor, groups, patience, powers, REEFS, SHORE, start, tick, type Power, type Sea } from '../src/action/reef-model';
import { casual } from './reef-bots';

/** A context that keeps every number and colour it is given. */
function pen() {
  const log: string[] = [];
  const ctx: any = new Proxy({} as Record<string, unknown>, {
    get: (o, key) =>
      key in o
        ? o[String(key)]
        : (...args: unknown[]) => {
            log.push(String(key) + args.map((v) => (typeof v === 'object' ? '*' : v)).join());
            if (/^create/.test(String(key))) return { addColorStop: (...stop: unknown[]) => log.push('stop' + stop) };
          },
    set: (o, key, value) => {
      o[String(key)] = value;
      log.push(String(key) + '=' + (typeof value === 'object' ? '*' : value));
      return true;
    },
  });
  return { ctx: ctx as CanvasRenderingContext2D, log };
}
const drawn = (paint: (c: CanvasRenderingContext2D) => void) => {
  const { ctx, log } = pen();
  paint(ctx);
  const all = log.join('\n');
  expect(all.match(/.*(NaN|undefined|Infinity).*/)?.[0]).toBeUndefined();
  return all;
};
const draw = (s: Sea) => {
  const before = JSON.stringify(s),
    all = drawn((c) => reef.paint(c, s));
  expect(JSON.stringify(s)).toBe(before);
  return all;
};
/** Seconds of real play, so that rows drift, shells are gone and splashes are in the air. */
function played(board: number, frames = 420) {
  const s = start(board, board),
    bot = casual(board + 1);
  for (let i = 0; i < frames && s.stage === 'play'; i++) tick(s, bot(s), 1 / 60);
  return s;
}

test('every reef paints cleanly in every state, and never touches the save', () => {
  for (let board = 0; board < REEFS; board++) {
    draw(start(board, board));
    const s = played(board);
    expect(draw(s).includes(boards[board].name), boards[board].name).toBe(true);
    const busy: Sea = {
      ...s, stage: 'play', lives: Math.max(1, s.lives), wide: 6, slow: 4, catches: 2, pierce: 3, shield: 1, combo: 5,
      ball: { x: 200, y: 300, dx: 150, dy: -240 },
      extra: [{ x: 90, y: 380, dx: -120, dy: 210 }],
      drops: (Object.keys(powers) as Power[]).map((kind, i) => ({ kind, x: 50 + i * 70, y: 400 })),
      urchins: [{ x: 300, y: 420, vx: 20 }],
    };
    const all = draw(busy);
    // A guardian's health has the combo's place.
    expect(all.includes('fillTextCombo'), boards[board].name).toBe(!boards[board].boss);
    draw({ ...busy, wide: 0, narrow: 4 });
    draw({ ...busy, ball: { x: s.x + 12, y: 490, dx: 0, dy: 0 }, grip: 12, hold: 2, extra: [] });
    const over = { ...s, extra: [], drops: [], urchins: [], ball: { x: s.x, y: 490, dx: 0, dy: 0 } };
    draw({ ...over, stage: 'lost', lives: 0 });
    draw({ ...over, stage: board === REEFS - 1 ? 'done' : 'clear', coral: '.'.repeat(s.coral.length), boss: 0 });
  }
});
test('six seas, each with its own colours and its own scenery around the field', () => {
  expect(look.map((k) => k.id)).toEqual(groups.map((g) => g.id));
  for (const key of ['ink', 'rim'] as const) expect(new Set(look.map((k) => k[key])).size).toBe(6);
  for (const key of ['water', 'bed'] as const) expect(new Set(look.map((k) => String(k[key]))).size).toBe(6);
  const phone = { left: 0, right: 480, top: -240, bottom: 800 };
  const seas = groups.map((_, g) => {
    const s = start(g * 5, g * 5);
    return drawn((c) => reef.surround!.paint(c, s, phone));
  });
  expect(new Set(seas).size).toBe(6);
});
test('no two shells, gifts or creatures look the same', () => {
  const kinds = [...'mpogrRu'].map((kind) => drawn((c) => shell(c, kind, look[0])));
  expect(new Set(kinds).size).toBe(kinds.length);
  // The plain shell changes with the sea it grows in.
  expect(new Set(look.map((k) => drawn((c) => shell(c, 'p', k)))).size).toBe(6);
  const gifts = (Object.keys(powers) as Power[]).map((kind) => drawn((c) => gift(c, kind, powers[kind].name)));
  expect(new Set(gifts).size).toBe(6);
  gifts.forEach((all, i) => expect(all.includes(Object.values(powers)[i].name.toUpperCase())).toBe(true));
  expect(gifts).not.toContain(drawn((c) => urchin(c, 0)));
});
test('three guardians, and each shows how hurt it is', () => {
  const bosses = boards.flatMap((b, i) => (b.boss ? [i] : []));
  expect(bosses.map(guardianOf)).toEqual(['snapper', 'turtle', 'queen']);
  for (const board of bosses) {
    const whole = boards[board].boss!,
      who = guardianOf(board);
    // Nothing else moves here, so any change is the damage.
    const hits = [0, 0.4, 0.7, 0.95].map((part) => drawn((c) => guardian(c, who, Math.floor(whole * part), whole, 1)));
    expect(new Set(hits).size).toBe(4);
  }
});
test('the tide line counts the returns that are really left', () => {
  expect(returnsLeft(start(0, 0))).toBe(0);
  expect(draw(played(0, 90)).includes(' return')).toBe(false);
  for (let board = 1; board < REEFS; board++)
    for (const cut of [0, 1]) {
      const s = start(board, board);
      // With and without the bottom row, which buys more time.
      if (cut) s.coral = s.coral.slice(0, -8) + '........';
      const said = returnsLeft(s);
      expect(said).toBeGreaterThanOrEqual(patience(s));
      let real = 0;
      while (floor(s) < SHORE - 0.01) s.sink++, real++;
      expect(said).toBe(real);
      s.sink -= 1;
      expect(draw({ ...s, time: 1, ball: { x: 200, y: 470, dx: 100, dy: -200 } }).includes('1 return to shore!')).toBe(true);
    }
});
