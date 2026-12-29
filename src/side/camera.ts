// One camera for any screen. A phone held upright sees a narrow, tall slice with the
// ground well above the thumbs; a wide screen sees twelve tiles of height.
import { TILE } from './art';

export interface Frame {
  scale: number; // CSS pixels per world pixel
  w: number; // world pixels on screen
  h: number;
  tall: boolean;
}
export interface Camera {
  x: number;
  y: number;
  set: boolean;
}
export interface Focus {
  x: number; // hero centre
  feet: number;
  face: number;
  ground: boolean;
}

export function frame(width: number, height: number): Frame {
  const tall = height > width;
  // Upright: twelve tiles across. Wide: twelve tiles high, a little more on big screens.
  const span = tall ? 12 * TILE : (height > 600 ? 14 : 12) * TILE;
  const scale = Math.max(0.5, (tall ? width : height) / span);
  return { scale, w: width / scale, h: height / scale, tall };
}

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

export function follow(camera: Camera, view: Frame, focus: Focus, width: number, height: number, snap = false) {
  // Where the ground sits on screen, from the top.
  const anchor = view.tall ? 0.56 : 0.7;
  const spare = view.tall ? view.h * 0.36 : 0; // earth may continue under the thumbs
  const lead = focus.face * Math.min(64, view.w * 0.1);
  const x = width <= view.w ? (width - view.w) / 2 : clamp(focus.x + lead - view.w / 2, 0, width - view.w);
  const low = height + spare - view.h; // lowest the camera may look
  const y = Math.min(low, focus.feet - view.h * anchor);
  if (snap || !camera.set) {
    camera.x = x;
    camera.y = y;
    camera.set = true;
    return;
  }
  camera.x += (x - camera.x) * 0.14;
  // Small hops leave the horizon alone.
  const drift = y - camera.y;
  if (focus.ground || Math.abs(drift) > TILE * 2.5) camera.y += drift * (focus.ground ? 0.1 : 0.16);
  // Never let the hero leave the screen.
  camera.y = clamp(camera.y, focus.feet - view.h * 0.8, focus.feet - view.h * 0.2);
}
