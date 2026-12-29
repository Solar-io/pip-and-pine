// The maze itself: floor, hedges and everything that stands still. It is printed once for each
// maze on a sheet of its own, so a frame costs one drawImage however rich the hedge is.
import { hunters, TILE, tx, ty, type Maze } from '../glow-model';
import { box, gleam, line, mint, oval, wash, type Ink } from '../kit';
import { arc, at, curve, hash, look, strand, type Look } from './look';
import { bolster, candle, clock, cog, crystal, foxglove, fungus, lamp, owl, pebble, shell, snowdrop, starflower, stump, toadstool, topiary, tuft } from './props';

export const isPath = (m: Maze, i: number) => m.cells[i] !== undefined && m.cells[i] !== '#';
/** How far the top of a hedge stands above its foot. */
const LIFT = 9;
const BASE = 4;

/** Which neighbours are hedge too. The land outside the field counts as hedge. */
function around(m: Maze, i: number) {
  const x = i % m.n,
    y = Math.floor(i / m.n);
  const wall = (dx: number, dy: number) => {
    const u = x + dx,
      v = y + dy;
    return u < 0 || v < 0 || u >= m.n || v >= m.n || m.cells[v * m.n + u] === '#';
  };
  return { up: wall(0, -1), right: wall(1, 0), down: wall(0, 1), left: wall(-1, 0), wall };
}
/** Every hedge as one soft outline: outer corners rounded off, inner corners filled in. */
function outline(c: Ink, m: Maze, r = 14) {
  c.beginPath();
  for (let i = 0; i < m.cells.length; i++) {
    const x = (i % m.n) * TILE,
      y = Math.floor(i / m.n) * TILE,
      { up, right, down, left, wall } = around(m, i);
    if (!isPath(m, i)) {
      c.roundRect(x - (left ? 0.5 : 0), y - (up ? 0.5 : 0), TILE + (left ? 0.5 : 0) + (right ? 0.5 : 0), TILE + (up ? 0.5 : 0) + (down ? 0.5 : 0), [
        up || left ? 0 : r, up || right ? 0 : r, down || right ? 0 : r, down || left ? 0 : r,
      ]);
      continue;
    }
    const q = 9;
    for (const [on, u, v, sx, sy] of [
      [up && left, x, y, 1, 1], [up && right, x + TILE, y, -1, 1], [down && right, x + TILE, y + TILE, -1, -1], [down && left, x, y + TILE, 1, -1],
    ] as const) {
      // Two hedges that only touch at a corner keep their own round corners.
      if (!on || !wall(-sx, -sy)) continue;
      // The same winding as the squares, or the overlap would cut a hole.
      const a = [u + q * sx, v] as const,
        b = [u, v + q * sy] as const,
        [from, to] = sx * sy > 0 ? [a, b] : [b, a];
      c.moveTo(u - sx, v - sy);
      if (sx * sy > 0) c.lineTo(u + q * sx, v - sy);
      else c.lineTo(u - sx, v + q * sy);
      c.lineTo(from[0], from[1]);
      c.arcTo(u, v, to[0], to[1], q);
      if (sx * sy > 0) c.lineTo(u - sx, v + q * sy);
      else c.lineTo(u + q * sx, v - sy);
      c.closePath();
    }
  }
}
function slab(c: Ink, m: Maze, color: string, dx: number, dy: number, grow = 0) {
  c.save();
  c.translate(dx, dy);
  outline(c, m);
  c.fillStyle = color;
  c.fill();
  if (grow) {
    c.strokeStyle = color;
    c.lineWidth = grow * 2;
    c.lineJoin = 'round';
    c.stroke();
  }
  c.restore();
}

