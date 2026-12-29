import { expect, test } from 'bun:test';
import { gains, verdict } from '../src/mudpie/cards';
import { games } from '../src/catalog';
import { checkpoint, create, decode, empty } from '../src/library';
import { trial } from '../src/medals';
import { bestLabel } from '../src/records';
import { STEP, createRace, pointAt, project, standings, step } from '../src/trucks';
import { command, hands } from '../src/mudpie/drive';
import { zoneAt } from '../src/mudpie/input';
import { clearing, frame } from '../src/mudpie/layout';
import { COUNT, POINTS, PRICES, ROUNDS, buy, carryOn, champion, initial, lineUp, parts, price, purse, restart, rivals, snapshot, table, tick, track, upgrade, valid, type Mudpie, finish } from '../src/mudpie/model';
import { FIELD, circuit, plans } from '../src/mudpie/tracks';
import { asleep, driver, expert, heavyFoot, leaner, learner, novice, pointer, race, railway, season, shop, slider, steady } from './mudpie-bots';

const mudpie = games.find((g) => g.id === 'mudpie')!;
const at = (round: number, cups = 0): Mudpie => {
  const s = initial();
  s.round = round;
  s.cups = cups;
  s.season = cups + 1;
  s.places = Array(round).fill(2);
  s.points = [7 * round, 10 * round, 4 * round, 2 * round];
  return s;
};
const loops = plans.flatMap((plan, i) => [false, true].map((mirrored) => ({ plan, i, mirrored, on: circuit(i, mirrored) })));
/** Places where the lane runs over itself: near in space, far apart round the lap. */
const crossings = (i: number) => {
  const on = circuit(i);
  const spots: number[][] = [];
  for (let a = 0; a < on.length; a += 1.5)
    for (let b = a + on.width * 2; b < on.length - on.width * 2 + a; b += 1.5) {
      const p = pointAt(on, a),
        q = pointAt(on, b);
      if (Math.hypot(p.x - q.x, p.y - q.y) < 1.6 && !spots.some(([x, y]) => Math.hypot(x - p.x, y - p.y) < 12)) spots.push([p.x, p.y]);
    }
  return spots.length;
};

test('six different circuits stay on the field, each way round, with everything on the lane', () => {
  expect(plans).toHaveLength(6);
  expect(new Set(plans.map((p) => p.name)).size).toBe(6);
  for (const { on, plan } of loops) {
    const half = on.width / 2;
    for (const p of on.points) {
      expect(p.x).toBeGreaterThan(half + 1);
      expect(p.x).toBeLessThan(FIELD.w - half - 1);
      expect(p.y).toBeGreaterThan(half + 1);
      expect(p.y).toBeLessThan(FIELD.h - half - 1);
    }
    for (const thing of [...on.pickups, ...on.obstacles, ...on.patches, ...on.ramps]) expect(project(on, thing).dist).toBeLessThan(half);
    expect(on.ramps.length).toBeGreaterThan(0);
    expect(on.patches.length).toBeGreaterThan(0);
    expect(on.pickups.some((p) => p.kind === 'nitro') && on.pickups.some((p) => p.kind === 'cash')).toBe(true);
    expect(on.length * plan.laps).toBeGreaterThan(1200);
  }
});
test('some of them cross over themselves', () => {
  expect(plans.map((_, i) => crossings(i))).toEqual([0, 1, 0, 1, 0, 2]);
});

