// The pipeline: shadow, world, weather, bloom, print. Knows nothing about racing.
import { Quads } from './fx';
import { drop, noiseTexture, program, target, type GL, type Program, type Target } from './gl';
import { ART, Fleet } from './fleet';
import { box, inverse, look as aim, perspective, planes, times, type M4, type V3 } from './math';
import * as glsl from './shaders';
import type { Look } from './places';
import type { Eye, World } from './world';

const SHADOW = 2048;
const REACH = 76; // half the side of the patch of ground that gets real shadows
export interface Shot {
  eye: V3; to: V3; up: V3; fov: number; clock: number;
  rush: number; lines: number; // 0..1 smear and speed lines
  fade: number; // 1 = picture, 0 = paper
  head?: { p: V3; dir: V3; power: number };
  flare?: { p: V3; color: V3; power: number };
  finish: number;
}
export type Grade = [scale: number, samples: number];
export const GRADES: Grade[] = [[1, 4], [0.86, 4], [0.74, 4], [0.62, 2], [0.52, 0]];

export class Engine {
  fleet: Fleet;
  quads: Quads;
  under: Quads; // marks on the road, below everything loose
  draws = 0;
  private p: Record<'world' | 'road' | 'water' | 'sky' | 'car' | 'puff' | 'shadow' | 'carShadow' | 'bloom' | 'final', Program>;
  private noise: WebGLTexture;
  private shade: WebGLTexture;
  private shadeFrame: WebGLFramebuffer;
  private empty: WebGLVertexArrayObject;
  private sheet?: { vao: WebGLVertexArrayObject; buffer: WebGLBuffer };
  private size = '';
  private multi?: { frame: WebGLFramebuffer; color: WebGLRenderbuffer };
  private depth?: WebGLRenderbuffer;
  private scene?: Target;
  private small?: Target;
  private bright?: Target;
  private blur?: Target;
  private wide?: Target;
  private wideBlur?: Target;
  private was: M4 = new Float32Array(16);

