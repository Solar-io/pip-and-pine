import type { Cabinet } from '../contract';
import { star as classic } from '../action/star';
import { fields } from '../action/kit';
import { battle, validFlight } from './combat';
import { advanceRoute, begin, missions, steer, validRoute } from './route';
import { H, W, levels, worlds, type Patrol } from './model';
import { around, render } from './ink';
import { still } from '../action/arcade-ink';

type Save = Patrol | ReturnType<typeof classic.initial>;
export function campaign(s: unknown): s is Patrol {
  return (s as Partial<Patrol> | null)?.patrol === 1;
}
export const atDock = (s: Patrol) => s.phase === 'down' || s.phase === 'dock';
const shape = Object.keys(begin()).join(' ');
const reviewShape = shape.split(' ').filter(k => k !== 'power' && k !== 'volley').join(' ');

// Keep unfinished classic rounds on their own clock, controls and art. Only a fresh
// game starts Lantern Run. The catalogue spreads restart into the shelf Game.
export const patrol: Cabinet<Save> & { restart(s: Save): Patrol } = {
  id: 'star', name: 'Star Patrol', modes: ['solo'], width: W, height: H,
  minutes: 'Full match', blurb: 'Chase the beetle fleet across ten worlds.',
  pitch: 'Fly through ten worlds and bring down their crowned beetles. Tune your ship after each victory for a wider volley, sharper fire or a safer flight.',
  controls: { left: 'Left', right: 'Right', up: 'Up', down: 'Down', a: 'Overdrive', b: 'Pulse' },
  hint: 'Arrows / WASD to fly · Space: Overdrive · X: Pulse',
  rules: [
    'Choose Scout, Pilot or Ace before launch. Survive each crossing, then bring down its crown. Your ship fires ahead on its own. Drag anywhere to steer in two directions, or use arrows or WASD. Slide your finger off and start again to change your grip.',
    'By touch, tap Overdrive or Pulse; any second thumb fires the nearer one while you fly. Use Overdrive (Space) for a burst of fire. It recharges in 12 seconds. Save it until Surge ends. Hitting enemies lights up Pulse (X): clear incoming seeds, shield your ship for 0.75s in flight or 1.5s in a duel and expose a guarded crown. Or destroy its guards first.',
    'Fly through gate gaps and leave striped lanes. Rocks stop your bolts and enemy seeds. Hide behind one or crack it with four hits. Dodge the rock itself. Red mines drift, stop, then blast the marked circle after one second.',
    'Catch winged badges with the cockpit. Gold lightning gives Surge (rapid fire, 6 seconds). The blue shield gives Aegis (invincible, 5 seconds). The next badge replaces it. Both end at the crown. Green crosses repair one point. Catch the lead purple kite for two Pulse hits.',
    'A crown marks its target before attacking. Move after it locks on. Line up your center shot: angled fire glances off the crown. While the cockpit flashes in flight or the crown is open, gun hits cannot charge Pulse.',
    'Fork fires two flank shots every fifth, third or second volley. Each Lance rank cuts one frame per three volleys. Coil lowers Pulse from eight hits by one per rank. Shell adds one hull point.',
    'Choose a permanent upgrade after each of the first nine crowns. Upgrade one system up to three times. Your ship is repaired for every mission. If grounded, retry the checkpoint or fly the mission again without losing earlier upgrades.',
    'Pause with P or Escape. Your position, upgrades and best scores save on this device. New game starts the route over and keeps your records. Finish all ten crowns for victory.',
  ],
  initial: () => begin(),
  restart: s => campaign(s) ? begin(s.level, s) : begin(),
  valid(value) {
    if (!campaign(value)) return classic.valid(value);
    return (fields(value, shape) || fields(value, reviewShape)) && validRoute(value) && validFlight(value);
  },
  result(s) {
    if (!campaign(s)) return classic.result(s);
    return s.phase === 'won' ? `Clear skies! ${levels[s.level]} · ${s.score} points` : null;
  },
  status(s) {
    if (!campaign(s)) return classic.status(s);
    const title = s.phase === 'boss' ? missions[s.mission].boss : worlds[s.mission];
    const timer = s.power ? ` · ${s.power.kind === 'surge' ? 'Surge' : 'Aegis'} ${Math.ceil(s.power.left)}s` : '';
    return `${s.mission + 1}/10 · ${title} · ${s.score}${timer}`;
  },
  tick(s, input, dt) {
    if (!campaign(s)) return classic.tick(s, input, dt);
    if (s.phase !== 'flight' && s.phase !== 'boss') return;
    steer(s, input, dt);
    advanceRoute(s, battle(s, missions[s.mission], input, dt));
  },
  surround: {
    key: (s, v) => (!campaign(s) ? classic.surround!.key!(s, v) : still() ? s.mission : undefined),
    paint(c, s, v) {
      if (campaign(s)) around(c, s, missions[s.mission], v);
      else classic.surround!.paint(c, s, v);
    },
  },
  paint(c, s) {
    if (campaign(s)) render(c, s, missions[s.mission]);
    else classic.paint(c, s);
  },
};
