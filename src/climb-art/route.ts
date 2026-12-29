// The way up: plank bridges, ladders, lifts, loose boards, lamps, the beacon and the goat's cairn.
import type { Outlook } from '../contract';
import { floors, routes, type Stone } from '../climb-model';
import { clamp, cut, ease, halo, line, outline, oval, placed, poly, ring, rnd, rule, type Brush } from './ink';
import type { Dress } from './lands';
import type { Scene } from './stage';

export function bridge(c: Brush, y: number, row: number, dress: Dress) {
  c.save();
  c.translate(0, y);
  // Catenaries hang from the bindings, not above the walking surface.
  const offset = 30 + ((row * 46) % 100);
  for (let x = offset - 151; x < 500; x += 151) {
    const rope = `M${x} 13q79 ${row ? 40 : 54} 151 0`;
    line(c, '#341f24', 4, rope);
    line(c, '#c07541', 1.7, rope);
    // Short rope tails are tied off below each join.
    line(c, '#421f22', 4, `M${x} 19l-3 8m5 -8l3 6`);
    line(c, '#df924a', 1.8, `M${x} 19l-3 8m5 -8l3 6`);
  }
  c.fillStyle = '#312026';
  c.fillRect(0, 0, 500, 21);
  line(c, '#80412c', 3, 'M0 17H500');
  line(c, '#da783c', 0.9, 'M0 16H500');
  for (let n = 0, x = -row * 8; x < 500; n++) {
    const w = 41 + ((n * 17 + row * 7) % 24);
    c.save();
    c.translate(x, 0);
    c.scale((w - 1.5) / 50, 1);
    const board = ['#bc5b2c', '#cf7032', '#a84a29', '#b75a30'][(row + n) % 4];
    cut(c, board, 'M0 1L49 0 50 9 48 14 32 13 29 12 28 14 0 14Z');
    cut(c, '#f29948', 'M0 0H50L48 4 33 3 30 5 23 4 0 5Z');
    cut(c, '#ffdf92', 'M0 0H50V2L28 1.5 10 3 0 2Z');
    cut(c, '#793626', 'M1 11Q11 7 20 10T47 8Q36 14 20 11T1 11M48 5L32 6 42 7 49 6Z');
    if ((n + row) % 3 === 0) {
      oval(c, '#8e3e24', 25, 8, 6, 2.2);
      oval(c, '#d6803c', 24, 7.5, 3, 1.1);
    } else line(c, '#ed9949', 1, 'M12 7Q18 6 28 8');
    oval(c, '#4d2b25', 5, 8.5, 2);
    oval(c, '#ffce76', 4.6, 7.7, 0.8);
    c.restore();
    x += w;
  }
  weathered(c, row, dress);
  for (let x = offset; x < 510; x += 151) {
    c.save();
    c.translate(x, 0);
    cut(c, '#492426', 'M-8 1L-3 -2 6 -1 9 21 4 24 -7 22Z');
    for (const a of [-5, -1, 3]) {
      const wrap = `M${a} 0l2 21`;
      line(c, '#ca7d3e', 3.2, wrap);
      line(c, '#ffdd8e', 1.4, `M${a - 0.7} 0l1.4 17`);
    }
    line(c, '#773c26', 4.5, 'M-7 16L7 7');
    line(c, '#ffe199', 2.6, 'M-7 15L7 6');
    c.restore();
  }
  c.restore();
}
/** What the peak leaves on its bridges. It never stands above the walking edge. */
function weathered(c: Brush, row: number, dress: Dress) {
  if (dress === 'none') return;
  for (let i = 0; i < 34; i++) {
    const x = rnd(i, row + 3) * 500,
      k = rnd(i, row + 9);
    if (dress === 'snow') {
      if (i < 15) cut(c, '#fbffff', `M${x} 0h${24 + k * 34}q-3 5 -8 3q-5 5 -10 1q-6 3 -9 0q-6 1 -7 -4Z`);
      // Icicles hang where nobody can walk into them.
      else cut(c, i % 2 ? '#e6fbff' : '#a9dcec', `M${x - 2.4} 20h4.800l-2 ${7 + k * 13}Z`);
    } else if (dress === 'moss') {
      if (i < 14) cut(c, i % 2 ? '#5f9c45' : '#86bb52', `M${x} 0h${14 + k * 26}q-3 6 -7 2q-4 7 -8 1q-5 4 -7 -1Z`);
      else if (i < 26) line(c, i % 2 ? '#4d8a45' : '#79b34e', 1.8, `M${x} 19q${k * 6 - 3} 7 ${k * 4 - 2} ${8 + k * 14}`);
    } else if (dress === 'leaf') {
      if (i < 20) cut(c, ['#f6b93f', '#e2742c', '#c9462a'][i % 3], `M${x} ${4 + k * 12}q4 -5 8 -1q-3 5 -8 1Z`);
    } else if (dress === 'ash' && i < 20) cut(c, i % 2 ? '#4a3c48' : '#6c5a66', `M${x} 0h${14 + k * 22}q-4 4 -9 2q-5 3 -8 -2Z`);
  }
}