export function print(c: Ink, m: Maze) {
  const size = m.n * TILE,
    k = look[m.group];
  wash(c, size, k.floor[0], k.floor[1], size);
  c.lineJoin = 'round';
  for (let i = 0; i < m.cells.length; i++) if (isPath(m, i)) paving[k.twist](c, tx(m, i), ty(m, i), i, k, m);
  for (let i = 0; i < m.cells.length; i++) if (m.cells[i] === 'T') burrowFloor(c, tx(m, i), ty(m, i), i % m.n ? 1 : -1, k);
  for (const [j, i] of m.nests.entries()) nest(c, tx(m, i), ty(m, i), hunters[j].color, k);
  // Two steps of shade under the hedge, its foot, its face and then its top.
  slab(c, m, `rgba(${k.veil},.26)`, 2, BASE + 9);
  slab(c, m, `rgba(${k.veil},.42)`, 0, BASE + 4);
  slab(c, m, k.ink, 0, BASE, 1.6);
  slab(c, m, k.side, 0, BASE);
  c.save();
  c.translate(0, BASE);
  outline(c, m);
  c.clip();
  for (let i = 0; i < m.cells.length; i++) if (!isPath(m, i) && !around(m, i).down) face[k.twist](c, tx(m, i), ty(m, i) + TILE / 2, i, k);
  c.restore();
  // The far edge of the top catches the light: the leaves start a little below it.
  slab(c, m, k.ink, 0, BASE - LIFT, 1.6);
  slab(c, m, k.rim, 0, BASE - LIFT);
  c.save();
  c.translate(0, BASE - LIFT);
  outline(c, m);
  c.clip();
  c.translate(0, 2.2);
  outline(c, m);
  c.clip();
  c.fillStyle = k.top;
  c.fillRect(-9, -9, size + 18, size + 18);
  for (let i = 0; i < m.cells.length; i++) if (!isPath(m, i)) crown[k.twist](c, tx(m, i), ty(m, i), i, k, m);
  c.restore();
  for (let i = 0; i < m.cells.length; i++) if (!isPath(m, i)) ornament(c, m, i, k);
}

/** A maze at the size of a thumb: only its shape, with every path alight once it is done. */
export function sketch(c: Ink, m: Maze, lit: boolean) {
  const k = look[m.group],
    size = m.n * TILE;
  c.fillStyle = lit ? '#ffc648' : k.floor[1];
  c.fillRect(0, 0, size, size);
  for (let i = 0; i < m.cells.length; i++)
    if (isPath(m, i) && i !== m.start) oval(c, tx(m, i), ty(m, i), lit ? 11 : 6, lit ? 11 : 6, lit ? '#fff3bd' : k.mark);
  slab(c, m, lit ? '#a8591c' : k.ink, 0, 9);
  slab(c, m, k.top, 0, -3);
}

