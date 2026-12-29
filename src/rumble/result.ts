import type { Body, Event } from './career';

export const FIELD_PLACES = 6;
export interface Result {
  place: number;
  prize: number;
  crowd: number;
  record: boolean; // a better place than before
  opened: Event[];
  unlocked: Body | null;
  crowned: boolean; // the last boss, for the first time
}