/** The slower side paths use braided cords, knotted ends and pale driftwood rungs. */
export function ropeLadder(c: Brush, x: number, y: number) {
  placed(c, x, y, () => {
    for (const d of [-1, 1]) {
      const strand = `M${d * 13} -116 q${-d * 6} 55 0 114`;
      line(c, outline, 8, strand);
      line(c, '#148e89', 5.5, strand);
      line(c, '#99ffda', 2, strand);
      for (const y of [-111, -6]) {
        oval(c, outline, d * 13, y, 6);
        oval(c, '#73d6c4', d * 13, y - 1, 4);
      }
    }
    for (let i = 1; i <= 6; i++) {
      const y = -16 * i;
      line(c, outline, 8, `M-14 ${y}h28`);
      line(c, '#39b4a8', 5.5, `M-14 ${y}h28`);
      line(c, '#baffcf', 2, `M-14 ${y - 1}h28`);
    }
    cut(c, '#b4ffe3', 'M-10 -53L0 -66 10 -53 0 -58Z', outline, 2);
  });
}
export function ladder(c: Brush, x: number, y: number) {
  placed(c, x, y, () => {
    for (let i = 1; i <= 7; i++) {
      const rung = `M-13 ${-i * 15 + 2}h26`;
      line(c, '#522926', 8, rung);
      line(c, '#ed992f', 5, rung);
      line(c, '#fff5a9', 2.8, `M-12 ${-i * 15 + 1}h24`);
    }
    for (const side of [-1, 1])
      placed(c, side * 13, 0, () => {
        line(c, '#42232a', 9.5, 'M0 -115V-2');
        line(c, '#e18724', 6.6, 'M0 -115V-2');
        line(c, '#ffce44', 4.6, 'M-1 -115V-2');
        line(c, '#fff3a3', 1.6, 'M-2 -115V-2');
        for (let i = 1; i < 8; i++) {
          const h = 2 - i * 15;
          line(c, '#874021', 2.5, `M-3 ${h + 1}l6 -2`);
          line(c, '#fff6b8', 2, `M-3 ${h - 1}l6 -2`);
        }
      });
  });
}
/** Two masts and their stays hold all five bridges, where there is room to see them. */
export function masts(c: Brush, v: Outlook, dress: Dress) {
  if (v.left > -2 && v.right < 502) return;
  for (const side of [-1, 1])
    placed(c, side < 0 ? 0 : 500, 0, () => {
      line(c, '#1d1519', 13, 'M34 640L31 62');
      line(c, '#7a3f2a', 8, 'M34 640L31 62');
      line(c, '#c9713a', 2.4, 'M31 632L28.6 66');
      floors.forEach((y, i) => {
        for (const [w, ink] of [[4, '#341f24'], [1.8, '#c07541']] as const) {
          line(c, ink, w, `M-2 ${y + 3}Q16 ${y + 9} 32 ${y - 12}`);
          line(c, ink, w, `M-2 ${y + 17}Q16 ${y + 17} 33 ${y + 6}`);
        }
        line(c, '#1d1519', 3.6, `M33 ${y - 12}Q96 ${y + 60} ${150 + i * 14} ${y + 210}`);
        line(c, '#8f5534', 1.4, `M33 ${y - 12}Q96 ${y + 60} ${150 + i * 14} ${y + 210}`);
        for (const k of [-14, -9, 5, 10]) line(c, k % 2 ? '#ffdd8e' : '#ca7d3e', 2.6, `M26.500 ${y + k + 2}L38 ${y + k - 2}`);
      });
      cut(c, '#ca7d3e', 'M22 64L25 54H37L40 64Z', '#1d1519', 2);
      if (dress === 'snow') cut(c, '#ffffff', 'M20 57Q22 47 31 46T42 57Q36 61 31 57 26 62 20 57Z');
    }, side, 1);
}
/** Chiselled arrows at the ends of the bridges say which way the rocks roll. */
export function markers(c: Brush, west: boolean) {
  floors.forEach((y, row) => {
    const right = Boolean(row % 2) !== west;
    placed(c, right ? 473 : 27, y + 10, () => {
      cut(c, '#66311c', 'M-13 -8H14V9H-13Z', outline, 1.5);
      cut(c, '#ffdb8a', 'M-10 -2H2V-6L11 0 2 6V2H-10Z');
    }, right ? 1 : -1, 1);
  });
}