// --- Floors ---------------------------------------------------------------------------
type Paint = (c: Ink, a: number, b: number, i: number, k: Look, m: Maze) => void;
const paving: Record<Look['twist'], Paint> = {
  // Worn slate, no two slabs alike.
  garden(c, a, b, i, k) {
    const w = 34 + hash(i) * 3,
      h = 34 + hash(i, 1) * 3;
    box(c, a - w / 2, b - h / 2, w, h, 9, k.slab + (hash(i, 2) > 0.5 ? 'd8' : 'a8'));
    line(c, k.mark + '66', 1.3, a - w / 2 + 7, b - h / 2 + 2.5, a + w / 2 - 8, b - h / 2 + 2.5);
    if (hash(i, 3) < 0.28) strand(c, k.floor[0], 1.2, a - 14, b + hash(i, 4) * 16 - 4, a - 6, b + 2, a + 2, b - 6, a + 13, b + hash(i, 5) * 14 - 8);
    if (hash(i, 6) < 0.16) for (const d of [-1, 1]) oval(c, a + d * 3 + 8, b + 9 + d, 2.8, 1.7, k.fruit + '8c', undefined, 0, d);
  },
  // Trodden earth with stones worked up through it.
  tunnels(c, a, b, i, k, m) {
    oval(c, a, b, 19, 18, k.slab + '90');
    for (const d of [1, m.n]) if (isPath(m, i + d) && (d > 1 || i % m.n < m.n - 1)) line(c, k.slab + '90', 26, a, b, a + (d === 1 ? TILE : 0), b + (d === 1 ? 0 : TILE));
    for (let j = 0; j < 4; j++) oval(c, a - 16 + hash(i, j) * 32, b - 16 + hash(i, j + 9) * 32, 1.6 + hash(i, j + 20) * 1.8, 1.3, j % 2 ? k.mark : k.floor[0] + 'c0');
    if (hash(i, 30) < 0.1) at(c, a + 9, b + 9, 0.52, () => shell(c, '#a87a55', '#6b442c'));
  },
  // Two blues of courtyard tile, pinned with brass.
  gates(c, a, b, i, k, m) {
    const even = ((i % m.n) + Math.floor(i / m.n)) % 2;
    box(c, a - 18.5, b - 18.5, 37, 37, 4, even ? k.slab : k.slab + '86');
    line(c, k.mark + '80', 1.2, a - 14, b - 16.5, a + 14, b - 16.5);
    if (even) for (const [u, v] of [[-13, -12], [13, -12], [-13, 13], [13, 13]]) oval(c, a + u, b + v, 1.5, 1.5, '#cf9a52a0');
    else c.save(), c.translate(a, b), c.rotate(Math.PI / 4), c.strokeStyle = k.mark + '55', c.lineWidth = 1.4, c.strokeRect(-8.5, -8.5, 17, 17), c.restore();
  },
  // Mown dew and round stepping stones.
  buds(c, a, b, i, k) {
    oval(c, a, b + 1.6, 17.4, 16.4, k.floor[0] + 'b0');
    oval(c, a, b, 17, 15.6, k.slab);
    arc(c, k.mark + '70', 1.4, a, b, 13.6, 3.5, 5.6);
    for (const d of [-1, 1]) if (hash(i, d + 4) < 0.5) strand(c, '#7fb9a4b0', 1.6, a + d * 17, b + 18, a + d * 17, b + 14, a + d * 15, b + 12, a + d * 14, b + 10);
    if (hash(i, 7) < 0.14) oval(c, a - 9, b + 9, 3, 1.8, '#ffc2cf9c', undefined, 0, hash(i, 8) * 3);
  },
  // Still black water with stones just under it.
  dark(c, a, b, i, k) {
    oval(c, a, b, 17, 15.4, k.slab + 'c8');
    arc(c, k.mark + '8c', 1.3, a, b, 13.5, 3.3, 5);
    arc(c, k.mark + '5c', 1.2, a, b + 1, 17.6, 0.5, 1.9 + hash(i));
    if (hash(i, 2) < 0.18) line(c, k.mark + '70', 1.2, a - 6, b + 7, a + 5, b + 7);
  },
  // Ice that keeps a little of the sky.
  starfall(c, a, b, i, k) {
    box(c, a - 18, b - 18, 36, 36, 8, k.slab + (hash(i) > 0.5 ? 'c4' : '92'));
    line(c, k.mark + '5e', 2.2, a - 12, b + 5, a + 3, b - 12);
    line(c, k.mark + '44', 1.4, a - 4, b + 9, a + 10, b - 7);
    if (hash(i, 1) < 0.3) gleam(c, a + 11 - hash(i, 2) * 22, b + 12, 2.6, '#9fdcf07a');
  },
};
/** The way into a tunnel: the floor falls away into shadow, and three lights lead in. */
function burrowFloor(c: Ink, a: number, b: number, d: number, k: Look) {
  const dim = c.createLinearGradient(a + 20 * d, 0, a - 22 * d, 0);
  dim.addColorStop(0, `rgba(${k.veil},.9)`);
  dim.addColorStop(1, `rgba(${k.veil},0)`);
  c.fillStyle = dim;
  c.fillRect(a - 20, b - 20, 40, 40);
  for (const j of [0, 1]) {
    const u = a - d * (15 - j * 10);
    line(c, `${mint}${j ? 'd0' : '80'}`, 3, u - 3 * d, b - 6, u + 3 * d, b, u - 3 * d, b + 6);
  }
}
/** Each hunter's home: a round bed of twigs with a scrap of its own colour. */
function nest(c: Ink, a: number, b: number, color: string, k: Look) {
  oval(c, a, b + 2, 18, 15.5, k.ink + 'a0');
  oval(c, a, b, 17, 14.5, color + '30');
  for (let i = 0; i < 12; i++) {
    const t = (i * Math.PI) / 6;
    oval(c, a + 15 * Math.cos(t), b + 12.6 * Math.sin(t), 5.4, 2.1, i % 3 ? k.mark : color + 'd8', undefined, 0, t + 1.9);
  }
}

