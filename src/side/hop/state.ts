// What is saved: the two maps, what has been found, the bag, and where a level was last checkpointed.
import type { MapNode } from '../art';
import { GAMES, type GameId } from './bonus';
import { BAG, ITEMS, items, type ItemId } from './items';
import { levels } from './levels';
import { BOSS_HP, powers, type Power, type Start } from './world';

export interface TansyState {
  kind: 'tansy-1';
  at: string; // map node the hero stands on
  done: string[]; // cleared levels
  secret: boolean; // the hidden exit has been found
  seals: Record<string, number>; // level id to a bit per golden seal
  lives: number; // 0 waits for Continue
  acorns: number;
  power: Power;
  stocked: boolean; // Nutmeg has a present waiting
  run: { level: string; checkpoint: boolean } | null;
  // Added with the far shore. Saves from before simply lack them: see `filled`.
  bag?: ItemId[];
  shield?: boolean; // a soap bubble, waiting to take a hit
  clears?: number; // levels delivered, which is what brings visitors
  visits?: number; // visitors so far, so that they take turns
  visitor?: { game: GameId; at: string } | null;
  falls?: { level: string; n: number } | null; // falls in the level now being tried
  taken?: string[]; // levels whose parcel is already in the bag
}
export type Full = Required<TansyState>;
export const LIVES = 5;
export const SEALS = levels.length * 3;

export interface Place {
  id: string;
  x: number;
  y: number;
  name: string;
  kind: MapNode['kind'];
  world: 1 | 2;
}
const on = (world: 1 | 2) => (id: string, x: number, y: number, name: string, kind: MapNode['kind'] = 'level'): Place => ({ id, x, y, name, kind, world });
const wood = on(1),
  isles = on(2);
export const places: Place[] = [
  wood('meadow', 62, 372, 'Thimble Meadow'),
  wood('house', 74, 250, 'Nutmeg’s House', 'house'),
  wood('hollow', 160, 310, 'Lantern Hollow'),
  wood('canopy', 226, 390, 'Rope-Bridge Canopy'),
  wood('oak', 312, 318, 'The Tall Oak'),
  wood('moon', 282, 190, 'Moonpetal Hollow', 'secret'),
  wood('marsh', 400, 364, 'Mirewater'),
  wood('frost', 472, 280, 'Glassbrook Slide'),
  wood('gale', 530, 372, 'Gale Run'),
  wood('keep', 578, 226, 'Grumblemoss Keep', 'keep'),
  wood('quay', 604, 330, 'Ferry Quay', 'quay'),
  isles('landing', 54, 390, 'Saltwind Landing', 'quay'),
  isles('brine', 138, 318, 'Brinecombe Strand'),
  isles('shallows', 226, 392, 'Jellylight Shallows'),
  isles('wreck', 300, 296, 'The Leaning Wreck'),
  isles('blowhole', 398, 372, 'Blowhole Caves'),
  isles('squall', 468, 270, 'Gannet Squall'),
  isles('lamp', 562, 196, 'Longshanks’ Lamp', 'keep'),
];
export const roads: [string, string][] = [
  ['meadow', 'house'],
  ['meadow', 'hollow'],
  ['hollow', 'canopy'],
  ['canopy', 'oak'],
  ['oak', 'marsh'],
  ['hollow', 'moon'],
  ['moon', 'marsh'],
  ['marsh', 'frost'],
  ['frost', 'gale'],
  ['gale', 'keep'],
  ['keep', 'quay'],
  ['landing', 'brine'],
  ['brine', 'shallows'],
  ['shallows', 'wreck'],
  ['wreck', 'blowhole'],
  ['blowhole', 'squall'],
  ['squall', 'lamp'],
];
export const placeOf = (id: string) => places.find((p) => p.id === id)!;
export const worldOf = (id: string) => placeOf(id).world;
export const worldName = ['Tansy’s Trail', 'The Saltwind Isles'];

export function unlocked(s: Pick<TansyState, 'done' | 'secret'>, id: string): boolean {
  if (id === 'meadow') return true;
  if (id === 'moon') return s.secret;
  // The ferry runs once the keep is clear.
  if (id === 'landing') return s.done.includes('keep');
  // A road leads on from a cleared level.
  return roads.some(([from, to]) => to === id && (from === 'landing' ? s.done.includes('keep') : s.done.includes(from)));
}

export const won = (s: TansyState) => s.done.includes('keep');
export const finished = (s: TansyState) => s.done.includes('lamp');
export const sealCount = (s: Pick<TansyState, 'seals'>) =>
  Object.values(s.seals).reduce((n, mask) => n + (mask & 1) + ((mask >> 1) & 1) + ((mask >> 2) & 1), 0);

