// One place on the GPU: static buffers, and lists of what can be seen from where.
import type { PlaceId } from '../contract';
import { TRACKS } from '../tracks';
import { cloudTexture } from './clouds';
import { dress } from './dress';
import { buffer, pictureTexture, type GL } from './gl';
import { BEFORE, type Land } from './land';
import { clamp, seen, type V3 } from './math';
import { pack, STRIDE, type Mesh } from './mesh';
import { LOOKS, type Look } from './places';
import { CHUNK, Scene } from './scene';

interface Lump { first: number; count: number; x: number; y: number; z: number; r: number } // a run of indexes, or of instances
interface Prop { first: number; count: number; r: number; far: number; casts: boolean; groups: Lump[] }
const SEAT = 36; // bytes per instance
const LIVE = 512; // most moving things at once

function bounds(points: number[], step = 3): Omit<Lump, 'first' | 'count'> {
  let a = 1e9, b = -1e9, c = 1e9, d = -1e9, e = 1e9, f = -1e9;
  for (let i = 0; i < points.length; i += step) {
    a = Math.min(a, points[i]);
    b = Math.max(b, points[i]);
    c = Math.min(c, points[i + 1]);
    d = Math.max(d, points[i + 1]);
    e = Math.min(e, points[i + 2]);
    f = Math.max(f, points[i + 2]);
  }
  return { x: (a + b) / 2, y: (c + d) / 2, z: (e + f) / 2, r: Math.hypot(b - a, d - c, f - e) / 2 };
}
function attributes(gl: GL) {
  for (const [i, size, type, norm, at] of [[0, 3, gl.FLOAT, false, 0], [1, 4, gl.BYTE, true, 12], [2, 4, gl.UNSIGNED_BYTE, true, 16], [3, 2, gl.FLOAT, false, 20], [4, 4, gl.UNSIGNED_BYTE, false, 28]] as const) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, size, type, norm, STRIDE, at);
  }
}
export function meshBuffer(gl: GL, meshes: Mesh[]) {
  const packed = pack(meshes), vao = gl.createVertexArray()!;
  gl.bindVertexArray(vao);
  const points = buffer(gl, packed.bytes), index = buffer(gl, packed.index, gl.ELEMENT_ARRAY_BUFFER);
  attributes(gl);
  gl.bindVertexArray(null);
  const drop = () => {
    gl.deleteVertexArray(vao);
    gl.deleteBuffer(points);
    gl.deleteBuffer(index);
  };
  return { vao, spans: packed.spans, drop };
}

export interface Eye { planes: Float32Array; at: V3; reach?: number }
interface Sheet { vao: WebGLVertexArrayObject; buffers: WebGLBuffer[] }

export class World {
  look: Look;
  land!: Land;
  ready = false;
  signs!: WebGLTexture;
  ridge!: WebGLTexture;
  clouds!: WebGLTexture;
  triangles = 0;
  sheet?: number;
  private movers: Scene['movers'] = [];
  private work: Generator<void>;
  private props = new Map<string, Prop>();
  private seats!: WebGLBuffer;
  private live!: WebGLBuffer;
  private kit!: ReturnType<typeof meshBuffer>;
  private ground!: ReturnType<typeof meshBuffer>;
  private lumps: Lump[] = [];
  private tiles: Lump[] = [];
  private pools: Lump[] = [];
  private water?: Sheet;
  private tar!: Sheet & { main: number; rest: number };
  private moving: { prop: Prop; from: number; count: number }[] = [];
  private bytes = new ArrayBuffer(LIVE * SEAT);