// --- The near side of a hedge -----------------------------------------------------------
const face: Record<Look['twist'], (c: Ink, a: number, b: number, i: number, k: Look) => void> = {
  garden(c, a, b, i, k) {
    for (let j = 0; j < 5; j++) oval(c, a - 17 + j * 8.5, b - 3 - hash(i, j) * 3, 4.2, 3, j % 2 ? k.top + '90' : k.ink + '70', undefined, 0, j % 2 ? 0.7 : -0.7);
  },
  tunnels(c, a, b, i, k) {
    for (let j = 0; j < 4; j++) line(c, j % 2 ? k.top + 'b0' : k.ink + 'a0', 1.8, a - 16 + j * 10, b - 11, a - 18 + j * 10 + hash(i, j) * 6, b + 1);
  },
  gates(c, a, b, _, k) {
    line(c, k.ink + '90', 1.2, a - 21, b - 5, a + 21, b - 5);
    for (const u of [-12, 8]) line(c, k.ink + '90', 1.2, a + u, b - 10, a + u, b - 5);
    for (const u of [-2, 18]) line(c, k.ink + '90', 1.2, a + u, b - 5, a + u, b);
  },
  buds(c, a, b, _, k) {
    c.setLineDash([3.4, 3]);
    line(c, k.rim + 'a8', 1.3, a - 21, b - 5, a + 21, b - 5);
    c.setLineDash([]);
  },
  dark(c, a, b, i, k) {
    for (let j = 0; j < 4; j++) line(c, k.top + '78', 1.6, a - 15 + j * 10, b - 11, a - 17 + j * 10 + hash(i, j) * 5, b + 1);
  },
  starfall(c, a, b, i, k) {
    for (let j = 0; j < 4; j++) {
      const u = a - 15 + j * 10;
      curve(c, k.leaf + 'd0', u - 3, b - 11, u - 1, b - 8, u, b - 5 + hash(i, j) * 3, u, b - 3 + hash(i, j) * 3, u, b - 5, u + 1, b - 8, u + 3, b - 11);
    }
  },
};

