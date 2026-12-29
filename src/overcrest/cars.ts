import type { CarDef, CarId } from './contract';

export const CARS: Record<CarId, CarDef> = {
  sparrow: { id: 'sparrow', name: 'Sparrow', blurb: 'Light, willing and yours from the start.', price: 0, stats: { speed: 3, accel: 4, grip: 4, nitro: 3 }, body: 'coupe', paint: '#f36533', trim: '#fff3d6' },
  badger: { id: 'badger', name: 'Badger', blurb: 'Heavy shoulders. Wins every shoving match.', price: 2600, stats: { speed: 4, accel: 5, grip: 4, nitro: 4 }, body: 'muscle', paint: '#2f6f5b', trim: '#ffc45e' },
  kestrel: { id: 'kestrel', name: 'Kestrel', blurb: 'Glues itself to a drift.', price: 5200, stats: { speed: 5, accel: 6, grip: 8, nitro: 5 }, body: 'rally', paint: '#2b73b8', trim: '#fff3d6' },
  lynx: { id: 'lynx', name: 'Lynx', blurb: 'A low wedge with a long stride.', price: 9000, stats: { speed: 8, accel: 6, grip: 6, nitro: 6 }, body: 'wedge', paint: '#e9b824', trim: '#1c2f33' },
  comet: { id: 'comet', name: 'Comet', blurb: 'Everything, all at once.', price: 16000, stats: { speed: 9, accel: 9, grip: 8, nitro: 9 }, body: 'hyper', paint: '#8b3f9e', trim: '#7ef0e0' },
};
export const CAR_IDS = Object.keys(CARS) as CarId[];