test('a race takes one to two minutes, and everyone gets home', () => {
  for (let round = 0; round < ROUNDS; round++) {
    const s = at(round);
    for (const hand of [novice, learner, steady]) {
      race(s, hand(round));
      expect(s.outcome!.time).not.toBeNull();
      expect(s.outcome!.time! / 100).toBeGreaterThan(40);
      expect(s.outcome!.time! / 100).toBeLessThan(120);
      s.places.pop();
    }
  }
});
test('one trick, or none, comes last on every circuit', () => {
  const tricks = [asleep, heavyFoot, leaner(1), leaner(-0.3), slider(0.6), slider(-0.6), pointer(0), pointer(-1.5)];
  for (let round = 0; round < ROUNDS; round++)
    for (const trick of tricks) {
      const s = at(round);
      expect(race(s, trick)).toBe(4);
      expect(s.outcome!.time).toBeNull();
    }
}, 60_000);
test('someone new gets round the first race and now and then wins it; practice wins it more often', () => {
  const run = (bot: typeof novice) => Array.from({ length: 24 }, (_, seed) => {
    const s = initial();
    const place = race(s, bot(seed));
    expect(s.outcome!.time).not.toBeNull();
    return place;
  });
  const first = run(novice),
    later = run(learner);
  expect(first.filter((p) => p === 1).length).toBeGreaterThan(0);
  expect(first.filter((p) => p === 1).length).toBeLessThan(12);
  expect(first.filter((p) => p < 4).length).toBeGreaterThan(7);
  expect(later.filter((p) => p < 3).length).toBeGreaterThan(18);
  expect(later.filter((p) => p === 1).length).toBeGreaterThan(first.filter((p) => p === 1).length);
}, 60_000);
test('sliding takes seconds off a race for the same driver', () => {
  // Alone on the circuit, so that nothing but the driving is measured.
  const time = (round: number, drift: number, hand: { look: number; lag: number; wander: number; line: number; dodge?: number }) => {
    const s = at(round),
      on = track(s);
    const run = (s.race = createRace(on, [{}], plans[round].laps));
    const bot = driver({ dodge: 18, ...hand, drift, nitro: false });
    const you = run.trucks[0];
    while (you.finish === null && run.time < 200) step(on, run, [command(you, bot(s), true)]);
    return you.finish!;
  };
  const saved = (hand: Parameters<typeof time>[2]) => plans.map((_, round) => time(round, Infinity, hand) - time(round, 0.62, hand));
  const good = saved({ look: 6, lag: 7, wander: 0.08, line: 0.8 });
  // All but one: a slide caught wide at a crossing, with no marshals here, can cost a lot.
  expect(good.filter((seconds) => seconds > 1).length).toBeGreaterThan(4);
  // Even a shaky, late thumb gains on most of them.
  const shaky = saved({ look: 7, lag: 11, wander: 0.16, line: 0.4 });
  expect(shaky.filter((seconds) => seconds > 1).length).toBeGreaterThan(4);
}, 60_000);
test('letting go of Drift ends the slide and fires the boost; holding it keeps the slide alive', () => {
  const s = at(0);
  lineUp(s);
  s.count = 0;
  const you = s.race!.trucks[0];
  const on = track(s);
  for (let i = 0; i < 95; i++) tick(s, { ...hands(), aim: pointAt(on, you.s + 10).angle });
  const heading = you.heading;
  let boosted = false;
  for (let i = 0; i < 36; i++) tick(s, { ...hands(), aim: heading + 1.4, drift: true });
  expect(you.drifting).toBe(true);
  tick(s, { ...hands(), aim: you.heading, drift: true }); // pointed dead ahead for a moment
  expect(you.drifting).toBe(true);
  const charge = you.charge;
  expect(charge).toBeGreaterThan(0.4);
  tick(s, { ...hands(), aim: heading + 1.4 });
  boosted = s.race!.events.some((e) => e.kind === 'boost' && !e.truck);
  expect(you.drifting).toBe(false);
  expect(boosted).toBe(true);
  expect(you.boost).toBeGreaterThan(charge);
  expect(s.drifts).toBe(1);
});
test('holding Drift at a standstill drives off instead of backing up', () => {
  const s = at(0);
  lineUp(s);
  const input = command(s.race!.trucks[0], { ...hands(), turn: 1, drift: true }, false);
  expect(input).toEqual({ steer: 1, gas: true, brake: false, nitro: false });
});
test('the marshals bring back a truck that takes the wrong lane at a crossing', () => {
  const s = at(1);
  lineUp(s);
  s.count = 0;
  const on = track(s),
    you = s.race!.trucks[0];
  const far = pointAt(on, on.length / 2);
  Object.assign(you, { x: far.x, y: far.y, heading: far.angle });
  let back = false;
  for (let i = 0; i < 60 * 4 && !back; i++) {
    tick(s, hands());
    back = s.race!.events.some((e) => e.kind === 'reset' && !e.truck);
  }
  expect(back).toBe(true);
  expect(project(on, you, you.s).dist).toBeLessThan(2);
});

