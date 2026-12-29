import type { Cabinet, Game } from './contract';
import { cove } from './tiles/cove';
import { jewels } from './tiles/jewels';
import { orchard } from './tiles/orchard';
import { stack } from './tiles/stack';

export const tiles: Game[] = [cove, jewels, orchard];
export const falling: Cabinet[] = [stack];
