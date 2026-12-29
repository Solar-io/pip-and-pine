// Lays one place out: ground, road furniture, bridges and tunnels as plain lists, ready to go to the GPU.
import type { PlaceId, Track } from '../contract';
import { LANE, shortcutX } from '../geometry';
import { BEFORE, Land, STEP, type Side } from './land';
import { clamp, cross, hash, mix, norm, rgb, seeded, smooth, sub, type V3 } from './math';
import { MAT, Mesh } from './mesh';
import { LOOKS, type Look } from './places';
import { props, type Kit } from './props';
import { paintSigns, type Signs } from './signs';

export const CHUNK = 64;
export const EDGE = 0.75; // width of the kerb strip outside the road
export interface Spot {
  up?: number; turn?: number; face?: 'road' | 'back' | 'away'; size?: number; stretch?: V3; tint?: string | V3; own?: number; day?: number;
  /** Clear ground this prop needs around it; it is left out when a road runs there. */
  room?: number;
  flat?: boolean; // stand at road height instead of on the ground
}
const E_COLS = [0, 0.9, 2.2, 4.5, 8, 12.5, 18, 25, 34];

export class Scene {
  land: Land;
  look: Look;
  kit: Kit;
  signs: Signs;
  chunks: Mesh[] = [];
  placed = new Map<string, number[]>(); // x y z yaw | sx sy sz own | r g b day | s
  movers: { mesh: string; at: (t: number) => { p: V3; yaw: number; size: number; tint: V3 } }[] = [];
  roadRows: number[] = [];
  roadIndex: number[] = [];
  tiles: { mesh: Mesh; water: number[]; waterIndex: number[] }[] = [];
  rand: () => number;

  constructor(readonly track: Track, readonly id: PlaceId) {
    this.look = LOOKS[id];
    this.land = new Land(track, this.look.shape, this.look.under, id === 'glacier' ? 15 : 13);
    this.signs = paintSigns(track, id);
    this.kit = props(id, this.signs.rect, track.shortcuts.map((c) => c.side));
    this.rand = seeded(id.length * 7919 + track.length);
  }
  bulk(s: number) {
    const i = Math.max(0, Math.floor((s + BEFORE) / CHUNK));
    return (this.chunks[i] ??= new Mesh());
  }
  half(s: number) {
    return this.land.spot(s).width / 2;
  }

  put(name: string, s: number, x: number, o: Spot = {}) {
    const land = this.land, p = land.spot(s);
    const px = p.x + Math.cos(p.heading) * x, pz = p.z + Math.sin(p.heading) * x;
    const side: Side = x >= 0 ? 1 : -1, off = Math.abs(x) - p.width / 2;
    let up = p.y;
    if (!o.flat) {
      const n = off > 10 ? land.near(px, pz) : { d: Math.abs(x), s, side };
      const room = o.room ?? 1;
      if (off > 0 && n.d < land.spot(n.s).width / 2 + land.clear(n.s, n.side) + room) return false;
      up = off > 30 ? land.height(px, pz) : land.beside(Math.max(0, n.d - p.width / 2), n.side, n.s, px, pz);
    }
    const yaw = p.heading + (o.face === 'road' ? (side * Math.PI) / 2 : o.face === 'away' ? (-side * Math.PI) / 2 : o.face === 'back' ? Math.PI : 0) + (o.turn ?? 0);
    const k = o.size ?? 1, [sx, sy, sz] = o.stretch ?? [1, 1, 1];
    const tint = typeof o.tint === 'string' ? rgb(o.tint) : (o.tint ?? [1, 1, 1]);
    const list = this.placed.get(name) ?? this.placed.set(name, []).get(name)!;
    list.push(px, up + (o.up ?? 0), pz, yaw, k * sx, k * sy, k * sz, o.own ?? hash(px * 10, pz * 10), tint[0], tint[1], tint[2], o.day ?? 1, s);
    return true;
  }
  /** Walk along the road. Positions wander by `jitter` of a step. */
  along(from: number, to: number, step: number, draw: (s: number, i: number) => void, jitter = 0.35) {
    let i = 0;
    for (let s = from; s < to; s += step, i++) draw(s + (this.rand() - 0.5) * step * jitter, i);
  }
  /** Edge offset to world x on that side, clearing any side road. */
  out(s: number, side: Side, e: number) {
    return side * (this.half(s) + this.land.clear(s, side) + e);
  }
  shut(s: number, slack = 6) {
    return this.land.in(this.land.tunnels, s, slack);
  }
  over(s: number, slack = 4) {
    return this.land.in(this.land.bridges, s, slack);
  }
  open(s: number, slack = 6) {
    return !this.shut(s, slack) && !this.over(s, slack);
  }