test('money, parts and points: a season adds up', () => {
  const s = initial();
  expect(buy(s, 'engine')).toBe(false);
  race(s, steady());
  const place = s.places[0],
    { prize, coins } = s.outcome!;
  expect(prize).toBe(purse(0, place));
  expect(s.cash).toBe(prize + coins * 5);
  expect(s.points[0]).toBe(POINTS[place - 1]);
  expect(buy(s, 'engine')).toBe(false); // not until you are in the garage
  carryOn(s);
  expect(s.round).toBe(1);
  const cash = s.cash;
  expect(buy(s, 'engine')).toBe(true);
  expect(s.cash).toBe(cash - PRICES[0]);
  s.cash = 9999;
  for (const part of parts) while (buy(s, part));
  expect(Object.values(s.upgrades)).toEqual([4, 4, 4, 4]);
  expect(price(s, 'nitro')).toBeNull();
  expect(valid(s)).toBe(true);
});
test('parts are worth having', () => {
  // Over every circuit and a few evenings, because one tumble is worth more than one part.
  const time = (level: number) => {
    let sum = 0;
    for (let round = 0; round < ROUNDS; round++)
      for (let seed = 0; seed < 4; seed++) {
        const s = at(round);
        s.upgrades = { engine: level, tyres: level, shocks: level, nitro: level };
        race(s, steady(seed));
        sum += s.outcome!.time!;
      }
    return sum / (ROUNDS * 4);
  };
  expect(time(0) - time(4)).toBeGreaterThan(200); // hundredths
}, 60_000);
test('six races make a season; winning it mirrors the lanes and sharpens the rivals, losing it does not', () => {
  const s = initial();
  season(s, expert);
  expect(s.phase).toBe('cup');
  expect(champion(s)).toBe(true);
  expect(table(s)[0]).toBe(0);
  expect(trial('mudpie')!.earned(s)).toBe(true);
  const { upgrades, best } = structuredClone(s);
  const lanes = track({ ...s, round: 0 });
  carryOn(s);
  expect(s).toMatchObject({ season: 2, cups: 1, round: 0, phase: 'garage', points: [0, 0, 0, 0], places: [], upgrades, best });
  expect(track(s)).not.toBe(lanes);
  for (const [i, r] of rivals(0, 1).entries()) expect(r.skill).toBeGreaterThan(rivals(0, 0)[i].skill);

  const lost = initial();
  for (let i = 0; i < ROUNDS; i++) {
    race(lost, asleep);
    carryOn(lost);
  }
  expect(champion(lost)).toBe(false);
  expect(trial('mudpie')!.earned(lost)).toBe(false);
  carryOn(lost);
  expect(lost).toMatchObject({ season: 2, cups: 0, phase: 'garage' });
  expect(track(lost)).toBe(lanes);
}, 30_000);
test('it is harder at the end of a season than at the start, and again after a cup', () => {
  const lead = (round: number, cups: number) => {
    let sum = 0;
    for (let seed = 0; seed < 3; seed++) sum += race(at(round, cups), learner(seed));
    return sum;
  };
  expect(lead(5, 0)).toBeGreaterThan(lead(0, 0));
  expect(lead(0, 3)).toBeGreaterThan(lead(0, 0));
}, 30_000);

