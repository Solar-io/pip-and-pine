// The road, the careers and the houses, as TABLES.md sets them out. A space's index is its number there.
import type { Career, House, Piece, Road, Season, Space } from './types';

export const PIECES: readonly Piece[] = ['fox', 'hedgehog', 'owl', 'frog', 'rabbit', 'badger'];
export const RIVALS = ['Marlowe', 'Piper', 'Finch'] as const;
export const LOG_SIZE = 40;

export const START_CASH = 20_000, NOTE = 10_000, NOTE_DUE = 12_000, TUITION = 80_000, NIGHT = 70_000;
export const GIFT = 1_000, CHILD_VALUE = 30_000, MAX_CHILDREN = 4, RETIRE = [50_000, 30_000, 20_000, 0];
export const KEEPSAKES = [10_000, 20_000, 30_000, 40_000, 50_000];

// The first six need no degree. fee spaces name a career by its number here.
export const CAREERS: Career[] = [
  { name: 'Baker', school: false, pay: 50_000, raise: 10_000 },
  { name: 'Beekeeper', school: false, pay: 40_000, raise: 20_000 },
  { name: 'Carpenter', school: false, pay: 60_000, raise: 10_000 },
  { name: 'Mail carrier', school: false, pay: 60_000, raise: 0 },
  { name: 'Fiddler', school: false, pay: 30_000, raise: 30_000 },
  { name: 'Shopkeeper', school: false, pay: 50_000, raise: 20_000 },
  { name: 'Teacher', school: true, pay: 60_000, raise: 20_000 },
  { name: 'Vet', school: true, pay: 70_000, raise: 10_000 },
  { name: 'Doctor', school: true, pay: 80_000, raise: 10_000 },
  { name: 'Engineer', school: true, pay: 70_000, raise: 20_000 },
  { name: 'Judge', school: true, pay: 90_000, raise: 0 },
  { name: 'Stargazer', school: true, pay: 50_000, raise: 30_000 },
];
export const HOUSES: House[] = [
  { name: 'Tent by the Creek', price: 20_000, low: 10_000, high: 50_000 },
  { name: 'Old Railway Car', price: 60_000, low: 50_000, high: 100_000 },
  { name: 'Houseboat', price: 80_000, low: 50_000, high: 150_000 },
  { name: 'Thatched Cottage', price: 120_000, low: 110_000, high: 170_000 },
  { name: 'Treehouse', price: 140_000, low: 80_000, high: 260_000 },
  { name: 'Windmill', price: 180_000, low: 160_000, high: 260_000 },
  { name: 'Brick Farmhouse', price: 220_000, low: 220_000, high: 290_000 },
  { name: 'Hilltop Manor', price: 300_000, low: 240_000, high: 460_000 },
];
type Rest = Omit<Space, 'kind' | 'label' | 'season' | 'next'>;
type Row = [kind: Space['kind'], label: string, rest?: Rest];
const K = 1000;
const spring: Row[] = [
  ['stop', 'Orchard Gate: college or work?', { stop: 'road' }],
  // 1-11 College Hill
  ['gain', 'You win a scholarship', { amount: 20 * K }],
  ['keepsake', 'You meet your best friend'],
  ['pay', 'Textbooks', { amount: 10 * K }],
  ['card', 'Mailbox'],
  ['gain', 'Summer job at the cider press', { amount: 20 * K }],
  ['pay', 'Your room floods', { amount: 10 * K }],
  ['keepsake', 'You join the marching band'],
  ['card', 'Mailbox'],
  ['pay', 'A very late library book', { amount: 10 * K }],
  ['gain', 'Your robot wins the science fair', { amount: 20 * K }],
  ['stop', 'Graduation', { stop: 'graduation' }],
  // 12-21 Market Road
  ['gain', 'First-week bonus', { amount: 10 * K }],
  ['payday', 'Payday'],
  ['card', 'Mailbox'],
  ['pay', 'Work boots', { amount: 10 * K }],
  ['payday', 'Payday'],
  ['keepsake', 'You paint your first wagon'],
  ['payday', 'Payday'],
  ['raise', 'You open the shop early'],
  ['pay', 'You drop the cash box in the river', { amount: 10 * K }],
  ['payday', 'Payday'],
];
const summer: Row[] = [
  ['payday', 'Payday'], // 22
  ['fee', 'You order a cake', { amount: 10 * K, career: 0 }],
  ['card', 'Mailbox'],
  ['keepsake', 'You swim in the lake at midnight'],
  ['fee', 'Your wagon gets a ticket', { amount: 20 * K, career: 10 }],
  ['gain', 'You sell your old bicycle', { amount: 10 * K }],
  ['payday', 'Payday'],
  ['fee', 'You need a band for the dance', { amount: 10 * K, career: 4 }],
  ['card', 'Mailbox'],
  ['stop', 'Wedding', { stop: 'wedding' }], // 31
  ['keepsake', 'Honeymoon by the sea'],
  ['fee', 'You mail 200 thank-you notes', { amount: 10 * K, career: 3 }],
  ['payday', 'Payday'],
  ['baby', 'A baby!', { babies: 1 }],
  ['card', 'Mailbox'],
  ['raise', 'You fix the big machine'],
  ['fee', 'The dog eats a sock', { amount: 20 * K, career: 7 }],
  ['payday', 'Payday'],
  ['keepsake', 'First picnic as a family'],
  ['card', 'Mailbox'],
  ['stop', 'House hunting', { stop: 'house' }], // 42
  ['fee', 'Shelves for every wall', { amount: 20 * K, career: 2 }],
  ['baby', 'A baby!', { babies: 1 }],
  ['payday', 'Payday'],
  ['tax', 'Taxes due'],
  ['card', 'Mailbox'],
  ['baby', 'Twins!', { babies: 2 }],
  ['gain', 'Bumper crop of peaches', { amount: 30 * K }],
];
const autumn: Row[] = [
  ['stop', 'Signpost: family or night school?', { stop: 'road' }], // 50
  // 51-59 Family Lane
  ['baby', 'A baby!', { babies: 1 }],
  ['keepsake', 'You build a treehouse together'],
  ['gain', 'Prize for best scarecrow', { amount: 30 * K }],
  ['baby', 'Twins!', { babies: 2 }],
  ['payday', 'Payday'],
  ['keepsake', 'The school play'],
  ['payday', 'Payday'],
  ['baby', 'A baby!', { babies: 1 }],
  ['keepsake', 'Camping in the rain'],
  // 60-68 Night School
  ['pay', 'Lamp oil and notebooks', { amount: 10 * K }],
  ['gain', 'Top of the class', { amount: 20 * K }],
  ['card', 'Mailbox'],
  ['pay', 'You sleep through the exam', { amount: 10 * K }],
  ['payday', 'Payday'],
  ['keepsake', 'You finish what you started'],
  ['gain', 'You tutor the mayor', { amount: 20 * K }],
  ['card', 'Mailbox'],
  ['gain', 'Your invention sells', { amount: 20 * K }],
  // 69
  ['payday', 'Payday'],
  ['fee', 'Piano lessons', { amount: 10 * K, career: 6 }],
  ['card', 'Mailbox'],
  ['fee', 'A bridge to your island', { amount: 20 * K, career: 9 }],
  ['keepsake', 'Leaf fights in the yard'],
  ['payday', 'Payday'],
  ['tax', 'Taxes due'],
  ['card', 'Mailbox'],
  ['fee', 'Honey for the whole winter', { amount: 10 * K, career: 1 }],
  ['raise', 'You are named best in the valley'],
  ['payday', 'Payday'],
  ['gain', 'You win the pie auction', { amount: 30 * K }],
  ['fee', 'You break an arm in the corn maze', { amount: 20 * K, career: 8 }],
  ['card', 'Mailbox'],
  ['keepsake', 'The family reunion'],
  ['payday', 'Payday'],
];
const winter: Row[] = [
  ['stop', 'Signpost: meadow or ridge?', { stop: 'road' }], // 85
  // 86-92 Meadow Road
  ['gain', 'You sell knitted hats', { amount: 20 * K }],
  ['keepsake', 'Skating on the pond'],
  ['gain', 'A quiet, tidy winter', { amount: 20 * K }],
  ['payday', 'Payday'],
  ['card', 'Mailbox'],
  ['gain', 'You find a buyer for the old barn', { amount: 30 * K }],
  ['keepsake', 'Cocoa with the neighbors'],
  // 93-99 Ridge Road
  ['gain', 'You strike silver', { amount: 120 * K }],
  ['pay', 'An avalanche takes the wagon', { amount: 60 * K }],
  ['card', 'Mailbox'],
  ['payday', 'Payday'],
  ['pay', 'A bear eats everything', { amount: 50 * K }],
  ['gain', 'You rescue a lost prince', { amount: 150 * K }],
  ['pay', 'You wager against the wind', { amount: 40 * K }],
  // 100
  ['payday', 'Payday'],
  ['fee', 'You name a star', { amount: 10 * K, career: 11 }],
  ['card', 'Mailbox'],
  ['keepsake', 'Grandchildren in the snow'],
  ['fee', 'Presents for everyone', { amount: 20 * K, career: 5 }],
  ['gain', 'Your memoirs sell', { amount: 40 * K }],
  ['card', 'Mailbox'],
  ['payday', 'Payday'],
  ['keepsake', 'The whole town waves'],
  ['stop', 'Retirement', { stop: 'retire' }], // 109
];
export const ROADS: Road[] = [
  { name: 'College Hill', note: 'Costs $80,000. Better-paid careers.', from: 0, to: 1, cost: TUITION, deal: null },
  { name: 'Market Road', note: 'Pick a career and start earning now.', from: 0, to: 12, cost: 0, deal: { school: false, count: 3 } },
  { name: 'Family Lane', note: 'Children and keepsakes.', from: 50, to: 51, cost: 0, deal: null },
  { name: 'Night School', note: 'Costs $70,000. A new career, or a raise in yours.', from: 50, to: 60, cost: NIGHT, deal: { school: true, count: 2 } },
  { name: 'Meadow Road', note: 'Safe. Small gains, no losses.', from: 85, to: 86, cost: 0, deal: null },
  { name: 'Ridge Road', note: 'Risky. Big gains and big losses.', from: 85, to: 93, cost: 0, deal: null },
];
const JOIN: Record<number, number[]> = { 0: [1, 12], 11: [22], 50: [51, 60], 59: [69], 85: [86, 93], 92: [100], 109: [] };
const season = (rows: Row[], s: Season) => rows.map(([kind, label, rest]) => ({ kind, label, season: s, ...rest }));
export const SPACES: Space[] = [
  ...season(spring, 'spring'), ...season(summer, 'summer'), ...season(autumn, 'autumn'), ...season(winter, 'winter'),
].map((s, i) => ({ ...s, next: JOIN[i] ?? [i + 1] }));
