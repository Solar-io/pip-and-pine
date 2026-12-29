import type { Game } from '../contract';
import { pebble } from './pebble';
import { drawDash } from './table';

import { pebbleDash } from '../pebble/game';
import { switchbackPost } from '../post/game';

export const originalRelays: Game[] = [
  { ...pebble, render: drawDash },
];

export const relays: Game[] = [
  pebbleDash,
  switchbackPost,
];