test('a race saved part way carries on exactly as it would have', () => {
  const s = at(2);
  lineUp(s);
  expect(s.count).toBe(COUNT);
  const drive = steady(3);
  for (let i = 0; i < 900; i++) tick(s, s.count > 0 ? hands() : drive(s));
  const copy = JSON.parse(JSON.stringify(snapshot(s)));
  expect(valid(copy)).toBe(true);
  const [a, b] = [steady(4), steady(4)];
  for (let i = 0; i < 600; i++) {
    tick(s, a(s));
    tick(copy, b(copy));
  }
  expect(snapshot(copy)).toEqual(snapshot(s));
});
test('every state on the way through a season is a valid save', () => {
  const s = initial();
  let checked = 0;
  for (let i = 0; i < ROUNDS; i++) {
    shop(s);
    expect(valid(snapshot(s))).toBe(true);
    race(s, novice(i), (now) => {
      if (now.race && Math.round(now.race.time / STEP) % 97 === 0) {
        const copy = snapshot(now);
        if (!valid(copy)) throw Error(`Refused its own save at ${now.race.time.toFixed(2)} s of race ${i + 1}`);
        checked++;
      }
    });
    expect(valid(snapshot(s))).toBe(true);
    carryOn(s);
    expect(valid(snapshot(s))).toBe(true);
  }
  expect(checked).toBeGreaterThan(200);
}, 30_000);
test('a backup cannot smuggle in anything that could not have happened', () => {
  const s = at(1);
  lineUp(s);
  for (let i = 0; i < 500; i++) tick(s, s.count > 0 ? hands() : steady(0)(s));
  const good = snapshot(s);
  expect(valid(good)).toBe(true);
  const bad: [string, (x: any) => void][] = [
    ['a stranger', (x) => (x.kind = 'mudpie-2')],
    ['an extra field', (x) => (x.note = '<img src=x onerror=alert(1)>')],
    ['markup for a number', (x) => (x.cash = '<b>9</b>')],
    ['a negative purse', (x) => (x.cash = -1)],
    ['half a coin', (x) => (x.cash = 0.5)],
    ['no such part', (x) => (x.upgrades.wings = 1)],
    ['a fifth step', (x) => (x.upgrades.engine = 5)],
    ['a different truck in the race', (x) => (x.race.trucks[0].upgrades.engine = 4)],
    ['a rival put to sleep', (x) => (x.race.trucks[1].ai.skill = 0)],
    ['a rival gone', (x) => x.race.trucks.pop()],
    ['off the map', (x) => (x.race.trucks[0].x = 900)],
    ['not a number', (x) => (x.race.trucks[0].vx = null)],
    ['a bottle too big', (x) => (x.race.trucks[0].nitro = 50)],
    ['more laps done than there are', (x) => (x.race.trucks[0].progress = 1e6)],
    ['home without a flag', (x) => (x.race.trucks[0].finish = 3)],
    ['fewer laps', (x) => (x.race.laps = 1)],
    ['lighter gravity', (x) => (x.race.rules.gravity = 2)],
    ['an event list', (x) => (x.race.events = [{ kind: 'finish', truck: 0, value: 1 }])],
    ['a race nobody lined up for', (x) => (x.phase = 'garage')],
    ['no race', (x) => (x.race = null)],
    ['points from nowhere', (x) => (x.points[0] += 3)],
    ['places from nowhere', (x) => (x.places = [1])],
    ['a seventh race', (x) => (x.round = 6)],
    ['cups before seasons', (x) => (x.cups = 4)],
    ['unknown steering', (x) => (x.steering = 'tiller')],
    ['an impossible lap record', (x) => (x.best[0] = 0)],
    ['an unknown layout', (x) => (x.layout = 3)],
    ['a tumble that never ends', (x) => (x.spills[0].left = 60)],
    ['a new kind of tumble', (x) => (x.spills[1].kind = '<b>')],
    ['a truck with no tumble to speak of', (x) => x.spills.pop()],
  ];
  for (const [what, spoil] of bad) {
    const copy = structuredClone(good);
    spoil(copy);
    if (valid(copy)) throw Error(`Accepted ${what}`);
  }
  for (const junk of [null, 1, 'x', [], {}, { kind: 'mudpie-1' }]) expect(valid(junk)).toBe(false);
  const done = initial();
  race(done, steady());
  expect(valid(done)).toBe(true);
  done.outcome!.prize = 5000;
  expect(valid(done)).toBe(false);
});
test('records survive a backup, and New game keeps the truck’s lap times but not the truck', () => {
  const s = initial();
  race(s, expert());
  const book = empty();
  book.slots['solo:mudpie'] = checkpoint(mudpie, create(mudpie, 'solo'), snapshot(s));
  const loaded = decode(JSON.stringify(book), games).slots['solo:mudpie'];
  expect(loaded.state).toEqual(snapshot(s));
  expect(bestLabel('mudpie', loaded.record!)).toBe('Best 1 win');
  s.steering = 'wheel';
  const fresh = restart(s);
  expect(fresh).toEqual({ ...initial(), best: s.best, steering: 'wheel', drifts: s.drifts });
  expect(valid(fresh)).toBe(true);
});
test('the flag waits for you, but not for ever', () => {
  const s = at(0);
  lineUp(s);
  s.count = 0;
  let waited = 0;
  while (s.phase === 'race') {
    if (s.race!.finished.length === 3) waited += STEP;
    tick(s, hands());
  }
  expect(waited).toBeGreaterThan(29);
  expect(waited).toBeLessThan(31);
});

