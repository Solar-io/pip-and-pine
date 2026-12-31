// The shape of any car by name: one of the five plain shells, or one of the cars with a shape of its own.
import type { Body } from './bodies';
import { carBody } from './originals';
import type { CarDef } from '../contract';
import { DRAFTS } from './drafts';
import { DRAFTS_TWO } from './drafts-two';

const OWN = new Map([...DRAFTS, ...DRAFTS_TWO].map((d) => [d.body, d.build]));
/** Built afresh each call: whoever asks keeps it, and it goes when they let it go. */
export const model = (shape: string): Body => OWN.get(shape)?.() ?? carBody(shape as CarDef['body']);
