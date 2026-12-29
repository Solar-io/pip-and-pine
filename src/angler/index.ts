// Tall Water on the arcade shelf: the sea from model.ts, its pictures and its shop.
import type { Cabinet } from '../contract';
import { depart, easing, initial, refit, resize, restart, result, status, tick, valid } from './model';
import { paintAngler } from './paint';
import { anglerShop } from './shop';
import type { Angler } from './types';
import { news, trophyWall } from './wall';

export const angler: Cabinet<Angler> = {
  id: 'angler',
  name: 'Tall Water',
  minutes: '2–9 min',
  modes: ['solo'],
  width: 500,
  height: 720,
  controls: { left: 'Left', right: 'Right', down: 'Lower', up: 'Reel', a: 'Reel in' },
  blurb: 'Row out, drop a hook and bring the big ones up.',
  pitch:
    'The whole lake is in view, from your boat to the bed. Six trips before dark: fill the creel, fit out your tackle and go after Old Tom.',
  rules: [
    'Drag sideways anywhere to move the boat. Drag down to pay out line and up to raise the hook, or hold a still finger to reel in. On a keyboard use left and right for the boat, down to lower, and up or Space to reel.',
    'A fish only pays once you bring it up to the boat. Your line reaches right to the bed, and deeper fish are worth more.',
    'Drop the hook in front of a fish: it takes only what is ahead of its nose. Minnows and perch travel in schools. Perch like a hook held still, darters flee a quick one, lanternfish strike a rising one and koi want patience. Landing a fish spooks the water under the boat for a while, so row on.',
    'Small fish come straight up. A pike runs sideways: follow it with the boat, or it snaps the line or gets away. A koi dives and takes line back: stop reeling until it tires. A lanternfish goes rigid and then bolts: let go when it stiffens. Old Tom does all three. Reeling against a dive or a bolt breaks the line.',
    'A minnow, perch or darter left down on the hook is live bait. A pike, koi or Old Tom may take it instead, and Old Tom takes nothing else.',
    'Sharks take a hooked fish and the hook with it, so move the boat or be quick. Crabs and snags on the bed cost a hook. Boots and cans slow the reel, and a jelly stings the fish loose.',
    'Repeats of one kind in a trip sell for less: 100, 70, 45, then 30 percent, and from the third trip on 15 and then 5. Vary the catch.',
    'Every fish is weighed as it comes aboard, and the heaviest of each kind hangs on your trophy wall. A gold star marks a big one that would beat your record. The wall opens from any screen where the game is at rest, and it stays when you start a new game.',
    'Meet the coin goal before dark to clear a trip, then spend your coins. Miss the goal and the voyage is over. Lose your last hook and the trip ends at once, safe only if the goal is already met. The goals climb steeply from the third trip. Lose there and your next voyages ask for a little less, until you win one. Every coin you land counts toward your best score.',
  ],
  hint: '← → Boat · ↓ Lower · ↑ or Space Reel',
  initial: () => initial(),
  restart,
  renew: 'This voyage ends here. Your trophy wall and best score stay.',
  // Runs whenever the game is at rest: before a start, on pause, at the quay and at the end.
  setup(panel, s, changed) {
    refit(s);
    if (s.phase === 'shop') anglerShop(panel, s, changed);
    if (s.phase === 'won' || s.phase === 'lost') {
      const told = [news(s), easing(s) > s.mercy && 'The next voyage’s goals will be a little lower'].filter(Boolean);
      const line = document.createElement('p');
      line.className = 'tw-told';
      line.textContent = told.join('\n');
      if (told.length) panel.append(line);
    }
    panel.append(...trophyWall(s));
  },
  pitStop: (s) => s.phase === 'shop',
  next: 'Next trip',
  depart,
  resize,
  valid,
  result,
  tick,
  paint: (c, s, bleed) => paintAngler(c, s, bleed),
  status,
};