const phone = { top: 59, right: 0, bottom: 34, left: 0 },
  side = { top: 0, right: 59, bottom: 21, left: 59 },
  bare = { top: 0, right: 0, bottom: 0, left: 0 };
test('the whole field is on the glass at every size, and a truck is never a speck', () => {
  for (const [w, h, inset, touch, least] of [
    [393, 852, phone, true, 25], [852, 393, side, true, 25], [375, 667, bare, true, 23], [667, 375, bare, true, 21], [320, 568, bare, true, 18],
    [430, 932, phone, true, 27], [820, 1180, bare, true, 45], [1180, 820, bare, true, 43], [1440, 900, bare, false, 55], [1024, 640, bare, false, 36], [2560, 1300, bare, false, 80],
  ] as const) {
    const v = frame(w, h, inset, touch);
    for (const p of [{ x: 0, y: 0 }, { x: FIELD.w, y: 0 }, { x: 0, y: FIELD.h }, { x: FIELD.w, y: FIELD.h }]) {
      expect(v.x(p)).toBeGreaterThanOrEqual(inset.left);
      expect(v.x(p)).toBeLessThanOrEqual(w - inset.right);
      expect(v.y(p)).toBeGreaterThanOrEqual(inset.top);
      expect(v.y(p)).toBeLessThanOrEqual(h);
      const q = v.back(v.x(p), v.y(p));
      expect(Math.hypot(q.x - p.x, q.y - p.y)).toBeLessThan(1e-6);
    }
    expect(v.turned).toBe(h > w);
    expect(5.8 * v.k).toBeGreaterThan(least);
    // Thumbs rest beside or below the field, not on it.
    if (touch && v.turned && h > 600) expect(h - inset.bottom - v.top - v.tall).toBeGreaterThan(85);
    if (touch && !v.turned) expect(v.left - inset.left).toBeGreaterThan(58);
    // A thumb pointing up the glass always means up the glass.
    const up = v.world(-Math.PI / 2);
    const from = { x: 60, y: 40 },
      to = { x: 60 + Math.cos(up), y: 40 + Math.sin(up) };
    expect(v.y(to) - v.y(from)).toBeCloseTo(-v.k);
    expect(v.x(to) - v.x(from)).toBeCloseTo(0);
  }
});
test('the one-line coach keeps clear of the lanes on an upright phone', () => {
  const v = frame(393, 852, phone, true);
  for (let i = 0; i < ROUNDS; i++) {
    const on = circuit(i);
    const { x, y } = clearing(v, on, 372, 32);
    for (let a = -1; a <= 1; a += 0.1) expect(project(on, v.back(x + a * 180, y - 12)).dist).toBeGreaterThan(on.width / 2 - 1);
  }
});
test('half the glass steers and the rest is two or three zones with no gaps', () => {
  const seen = (upright: boolean, auto: boolean) => {
    const [w, h] = upright ? [393, 852] : [852, 393];
    const share: Record<string, number> = {};
    for (let x = 2; x < w; x += 4) for (let y = 2; y < h; y += 4) share[zoneAt(x, y, w, h, upright, auto)] = (share[zoneAt(x, y, w, h, upright, auto)] ?? 0) + 16 / (w * h);
    return share;
  };
  for (const upright of [true, false]) {
    const two = seen(upright, true),
      three = seen(upright, false);
    expect(Object.keys(two).sort()).toEqual(['drift', 'nitro', 'steer']);
    expect(two.steer).toBeCloseTo(0.5, 1);
    expect(two.drift).toBeCloseTo(0.25, 1);
    expect(Object.keys(three).sort()).toEqual(['drift', 'gas', 'nitro', 'steer']);
    expect(Math.min(...Object.values(three))).toBeGreaterThan(0.14);
  }
  expect(zoneAt(800, 380, 852, 393, false, true)).toBe('drift');
  expect(zoneAt(800, 60, 852, 393, false, true)).toBe('nitro');
  expect(zoneAt(220, 800, 393, 852, true, true)).toBe('drift');
  expect(zoneAt(380, 800, 393, 852, true, true)).toBe('nitro');
});
test('a truck left to itself is caught by the flag and earns no points or money, race after race', () => {
  const s = initial();
  for (let round = 0; round < ROUNDS; round++) {
    expect(race(s, asleep)).toBe(4);
    expect([s.outcome!.prize, s.outcome!.coins, s.cash, s.points[0]]).toEqual([0, 0, 0, 0]);
    expect(verdict(s)[0]).toBe('Out of time');
    expect(gains(s.outcome!)[0]).toBe(0);
    expect(valid(structuredClone(s))).toBe(true);
    carryOn(s); // never a dead end
    expect(valid(structuredClone(s))).toBe(true);
  }
  expect(s.phase).toBe('cup');
  // Points can only be missing for races that ended last.
  const x = initial();
  expect(race(x, steady())).not.toBe(4);
  x.points = x.points.map((p, i) => (i === x.outcome!.order[3] ? p - 2 : p));
  expect(valid(x)).toBe(false);
}, 60_000);
test('caught by the flag with half the laps done still counts', () => {
  for (const [laps, paid] of [[1, false], [2, true]] as const) {
    const s = initial();
    lineUp(s);
    // Race 1 is three laps; put the driver just past the given lap as the flag falls.
    s.count = 0;
    s.race!.trucks[0].progress = circuit(0, false).length * laps + 1;
    // The flag only falls once all three rivals are home.
    s.race!.finished = [1, 2, 3];
    for (const i of s.race!.finished) s.race!.trucks[i].finish = 0;
    finish(s);
    expect(s.outcome!.time).toBeNull();
    expect([s.outcome!.prize > 0, s.points[0] > 0, s.cash > 0]).toEqual([paid, paid, paid]);
    expect(valid(structuredClone(s))).toBe(true);
  }
});

