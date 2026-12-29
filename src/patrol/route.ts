import { clamp, down, fields, int } from '../action/kit';
import {
  levels, maxHull, worlds,
  type Beat, type Flight, type FlightInput, type Formation, type Gear, type Level,
  type Mission, type Outcome, type Patrol, type Threat,
} from './model';

// Each bar opens with a squadron. The second half changes the lane the pilot
// wants to occupy: dodge, thread a gap, or break off pursuit to catch a repair.
type Bar = [Formation, number, Threat | 'repair', number];
function mission(boss: string, tip: string, tactics: Mission['tactics'], bars: Bar[]): Mission {
  const beats: Beat[] = [];
  for (const [kind, x, obstacle, lane] of bars) {
    const at = beats.length * 2;
    beats.push({ at, kind, x }, { at: at + 2, kind: obstacle, x: lane });
  }
  // Give the last formation time to cross before the checkpoint clears the sky.
  const duration = beats.length * 2 + 2;
  // Between bars: break formation for a drifting cache. Trade a pair of
  // existing obstacles for a courier train and a fuse, not extra crossfire.
  for (let at = 3; at < duration - 7; at += 12) {
    const left = (at - 3) % 24 === 0;
    beats.push({ at, kind: left ? 'surge' : 'aegis', x: left ? 134 : 346 });
  }
  let lane = 0;
  for (const b of beats) {
    if (b.kind !== 'vent' && b.kind !== 'gate' && b.kind !== 'rock') continue;
    ++lane;
    if (lane === 3 || (bars.length >= 16 && lane === 9)) b.kind = 'courier';
    if (lane === 5 || (bars.length >= 16 && lane === 12)) b.kind = 'mine';
  }
  beats.sort((a, b) => a.at - b.at);
  return { boss, tip, tactics, beats, duration };
}

