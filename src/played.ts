// How long games are played on the official site. Time counts only while the page is visible and
// somebody touched, clicked or typed in the last two minutes. It goes out under a random number
// that changes each local day, waits here while offline, and never enters a backup. The Settings
// switch for counting (usage.ts) turns this off too.
import { day, SHARE_KEY } from './usage';

export const PLAYED_KEY = 'pip-and-pine:played:1';
export const IDLE = 120_000;
const SEND_EVERY = 300_000;
/** Items kept while they cannot be sent; the oldest go first. */
const KEEP = 200;
/** Items the server takes in one call. */
const BATCH = 20;

export interface PlayedHost {
  /** True only for the official build on its own site. */
  hosted: boolean;
  hostname: string;
  /** A browser driven by a script is not a player. */
  webdriver: boolean | undefined;
  storage: () => Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
  fetch: (url: string, init: RequestInit) => Promise<{ status: number }>;
  /** The page address; time goes to /t on the same origin. */
  url: string;
  hidden: () => boolean;
  now?: () => number;
}

interface Item { d: string; game: string; start: number; seconds: number }
interface Stored { day: string; d: string; queue: Item[] }
interface Segment { d: string; game: string; from: number; mark: number; ms: number }

const same = (item: Item, seg: Segment) =>
  item.d === seg.d && item.game === seg.game && item.start === Math.floor(seg.from / 1000);
const midnightAfter = (time: number) => new Date(time).setHours(24, 0, 0, 0);
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('');

export function createPlayed({ hosted, hostname, webdriver, storage, fetch, url, hidden, now = Date.now }: PlayedHost) {
  const on = hosted && hostname === 'pip-n-pine.com' && webdriver === false;
  let game = 'shelf';
  let seg: Segment | null = null;
  let lastInput = -Infinity, activeUntil = -Infinity, lastSend = -Infinity;

  const chosen = () => {
    try { return storage().getItem(SHARE_KEY) !== 'off'; } catch { return false; }
  };
  function read(): Stored {
    try {
      const got = JSON.parse(storage().getItem(PLAYED_KEY) ?? '');
      if (typeof got.day === 'string' && typeof got.d === 'string' && Array.isArray(got.queue)) return got;
    } catch { /* Nothing kept, or nothing readable. */ }
    return { day: '', d: '', queue: [] };
  }
  /** False when the browser would not keep it. */
  function write(stored: Stored) {
    try { storage().setItem(PLAYED_KEY, JSON.stringify(stored)); return true; } catch { return false; }
  }
  function clear() {
    seg = null;
    try { storage().removeItem(PLAYED_KEY); } catch { /* Nothing to tell the player. */ }
  }

  function open(time: number): Segment | null {
    if (!chosen()) return null;
    const stored = read(), today = day(new Date(time));
    if (stored.day !== today) {
      stored.day = today;
      stored.d = newId();
      // A number that cannot be kept would make one player look like many.
      if (!write(stored)) return null;
    }
    return { d: stored.d, game, from: time, mark: time, ms: 0 };
  }
  /** Puts the running segment's time in the queue. */
  function save() {
    if (!seg) return;
    if (!chosen()) return clear();
    const seconds = Math.floor(seg.ms / 1000);
    if (!seconds) return;
    const stored = read();
    const item = stored.queue.find((i) => same(i, seg!));
    if (item) item.seconds = Math.max(item.seconds, seconds);
    else stored.queue.push({ d: seg.d, game: seg.game, start: Math.floor(seg.from / 1000), seconds });
    stored.queue = stored.queue.slice(-KEEP);
    write(stored);
  }
  /** Adds the active time since the last look, splitting at local midnight. */
  function advance(time: number) {
    while (seg) {
      const midnight = midnightAfter(seg.from);
      const end = Math.min(time, activeUntil, midnight);
      if (end > seg.mark) {
        seg.ms += end - seg.mark;
        seg.mark = end;
      }
      if (time < midnight) return;
      save();
      seg = activeUntil > midnight ? open(midnight) : null;
    }
  }
  function finish() {
    if (!seg) return false;
    save();
    seg = null;
    return true;
  }

  async function post(d: string, items: Item[]) {
    try {
      const e = items.map((i) => `${i.game}.${i.start}.${i.seconds}`).join(',');
      // fetch, not sendBeacon: only a 204 says the items arrived.
      const reply = await fetch(new URL(`/t?d=${d}&e=${e}`, url).href, { method: 'POST', keepalive: true, credentials: 'omit' });
      if (reply.status !== 204 || !chosen()) return;
      const stored = read();
      stored.queue = stored.queue.filter((kept) => (seg && same(kept, seg)) || !items.some((i) =>
        i.d === kept.d && i.game === kept.game && i.start === kept.start && i.seconds >= kept.seconds));
      write(stored);
    } catch { /* Offline or refused: it stays queued. */ }
  }
  /** Sends everything queued. Every call starts at once, so a closing page gets them all out. */
  async function send() {
    if (!on) return;
    if (!chosen()) return clear();
    lastSend = now();
    const days = new Map<string, Item[]>();
    for (const item of read().queue) days.set(item.d, [...(days.get(item.d) ?? []), item]);
    const calls: Promise<void>[] = [];
    for (const [d, items] of days)
      for (let i = 0; i < items.length; i += BATCH) calls.push(post(d, items.slice(i, i + BATCH)));
    await Promise.all(calls);
  }

  return {
    on,
    send,
    clear,
    /** A pointer, key or touch. */
    input() {
      if (!on || hidden()) return;
      const time = now();
      advance(time);
      const ended = time - lastInput > IDLE && finish();
      lastInput = time;
      activeUntil = time + IDLE;
      if (seg) seg.mark = time;
      else seg = open(time);
      if (ended) void send();
    },
    /** A game id, or `shelf` for the menu. */
    at(next: string) {
      if (!on || next === game) return;
      const time = now();
      advance(time);
      const ended = finish();
      game = next;
      if (time < activeUntil && !hidden()) seg = open(time);
      if (ended) void send();
    },
    /** Every few seconds while the page is open. */
    tick() {
      if (!on) return;
      const time = now();
      advance(time);
      save();
      const ended = time - lastInput > IDLE && finish();
      if (ended || time - lastSend >= SEND_EVERY) void send();
    },
    /** The page is hidden or closing: nothing counts until the next input. */
    leave() {
      if (!on) return;
      const time = now();
      advance(time);
      activeUntil = Math.min(activeUntil, time);
      save();
      void send();
    },
  };
}