/** A save written by the game as it was before the circuits were rebuilt: part way round race 2. */
const early = '{"kind":"mudpie-1","season":1,"cups":0,"round":1,"phase":"race","cash":140,"upgrades":{"engine":0,"tyres":0,"shocks":0,"nitro":0},"points":[10,7,4,2],"places":[1],"best":[6053,null,null,null,null,null],"steering":"point","autoGas":true,"drifts":33,"outcome":null,"count":0,"race":{"time":11.783333333333498,"laps":6,"rules":{"gravity":22,"tricks":false},"trucks":[{"upgrades":{"engine":0,"tyres":0,"shocks":0,"nitro":0},"nitro":0,"cash":1,"s":321.48103580333543,"progress":321.48103580333543,"finish":null,"pace":1,"ai":null,"x":65.82227593033417,"y":44.98526639110638,"heading":2.276425502802949,"squashV":2.392840212212795e-09,"squash":-5.712005794016258e-10,"spin":0,"pitch":0,"z":0,"vz":0,"vy":25.845147864696308,"vx":-22.344800478673285,"wrong":0,"crash":0,"boost":0.6118979744348452,"charge":0,"drifting":false,"air":false},{"upgrades":{"engine":0,"tyres":0,"shocks":0,"nitro":0},"nitro":1.2166666666666694,"cash":1,"s":295.6683984427717,"progress":295.6683984427717,"finish":null,"pace":0.919766364263086,"ai":{"skill":0.46,"drift":true,"slow":0,"reverse":0,"tries":0,"mark":291.6521894133556,"since":0.09999999999999999},"x":79.33887987797722,"y":22.973195361875817,"heading":2.158066390970802,"squashV":1.0406864846229637e-10,"squash":-6.690981288705458e-12,"spin":0,"pitch":0,"z":0,"vz":0,"vy":29.577723240834114,"vx":-20.568439017660793,"wrong":0,"crash":0,"boost":1.3445573040278316,"charge":0,"drifting":false,"air":false},{"upgrades":{"engine":0,"tyres":0,"shocks":0,"nitro":0},"nitro":1.3000000000000025,"cash":0,"s":287.5657123687631,"progress":287.5657123687631,"finish":null,"pace":0.9118783034237194,"ai":{"skill":0.32,"drift":true,"slow":0,"reverse":0,"tries":0,"mark":286.1504665738661,"since":0.03333333333333333},"x":84.39296410369239,"y":16.92334574149972,"heading":2.1043952433348534,"squashV":2.3903013786674652e-09,"squash":-5.626337161728036e-13,"spin":0,"pitch":0,"z":0,"vz":0,"vy":20.275511811131654,"vx":-20.035261161226803,"wrong":0,"crash":0,"boost":1.4018745154337824,"charge":0,"drifting":false,"air":false},{"upgrades":{"engine":0,"tyres":0,"shocks":0,"nitro":0},"nitro":1.916666666666667,"cash":0,"s":290.96130875606843,"progress":290.96130875606843,"finish":null,"pace":0.8814618375221587,"ai":{"skill":0.18,"drift":true,"slow":0,"reverse":0,"tries":0,"mark":290.40860185156214,"since":0},"x":81.66143975998048,"y":18.87149721644474,"heading":2.084814588448954,"squashV":-1.9456614236698815e-10,"squash":1.1387373039094993e-10,"spin":0,"pitch":0,"z":0,"vz":0,"vy":27.115035523362554,"vx":-19.165099349421162,"wrong":0,"crash":0,"boost":1.3867917981701798,"charge":0,"drifting":false,"air":false}],"pickups":[2.5999999999999206,0,4.71666666666658,0,9.13333333333329],"crushed":[false,true],"finished":[],"events":[]}}';
test('a save from the earlier circuits still loads: season, money and parts kept, the race goes back to the grid', () => {
  const old = JSON.parse(early);
  expect(valid(old)).toBe(true);
  const book = empty();
  book.slots['solo:mudpie'] = checkpoint(mudpie, create(mudpie, 'solo'), old);
  expect(decode(JSON.stringify(book), games).slots['solo:mudpie'].state).toEqual(old);
  const now = upgrade(structuredClone(old));
  expect(valid(now)).toBe(true);
  expect(now).toMatchObject({ season: 1, round: 1, cash: 140, points: [10, 7, 4, 2], places: [1], phase: 'race', count: COUNT });
  expect(now.best).toEqual([null, null, null, null, null, null]); // the laps are not the same laps
  expect(now.race!.laps).toBe(plans[1].laps);
  expect(upgrade(now)).toBe(now);
  expect(valid(restart(old))).toBe(true);
  race(now, steady());
  expect(now.outcome!.time).not.toBeNull();
});

