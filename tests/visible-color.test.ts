import { expect, test } from 'bun:test';
import { field, moveRush, validRush, drawOne, choose, initial, result, type Rush } from '../src/deals/color';
import { random } from './relays-play';
import { color } from '../src/deals/rush';

function deal(opp: number[]): Rush {
  const first = [0, 7, 2, 3, 4, 5, ...opp, 6];
  const deal = [...first, ...Array.from({ length: 40 }, (_, i) => i).filter(i => !first.includes(i))];
  const s = { deal, plays: [{ card: 0 }] };
  expect(validRush(s)).toBeTrue();
  return s;
}

test('Pine recap survives a human Rush, a reload and a wild call', () => {
  const played = moveRush(deal([36, 10, 11, 12, 13, 14]), { card: 36, color: 0 });
  const extra = moveRush(played, { card: 7 });
  expect(validRush(extra)).toBeTrue();
  expect(field(extra).turn).toBe(0);
  expect(field(extra).last).toContain('You played');
  expect(field(JSON.parse(JSON.stringify(extra))).lastPine).toBe('Pine played Wild · Coral.');
});

test('Pine reports only public facts for draw, +2, and a consecutive Rush action', () => {
  const draw = deal([10, 11, 12, 13, 14, 15]);
  expect(field(moveRush(draw, { card: drawOne })).lastPine).toBe('Pine drew one.');
  const extra = deal([9, 16, 17, 13, 14, 15]);
  [extra.deal[1], extra.deal[6]] = [extra.deal[6], extra.deal[1]];
  const chain = moveRush(extra, { card: 7 });
  expect(field(chain).lastPine).toBe('Pine played Coral Rush · plays again.');
  expect(field(moveRush(chain, { card: 16 })).lastPine).toBe('Pine played Lake Rush · plays again.');
  const plus = moveRush(deal([8, 10, 11, 12, 13, 14]), { card: 8 });
  expect(field(plus).lastPine).toBe('Pine played Coral +2 · you drew 2.');
});

test('Pine chooses a back, not the face or a private draw, until commit', () => {
  for (const hand of [[10, 11, 12, 13, 14, 15], [36, 10, 11, 12, 13, 14]]) {
    const s = deal(hand);
    const board = { dataset: {} as Record<string, string> };
    const prompt = { textContent: '' };
    const root = { firstElementChild: board, querySelector: () => prompt } as unknown as HTMLElement;
    const choice = color.cpu!(s);
    const beats = color.cpuBeats!(root, s, choice);
    expect(beats.length).toBe(2);
    beats[0].show();
    expect(board.dataset.beat).toBe('read');
    beats[1].show();
    expect(board.dataset.beat).toBe('choice');
    expect(beats[1].ms).toBeGreaterThanOrEqual(1000);
    expect(prompt.textContent).not.toMatch(/Wild|Lake|Coral|Honey|Fern/);
    expect(s.plays).toHaveLength(1);
    const after = moveRush(s, choice);
    const hold = color.cpuBeats!(root, after);
    hold[0].show();
    expect(board.dataset.beat).toBe('result');
    expect(prompt.textContent).toBe(field(after).lastPine!);
    expect(hold[0].ms).toBeGreaterThanOrEqual(1500);
  }
});

for (const [seed, messages] of [
  [7, ['Pine played Fern +2 · you drew 0.', 'Pine passed.']],
  [10, ['Pine played Coral +2.']],
  [26, ['Pine played Lake Rush.']],
] as const) test(`Stock exhaustion and going out precede extra effects · seed ${seed}`, () => {
  const prior = Math.random;
  try {
    Math.random = random(seed);
    let s = initial();
    const lines = [];
    for (let i = 0; i < 108 && !result(field(s)); i++) {
      const f = field(s);
      s = moveRush(s, choose(f));
      if (f.turn) lines.push(field(s).lastPine);
    }
    expect(result(field(s))).not.toBeNull();
    expect(validRush(s)).toBeTrue();
    for (const message of messages) expect(lines).toContain(message);
    if (seed !== 7) expect(lines.at(-1)).toBe(messages[0]);
  } finally {
    Math.random = prior;
  }
});
