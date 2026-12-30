import { expect, test } from 'bun:test';
import { createPlayed, IDLE, PLAYED_KEY, type PlayedHost } from '../src/played';
import { SHARE_KEY } from '../src/usage';

const SEC = 1000, MIN = 60 * SEC;
const START = new Date(2027, 0, 6, 12, 0).getTime(); // local noon

function rig(over: Partial<PlayedHost> = {}) {
  const saved: Record<string, string> = {}, sent: string[] = [];
  const state = { time: START, hidden: false, status: 204, offline: false, full: false };
  const host: PlayedHost = {
    hosted: true,
    hostname: 'pip-n-pine.com',
    webdriver: false,
    url: 'https://pip-n-pine.com/index.html#table',
    storage: () => ({
      getItem: (k) => saved[k] ?? null,
      setItem: (k, v) => { if (state.full) throw Error('full'); saved[k] = v; },
      removeItem: (k) => { delete saved[k]; },
    }),
    fetch: async (url, init) => {
      expect(init).toEqual({ method: 'POST', keepalive: true, credentials: 'omit' });
      if (state.offline) throw Error('offline');
      sent.push(url.replace('https://pip-n-pine.com', ''));
      return { status: state.status };
    },
    hidden: () => state.hidden,
    now: () => state.time,
    ...over,
  };
  const played = createPlayed(host);
  const wait = (ms: number) => { state.time += ms; };
  /** Somebody playing: an input every ten seconds, with the page's own ticks. */
  const play = (ms: number) => {
    played.input();
    for (let t = 0; t < ms; t += 10 * SEC) { wait(10 * SEC); played.input(); played.tick(); }
  };
  const queue = (): { d: string; game: string; start: number; seconds: number }[] =>
    saved[PLAYED_KEY] ? JSON.parse(saved[PLAYED_KEY]).queue : [];
  const times = () => queue().map((i) => [i.game, i.seconds]);
  return { played, host, saved, sent, state, wait, play, queue, times };
}
const settle = () => Bun.sleep(0);

test('idle time is never counted, and a long gap starts a new segment', () => {
  const r = rig();
  r.state.offline = true;
  r.played.input();
  for (let i = 0; i < 60; i++) { r.wait(MIN); r.played.tick(); }
  expect(r.times()).toEqual([['shelf', IDLE / SEC]]);
  r.played.input();
  r.wait(30 * SEC);
  r.played.tick();
  expect(r.times()).toEqual([['shelf', 120], ['shelf', 30]]);
  // A machine asleep with no ticks at all is the same.
  r.wait(8 * 60 * MIN);
  r.played.input();
  expect(r.times()).toEqual([['shelf', 120], ['shelf', 120]]);
});

test('a page nobody has touched counts nothing', () => {
  const r = rig();
  r.wait(MIN);
  r.played.tick();
  r.played.at('chess');
  r.wait(MIN);
  r.played.tick();
  expect(r.saved).toEqual({});
});

test('hidden time is not counted, and counting waits for input again', () => {
  const r = rig();
  r.state.offline = true;
  r.play(30 * SEC);
  r.state.hidden = true;
  r.played.leave();
  r.wait(40 * SEC);
  r.played.input();
  r.played.tick();
  r.state.hidden = false;
  r.wait(20 * SEC);
  r.played.tick();
  expect(r.times()).toEqual([['shelf', 30]]);
  r.played.input();
  r.wait(5 * SEC);
  r.played.tick();
  expect(r.times()).toEqual([['shelf', 35]]);
});

test('a change of game starts a new segment', () => {
  const r = rig();
  r.state.offline = true;
  r.play(20 * SEC);
  r.played.at('chess');
  r.play(MIN);
  r.played.at('shelf');
  r.wait(10 * SEC);
  r.played.tick();
  expect(r.times()).toEqual([['shelf', 20], ['chess', 60], ['shelf', 10]]);
});

