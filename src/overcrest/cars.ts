import type { CarDef, CarId } from './contract';

/** The car everyone starts with. */
export const STARTER: CarId = 'redtail';

type Extra = Pick<CarDef, 'draft' | 'weight'>;
const car = (id: CarId, name: string, price: number, [speed, accel, grip, nitro]: number[], body: CarDef['body'], paint: string, trim: string, blurb: string, extra: Extra = {}): CarDef =>
  ({ id, name, blurb, price, stats: { speed, accel, grip, nitro }, body, paint, trim, ...extra });
// A car with a shape of its own (drafts.ts and drafts-two.ts); `body` is only the plain shell nearest to it.
const own = { draft: true };

// In the order the garage sells them.
const ALL: CarDef[] = [
  car('redtail', 'Redtail', 0, [3, 4, 4, 3], 'coupe', '#cf2730', '#fff3d6', 'Long bonnet, willing heart, and yours from the start.', own),
  car('sparrow', 'Sparrow', 1200, [3, 5, 5, 3], 'coupe', '#f36533', '#fff3d6', 'Light on its feet and quick off the mark.'),
  car('rooster', 'Rooster', 2000, [4, 6, 3, 4], 'muscle', '#4a2464', '#ee5f14', 'A chopped hot rod: all shove, not much grip.', own),
  car('badger', 'Badger', 2600, [4, 5, 4, 4], 'muscle', '#2f6f5b', '#ffc45e', 'Heavy shoulders. Wins shoving matches.', { weight: 1.7 }),
  car('bulwark', 'Bulwark', 3400, [4, 4, 6, 4], 'rally', '#717a7d', '#2d3436', 'Armoured, planted and very hard to push around.', { ...own, weight: 2.2 }),
  car('armadillo', 'Armadillo', 4400, [4, 5, 7, 4], 'rally', '#c98f48', '#2d3436', 'Six wheels of desert truck that hold the road.', { ...own, weight: 2 }),
  car('kestrel', 'Kestrel', 5200, [5, 6, 8, 5], 'rally', '#2b73b8', '#fff3d6', 'Glues itself to a drift.'),
  car('mastiff', 'Mastiff', 6500, [6, 9, 4, 6], 'muscle', '#96bf2c', '#c9cecd', 'Built for the drag strip: leaves the line like a shot.', own),
  car('heron', 'Heron', 7800, [7, 6, 7, 5], 'coupe', '#17503f', '#fff3d6', 'A grand tourer, smooth and sure all day.', own),
  car('lynx', 'Lynx', 9000, [8, 6, 6, 6], 'wedge', '#e9b824', '#1c2f33', 'A low wedge with a long stride.'),
  car('hammerhead', 'Hammerhead', 10500, [8, 7, 5, 7], 'muscle', '#0fa39c', '#ffc928', 'An oval stock car that likes to lean on people.', { ...own, weight: 1.4 }),
  car('peregrine', 'Peregrine', 12500, [8, 7, 7, 7], 'wedge', '#ea5d12', '#1c2f33', 'Engine in the middle, everything where it should be.', own),
  car('comet', 'Comet', 16000, [9, 9, 8, 9], 'hyper', '#8b3f9e', '#7ef0e0', 'Everything, all at once.'),
  car('hawkmoth', 'Hawkmoth', 18000, [9, 8, 7, 10], 'wedge', '#4b5257', '#ff6a13', 'Folded metal wrapped round the biggest nitro going.', own),
  car('cardinal', 'Cardinal', 20000, [10, 8, 8, 8], 'hyper', '#c40d0c', '#d8dcda', 'A hypercar that simply keeps pulling.', own),
  car('starling', 'Starling', 23000, [9, 10, 9, 8], 'hyper', '#331550', '#e0a83c', 'An open hyper roadster that jumps at every touch.', own),
  car('nightjar', 'Nightjar', 26000, [10, 9, 10, 9], 'hyper', '#ffa80f', '#ff5a45', 'An endurance racer, stuck to the road at any pace.', own),
  car('dragonfly', 'Dragonfly', 30000, [10, 10, 10, 10], 'hyper', '#2b45dc', '#fff6e2', 'Open wheels and nothing to spare. The dream.', own),
];
export const CARS = Object.fromEntries(ALL.map((c) => [c.id, c])) as Record<CarId, CarDef>;
export const CAR_IDS = ALL.map((c) => c.id);
/** The name of the shape a car is drawn as. */
export const shapeOf = (c: CarDef): string => (c.draft ? c.id : c.body);