export const missions: Mission[] = [
  // Spruce Sound: follow the river out, then double back through the shoals.
  mission('Pine Skipper', 'Slip between the fan shots. Leave the marked lane before the lance fires.',
    ['fan', 'fan', 'lance'], [
      ['vee', 240, 'rock', 100], ['vee', 310, 'rock', 390], ['hook', 180, 'rock', 280],
      ['vee', 120, 'repair', 170], ['wall', 240, 'rock', 160], ['hook', 340, 'vent', 330],
      ['vee', 180, 'rock', 360], ['wall', 260, 'vent', 220], ['hook', 140, 'repair', 280],
      ['vee', 240, 'rock', 110],
    ]),
  // Lantern Docks: pairs of dock gates lead into alternating hooks.
  mission('Harbor Hook', 'Bait a rush to one side. Dodge across and fire as the Hook returns.',
    ['rush', 'fan', 'rush', 'lance'], [
      ['hook', 110, 'gate', 150], ['hook', 360, 'gate', 330], ['wall', 240, 'rock', 240],
      ['vee', 320, 'repair', 310], ['hook', 380, 'vent', 360], ['pincer', 240, 'gate', 210],
      ['hook', 130, 'vent', 140], ['wall', 210, 'gate', 310], ['hook', 340, 'rock', 220],
      ['pincer', 250, 'gate', 120], ['vee', 180, 'repair', 160], ['hook', 100, 'rock', 180],
      ['hook', 390, 'gate', 300], ['wall', 240, 'gate', 230],
    ]),
  // Glass Glacier: weaves and falling ice funnel into a narrow central run.
  mission('Prism Ray', 'Move through a gap in the ring, then change lanes for both lances.',
    ['ring', 'lance', 'lance', 'fan'], [
      ['braid', 240, 'rock', 350], ['vee', 160, 'rock', 130], ['braid', 290, 'rock', 240],
      ['wall', 230, 'repair', 330], ['braid', 330, 'gate', 320], ['braid', 140, 'gate', 150],
      ['pincer', 240, 'rock', 260], ['wall', 260, 'rock', 380], ['vee', 190, 'rock', 100],
      ['braid', 240, 'gate', 240], ['wall', 240, 'gate', 240], ['pincer', 210, 'repair', 210],
      ['braid', 150, 'rock', 310], ['braid', 330, 'rock', 170], ['pincer', 240, 'gate', 240],
    ]),
  // Copper Mesa: split attacks and geysers drive the pilot from bank to bank.
  mission('Brass Ram', 'Keep an exit to the side. The Ram charges your marked position twice.',
    ['lance', 'rush', 'rush', 'fan'], [
      ['pincer', 240, 'vent', 240], ['hook', 110, 'vent', 110], ['hook', 370, 'vent', 370],
      ['pincer', 220, 'rock', 310], ['vee', 150, 'repair', 140], ['escort', 190, 'vent', 150],
      ['wall', 270, 'gate', 340], ['pincer', 260, 'vent', 330], ['wall', 200, 'gate', 130],
      ['pincer', 220, 'vent', 160], ['escort', 300, 'rock', 230], ['hook', 350, 'repair', 320],
      ['pincer', 240, 'vent', 240], ['escort', 160, 'vent', 110], ['escort', 330, 'vent', 390],
      ['pincer', 240, 'gate', 240],
    ]),
  // Orchid Ruins: escorts hold the garden paths; save charge for the keeper.
  mission('Petal Keeper', 'Pulse to expose the guarded Keeper. Use Overdrive while it is open.',
    ['guard', 'ring', 'fan', 'guard', 'lance'], [
      ['escort', 240, 'gate', 240], ['braid', 180, 'rock', 330], ['escort', 120, 'gate', 130],
      ['vee', 230, 'repair', 250], ['escort', 360, 'gate', 350], ['braid', 290, 'rock', 140],
      ['hook', 130, 'vent', 240], ['escort', 150, 'gate', 160], ['wall', 240, 'gate', 220],
      ['escort', 320, 'gate', 310], ['hook', 370, 'vent', 350], ['braid', 210, 'repair', 180],
      ['pincer', 240, 'rock', 240], ['escort', 320, 'gate', 350], ['escort', 160, 'gate', 140],
      ['braid', 240, 'gate', 240],
    ]),
  // Ember Forge: closing furnace lanes, then a sweep back out to the edges.
  mission('Cinder Bell', 'Let the rings spread before weaving through. Step aside for the lance.',
    ['ring', 'fan', 'ring', 'lance', 'rush'], [
      ['wall', 240, 'vent', 90], ['wall', 240, 'vent', 390], ['escort', 200, 'vent', 160],
      ['escort', 280, 'vent', 320], ['vee', 240, 'repair', 240], ['pincer', 240, 'vent', 240],
      ['wall', 190, 'gate', 130], ['hook', 120, 'vent', 110], ['wall', 290, 'gate', 350],
      ['hook', 360, 'vent', 370], ['braid', 250, 'rock', 240], ['pincer', 230, 'gate', 200],
      ['escort', 170, 'repair', 130], ['wall', 240, 'vent', 240], ['hook', 320, 'vent', 280],
      ['hook', 150, 'vent', 150], ['wall', 240, 'gate', 260],
    ]),
  // Storm Spires: lightning chases the weaving columns across the sky.
  mission('Thunder Kite', 'Move after each warning locks. Watch for a rush between lances.',
    ['lance', 'rush', 'lance', 'ring', 'lance', 'fan'], [
      ['braid', 140, 'vent', 140], ['braid', 240, 'vent', 240], ['braid', 340, 'vent', 340],
      ['pincer', 240, 'rock', 200], ['hook', 110, 'repair', 130], ['vee', 170, 'gate', 190],
      ['braid', 310, 'vent', 180], ['escort', 330, 'vent', 320], ['hook', 380, 'rock', 240],
      ['pincer', 220, 'gate', 150], ['braid', 170, 'vent', 330], ['escort', 140, 'vent', 160],
      ['hook', 100, 'repair', 160], ['braid', 240, 'gate', 290], ['braid', 340, 'vent', 350],
      ['braid', 230, 'vent', 230], ['braid', 130, 'vent', 110], ['pincer', 240, 'rock', 240],
    ]),
  // Pearl Lagoon: alternating tides carry a convoy around a central reef.
  mission('Nacre Nautilus', 'Pulse the guards, then follow a gap in the rings back under the shell.',
    ['guard', 'ring', 'ring', 'rush', 'guard', 'fan'], [
      ['escort', 120, 'rock', 240], ['escort', 190, 'gate', 170], ['escort', 280, 'gate', 280],
      ['escort', 360, 'rock', 240], ['vee', 320, 'repair', 350], ['pincer', 250, 'vent', 240],
      ['hook', 340, 'gate', 330], ['braid', 240, 'rock', 340], ['hook', 140, 'gate', 150],
      ['braid', 210, 'rock', 130], ['pincer', 240, 'gate', 240], ['wall', 260, 'vent', 240],
      ['hook', 140, 'repair', 110], ['escort', 360, 'gate', 350], ['escort', 270, 'rock', 210],
      ['escort', 190, 'rock', 280], ['escort', 110, 'gate', 130], ['pincer', 240, 'vent', 240],
      ['vee', 240, 'gate', 230],
    ]),
  // Moon Works: a moving assembly line of walls and heavy escorts.
  mission('Orbit Press', 'Dodge the charge first. Pulse the guards on the return pass.',
    ['rush', 'guard', 'lance', 'fan', 'rush', 'ring'], [
      ['wall', 200, 'gate', 120], ['escort', 150, 'vent', 130], ['wall', 240, 'gate', 240],
      ['escort', 240, 'vent', 240], ['wall', 280, 'gate', 360], ['hook', 350, 'repair', 340],
      ['pincer', 240, 'rock', 310], ['escort', 310, 'gate', 330], ['braid', 170, 'vent', 250],
      ['wall', 240, 'gate', 150], ['pincer', 240, 'rock', 170], ['escort', 190, 'gate', 120],
      ['braid', 310, 'vent', 230], ['vee', 240, 'repair', 280], ['wall', 280, 'gate', 360],
      ['escort', 320, 'vent', 350], ['wall', 240, 'gate', 240], ['escort', 240, 'vent', 240],
      ['wall', 200, 'gate', 120], ['pincer', 230, 'rock', 210],
    ]),
  // Crown Citadel: breach the gates, cross the courtyard, climb the keep.
  mission('Crown Regent', 'Save Pulse for the guards. Dodge sideways on the rush, then follow the Regent home.',
    ['guard', 'lance', 'rush', 'ring', 'fan', 'guard', 'rush', 'lance'], [
      ['vee', 240, 'gate', 240], ['wall', 230, 'gate', 130], ['wall', 250, 'gate', 350],
      ['escort', 240, 'gate', 240], ['hook', 120, 'vent', 240], ['hook', 360, 'repair', 340],
      ['braid', 310, 'rock', 150], ['pincer', 240, 'vent', 330], ['braid', 170, 'rock', 350],
      ['pincer', 240, 'vent', 150], ['escort', 180, 'gate', 140], ['escort', 300, 'gate', 340],
      ['wall', 240, 'vent', 240], ['vee', 240, 'repair', 240], ['hook', 100, 'rock', 120],
      ['hook', 380, 'rock', 360], ['braid', 260, 'vent', 240], ['wall', 200, 'gate', 150],
      ['wall', 280, 'gate', 330], ['pincer', 240, 'vent', 240], ['escort', 240, 'gate', 240],
    ]),
];

