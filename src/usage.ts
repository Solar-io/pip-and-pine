// Anonymous play counts for the official site: how many devices, and which games are started.
// No visitor ID and no cookie. A device counts itself once per day, week and month from the date
// of its last visit, which stays here and never enters a backup. Failures are dropped, not queued.
export const SEEN_KEY = 'pip-and-pine:seen:1';
export const SHARE_KEY = 'pip-and-pine:counts:1';

export interface UsageHost {
  /** True only for the official build on its own site. */
  hosted: boolean;
  storage: () => Pick<Storage, 'getItem' | 'setItem'>;
  navigator: { sendBeacon?: (url: string) => boolean };
  /** The page address; counts go to /count on the same origin. */
  url: string;
  now?: () => Date;
}

export const day = (at: Date) =>
  `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`;

/** The Monday that starts a date's week. */
export function weekOf(date: string) {
  const at = new Date(`${date}T12:00:00Z`);
  at.setUTCDate(at.getUTCDate() - ((at.getUTCDay() + 6) % 7));
  return at.toISOString().slice(0, 10);
}

export function createUsage({ hosted, storage, navigator, url, now = () => new Date() }: UsageHost) {
  const chosen = () => {
    try { return storage().getItem(SHARE_KEY) !== 'off'; } catch { return false; }
  };
  // Do Not Track and Global Privacy Control are about following and selling people; neither these
  // counts nor the daily number in played.ts does that, so only the Settings switch turns them off.
  const sharing = () => hosted && chosen();
  const send = (query: Record<string, string>) => {
    try { navigator.sendBeacon?.(new URL(`/count?${new URLSearchParams(query)}`, url).href); } catch { /* Counting never gets in the way. */ }
  };
  let counted = '';

  /** On load, and again when a page left open comes back on a later day. */
  function visit() {
    if (!sharing()) return;
    const today = day(now());
    if (counted === today) return;
    counted = today;
    const query: Record<string, string> = { event: 'open' };
    try {
      const last = storage().getItem(SEEN_KEY);
      // Remember first: a device that cannot remember must not count as new every time.
      storage().setItem(SEEN_KEY, today);
      if (!last) query.new = '1';
      if (last !== today) {
        query.day = '1';
        if (!last || weekOf(last) !== weekOf(today)) query.week = '1';
        if (last?.slice(0, 7) !== today.slice(0, 7)) query.month = '1';
      }
    } catch { /* Still an open, but not a countable device. */ }
    send(query);
  }

  return {
    visit,
    play(game: string) {
      if (sharing()) send({ event: 'play', game });
    },
    /** What the Settings switch shows. */
    choice: () => ({ on: chosen() }),
    choose(on: boolean) {
      try { storage().setItem(SHARE_KEY, on ? 'on' : 'off'); } catch { return; }
      if (on) visit();
    },
  };
}
