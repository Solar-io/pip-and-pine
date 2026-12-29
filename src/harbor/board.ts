// The 40-space loop. Names and rent figures are ours.
import type { Space } from './types';

export const START_CASH = 1500;
export const SEAT_STEP = 25; // extra for each place later in the turn order
export const SALARY = 200;
export const JAIL = 10;
export const JAIL_FEE = 50;
export const HOTEL = 5;
export const AUCTION_STEP = 10;
export const LOG_SIZE = 40;
export const LAST_CALL = 5;
export const ROUNDS: Record<number, number> = { 2: 60, 3: 42, 4: 35 };
export const RIVALS = ['Marlowe', 'Piper', 'Finch'] as const;
export const PIECES = ['gull', 'crab', 'lantern', 'octopus', 'teapot', 'whale'] as const;
export const FERRY_RENT = [25, 50, 100, 200] as const;
/** The only name a set has, everywhere a player reads one: its color, in board order. */
export const GROUPS = ['green', 'pink', 'blue', 'orange', 'purple', 'yellow', 'red', 'teal'] as const;

const HOUSE_COST = [50, 50, 100, 100, 150, 150, 200, 200];
const RENTS: Record<number, number[]> = {
  60: [5, 25, 75, 200, 325, 450],
  80: [8, 35, 100, 250, 400, 550],
  100: [10, 45, 120, 300, 450, 600],
  120: [10, 50, 140, 350, 500, 650],
  140: [12, 60, 170, 450, 625, 775],
  160: [15, 70, 200, 500, 700, 875],
  180: [15, 75, 220, 550, 750, 950],
  200: [20, 85, 240, 600, 800, 1000],
  220: [20, 95, 270, 700, 875, 1050],
  240: [22, 105, 300, 750, 925, 1100],
  260: [25, 115, 330, 800, 975, 1150],
  280: [25, 125, 360, 850, 1025, 1200],
  300: [28, 135, 400, 900, 1100, 1275],
  320: [30, 150, 450, 1000, 1200, 1400],
  350: [40, 180, 500, 1100, 1300, 1500],
  400: [50, 200, 600, 1400, 1700, 2000],
};

const lot = (name: string, group: number, price: number): Space => ({
  kind: 'property',
  name,
  group,
  price,
  rents: RENTS[price],
  houseCost: HOUSE_COST[group],
});
const ferry = (name: string): Space => ({ kind: 'ferry', name, price: 200 });
const utility = (name: string): Space => ({ kind: 'utility', name, price: 150 });
const fund = (): Space => ({ kind: 'card', name: 'Harbor Fund', deck: 'fund' });
const bottle = (): Space => ({ kind: 'card', name: 'Message in a Bottle', deck: 'bottle' });

export const SPACES: readonly Space[] = [
  { kind: 'start', name: 'Start' },
  lot('Cockle Row', 0, 60),
  fund(),
  lot('Limpet Row', 0, 80),
  { kind: 'tax', name: 'Harbor Dues', price: 200 },
  ferry('North Ferry'),
  lot('Twine Street', 1, 100),
  bottle(),
  lot('Cork Street', 1, 100),
  lot('Bobbin Street', 1, 120),
  { kind: 'jail', name: 'Jail' },
  lot('Herring Lane', 2, 140),
  utility('Lighthouse'),
  lot('Kipper Lane', 2, 140),
  lot('Oyster Lane', 2, 160),
  ferry('East Ferry'),
  lot('Keel Road', 3, 180),
  fund(),
  lot('Mast Road', 3, 180),
  lot('Rudder Road', 3, 200),
  { kind: 'rest', name: 'Free Mooring' },
  lot('Bell Street', 4, 220),
  bottle(),
  lot('Clock Street', 4, 220),
  lot('Candle Street', 4, 240),
  ferry('South Ferry'),
  lot('Wick Walk', 5, 260),
  lot('Ember Walk', 5, 260),
  utility('Ice House'),
  lot('Beacon Walk', 5, 280),
  { kind: 'gotojail', name: 'Go to Jail' },
  lot('Cedar Rise', 6, 300),
  lot('Larch Rise', 6, 300),
  fund(),
  lot('Juniper Rise', 6, 320),
  ferry('West Ferry'),
  bottle(),
  lot('Compass Court', 7, 350),
  { kind: 'tax', name: 'Lamp Tax', price: 100 },
  lot('Anchor Court', 7, 400),
];

const where = (test: (s: Space) => boolean) => SPACES.map((s, i) => (test(s) ? i : -1)).filter((i) => i >= 0);
export const SETS: readonly (readonly number[])[] = GROUPS.map((_, g) => where((s) => s.group === g));
export const FERRIES: readonly number[] = where((s) => s.kind === 'ferry');
export const UTILITIES: readonly number[] = where((s) => s.kind === 'utility');
export const OWNABLE: readonly number[] = where(
  (s) => s.kind === 'property' || s.kind === 'ferry' || s.kind === 'utility',
);
