import type { Cabinet, Input } from '../contract';
import { clamp } from './art';
import { paintRally, roadside } from './road';

export const lap = 960,
  finish = lap * 3;
export interface Kart {
  distance: number;
  lane: number;
}
export type Weapon = 'sting' | 'storm';
const messages = [
  'Lift off',
  'Landing boost',
  'Drift boost',
  'Wipeout',
  'Direct hit',
  'Shockwave',
  'No target',
  'Boost',
  'Boost ready',
  'Sting',
  'Storm',
  'Bump',
  'Pass',
  'Cut open',
  'Cut missed',
  'Express!',
] as const;
interface Action {
  item: Weapon | null;
  // A dart stays locked to a driver, not a position in the standings.
  dart: (Kart & { target: number; life: number }) | null;
  wave: number;
  air: number;
  landing: number;
  crash: number;
  field: { air: number; stun: number; landing: number; nitro: number }[];
  message: (typeof messages)[number];
  flash: number;
  slide?: number;
  cut?: number; // index of the bypass entered, only while on its painted line
}
export interface Rally extends Kart {
  speed: number;
  steer: number;
  time: number;
  charge: boolean;
  boost: number;
  bump: number;
  next: number;
  rivals: Kart[];
  // Absent in the original ten-key save, including finished races.
  action?: Action;
}
function action(): Action {
  return {
    item: null,
    dart: null,
    wave: 0,
    air: 0,
    landing: 0,
    crash: 0,
    field: Array.from({ length: 4 }, () => ({ air: 0, stun: 0, landing: 0, nitro: 0 })),
    message: 'Lift off',
    flash: 0,
  };
}

// Gate pairs belong to the three stages, not the repeating pickup grid. Leave
// the ordinary road intact. The last two crossings demand a change of line.
export const stages = ['Timber', 'Tideway', 'Moonrise'];
export const bypasses = [
  { start: 18, end: 54, from: -0.68, to: -0.68 },
  { start: 418, end: 457, from: 0.63, to: 0.54 },
  { start: lap + 246, end: lap + 298, from: 0.63, to: -0.36 },
  { start: lap + 650, end: lap + 687, from: 0.62, to: 0.62 },
  { start: lap * 2 + 483, end: lap * 2 + 537, from: -0.65, to: 0.47 },
  { start: lap * 2 + 875, end: lap * 2 + 932, from: 0.64, to: -0.58 },
];
type Bypass = (typeof bypasses)[number];
export const halfWidth = 0.275;
export function lineAt(g: Bypass, d: number) {
  return g.from + (g.to - g.from) * clamp((d - g.start) / (g.end - g.start), 0, 1);
}
function crossing(s: Rally, a: Action, previous: number) {
  if (a.cut === undefined) {
    const index = bypasses.findIndex((g) => previous < g.start && g.start <= s.distance);
    if (index < 0 || Math.abs(s.lane - bypasses[index].from) > halfWidth || a.crash) return;
    a.cut = index;
    notify(a, 'Cut open');
  }
  const gate = bypasses[a.cut];
  if (a.crash || Math.abs(s.lane - lineAt(gate, s.distance)) > halfWidth) {
    delete a.cut;
    notify(a, 'Cut missed');
  } else if (s.distance >= gate.end) {
    delete a.cut;
    // Keep the player’s stored pod available to attack on rejoining.
    s.boost = 1.55;
    notify(a, 'Express!');
  }
}

// Lane ±1 marks the two road edges. Each bend eases in and out.
const turns = [0, 0.8, 1, -0.9, 0, -1, -0.65, 0.8, 0, 1, -0.8, 0];
export function bend(distance: number) {
  const sector = (((distance % lap) + lap) % lap) / 80;
  return turns[Math.floor(sector) % turns.length] * Math.sin(Math.PI * (sector % 1));
}
export function pickup(i: number): Kart {
  return {
    distance: 42 + 80 * i,
    lane: [0, 0.52, -0.52, 0.52, 0, -0.52, 0.52, -0.52, 0, 0.52, -0.52, 0][i % 12],
  };
}
export function weapon(i: number): Kart & { kind: Weapon } {
  const spark = pickup(i);
  return {
    distance: spark.distance,
    lane: spark.lane ? -spark.lane : i % 3 ? -0.59 : 0.59,
    kind: i % 2 ? 'storm' : 'sting',
  };
}
export interface Feature extends Kart {
  kind: 'ramp' | 'log' | 'rock';
}
// Keep the established jump/landing windows. Only the optional express lines
// change length and cross the road: an old save can land on the same ground.
// Each jump has a matching obstacle on its line. Leave a wide ground route, too.
export const course: Feature[] = [];
for (let l = 0; l < 3; l++) {
  const mark = (d: number, lane: number, kind: Feature['kind']) =>
    course.push({ distance: l * lap + d, lane: l === 1 ? -lane : lane, kind });
  [0, -0.49, 0.49, 0].forEach((line, i) => {
    const d = 80 + i * 240;
    mark(d, line, 'ramp');
    mark(d + 18, line, 'log');
    mark(d + 80, [0.51, -0.54, 0.1, -0.54][i], 'rock');
    mark(d + 156, [-0.48, 0.48, -0.56, 0.38][i], 'log');
  });
}
export function ahead(distance: number) {
  return course.find((f) => f.distance > distance);
}
export const reach = (f: Feature) => (f.kind === 'rock' ? 0.25 : 0.32);
export const jump = 1.08,
  flight = 0.44,
  pulse = 0.65;