// What the rebuild is for. Each of these failed on the circuits and drivers that came before it.
/** Runs a race and keeps count: who got tipped over, how strung out they were, what changed hands. */
function watch(s: Mudpie, bot: ReturnType<typeof steady>) {
  const wipes = [0, 0, 0, 0],
    down = [0, 0, 0, 0],
    fell = [-9, -9, -9, -9];
  let spread = 0,
    ticks = 0,
    longest = 0,
    afterTumble = 0,
    order: number[] = [];
  race(s, bot, ({ race: r }) => {
    if (!r) return;
    r.trucks.forEach((t, i) => {
      if (t.crash > 0.5 && !down[i]) {
        wipes[i]++;
        fell[i] = r.time;
      }
      down[i] = t.crash > 0 ? down[i] + STEP : 0;
      longest = Math.max(longest, down[i]);
    });
    const now = standings(r);
    // Places lost by somebody who has just been tipped over.
    if (order.length && fell.some((at, i) => r.time - at < 2 && now.indexOf(i) > order.indexOf(i))) afterTumble++;
    order = now;
    if (r.time < 6 || r.finished.length) return;
    const along = r.trucks.map((t) => t.progress);
    spread += Math.max(...along) - Math.min(...along);
    ticks++;
  });
  return { wipes, longest, afterTumble, spread: spread / ticks };
}