// --- The tops -----------------------------------------------------------------------------
const crown: Record<Look['twist'], Paint> = {
  garden(c, a, b, i, k) {
    for (let j = 0; j < 13; j++) {
      const u = a - 20 + hash(i, j) * 40,
        v = b - 20 + hash(i, j + 40) * 40,
        lean = (j % 2 ? 1 : -1) * (0.45 + hash(i, j + 80) * 0.6);
      oval(c, u, v + 1, 4.8, 8.4, k.side + 'c0', undefined, 0, lean);
      oval(c, u, v, 4.4, 7.8, j % 4 === 3 ? k.tip : j % 3 ? k.leaf : '#28846f', undefined, 0, lean);
      line(c, j % 4 === 3 ? k.leaf : k.top, 1, u - 4 * Math.sin(lean) * -1, v + 5, u - 4 * Math.sin(lean), v - 4);
    }
  },
  tunnels(c, a, b, i, k, m) {
    const { right, down } = around(m, i);
    for (let j = 0; j < 4; j++) oval(c, a - 18 + hash(i, j) * 36, b - 18 + hash(i, j + 5) * 36, 2.4 + 2 * hash(i, j + 10), 1.8, j % 2 ? k.side + '90' : k.tip + '70');
    // Roots run on from tile to tile, so each strand leaves where its neighbour's begins.
    const wave = (n: number, s: number) => 7 * Math.sin(n * 1.9 + s * 2.1);
    const col = i % m.n,
      row = Math.floor(i / m.n);
    if (right && col < m.n - 1)
      for (const s of [0, 1, 2]) {
        const p = b - 11 + s * 11 + wave(col + row * 3, s) * 0.5,
          q = b - 11 + s * 11 + wave(col + 1 + row * 3, s) * 0.5;
        strand(c, k.side, 6.4 - s, a, p + 1.6, a + 13, p + 6, a + 26, q - 5, a + 40, q + 1.6);
        strand(c, s === 1 ? k.tip : '#b98450', 4 - s * 0.6, a, p, a + 13, p + 5, a + 26, q - 6, a + 40, q);
      }
    if (down && row < m.n - 1)
      for (const s of [0, 1, 2]) {
        const p = a - 11 + s * 11 + wave(row + col * 3, s) * 0.5,
          q = a - 11 + s * 11 + wave(row + 1 + col * 3, s) * 0.5;
        strand(c, k.side, 6.4 - s, p + 1.4, b, p + 6, b + 13, q - 5, b + 26, q + 1.4, b + 40);
        strand(c, s === 1 ? k.tip : '#b98450', 4 - s * 0.6, p, b, p + 5, b + 13, q - 6, b + 26, q, b + 40);
      }
    if (hash(i, 50) < 0.34) for (let j = 0; j < 7; j++) oval(c, a - 12 + hash(i, j + 51) * 22, b - 10 + hash(i, j + 60) * 16, 5, 3.6, j % 2 ? k.leaf : '#667d38');
  },
  gates(c, a, b, i, k) {
    // Courses of brick, broken at the half.
    for (let r = 0; r < 4; r++)
      for (let q = -1; q < 2; q++) {
        const u = a - 20 + q * 20 + (r % 2 ? 10 : 0),
          h = hash(i, r * 3 + q + 1);
        box(c, u + 0.9, b - 20 + r * 10 + 0.9, 18.2, 8.2, 2.4, h > 0.72 ? k.tip : h > 0.4 ? '#c96d58' : '#a95249');
        line(c, k.rim + '38', 1, u + 3, b - 20 + r * 10 + 2.4, u + 15, b - 20 + r * 10 + 2.4);
      }
  },
  buds(c, a, b, i, k, m) {
    // A quilt over the bank: patches, running stitches, a few knots.
    const even = ((i % m.n) + Math.floor(i / m.n)) % 2;
    box(c, a - 20.5, b - 20.5, 41, 41, 0, even ? k.leaf : hash(i) > 0.55 ? '#f4cfcb' : '#93c4b8');
    c.setLineDash([4, 3.4]);
    c.strokeStyle = even ? '#7fb39a' : k.rim;
    c.lineWidth = 1.5;
    c.strokeRect(a - 16, b - 16, 32, 32);
    c.setLineDash([]);
    if (hash(i, 3) < 0.6) for (const [u, v] of [[-7, -6], [7, -5], [0, 7]]) oval(c, a + u, b + v, 2.4, 2.4, even ? k.tip : k.rim);
  },
  dark(c, a, b, i, k, m) {
    const { right, down } = around(m, i);
    const wave = (n: number, s: number) => 8 * Math.sin(n * 2.3 + s * 1.7);
    const col = i % m.n,
      row = Math.floor(i / m.n);
    const thorn = (u: number, v: number, turn: number) =>
      at(c, u, v, 1, () => curve(c, k.tip, -3, 0, -1, -2, 1, -6, 3, -9, 3, -5, 3, -2, 3, 0, 1, 1, -1, 1, -3, 0), turn);
    for (const [on, across] of [[right && col < m.n - 1, true], [down && row < m.n - 1, false]] as const) {
      if (!on) continue;
      for (const s of [0, 1, 2]) {
        const base = across ? row * 3 + col : col * 3 + row,
          p = -11 + s * 11 + wave(base, s) * 0.55,
          q = -11 + s * 11 + wave(base + 1, s) * 0.55,
          color = s === 1 ? '#5a75a3' : k.leaf;
        if (across) {
          strand(c, k.side, 7 - s, a, b + p + 1.6, a + 13, b + p + 8, a + 26, b + q - 7, a + 40, b + q + 1.6);
          strand(c, color, 4.4 - s * 0.7, a, b + p, a + 13, b + p + 7, a + 26, b + q - 8, a + 40, b + q);
          thorn(a + 12 + s * 7, b + (p + q) / 2, s * 0.8 - 0.8);
        } else {
          strand(c, k.side, 7 - s, a + p + 1.4, b, a + p + 8, b + 13, a + q - 7, b + 26, a + q + 1.4, b + 40);
          strand(c, color, 4.4 - s * 0.7, a + p, b, a + p + 7, b + 13, a + q - 8, b + 26, a + q, b + 40);
          thorn(a + (p + q) / 2, b + 12 + s * 7, 1.2 - s * 0.5);
        }
      }
    }
  },
  starfall(c, a, b, i, k) {
    // Wind-packed snow: blue hollows, white crests, a grain of glitter.
    for (let j = 0; j < 4; j++) {
      const u = a - 18 + hash(i, j) * 36,
        v = b - 17 + hash(i, j + 7) * 34;
      curve(c, '#93cbd6', u - 11, v + 2, u - 5, v - 5, u + 6, v - 4, u + 11, v + 2, u + 5, v + 5, u - 5, v + 6, u - 11, v + 2);
      curve(c, k.leaf, u - 11, v, u - 5, v - 7, u + 6, v - 6, u + 11, v, u + 4, v + 1, u - 5, v + 1, u - 11, v);
    }
    for (let j = 0; j < 3; j++) if (hash(i, j + 20) < 0.5) gleam(c, a - 15 + hash(i, j + 24) * 30, b - 15 + hash(i, j + 28) * 30, 2.8, k.tip);
  },
};

