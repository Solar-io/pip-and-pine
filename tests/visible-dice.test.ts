import { expect, test } from 'bun:test';
import type { Mode } from '../src/contract';
import { peaks, yacht } from '../src/yacht';

type State = ReturnType<typeof yacht.initial>;
class Node {
  constructor(readonly tag = 'div') {}
  className = '';
  textContent = '';
  dataset: DOMStringMap = {};
  attrs: Record<string, string> = {};
  children: Node[] = [];
  disabled = false;
  setAttribute(key: string, value: string) { this.attrs[key] = value; }
  append(...nodes: Node[]) { this.children.push(...nodes); }
  replaceChildren(...nodes: Node[]) { this.children = nodes; }
  all(): Node[] { return [this, ...this.children.flatMap(n => n.all())]; }
  querySelectorAll(selector: string) {
    if (selector === 'button') return this.all().filter(n => n.tag === selector);
    const [tag, name] = selector.split('.');
    return this.all().filter(n => (!tag || tag === n.tag) && n.className.split(' ').includes(name));
  }
  querySelector(selector: string) { return this.querySelectorAll(selector)[0]; }
  get text(): string { return this.all().map(n => n.textContent).join(' '); }
}
function draw(game: typeof yacht, s: State, busy = true, mode: Mode = 'solo') {
  const before = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const root = new Node();
  const el = root as unknown as HTMLElement;
  try {
    Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: (tag: string) => new Node(tag) } });
    game.render(el, s, { mode, busy, dispatch() { throw Error('unexpected move'); } });
  } finally {
    if (before) Object.defineProperty(globalThis, 'document', before);
    else Reflect.deleteProperty(globalThis, 'document');
  }
  return { table: root.children[0], beats: () => game.cpuBeats!(el, s, game.cpu!(s)), result: () => game.cpuBeats!(el, s) };
}

