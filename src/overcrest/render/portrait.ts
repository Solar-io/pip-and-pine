// The garage picture: the same car the race draws, lit in a studio, printed onto a 2D canvas.
import type { CarDef, CarPortrait } from '../contract';
import { shapeOf } from '../cars';
import { ART, carFrame, Fleet } from './fleet';
import { noiseTexture, program, type GL, type Program } from './gl';
import { lin, look, norm, perspective, times, type V3 } from './math';
import { model } from './models';
import { CAR_F, CAR_V } from './shaders';

interface Studio { canvas: HTMLCanvasElement; gl: GL; car: Program; fleet: Fleet }
let studio: Studio | null | undefined;
const SUN = norm([0.5, 0.9, -0.55]);
// Pictures already taken, so that a garage of many cars is only built and drawn once.
const taken = new Map<string, HTMLCanvasElement>();

function open(): Studio | null {
  if (studio && !studio.gl.isContextLost()) return studio;
  if (studio === null) return null;
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, depth: true, premultipliedAlpha: true, preserveDrawingBuffer: true }) as GL | null;
  if (!gl) return (studio = null);
  try {
    const car = program(gl, CAR_V, CAR_F), fleet = new Fleet(gl);
    const noise = noiseTexture(gl), shade = gl.createTexture()!;
    // An all-clear shadow map: nothing in the studio stands in the light.
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, shade);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT16, 1, 1, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_SHORT, new Uint16Array([65535]));
    for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, noise);
    return (studio = { canvas, gl, car, fleet });
  } catch {
    return (studio = null);
  }
}

/** No WebGL: the side view, cut from the same outline. */
function flat(ctx: CanvasRenderingContext2D, car: CarDef, width: number, height: number) {
  const { mesh, axles, wheel } = model(shapeOf(car)), k = width / 5.4, x = (z: number) => width / 2 + z * k, y = (v: number) => height * 0.8 - v * k;
  ctx.fillStyle = car.paint;
  for (let i = 0; i < mesh.idx.length; i += 3) {
    ctx.beginPath();
    for (const j of [0, 1, 2]) ctx.lineTo(x(mesh.pos[mesh.idx[i + j] * 3 + 2]), y(mesh.pos[mesh.idx[i + j] * 3 + 1]));
    ctx.fill();
  }
  for (const z of axles) {
    for (const [r, ink] of [[wheel, '#1d2527'], [wheel * 0.6, car.trim]] as const) {
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(x(z), y(wheel), r * k, 0, 7);
      ctx.fill();
    }
  }
}

export const carPortrait: CarPortrait = (ctx, car, width, height) => {
  if (width < 2 || height < 2) return;
  ctx.save();
  ctx.clearRect(0, 0, width, height);
  // A soft pool of shadow on the paper.
  ctx.save();
  ctx.translate(width * 0.5, height * 0.79);
  ctx.scale(1, 0.2);
  const pool = ctx.createRadialGradient(0, 0, 0, 0, 0, width * 0.45);
  pool.addColorStop(0, '#0f2c2ab0');
  pool.addColorStop(0.55, '#0f2c2a66');
  pool.addColorStop(1, '#0f2c2a00');
  ctx.fillStyle = pool;
  ctx.fillRect(-width / 2, -width / 2, width, width);
  ctx.restore();
  const scale = Math.min(3, Math.max(1, ctx.getTransform().a)), w = Math.round(width * scale), h = Math.round(height * scale);
  const key = `${car.id} ${w} ${h}`, kept = taken.get(key);
  const s = kept ? null : open();
  if (kept) {
    ctx.drawImage(kept, 0, 0, width, height);
    ctx.restore();
    return;
  }
  if (!s) {
    flat(ctx, car, width, height);
    ctx.restore();
    return;
  }
  const { gl, canvas, fleet, car: p } = s, u = p.at;
  const shape = shapeOf(car);
  fleet.need([shape]);
  canvas.width = w;
  canvas.height = h;
  gl.viewport(0, 0, w, h);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);
  gl.useProgram(p.id);
  const aspect = w / h, eye: V3 = [4.5, 1.75, -5.6], fov = 2 * Math.atan(Math.max(0.215, 0.36 / aspect));
  gl.uniformMatrix4fv(u.uView, false, times(perspective(fov, aspect, 0.5, 40), look(eye, [0, 0.5, 0.02], [0, 1, 0])));
  gl.uniform3fv(u.uEye, eye);
  gl.uniform3fv(u.uSun, SUN);
  for (const [name, v] of [['uSunCol', lin('#fff2d8', 2.7)], ['uUp', lin('#dfe9e4', 1.05)], ['uDown', lin('#c9a678', 0.5)], ['uHor', lin('#fff1d2', 1.15)], ['uMid', lin('#cfe6e2', 0.95)], ['uZen', lin('#5f9aa8', 0.8)], ['uHaze', lin('#ffe0a8', 0.4)], ['uLamp', [0, 0, 0]], ['uHeadDir', [0, 0, 1]], ['uFlareCol', [0, 0, 0]]] as [string, V3][]) gl.uniform3fv(u[name] ?? null, v);
  gl.uniform4f(u.uFog, 0, 0, 0, 0);
  gl.uniform4f(u.uHead ?? null, 0, 0, 0, 0);
  gl.uniform4f(u.uFlare ?? null, 0, 0, 0, 0);
  gl.uniform1f(u.uExpo, 0.82);
  gl.uniform1f(u.uSolid, 1);
  gl.uniform1i(u.uNoise ?? null, 0);
  gl.uniform1i(u.uShadow ?? null, 1);
  gl.uniform1i(u.uArt ?? null, fleet.art ? ART : 0);
  fleet.load([{ shape, frame: carFrame([0, 0, 0], 0, 0, 0), paint: car.paint, trim: car.trim, lights: 0, day: 1, spin: 0.35, steer: 0.3 }]);
  fleet.draw();
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(canvas, 0, 0, width, height);
  if (!gl.isContextLost()) {
    const copy = document.createElement('canvas');
    copy.width = w;
    copy.height = h;
    copy.getContext('2d')?.drawImage(canvas, 0, 0);
    taken.set(key, copy);
  }
  ctx.restore();
};