  constructor(private gl: GL) {
    this.p = {
      world: program(gl, glsl.WORLD_V, glsl.WORLD_F),
      road: program(gl, glsl.ROAD_V, glsl.ROAD_F),
      water: program(gl, glsl.WATER_V, glsl.WATER_F),
      sky: program(gl, glsl.FULL_V, glsl.SKY_F),
      car: program(gl, glsl.CAR_V, glsl.CAR_F),
      puff: program(gl, glsl.PUFF_V, glsl.PUFF_F),
      shadow: program(gl, glsl.SHADOW_V, glsl.SHADOW_F),
      carShadow: program(gl, glsl.CAR_SHADOW_V, glsl.SHADOW_F),
      bloom: program(gl, glsl.FULL_V, glsl.BLOOM_F),
      final: program(gl, glsl.FULL_V, glsl.FINAL_F),
    };
    this.noise = noiseTexture(gl);
    this.fleet = new Fleet(gl);
    this.quads = new Quads(gl);
    this.under = new Quads(gl);
    this.empty = gl.createVertexArray()!;
    this.shade = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.shade);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW, SHADOW);
    for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]])
      gl.texParameteri(gl.TEXTURE_2D, name, value);
    this.shadeFrame = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadeFrame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.shade, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  private resize(width: number, height: number, samples: number) {
    const { gl } = this, key = `${width}x${height}x${samples}`;
    if (key === this.size) return;
    this.size = key;
    this.dropTargets();
    this.scene = target(gl, width, height);
    const w4 = Math.max(2, width >> 2), h4 = Math.max(2, height >> 2), w16 = Math.max(2, width >> 4), h16 = Math.max(2, height >> 4);
    this.small = target(gl, w4, h4);
    this.bright = target(gl, w4, h4);
    this.blur = target(gl, w4, h4);
    this.wide = target(gl, w16, h16);
    this.wideBlur = target(gl, w16, h16);
    this.depth = gl.createRenderbuffer()!;
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.depth);
    const most = Math.min(samples, gl.getParameter(gl.MAX_SAMPLES) as number);
    if (most > 1) {
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, most, gl.DEPTH_COMPONENT24, width, height);
      const color = gl.createRenderbuffer()!, frame = gl.createFramebuffer()!;
      gl.bindRenderbuffer(gl.RENDERBUFFER, color);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, most, gl.RGBA8, width, height);
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, color);
      this.multi = { frame, color };
    } else {
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, width, height);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.scene.frame);
    }
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.depth);
  }
  private dropTargets() {
    const { gl } = this;
    for (const t of [this.scene, this.small, this.bright, this.blur, this.wide, this.wideBlur]) drop(gl, t);
    if (this.multi) {
      gl.deleteFramebuffer(this.multi.frame);
      gl.deleteRenderbuffer(this.multi.color);
      this.multi = undefined;
    }
    if (this.depth) gl.deleteRenderbuffer(this.depth);
  }

  private use(p: Program, shot: Shot, look: Look, view: M4, shadow: M4) {
    const { gl } = this, u = p.at;
    gl.useProgram(p.id);
    gl.uniformMatrix4fv(u.uView ?? null, false, view);
    gl.uniform3fv(u.uEye ?? null, shot.eye);
    for (const [name, v] of [['uSun', look.sun], ['uSunCol', look.sunCol], ['uUp', look.up], ['uDown', look.down], ['uHor', look.hor], ['uMid', look.mid], ['uZen', look.zen], ['uHaze', look.haze], ['uLamp', look.lamp]] as const)
      gl.uniform3fv(u[name] ?? null, v);
    gl.uniform4fv(u.uFog ?? null, look.fog);
    gl.uniform1f(u.uTime ?? null, shot.clock);
    gl.uniform1f(u.uExpo ?? null, look.expo);
    gl.uniform1f(u.uSnow ?? null, look.snow);
    const { head, flare } = shot;
    gl.uniform4f(u.uHead ?? null, head?.p[0] ?? 0, head?.p[1] ?? 0, head?.p[2] ?? 0, head?.power ?? 0);
    gl.uniform3fv(u.uHeadDir ?? null, head?.dir ?? [0, 0, 1]);
    gl.uniform4f(u.uFlare ?? null, flare?.p[0] ?? 0, flare?.p[1] ?? 0, flare?.p[2] ?? 0, flare?.power ?? 0);
    gl.uniform3fv(u.uFlareCol ?? null, flare?.color ?? [0, 0, 0]);
    gl.uniform1i(u.uNoise ?? null, 0);
    gl.uniform1i(u.uShadow ?? null, 1);
    gl.uniform1i(u.uArt ?? null, this.fleet.art ? ART : 0);
    gl.uniformMatrix4fv(u.uShadowM ?? null, false, shadow);
    return u;
  }
  private texture(unit: number, id: WebGLTexture) {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, id);
  }

  /** Draw one frame of `world` onto the canvas, `width` by `height` real pixels, at a grade of the full size. */
  render(world: World | undefined, look: Look, shot: Shot, width: number, height: number, [scale, samples]: Grade) {
    const { gl } = this;
    const w = Math.max(2, Math.round(width * scale)), h = Math.max(2, Math.round(height * scale));
    this.resize(w, h, samples);
    const view = times(perspective(shot.fov, width / height, 0.35, 5200), aim(shot.eye, shot.to, shot.up));
    const f: V3 = [shot.to[0] - shot.eye[0], 0, shot.to[2] - shot.eye[2]], fl = Math.hypot(f[0], f[2]) || 1;
    // Shadows cover the ground just ahead, moved in whole texels so edges hold still.
    const mid: V3 = [shot.eye[0] + (f[0] / fl) * 54, shot.eye[1] - 2, shot.eye[2] + (f[2] / fl) * 54];
    const cell = (REACH * 2) / SHADOW, turn = aim([0, 0, 0], look.sun.map((v) => -v) as V3, [0, 1, 0]);
    const lx = turn[0] * mid[0] + turn[4] * mid[1] + turn[8] * mid[2], ly = turn[1] * mid[0] + turn[5] * mid[1] + turn[9] * mid[2], lz = turn[2] * mid[0] + turn[6] * mid[1] + turn[10] * mid[2];
    const sunView = new Float32Array(turn);
    sunView[12] = -Math.round(lx / cell) * cell;
    sunView[13] = -Math.round(ly / cell) * cell;
    sunView[14] = -lz - 260;
    const sunM = times(box(REACH, 1, 520), sunView);
    const half = new Float32Array([0.5, 0, 0, 0, 0, 0.5, 0, 0, 0, 0, 0.5, 0, 0.5, 0.5, 0.5, 1]);
    const shadow = times(half, sunM);

    this.texture(0, this.noise);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
    if (world) {
      this.texture(1, this.noise);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadeFrame);
      gl.viewport(0, 0, SHADOW, SHADOW);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1.6, 3);
      const eye: Eye = { planes: planes(sunM), at: shot.eye, reach: 190 };
      let u = this.p.shadow.at;
      gl.useProgram(this.p.shadow.id);
      gl.uniformMatrix4fv(u.uView, false, sunM);
      gl.uniform3fv(u.uFrom, shot.eye);
      gl.uniform1f(u.uClock, shot.clock);
      gl.uniform1f(u.uWind, 1);
      const far = (m: number) => gl.uniform1f(u.uFar, m);
      far(0);
      world.drawGround(eye, false);
      world.drawProps(eye, far, true);
      u = this.p.carShadow.at;
      gl.useProgram(this.p.carShadow.id);
      gl.uniformMatrix4fv(u.uView, false, sunM);
      this.fleet.draw();
      gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    this.texture(1, this.shade);

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.multi?.frame ?? this.scene!.frame);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (world) {
      const eye: Eye = { planes: planes(view), at: shot.eye };
      this.use(this.p.car, shot, look, view, shadow);
      this.fleet.draw('solid');
      this.texture(3, this.small!.texture);
      let u = this.use(this.p.road, shot, look, view, shadow);
      for (const [name, v] of [['uTar', look.tar], ['uTar2', look.tar2], ['uMark', look.mark], ['uEdge', look.edge], ['uDust', look.dust], ['uSide', look.side]] as const) gl.uniform3fv(u[name], v);
      gl.uniform4f(u.uStyle, look.style[0], look.style[1], look.style[2], 0);
      gl.uniform1f(u.uFinish, shot.finish);
      const cuts = world.land.track.shortcuts;
      gl.uniform4fv(u.uCuts, cuts.flatMap((c) => [c.from, c.to, c.side, 0]));
      gl.uniform1i(u.uPrev, 3);
      gl.uniformMatrix4fv(u.uPrevM, false, this.was);
      world.drawTar();
      this.texture(2, world.signs);
      u = this.use(this.p.world, shot, look, view, shadow);
      gl.uniform1i(u.uSigns, 2);
      gl.uniform1f(u.uFogK, 1);
      gl.uniform1f(u.uNight, look.night);
      gl.uniform3fv(u.uFrom, shot.eye);
      gl.uniform1f(u.uClock, shot.clock);
      gl.uniform1f(u.uWind, 1);
      const far = (m: number) => gl.uniform1f(u.uFar, m);
      far(0);
      world.drawGround(eye);
      world.drawProps(eye, far);
      if (look.liquid) {
        u = this.use(this.p.water, shot, look, view, shadow);
        gl.uniform1f(u.uLiquid, look.liquid.kind);
        gl.uniform3fv(u.uDeep, look.liquid.deep);
        gl.uniform3fv(u.uShoal, look.liquid.shoal);
        world.drawWater(eye);
        if (world.sheet !== undefined) this.sea(shot.eye, world.sheet);
      }
      this.texture(4, world.ridge);
      this.texture(6, world.clouds);
      this.sky(shot, look, view, shadow);
      // Loose things: premultiplied, so one blend mode does for smoke and for light.
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      this.use(this.p.puff, shot, look, view, shadow);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(-2, -4);
      this.under.draw();
      gl.disable(gl.POLYGON_OFFSET_FILL);
      this.quads.draw();
      gl.depthMask(true);
      this.use(this.p.car, shot, look, view, shadow);
      this.fleet.drawVeiled();
      gl.disable(gl.BLEND);
    } else {
      gl.clearColor(...(look.hor.map((v) => Math.sqrt(v * 0.7)) as V3), 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    if (this.multi) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.multi.frame);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.scene!.frame);
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
    }

    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(this.empty);
    const b = this.p.bloom.at;
    gl.useProgram(this.p.bloom.id);
    gl.uniform1i(b.uTex, 5);
    const pass = (from: Target, to: Target, x: number, y: number, first = 0, cut = 0) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.frame);
      gl.viewport(0, 0, to.width, to.height);
      this.texture(5, from.texture);
      gl.uniform4f(b.uStep, x / from.width, y / from.height, first, cut);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    this.texture(3, this.noise);
    pass(this.scene!, this.small!, 1, 1, 1);
    pass(this.small!, this.bright!, 0, 0, 0, 1);
    pass(this.bright!, this.wide!, 1.3, 1.3, 1);
    pass(this.bright!, this.blur!, 1, 0);
    pass(this.blur!, this.bright!, 0, 1);
    for (let i = 0; i < 2; i++) {
      pass(this.wide!, this.wideBlur!, 1 + i, 0);
      pass(this.wideBlur!, this.wide!, 0, 1 + i);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    const o = this.p.final.at;
    gl.useProgram(this.p.final.id);
    this.texture(5, this.scene!.texture);
    this.texture(6, this.bright!.texture);
    this.texture(7, this.wide!.texture);
    gl.uniform1i(o.uTex, 5);
    gl.uniform1i(o.uBloom, 6);
    gl.uniform1i(o.uWide, 7);
    gl.uniform1i(o.uNoise, 0);
    gl.uniform4f(o.uRush, shot.rush, shot.lines, look.rich, shot.clock);
    gl.uniform4f(o.uSize, width, height, look.vignette, shot.fade);
    gl.uniform3fv(o.uGain, look.gain);
    gl.uniform3fv(o.uLift, look.lift);
    gl.uniform3f(o.uPaper, 0.98, 0.96, 0.91);
    // Where the road runs to: the smear pulls away from there.
    const q = [0, 1, 3].map((r) => view[r] * shot.to[0] + view[4 + r] * shot.to[1] + view[8 + r] * shot.to[2] + view[12 + r]);
    gl.uniform2f(o.uVanish, (q[0] / q[2]) * 0.5 + 0.5, (q[1] / q[2]) * 0.5 + 0.5);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.was = view;
  }
  private sky(shot: Shot, look: Look, view: M4, shadow: M4) {
    const { gl } = this, u = this.use(this.p.sky, shot, look, view, shadow);
    gl.uniformMatrix4fv(u.uBack, false, inverse(view));
    gl.uniform1i(u.uRidge, 4);
    gl.uniform1i(u.uCloudMap, 6);
    gl.uniform4f(u.uFire, look.fire ?? 0, look.fire === undefined ? 0 : 1, 0, 0);
    gl.uniform3fv(u.uRidgeCol, look.ridgeCol.flat());
    gl.uniform4fv(u.uDisc, look.disc);
    gl.uniform3fv(u.uDiscCol, look.discCol);
    gl.uniform3fv(u.uCloud, look.cloud);
    gl.uniform3fv(u.uCloudLow, look.cloudLow);
    gl.uniform4fv(u.uClouds, look.clouds);
    gl.bindVertexArray(this.empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  /** Open sea out to the horizon. */
  private sea(eye: V3, level: number) {
    const { gl } = this;
    if (!this.sheet) {
      const vao = gl.createVertexArray()!, buffer = gl.createBuffer()!;
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, 16 * 4, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      this.sheet = { vao, buffer };
    }
    const r = 3400;
    gl.bindVertexArray(this.sheet.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.sheet.buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array([eye[0] - r, level, eye[2] - r, 20, eye[0] + r, level, eye[2] - r, 20, eye[0] - r, level, eye[2] + r, 20, eye[0] + r, level, eye[2] + r, 20]));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  drop() {
    const { gl } = this;
    this.dropTargets();
    this.fleet.drop();
    this.quads.drop();
    this.under.drop();
    for (const p of Object.values(this.p)) gl.deleteProgram(p.id);
    gl.deleteTexture(this.noise);
    gl.deleteTexture(this.shade);
    gl.deleteFramebuffer(this.shadeFrame);
    gl.deleteVertexArray(this.empty);
    if (this.sheet) {
      gl.deleteVertexArray(this.sheet.vao);
      gl.deleteBuffer(this.sheet.buffer);
    }
  }
}
