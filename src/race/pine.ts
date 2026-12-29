import type { Cabinet } from '../contract';
import { rally as legacy, type Rally } from './rally';
import { courses, lap, finish } from './circuit';
import { places, rank, type Grid } from './grid';
import { drive, validGrid } from './drive';
import { series, step, validSeries, result, pit, depart, slotId, type Series } from './series';
import { ghost } from './ghost';
import { paddock } from './paddock';
import { scene } from './world';
import { workshop } from './look';

// Keep old races playable at their original pace with their original opponents.
// Never add three rivals halfway through a saved race or reinterpret its items.
type Race = Grid | Rally;
export const modern = (s: unknown): s is Grid => (s as Grid | null)?.version === 3;

const full = (s: Race): s is Series => modern(s) && 'records' in s;

export const pine: Cabinet<Race> = {
  ...legacy,
  minutes: 'Full match',
  blurb: 'Drift for speed, open mystery boxes and beat seven woodland rivals.',
  pitch:
    'Race seven woodland drivers over three laps or enter the four-race Pine Cup. Drift the bends, open mystery boxes and watch the sky for owls.',
  controls: { left: 'Left', down: 'Brake or drift', right: 'Right', a: 'Boost', b: 'Item' },
  rules: [
    'Tap Single to switch to Cup. For a single race, tap the track name to cycle through four circuits. Tour is the gentlest class, Sport is faster and Summit is the toughest.',
    'Your orange kart accelerates automatically. Drag your left thumb sideways or use the left and right arrow keys to steer. The farther you drag, the harder you turn. Watch the map for tight bends. Grass costs speed.',
    'Hold Down to brake. Steer while holding Down to drift: it is the fastest way round a bend. By touch, rest your right thumb on Drift or pull your steering thumb down into the bend. Blue sparks: release for a mini boost. Gold sparks and RELEASE: a big boost that also tops up the blue bar.',
    'Hit the ramps to clear rocks. A pad speeds you up immediately. The blue bar fills as you drive, and each boost pickup adds half. When it turns gold, tap Boost or press Space. Use it on the straight, not on the approach to a tight turn.',
    'You start with a Sting. Purple ? boxes hold a surprise, shown on the back of your kart. The item button then shows its name: tap it or press Ctrl to use it. The further back you are, the better the box. Rivals use the same items.',
    'Sting flies at a kart nearby. Bramble drops behind you: steer round it or jump it. Drumclap knocks karts close to you. Kite gives a long boost and brushes hazards aside. Owl swoops on the leader: when its shadow turns red, steer out of it.',
    'A shield switches on the moment you collect it and blocks everything, even the owl, until it wears off. A collected pickup is gone for a moment, for everyone. Fall well behind and a tailwind helps you catch up.',
    'Cup: points by place are 12, 9, 7, 5, 4, 3, 2 and 1. The order when you finish counts. Choose Next race after checking the standings. Most points wins; the last race breaks ties.',
    'Your best run for each circuit and class returns as a blue ghost. It cannot bump you. Toggle it on the starting grid. New game keeps your records, which travel with your backup.',
    'The first kart over the stripe after three laps wins. Older saved races keep their original four rivals and tools: Ctrl fires Sting or Storm, Space spends a boost and the amber gates mark shortcuts.',
  ],
  hint: '← → Steer · ↓ + turn, release to boost · Space Boost · Ctrl Item',
  initial: () => series(),
  restart: (s) => series(full(s) ? s : undefined),
  valid: (s) => validSeries(s) || validGrid(s) || legacy.valid(s),
  setup(panel, s, changed) {
    if (full(s)) paddock(panel, s, changed);
  },
  pitStop: (s) => full(s) && pit(s),
  depart(s) {
    if (full(s)) depart(s);
  },
  tick(s, input, dt) {
    if (!modern(s)) return legacy.tick(s, input, dt);
    if (full(s)) step(s, input, dt);
    else drive(s, input, dt); // first playable, before recordings existed
  },
  paint(c, s, bleed) {
    if (!modern(s)) return legacy.paint(c, s, bleed);
    const side = bleed?.side ?? 0,
      width = c.canvas?.width / 2 - 2 * side || 960;
    const rival = full(s) && s.showGhost ? ghost(s.records[slotId(s)], s.time) : undefined;
    scene(c, s, width, workshop, rival, bleed);
    // The world runs to the glass. The instruments stay clear of the notch.
    c.save();
    c.translate(side, 0);
    workshop.hud(c, s, width, rival);
    c.restore();
  },
  status(s) {
    if (!modern(s)) return legacy.status(s);
    const event = s.air
      ? 'Air!'
      : s.stun
        ? 'Hit!'
        : s.boost
          ? 'Boost!'
          : s.action.flash
            ? s.action.message
            : '';
    return `${places[rank(s)]} · Lap ${Math.min(3, 1 + Math.floor(s.distance / lap))}/3 · ${courses[s.course].name}${event ? ' · ' + event : ''}`;
  },
  result(s) {
    if (!modern(s)) return legacy.result(s);
    if (full(s)) return result(s);
    return s.distance < finish ? null : `${places[rank(s)]} place · ${s.time.toFixed(2)} s`;
  },
};