// --- What stands on them --------------------------------------------------------------------
function ornament(c: Ink, m: Maze, i: number, k: Look) {
  const { up, right, down, left } = around(m, i),
    row = Math.floor(i / m.n),
    col = i % m.n;
  // The signs hang over the first and last rows.
  if (!row || row === m.n - 1) return;
  const lone = !up && !right && !down && !left,
    end = Number(up) + Number(right) + Number(down) + Number(left) === 1,
    rim = !col || col === m.n - 1;
  const pick = hash(i, 200 + m.index),
    a = tx(m, i),
    b = ty(m, i) + BASE - LIFT + 8;
  const put = (s: number, draw: () => void, x = 0, y = 0) => at(c, a + x, b + y, s, draw);
  // Ivy goes on after every brick, so no course cuts it short.
  if (k.twist === 'gates' && hash(i, 40) < 0.3) {
    strand(c, '#2f5c4c', 1.6, a - 17, b + 5, a - 8, b - 9, a + 4, b + 7, a + 17, b - 11);
    for (let j = 0; j < 9; j++) oval(c, a - 16 + j * 4, b + 6 * Math.sin(j) - 3, 4.6, 3.4, j % 3 ? k.leaf : '#79b78a', '#2c4f45', 0.8, j);
  }
  // About every lone post and hedge end, and one tile in six along the rest.
  if (!(lone ? pick < 0.86 : end ? pick < 0.5 : rim ? pick < 0.3 : pick < 0.17)) return;
  const which = hash(i, 300 + m.index);
  switch (k.twist) {
    case 'garden':
      if (rim) return put(0.62, () => tuft(c, '#2c8a74', '#8fd6a4'), 0, 2);
      if (which < 0.42) return put(0.92, () => toadstool(c), 0, 4);
      if (which < 0.6) return put(0.78, () => topiary(c, k.side, k.leaf, k.tip), 0, 5);
      if (which < 0.78) return put(0.72, () => lamp(c), 0, 5);
      return put(0.74, () => foxglove(c), 0, 6);
    case 'tunnels':
      if (rim) return put(0.7, () => fungus(c), 0, 2);
      if (which < 0.45) return put(0.9, () => stump(c), 0, 7);
      if (which < 0.78) return put(0.95, () => fungus(c), 0, 4);
      if (which < 0.9) return put(0.8, () => pebble(c), 0, -4);
      return put(0.8, () => toadstool(c, '#e8a552', '#9c5d2c'), 0, 4);
    case 'gates':
      if (rim) return put(0.62, () => cog(c, 15, 9), 0, -8);
      if (which < 0.4) return put(0.94, () => cog(c, 15, which < 0.2 ? 8 : 10), 0, -7);
      if (which < 0.62) return put(0.92, () => clock(c, which * 11), 0, -7);
      if (which < 0.82) return put(0.72, () => topiary(c, '#2f5c4c', k.leaf, '#92c99b', '#e5a94a'), 0, 5);
      return put(0.72, () => lamp(c, '#e5a94a', '#8d5528'), 0, 5);
    case 'buds':
      if (rim) return put(0.62, () => snowdrop(c), -4, 3);
      if (which < 0.5) return put(0.86, () => snowdrop(c), -5, 5);
      if (which < 0.72) return put(0.95, () => starflower(c, '#ffffff', '#ffd36b'), 0, -7);
      return put(0.95, () => bolster(c, which < 0.86 ? '#b9b4e2' : '#ffd9a8'), 0, -7);
    case 'dark':
      if (rim) return which < 0.5 ? put(0.55, () => candle(c), 0, 3) : undefined;
      if (which < 0.5) return put(0.84, () => candle(c), 0, 4);
      if (which < 0.72) return put(0.84, () => owl(c), 0, 4);
      if (which < 0.86) return put(0.8, () => fungus(c, '#b8c8ff', '#5b6fae'), 0, 4);
      return put(0.8, () => starflower(c, '#8fa9d8', '#ffd38a'), 0, -7);
    case 'starfall':
      if (rim) return put(0.6, () => starflower(c), 0, -7);
      if (which < 0.45) return put(0.94, () => crystal(c), 0, 5);
      if (which < 0.8) return put(1.05, () => starflower(c), 0, -7);
      return put(0.72, () => lamp(c, '#a8dbe4', '#3d7f98', '#ffe6a0'), 0, 5);
  }
}