function launch(hull: number, kills = 0, charge = 0): Flight {
  return {
    x: 240, y: 620, vx: 0, hull, kills, charge,
    time: 0, fx: [], power: null, volley: 0, safe: 1, cooldown: 0, boost: 0, open: 0,
    enemies: [], bolts: [], seeds: [], hazards: [], tell: null, attack: 0,
  };
}

export function begin(level: Level = 1, previous?: Patrol): Patrol {
  const s: Patrol = {
    patrol: 1, phase: 'flight', level, mission: 0,
    rig: { fork: 0, lance: 0, shell: 0, coil: 0 },
    score: 0, entry: 0, checkpoint: null,
    records: levels.map((_, i) => ({ ...(previous?.records[i] ?? { cleared: 0, best: 0 }) })),
    ...launch(0),
  };
  s.hull = maxHull(s);
  return s;
}

export function steer(s: Patrol, input: FlightInput, dt: number): void {
  if (s.phase !== 'flight' && s.phase !== 'boss') return;
  const dx = Number(!!down(input, 'right')) - Number(!!down(input, 'left'));
  const dy = Number(!!down(input, 'down')) - Number(!!down(input, 'up'));
  const speed = 335 / Math.max(1, Math.hypot(dx, dy));
  const before = s.x;
  // Clamp each displacement separately: a reversal at a wall must take effect
  // immediately, even if both movements happened between simulation ticks.
  if (input.dragX?.length) {
    for (const step of input.dragX) s.x = clamp(s.x + step, 22, 458);
  } else s.x = clamp(s.x + dx * speed * dt, 22, 458);
  if (input.dragY?.length) {
    for (const step of input.dragY) s.y = clamp(s.y + step, 110, 716);
  } else s.y = clamp(s.y + dy * speed * dt, 110, 716);
  s.vx = dt > 0 ? clamp((s.x - before) / dt, -335, 335) : 0;
}

