import { expect, test } from 'bun:test';
import { glow } from '../src/action/glow';
import { lookOf } from '../src/action/glow-art/look';
import { hunter } from '../src/action/glow-art/folk';
import { groups, hunters, maze, start, type Grove } from '../src/action/glow-model';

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
const draw = (s: Grove) => {
  const before = JSON.stringify(s),
    { ctx, log } = pen();
  glow.paint(ctx, s);
  expect(JSON.stringify(s)).toBe(before);
  const all = log.join('\n');
  expect(all).not.toMatch(/NaN|undefined|Infinity/);
  return all;
};
test('every maze paints cleanly in every state, and never touches the save', () => {
  for (const m of maze) {
    const s = start(m.index, m.index);
    const plain = draw({ ...s, time: 4.6 });
    const gold = draw({ ...s, time: 4.6, halo: 3, caught: 1, bonus: { x: 60, y: 60, points: 800, life: 0.7 } });
    expect(gold).toContain('fillText+800');
    expect(gold).toContain('fillTextNext catch 400');
    expect(gold).not.toBe(plain);
    for (const stage of ['clear', 'lost'] as const) draw({ ...s, stage, lights: stage === 'clear' ? ' '.repeat(s.lights.length) : s.lights });
  }
  draw({ ...start(29, 30), stage: 'done' });
});
test('a gate that is about to swap looks different from one that is not', () => {
  const at = (time: number) => draw({ ...start(10, 10), time });
  expect(at(4.4)).toContain('Gates swap now');
  expect(at(1)).toContain('Gates swap in 4');
});
test('six groves have their own colours, and four hunters their own shape and colour in every mood', () => {
  const looks = groups.map((_, g) => lookOf(maze[g * 5]));
  for (const key of ['top', 'ink'] as const) expect(new Set(looks.map((k) => k[key])).size).toBe(6);
  expect(new Set(looks.map((k) => k.floor.join())).size).toBe(6);
  for (const mood of ['hunt', 'flee', 'dazed', 'asleep'] as const) {
    const drawn = hunters.map((h) => {
      const { ctx, log } = pen();
      hunter(ctx, h.id, mood, 1, 0, 0);
      return log.join('\n');
    });
    expect(new Set(drawn).size).toBe(4);
  }
});
