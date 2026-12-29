// Five Passes · JSON-only simulation. All timers use seconds, all points field units.
export type Point = readonly [number, number];
export const WIDTH = 880,
  HEIGHT = 490;
export const difficulties = ['Easy', 'Normal', 'Hard'] as const;
export type Difficulty = (typeof difficulties)[number];
export const kinds = ['Archer', 'Frost', 'Ember'] as const;
export type Kind = (typeof kinds)[number];
export const priorities = ['First', 'Strong', 'Last'] as const;
export type Priority = (typeof priorities)[number];
export type Branch = 0 | 1;
export const tools = {
  Archer: {
    cost: 50,
    range: 146,
    upgrade: 85,
    paths: [
      ['Needle', 'Pierces armor'],
      ['Flock', 'Hits three foes'],
    ],
  },
  Frost: {
    cost: 65,
    range: 123,
    upgrade: 90,
    paths: [
      ['Glacier', 'Slows a cluster'],
      ['Rime', 'Marks for extra damage'],
    ],
  },
  Ember: {
    cost: 90,
    range: 139,
    upgrade: 105,
    paths: [
      ['Kiln', 'Melts armor'],
      ['Cinder', 'Wider blast'],
    ],
  },
} as const;
export const maxLevel = 4;
/** What one tower does at one level. `price` buys that level. */
export type Rank = {
  price: number;
  damage: number;
  range: number;
  cool: number;
  targets?: number;
  splash?: number;
};
const rank = (price: number, damage: number, range: number, cool: number, extra: Partial<Rank> = {}): Rank => ({
  price,
  damage,
  range,
  cool,
  ...extra,
});
// Level 1 is the plain tower; each branch then runs through levels 2, 3 and 4.
export const ranks: Record<Kind, { base: Rank; paths: [Rank[], Rank[]] }> = {
  Archer: {
    base: rank(50, 12, 146, 0.48, { targets: 1 }),
    paths: [
      [
        rank(85, 25, 146, 0.48, { targets: 1 }),
        rank(90, 35, 160, 0.48, { targets: 1 }),
        rank(135, 48, 174, 0.44, { targets: 1 }),
      ],
      [
        rank(85, 12, 146, 0.48, { targets: 3 }),
        rank(90, 17, 158, 0.48, { targets: 3 }),
        rank(135, 21, 170, 0.46, { targets: 4 }),
      ],
    ],
  },
  Frost: {
    base: rank(65, 9, 123, 0.85),
    paths: [
      [
        rank(90, 17, 123, 0.85, { splash: 75 }),
        rank(100, 24, 136, 0.85, { splash: 90 }),
        rank(145, 33, 149, 0.8, { splash: 105 }),
      ],
      [
        rank(90, 17, 123, 0.85, { targets: 1 }),
        rank(100, 30, 137, 0.82, { targets: 1 }),
        rank(145, 40, 151, 0.8, { targets: 2 }),
      ],
    ],
  },
  Ember: {
    base: rank(90, 29, 139, 1.3, { splash: 53 }),
    paths: [
      [
        rank(105, 55, 139, 1.3, { splash: 53 }),
        rank(115, 76, 150, 1.25, { splash: 60 }),
        rank(165, 102, 162, 1.15, { splash: 68 }),
      ],
      [
        rank(105, 38, 139, 1.3, { splash: 90 }),
        rank(115, 52, 150, 1.3, { splash: 102 }),
        rank(165, 70, 162, 1.2, { splash: 115 }),
      ],
    ],
  },
};
export const towerLevel = (t: Tower) => (t.branch === null ? 1 : (t.level ?? 2));
export const towerRank = (t: Tower, level = towerLevel(t)): Rank =>
  level === 1 ? ranks[t.kind].base : ranks[t.kind].paths[t.branch ?? 0][level - 2];
/** All the gold put into a tower; selling returns a share of it. */
export function invested(t: Tower) {
  let total = ranks[t.kind].base.price;
  for (let level = 2; level <= towerLevel(t); level++) total += towerRank(t, level).price;
  return total;
}
export const refund = (t: Tower) => Math.floor(invested(t) * 0.7);

// The ranger guards the circle around its post: it runs out to raiders there,
// holds a few of them in place and shoots, then walks back.
export const guardRadius = 125;
export const contactRadius = 28;
export const ranger = (level: number) => ({
  damage: 26 + 8 * level,
  health: 100 + 20 * (level - 1),
  range: 76 + 5 * (level - 1),
  holds: 3 + Math.floor((level - 1) / 2),
});
export const powers = ['Flare', 'Squall', 'Briar'] as const;
export type Power = (typeof powers)[number];
export const spells = {
  Flare: { radius: 90, cooldown: 15, effect: 'Burn through armor' },
  Squall: { radius: 105, cooldown: 18, effect: 'Blow enemies back' },
  Briar: { radius: 85, cooldown: 13, effect: 'Root a crowd' },
} as const;
export const blockCooldown = 11;
export const foes = ['Scout', 'Runner', 'Guard', 'Ram', 'Warden', 'Crown'] as const;
export type Foe = (typeof foes)[number];
export type Road = { route: number; distance: number };
export type Field = {
  name: string;
  brief: string;
  routes: Point[][];
  sites: Point[];
  hazard: { center: Point; radius: number; effect: string };
};
/** `level` is stored only for 3 and 4, so saves made before them still load. */
export type Tower = { kind: Kind; branch: Branch | null; priority: Priority; cool: number; level?: 3 | 4 };
export type Enemy = Road & {
  id: number;
  kind: Foe;
  hp: number;
  maxHp: number;
  armor: number;
  speed: number;
  slow: number;
  mark: number;
  root: number;
};
export type Hero = {
  at: Point;
  to: Point;
  level: number;
  xp: number;
  hp: number;
  maxHp: number;
  cool: number;
  revive: number;
};
export type Block = { at: Point; life: number; hp: number };
export type Effect = {
  kind: Kind | Power | 'Hero' | 'Hit' | 'Leak' | 'Block';
  from: Point;
  to: Point;
  life: number;
};
export type Battle = {
  map: number;
  difficulty: Difficulty;
  wave: number;
  live: boolean;
  result: 'won' | 'lost' | null;
  crownEscaped?: true;
  elapsed: number;
  gold: number;
  lives: number;
  maxLives: number;
  kills: number;
  towers: (Tower | null)[];
  enemies: Enemy[];
  hero: Hero;
  blocks: Block[];
  cooldown: Record<Power | 'Block', number>;
  effects: Effect[];
  spawn: number;
  next: number;
  serial: number;
};
export type Aim = 'Hero' | 'Block' | Power;
export type Overlay = { site?: number; aim?: Aim; cursor?: Point; levelUp?: boolean };
export type Command =
  | { type: 'build'; site: number; kind: Kind }
  | { type: 'upgrade'; site: number; branch: Branch }
  | { type: 'target'; site: number; priority: Priority }
  | { type: 'sell'; site: number }
  | { type: 'move' | 'block'; at: Point }
  | { type: 'cast'; power: Power; at: Point }
  | { type: 'launch' };
export type Best = { stars: number; lives: number };
export type Campaign = {
  version: 2;
  screen: 'atlas' | 'battle' | 'debrief';
  map: number;
  difficulty: Difficulty;
  records: Partial<Record<Difficulty, Best>>[];
  battle: Battle | null;
};
