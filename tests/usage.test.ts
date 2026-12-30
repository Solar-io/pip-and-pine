import { expect, test } from 'bun:test';
import { createUsage, SEEN_KEY, SHARE_KEY, weekOf, type UsageHost } from '../src/usage';
import { report, summarize } from '../scripts/usage';
import { aboutHtml } from '../src/about';

function rig(over: Partial<UsageHost> = {}) {
  const sent: string[] = [], saved: Record<string, string> = {};
  let today = new Date(2027, 0, 6, 23, 30); // a Wednesday, local time
  const host: UsageHost = {
    hosted: true,
    url: 'https://pip-n-pine.com/index.html#table',
    storage: () => ({ getItem: (k) => saved[k] ?? null, setItem: (k, v) => { saved[k] = v; } }),
    navigator: { sendBeacon: (url) => { sent.push(url.replace('https://pip-n-pine.com', '')); return true; } },
    now: () => today,
    ...over,
  };
  return { sent, saved, usage: () => createUsage(host), go: (d: Date) => { today = d; } };
}

test('a device flags its first visit ever, today, this week and this month', () => {
  const r = rig();
  r.usage().visit();
  expect(r.sent).toEqual(['/count?event=open&new=1&day=1&week=1&month=1']);
  expect(r.saved[SEEN_KEY]).toBe('2027-01-06');
  r.usage().visit();
  expect(r.sent.at(-1)).toBe('/count?event=open');
  r.go(new Date(2027, 0, 7));
  r.usage().visit();
  expect(r.sent.at(-1)).toBe('/count?event=open&day=1');
  r.go(new Date(2027, 0, 11)); // Monday
  r.usage().visit();
  expect(r.sent.at(-1)).toBe('/count?event=open&day=1&week=1');
  r.go(new Date(2027, 1, 1));
  r.usage().visit();
  expect(r.sent.at(-1)).toBe('/count?event=open&day=1&week=1&month=1');
});

test('a page left open counts again only on a later day', () => {
  const r = rig();
  const usage = r.usage();
  usage.visit();
  usage.visit();
  expect(r.sent).toHaveLength(1);
  r.go(new Date(2027, 0, 7));
  usage.visit();
  expect(r.sent).toHaveLength(2);
});

test('plays name the game', () => {
  const r = rig();
  r.usage().play('chess');
  expect(r.sent).toEqual(['/count?event=play&game=chess']);
});

test('nothing is sent or remembered off the official site', () => {
  const r = rig({ hosted: false });
  r.usage().visit();
  r.usage().play('chess');
  expect(r.sent).toEqual([]);
  expect(r.saved).toEqual({});
});

test('a browser that asks not to be tracked is still counted', () => {
  const beacons: string[] = [];
  const sendBeacon = (url: string) => { beacons.push(url); return true; };
  const navigator = { doNotTrack: '1', globalPrivacyControl: true, sendBeacon };
  const r = rig({ navigator });
  r.usage().play('chess');
  expect(beacons).toHaveLength(1);
});

test('the Settings switch stops counting and starts it again', () => {
  const r = rig();
  const usage = r.usage();
  usage.choose(false);
  usage.visit();
  usage.play('chess');
  expect(r.sent).toEqual([]);
  expect(r.saved).toEqual({ [SHARE_KEY]: 'off' });
  expect(usage.choice()).toEqual({ on: false });
  usage.choose(true);
  expect(r.sent).toHaveLength(1);
});

test('failures are swallowed, and a device that cannot remember is never counted as new', () => {
  const broken = rig({ navigator: { sendBeacon: () => { throw Error('offline'); } } });
  expect(() => { broken.usage().visit(); broken.usage().play('chess'); }).not.toThrow();
  expect(() => rig({ navigator: {} }).usage().visit()).not.toThrow();
  const full = rig({ storage: () => ({ getItem: () => null, setItem: () => { throw Error('full'); } }) });
  full.usage().visit();
  expect(full.sent).toEqual(['/count?event=open']);
});

test('the privacy text mentions counting only where the page counts', () => {
  const official = aboutHtml({ version: '1', canReport: true, canCount: true, harbor: false });
  expect(official).toContain('which games are started');
  expect(official).toContain('random number that changes every day');
  expect(official).not.toContain('analytics');
  expect(aboutHtml({ version: '1', canReport: false, harbor: false })).not.toContain('which games are started');
});

const line = (date: string, uri: string, method = 'POST') =>
  JSON.stringify({ ts: Date.parse(date) / 1000, request: { method, uri }, status: 204 });

test('the report counts devices and plays, and ignores GETs, unknown games and junk', () => {
  const log = [
    line('2027-01-06T12:00:00Z', '/count?event=open&new=1&day=1&week=1&month=1'),
    line('2027-01-07T12:00:00Z', '/count?event=open&day=1'),
    line('2027-01-07T12:00:00Z', '/count?event=open'),
    line('2027-01-07T12:00:00Z', '/count?event=play&game=chess'),
    line('2027-01-08T12:00:00Z', '/count?event=play&game=chess'),
    line('2027-01-08T12:00:00Z', '/count?event=play&game=klondike'),
    line('2027-01-08T12:00:00Z', '/count?event=play&game=<script>'),
    line('2027-01-08T12:00:00Z', '/count?event=open&new=1', 'GET'),
    line('2027-01-08T12:00:00Z', '/other?event=open&new=1'),
    'not json', '{}', '',
  ].join('\n');
  const got = summarize(log);
  expect(got.people).toBe(1);
  expect([...got.days]).toEqual([['2027-01-06', 1], ['2027-01-07', 1]]);
  expect([...got.weeks]).toEqual([[weekOf('2027-01-06'), 1]]);
  expect([...got.months]).toEqual([['2027-01', 1]]);
  expect([...got.plays]).toEqual([['Chess', 2], ['Klondike', 1]]);
  expect(report(log)).toContain('Plays by game (3 in all)');
  expect(report('')).toContain('New devices: 0');
});

test('the report reads standard input', () => {
  const r = Bun.spawnSync(['bun', 'scripts/usage.ts'], { stdin: Buffer.from(line('2027-01-06T12:00:00Z', '/count?event=play&game=chess')) });
  expect(r.stdout.toString()).toContain('1  Chess');
});
