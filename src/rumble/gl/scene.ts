// The renderer. One shadow map, then sky, country, ground, arena, crowd, cars, trucks and dust:
// about two dozen draw calls a frame. Everything here is thrown away and rebuilt if the
// browser takes the picture back.
import type { Course } from '../tracks';
import { bodies, type Look, type Town } from '../career';
import { buildArena, type Arena } from './arena';
import { cross, dot, identity, look, mul, ortho, perspective, rgb, unit, type Mat, type V3 } from './math';
import { Mesh, STRIDE } from './mesh';
import { floor, grit, horizon, NUMBER, numberCell, people, sheet, specks } from './paint';
import { arenaFs, BONES, crowdFs, crowdVs, depthFs, depthVs, groundFs, skidFs, skidVs, skyFs, skyVs, solidFs, solidVs, speckFs, speckVs } from './shaders';
import { carMesh, hazardMesh, pickupMesh, TRUCK_BONES, truckMesh } from './truck';

export const MAX_SPECKS = 460;
export const MAX_SKIDS = 420;
export const SPECK = 24; // xyz size 4f, colour 4ub, (cell, add, turn, 0) 4ub
export interface View {
  time: number;
  eye: V3;
  at: V3;
  lean: number; // camera roll
  fov: number; // vertical, radians
  shift?: [number, number]; // of the whole picture, in half screens
  focus: V3; // what the shadows and the crowd gather round
  trucks: { bones: Float32Array; flash: number }[]; // 7 matrices each
  clear: [at: V3, wide: number, above: number]; // keep this spot in view through whatever is in front
  only: number | null; // show this truck and none of the others
  cars: Float32Array; // 2 matrices each
  pickups: Float32Array; // 1 matrix each
  hazards: Float32Array; // 1 matrix each
  specks: { data: ArrayBuffer; count: number };
  skids: { data: Float32Array; count: number; dirty: boolean };
  cheer: number;
}

type Uniforms = Record<string, WebGLUniformLocation | null>;
interface Program {
  id: WebGLProgram;
  at: Uniforms;
}
interface Shape {
  vao: WebGLVertexArrayObject;
  buffer: WebGLBuffer;
  count: number;
}