  constructor(private gl: GL, readonly id: PlaceId) {
    this.look = LOOKS[id];
    this.work = this.build();
  }
  /** Build for up to `ms`; a race cannot wait, so it passes Infinity. */
  advance(ms: number) {
    const until = performance.now() + ms;
    while (!this.ready && performance.now() < until) if (this.work.next().done) this.ready = true;
    return this.ready;
  }
  private *build(): Generator<void> {
    const { gl } = this;
    const scene = new Scene(TRACKS[this.id], this.id);
    this.land = scene.land;
    yield;
    scene.road();
    scene.ribbon();
    yield;
    scene.edges();
    scene.tunnels();
    scene.bridges();
    yield;
    dress(scene);
    scene.ends();
    yield;
    yield* scene.country();

    // Ground, walls and tunnels: one buffer, a run per stretch of road, then the open country.
    const chunks = Array.from({ length: scene.chunks.length }, (_, i) => scene.chunks[i]).filter(Boolean);
    const meshes = [...chunks, ...scene.tiles.map((t) => t.mesh)];
    this.ground = meshBuffer(gl, meshes);
    meshes.forEach((m, i) => {
      if (!m.idx.length) return;
      const s = this.ground.spans[i];
      (i < chunks.length ? this.lumps : this.tiles).push({ first: s.first, count: s.count, ...bounds(m.pos) });
      this.triangles += s.count / 3;
    });
    yield;
    const pools = scene.tiles.filter((t) => t.waterIndex.length);
    if (pools.length) {
      const points: number[] = [], index: number[] = [];
      for (const t of pools) {
        const base = points.length / 4;
        this.pools.push({ first: index.length, count: t.waterIndex.length, ...bounds(t.water, 4) });
        for (const v of t.water) points.push(v);
        for (const i of t.waterIndex) index.push(i + base);
      }
      this.water = this.plain(points, index, 16, [[0, 4, 0]]);
    }
    this.tar = { ...this.plain(scene.roadRows, scene.roadIndex, 44, [[0, 3, 0], [1, 4, 12], [2, 4, 28]]), main: scene.mainIndex, rest: scene.roadIndex.length - scene.mainIndex };
    yield;
    this.seatProps(scene);
    this.movers = scene.movers;
    this.sheet = this.look.liquid?.sheet;
    yield;
    this.signs = pictureTexture(gl, scene.signs.sheet);
    this.ridge = ridgeTexture(gl, this.look);
    yield;
    this.clouds = cloudTexture(gl, this.look.banks, this.id.length * 31 + 5, Math.atan2(this.look.sun[0], -this.look.sun[2]));
  }
  /** A buffer of plain numbers. */
  private plain(points: number[], index: number[], stride: number, layout: [number, number, number][]): Sheet {
    const { gl } = this, vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    const buffers = [buffer(gl, new Float32Array(points)), buffer(gl, new Uint32Array(index), gl.ELEMENT_ARRAY_BUFFER)];
    for (const [i, size, at] of layout) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride, at);
    }
    gl.bindVertexArray(null);
    return { vao, buffers };
  }
  /** Props: shapes in one buffer, places in another, sorted along the road. */
  private seatProps(scene: Scene) {
    const { gl } = this;
    const names = Object.keys(scene.kit).filter((n) => scene.placed.has(n) || n === 'bottle' || scene.movers.some((m) => m.mesh === n));
    this.kit = meshBuffer(gl, names.map((n) => scene.kit[n]));
    let total = 0;
    for (const list of scene.placed.values()) total += list.length / 13;
    const bytes = new ArrayBuffer(total * SEAT), f = new Float32Array(bytes), u = new Uint8Array(bytes);
    let k = 0;
    names.forEach((name, i) => {
      const mesh = scene.kit[name], size = bounds(mesh.pos), r = Math.hypot(size.x, size.y, size.z) + size.r;
      const prop: Prop = { ...this.kit.spans[i], r, far: r > 17 ? 1300 : clamp(r * 62 + 105, 150, 900), casts: r > 0.85, groups: [] };
      this.props.set(name, prop);
      const list = scene.placed.get(name) ?? [];
      const order = Array.from({ length: list.length / 13 }, (_, j) => j).sort((a, b) => list[a * 13 + 12] - list[b * 13 + 12]);
      let last = -1, points: number[] = [], most = 0;
      const close = () => {
        const g = prop.groups[prop.groups.length - 1];
        if (!g) return;
        Object.assign(g, bounds(points));
        g.r += most;
      };
      for (const j of order) {
        const o = j * 13, chunk = Math.floor((list[o + 12] + BEFORE) / CHUNK);
        if (chunk !== last) {
          close();
          prop.groups.push({ first: k, count: 0, x: 0, y: 0, z: 0, r: 0 });
          last = chunk;
          points = [];
          most = 0;
        }
        prop.groups[prop.groups.length - 1].count++;
        points.push(list[o], list[o + 1], list[o + 2]);
        most = Math.max(most, r * Math.max(Math.abs(list[o + 4]), list[o + 5], list[o + 6]));
        for (let q = 0; q < 8; q++) f[k * 9 + q] = list[o + q];
        for (let q = 0; q < 4; q++) u[k * SEAT + 32 + q] = Math.round(clamp(list[o + 8 + q]) * 255);
        k++;
      }
      close();
      this.triangles += (prop.count / 3) * order.length;
    });
    this.seats = buffer(gl, u);
    this.live = buffer(gl, LIVE * SEAT, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
  }

  drawTar() {
    const { gl, tar } = this;
    gl.bindVertexArray(tar.vao);
    gl.drawElements(gl.TRIANGLES, tar.main, gl.UNSIGNED_INT, 0);
    if (!tar.rest) return;
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(-1, -2);
    gl.drawElements(gl.TRIANGLES, tar.rest, gl.UNSIGNED_INT, tar.main * 4);
    gl.disable(gl.POLYGON_OFFSET_FILL);
  }
  /** Draw runs of neighbours together. */
  private runs(list: Lump[], eye: Eye, reach: number, draw: (first: number, count: number) => void) {
    let first = 0, count = 0;
    for (const l of list) {
      const d = Math.hypot(l.x - eye.at[0], l.y - eye.at[1], l.z - eye.at[2]) - l.r;
      if (d > reach || !seen(eye.planes, l.x, l.y, l.z, l.r)) continue;
      if (count && first + count === l.first) count += l.count;
      else {
        if (count) draw(first, count);
        first = l.first;
        count = l.count;
      }
    }
    if (count) draw(first, count);
  }
  drawGround(eye: Eye, all = true) {
    const { gl } = this;
    gl.bindVertexArray(this.ground.vao);
    // Constant values stand in for the instance.
    gl.vertexAttrib4f(5, 0, 0, 0, 0);
    gl.vertexAttrib4f(6, 1, 1, 1, 0);
    gl.vertexAttrib4f(7, 1, 1, 1, 1);
    const go = (first: number, count: number) => gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, first * 4);
    this.runs(this.lumps, eye, eye.reach ?? 1300, go);
    if (all) this.runs(this.tiles, eye, 1300, go);
  }
  drawWater(eye: Eye) {
    if (!this.water) return;
    const { gl } = this;
    gl.bindVertexArray(this.water.vao);
    this.runs(this.pools, eye, 1300, (first, count) => gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, first * 4));
  }
  private seat(from: WebGLBuffer, first: number) {
    const { gl } = this;
    gl.bindBuffer(gl.ARRAY_BUFFER, from);
    for (const [i, size, type, norm, at] of [[5, 4, gl.FLOAT, false, 0], [6, 4, gl.FLOAT, false, 16], [7, 4, gl.UNSIGNED_BYTE, true, 32]] as const) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribDivisor(i, 1);
      gl.vertexAttribPointer(i, size, type, norm, SEAT, first * SEAT + at);
    }
  }
  drawProps(eye: Eye, far: (metres: number) => void, shadow = false) {
    const { gl } = this;
    gl.bindVertexArray(this.kit.vao);
    for (const p of this.props.values()) {
      if (!p.groups.length || (shadow && !p.casts)) continue;
      let told = false;
      this.runs(p.groups, eye, Math.min(p.far, eye.reach ?? 1e9), (first, count) => {
        if (!told) far(p.far);
        told = true;
        this.seat(this.seats, first);
        gl.drawElementsInstanced(gl.TRIANGLES, p.count, gl.UNSIGNED_INT, p.first * 4, count);
      });
    }
    for (const m of this.moving) {
      far(0);
      this.seat(this.live, m.from);
      gl.drawElementsInstanced(gl.TRIANGLES, m.prop.count, gl.UNSIGNED_INT, m.prop.first * 4, m.count);
    }
  }
  /** Things that move by themselves, and the bottles still on the road. */
  stir(clock: number, bottles: { p: V3; yaw: number; size: number }[]) {
    const { gl } = this, sorted = new Map<string, number[]>();
    const add = (mesh: string, p: V3, yaw: number, size: number, tint: V3) => {
      if (size <= 0) return;
      let list = sorted.get(mesh);
      if (!list) sorted.set(mesh, (list = []));
      list.push(p[0], p[1], p[2], yaw, size, size, size, 0, tint[0], tint[1], tint[2]);
    };
    for (const m of this.movers) {
      const n = m.at(clock);
      add(m.mesh, n.p, n.yaw, n.size, n.tint);
    }
    for (const b of bottles) add('bottle', b.p, b.yaw, b.size, [1, 1, 1]);
    const f = new Float32Array(this.bytes), u = new Uint8Array(this.bytes);
    let k = 0;
    this.moving = [];
    for (const [mesh, list] of sorted) {
      const prop = this.props.get(mesh);
      if (!prop) continue;
      const from = k;
      for (let i = 0; i < list.length && k < LIVE; i += 11, k++) {
        for (let q = 0; q < 8; q++) f[k * 9 + q] = list[i + q];
        for (let q = 0; q < 3; q++) u[k * SEAT + 32 + q] = list[i + 8 + q] * 255;
        u[k * SEAT + 35] = 255;
      }
      this.moving.push({ prop, from, count: k - from });
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.live);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, u, 0, k * SEAT);
  }
  drop() {
    const { gl } = this;
    if (!this.ready) return;
    this.kit.drop();
    this.ground.drop();
    for (const sheet of [this.water, this.tar]) {
      if (!sheet) continue;
      gl.deleteVertexArray(sheet.vao);
      sheet.buffers.forEach((b) => gl.deleteBuffer(b));
    }
    gl.deleteBuffer(this.seats);
    gl.deleteBuffer(this.live);
    gl.deleteTexture(this.signs);
    gl.deleteTexture(this.ridge);
    gl.deleteTexture(this.clouds);
  }
}

function ridgeTexture(gl: GL, look: Look) {
  const n = 4096, data = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) look.ridge(i / n).forEach((v, c) => (data[i * 4 + c] = v));
  const id = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, id);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, n, 1, 0, gl.RGBA, gl.FLOAT, data);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return id;
}