  // ---- Ground close to the road ----
  ribbon() {
    const { land, look } = this;
    const end = land.end, cuts = [-BEFORE, ...land.tunnels.flatMap((t) => [t.from, t.to]), end];
    for (let k = 0; k + 1 < cuts.length; k++) {
      const inside = k % 2 === 1;
      const rows: { s: number; left: V3[]; right: V3[] }[] = [];
      for (let s = cuts[k]; s <= cuts[k + 1]; s += STEP) {
        const p = land.spot(s), hw = p.width / 2;
        const line = (side: Side) =>
          E_COLS.map((e): V3 => {
            // On the inside of a tight bend the far columns would cross; hold them short of the centre.
            const tight = p.curve * side > 0 ? 0.85 / Math.max(1e-6, Math.abs(p.curve)) : 1e9;
            const q = Math.min(hw + e, tight), x = p.x + Math.cos(p.heading) * q * side, z = p.z + Math.sin(p.heading) * q * side;
            return [x, land.beside(q - hw, side, s, x, z, inside) - (e > 30 ? 0.5 : 0), z];
          });
        rows.push({ s, left: line(-1), right: line(1) });
      }
      for (const side of [-1, 1] as Side[]) {
        const grid = rows.map((r) => (side < 0 ? r.left : r.right));
        const normal = grid.map((row, i) =>
          row.map((_, j) => {
            const a = grid[Math.min(grid.length - 1, i + 1)][j], b = grid[Math.max(0, i - 1)][j];
            const c = row[Math.min(row.length - 1, j + 1)], d = row[Math.max(0, j - 1)];
            const n = norm(cross(sub(c, d), sub(a, b)));
            return (n[1] < 0 ? [-n[0], -n[1], -n[2]] : n) as V3;
          }),
        );
        let mesh: Mesh | undefined, last: number[] = [];
        rows.forEach((r, i) => {
          const emit = (m: Mesh) =>
            grid[i].map((p, j) => {
              const soil = look.soil(inside ? 40 : Math.max(0, E_COLS[j] - land.clear(r.s, side)), side, r.s, normal[i][j][1], p[1], p[0], p[2]);
              m.ink(soil, { mat: MAT.ground });
              return m.v(p, normal[i][j], p[0], p[2], j === 0 ? 0.8 : 1);
            });
          const here = this.bulk(r.s - STEP);
          if (i && mesh !== here) last = [];
          if (i && !last.length) {
            const keep = i - 1, prev = rows[keep];
            last = grid[keep].map((p, j) => {
              const soil = look.soil(inside ? 40 : Math.max(0, E_COLS[j] - land.clear(prev.s, side)), side, prev.s, normal[keep][j][1], p[1], p[0], p[2]);
              here.ink(soil, { mat: MAT.ground });
              return here.v(p, normal[keep][j], p[0], p[2], j === 0 ? 0.8 : 1);
            });
          }
          if (!i) return;
          mesh = here;
          const now = emit(here);
          for (let j = 0; j + 1 < now.length; j++) {
            if (side > 0) here.idx.push(last[j], last[j + 1], now[j + 1], last[j], now[j + 1], now[j]);
            else here.idx.push(last[j + 1], last[j], now[j], last[j + 1], now[j], now[j + 1]);
          }
          last = now;
        });
      }
      // The strip under a bridge or over a tunnel.
      for (let i = 0; i + 1 < rows.length; i++) {
        const s = rows[i].s + 2;
        if (!inside && !this.over(s, 0)) continue;
        const [a, b, c, d] = [rows[i].left[0], rows[i].right[0], rows[i + 1].right[0], rows[i + 1].left[0]];
        this.bulk(rows[i].s).ink(look.soil(40, 1, s, 1, a[1], a[0], a[2]), { mat: MAT.ground }).quad(a, b, c, d);
      }
      // The face of the hill at each tunnel mouth.
      if (inside)
        for (const [i, way] of [[0, 1], [rows.length - 1, -1]] as const) {
          const r = rows[i], m = this.bulk(r.s);
          for (const side of [-1, 1] as Side[]) {
            const top = side < 0 ? r.left : r.right;
            for (let j = 1; j + 1 < top.length; j++) {
              const low = (p: V3, e: number): V3 => [p[0], land.beside(e, side, r.s, p[0], p[2], false) - 0.6, p[2]];
              const [p, q] = [top[j], top[j + 1]], [pl, ql] = [low(p, E_COLS[j]), low(q, E_COLS[j + 1])];
              m.ink(this.rockInk(), { mat: this.id === 'glacier' ? MAT.ice : this.id === 'lantern' ? MAT.stone : MAT.rock });
              if (side * way > 0) m.quad(pl, ql, q, p, undefined, 0.7);
              else m.quad(ql, pl, p, q, undefined, 0.7);
            }
          }
        }
    }
  }
  rockInk() {
    return { harbor: '#c4ac82', mesa: '#b9552f', lantern: '#7d858a', glacier: '#9ccfe8', ember: '#574b46' }[this.id];
  }

