import type { Cabinet } from '../contract';
import { around } from './fuse-art/around';
import { pair } from './fuse-art/folk';
import { facePicture, potPicture } from './fuse-art/pictures';
import { dusky, stage } from './fuse-art/stage';
import { arrows } from './kit';
import {
  YARDS,
  alive,
  between,
  gearOf,
  nextMatch,
  players,
  playersFor,
  result,
  sides,
  step,
  tournament,
  valid,
  warning,
  type Yard,
} from './fuse-model';
import { fuseSetup } from './fuse-setup';
export { potPoint } from './fuse-art/stage';

export const fuse: Cabinet<Yard> = {
  id: 'fuse',
  name: 'Fuse Run',
  modes: ['solo', 'together'],
  blurb: 'An explosive orchard showdown.',
  minutes: '3–8 min',
  pitch:
    'First to three wins across eight yards. Break crates for hidden prizes and outlast three rivals, or challenge a friend on the same screen.',
  width: 520,
  height: 520,
  grain: 3,
  controls: { ...arrows, a: 'Plant' },
  hint: 'You are the blue fox · Space: plant · Turn a corner to escape',
  duo: {
    active: (s) => s.players === 2,
    names: ['Blue', 'Red'],
    keys: 'Blue: W A S D, Space plants · Red: arrows, Enter plants',
    touch: 'Each in your own area: drag to walk, tap to plant',
    face: (seat) => facePicture(pair[seat]!, seat),
    mark: (seat) => potPicture(seat),
  },
  rules: [
    'The cup: the first side to win three matches takes it. Every match moves on to the next of eight yards. Pick the first yard and Easy or Normal rivals before you start. A first cup starts on Easy: two slower, less eager rivals instead of three, and a Shield at the start of every match that comes back ten seconds after it saves you. A match where everyone falls, or the 90-second bell rings, counts for nobody.',
    'Just me: you are the fox in blue. Win a match by being the last one standing. If a rival outlasts you, the rivals score. Two players: the blue fox against the red hare with no computer rivals, on the Together shelf.',
    'Touch: drag to walk and tap to plant. With two players each has an area at one end or side of the screen with its own Plant button, and both work at once. Keyboard: arrows or WASD and Space. With two players, Blue uses W A S D and Space and Red uses the arrows and Enter.',
    'You start with two pots. Each burns for 2¼ seconds, then fires two tiles in four directions. The ring around a pot is its time left, and dots show the blast. Turn a corner! Solid blocks stop fire. The first crate breaks and stops the blast. Other pots in reach ignite at once.',
    'Prizes hide in crates, in new places every match. Shield saves you once. Long blast reaches one tile farther. Kick: walk into a pot to send it rolling. Throw: stand on the pot you just planted and plant again to lob it three tiles the way you face, over walls. Extra pot: one more at a time, up to two more. Speed: walk faster. What you carry shows on the wall by your corner, and lasts for one match.',
    'The yards: Cider Yard is plain. Long Meadow pots blast three tiles. Press Cellar pots burst after 1½ seconds. Bog Garden mud slows you. Frost Pond ice speeds you up. Nursery Rows crates grow back. Charcoal Kiln fire lingers. In Bell Tower the bell starts after 30 seconds.',
    'At 30 seconds left the bell starts firing pairs of rows and columns. Stripes warn for two seconds. Stay clear of lingering flames.',
    'A one-yard match saved by an earlier version finishes by its old rules; New game starts a cup.',
  ],
  initial: (mode) => tournament({ players: playersFor(mode), level: 'easy' }),
  restart: (old, mode) =>
    tournament({
      players: mode ? playersFor(mode) : (old.players ?? 1),
      level: old.level ?? 'easy',
      arena: old.v ? (old.arena! + 1) % YARDS.length : 0,
    }),
  valid,
  result,
  status: (s) => {
    const bell = warning(s);
    const mine = gearOf(s, 0)!;
    const free = 2 + (mine.pots ?? 0) - s.charges.filter((b) => !b.owner).length;
    const readout = bell
      ? `${bell.rows.length && bell.cols.length ? 'Cross' : bell.rows.length ? 'Rows' : 'Columns'} ${Math.ceil(bell.at - s.time)}s`
      : [mine.guard ? 'Shield' : '', mine.reach ? (s.v ? 'Long' : 'Range 3') : '', mine.kick ? 'Kick' : '', mine.toss ? 'Throw' : '', mine.speed ? 'Speed' : '']
          .filter(Boolean)
          .join(' + ') || `${free} pot${free === 1 ? '' : 's'} free`;
    const time = `${Math.ceil(s.spare)}s`;
    if (!s.v) return `${time} · ${alive(s)} rival${alive(s) === 1 ? '' : 's'} · ${readout}`;
    const [a, b] = s.wins!,
      [left, right] = sides(s);
    if (players(s) === 2) return `${time} · ${left} ${a}–${b} ${right}`;
    return `${time} · You ${a}–${b} · ${readout}`;
  },
  tick: step,
  pitStop: between,
  depart: nextMatch,
  nextFor: (s) => `Next yard: ${YARDS[(s.arena! + 1) % YARDS.length]!.name}`,
  setup: fuseSetup,
  surround: {
    key: (s) => (s.v ? s.arena! : 0) * 2 + Number(dusky(s)),
    paint: (c, s, v) => around(c, s.v ? s.arena! : 0, dusky(s), v),
  },
  paint: stage,
};
