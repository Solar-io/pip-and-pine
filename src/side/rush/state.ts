// What is saved: the best of every act cleared, and where a run was last checkpointed.
import { levelById, levels } from './levels';

export interface Best {
  time: number; // fastest, in 60ths of a second; 0 from builds that did not time helped finishes
  pearls: number; // most carried to the finish
  big: number; // a bit per big pearl ever brought home
}
export interface Run {
  act: string;
  post: number;
  time: number;
  big: number;
  helped: boolean; // help came out somewhere along the way
}
export interface RushState {
  kind: 'rush-1';
  records: Record<string, Best>; // cleared acts
  run: Run | null;
  // How many of the first build's five acts were cleared before every place had two. Those keep
  // every door they had opened. Saves from that build have no such field: it is read off them.
  carried?: number;
}
const ORIGINAL = ['lagoon', 'reeds', 'cliffs', 'millworks', 'moonfalls'];
export const ACTS = levels.length;
export const BIG = ACTS * 5;
export const MAX_TIME = 60 * 60 * 60 * 10; // ten hours

export const initial = (): RushState => ({ kind: 'rush-1', records: {}, run: null, carried: 0 });
const has = (s: Pick<RushState, 'records'>, id: string) => Object.hasOwn(s.records, id);
export const carriedOf = (s: Pick<RushState, 'records' | 'carried'>) => s.carried ?? ORIGINAL.filter((id) => has(s, id)).length;
// In order; and a player from the five-act build keeps each first act that was already open.
export const unlocked = (s: Pick<RushState, 'records' | 'carried'>, id: string) => {
  const at = levels.findIndex((l) => l.id === id);
  if (at < 0) return false;
  const place = ORIGINAL.indexOf(id);
  return at === 0 || has(s, levels[at - 1].id) || (place >= 0 && place <= carriedOf(s));
};
export const cleared = (s: Pick<RushState, 'records'>) => Object.keys(s.records).length;
export const bigCount = (mask: number) => [0, 1, 2, 3, 4].reduce((n, i) => n + ((mask >> i) & 1), 0);
export const bigTotal = (s: Pick<RushState, 'records'>) => Object.values(s.records).reduce((n, r) => n + bigCount(r.big), 0);
export const clock = (ticks: number) => {
  const hundredths = Math.floor((ticks * 100) / 60);
  return `${Math.floor(hundredths / 6000)}:${((hundredths % 6000) / 100).toFixed(2).padStart(5, '0')}`;
};

export function begin(s: RushState, act: string) {
  s.carried = carriedOf(s);
  if (s.run?.act !== act) s.run = { act, post: 0, time: 0, big: 0, helped: false };
}
// Files the finish and says which records fell. Help costs time of its own, so a
// helped run counts like any other.
export function complete(s: RushState, time: number, pearls: number, big: number) {
  const id = s.run!.act;
  const old = Object.hasOwn(s.records, id) ? s.records[id] : undefined;
  const t = Math.min(MAX_TIME, Math.max(1, time));
  const best = { time: !old?.time || t < old.time, pearls: !old?.time || pearls > old.pearls };
  s.records[id] = { time: best.time ? t : (old?.time ?? 0), pearls: Math.max(old?.pearls ?? 0, pearls), big: (old?.big ?? 0) | big };
  s.run = null;
  return best;
}

const whole = (v: unknown, low: number, high: number) => Number.isInteger(v) && (v as number) >= low && (v as number) <= high;
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exactly = (v: Record<string, unknown>, keys: string) => Object.keys(v).sort().join() === keys;

// Backups are untrusted: nothing extra, nothing out of range, nothing out of reach.
export function valid(value: unknown): value is RushState {
  if (!record(value) || value.kind !== 'rush-1' || !record(value.records)) return false;
  const old = exactly(value, 'kind,records,run');
  if (!old && !exactly(value, 'carried,kind,records,run')) return false;
  const s = value as unknown as RushState;
  const ids = Object.keys(s.records);
  if (old) {
    // Cleared acts run from the first with none missing.
    if (ids.length > ORIGINAL.length || !ORIGINAL.slice(0, ids.length).every((id) => ids.includes(id))) return false;
  } else if (!whole(s.carried, 0, ORIGINAL.length) || !ORIGINAL.slice(0, s.carried).every((id) => has(s, id))) return false;
  // Every cleared act was open to be cleared.
  if (!ids.every((id) => unlocked(s, id))) return false;
  for (const id of ids) {
    const best = s.records[id] as unknown;
    if (!record(best) || !exactly(best, 'big,pearls,time')) return false;
    // A boss deck's pearls come back each round, so a deck act has no useful ceiling below this.
    if (!whole(best.time, 0, MAX_TIME) || !whole(best.pearls, 0, 9999) || !whole(best.big, 0, 31)) return false;
  }
  if (s.run === null) return true;
  const run = s.run as unknown;
  if (!record(run) || !exactly(run, 'act,big,helped,post,time') || typeof run.act !== 'string' || typeof run.helped !== 'boolean') return false;
  const level = levelById(run.act);
  return !!level && unlocked(s, level.id) && whole(run.post, 0, level.posts.length - 1) && whole(run.time, 0, MAX_TIME) && whole(run.big, 0, 31);
}