// --- Loose boards --------------------------------------------------------------------------------
const drift = { face: '#b9ab98', light: '#efe6d2', dark: '#7a6a68' };
/** `gap` puts back the scenery that was behind the bridge before it was built. */
export function planks(c: Brush, { planks }: Scene, gap: (x: number, y: number) => void, still: boolean) {
  for (const p of planks) {
    const { x, y } = p,
      w = p.width / 2;
    if (p.state === 'broken') {
      gap(x, y);
      // Splintered ends, still tied to the rest of the bridge.
      for (const d of [-1, 1])
        placed(c, x + d * w, y, () => {
          cut(c, drift.face, 'M3 0H-7L-3 4 -11 6 -4 9 -8 14H3Z', outline, 2);
          cut(c, drift.light, 'M2 0H-6L-3 3H2Z');
          line(c, '#ff7b3d', 2.6, 'M1 -5V-13');
          cut(c, '#ff7b3d', 'M1 -14L-10 -10 1 -6Z', outline, 1.4);
        }, d, 1);
      const t = p.progress;
      // The boards drop away...
      if (t < 0.24 && !still)
        for (const i of [0, 1, 2])
          placed(c, x + (i - 1) * 15, y + 6 + (t / 0.24) ** 2 * (90 + i * 22), () => cut(c, drift.face, 'M-8 -6L7 -5 8 5 -7 6Z', outline, 2), 1, 1, (i - 1.2) * t * 13);
      // ...and are hauled back up shortly before they hold again.
      if (t > 0.72) {
        const k = still ? 1 : ease(clamp((t - 0.72) / 0.28));
        c.save();
        c.globalAlpha = 0.35 + k * 0.4;
        placed(c, x, y + (1 - k) * 34, () => boards(c, w, 0));
        for (const d of [-w, w]) rule(c, '#ffdd8e', 1.6, x + d, y, x + d, y + (1 - k) * 34);
        c.restore();
      }
      continue;
    }
    const cracking = p.state === 'cracking',
      shake = cracking && !still ? Math.sin(p.progress * 46) * (0.6 + p.progress * 1.7) : 0;
    if (cracking) {
      gap(x, y);
      halo(c, x, y + 8, 34, '#ff7a2ab0');
    }
    placed(c, x + shake, y + (cracking ? p.progress * 5 : 0), () => boards(c, w, cracking ? p.progress : 0));
    if (cracking) {
      for (let i = 0; i < 5; i++) {
        const t = (p.progress * 1.6 + i * 0.2) % 1;
        oval(c, i % 2 ? '#efe6d2' : '#b9ab98', x + (rnd(i, 5) - 0.5) * 44, y + 16 + t * 34, 2.3 * (1 - t) + 0.6);
      }
    }
  }
}
/** Grey driftwood with a crack through it and a rag on a nail: nothing like the sound red boards. */
function boards(c: Brush, w: number, crack: number) {
  cut(c, outline, `M${-w} -1H${w}V17H${-w}Z`);
  for (const i of [0, 1, 2]) {
    const x = -w + 1.5 + i * 15.2,
      lean = (i - 1) * crack * 4;
    placed(c, x + 7, 0, () => {
      cut(c, [drift.face, '#c8baa4', '#aa9c8e'][i], 'M-7 0H7V14L3 13 -1 15 -7 14Z');
      cut(c, drift.light, 'M-7 0H7V3L2 2.500 -3 4 -7 3Z');
      line(c, drift.dark, 1.2, 'M-5 7Q0 6 5 8M-4 11h5');
      oval(c, outline, i === 2 ? 4 : -4, 5.6, 1.5);
    }, 1, 1, lean * 0.045);
  }
  line(c, outline, 2.2 + crack * 5, 'M-9 0L-4 5 -8 8 1 11 -1 15M10 0L7 6 12 9');
  if (crack) line(c, '#ffb347', 1 + crack * 1.6, 'M-9 0L-4 5 -8 8 1 11 -1 15M10 0L7 6 12 9');
}