const extras = () => ({ bag: [] as ItemId[], shield: false, clears: 0, visits: 0, visitor: null, falls: null, taken: [] as string[] });
export const initial = (): Full => ({
  kind: 'tansy-1',
  at: 'meadow',
  done: [],
  secret: false,
  seals: {},
  lives: LIVES,
  acorns: 0,
  power: 'small',
  stocked: true,
  run: null,
  ...extras(),
});
export const filled = (s: TansyState): Full => ({ ...extras(), ...structuredClone(s) });

const isLevel = (id: unknown) => levels.some((l) => l.id === id);
const whole = (v: unknown, low: number, high: number) => Number.isInteger(v) && (v as number) >= low && (v as number) <= high;
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exactly = (v: unknown, keys: string) => record(v) && Object.keys(v).sort().join() === keys;

const OLD = ['acorns', 'at', 'done', 'kind', 'lives', 'power', 'run', 'seals', 'secret', 'stocked'];
const NEW = ['bag', 'shield', 'clears', 'visits', 'visitor', 'falls', 'taken'];

// Backups are untrusted: nothing extra, nothing out of range, nothing out of reach.
export function valid(value: unknown): value is TansyState {
  if (!record(value)) return false;
  if (!OLD.every((k) => Object.hasOwn(value, k)) || !Object.keys(value).every((k) => OLD.includes(k) || NEW.includes(k))) return false;
  const s = value as unknown as TansyState;
  if (s.kind !== 'tansy-1' || typeof s.secret !== 'boolean' || typeof s.stocked !== 'boolean') return false;
  if (!whole(s.lives, 0, 99) || !whole(s.acorns, 0, 99) || !powers.includes(s.power)) return false;
  if (!Array.isArray(s.done) || new Set(s.done).size !== s.done.length || !s.done.every(isLevel)) return false;
  if (!s.done.every((id) => unlocked(s, id)) || (s.secret && !s.done.includes('hollow'))) return false;
  if (!places.some((p) => p.id === s.at) || !unlocked(s, s.at)) return false;
  if (!record(s.seals) || !Object.entries(s.seals).every(([id, mask]) => isLevel(id) && unlocked(s, id) && whole(mask, 1, 7))) return false;
  const has = (k: string) => Object.hasOwn(value, k);
  if (has('bag') && !(Array.isArray(s.bag) && s.bag.length <= BAG && s.bag.every((i) => ITEMS.includes(i)))) return false;
  if (has('shield') && typeof s.shield !== 'boolean') return false;
  if (has('clears') && !whole(s.clears, 0, 1e9)) return false;
  if (has('visits') && !whole(s.visits, 0, 1e9)) return false;
  if (has('taken') && !(Array.isArray(s.taken) && new Set(s.taken).size === s.taken.length && s.taken.every(isLevel))) return false;
  if (has('visitor') && s.visitor !== null) {
    const v = s.visitor!;
    if (!exactly(v, 'at,game') || !GAMES.includes(v.game) || !places.some((p) => p.id === v.at) || !unlocked(s, v.at)) return false;
  }
  if (has('falls') && s.falls !== null) {
    const f = s.falls!;
    if (!exactly(f, 'level,n') || !isLevel(f.level) || !whole(f.n, 1, 1e9)) return false;
  }
  if (s.run === null) return true;
  return exactly(s.run, 'checkpoint,level') && typeof s.run.checkpoint === 'boolean' && isLevel(s.run.level) && unlocked(s, s.run.level) && (s.lives > 0 || s.run.checkpoint);
}

// Kinder after repeated falls: two and Tansy starts big, four and a bubble comes too,
// a storm blows a little slower each time, and a guardian slows down and, from the second
// fall on, loses one of his hearts with each.
export const fallsIn = (s: TansyState, level: string) => (s.falls?.level === level ? s.falls.n : 0);
export function startOptions(s: TansyState, level: string): Start {
  const n = fallsIn(s, level);
  return {
    power: s.power === 'small' && n >= 2 ? 'big' : s.power,
    shield: !!s.shield || n >= 4,
    seals: s.seals[level] ?? 0,
    checkpoint: s.run?.level === level && s.run.checkpoint,
    bossHp: Math.max(1, BOSS_HP - Math.max(0, n - 1)),
    patience: Math.min(n, 9) * 0.2,
    storm: 1 - Math.min(n, 10) * 0.05,
    parcel: !s.taken?.includes(level),
    full: (s.bag?.length ?? 0) >= BAG,
  };
}