for (const game of [yacht, peaks]) {
  const start = game.initial('solo');
  const opening = game.move({ ...start, rolls: 1, dice: [1, 2, 3, 4, 6] }, { score: 0 });
  const rolled = { ...opening, rolls: 1, dice: [6, 6, 3, 4, 1] };
  test(`${game.name}: typical complete Pine turns take about five seconds, including the recap`, () => {
    const random = Math.random;
    let seed = 5537306;
    const turns: number[] = [];
    try {
      Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
      for (let match = 0; match < 10; match++) {
        let s = game.initial('solo');
        for (let row = 0; row < s.sheets[0].length; row++) {
          s = game.move(game.move(s, 'roll'), { score: row });
          let ms = 0;
          while (s.turn) {
            const beats = draw(game, s).beats();
            for (const beat of beats) {
              beat.show();
              ms += beat.ms;
            }
            const next = game.move(s, game.cpu!(s));
            expect(next).not.toBe(s);
            s = next;
          }
          turns.push(ms + draw(game, s).result()[0].ms);
        }
        expect(game.result(s, 'solo')).not.toBeNull();
      }
    } finally {
      Math.random = random;
    }
    turns.sort((a, b) => a - b);
    const median = turns[Math.floor(turns.length / 2)];
    expect(median).toBeGreaterThanOrEqual(4500);
    expect(median).toBeLessThanOrEqual(5200);
    expect(turns[Math.floor(turns.length * 0.95)]).toBeLessThanOrEqual(5500);
  });
  test(`${game.name}: leaving during the read beat does not consume a throw’s reading time`, () => {
    const saved = { ...rolled, dice: [...rolled.dice] };
    const opening = draw(game, saved).beats();
    opening[0].show();
    const resumed = draw(game, saved).beats();
    expect(resumed.map(b => b.ms)).toEqual([500, 350]);
    resumed[0].show();
    resumed[1].show();
    expect(draw(game, saved).beats().map(b => b.ms)).toEqual([350]);
  });
  test(`${game.name}: Pine reads committed dice, singles out each keep and previews the reroll`, () => {
    expect(game.cpuBeats).toBeFunction();
    const first = draw(game, opening);
    const open = first.beats();
    expect(open).toHaveLength(1);
    open[0].show();
    expect(first.table.text).toContain('Pine');
    expect(first.table.dataset.beat).toBe('choice');
    let s = rolled;
    for (let i = 0; i < 3; i++) {
      const snapshot = JSON.stringify(s);
      const { table, beats } = draw(game, s);
      const stages = beats();
      expect(table.dataset.beat).toBeUndefined();
      if (!i) {
        const read = stages.shift()!;
        expect(read.ms).toBeGreaterThanOrEqual(500);
        read.show();
        expect(table.dataset.beat).toBe('read');
        expect(table.text).toContain('6 6 3 4 1');
        expect(table.text).not.toContain('keeps');
      }
      expect(stages).toHaveLength(1);
      expect(stages[0].ms).toBeGreaterThanOrEqual(350);
      stages[0].show();
      expect(table.dataset.beat).toBe('choice');
      const dice = table.querySelector('.pdi-roll')!.children;
      expect(dice.every(b => b.disabled)).toBe(true);
      if (i < 2) {
        expect(table.text).toContain('Pine keeps');
        expect(dice[i].dataset.pick).toBe('keep');
        expect(dice[i].attrs['aria-pressed']).toBe('false');
      } else {
        expect(table.text).toContain('Pine rerolls 3');
        expect(dice.map(b => b.dataset.pick)).toEqual([undefined, undefined, 'roll', 'roll', 'roll']);
      }
      expect(JSON.stringify(s)).toBe(snapshot);
      if (i < 2) s = game.move(s, game.cpu!(s));
    }
    const rerolled = { ...game.move(s, 'roll'), dice: [6, 6, 6, 6, 6] };
    const next = draw(game, rerolled);
    const [read, choice] = next.beats();
    read.show();
    expect(next.table.dataset.beat).toBe('read');
    expect(next.table.text).toContain('6 6 6 6 6');
    expect(read.ms).toBeGreaterThanOrEqual(500);
    choice.show();
    expect(next.table.text).toContain(game === yacht ? 'Yacht · 50' : 'Five of a kind · 50');
  });
  test(`${game.name}: preview and hold a zero, restore the recap through human actions, never in Together`, () => {
    const s = { ...rolled, rolls: 3 };
    s.sheets = s.sheets.map(sh => sh.map((_, i) => i === 4 || i === 5 ? null : 0));
    s.sheets[0][4] = 0;
    s.dice = [1, 1, 1, 1, 1];
    const { table, beats } = draw(game, s);
    const stages = beats();
    stages[0].show();
    expect(table.dataset.beat).toBe('read');
    expect(stages[0].ms).toBeGreaterThanOrEqual(500);
    stages[1].show();
    expect(table.dataset.beat).toBe('choice');
    expect(table.text).toContain('Fives · 0');
    expect(table.querySelectorAll('button.py-row')[4].dataset.pick).toBe('score');
    expect(s.sheets[1][4]).toBeNull();
    const scored = game.move(s, game.cpu!(s));
    const hold = draw(game, scored);
    const result = hold.result();
    expect(result.map(b => b.ms)).toEqual([900]);
    result[0].show();
    expect(hold.table.dataset.beat).toBe('result');
    expect(hold.table.text).toContain('Pine scored Fives · 0');
    expect(hold.table.text).not.toContain('Your turn');
    const kept = game.move(game.move(scored, 'roll'), { keep: 2 });
    const saved = JSON.parse(JSON.stringify(kept));
    expect(game.valid(saved, 'solo')).toBe(true);
    expect(draw(game, saved, false).table.text).toContain('Pine scored Fives · 0');
    expect(draw(game, saved, false, 'together').table.text).not.toContain('Pine');
    expect(game.valid(saved, 'together')).toBe(true);
    const nextTurn = game.move(saved, { score: 5 });
    expect(nextTurn.lastPine).toBeUndefined();
    expect(game.valid({ ...nextTurn, lastPine: 4 }, 'solo')).toBe(false);
    expect(draw(game, nextTurn, true, 'together').result()).toHaveLength(0);
    const { lastPine, ...legacy } = saved;
    expect(game.valid(legacy, 'solo')).toBe(true);
    expect(draw(game, legacy, false).table.text).not.toContain('Pine scored');
    for (const bad of [null, '4', -1, 4.1, 5, saved.sheets[1].length])
      expect(game.valid({ ...legacy, lastPine: bad }, 'solo')).toBe(false);
  });
}

test('Peak Dice: terminal hold includes the newly earned bonus, not a repeated award', () => {
  const s = { ...peaks.initial('solo'), turn: 1 as const, rolls: 3, dice: [6, 6, 6, 2, 3] };
  s.sheets = [Array(13).fill(0), [3, 6, 9, 12, 15, null, 0, 0, 0, 0, 0, 0, 0]];
  const preview = draw(peaks, s);
  preview.beats().at(-1)!.show();
  expect(preview.table.text).toContain('Sixes · 18 + 35 bonus');
  const scored = peaks.move(s, peaks.cpu!(s));
  expect(peaks.result(scored, 'solo')).toContain('98');
  const final = draw(peaks, scored);
  final.result()[0].show();
  expect(final.table.text).toContain('Pine scored Sixes · 18 + 35 bonus');
  expect(final.table.text).not.toContain('Final scores');
  expect(draw(peaks, scored).table.text).toContain('Final scores');
  expect(draw(peaks, scored, true, 'together').table.text).not.toContain('Pine');
  s.sheets[1] = [3, 6, 9, 16, 25, 18, 0, 0, 0, 0, 0, 0, null];
  const again = draw(peaks, peaks.move(s, { score: 12 }));
  again.result()[0].show();
  expect(again.table.text).toContain('Pine scored Chance · 23');
  expect(again.table.text).not.toContain('35 bonus');
});
