import type { Cabinet } from './contract';
import { glow } from './action/glow';
import { patrol as star } from './patrol';
import { reef } from './action/reef';
import { fuse } from './action/fuse';
import { brook } from './action/brook';

export const action: Cabinet[] = [glow, star, reef, fuse, brook];