export function createScene(gl: WebGL2RenderingContext) {
  function program(vs: string, fs: string): Program {
    const id = gl.createProgram()!;
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(shader) ?? 'shader');
      gl.attachShader(id, shader);
    }
    gl.linkProgram(id);
    if (!gl.getProgramParameter(id, gl.LINK_STATUS) && !gl.isContextLost()) throw Error(gl.getProgramInfoLog(id) ?? 'program');
    const at: Uniforms = {};
    const n = (gl.getProgramParameter(id, gl.ACTIVE_UNIFORMS) as number) ?? 0;
    for (let i = 0; i < n; i++) {
      const name = gl.getActiveUniform(id, i)!.name;
      at[name.replace('[0]', '')] = gl.getUniformLocation(id, name);
    }
    return { id, at };
  }
  const programs = {
    depth: program(depthVs, depthFs),
    solid: program(solidVs, solidFs),
    arena: program(solidVs, arenaFs),
    ground: program(solidVs, groundFs),
    crowd: program(crowdVs, crowdFs),
    sky: program(skyVs, skyFs),
    speck: program(speckVs, speckFs),
    skid: program(skidVs, skidFs),
  };

  function shape(mesh: Mesh): Shape {
    const vao = gl.createVertexArray()!,
      buffer = gl.createBuffer()!;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.buffer(), gl.STATIC_DRAW);
    const slots: [number, number, boolean, number][] = [
      [3, gl.FLOAT, false, 0],
      [3, gl.BYTE, true, 12],
      [4, gl.UNSIGNED_BYTE, true, 16],
      [2, gl.UNSIGNED_SHORT, true, 20],
      [4, gl.UNSIGNED_BYTE, false, 24],
    ];
    slots.forEach(([size, type, norm, offset], i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, type, norm, STRIDE, offset);
    });
    gl.bindVertexArray(null);
    return { vao, buffer, count: mesh.count };
  }
  const drop = (s?: Shape) => {
    if (!s) return;
    gl.deleteVertexArray(s.vao);
    gl.deleteBuffer(s.buffer);
  };
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  function texture(source: HTMLCanvasElement, repeat: boolean | 'across' | 'mirror' = false, sharp = 1) {
    const id = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, id);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat === 'mirror' ? gl.MIRRORED_REPEAT : repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repeat === 'mirror' ? gl.MIRRORED_REPEAT : repeat === true ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    if (aniso && sharp > 1) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(sharp, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number));
    return id;
  }

  // Shadow map with hardware filtering.
  const SIZE = 2048,
    HALF = 44;
  const depth = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, depth);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SIZE, SIZE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const shadowed = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadowed);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  // Dust: one quad, drawn once per speck.
  const speckVao = gl.createVertexArray()!,
    corner = gl.createBuffer()!,
    speckBuffer = gl.createBuffer()!;
  gl.bindVertexArray(speckVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, corner);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, speckBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, MAX_SPECKS * SPECK, gl.DYNAMIC_DRAW);
  (
    [
      [1, gl.FLOAT, false, 0],
      [2, gl.UNSIGNED_BYTE, true, 16],
      [3, gl.UNSIGNED_BYTE, true, 20],
    ] as const
  ).forEach(([slot, type, norm, offset]) => {
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot, 4, type, norm, SPECK, offset);
    gl.vertexAttribDivisor(slot, 1);
  });
  const skidVao = gl.createVertexArray()!,
    skidBuffer = gl.createBuffer()!;
  gl.bindVertexArray(skidVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, skidBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, MAX_SKIDS * 6 * 16, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  const art = { grit: texture(grit(), 'mirror', 2), people: texture(people(), false, 2), specks: texture(specks()) };
  const still = new Float32Array(16 * BONES);
  for (let i = 0; i < BONES; i++) identity(still.subarray(i * 16, i * 16 + 16));

  interface Loaded {
    arena: Arena;
    town: Town;
    looks: Look[];
    solid: Shape;
    ground: Shape;
    crowd: Shape;
    land: Shape;
    cars: Shape;
    pickups: Shape;
    hazards: Shape;
    sheet: WebGLTexture;
    floor: WebGLTexture;
    horizon: WebGLTexture;
    pools: Float32Array;
  }
  let now: Loaded | undefined;
  const trucks = new Map<string, Shape>();
  function unload() {
    if (!now) return;
    for (const s of [now.solid, now.ground, now.crowd, now.land, now.cars, now.pickups, now.hazards]) drop(s);
    for (const t of [now.sheet, now.floor, now.horizon]) gl.deleteTexture(t);
    now = undefined;
  }

  function load(track: Course, town: Town, seed: number, looks: Look[]): Arena {
    unload();
    const arena = buildArena(track, town, seed);
    const pools = new Float32Array(32);
    track.patches.slice(0, 8).forEach((p, i) => {
      pools[i * 4] = p.x;
      pools[i * 4 + 1] = p.y;
      pools[i * 4 + 2] = p.r;
      pools[i * 4 + 3] = p.kind === 'mud' ? 1 : 2;
    });
    now = {
      arena,
      town,
      looks,
      solid: shape(arena.solid),
      ground: shape(arena.ground),
      crowd: shape(arena.crowd),
      land: shape(arena.land),
      cars: shape(carMesh(track.obstacles.length)),
      pickups: shape(pickupMesh(track.pickups.map((p) => p.kind))),
      hazards: shape(hazardMesh(track.hazards.map((h) => h.kind))),
      sheet: texture(sheet(town, looks), false, 8),
      floor: texture(floor(track, town.theme, arena.bounds, seed, Math.min(3072, gl.getParameter(gl.MAX_TEXTURE_SIZE) as number)), false, 8),
      horizon: texture(horizon(town.theme), 'across', 2),
      pools,
    };
    return arena;
  }
  function dress(looks: Look[]) {
    if (!now) return;
    now.looks = looks;
    gl.deleteTexture(now.sheet);
    now.sheet = texture(sheet(now.town, looks), false, 8);
  }
  const truckShape = (l: Look) => {
    let s = trucks.get(l.body);
    if (!s) trucks.set(l.body, (s = shape(truckMesh(l.body))));
    return s;
  };

  const bind = (unit: number, id: WebGLTexture | null) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, id);
  };
  const draw = (s: Shape) => {
    gl.bindVertexArray(s.vao);
    gl.drawArrays(gl.TRIANGLES, 0, s.count);
  };
  const colours = new Map<string, V3>();
  const ink = (hex: string) => {
    let c = colours.get(hex);
    if (!c) colours.set(hex, (c = rgb(hex)));
    return c;
  };
  const inks = new Float32Array(9);

  function frame(v: View, width: number, height: number) {
    if (!now || gl.isContextLost()) return;
    const { town, arena } = now;
    const { theme } = town;
    const sun = unit(theme.light);

    // Shadows follow the action in whole texels, so still things don't shimmer.
    const side = unit(cross([0, 1, 0], sun)),
      over = cross(sun, side);
    const grain = (HALF * 2) / SIZE;
    const snap = (axis: V3) => Math.round(dot(v.focus, axis) / grain) * grain;
    const a = snap(side),
      b = snap(over),
      d = dot(v.focus, sun);
    const centre: V3 = [0, 1, 2].map((i) => side[i] * a + over[i] * b + sun[i] * d) as V3;
    const shadow = mul(ortho(HALF, 20, 170), look([centre[0] + sun[0] * 95, centre[1] + sun[1] * 95, centre[2] + sun[2] * 95], centre));
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadowed);
    gl.viewport(0, 0, SIZE, SIZE);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(programs.depth.id);
    const du = programs.depth.at;
    gl.uniformMatrix4fv(du.uShadow, false, shadow);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.6, 2);
    gl.uniformMatrix4fv(du.uBones, false, still);
    draw(now.solid);
    draw(now.ground);
    if (v.cars.length) {
      gl.uniformMatrix4fv(du.uBones, false, v.cars);
      draw(now.cars);
    }
    if (v.pickups.length) {
      gl.uniformMatrix4fv(du.uBones, false, v.pickups);
      draw(now.pickups);
    }
    if (v.hazards.length) {
      gl.uniformMatrix4fv(du.uBones, false, v.hazards);
      draw(now.hazards);
    }
    v.trucks.forEach((t, i) => {
      if (v.only !== null && v.only !== i) return;
      gl.uniformMatrix4fv(du.uBones, false, t.bones);
      draw(truckShape(now!.looks[i]));
    });
    gl.disable(gl.POLYGON_OFFSET_FILL);

    // The picture.
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
    const aspect = width / height;
    const ahead = unit([v.at[0] - v.eye[0], v.at[1] - v.eye[1], v.at[2] - v.eye[2]]);
    const flat = unit(cross(ahead, [0, 1, 0])),
      rise = cross(flat, ahead);
    const c = Math.cos(v.lean),
      s = Math.sin(v.lean);
    const up = [0, 1, 2].map((i) => rise[i] * c + flat[i] * s) as V3,
      right = cross(ahead, up);
    const [sx, sy] = v.shift ?? [0, 0];
    const lens = perspective(v.fov, aspect, 0.5, 900);
    lens[8] = -sx;
    lens[9] = -sy;
    const camera: Mat = mul(lens, look(v.eye, v.at, up));
    const low = ink(theme.sky[1]);
    const daylight = ink(theme.sun).map((x) => x * 0.86) as V3;
    const shade = ink(theme.shade).map((x) => x * 0.86) as V3;

    const common = (p: Program) => {
      gl.useProgram(p.id);
      const u = p.at;
      gl.uniformMatrix4fv(u.uView, false, camera);
      gl.uniformMatrix4fv(u.uShadow, false, shadow);
      gl.uniform3fv(u.uSunWay, sun);
      gl.uniform3fv(u.uSun, daylight);
      gl.uniform3fv(u.uShade, shade);
      gl.uniform3fv(u.uHaze, low);
      gl.uniform3fv(u.uEye, v.eye);
      gl.uniform1f(u.uSoft, 0.9 / SIZE);
      gl.uniform1f(u.uTime, v.time);
      gl.uniform1i(u.uDepth, 0);
      if (u.uTruck) {
        gl.uniform4f(u.uTruck, ...v.clear[0], v.clear[1]);
        gl.uniform1f(u.uAbove, v.clear[2]);
      }
      return u;
    };
    bind(0, depth);
    bind(1, now.sheet);
    bind(2, now.floor);
    bind(3, art.grit);
    bind(4, art.people);
    bind(5, now.horizon);
    bind(6, art.specks);

    // Ground and solids first, sky last: most of the sky is behind the stands.
    let u = common(programs.ground);
    gl.uniform1i(u.uFloor, 2);
    gl.uniform1i(u.uGrit, 3);
    const box = arena.bounds;
    gl.uniform4f(u.uBounds, box.x - box.w, box.y - box.h, 0.5 / box.w, 0.5 / box.h);
    gl.uniform4fv(u.uPools, now.pools);
    gl.uniform3fv(u.uOutside, ink(theme.ground));
    gl.uniform3fv(u.uSkyLow, low);
    gl.uniformMatrix4fv(u.uBones, false, still);
    draw(now.ground);

    const solid = (p: Program) => {
      u = common(p);
      gl.uniform1i(u.uSheet, 1);
      gl.uniform1f(u.uGlow, 1);
      gl.uniform1f(u.uFlash, 0);
      gl.uniform1f(u.uNumberSize, NUMBER);
      gl.uniform3fv(u.uInk, inks);
      gl.uniformMatrix4fv(u.uBones, false, still);
    };
    solid(programs.arena);
    draw(now.solid);
    solid(programs.solid);
    if (v.cars.length) {
      gl.uniformMatrix4fv(u.uBones, false, v.cars);
      draw(now.cars);
    }
    if (v.pickups.length) {
      gl.uniformMatrix4fv(u.uBones, false, v.pickups);
      draw(now.pickups);
    }
    if (v.hazards.length) {
      gl.uniformMatrix4fv(u.uBones, false, v.hazards);
      draw(now.hazards);
    }
    v.trucks.forEach((t, i) => {
      if (v.only !== null && v.only !== i) return;
      const l = now!.looks[i];
      [l.paint, l.trim, i % 2 ? '#e0a52c' : '#d8482a'].forEach((hex, k) => {
        const rgbs = ink(hex);
        for (let j = 0; j < 3; j++) inks[k * 3 + j] = rgbs[j];
      });
      gl.uniform3fv(u.uInk, inks);
      gl.uniform2fv(u.uNumber, numberCell(i));
      gl.uniform1f(u.uFlash, t.flash);
      gl.uniformMatrix4fv(u.uBones, false, t.bones);
      draw(truckShape(l));
    });

    u = common(programs.crowd);
    gl.uniform1i(u.uSheet, 4);
    gl.uniform1f(u.uCheer, v.cheer);
    gl.uniform3fv(u.uFocus, v.focus);
    gl.uniform3fv(u.uTint, shade.map((x, i) => x * 0.62 + daylight[i] * 0.42));
    gl.uniform1f(u.uFar, 0.06);
    draw(now.crowd);
    gl.uniform1i(u.uSheet, 5);
    gl.uniform3f(u.uTint, 1, 1, 1);
    gl.uniform1f(u.uFar, 0.16);
    draw(now.land);

    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(false);
    gl.disable(gl.CULL_FACE);
    u = common(programs.sky);
    const tan = Math.tan(v.fov / 2);
    gl.uniform3fv(u.uAhead, ahead.map((x, i) => x - right[i] * sx * tan * aspect - up[i] * sy * tan));
    gl.uniform3fv(u.uRight, right.map((x) => x * tan * aspect));
    gl.uniform3fv(u.uUp, up.map((x) => x * tan));
    gl.uniform3fv(u.uTop, ink(theme.sky[0]));
    gl.uniform3fv(u.uLow, low);
    gl.uniform1i(u.uGrit, 3);
    gl.uniform1f(u.uNight, theme.lamps > 0.9 ? 1 : 0);
    gl.bindVertexArray(skidVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (v.skids.count) {
      u = common(programs.skid);
      gl.uniform3fv(u.uRut, ink(theme.rut).map((x) => x * 0.55));
      gl.bindVertexArray(skidVao);
      if (v.skids.dirty) {
        gl.bindBuffer(gl.ARRAY_BUFFER, skidBuffer);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, v.skids.data, 0, v.skids.count * 4);
        v.skids.dirty = false;
      }
      gl.drawArrays(gl.TRIANGLES, 0, v.skids.count);
    }
    if (v.specks.count) {
      u = common(programs.speck);
      gl.uniform1i(u.uSheet, 6);
      gl.uniform3fv(u.uRight, right);
      gl.uniform3fv(u.uUp, up);
      gl.bindVertexArray(speckVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, speckBuffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Uint8Array(v.specks.data, 0, v.specks.count * SPECK));
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, v.specks.count);
    }
    gl.depthMask(true);
    gl.depthFunc(gl.LESS);
    gl.bindVertexArray(null);
  }
  /** Build every truck body up front, so none of them arrives with a hitch. */
  function warm() {
    for (const body of bodies) if (!trucks.has(body)) trucks.set(body, shape(truckMesh(body)));
  }
  return {
    load,
    dress,
    warm,
    frame,
    arena: () => now?.arena,
    destroy() {
      unload();
      for (const s of trucks.values()) drop(s);
      for (const t of [...Object.values(art), depth]) gl.deleteTexture(t);
      for (const p of Object.values(programs)) gl.deleteProgram(p.id);
      for (const v of [speckVao, skidVao]) gl.deleteVertexArray(v);
      for (const x of [corner, speckBuffer, skidBuffer]) gl.deleteBuffer(x);
      gl.deleteFramebuffer(shadowed);
    },
  };
}
export type Scene = ReturnType<typeof createScene>;
export { TRUCK_BONES };

/** WebGL 2 or nothing; the game says so in words rather than showing a blank page. */
export function openGl(canvas: HTMLCanvasElement): WebGL2RenderingContext | null {
  try {
    return canvas.getContext('webgl2', { antialias: true, alpha: false, stencil: false, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
}
