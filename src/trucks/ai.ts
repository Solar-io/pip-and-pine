// AI drivers. Call once per tick before step(); it only reads/writes the truck's `ai` and `pace`.
import { type Track, clamp, pointAt, wrapAngle } from './track';
import { type Input, type Race, STEP, idle, resetTruck, topSpeed } from './sim';

/**
 * Inputs for AI truck `i`. `rival` is the player's truck index: the AI's engine is
 * nudged by at most +/-6% to stay near them, and it leans into them when alongside.
 */
export function aiInput(track: Track, race: Race, i: number, rival?: number, dt = STEP): Input {
  const t = race.trucks[i];
  const ai = t.ai;
  if (!ai) return idle;
  const other = rival === undefined || rival === i ? undefined : race.trucks[rival];
  const gap = other ? clamp((other.progress - t.progress) / 60, -1, 1) : 0;
  t.pace = 0.88 + ai.skill * 0.12 + gap * 0.06;

  const speed = Math.hypot(t.vx, t.vy);
  // stuck or lost: back out, then give up and reset
  if (t.progress > ai.mark + 4) {
    ai.mark = t.progress;
    ai.since = ai.tries = 0;
  } else ai.since += dt;
  ai.slow = race.time > 2 && speed < 3 && !t.air ? ai.slow + dt : 0;
  if (ai.since > 5 || ai.tries > 2) {
    resetTruck(track, race, i);
    ai.since = ai.tries = ai.slow = ai.reverse = 0;
  } else if (ai.slow > 0.8) {
    ai.reverse = 0.8;
    ai.slow = 0;
    ai.tries++;
  }

  const here = pointAt(track, t.s);
  const reach = 5 + speed * 0.35;
  const near = pointAt(track, t.s + reach);
  const far = pointAt(track, t.s + reach + 6 + speed * 0.5);
  const bend = wrapAngle(far.angle - here.angle);
  // racing line: hug the inside of the coming bend
  const line = clamp(bend, -1, 1) * track.width * 0.22 * ai.skill;
  let tx = near.x - Math.sin(near.angle) * line;
  let ty = near.y + Math.cos(near.angle) * line;
  if (other && Math.hypot(other.x - t.x, other.y - t.y) < 7) {
    tx += (other.x - tx) * 0.25 * ai.skill;
    ty += (other.y - ty) * 0.25 * ai.skill;
  }
  const aim = Math.atan2(ty - t.y, tx - t.x);

  if (ai.reverse > 0) {
    ai.reverse -= dt;
    return { steer: -Math.sign(wrapAngle(aim - t.heading)), gas: false, brake: true, nitro: false };
  }
  if (t.air) {
    const g = race.rules.gravity;
    const hang = (t.vz + Math.sqrt(Math.max(0, t.vz * t.vz + 2 * g * t.z))) / g;
    const turned = Math.abs(t.pitch);
    const flip =
      race.rules.tricks &&
      ai.skill >= 0.7 &&
      turned < Math.PI * 1.8 &&
      (turned > 0.1 || hang > (Math.PI * 2) / 7 + 0.15);
    return { steer: 0, gas: true, brake: flip, nitro: false };
  }

  // steer the direction of travel, not just the nose, when sliding
  const travel = speed > 5 ? Math.atan2(t.vy, t.vx) : t.heading;
  const slip = clamp(wrapAngle(travel - t.heading), -0.8, 0.8);
  let steer = clamp(wrapAngle(aim - t.heading - slip * (t.drifting ? 0.5 : 0.2)) * 2.8, -1, 1);
  const slide = ai.drift && speed > 15 && Math.abs(bend) > 0.6 && Math.abs(steer) > 0.4 && !t.drifting;
  if (t.drifting && Math.abs(bend) < 0.25 && Math.abs(wrapAngle(aim - travel)) < 0.15) steer = 0;
  // brake for bends too tight for the speed; weaker drivers brake earlier
  const limit = topSpeed(t.upgrades) * clamp(1.5 - Math.abs(bend) * (0.55 - ai.skill * 0.2), 0.45, 2);
  const brake = slide || (!t.drifting && speed > limit);
  return {
    steer,
    gas: slide || !brake,
    brake,
    nitro: ai.skill > 0.3 && Math.abs(bend) < 0.2 && Math.abs(steer) < 0.25 && t.nitro > 0.2,
  };
}
