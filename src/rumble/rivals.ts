// The other five drivers. Each has a line, a nerve and a temper of their own, takes or ducks
// the side road, dodges what they happen to see and gets things wrong now and then. Everything
// is worked out from the race as it stands, so a saved race carries on exactly.
import { STEP, clamp, idle, resetTruck, topSpeed, wrapAngle, type Input, type Race } from '../trucks';
import { hang } from './race';
import { ahead, cutPoint, fireAt, hazardAt, mouth, onCut, type Course } from './tracks';

interface Nature {
  line: number; // where they like to run, -1 to 1 across the road
  weave: number; // how much they wander from it
  dare: number; // side roads, flips and late braking
  temper: number; // leaning on whoever is alongside
  clumsy: number; // how often something goes wrong
  engine: number; // a truck that is simply quicker or slower
}
// By seat on the grid. The one on the third row in a boss race is the boss: see `career`.
const natures: Nature[] = [
  { line: -0.45, weave: 0.1, dare: 0.15, temper: 0.1, clumsy: 0.5, engine: -0.006 }, // steady
  { line: 0.5, weave: 0.3, dare: 0.85, temper: 0.3, clumsy: 1.3, engine: 0.004 }, // wild
  { line: 0, weave: 0.15, dare: 0.5, temper: 0.9, clumsy: 0.9, engine: -0.002 }, // bully
  { line: -0.2, weave: 0.5, dare: 0.35, temper: 0.2, clumsy: 1.6, engine: -0.008 }, // wanderer
  { line: 0.25, weave: 0.1, dare: 0.65, temper: 0.55, clumsy: 0.7, engine: 0.006 }, // sharp
  { line: -0.1, weave: 0.1, dare: 0.7, temper: 0.6, clumsy: 0.5, engine: 0.01 },
];
/** 0 to 1, the same every time for the same three numbers. */
export function chance(a: number, b: number, c: number) {
  const n = Math.sin(a * 127.1 + b * 311.7 + c * 74.7 + 13.37) * 43758.5453;
  return n - Math.floor(n);
}

