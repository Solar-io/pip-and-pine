// The camera truck: behind and above, leaning into the next bend so the road ahead is always
// in shot, dropping back for a jump and shaking for a crash.
import { wrapAngle, type Track, type Truck } from '../../trucks';
import { ahead as down } from '../tracks';
import { ease, mix, type V3 } from './math';
import type { At } from './pose';

export interface Shot {
  eye: V3;
  at: V3;
  fov: number;
  lean: number;
  shift?: [number, number]; // moves the whole picture, right and up, in half screens
}
export function createCamera(calm = false) {
  let yaw = 0,
    back = 11,
    high = 6,
    wide = 0,
    shake = 0,
    lean = 0,
    height = 0,
    fresh = true;
  let clock = 0;
  return {
    cut: () => void (fresh = true),
    jolt: (n: number) => void (shake = Math.min(1, Math.max(shake, calm ? n * 0.25 : n))),
    /** Follow one truck through a race. `tall` is a phone held upright. */
    chase(t: Truck, at: At, track: Track, aspect: number, dt: number): Shot {
      clock += dt;
      const tall = aspect < 1;
      const speed = Math.hypot(t.vx, t.vy);
      const travel = speed > 4 ? Math.atan2(t.vy, t.vx) : at.heading;
      const ahead = wrapAngle(down(track, t, 12 + speed * 0.75).angle - travel);
      // Halfway between the nose and the way it is really going, plus a look round the corner.
      const nose = t.air || t.wrong > 0.3 ? 0 : wrapAngle(at.heading - travel) * 0.42;
      const bend = Math.abs(ahead) < 2.4 ? Math.max(-0.9, Math.min(0.9, ahead)) * (tall ? 0.34 : 0.26) : 0;
      const want = travel + nose + bend;
      const fast = Math.min(1, speed / 34);
      const kick = t.boost > 0 ? 1 : 0;
      const far = (tall ? 12.6 : 10.4) + (t.air ? 2 : 0) + fast * 0.8;
      const up = (tall ? 8 : 5.3) + (t.air ? 0.4 : 0);
      if (fresh) {
        yaw = want;
        back = far;
        high = up;
        height = at.z;
        fresh = false;
      }
      yaw += wrapAngle(want - yaw) * ease(t.air ? 2.2 : 5.2, dt);
      back = mix(back, far, ease(3, dt));
      high = mix(high, up, ease(3, dt));
      height = mix(height, at.z, ease(t.air ? 5 : 9, dt));
      wide = mix(wide, kick + (speed > 31 ? 0.6 : 0), ease(4, dt));
      lean = mix(lean, calm ? 0 : wrapAngle(want - yaw) * -0.09, ease(4, dt));
      shake = Math.max(0, shake - dt * 2.6);
      const c = Math.cos(yaw),
        s = Math.sin(yaw);
      const j = shake * shake * 0.55;
      const jx = Math.sin(clock * 71) * j,
        jy = Math.sin(clock * 93 + 1) * j;
      const lead = tall ? 7.2 : 6.2;
      return {
        eye: [at.x - c * back - s * jx, height * 0.72 + high + jy, at.y - s * back + c * jx],
        at: [at.x + c * lead, height * 0.86 + (tall ? 0.1 : 1.1) + jy * 0.4, at.y + s * lead],
        fov: ((tall ? 66 : 53) + wide * 6) * (Math.PI / 180),
        lean,
      };
    },
    /** A slow walk round one truck, for the garage, the grid and the podium. */
    around(at: At, angle: number, near: number, up: number, aspect: number, free: [number, number]): Shot {
      fresh = true;
      // `free` is the share of the screen no panel covers, at the left and top. Fill that part.
      const fov = (aspect < 1 ? 44 : 36) * (Math.PI / 180),
        half = Math.tan(fov / 2);
      const far = Math.max(near, 3.35 / (half * aspect * free[0]), 2.5 / (half * free[1]));

      const a = at.heading + angle;
      const eye: V3 = [at.x + Math.cos(a) * far, up + (far - near) * 0.2, at.y + Math.sin(a) * far];
      return {
        eye,
        at: [at.x, at.z + 1.5, at.y],
        fov,
        lean: 0,
        shift: [free[0] - 1, 1 - free[1]],
      };
    },
  };
}
export type Camera = ReturnType<typeof createCamera>;