export function advanceRoute(s: Patrol, outcome: Outcome): void {
  if (s.phase !== 'flight' && s.phase !== 'boss') return;
  const record = s.records[s.level];
  record.best = Math.max(record.best, s.score);
  if (outcome === 'down') {
    s.phase = 'down';
    s.power = null;
    s.volley ??= 0;
  } else if (outcome === 'boss' && s.phase === 'flight') {
    s.checkpoint = { score: s.score, kills: s.kills };
    s.phase = 'boss';
    Object.assign(s, launch(s.hull, s.kills, s.charge));
  } else if (outcome === 'clear' && s.phase === 'boss') {
    s.power = null;
    s.volley ??= 0;
    record.cleared = Math.max(record.cleared, s.mission + 1);
    s.phase = s.mission === missions.length - 1 ? 'won' : 'dock';
  }
}

const gears: Gear[] = ['fork', 'lance', 'shell', 'coil'];

export function choose(s: Patrol, gear: Gear | 'retry' | 'restart'): void {
  if (s.phase === 'down' && (gear === 'retry' || gear === 'restart')) {
    if (gear === 'restart') s.checkpoint = null;
    s.score = s.checkpoint?.score ?? s.entry;
    s.phase = s.checkpoint ? 'boss' : 'flight';
    Object.assign(s, launch(maxHull(s), s.checkpoint?.kills));
  } else if (s.phase === 'dock' && gear !== 'retry' && gear !== 'restart' &&
    gears.includes(gear) && s.rig[gear] < 3) {
    s.rig[gear]++;
    s.mission++;
    s.entry = s.score;
    s.checkpoint = null;
    s.phase = 'flight';
    Object.assign(s, launch(maxHull(s)));
  }
}

// Each mission banks its points at the next launch. Kills are local to a
// mission; only the boss is worth more than one ordinary 100-point kill.
function points(n: number): boolean {
  return int(n, 0, 1_000_000_000) && n % 100 === 0;
}

export function validRoute(s: Patrol): boolean {
  if (!s || s.patrol !== 1 || !int(s.level, 0, levels.length - 1) ||
    !int(s.mission, 0, worlds.length - 1) || !fields(s.rig, 'fork lance shell coil') ||
    !gears.every(g => int(s.rig[g], 0, 3)) ||
    gears.reduce((sum, g) => sum + s.rig[g], 0) !== s.mission) return false;

  const cleared = s.phase === 'dock' || s.phase === 'won';
  if (s.phase !== 'flight' && s.phase !== 'boss' && s.phase !== 'down' && !cleared) return false;
  // A crossing always commits its checkpoint on this tick, never on reload.
  // Down is different: the ship can be hit on the last crossing frame.
  if (typeof s.time !== 'number' || (s.phase === 'flight' && s.time >= missions[s.mission].duration - 1e-8)) return false;
  if (cleared && (s.phase === 'won') !== (s.mission === missions.length - 1)) return false;
  if (!int(s.hull, s.phase === 'down' ? 0 : 1, s.phase === 'down' ? 0 : maxHull(s))) return false;

  if (!points(s.entry) || !points(s.score) || s.entry < 1000 * s.mission ||
    (!s.mission && s.entry !== 0) || s.score < s.entry || !int(s.kills, 0, 10_000_000)) return false;
  const cp = s.checkpoint;
  // Scrolling formations have at most seven ships each. Boss guards can
  // reappear, so this bound applies to the checkpoint, not the whole fight.
  const flightLimit = missions[s.mission].beats.filter(b => b.at % 4 === 0).length * 7;
  if (cp === null) {
    if ((s.phase !== 'flight' && s.phase !== 'down') || s.kills > flightLimit) return false;
  } else {
    if (s.phase === 'flight' || !fields(cp, 'score kills') || !points(cp.score) ||
      !int(cp.kills, 0, flightLimit) || cp.score !== s.entry + 100 * cp.kills ||
      s.kills < cp.kills + Number(cleared)) return false;
  }
  if (s.score !== s.entry + 100 * s.kills + (cleared ? 900 : 0)) return false;

  if (!Array.isArray(s.records) || s.records.length !== levels.length) return false;
  for (const i of levels.keys()) {
    const record = s.records[i];
    if (!fields(record, 'cleared best') || !int(record.cleared, 0, missions.length) ||
      !points(record.best) || record.best < 1000 * record.cleared) return false;
  }
  const record = s.records[s.level];
  return record.cleared >= s.mission + Number(cleared) && record.best >= s.score;
}