export function height(air: number) {
  return 4 * (air / jump) * (1 - air / jump);
}
export function place(s: Rally) {
  return 1 + s.rivals.filter((r) => r.distance > s.distance).length;
}
const ordinal = ['', '1st', '2nd', '3rd', '4th', '5th'];
function notify(a: Action, message: Action['message']) {
  a.message = message;
  a.flash = 0.88;
}
// Prefer a pass to defending. From the lead a Sting fires back at the closest challenger.
export function target(s: Rally) {
  let index = -1,
    best = Infinity;
  s.rivals.forEach((r, i) => {
    const gap = r.distance - s.distance;
    if (s.action?.field[i].stun || Math.abs(gap) > 100) return;
    const cost = gap >= 0 ? gap : 101 - gap;
    if (cost < best) {
      best = cost;
      index = i;
    }
  });
  return index;
}
function fire(s: Rally, a: Action, dt: number, input: Input) {
  a.wave = Math.max(0, a.wave - dt);
  if (a.dart) {
    const dart = a.dart,
      r = s.rivals[dart.target];
    const part = Math.min(1, dt / dart.life);
    dart.lane += (r.lane - dart.lane) * part;
    dart.distance += (r.distance - dart.distance) * part;
    dart.life -= dt;
    if (dart.life <= 0) {
      a.field[dart.target].stun = 1.72;
      a.dart = null;
      notify(a, 'Direct hit');
    }
  }
  if (!a.item || a.dart || a.wave || !(input.pressed.b || input.held.b)) return;
  const i = target(s);
  if (a.item === 'sting' && i >= 0) {
    a.dart = { distance: s.distance, lane: s.lane, life: flight, target: i };
  } else if (
    a.item === 'storm' &&
    s.rivals.some((r, j) => !a.field[j].stun && Math.abs(r.distance - s.distance) <= 48)
  ) {
    s.rivals.forEach((r, j) => {
      if (Math.abs(r.distance - s.distance) <= 48) a.field[j].stun = Math.max(0.98, a.field[j].stun);
    });
    a.wave = pulse;
    notify(a, 'Shockwave');
  } else {
    if (input.pressed.b) notify(a, 'No target');
    return;
  }
  a.item = null;
}
function driveRivals(s: Rally, a: Action, dt: number) {
  s.rivals.forEach((r, i) => {
    const f = a.field[i],
      feature = ahead(r.distance);
    f.stun = Math.max(0, f.stun - dt);
    f.nitro = Math.max(0, f.nitro - dt);
    f.landing = Math.max(0, f.landing - dt);
    if (f.air > 0) {
      f.air = Math.max(0, f.air - dt);
      if (!f.air) f.landing = 0.78;
    }
    // Choose an inside line, break formation to pass and line up a jump or a dodge.
    let line = (i % 2 ? 0.44 : -0.44) + 0.29 * bend(r.distance + 18) + 0.16 * Math.sin(s.time * 1.65 + i);
    for (const other of [s, ...s.rivals]) {
      const gap = other.distance - r.distance;
      if (gap > 0 && gap < 15 && Math.abs(other.lane - line) < 0.32) line = other.lane > 0 ? -0.54 : 0.54;
    }
    if (feature && feature.distance - r.distance < 24 + i * 3 && !f.air) {
      if (feature.kind === 'ramp') {
        if ((i + Math.floor(feature.distance / 240)) % 3) line = feature.lane;
      } else if (Math.abs(feature.lane - line) < reach(feature) + 0.09)
        line = feature.lane > 0 ? -0.57 : 0.57;
    }
    if (!f.stun) r.lane = clamp(r.lane + clamp(line - r.lane, -dt * 1.05, dt * 1.05), -0.9, 0.9);
    // Rivals spend a limited sprint on the straights. A chasing driver drafts
    // faster, but never warps or cancels a stun. The inside line saves time.
    const curve = bend(r.distance),
      start = r.distance;
    const pace =
      33.4 + i * 1.5 + 1.5 * Math.sin(i + s.time * 0.85) - Math.abs(curve) * 2.5 + curve * r.lane * 2;
    const gap = s.distance - r.distance;
    // The fastest driver pursues a breakaway, but not when stunned or close enough to pass.
    const draft = clamp(gap * 0.156, 0, 6.5);
    const chase = i === 3 ? clamp((gap - 32) * 0.58, 0, 13) : 0;
    const jumpPace = 48 + (i === 3 ? clamp((gap - 40) * 0.5, 0, 8) : 0);
    const speed = f.stun
      ? 9
      : f.nitro
        ? 56
        : f.air || f.landing
          ? jumpPace
          : Math.min(56, pace + draft + chase);
    r.distance += dt * speed;
    const offset = 75 + i * 21;
    const marker = offset + Math.ceil((start - offset) / 240) * 240;
    if (!f.stun && start < marker && r.distance >= marker) f.nitro = 1.28;
    if (
      feature &&
      r.distance >= feature.distance &&
      !f.air &&
      !f.stun &&
      Math.abs(feature.lane - r.lane) < reach(feature)
    ) {
      if (feature.kind === 'ramp') f.air = jump;
      else {
        f.stun = 0.72;
        f.nitro = 0;
      }
    }
    if (
      // The raised cut passes over traffic: no shove or stun on either kart.
      a.cut !== undefined ||
      a.air ||
      f.air ||
      f.stun ||
      s.bump ||
      Math.abs(r.distance - s.distance) >= 1.65 ||
      Math.abs(r.lane - s.lane) >= 0.245
    )
      return;
    const side = s.lane < r.lane ? -1 : 1;
    s.lane = clamp(s.lane + side * 0.17, -1.2, 1.2);
    r.lane = clamp(r.lane - side * 0.13, -0.9, 0.9);
    if (s.boost || a.landing) f.stun = 0.68;
    else {
      s.speed = Math.max(19, s.speed * 0.66);
      notify(a, 'Bump');
    }
    s.bump = 0.72;
  });
}
function tick(s: Rally, input: Input, dt: number) {
  if (s.distance >= finish) return;
  const a = (s.action ??= action()),
    { pressed, held } = input;
  const brake = held.down || pressed.down;
  const before = place(s),
    feature = ahead(s.distance);
  if (s.charge && (pressed.a || held.a) && !s.boost) {
    s.charge = false;
    s.boost = 1.55;
    notify(a, 'Boost');
  }
  const axis = input.wheel ?? (Number(!!(held.right || pressed.right)) - Number(!!(held.left || pressed.left)));
  // A short touch still gives a deliberate nudge, without repeating on hold.
  if (pressed.left || pressed.right) s.steer = axis * 0.6;
  s.steer += (axis - s.steer) * Math.min(1, dt * 10);
  // Brake and lean into the turn together. Grip returns on release, not on a crash.
  const sliding = brake && axis * bend(s.distance) > 0.36 && Math.abs(s.lane) <= 0.93 && !a.air && !a.crash;
  const braking = brake && !sliding;
  if (sliding) a.slide = Math.min(0.4, (a.slide ?? 0) + dt);
  else if (a.slide) {
    if (a.slide >= 0.4 && !a.crash && !a.air && Math.abs(s.lane) <= 0.93) {
      s.boost = Math.max(s.boost, 0.82);
      notify(a, 'Drift boost');
    }
    delete a.slide;
  }
  const drift = bend(s.distance) * 0.89 * (s.speed / 40) ** 2;
  const lateral = a.air ? s.steer * 1.15 : s.steer * (sliding ? 1.1 : 1.65) - drift;
  s.lane = clamp(s.lane + lateral * dt, -1.2, 1.2);
  const verge = Math.abs(s.lane) > 0.93 && !a.air;
  // Scrubbing the outside of a hairpin costs speed even before the grass.
  const scrub = a.air ? 0 : clamp(-bend(s.distance) * s.lane, 0, 1) * 17;
  const target =
    braking || a.crash
      ? 19
      : verge
        ? 22
        : sliding
          ? 35
          : (s.boost ? 58 : a.air || a.landing ? 53 : 40) - scrub;
  s.speed = clamp(
    target,
    s.speed - (braking ? 58 : 35) * dt,
    s.speed + (s.boost || a.air || a.landing ? 56 : 21) * dt,
  );
  // Stop the entire field on the same instant, including a fractional finish step.
  dt = Math.min(dt, (finish - s.distance) / s.speed);
  const previous = s.distance;
  s.distance = Math.min(finish, s.distance + s.speed * dt);
  s.time += dt;
  s.bump = Math.max(0, s.bump - dt);
  s.boost = Math.max(0, s.boost - dt);
  a.flash = Math.max(0, a.flash - dt);
  a.crash = Math.max(0, a.crash - dt);
  a.landing = Math.max(0, a.landing - dt);
  if (a.air > 0) {
    a.air = Math.max(0, a.air - dt);
    if (!a.air) {
      a.landing = 0.84;
      notify(a, 'Landing boost');
    }
  }
  if (
    feature &&
    s.distance >= feature.distance &&
    !a.air &&
    Math.abs(feature.lane - s.lane) < reach(feature)
  ) {
    if (feature.kind === 'ramp') {
      delete a.slide;
      a.air = jump;
      a.landing = a.crash = 0;
      notify(a, 'Lift off');
    } else {
      delete a.slide;
      a.crash = 0.68;
      s.speed = 19;
      s.boost = a.landing = 0;
      notify(a, 'Wipeout');
    }
  }
  crossing(s, a, previous);
  const pod = pickup(s.next);
  if (s.next < 36 && s.distance >= pod.distance) {
    // Always advance the row, even if the raised branch skipped both boxes.
    const box = weapon(s.next);
    if (a.cut === undefined && Math.abs(pod.lane - s.lane) < 0.24) {
      s.charge = true;
      notify(a, 'Boost ready');
    } else if (a.cut === undefined && !a.item && Math.abs(box.lane - s.lane) < 0.24) {
      a.item = box.kind;
      notify(a, a.item === 'sting' ? 'Sting' : 'Storm');
    }
    s.next++;
  }
  fire(s, a, dt, input);
  driveRivals(s, a, dt);
  if (place(s) < before && !a.flash) notify(a, 'Pass');
}
const range = (n: unknown, a: number, b: number): n is number => typeof n === 'number' && n >= a && n <= b;
function validAction(a: Action, s: Rally) {
  const dart = a?.dart;
  return (
    !!a &&
    Object.keys(a).length === 9 + Number(Object.hasOwn(a, 'slide')) + Number(Object.hasOwn(a, 'cut')) &&
    (!Object.hasOwn(a, 'cut') ||
      (Number.isInteger(a.cut) &&
        bypasses.some(
          (g, i) =>
            i === a.cut &&
            s.distance >= g.start &&
            s.distance < g.end &&
            !a.crash &&
            Math.abs(s.lane - lineAt(g, s.distance)) <= halfWidth,
        ))) &&
    (!Object.hasOwn(a, 'slide') || range(a.slide, 0, 0.4)) &&
    !(a.air && (a.crash || a.landing)) &&
    (a.item === null || a.item === 'sting' || a.item === 'storm') &&
    range(a.wave, 0, pulse) &&
    range(a.air, 0, jump) &&
    range(a.landing, 0, 0.84) &&
    range(a.crash, 0, 0.68) &&
    range(a.flash, 0, 0.88) &&
    messages.includes(a.message) &&
    (dart === null ||
      (!!dart &&
        !a.wave &&
        Object.keys(dart).length === 4 &&
        range(dart.target, 0, 3) &&
        Number.isInteger(dart.target) &&
        range(dart.lane, -1.2, 1.2) &&
        // A target up to 100 m ahead can still sprint at 56 m/s during the flight.
        range(dart.distance, 0, finish + 100 + 56 * flight) &&
        range(dart.life, Number.MIN_VALUE, flight))) &&
    Array.isArray(a.field) &&
    a.field.length === 4 &&
    a.field.every(
      (f) =>
        !!f &&
        Object.keys(f).length === 4 &&
        range(f.nitro, 0, 1.28) &&
        range(f.air, 0, jump) &&
        range(f.stun, 0, 1.72) &&
        range(f.landing, 0, 0.78),
    )
  );
}
function valid(state: unknown) {
  const s = state as Rally;
  const modern = !!s && Object.hasOwn(s, 'action');
  return (
    !!s &&
    Object.keys(s).length === (modern ? 11 : 10) &&
    (!modern || (s.action !== undefined && validAction(s.action, s))) &&
    range(s.distance, 0, finish) &&
    range(s.lane, -1.2, 1.2) &&
    range(s.speed, 0, 58) &&
    range(s.steer, -1, 1) &&
    range(s.time, 0, 180) &&
    typeof s.charge === 'boolean' &&
    range(s.boost, 0, 1.55) &&
    range(s.bump, 0, 0.72) &&
    Number.isInteger(s.next) &&
    s.next >= 0 &&
    s.next <= 36 &&
    (!s.next || s.distance >= pickup(s.next - 1).distance) &&
    s.distance < pickup(s.next).distance &&
    s.distance <= s.time * 58 + 0.01 &&
    s.time <= s.distance / 18 + 3 &&
    Array.isArray(s.rivals) &&
    s.rivals.length === 4 &&
    s.rivals.every(
      (r) =>
        !!r &&
        Object.keys(r).length === 2 &&
        range(r.distance, 0, 27 + s.time * (modern ? 56 : 40)) &&
        range(r.lane, -0.9, 0.9),
    )
  );
}
export const rally: Cabinet<Rally> = {
  id: 'rally',
  name: 'Pine Rally',
  modes: ['solo'],
  width: 960,
  height: 640,
  minutes: '1–3 min',
  blurb: 'Run the amber cuts or battle for pickups over three stages.',
  pitch:
    'Beat four woodland drivers from the timber valley to the moonlit summit. Choose the pickup line or follow the amber shortcuts, then time your jumps and attacks to take the lead.',
  controls: { left: 'Left', down: 'Brake', right: 'Right', a: 'Boost', b: 'Fire' },
  rules: [
    'Your orange kart accelerates on its own. Drag your left thumb sideways or use the left and right arrow keys to steer. Follow the bend arrows: speed pulls you outside. Hold Down or Drift to brake. Hold it and steer into a bend until the drift bar fills, then release for a speed burst. Stay inside on tight bends. Grass slows you. Rivals sprint on the straights and draft behind you. The fastest driver chases breakaways.',
    'Amber arches mark optional cuts. Enter on the glowing side and follow the gold strip through the second arch for a free Boost. The raised line clears rivals but passes over pickups. Leaving it cancels the cut, not your stored pickup. Later laps move the gates and cross lanes. Take the main line instead for a pickup or a clear pass.',
    'Dodge rocks and logs, even during a boost. Hit a turquoise ramp to sail over hazards and other karts. Steer in the air to line up a landing boost.',
    'Choose a pickup. Gold lightning stores one Boost (Space). Boosts shove rivals aside, but make turns harder. Red and blue pickups fill a separate weapon slot. Tap Fire (X) to use it. Hold either button to use its pickup automatically.',
    'Red Sting spins out the nearest rival ahead within 100 m, or one behind if the road is clear. Blue Storm shocks every rival within 48 m, even behind you. No target? You keep your shot. You start with one Sting.',
    'Leave room to pass: contact costs speed. The strip shows the field over all three laps. Your place at the final checkered stripe counts.',
  ],
  hint: 'Arches: Express · ↓ + turn: Drift · Space: Boost · X: Fire',
  initial: () => ({
    lane: 0,
    distance: 0,
    steer: 0,
    speed: 0,
    time: 0,
    charge: false,
    boost: 0,
    bump: 0,
    next: 0,
    rivals: [6, 10, 17, 23].map((distance, i) => ({ distance, lane: i % 2 ? 0.52 : -0.52 })),
    action: { ...action(), item: 'sting' },
  }),
  valid,
  tick,
  paint: paintRally,
  surround: { paint: roadside },
  status: (s) =>
    `${ordinal[place(s)]} · Lap ${Math.min(3, 1 + Math.floor(s.distance / lap))}/3 · ${Math.round(s.speed * 3)} km/h${s.action?.air ? ' · Air!' : s.action?.crash ? ' · Hit!' : s.boost || s.action?.landing ? ' · Boost!' : ''}${s.charge ? ' · Boost ready' : ''} · ${stages[Math.min(2, Math.floor(s.distance / lap))]}`,
  result: (s) => (s.distance < finish ? null : `${ordinal[place(s)]} place · ${s.time.toFixed(2)} s`),
};