export interface Outcome {
  level: string;
  power: Power;
  seals: number;
  secret: boolean;
  shield?: boolean; // the bubble, if it was not burst
}
export function complete(s: TansyState, out: Outcome) {
  if (!s.done.includes(out.level)) s.done.push(out.level);
  if (out.secret) s.secret = true;
  if (out.seals) s.seals[out.level] = out.seals;
  s.power = out.power;
  s.run = null;
  s.stocked = true;
  s.shield = !!s.shield && !!out.shield;
  s.falls = null;
  s.taken = (s.taken ?? []).filter((id) => id !== out.level);
  s.clears = (s.clears ?? 0) + 1;
  wander(s);
}

// Visitors turn up after every other delivery and move on after each one.
export function wander(s: TansyState) {
  const spots = places.filter((p) => p.world === worldOf(s.at) && p.kind !== 'quay' && p.id !== s.at && p.id !== s.visitor?.at && unlocked(s, p.id));
  if (!spots.length) return;
  const at = spots[((s.clears ?? 0) * 7 + 3) % spots.length].id;
  if (s.visitor) s.visitor = { game: s.visitor.game, at };
  else if ((s.clears ?? 0) % 2 === 1) s.visitor = call(s, at);
}
function call(s: TansyState, at: string) {
  const game = GAMES[(s.visits ?? 0) % GAMES.length];
  s.visits = (s.visits ?? 0) + 1;
  return { game, at };
}

export function acorns(s: TansyState, n: number) {
  s.acorns += n;
  while (s.acorns >= 100) {
    s.acorns -= 100;
    s.lives = Math.min(99, s.lives + 1);
  }
}
export function stow(s: TansyState, item: ItemId) {
  s.bag ??= [];
  if (s.bag.length >= BAG) return false;
  s.bag.push(item);
  return true;
}

// What a visitor's game pays: 0 nothing, 1 acorns, 2 a thing for the bag, 3 that and a life.
export function reward(s: TansyState, grade: number): string {
  s.visitor = null;
  if (grade <= 0) return 'No prize this time. Nothing is lost.';
  if (grade === 1) {
    acorns(s, 20);
    return '20 acorns.';
  }
  const item = ITEMS[((s.visits ?? 0) * 3 + (s.clears ?? 0)) % ITEMS.length];
  const kept = stow(s, item);
  if (!kept) acorns(s, 30);
  if (grade >= 3) s.lives = Math.min(99, s.lives + 1);
  return `${kept ? `Into the bag: ${items[item].name}` : 'The bag is full, so 30 acorns'}${grade >= 3 ? ', and an extra life' : ''}.`;
}

// Uses the thing in a slot, from the map. False, and nothing spent, if it would do nothing.
export function useItem(s: TansyState, slot: number): boolean {
  const item = s.bag?.[slot];
  if (!item || (s.run && !s.run.checkpoint)) return false;
  if (item === 'honeycake') {
    if (s.power !== 'small') return false;
    s.power = 'big';
  } else if (item === 'ember' || item === 'samara') {
    const power = item === 'ember' ? 'ember' : 'glide';
    if (s.power === power) return false;
    s.power = power;
  } else if (item === 'bubble') {
    if (s.shield) return false;
    s.shield = true;
  } else {
    if (s.visitor?.at === s.at || placeOf(s.at).kind === 'quay') return false;
    s.visitor = call(s, s.at);
  }
  s.bag!.splice(slot, 1);
  return true;
}

// Out of lives or back to the map, a mailbox reached keeps the run.
export function lose(s: TansyState) {
  s.lives = Math.max(0, s.lives - 1);
  s.power = 'small';
  s.shield = false;
  if (s.run) s.falls = { level: s.run.level, n: fallsIn(s, s.run.level) + 1 };
  if (!s.lives && !s.run?.checkpoint) s.run = null;
}
export function carryOn(s: TansyState) {
  s.lives = LIVES;
  s.acorns = 0;
}

// Shortest walk along open roads; empty when there is no way.
export function route(s: TansyState, from: string, to: string): string[] {
  if (!unlocked(s, to)) return [];
  const queue = [[from]];
  const seen = new Set([from]);
  while (queue.length) {
    const path = queue.shift()!;
    const last = path[path.length - 1];
    if (last === to) return path.slice(1);
    for (const [a, b] of roads) {
      const next = a === last ? b : b === last ? a : '';
      if (!next || seen.has(next) || !unlocked(s, next)) continue;
      seen.add(next);
      queue.push([...path, next]);
    }
  }
  return [];
}
