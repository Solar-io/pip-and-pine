// Thumbs and keys become truck controls. The same path serves the screen, the keyboard and the test drivers.
import { type Input, type Truck, clamp, wrapAngle } from '../trucks';

export interface Pad {
  aim: number | null; // the way the thumb points, as a world heading
  turn: number; // steering wheel, -1 to 1, right positive
  gas: boolean;
  brake: boolean;
  drift: boolean;
  nitro: boolean;
}
export const hands = (): Pad => ({ aim: null, turn: 0, gas: false, brake: false, drift: false, nitro: false });

const LEAD = 0.7; // how much of the sideways slip it makes up for
export const forward = (t: Truck) => t.vx * Math.cos(t.heading) + t.vy * Math.sin(t.heading);

/**
 * Drift slides only once the truck is turning at speed, so holding it early costs nothing;
 * letting go straightens up, which fires the boost. Only the brake key ever backs up.
 */
export function command(t: Truck, pad: Pad, autoGas: boolean): Input {
  const v = forward(t);
  // The thumb says where to go, not where to face: in a slide the nose turns in further to carry the truck there.
  const slip = v > 5 ? clamp(wrapAngle(Math.atan2(t.vy, t.vx) - t.heading), -0.9, 0.9) * (t.drifting ? LEAD : 0.2) : 0;
  let steer = pad.aim === null ? clamp(pad.turn, -1, 1) : clamp(wrapAngle(pad.aim - t.heading - slip) * 2.6, -1, 1);
  const slide = pad.drift || pad.brake;
  if (t.drifting && !slide) steer = 0; // released: one straight tick ends the slide
  // Held: the slide lasts as long as the thumb does, even for a moment pointed straight on.
  else if (t.drifting && pad.drift && Math.abs(steer) < 0.2) steer = 0.2 * Math.sign(wrapAngle(t.heading - Math.atan2(t.vy, t.vx)) || 1);
  const brake = t.drifting ? slide : pad.brake || (pad.drift && v > 13 && Math.abs(steer) > 0.35);
  // Backing out, the tail swings the way the thumb points.
  if (v < -1 && pad.aim !== null) steer = -steer;
  return { steer, gas: autoGas || pad.gas || pad.drift, brake, nitro: pad.nitro };
}