// --- Lifts ---------------------------------------------------------------------------------------
export function lifts(c: Brush, { lifts }: Scene, still: boolean) {
  for (const l of lifts) {
    const { x, y, top, bottom } = l,
      down = l.state === 'falling',
      up = l.state === 'rising',
      wait = l.state === 'waiting',
      turn = still ? 0 : (bottom - y) / 7;
    // Guide ropes, a crosshead and the wheel they run over.
    line(c, outline, 4.5, `M${x - 21} ${top - 34}V${bottom}M${x + 21} ${top - 34}V${bottom}`);
    line(c, '#d9a868', 1.8, `M${x - 21} ${top - 34}V${bottom}M${x + 21} ${top - 34}V${bottom}`);
    placed(c, x, top - 36, () => {
      cut(c, '#8f4a2c', 'M-29 -4H29V5H-29Z', outline, 2.4);
      cut(c, '#e9994c', 'M-27 -3H27V0H-27Z');
      oval(c, outline, 0, 0, 10.5);
      oval(c, '#f0b64c', 0, 0, 8);
      oval(c, '#7a3f2a', 0, 0, 5.4);
      placed(c, 0, 0, () => line(c, '#ffe39a', 2, 'M-7 0H7M0 -7V7'), 1, 1, turn);
      oval(c, outline, 0, 0, 1.9);
    });
    rule(c, outline, 3.4, x, top - 26, x, y - 60);
    rule(c, '#ffe0a0', 1.4, x, top - 26, x, y - 60);
    // Where it lands: a striped plate, and a shadow that gathers as it comes down.
    placed(c, x, bottom, () => {
      cut(c, '#3a2830', 'M-25 1H25V6H-25Z');
      for (let i = -2; i <= 2; i++) cut(c, down ? '#ff7b3d' : '#ffd35c', `M${i * 10 - 3} 1h5l-3 5h-5Z`);
    });
    if (down) {
      const near = clamp(1 - (bottom - y) / (bottom - top));
      c.save();
      c.globalAlpha = 0.25 + near * 0.5;
      oval(c, '#170d14', x, bottom - 1, 12 + near * 16, 3.6);
      c.restore();
    }
    placed(c, x, y, () => {
      // The cage hangs from a yoke, so it is plain which part you stand on.
      line(c, outline, 5, 'M-20 0V-40L0 -60 20 -40V0');
      line(c, '#c9713a', 2.4, 'M-20 0V-40L0 -60 20 -40V0');
      line(c, outline, 3.4, 'M-20 -19H-13M20 -19H13');
      cut(c, '#8f4a2c', 'M-25 0H25L22 9H-22Z', outline, 2.4);
      cut(c, '#f2a552', 'M-24 0H24V3.500H-24Z');
      line(c, outline, 1.4, 'M-10 1V8M4 1V8M15 1V8');
      if (down) cut(c, '#ff7b3d', 'M-20 9L-14 16 -8 9 -2 16 4 9 10 16 16 9Z', outline, 1.4);
      // A lamp on the yoke: green to board, amber on the way up, red on the way down.
      const ink = wait ? '#8cffb0' : down ? '#ff6a3d' : '#ffd35c';
      halo(c, 0, -61, 18, ink + 'b0');
      oval(c, outline, 0, -61, 6.4);
      oval(c, ink, 0, -61, 4.4);
    });
    if (wait) {
      // Room to step in, and how long it will wait.
      const nod = still ? 0 : Math.sin(l.leaves * 7) * 2.4;
      placed(c, x, y - 24 + nod, () => cut(c, '#8cffb0', 'M-11 0L0 -13 11 0H5V8H-5V0Z', outline, 2.2));
      ring(c, outline, 6, x, y - 61, 10.5);
      ring(c, '#8cffb0', 3.4, x, y - 61, 10.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(l.leaves / 1.8));
    } else if (down) {
      const nod = still ? 0 : ((y / 9) % 1) * 5;
      placed(c, x, y + 22 + nod, () => cut(c, '#ff7b3d', 'M-9 0H9L0 11Z', outline, 2));
    } else if (up && !l.ridden) placed(c, x, y - 20, () => cut(c, '#ffd35c', 'M-8 0L0 -9 8 0Z', outline, 1.8));
  }
}