  // ---- Open country, on a grid ----
  *country() {
    const { land, look } = this;
    const CELL = 13, REACH = 560, TILE = 10;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const r of land.rows) (x0 = Math.min(x0, r.x)), (x1 = Math.max(x1, r.x)), (z0 = Math.min(z0, r.z)), (z1 = Math.max(z1, r.z));
    x0 -= REACH;
    z0 -= REACH;
    const nx = Math.ceil((x1 + REACH - x0) / CELL), nz = Math.ceil((z1 + REACH - z0) / CELL), W = nx + 1;
    const near = new Float32Array(W * (nz + 1)), high = new Float32Array(W * (nz + 1)), wet = new Float32Array(W * (nz + 1)), along = new Float32Array(W * (nz + 1)), sides = new Int8Array(W * (nz + 1));
    // A coarse pass throws out whatever lies too far to see.
    const rough = land.rows.filter((_, i) => i % 24 === 0);
    for (let j = 0; j <= nz; j++) {
      for (let i = 0; i <= nx; i++) {
        const k = j * W + i, x = x0 + i * CELL, z = z0 + j * CELL;
        let far = 1e18;
        for (const r of rough) far = Math.min(far, (r.x - x) ** 2 + (r.z - z) ** 2);
        near[k] = Math.sqrt(far);
        if (near[k] > REACH + 60) continue;
        const n = land.near(x, z);
        near[k] = n.d;
        along[k] = n.s;
        sides[k] = n.side;
        high[k] = land.height(x, z) - (n.d < 46 ? 0.5 : 0);
        wet[k] = look.liquid ? look.liquid.level(n.s, n.side) : -999;
      }
      if (j % 12 === 11) yield;
    }
    const dry = (k: number) => near[k] < 31, gone = (k: number) => near[k] > REACH;
    for (let tz = 0; tz < nz; tz += TILE) {
      for (let tx = 0; tx < nx; tx += TILE) {
        const mesh = new Mesh(), water: number[] = [], waterIndex: number[] = [];
        const made = new Map<number, number>(), poured = new Map<number, number>();
        const vertex = (k: number) => {
          let v = made.get(k);
          if (v === undefined) {
            const i = k % W, j = Math.floor(k / W), x = x0 + i * CELL, z = z0 + j * CELL;
            const h = (a: number, b: number) => {
              const q = clamp(b, 0, nz) * W + clamp(a, 0, nx);
              return near[q] > REACH + 60 ? high[k] : high[q];
            };
            const n = norm([h(i - 1, j) - h(i + 1, j), 2 * CELL, h(i, j - 1) - h(i, j + 1)]);
            mesh.ink(look.soil(near[k], sides[k] as Side, along[k], n[1], high[k], x, z), { mat: MAT.ground });
            made.set(k, (v = mesh.v([x, high[k], z], n, x, z)));
          }
          return v;
        };
        const pour = (k: number) => {
          let v = poured.get(k);
          if (v === undefined) {
            poured.set(k, (v = water.length / 4));
            water.push(x0 + (k % W) * CELL, wet[k], z0 + Math.floor(k / W) * CELL, wet[k] - high[k]);
          }
          return v;
        };
        for (let j = tz; j < Math.min(nz, tz + TILE); j++)
          for (let i = tx; i < Math.min(nx, tx + TILE); i++) {
            const a = j * W + i, b = a + 1, c = a + W, d = c + 1;
            if (gone(a) || gone(b) || gone(c) || gone(d)) continue;
            if (!(dry(a) || dry(b) || dry(c) || dry(d))) mesh.idx.push(vertex(a), vertex(c), vertex(b), vertex(b), vertex(c), vertex(d));
            // Water lies under the road as well, so bridges have something to cross.
            const level = Math.min(wet[a], wet[b], wet[c], wet[d]);
            if (level > -900 && Math.min(high[a], high[b], high[c], high[d]) < level + 0.6) waterIndex.push(pour(a), pour(c), pour(b), pour(b), pour(c), pour(d));
          }
        if (mesh.idx.length || waterIndex.length) this.tiles.push({ mesh, water, waterIndex });
      }
      yield;
    }
  }

  // ---- Tar ----
  road() {
    const { land, roadRows: v, roadIndex: idx } = this;
    const day = (s: number) => {
      let k = 1;
      for (const t of land.tunnels) k = Math.min(k, Math.max(1 - smooth(t.from - 1, t.from + 14, s), smooth(t.to - 14, t.to + 1, s)));
      return k;
    };
    this.day = day;
    let base = 0;
    for (const r of land.rows) {
      const hw = r.width / 2, c = Math.cos(r.heading), s = Math.sin(r.heading);
      for (const x of [-hw, 0, hw]) v.push(r.x + c * x, r.y, r.z + s * x, x, r.s, hw, day(r.s), r.curve, 0, 0, 0);
      if (base) idx.push(base - 3, base - 2, base + 1, base - 3, base + 1, base, base - 2, base - 1, base + 2, base - 2, base + 2, base + 1);
      base += 3;
    }
    this.mainIndex = idx.length;
    for (const cut of this.track.shortcuts) {
      let first = true;
      for (let s = cut.from; s <= cut.to; s += STEP) {
        const x = shortcutX(this.track, cut, s), p = land.spot(s);
        // Rises a hand's breadth over the main road where the two overlap.
        for (const e of [-LANE / 2, LANE / 2]) {
          const q = land.place(s, x + e, 0.035);
          v.push(q[0], q[1], q[2], e, s, LANE / 2, 1, p.curve, 1, 0, 0);
        }
        if (!first) idx.push(base - 2, base - 1, base + 1, base - 2, base + 1, base);
        first = false;
        base += 2;
      }
    }
  }
  day: (s: number) => number = () => 1;
  mainIndex = 0;

  /** Sweep an outline along the road. `line(s)` gives [x, up] corners, or nothing where it stops. */
  sweep(from: number, to: number, color: string | V3, mat: number, line: (s: number) => [number, number][] | undefined, o: { glow?: number; shut?: number; ao?: number[] } = {}) {
    const { land } = this;
    for (let s = from; s < to; s += STEP) {
      const e = Math.min(to, s + STEP), a = line(s), b = line(e);
      if (!a || !b) continue;
      const m = this.bulk(s).ink(color, { mat, glow: o.glow, shut: o.shut });
      let run = 0;
      for (let i = 0; i + 1 < a.length; i++) {
        const w = Math.hypot(a[i + 1][0] - a[i][0], a[i + 1][1] - a[i][1]);
        const p = [land.place(s, a[i][0], a[i][1]), land.place(s, a[i + 1][0], a[i + 1][1]), land.place(e, b[i + 1][0], b[i + 1][1]), land.place(e, b[i][0], b[i][1])];
        const n = norm(cross(sub(p[1], p[0]), sub(p[3], p[0])));
        const [x, y] = o.ao ? [o.ao[i], o.ao[i + 1]] : [1, 1];
        const v0 = m.v(p[0], n, run, s, x);
        m.v(p[1], n, run + w, s, y);
        m.v(p[2], n, run + w, e, y);
        m.v(p[3], n, run, e, x);
        m.idx.push(v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3);
        run += w;
      }
    }
  }
  /** Is the edge open here, for a side road joining or leaving? */
  mouth(s: number, side: Side) {
    const c = this.land.cut(s, side, 10);
    if (!c) return false;
    const x = Math.abs(shortcutX(this.track, c, clamp(s, c.from, c.to))) - LANE / 2;
    return x < this.half(s) + 0.9;
  }

  edges() {
    const { land, look, id } = this;
    const end = land.end, plain = { harbor: '#d8c7a2', mesa: '#c98552', lantern: '#8a9196', glacier: '#e9f1fa', ember: '#7a6f62' }[id];
    for (const side of [-1, 1] as Side[]) {
      // Lay the strip in the order that turns its face up on either side.
      const lay = (s: number, a: number, b: number, up: number, drop: number): [number, number][] => {
        const hw = this.half(s), line: [number, number][] = [[side * (hw + a), 0.012], [side * (hw + a + 0.08), up], [side * (hw + b), up], [side * (hw + b), drop]];
        return side > 0 ? line : line.reverse();
      };
      const bend = (s: number) => Math.abs(land.spot(s).curve) > 0.0034;
      this.sweep(-BEFORE, end, look.kerb, MAT.kerb, (s) => (bend(s) && !this.mouth(s, side) ? lay(s, -0.12, EDGE, 0.1, -0.3) : undefined));
      this.sweep(-BEFORE, end, plain, MAT.stone, (s) => ((!bend(s) || !bend(s + STEP) || !bend(s - STEP)) && !this.mouth(s, side) ? lay(s, 0, EDGE, 0.06, -0.3) : undefined));
      // Boards on the outside of sharp bends.
      let gap = 0;
      for (let s = 0; s < this.track.length; s += STEP) {
        const c = land.spot(s).curve;
        gap -= STEP;
        if (Math.abs(c) < 0.0075 || Math.sign(c) === side || gap > 0 || this.shut(s) || land.cut(s, side, 12)) continue;
        gap = 12;
        // The sheet's arrow points right; turn the board over for left-hand bends.
        this.put('chevron', s, side * (this.half(s) + 1.9), { stretch: [side < 0 ? 1.15 : -1.15, 1.15, 1], up: this.over(s, 0) ? 0 : 0.1, flat: true });
      }
    }
    // Side roads: a deck with sides, rails and lamps, and the sign that sends you there.
    this.track.shortcuts.forEach((cut, i) => {
      const x = (s: number) => shortcutX(this.track, cut, clamp(s, cut.from, cut.to));
      const deck = { harbor: '#8f6a48', mesa: '#a9683f', lantern: '#6f7a80', glacier: '#a9d4ea', ember: '#7d7461' }[id];
      for (const e of [-1, 1] as Side[])
        this.sweep(cut.from, cut.to, deck, id === 'harbor' ? MAT.wood : MAT.stone, (s) => {
          const a = x(s) + (e * LANE) / 2;
          if (e === -cut.side && Math.abs(a) < this.half(s) + 0.6) return undefined;
          const line: [number, number][] = [[a, 0.035], [a + e * 0.05, 0.22], [a + e * 0.4, 0.22], [a + e * 0.45, -3]];
          return e > 0 ? line : line.reverse();
        }, { ao: e > 0 ? [1, 1, 0.9, 0.5] : [0.5, 0.9, 1, 1] });
      this.put('cut' + i, cut.from - 16, cut.side * (this.half(cut.from) - 1.4), { flat: true });
      this.put('cut' + i, cut.from - 62, cut.side * (this.half(cut.from) - 1.4), { flat: true });
      for (let s = cut.from; s < cut.to; s += 2) {
        const inner = Math.abs(x(s)) - LANE / 2 - this.half(s);
        if (inner < 1.7) continue;
        this.put('nose', s + 1.2, cut.side * (this.half(s) + inner / 2 + 0.1), { flat: true, size: 0.85 });
        break;
      }
      this.cutDress(i);
    });
  }
  cutDress(i: number) {
    const cut = this.track.shortcuts[i], { id } = this;
    const lamp = { harbor: 'lamp', mesa: 'fence', lantern: 'lamp', glacier: 'marker', ember: 'torch' }[id];
    for (let s = cut.from + 30; s < cut.to - 20; s += id === 'mesa' || id === 'glacier' ? 6 : 16) {
      const x = Math.abs(shortcutX(this.track, cut, s));
      const room = x - LANE / 2 - this.half(s);
      if (id === 'mesa') this.put(lamp, s, cut.side * (x + LANE / 2 + 0.8), { flat: true, face: 'road' });
      else this.put(lamp, s, cut.side * (x + LANE / 2 + 0.75), { flat: true, face: 'road' });
      if (room > 3 && id !== 'mesa') this.put(id === 'glacier' ? 'marker' : id === 'lantern' ? 'planter' : id === 'harbor' ? 'bush' : 'fern', s + 5, cut.side * (this.half(s) + room / 2 + 0.3), { flat: true, up: 0.02, turn: Math.PI / 2 });
    }
    if (id === 'lantern') this.along(cut.from + 40, cut.to - 30, 15, (s) => this.put('string', s, shortcutX(this.track, cut, s), { flat: true, up: -1.6, stretch: [0.4, 1, 1] }), 0);
    if (id === 'harbor') this.along(cut.from + 44, cut.to - 40, 9, (s, k) => this.put(k % 3 ? 'stall' : 'crates', s, cut.side * (Math.abs(shortcutX(this.track, cut, s)) + LANE / 2 + 2.7), { face: 'road', tint: ['#ec7a4a', '#2f8a83', '#e0a02f'][k % 3], room: 0, flat: i === 1 }));
    if (id === 'ember') this.along(cut.from + 50, cut.to - 40, 22, (s) => this.put('pillar', s, cut.side * (Math.abs(shortcutX(this.track, cut, s)) + LANE / 2 + 2.6), { flat: true }));
  }

  /** A low wall or guard rail along the edge for as long as `where` says so. */
  wall(from: number, to: number, side: Side, kind: 'rail' | 'stone' | 'jersey' | 'snow' | 'lit') {
    const { look } = this;
    const okay = (s: number) => !this.mouth(s, side) && !this.shut(s, -1);
    const base = (s: number) => this.half(s) + EDGE + 0.12;
    const line = (corners: [number, number][]) => (s: number): [number, number][] | undefined => {
      if (!okay(s)) return undefined;
      const b = base(s), out = corners.map(([x, y]): [number, number] => [side * (b + x), y]);
      return side > 0 ? out : out.reverse();
    };
    if (kind === 'rail') {
      this.sweep(from, to, '#e4e0d4', MAT.metal, line([[0.02, 0.5], [0.0, 0.58], [0.07, 0.66], [0.0, 0.74], [0.02, 0.84], [0.09, 0.84], [0.09, 0.5]]));
      this.sweep(from, to, look.kerb, MAT.metal, line([[-0.01, 0.86], [-0.01, 0.95], [0.1, 0.95], [0.1, 0.86]]));
      for (let s = from; s < to; s += 4) if (okay(s)) this.post(s, side * (base(s) + 0.14), 0.12, 0.92, '#8d9698');
    } else if (kind === 'stone') {
      this.sweep(from, to, look.wall, MAT.stone, line([[0, -0.4], [0.02, 0.72], [0.44, 0.72], [0.46, -2.5]]), { ao: side > 0 ? [0.6, 1, 1, 0.7] : [0.7, 1, 1, 0.6] });
      this.sweep(from, to, '#fff3da', MAT.plain, line([[-0.05, 0.72], [-0.05, 0.86], [0.5, 0.86], [0.5, 0.72]]));
    } else if (kind === 'jersey' || kind === 'lit') {
      this.sweep(from, to, look.wall, MAT.stone, line([[0, -0.3], [0.04, 0.3], [0.18, 0.95], [0.4, 0.95], [0.55, 0.3], [0.6, -3]]), { ao: side > 0 ? [0.6, 0.85, 1, 1, 0.8, 0.6] : [0.6, 0.8, 1, 1, 0.85, 0.6] });
      this.sweep(from, to, kind === 'lit' ? '#ff8a3d' : '#ec5a2c', MAT.plain, line([[0.03, 0.42], [0.075, 0.6]]), { glow: kind === 'lit' ? 0.72 : 0 });
    } else this.sweep(from, to, '#f2f7ff', MAT.plain, line([[-0.3, -0.05], [0.0, 0.5 ], [0.5, 0.78], [1.1, 0.7], [1.9, 0.1]]), { ao: side > 0 ? [0.8, 0.95, 1, 1, 0.94] : [0.94, 1, 1, 0.95, 0.8] });
  }
  post(s: number, x: number, w: number, h: number, color: string) {
    const [a, b, c] = this.land.place(s, x), m = this.bulk(s).ink(color);
    m.at(a, b, c, () => m.box(0, -0.2, 0, w, h + 0.2, w, { top: false }), -this.land.spot(s).heading);
  }
  /** A bar between two spots given as [s, x, up]. */
  beam(a: V3, b: V3, r: number, n = 4) {
    this.bulk(a[0]).bar(this.land.place(...a), this.land.place(...b), r, n);
  }

  // ---- Under and through ----
  tunnels() {
    const { id, land } = this;
    for (const t of land.tunnels) {
      const wide = (s: number) => this.half(s) + 1.1;
      const arc = (w: number, tall: number, n = 10): [number, number][] => {
        const out: [number, number][] = [[-w, -0.2], [-w, tall * 0.44]];
        for (let i = 1; i < n; i++) {
          const a = Math.PI - (i / n) * Math.PI;
          out.push([Math.cos(a) * w, tall * 0.44 + Math.sin(a) * tall * 0.56]);
        }
        out.push([w, tall * 0.44], [w, -0.2]);
        return out;
      };
      const TALL = 7.6;
      const mat = { harbor: MAT.stone, mesa: MAT.rock, lantern: MAT.stone, glacier: MAT.ice, ember: MAT.rock }[id];
      const ink = { harbor: '#c4ac82', mesa: '#b9552f', lantern: '#c9c0ac', glacier: '#8fcdea', ember: '#4c413d' }[id];
      // Drawn outward side in: the tube is only ever seen from within.
      for (let s = t.from; s < t.to; s += STEP) this.sweep(s, s + STEP, ink, mat, (q) => arc(wide(q), TALL).reverse(), { shut: 1 - this.day(s + 2) * 0.9, ao: Array(13).fill(1).map((_, i) => 0.62 + 0.38 * Math.sin((i / 12) * Math.PI)) });
      for (let s = t.from + 6; s < t.to; s += 12) {
        const w = wide(s) - 0.02, shut = 1 - this.day(s) * 0.9;
        // A rib, and the lamp that rides on it.
        const rib = arc(w - 0.02, TALL - 0.04), inner = arc(w - 0.42, TALL - 0.44);
        const m = this.bulk(s).ink(id === 'glacier' ? '#d6f1fb' : id === 'lantern' ? '#b5432c' : id === 'ember' ? '#3a312f' : '#8a5a3a', { mat: id === 'mesa' ? MAT.wood : id === 'glacier' ? MAT.ice : MAT.plain, shut });
        for (let i = 0; i + 1 < rib.length; i++) {
          const p = (q: [number, number], d: number) => land.place(s + d, q[0], q[1]);
          m.quad(p(inner[i], -0.25), p(inner[i + 1], -0.25), p(rib[i + 1], -0.25), p(rib[i], -0.25));
          m.quad(p(inner[i + 1], -0.25), p(inner[i], -0.25), p(inner[i], 0.25), p(inner[i + 1], 0.25));
        }
        if (id === 'ember') {
          m.ink('#ff7a2a', { mat: MAT.lava, glow: 0.8, shut });
          for (const side of [-1, 1]) {
            const x = side * (w - 0.05), z = 5 + hash(s, side) * 2;
            m.quad(land.place(s + 1, x, 0.1), land.place(s + z, x, 0.1), land.place(s + z - 1, x, 1.4 + hash(s, 3) * 1.6), land.place(s + 2, x, 0.7));
          }
        }
        m.ink(id === 'glacier' ? '#c8f2ff' : '#ffcf7a', { glow: 0.9, shut });
        const [a, b, c] = land.place(s, 0, TALL - 0.75);
        m.at(a, b, c, () => m.box(0, 0, 0, id === 'lantern' ? 3.4 : 1.3, 0.16, 0.5, { under: true }), -land.spot(s).heading);
        if (id === 'lantern')
          for (const side of [-1, 1]) {
            const [p, q, r] = land.place(s + 6, side * (w - 0.1), 3.4);
            m.at(p, q, r, () => m.box(0, 0, 0, 0.14, 0.22, 9, { under: true }), -land.spot(s + 6).heading);
          }
      }
      for (const [s, way] of [[t.from, 1], [t.to, -1]] as const) {
        // The mouth: the hill above the arch, then a dressed frame standing proud of it.
        const w = wide(s), hole = arc(w, TALL), m = this.bulk(s - (way < 0 ? STEP : 0));
        const rock = { mat: id === 'lantern' ? MAT.stone : id === 'glacier' ? MAT.ice : MAT.rock };
        const top = (x: number) => {
          const [a, , c] = land.place(s, x);
          return land.beside(0, x < 0 ? -1 : 1, s, a, c, true) - land.spot(s).y;
        };
        m.ink(this.rockInk(), rock);
        const flip = way > 0;
        const face = (a: V3, b: V3, c: V3, d: V3) => (flip ? m.quad(a, b, c, d) : m.quad(b, a, d, c));
        for (let i = 1; i + 2 < hole.length; i++) {
          const [p, q] = [hole[i], hole[i + 1]];
          face(land.place(s, p[0], p[1]), land.place(s, q[0], q[1]), land.place(s, q[0], top(q[0])), land.place(s, p[0], top(p[0])));
        }
        const frame = arc(w + 1.5, TALL + 1.5), out = -way * 0.9;
        m.ink({ harbor: '#efe2c4', mesa: '#8a5a3a', lantern: '#c23b22', glacier: '#d6eefa', ember: '#8f8773' }[id], { mat: id === 'mesa' ? MAT.wood : id === 'ember' ? MAT.stone : MAT.plain });
        for (let i = 0; i + 1 < hole.length; i++) {
          const [p, q, a, b] = [hole[i], hole[i + 1], frame[i], frame[i + 1]];
          face(land.place(s + out, p[0], p[1]), land.place(s + out, q[0], q[1]), land.place(s + out, b[0], b[1]), land.place(s + out, a[0], a[1]));
          face(land.place(s + out, a[0], a[1]), land.place(s + out, b[0], b[1]), land.place(s, b[0], b[1]), land.place(s, a[0], a[1]));
          face(land.place(s, p[0], p[1]), land.place(s, q[0], q[1]), land.place(s + out, q[0], q[1]), land.place(s + out, p[0], p[1]));
        }
        m.ink('#ffc368', { glow: 0.8 });
        for (let i = 2; i + 2 < frame.length; i += 2) {
          const [a, b, c] = land.place(s + out * 1.2, mix(hole[i][0], frame[i][0], 0.5), mix(hole[i][1], frame[i][1], 0.5));
          m.at(a, b, c, () => m.ball(0, 0, 0, 0.24, 0.24, 0.24, { fine: false, ao: 1 }));
        }
      }
    }
  }
  bridges() {
    const { id, land } = this;
    for (const b of land.bridges) {
      const L = b.to - b.from, x = (s: number) => this.half(s) + 1.35;
      const deck = { harbor: '#e9dfc6', mesa: '#9a6842', lantern: '#7a848a', glacier: '#8fa0b0', ember: '#6f665b' }[id];
      // Deck edge, belly and walkway.
      this.sweep(b.from - 8, b.to + 8, deck, id === 'mesa' ? MAT.wood : MAT.stone, (s) => {
        const w = x(s);
        return [[w - 0.7, 0.05], [w, 0.05], [w, -1.2], [w - 2, -2], [2 - w, -2], [-w, -1.2], [-w, 0.05], [0.7 - w, 0.05]];
      }, { ao: [1, 1, 0.7, 0.45, 0.45, 0.7, 1, 1] });
      const t = (s: number) => (s - b.from) / L;
      const foot = (s: number, side: number) => {
        const p = land.place(s, side * x(s));
        return land.beside(1.5, side as Side, s, p[0], p[2]) - land.spot(s).y;
      };
      const pier = (s: number, w: number, color: string, mat: number) => {
        for (const side of [-1, 1] as Side[]) {
          const d = foot(s, side);
          if (d > -3) continue;
          const [a, y, c] = land.place(s, side * (x(s) - 1.4), d - 1), m = this.bulk(s).ink(color, { mat });
          m.at(a, y, c, () => m.box(0, 0, 0, w, -d - 0.6, w * 1.3, { ao: 0.6, top: false, taper: 0.84 }), -land.spot(s).heading);
        }
      };
      if (id === 'harbor') {
        // White steel: a shallow bow either side, tied across at the crown.
        const high = (s: number) => 1.2 + 8.4 * Math.sin(Math.PI * clamp((t(s) * 2) % 1)) ** 0.75;
        for (const side of [-1, 1]) {
          for (let s = b.from; s < b.to; s += 8) {
            const e = s + 8, w0 = side * x(s), w1 = side * x(e), m = this.bulk(s);
            m.ink('#fff6e4', { mat: MAT.metal });
            this.beam([s, w0, high(s)], [e, w1, high(e)], 0.24, 6);
            this.beam([s, w0, 0.05], [s, w0, high(s)], 0.12);
            this.beam([s, w0, s % 16 ? high(s) : 0.1], [e, w1, s % 16 ? 0.1 : high(e)], 0.07);
            m.ink('#e0523a', { mat: MAT.metal });
            this.beam([s, w0, 1], [e, w1, 1], 0.08);
            this.beam([s, w0, 0.55], [e, w1, 0.55], 0.05);
          }
        }
        for (let s = b.from + 32; s < b.to; s += 24) {
          this.bulk(s).ink('#fff6e4', { mat: MAT.metal });
          if (high(s) > 7) this.beam([s, -x(s), high(s)], [s, x(s), high(s)], 0.16, 5);
          pier(s, 1.7, '#d9ccb0', MAT.stone);
        }
      } else if (id === 'mesa') {
        for (let s = b.from; s < b.to; s += 4)
          for (const side of [-1, 1] as Side[]) {
            if (side > 0 && land.cut(s, 1, 0)) continue;
            const w0 = side * (x(s) - 0.2), w1 = side * (x(s + 4) - 0.2);
            this.bulk(s).ink('#a87048', { mat: MAT.wood });
            this.beam([s, w0, -0.4], [s, w0, 1.5], 0.12);
            this.beam([s, w0, 1.4], [s + 4, w1, 1.4], 0.09);
            this.beam([s, w0, 0.75], [s + 4, w1, 0.75], 0.08);
            this.beam([s, w0, s % 8 ? 0.1 : 1.4], [s + 4, w1, s % 8 ? 1.4 : 0.1], 0.06);
          }
        // Trestle bents, crossed and crossed again down to the gorge.
        for (let s = b.from + 10; s < b.to; s += 14) {
          const d = Math.min(foot(s, -1), foot(s, 1));
          if (d > -4) continue;
          this.bulk(s).ink('#8a5a3a', { mat: MAT.wood });
          for (const k of [-1, -0.35, 0.35, 1]) this.beam([s, k * x(s) * 0.9, -1.6], [s, k * x(s) * 1.35, d - 1], 0.28, 5);
          for (let y = -2; y > d; y -= 7) {
            const a = 0.9 + 0.45 * (y / d), c = 0.9 + 0.45 * Math.min(1, (y - 7) / d);
            this.beam([s, -x(s) * a, y], [s, x(s) * a, y], 0.17);
            this.beam([s, -x(s) * a, y], [s, x(s) * c, y - 7], 0.11);
            this.beam([s, x(s) * a, y], [s, -x(s) * c, y - 7], 0.11);
          }
        }
      } else if (id === 'lantern') {
        for (const side of [-1, 1] as Side[]) this.wall(b.from - 8, b.to + 8, side, 'lit');
        for (let s = b.from + 18; s < b.to; s += 26) pier(s, 1.9, '#7a848a', MAT.stone);
      } else if (id === 'glacier') {
        // Two towers and a pair of slung cables.
        const towers = [b.from + L * 0.2, b.from + L * 0.8], tall = 19;
        const high = (s: number) => {
          const u = (s - towers[0]) / (towers[1] - towers[0]);
          return u < 0 ? mix(0.8, tall, clamp((s - b.from) / (L * 0.2))) : u > 1 ? mix(tall, 0.8, clamp((s - towers[1]) / (L * 0.2))) : 2.2 + (tall - 2.2) * (2 * u - 1) ** 2;
        };
        for (const side of [-1, 1]) {
          for (let s = b.from; s < b.to; s += 5) {
            const e = Math.min(b.to, s + 5), m = this.bulk(s).ink('#cf4a35', { mat: MAT.metal });
            this.beam([s, side * x(s), high(s)], [e, side * x(e), high(e)], 0.16, 5);
            m.ink('#e4ecf4');
            this.beam([s, side * x(s), 0], [s, side * x(s), high(s)], 0.045, 3);
            m.ink('#cf4a35', { mat: MAT.metal });
            this.beam([s, side * x(s), 1.05], [e, side * x(e), 1.05], 0.075);
            this.beam([s, side * x(s), 0.55], [e, side * x(e), 0.55], 0.05);
          }
          for (const s of towers) {
            const [a, y, c] = land.place(s, side * (x(s) + 0.3), 0), d = foot(s, side), m = this.bulk(s).ink('#8c99a6', { mat: MAT.stone });
            m.at(a, y, c, () => (m.box(0, d - 1, 0, 1.7, tall - d + 2, 2.4, { ao: 0.7, taper: 0.8 }), m.ink('#f6faff').box(0, tall + 1, 0, 1.7, 0.5, 2.3)), -land.spot(s).heading);
          }
        }
        for (const s of towers) for (const y of [8.4, 16]) {
          const [a, h, c] = land.place(s, 0, y), m = this.bulk(s).ink('#8c99a6', { mat: MAT.stone });
          m.at(a, h, c, () => (m.box(0, 0, 0, x(s) * 2 + 0.6, 1.1, 1.3, { under: true }), m.ink('#f6faff').box(0, 1.1, 0, x(s) * 2, 0.24, 1.3)), -land.spot(s).heading);
          for (let i = 0; i < 9; i++) m.ink('#c4ecfa', { mat: MAT.ice }).at(...land.place(s, (i / 8 - 0.5) * x(s) * 1.7, y), () => m.lathe([[0, -0.8 - hash(i, y) * 1.6], [0.17, 0]], 5, { ao: 1 }));
        }
      } else {
        // Old stone, chained and torch-lit.
        for (const side of [-1, 1] as Side[]) {
          this.wall(b.from - 8, b.to + 8, side, 'stone');
          for (let s = b.from + 6; s < b.to; s += 18) this.put('torch', s, side * (x(s) + 0.55), { flat: true, up: -0.2 });
        }
        for (let s = b.from + 18; s < b.to; s += 26) pier(s, 2.6, '#6f665b', MAT.stone);
      }
    }
  }
  ends() {
    const { track, land } = this;
    const gate = (name: string, s: number) => this.put(name, s, 0, { flat: true, stretch: [this.half(s) / 8, 1, 1] });
    gate('start', 5);
    gate('end', track.length + 0.5);
    for (const b of track.ramps) {
      if (b.kind === 'jump') this.put('jump', b.s, b.x, { flat: true, up: 0.02, stretch: [b.width + 0.6, 1, 1] });
      else this.put('kicker', b.s, land.kick(b).x, { flat: true, up: 0.02, stretch: [land.kick(b).w * b.side, 1, 1] });
      for (const side of [-1, 1]) this.put('cone', b.s - 15, b.x + side * (b.width / 2 + 0.5), { flat: true });
    }
    // Somebody came to watch.
    const coats = ['#ec5a2c', '#2b7f86', '#ffbf43', '#fff0cc', '#7b2742', '#5a8a52', '#3f6f9c'];
    const crowd = (from: number, to: number, side: Side, e: number, thick: number) => {
      for (let s = from; s < to; s += 0.72)
        for (let r = 0; r < thick; r++) {
          if (this.rand() < 0.22) continue;
          this.put('fan' + Math.floor(this.rand() * 3), s + this.rand() * 0.5, this.out(s, side, e + r * 0.85 + this.rand() * 0.3), { face: 'road', turn: (this.rand() - 0.5) * 0.9, tint: coats[Math.floor(this.rand() * 7)], size: 0.92 + this.rand() * 0.2, room: 0 });
        }
    };
    for (const s of [2, track.length + 4]) {
      for (const side of [-1, 1] as Side[]) {
        crowd(s - 22, s + 26, side, 2.4, 2);
        for (let k = 0; k < 4; k++) this.put('flag', s - 26 + k * 17, this.out(s, side, 1.75), { tint: coats[(k + (side > 0 ? 2 : 0)) % 4], flat: true });
      }
    }
    for (const s of [track.ramps[0].s + 40, ...track.ramps.slice(1).map((r) => r.s + 34)]) if (this.open(s, 30)) for (const side of [-1, 1] as Side[]) crowd(s - 9, s + 10, side, 2.6, 1);
  }
}
