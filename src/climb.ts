import type { Cabinet } from './contract';
import { around, GRAIN, paint } from './climb-art/stage';
import { climbPeaks } from './climb-picker';
import { end, initial, restart, scene, tick, total, valid, type Hike } from './climb-model';

export const climb: Cabinet<Hike> = {
  id: 'climb',
  name: 'Timber Climb',
  minutes: '5–9 min',
  modes: ['solo'],
  width: 500,
  height: 620,
  grain: GRAIN,
  controls: { left: 'Left', right: 'Right', up: 'Climb', a: 'Jump' },
  blurb: 'Climb past owls, gusts and a rock-throwing goat to light the beacons.',
  pitch:
    'Climb the lookout ladders while a big goat throws rocks down the bridges. Watch for loose planks, owls, lifts and wind, grab a hammer, and see him off three times on the way to nine beacons. Above the first, each peak is a long lower part and then the run to its beacon.',
  renew: 'This starts a fresh hike with four ropes at the highest peak you have reached. Your record stays.',
  rules: [
    'Drag sideways anywhere to walk and tap to jump boulders; a second thumb can jump while you walk. On a keyboard use the arrows and Space. You can change direction in the air.',
    'Stand at a ladder and drag up, or hold Up, to climb. You can stop halfway to wait for a gap, but not jump off a ladder.',
    'Peaks 2 to 9 are climbed in two parts, and the strip says which one you are on. The lower part is long crossings with the peak’s dangers on the way: drag up (or walk past) at the ladder at the end of the top bridge to go on. The upper part has the lanterns, the beacon and any goat fight.',
    'Teal rope ladders are alternate routes. They take longer to climb. Choose a quick crossing or a detour: jump through both hanging lanterns for 100 points each and a shield against one hit. Lanterns stay lit after a fall.',
    'Watch the goat. He hoists each rock before he throws it, so jump or wait halfway up a ladder. The bottom strip shows the next throw and your lanterns.',
    'Walk into a hammer to swing it for a few seconds: rocks and owls that reach you are smashed, but you cannot climb until it is gone.',
    'Loose planks crack when you step on them, then drop away for a while. Cross quickly, and jump the gap. An owl hoots and marks the spot it will swoop on: walk away from the mark. A lift carries you up: stand beside its landing, step in when it is down and drag up, and do not wait under it. Wind streaks come before a gust; a ladder is out of the wind.',
    'On peaks 3, 6 and 9 the goat guards the beacon. When he lowers his horns he is about to charge, so jump him. Take the hammer on the top bridge and walk into him to knock off one of his hearts. He keeps his bruises if you fall.',
    'Reach the beacon for 500 points; the lower parts score none. A hit costs a rope and restarts the part you are on, and a shield cannot save a fall through the planks. A peak that keeps beating you grows a little kinder. New game starts from the highest peak you have reached, and the peak buttons on the start screen let you go back to any earlier one. Light both lamps on a peak to turn its badge gold. Older hikes end at Aurora.',
  ],
  hint: 'Hold ↑ to climb · Walk into a hammer to smash',
  status: (s) => {
    const { goat, hammer } = scene(s);
    return `Peak ${s.level}/${total(s)}${s.level > 1 ? (s.low ? ' lower' : ' upper') : ''} · ${s.hp} ropes · ${s.score} pts${goat.hp ? ` · Goat ${goat.hp}` : ''}${hammer.left ? ' · Hammer' : ''}`;
  },
  initial,
  restart,
  valid,
  result: end,
  tick,
  setup: climbPeaks,
  surround: { key: (s) => `${s.level}${s.finished}`, paint: around },
  paint,
};