test('each local day has its own number, a segment stops at midnight, and calls group by day', async () => {
  const r = rig();
  r.state.offline = true;
  r.state.time = new Date(2027, 0, 6, 23, 59, 0).getTime();
  r.play(3 * MIN);
  const [before, after] = r.queue();
  expect([before.seconds, after.seconds]).toEqual([60, 120]);
  expect(after.start).toBe(new Date(2027, 0, 7).getTime() / 1000);
  expect(before.d).toMatch(/^[0-9a-f]{16}$/);
  expect(after.d).toMatch(/^[0-9a-f]{16}$/);
  expect(after.d).not.toBe(before.d);
  await settle();
  r.state.offline = false;
  await r.played.send();
  expect(r.sent).toEqual([
    `/t?d=${before.d}&e=shelf.${before.start}.60`,
    `/t?d=${after.d}&e=shelf.${after.start}.120`,
  ]);
});

test('the number lasts the day across launches', () => {
  const r = rig();
  r.state.offline = true;
  r.play(10 * SEC);
  const again = createPlayed(r.host);
  r.wait(MIN);
  again.input();
  r.wait(10 * SEC);
  again.tick();
  const [first, second] = r.queue();
  expect(second.d).toBe(first.d);
});

test('offline play is sent at the next launch and dropped only after a 204', async () => {
  const r = rig();
  r.state.offline = true;
  r.play(20 * SEC);
  r.played.leave();
  await settle();
  expect(r.sent).toEqual([]);
  r.state.offline = false;
  r.state.status = 500;
  await createPlayed(r.host).send();
  expect(r.times()).toEqual([['shelf', 20]]);
  r.state.status = 204;
  await createPlayed(r.host).send();
  expect(r.sent).toHaveLength(2);
  expect(r.queue()).toEqual([]);
});

test('a running segment is sent, stays queued and is sent again with more time', async () => {
  const r = rig();
  r.play(20 * SEC);
  await r.played.send();
  expect(r.times()).toEqual([['shelf', 20]]);
  r.play(20 * SEC);
  await r.played.send();
  expect(r.sent.at(-1)).toEndWith('.40');
  r.played.at('chess');
  await settle();
  expect(r.queue()).toEqual([]);
});

test('a long session reports itself every few minutes', async () => {
  const r = rig();
  r.play(11 * MIN);
  await settle();
  expect(r.sent).toHaveLength(3);
});

test('at most 20 items a call, and the queue is bounded', async () => {
  const r = rig();
  r.state.offline = true;
  for (let i = 0; i < 250; i++) { r.played.at(i % 2 ? 'chess' : 'klondike'); r.play(10 * SEC); }
  await settle();
  expect(r.queue()).toHaveLength(200);
  r.state.offline = false;
  await r.played.send();
  expect(r.sent.map((u) => u.split('&e=')[1].split(',').length)).toEqual(Array(10).fill(20));
});

test('only the official build on its own site, in a browser a person drives, records or sends', async () => {
  for (const over of [{ hosted: false }, { hostname: 'localhost' }, { webdriver: true }, { webdriver: undefined }]) {
    const r = rig(over);
    r.play(MIN);
    r.played.leave();
    await r.played.send();
    expect([r.played.on, r.sent, r.saved]).toEqual([false, [], {}]);
  }
});

test('the Settings switch stops it and clears the number and the queue', async () => {
  const r = rig();
  r.state.offline = true;
  r.play(20 * SEC);
  r.saved[SHARE_KEY] = 'off';
  r.played.clear();
  r.state.offline = false;
  r.play(MIN);
  await r.played.send();
  expect(r.sent).toEqual([]);
  expect(Object.keys(r.saved)).toEqual([SHARE_KEY]);
  // Switched off in another tab: this one notices by its next tick.
  delete r.saved[SHARE_KEY];
  r.state.offline = true;
  r.play(20 * SEC);
  r.saved[SHARE_KEY] = 'off';
  r.played.tick();
  expect(r.saved[PLAYED_KEY]).toBeUndefined();
});

test('full or broken storage is silent', async () => {
  const full = rig();
  full.state.full = true;
  expect(() => { full.play(MIN); full.played.at('chess'); full.played.leave(); }).not.toThrow();
  await full.played.send();
  expect(full.sent).toEqual([]);
  const none = rig({ storage: () => { throw Error('denied'); } });
  expect(() => { none.play(MIN); none.played.clear(); }).not.toThrow();
  await none.played.send();
  const junk = rig();
  junk.saved[PLAYED_KEY] = '{"queue":';
  junk.play(10 * SEC);
  expect(junk.times()).toEqual([['shelf', 10]]);
});
