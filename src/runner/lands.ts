import type { Land } from './land';
import { crumble } from './lands/crumble';
import { dusk } from './lands/dusk';
import { forest } from './lands/forest';
import { gate } from './lands/gate';
import { mine } from './lands/mine';
import { river } from './lands/river';
import { roofs } from './lands/roofs';
import type { PlaceId } from './model';

export const lands: Record<PlaceId, Land> = { forest, mine, river, roofs, dusk, crumble, gate };