test('every circuit is busy all the way round, with a short cut', () => {
  for (let round = 0; round < ROUNDS; round++) {
    const on = circuit(round);
    expect(on.forks.length).toBeGreaterThan(0);
    expect(on.hazards.length).toBeGreaterThan(4);
    expect(on.ramps.length).toBeGreaterThan(1);
    const along = [...on.ramps, ...on.patches, ...on.pickups, ...on.obstacles, ...on.hazards].map((thing) => project(on, thing).s).sort((a, b) => a - b);
    const gaps = along.map((s, i) => (i + 1 < along.length ? along[i + 1] : along[0] + on.length) - s);
    expect(Math.max(...gaps)).toBeLessThan(40);
  }
});
test('the field strings out on every circuit, and places change hands when somebody goes over', () => {
  let swaps = 0;
  for (let round = 0; round < ROUNDS; round++) {
    let spread = 0;
    for (let seed = 0; seed < 3; seed++) {
      const seen = watch(at(round), learner(seed));
      spread += seen.spread / 3;
      swaps += seen.afterTumble;
    }
    expect(spread).toBeGreaterThan(80); // metres, first to last; the old pack rode within 20 to 50
  }
  expect(swaps).toBeGreaterThan(10);
}, 60_000);
test('you and the rivals all get tipped over, and are driving again within two seconds', () => {
  const total = [0, 0, 0, 0];
  for (let round = 0; round < ROUNDS; round++) {
    const seen = watch(at(round), steady(round));
    seen.wipes.forEach((n, i) => (total[i] += n));
    expect(seen.wipes.reduce((a, b) => a + b)).toBeGreaterThan(0);
    expect(seen.longest).toBeLessThan(2);
  }
  for (const n of total) expect(n).toBeGreaterThan(5);
}, 60_000);
test('flat out down the middle without looking is not the way to win a season', () => {
  let cups = 0,
    late = 0;
  for (let seed = 0; seed < 8; seed++) {
    const s = initial();
    for (let round = 0; round < ROUNDS; round++) {
      shop(s);
      const place = race(s, railway(seed * ROUNDS + round));
      if (round > 2 && place === 1) late++;
      carryOn(s);
    }
    if (champion(s)) cups++;
  }
  expect(cups).toBeLessThan(3); // it used to take seven in eight
  expect(late).toBeLessThan(8); // of the 24 races in the second half
}, 120_000);