/** Buttons for rival `i`. `me` is the player's seat; `bite` 0..1 is how hard the town races. */
export function drive(track: Course, race: Race, i: number, me: number, bite: number): Input {
  const t = race.trucks[i];
  const ai = t.ai!;
  const who = natures[i];
  const lap = Math.floor(t.progress / track.length);
  // Their own pace, and only a nudge when somebody is a very long way adrift.
  const gap = race.trucks[me].progress - t.progress;
  const far = Math.sign(gap) * clamp((Math.abs(gap) - 90) / 200, 0, 1);
  // Company at the back: the two slowest hang back for somebody slower still. The leaders never wait.
  // 0.72 keeps the slowest night (ease 0.78) inside what a saved race allows.
  const wait = gap < 0 && i < 2 ? clamp((-gap - 25) / 90, 0, 1) * 0.26 : 0;
  t.pace = Math.max(0.72, 0.868 + ai.skill * 0.125 + who.engine + (wait ? -wait : far * 0.055));

  const speed = Math.hypot(t.vx, t.vy);
  // stuck or lost: back out, then give up and reset
  if (t.crash > 0) ai.slow = ai.since = 0;
  else if (t.progress > ai.mark + 4) {
    ai.mark = t.progress;
    ai.since = ai.tries = 0;
  } else ai.since += STEP;
  ai.slow = race.time > 2 && speed < 3 && !t.air && t.crash <= 0 ? ai.slow + STEP : 0;
  if (ai.since > 5 || ai.tries > 2) {
    resetTruck(track, race, i);
    ai.since = ai.tries = ai.slow = ai.reverse = 0;
  } else if (ai.slow > 0.8) {
    ai.reverse = 0.8;
    ai.slow = 0;
    ai.tries++;
  }

  // Every few seconds, a chance of a moment's foolishness.
  const spell = Math.floor((race.time + i * 1.9) / 4);
  const goof = chance(i, spell, track.length) < who.clumsy * (0.22 - ai.skill * 0.13);

  const reach = 6 + speed * 0.36;
  const side = onCut(track, t);
  const taking = !side && chance(i, lap, 5) < who.dare * 0.85 ? mouth(track, t) : undefined;
  const near = side ? cutPoint(track, side.cut, side.run + reach) : taking ? cutPoint(track, taking.cut, reach - taking.into) : ahead(track, t, reach);
  const further = side ? cutPoint(track, side.cut, side.run + reach + 6 + speed * 0.5) : taking ? cutPoint(track, taking.cut, reach - taking.into + 6 + speed * 0.5) : ahead(track, t, reach + 6 + speed * 0.5);
  const here = side ? side.angle : taking ? cutPoint(track, taking.cut, -taking.into).angle : ahead(track, t, 0).angle;
  const bend = wrapAngle(further.angle - here);
  const width = side ? side.cut.width : taking ? taking.cut.width : track.width;

  // Across the road: their own line, the inside of the bend, then round anything in the way.
  const room = width / 2 - 2.2;
  let off = who.line * room * 0.7 + Math.sin(t.progress * 0.031 + i * 2.1) * who.weave * room + clamp(bend, -1, 1) * room * 0.75 * ai.skill;
  if (side || taking) off *= 0.25;
  if (goof) off += Math.sin(race.time * 4 + i) * room * 0.8;
  const cos = Math.cos(near.angle),
    sin = Math.sin(near.angle);
  const avoid = (x: number, y: number, r: number, seen: boolean) => {
    const fore = (x - t.x) * cos + (y - t.y) * sin;
    if (!seen || fore < 1 || fore > 10 + speed * 0.75) return;
    const at = (y - near.y) * cos - (x - near.x) * sin; // across the road from the middle
    const clear = r + 2.4;
    if (Math.abs(off - at) < clear) off = at > 0 ? at - clear : at + clear;
  };
  const sharp = 0.62 + ai.skill * 0.36 - (goof ? 0.6 : 0);
  track.hazards.forEach((h, n) => {
    if (h.kind === 'fire' && fireAt(h, race.time + 0.6) === 0) return;
    const at = hazardAt(h, race.time + Math.hypot(h.x - t.x, h.y - t.y) / Math.max(8, speed));
    avoid(at.x, at.y, h.r, chance(i, lap * 31 + n, 2) < sharp);
  });
  track.obstacles.forEach((o, n) => !race.crushed[n] && ai.skill < 0.45 && avoid(o.x, o.y, o.r, chance(i, n, 3) < sharp));
  off = clamp(off, -room, room);

  let tx = near.x - sin * off,
    ty = near.y + cos * off;
  // A bully with somebody alongside turns in on them.
  if (who.temper > 0.4 && t.crash <= 0)
    race.trucks.forEach((o, k) => {
      if (k === i || Math.hypot(o.x - t.x, o.y - t.y) > 6.5 || chance(i, spell, k) > who.temper * (0.15 + bite * 0.7)) return;
      tx += (o.x - tx) * 0.8;
      ty += (o.y - ty) * 0.8;
    });
  const aim = Math.atan2(ty - t.y, tx - t.x);

  if (ai.reverse > 0) {
    ai.reverse -= STEP;
    return { steer: -Math.sign(wrapAngle(aim - t.heading)), gas: false, brake: true, nitro: false };
  }
  if (t.crash > 0) return idle;
  if (t.air) {
    const turned = Math.abs(t.pitch);
    const flip = who.dare > 0.55 && ai.skill > 0.25 && turned < Math.PI * 1.8 && (turned > 0.1 || hang(t) > (goof ? 0.8 : 1.12));
    return { steer: 0, gas: true, brake: flip && !(goof && turned > 4.6), nitro: false };
  }
  const travel = speed > 5 ? Math.atan2(t.vy, t.vx) : t.heading;
  const slip = clamp(wrapAngle(travel - t.heading), -0.8, 0.8);
  let steer = clamp(wrapAngle(aim - t.heading - slip * (t.drifting ? 0.5 : 0.2)) * 2.8, -1, 1);
  const slide = ai.drift && speed > 15 && Math.abs(bend) > 0.6 && Math.abs(steer) > 0.4 && !t.drifting;
  if (t.drifting && Math.abs(bend) < 0.25 && Math.abs(wrapAngle(aim - travel)) < 0.15) steer = 0;
  const limit = topSpeed(t.upgrades) * clamp(1.5 - Math.abs(bend) * (0.56 - ai.skill * 0.2 - who.dare * 0.05), 0.45, 2);
  // A hairpin is braked for before it arrives.
  const coming = Math.abs(wrapAngle(ahead(track, t, 8 + speed * 1.05).angle - here));
  const hairpin = !side && !taking && coming > 1.7 && speed > 19 + who.dare * 4 + ai.skill * 3;
  const brake = slide || (!goof && !t.drifting && (speed > limit || hairpin));
  return {
    steer,
    gas: slide || !brake,
    brake,
    nitro: (ai.skill > 0.25 || who.dare > 0.6) && Math.abs(bend) < (goof ? 0.8 : 0.24) && Math.abs(steer) < 0.35 && t.nitro > 0.2 && (gap < 40 || who.dare > 0.4),
  };
}
