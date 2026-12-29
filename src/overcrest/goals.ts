// What the goal sign says during a race: the next goal not yet met this run,
// and how far along it is.
import { figure, goalText, ordinal, type EventDef } from './events';
import { met, position, type Sim } from './sim';

export interface Aim {
  stars: number; // goals met so far; in a race, by the place held now
  text: string;
  count: string; // the big figure
  unit: string; // what it counts
  share?: number; // 0..1 of the way there, when the goal is an amount
}

/** A goal in few enough words to read at speed. */
export function shortGoal(e: EventDef, stars: number) {
  const goal = e.goals[stars - 1];
  if (e.kind === 'stunt') return `Score ${figure(goal)} from air tricks`;
  return e.kind === 'takedown' && stars === 3 ? `Wreck ${goal}, don’t get wrecked` : goalText(e, stars);
}

/** The same sign for the moment a goal is met: that goal, and the figure that met it. */
export function cheer(sim: Sim, stars: number): Aim {
  const { event } = sim, goal = event.goals[stars - 1], text = shortGoal(event, stars);
  if (event.kind === 'race') return { stars, text, count: ordinal(position(sim)), unit: 'place' };
  return event.kind === 'stunt'
    ? { stars, text, count: figure(sim.score), unit: 'points', share: 1 }
    : { stars, text, count: `${goal}/${goal}`, unit: 'wrecked', share: 1 };
}

export function aim(sim: Sim): Aim {
  const { event } = sim, stars = met(sim);
  const text = stars < 3 ? shortGoal(event, stars + 1) : '';
  const goal = event.goals[Math.min(stars, 2)];
  if (event.kind === 'race')
    return stars < 3
      ? { stars, text, count: String(position(sim) - goal), unit: 'to pass' }
      : { stars, text: 'Stay in 1st place', count: '1st', unit: 'right now' };
  const have = event.kind === 'stunt' ? sim.score : sim.takedowns;
  const share = Math.min(1, have / goal);
  if (event.kind === 'stunt') return { stars, text: text || 'All 3 goals done!', count: figure(have), unit: 'points', share };
  // Once wrecked, the third star is out of reach this time: do not send anyone after it.
  if (stars === 2 && sim.crashes) return { stars, text: '2 goals done!', count: String(have), unit: 'wrecked' };
  return { stars, text: text || 'Now don’t get wrecked!', count: `${have}/${goal}`, unit: 'wrecked', share };
}
