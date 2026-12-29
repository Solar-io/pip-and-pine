import type { Mission, Run } from './model';

export type Kind = 'hero' | 'wake' | 'gear';
// `least` is the lowest price the item was ever sold at, where it has since gone up.
export interface Item { id: string; kind: Kind; name: string; note: string; price: number; least?: number }
export const items: Item[] = [
  { id: 'bramble', kind: 'hero', name: 'Bramble', note: 'A hedgehog courier', price: 700, least: 80 },
  { id: 'nettle', kind: 'hero', name: 'Nettle', note: 'An otter courier', price: 1600, least: 160 },
  { id: 'clover', kind: 'hero', name: 'Clover', note: 'A long-eared hare courier', price: 3000 },
  { id: 'burdock', kind: 'hero', name: 'Burdock', note: 'A striped badger courier', price: 4500 },
  { id: 'thistle', kind: 'hero', name: 'Thistle', note: 'A tree frog courier', price: 6000 },
  { id: 'fireflies', kind: 'wake', name: 'Fireflies', note: 'A trail of little lights', price: 15 },
  { id: 'petals', kind: 'wake', name: 'Petals', note: 'A trail of blossom', price: 250, least: 70 },
  { id: 'leaves', kind: 'wake', name: 'Autumn leaves', note: 'A trail of red and gold', price: 600 },
  { id: 'bubbles', kind: 'wake', name: 'Bubbles', note: 'A trail of river bubbles', price: 1200 },
  { id: 'notes', kind: 'wake', name: 'Tunes', note: 'A trail of music', price: 2200 },
  { id: 'stars', kind: 'wake', name: 'Stardust', note: 'A trail of falling stars', price: 3800 },
  { id: 'magnet', kind: 'gear', name: 'Ember magnet', note: 'Gathers embers from the next lane, every run', price: 1200, least: 150 },
  { id: 'plate', kind: 'gear', name: 'Sturdy shield', note: 'Grove shields take two hits', price: 2500, least: 220 },
  { id: 'start', kind: 'gear', name: 'Head start', note: 'Begin one run at 500 m', price: 80, least: 45 },
];
export const defaults = { hero: 'pip', wake: 'none' } as const;
export const MAX_BOOSTS = 9;
const paid = (id: string) => {
  const item = items.find((i) => i.id === id)!;
  return item.least ?? item.price;
};

/** What the player's belongings must have cost, at the least. */
export const spent = (s: Run) => s.owned.reduce((sum, id) => sum + paid(id), s.boosts * paid('start'));
export const owns = (s: Run, id: string) => s.owned.includes(id);

// The shop is open before the first step and after a crash, never in the middle of a run.
export const fresh = (s: Run) => !s.crash && s.distance === s.from;
export const shopping = (s: Run) => !!s.crash || fresh(s);

export function buy(s: Run, id: string): boolean {
  const item = items.find((i) => i.id === id);
  if (!item || !shopping(s) || s.bank < item.price) return false;
  if (id === 'start') {
    if (s.boosts >= MAX_BOOSTS) return false;
    s.boosts++;
  } else {
    if (owns(s, id)) return false;
    s.owned = items.map((i) => i.id).filter((i) => i === id || owns(s, i));
  }
  s.bank -= item.price;
  if (item.kind !== 'gear') s[item.kind] = id;
  return true;
}

export function equip(s: Run, kind: 'hero' | 'wake', id: string): boolean {
  if (!shopping(s) || (id !== defaults[kind] && !(owns(s, id) && items.some((i) => i.id === id && i.kind === kind))))
    return false;
  s[kind] = id;
  return true;
}

export type Deed = 'jump' | 'slide' | 'around' | 'ember' | 'ridge' | 'metre' | 'fork' | 'grove' | 'place';
const list: { deed: Deed; need: number; pay: number; text: (n: number) => string }[] = [
  { deed: 'jump', need: 8, pay: 15, text: (n) => `Jump ${n} obstacles` },
  { deed: 'slide', need: 10, pay: 20, text: (n) => `Slide under ${n} obstacles` },
  { deed: 'ember', need: 40, pay: 15, text: (n) => `Gather ${n} embers` },
  { deed: 'metre', need: 1000, pay: 20, text: (n) => `Run ${n.toLocaleString('en-US')} m` },
  { deed: 'fork', need: 4, pay: 15, text: (n) => `Pass ${n} forks` },
  { deed: 'ridge', need: 20, pay: 25, text: (n) => `Gather ${n} embers on the Ridge` },
  { deed: 'around', need: 12, pay: 20, text: (n) => `Steer around ${n} obstacles` },
  { deed: 'grove', need: 3, pay: 20, text: (n) => `Take the Grove ${n} times` },
  { deed: 'place', need: 2, pay: 25, text: (n) => `Run into ${n} new places` },
];

/** The list comes round again twice as long, then three times, and stays there. */
export function mission(n: number) {
  const base = list[n % list.length]!;
  const tier = Math.min(2, Math.floor(n / list.length)) + 1;
  return { deed: base.deed, need: base.need * tier, pay: base.pay * tier, text: base.text(base.need * tier) };
}
export const firstMissions = (): Mission[] => [{ n: 0, done: 0 }, { n: 1, done: 0 }, { n: 2, done: 0 }];

export function bank(s: Run, embers: number) {
  s.bank += embers;
  s.earned += embers;
}

/** Count a deed. A finished mission pays at once and the next one takes its place. */
export function tally(s: Run, deed: Deed, amount = 1) {
  for (const [i, m] of s.missions.entries()) {
    const goal = mission(m.n);
    if (goal.deed !== deed) continue;
    m.done += amount;
    if (m.done < goal.need) continue;
    bank(s, goal.pay);
    s.missions[i] = { n: Math.max(...s.missions.map((o) => o.n)) + 1, done: 0 };
  }
}