// --- Lamps, the beacon and the cairn -------------------------------------------------------------
export function lamp(c: Brush, x: number, y: number, on: boolean, k = 1) {
  placed(c, x, y, () => {
    if (on) halo(c, 0, 0, 46, '#ffdc45cb');
    line(c, outline, 3, 'M-6 -9V-14a6 6 0 0 1 12 0v5');
    cut(c, on ? '#ffd33c' : '#354052', 'M-10 -10H10L8 10H-8Z', outline, 2.5);
    cut(c, on ? '#fffed5' : '#899e9b', 'M-6 -7H6L4 7H-4Z');
    cut(c, '#d54a1c', 'M-13 -9L-7 -15H7L13 -9Z', outline, 2.4);
    line(c, outline, 3, 'M-10 10h20M0 -10V8');
    line(c, '#ffb641', 2, 'M-6 -13H4M-7 8H5');
  }, k);
}
export function lamps(c: Brush, at: readonly number[], taken: number, t: number) {
  at.forEach((x, slot) => {
    const y = floors[slot * 2 + 1];
    line(c, '#261c27', 3, `M${x} ${y - 94}v11`);
    line(c, '#ffd885', 1.5, `M${x} ${y - 94}v11`);
    if (taken & (1 << slot)) {
      oval(c, outline, x, y - 81, 4.6);
      oval(c, '#a4ffd5', x, y - 81, 3);
      return;
    }
    for (const d of [-1, 1]) cut(c, '#fff8b5', `M${x + d * 20} ${y - 73 + d * 2}l2 6 5 2 -5 2 -2 6 -2 -6 -5 -2 5 -2Z`, outline, 1.1);
    placed(c, 0, Math.sin(t * 3) * 1.6, () => lamp(c, x, y - 65, true));
  });
}
/** The beacon. `lit` runs from 0, while the goat has put it out, to 1. */
export function beacon(c: Brush, x: number, west: boolean, k: number, ink: string, power: number, lit: number, t: number, done: boolean) {
  placed(c, x, 98, () => {
    const pulse = Math.sin(t * 3.8);
    if (lit > 0) {
      c.save();
      c.globalAlpha = lit;
      // The field ends just behind and above the lamp, so the glow leans out along the beam.
      const wide = 56 + 19 * power + pulse * 4 + (done ? 40 : 0),
        room = (west ? x : 500 - x) / k;
      placed(c, -Math.max(0, wide - room), -60, () => halo(c, 0, 0, 50, (done ? '#fff3b0' : ink) + 'd8'), wide / 50, 0.76);
      const beam = c.createLinearGradient(-192, 0, 0, 0);
      beam.addColorStop(0, ink + '00');
      beam.addColorStop(1, ink + ['66', '96', 'dc'][power]);
      poly(c, beam, [[0, -65], [-192, -96 + pulse * 3], [-192, -37], [0, -55]]);
      c.restore();
    }
    const cold = lit < 0.5;
    // Cedar shingles, recessed door, iron-railed gallery and a copper lantern cap.
    cut(c, cold ? '#5a3a45' : '#ae3d25', 'M-23 0L-18 -46H18L23 0Z', outline, 3);
    cut(c, cold ? '#7a5057' : '#f16c2a', 'M-20 -1L-16 -39H4L6 -1Z');
    line(c, cold ? '#3f2a36a8' : '#6c2929a8', 1, 'M-18 -35h37M-18 -29h37M-18 -23h37M-18 -17h37M-18 -11h37M-18 -5h37');
    cut(c, '#25232a', 'M-13 0V-19A7 7 0 0 1 1 -19V0Z', cold ? '#a58a7a' : '#ffbb56', 1.5);
    oval(c, '#ffd565', -3, -11, 1.2);
    cut(c, cold ? '#2c2a38' : '#ffcb50', 'M7 -24H15V-13H7Z', outline, 2);
    line(c, outline, 1.2, 'M7 -19H15M11 -23V-14');
    line(c, outline, 4, 'M-29 -42H29M-27 -41L-18 -31M27 -41L18 -31');
    line(c, cold ? '#a58a7a' : '#ffb841', 2, 'M-28 -44H28');
    line(c, outline, 2, 'M-29 -43V-53H29V-43M-23 -52V-45M23 -52V-45');
    cut(c, cold ? '#3a3848' : '#ffae25', 'M-17 -46V-71H17V-46Z', outline, 3);
    line(c, cold ? '#211f2b' : '#8d4326', 2, 'M-11 -69V-46M11 -69V-46');
    cut(c, cold ? '#6e4650' : '#d34820', 'M-23 -71Q-9 -74 0 -87Q9 -74 23 -71V-69H-23Z', outline, 2.7);
    cut(c, cold ? '#8f6168' : '#ff963d', 'M-19 -72L-1 -84 -6 -72Z');
    line(c, outline, 2.5, 'M0 -87V-94');
    oval(c, cold ? '#a58a7a' : '#ffcb54', 0, -94, 2.6);
    if (lit > 0) {
      halo(c, 0, -58, (26 + pulse * 1.6) * lit, '#fff954');
      oval(c, '#fffed3', 0, -58, (7 + pulse * 0.7) * lit, 9 * lit);
    }
    for (const d of [-1, 1]) {
      const on = power === 2 || (power === 1 && d === -1);
      line(c, outline, 3, `M${d * 21} -45v15`);
      if (on) halo(c, d * 21, -28, 24, ink);
      oval(c, on ? ink : '#392532', d * 21, -28, 5, 7);
    }
  }, west ? -k : k, k);
}
/** Where the goat stands on the peaks he does not fight for: a heap of his own ammunition. */
export function cairn(c: Brush, west: boolean, dress: Dress) {
  placed(c, west ? 0 : 500, 98, () => {
    cut(c, '#4a4658', 'M0 0H-46L-45 -9 -38 -16 -4 -18 0 -17Z', outline, 2.4);
    cut(c, '#8b8f9f', 'M-44 -1L-43 -9 -37 -15 -26 -15 -28 -7 -31 -1Z');
    cut(c, '#74778a', 'M-29 -1L-26 -14 -12 -16 -9 -8 -12 -1Z');
    cut(c, moss(dress), 'M-38 -16L-4 -18V-14L-14 -14 -24 -12 -36 -13Z');
    line(c, outline, 1.6, 'M-30 -1L-27 -14M-43 -8L-29 -6');
  }, west ? -1 : 1, 1);
}
const moss = (dress: Dress) => (dress === 'snow' ? '#ffffff' : dress === 'moss' ? '#86bb52' : '#d9d8cf');
/** The rest of the heap is stacked in front of him, at the very end of the bridge. */
export function heap(c: Brush, west: boolean) {
  const at = (x: number) => (west ? x : 500 - x);
  boulder(c, at(12), 48, 2.3, 0.78);
  boulder(c, at(14), 84, 0.4, 1);
  boulder(c, at(11), 65, 4.1, 0.86);
}
export function boulder(c: Brush, x: number, y: number, turn: number, k = 1) {
  placed(c, x, y, () => {
    cut(c, '#252433', 'M-14 -3L-8 -12 3 -14 12 -8 14 3 8 12 -2 14 -12 8Z', '#ffdb95', 1.5);
    cut(c, '#586075', 'M-11 -3L-7 -10 3 -11 10 -6 8 4 2 9 -8 8Z');
    cut(c, '#9aa6b0', 'M-11 -3L-7 -10 3 -11 0 -6 -5 -3 -9 4ZM1 -2L8 -5 6 2 2 4Z');
    cut(c, '#e8e9cd', 'M-10 -4L-7 -10 2 -11 -5 -8Z');
    cut(c, '#323142', 'M-6 10L-2 2 -5 0 3 -7 -1 -1 2 1Z');
  }, k, k, turn);
}
/** A rock on its way: thrown clear of the goat, then rolling. */
export function rolling(c: Brush, b: Stone, from: number, high: number) {
  const t = b.row === 4 ? clamp(Math.abs(b.x - from) / 38) : 1,
    y = floors[b.row] - 14 - high * (1 - t * t);
  if (t === 1) {
    oval(c, '#28171ec2', b.x, floors[b.row], 16, 2.4);
    placed(c, b.x, y, () => {
      line(c, '#fff1c4cf', 1.5, 'M-23 -2H-17M-28 5H-19');
      oval(c, '#fff2bd', -18, 11 + Math.sin(b.x * 0.4), 1.6);
    }, b.dx, 1);
  }
  boulder(c, b.x, y, b.x / 14);
}
export const beaconAt = (level: number) => {
  const { west, goat } = routes[level - 1],
    // The goat guards the tower he fights for, and stands past the end of any other.
    x = goat ? 471 : 412;
  return { x: west ? 500 - x : x, k: goat ? 0.94 : 1, west: !!west };
};
