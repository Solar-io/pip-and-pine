// The rest of the place: what lies between the yard's wall and the edges of the screen, in the
// same colours and the same light. Painted once for each yard and size of screen.
import type { Outlook } from '../../contract';
import { box, line, oval, type Ink } from '../kit';
import { dusk, ground, outside, sow } from '../../surround';
import { apple, fir, flower, lantern, lettuce, seedling } from './dress';
import { arc, at, facet, form, halo, hash, look, strand, type Look, type Place } from './look';

const SIZE = 520;
type Roll = () => number;
/** Set things out in staggered rows, nearest last, wherever `clear` units of room are left. */
function rows(v: Outlook, gap: number, tall: number, clear: number, d: Roll, put: (x: number, y: number, n: number) => void, jitter = 0.2) {
  let n = 0;
  for (let j = Math.floor(v.top / tall) - 1; j * tall < v.bottom + tall; j++)
    for (let i = Math.floor(v.left / gap) - 1; i * gap < v.right + gap; i++) {
      const x = (i + (j % 2 ? 0.5 : 0) + (d() - 0.5) * jitter) * gap + 26,
        y = (j + (d() - 0.5) * jitter) * tall + 14;
      n++;
      if (outside(x, y, SIZE, SIZE, clear)) put(x, y, n);
    }
}
const scatter = (v: Outlook, count: number, clear: number, d: Roll, put: (x: number, y: number, n: number) => void) => {
  for (let i = 0; i < count; i++) {
    const x = v.left + d() * (v.right - v.left),
      y = v.top + d() * (v.bottom - v.top);
    if (outside(x, y, SIZE, SIZE, clear)) put(x, y, i);
  }
};
/** The way round the outside of the wall. */
function track(c: Ink, tone: string, rut: string, wide = 34) {
  c.beginPath();
  c.roundRect(-wide / 2 - 9, -wide / 2 - 9, SIZE + wide + 18, SIZE + wide + 18, 18);
  c.strokeStyle = tone;
  c.lineWidth = wide;
  c.stroke();
  c.strokeStyle = rut;
  c.lineWidth = 3;
  c.setLineDash([26, 15]);
  for (const r of [wide * 0.55, wide * 1.05]) {
    c.beginPath();
    c.roundRect(-r, -r, SIZE + r * 2, SIZE + r * 2, 14);
    c.stroke();
  }
  c.setLineDash([]);
}
function crate(c: Ink, k: Look, x: number, y: number) {
  const [ink, front, frame, board] = k.crate;
  at(c, x, y, 1, () => {
    box(c, -15, -8, 36, 28, 5, '#1a0f2050');
    box(c, -18, -19, 36, 38, 5, ink);
    box(c, -16.4, 0, 32.8, 17.4, 3, front);
    box(c, -16.4, -17.4, 32.8, 27, 3, frame);
    box(c, -12, -13, 24, 18.6, 1.6, ink);
    for (let j = 0; j < 4; j++) box(c, -11.2 + j * 5.8, -12.2, 5, 17, 1, board);
  });
}

const lands: Record<Place, (c: Ink, v: Outlook, k: Look, d: Roll) => void> = {
  cider(c, v, k, d) {
    for (let i = Math.floor(v.top / 80); i * 80 < v.bottom; i++) box(c, v.left - 2, i * 80, v.right - v.left + 4, 40, 0, k.land[1]);
    scatter(v, 260, 6, d, (x, y, i) => {
      if (i % 5) line(c, '#5f8a3c80', 2, x - 4, y, x, y + 5, x + 3, y - 1);
      else flower(c, x, y, 5, '#fffaf0', '#f5b83d', 6, i);
    });
    track(c, '#dccf90', '#b9ab6c');
    rows(v, 92, 88, 62, d, (x, y, n) => {
      if (!outside(x, y, SIZE, SIZE, 88)) return n % 3 ? crate(c, k, x, y) : undefined;
      const r = 32 + d() * 8;
      oval(c, x + 7, y + 14, r * 1.08, r * 0.94, '#10231f55');
      for (let j = 0; j < 8; j++) oval(c, x + Math.cos(j * 0.785) * r * 0.52, y + Math.sin(j * 0.785) * r * 0.48, r * 0.55, r * 0.5, '#1f5a40', '#123c30', 3);
      for (let j = 0; j < 8; j++) oval(c, x + Math.cos(j * 0.785) * r * 0.52, y + Math.sin(j * 0.785) * r * 0.48, r * 0.52, r * 0.47, '#1f5a40');
      for (let j = 0; j < 6; j++) oval(c, x - 2 + Math.cos(j * 1.05 + n) * r * 0.42, y - 4 + Math.sin(j * 1.05 + n) * r * 0.38, r * 0.42, r * 0.36, '#2f7d4d');
      for (let j = 0; j < 5; j++) oval(c, x - 5 + Math.cos(j * 1.26 + n) * r * 0.3, y - 9 + Math.sin(j * 1.26 + n) * r * 0.24, r * 0.26, r * 0.2, '#55a35a');
      for (let j = 0; j < 6; j++) {
        const q = r * (0.28 + (j % 3) * 0.26);
        apple(c, x + Math.cos(j * 2.4 + n) * q, y + Math.sin(j * 2.4 + n) * q * 0.9, 6, n % 4 ? '#ea442c' : '#f3b33f');
      }
    });
  },
  meadow(c, v, k, d) {
    // Mown one way and then the other, with the bales still out.
    for (let i = Math.floor(v.left / 88); i * 88 < v.right; i++) box(c, i * 88, v.top - 2, 44, v.bottom - v.top + 4, 0, k.land[1]);
    scatter(v, 520, 4, d, (x, y, i) => {
      if (i % 9 === 0) for (let j = 0; j < 4; j++) oval(c, x + Math.cos(j * 1.57 + 0.5) * 3, y + Math.sin(j * 1.57 + 0.5) * 3, 3.6, 3.2, j % 2 ? '#d93a2b' : '#ee5a3a');
      else if (i % 13 === 0) flower(c, x, y, 6, '#5b7fe0', '#f6e9a0', 6);
      else strand(c, i % 2 ? '#c39d3a' : '#f6e79a', 2, x, y, x + 1, y - 5, x + 3, y - 9, x + 6, y - 12);
    });
    track(c, '#e9d9a0', '#c2a45c');
    rows(v, 150, 118, 74, d, (x, y, n) => {
      if (n % 5 === 0) {
        // A shade tree.
        oval(c, x + 9, y + 18, 47, 38, '#5a3a1a55');
        for (let j = 0; j < 7; j++) oval(c, x + Math.cos(j * 0.9) * 24, y + Math.sin(j * 0.9) * 20, 25, 22, '#6d8f3a', '#3c4f22', 3);
        for (let j = 0; j < 7; j++) oval(c, x + Math.cos(j * 0.9) * 24, y + Math.sin(j * 0.9) * 20, 23.6, 20.6, '#7ba043');
        for (let j = 0; j < 5; j++) oval(c, x - 6 + Math.cos(j * 1.3) * 15, y - 9 + Math.sin(j * 1.3) * 11, 13, 10, '#a3c157');
        return;
      }
      // A round bale lying on its side, its end towards us.
      const m = n % 2 ? 1 : -1;
      oval(c, x + 6, y + 22, 40, 14, '#5a3a1a55');
      box(c, x - (m > 0 ? 4 : 40), y - 24, 44, 48, 12, '#4f3312');
      box(c, x - (m > 0 ? 2 : 38), y - 22, 40, 44, 10, '#d9a63a');
      for (const q of [-12, 0, 12]) line(c, '#b27f24', 2, x + (m > 0 ? 6 : -34), y + q, x + (m > 0 ? 34 : -6), y + q);
      oval(c, x - m * 6, y, 22, 24, '#f0c85c', '#4f3312', 2.4);
      for (const [r, a, b] of [[16, 0.3, 5.4], [10.4, 1.8, 7], [5, 3, 8]] as const) arc(c, '#b27f24', 2.4, x - m * 6, y, r, a, b);
    });
  },
  cellar(c, v, k, d) {
    for (let j = Math.floor(v.top / 52); j * 52 < v.bottom; j++)
      for (let i = Math.floor(v.left / 78) - 1; i * 78 < v.right; i++) box(c, i * 78 + (j % 2 ? 39 : 0) + 1.5, j * 52 + 1.5, 75, 49, 7, hash(i + j * 31, 5) > 0.5 ? k.land[1] : '#523a38');
    rows(v, 132, 96, 58, d, (x, y, n) => {
      if (n % 6 === 0) {
        // A brick pier with a lamp on it.
        box(c, x - 26, y - 26, 58, 62, 8, '#0f060b70');
        box(c, x - 29, y - 32, 58, 64, 8, k.block[0]);
        box(c, x - 26.5, y + 6, 53, 24, 5, k.block[1]);
        box(c, x - 26.5, y - 29.5, 53, 40, 5, k.block[2]);
        for (const q of [-20, -10, 0]) line(c, '#a34f3b', 1.8, x - 25, y + q, x + 25, y + q);
        return lantern(c, x, y - 10, 1.5);
      }
      // A cask on its cradle, seen along its side.
      box(c, x - 46, y - 18, 106, 52, 20, '#0f060b70');
      for (const m of [-34, 34]) box(c, x + m - 8, y + 14, 16, 14, 3, '#24131a');
      form(c, '#8f5a33', '#24131a', 2.4, x - 50, y - 17, x - 30, y - 29, x + 30, y - 29, x + 50, y - 17, x + 55, y - 6, x + 55, y + 8, x + 50, y + 19, x + 30, y + 29, x - 30, y + 29, x - 50, y + 19, x - 55, y + 8, x - 55, y - 6, x - 50, y - 17);
      for (const q of [-16, -5.5, 5.5, 16]) strand(c, '#6d4026', 1.8, x - 51, y + q * 0.8, x - 26, y + q * 1.14, x + 26, y + q * 1.14, x + 51, y + q * 0.8);
      strand(c, '#c98a54', 3, x - 42, y - 17, x - 20, y - 23, x + 20, y - 23, x + 42, y - 17);
      for (const m of [-38, -19, 19, 38]) {
        line(c, '#24131a', 8, x + m, y - 23, x + m, y + 23);
        line(c, '#8d8590', 4.6, x + m, y - 23, x + m, y + 23);
      }
      oval(c, x, y - 3, 5.4, 5.4, '#e2ae74', '#24131a', 2);
    }, 0.1);
  },
  bog(c, v, k, d) {
    scatter(v, 90, -20, d, (x, y, i) => {
      oval(c, x, y, 40 + d() * 60, 14 + d() * 18, i % 2 ? k.land[1] : '#46745c');
    });
    scatter(v, 90, 20, d, (x, y) => arc(c, '#a6cfa5a0', 2, x, y, 12 + d() * 14, 3.5, 5.6));
    rows(v, 104, 84, 60, d, (x, y, n) => {
      if (n % 3 === 0) {
        // An island of moss and reeds.
        oval(c, x, y + 8, 48, 26, '#12353a', '#0f2b30', 2);
        oval(c, x, y, 46, 25, '#5f8b57', '#12353a', 2.4);
        oval(c, x - 6, y - 5, 32, 15, '#86ad6a');
        for (let j = 0; j < 9; j++) {
          const u = x - 30 + j * 7.4,
            h = 26 + hash(n, j) * 26;
          strand(c, j % 2 ? '#2f6a4d' : '#4f9462', 3, u, y + 4, u, y - h * 0.4, u + 3, y - h * 0.8, u + 4 - hash(n, j + 9) * 10, y - h);
          if (j % 3 === 1) {
            box(c, u - 1, y - h - 12, 8, 19, 4, '#2a1814');
            box(c, u + 0.4, y - h - 10.6, 5.2, 16, 2.6, '#9c5a34');
          }
        }
        return;
      }
      for (let j = 0; j < 3; j++) {
        const u = x + Math.cos(j * 2.2 + n) * 26,
          w = y + Math.sin(j * 2.2 + n) * 17,
          r = 13 + hash(n, j) * 8;
        oval(c, u + 1, w + 3, r, r * 0.76, '#12353a80');
        c.beginPath();
        c.moveTo(u, w);
        c.ellipse(u, w, r, r * 0.76, 0, 0.7 + j, 6.5 + j);
        c.closePath();
        c.fillStyle = j % 2 ? '#6fa65b' : '#86ba66';
        c.fill();
        c.strokeStyle = '#1d4a3e';
        c.lineWidth = 2;
        c.stroke();
        if (j === n % 3) flower(c, u + 2, w - 3, 11, '#ffe3ec', '#f5b83d', 7, n);
      }
    });
    scatter(v, 46, 14, d, (x, y) => {
      c.save();
      c.translate(x, y);
      halo(c, 13, '230,255,150', 0.75);
      oval(c, 0, 0, 2, 2, '#fbffd0');
      c.restore();
    });
  },
  pond(c, v, k, d) {
    scatter(v, 110, -30, d, (x, y, i) => {
      oval(c, x, y, 50 + d() * 60, 12 + d() * 16, i % 2 ? k.land[1] : '#c2d8e6');
      if (i % 3 === 0) strand(c, '#ffffff', 4, x - 34, y - 4, x - 14, y - 13, x + 14, y - 13, x + 34, y - 4);
    });
    track(c, '#c6dbe8', '#a9c6d8', 30);
    rows(v, 82, 74, 60, d, (x, y, n) => {
      if (n % 23 === 7) {
        // Somebody built this.
        oval(c, x + 4, y + 26, 26, 9, '#6f9ab95c');
        oval(c, x, y + 13, 20, 18, '#ffffff', '#3d6684', 2.4);
        oval(c, x, y - 12, 14, 13, '#ffffff', '#3d6684', 2.4);
        for (const m of [-5, 5]) oval(c, x + m, y - 15, 1.9, 2.3, '#213d5a');
        facet(c, '#ff8a3c', '#7a3a1a', 1, x, y - 11, x + 13, y - 8, x, y - 7.4);
        box(c, x - 13, y - 3, 26, 7, 3, '#8f1d1d');
        box(c, x - 11.6, y - 2, 23.2, 4.6, 2, '#e03a32');
        box(c, x - 13, y - 26, 26, 4, 2, '#213d5a');
        box(c, x - 9, y - 38, 18, 13, 2, '#213d5a');
        return;
      }
      const s = 1.7 + hash(n, 2) * 0.9;
      oval(c, x + 6, y + s * 15, s * 15, s * 5, '#6f9ab960');
      fir(c, x, y, s);
    });
    scatter(v, 130, 4, d, (x, y) => oval(c, x, y, 2.2, 2.2, '#ffffff'));
  },
  nursery(c, v, k, d) {
    for (let i = Math.floor(v.top / 60); i * 60 < v.bottom; i++) box(c, v.left - 2, i * 60, v.right - v.left + 4, 30, 0, k.land[1]);
    scatter(v, 170, 8, d, (x, y) => line(c, '#6b9c50a0', 2, x - 4, y, x, y + 5, x + 3, y - 1));
    track(c, '#e6d6ae', '#c4ae7e', 30);
    // Raised beds, one crop to each.
    const wide = 172,
      tall = 88;
    for (let j = Math.floor(v.top / tall) - 1; j * tall < v.bottom + tall; j++)
      for (let i = Math.floor(v.left / wide) - 1; i * wide < v.right + wide; i++) {
        const x = i * wide + (j % 2 ? 60 : 0) + 20,
          y = j * tall + 20,
          n = Math.abs(i * 7 + j * 13);
        // A bed is a long thing: all of it has to clear the wall and the path.
        if (x + 66 > -46 && x - 66 < SIZE + 46 && y + 26 > -46 && y - 26 < SIZE + 46) continue;
        if (n % 5 === 0) {
          // A cold frame with its lights down.
          box(c, x - 62, y - 24, 132, 58, 8, '#1f3a2850');
          box(c, x - 66, y - 28, 132, 58, 8, '#22433c');
          box(c, x - 63, y - 25, 126, 52, 6, '#fffdf2');
          for (let q = 0; q < 4; q++) {
            box(c, x - 58 + q * 30, y - 20, 26, 42, 3, '#8fd0bd');
            for (let u = 0; u < 3; u++) oval(c, x - 51 + q * 30 + u * 6, y - 8 + ((u + q) % 3) * 9, 7, 5, u % 2 ? '#3f9458' : '#5fb563', undefined, 0, u);
            facet(c, '#ffffff70', '#fff', 0, x - 56 + q * 30, y + 16, x - 46 + q * 30, y - 18, x - 39 + q * 30, y - 18, x - 50 + q * 30, y + 16);
          }
          continue;
        }
        box(c, x - 62, y - 20, 132, 54, 9, '#1f3a2850');
        box(c, x - 66, y - 26, 132, 56, 9, k.block[0]);
        box(c, x - 63, y + 4, 126, 23, 6, k.block[1]);
        box(c, x - 63, y - 23, 126, 42, 6, k.block[3]);
        box(c, x - 59, y - 19, 118, 34, 4, '#4b2e22');
        for (let q = 0; q < 5; q++) {
          const u = x - 47 + q * 23.5;
          if (n % 5 === 1) lettuce(c, u, y - 2, 13, q);
          else if (n % 5 === 2) lettuce(c, u, y - 2, 13, q, ['#7a3558', '#a4507a', '#e5a3bd']);
          else if (n % 5 === 3) flower(c, u, y - 2 + (q % 2) * 5, 12, q % 2 ? '#ffce45' : '#ff8f6b', '#7a4218', 9, q);
          else {
            seedling(c, u, y - 7, 1);
            seedling(c, u, y + 10, 1);
          }
        }
      }
  },
  kiln(c, v, k, d) {
    scatter(v, 150, -10, d, (x, y, i) => oval(c, x, y, 20 + d() * 34, 9 + d() * 12, i % 2 ? k.land[1] : '#3f3237'));
    scatter(v, 70, 12, d, (x, y, i) => {
      const p = [x - 20, y, x - 7, y - 8 + d() * 14, x + 5, y - 6 + d() * 10, x + 21, y - 4 + d() * 10];
      line(c, '#241820', 6, ...p);
      line(c, i % 3 ? '#e2622c' : '#ffb04f', 2.2, ...p);
    });
    track(c, '#6a585b', '#4d3e43', 30);
    rows(v, 140, 112, 78, d, (x, y, n) => {
      if (n % 3 === 0) {
        // Cordwood, waiting.
        box(c, x - 36, y - 16, 84, 48, 8, '#0f080c70');
        for (let j = 0; j < 3; j++)
          for (let i = 0; i < 4 - (j % 2); i++) {
            const u = x - 32 + i * 20 + (j % 2) * 10,
              w = y + 18 - j * 17;
            oval(c, u, w, 10.6, 10.6, ['#8a5f48', '#74503f', '#9b6c50'][(i + j) % 3], '#170e12', 2.2);
            oval(c, u, w, 6, 6, 'transparent', '#5c3f35', 1.6);
            oval(c, u, w, 2, 2, '#5c3f35');
          }
        return;
      }
      // A burning mound under turf, breathing through its vents.
      c.save();
      c.translate(x, y);
      halo(c, 82, '255,110,40', 0.34);
      c.restore();
      oval(c, x + 4, y + 24, 56, 20, '#0f080c80');
      form(c, '#54424a', '#170e12', 2.6, x - 52, y + 24, x - 48, y - 14, x - 24, y - 40, x, y - 40, x + 24, y - 40, x + 48, y - 14, x + 52, y + 24, x + 30, y + 36, x - 30, y + 36, x - 52, y + 24);
      form(c, '#6f5b62', '#170e12', 0, x - 42, y + 4, x - 36, y - 18, x - 18, y - 34, x - 2, y - 34, x + 10, y - 34, x + 14, y - 30, x + 6, y - 26, x - 18, y - 20, x - 30, y - 4, x - 42, y + 4);
      for (const [u, w, r] of [[-24, 12, 6.4], [2, 18, 7.6], [27, 11, 6.4], [-9, -10, 5], [16, -9, 5]] as const) {
        oval(c, x + u, y + w, r * 1.3, r, '#241418', '#170e12', 1.6);
        oval(c, x + u, y + w + r * 0.16, r, r * 0.68, '#f2622a');
        oval(c, x + u, y + w + r * 0.3, r * 0.56, r * 0.36, '#ffc85a');
      }
      for (let j = 0; j < 5; j++) oval(c, x + 4 + Math.sin(j * 1.3 + n) * 9, y - 46 - j * 15, 10 + j * 3, 8 + j * 2, `#d9ccd2${['78', '60', '48', '34', '20'][j]}`);
    });
  },
  tower(c, v, k, d) {
    // Looking down from the bell stage at a sleeping town.
    rows(v, 96, 80, 34, d, (x, y, n) => {
      const w = 62 + hash(n, 1) * 22,
        h = 48 + hash(n, 2) * 12,
        [lit, shade] = [['#5b4f97', '#463b7c'], ['#6d4b86', '#54386c'], ['#4a5a9a', '#38467d']][n % 3]!;
      box(c, x - w / 2 + 5, y - h / 2 + 7, w, h, 3, '#120c2c80');
      box(c, x - w / 2 - 2, y - h / 2 - 2, w + 4, h + 4, 4, '#150f33');
      box(c, x - w / 2, y - h / 2, w, h, 3, shade);
      box(c, x - w / 2, y - h / 2, w, h * 0.46, 3, lit);
      for (let j = 1; j < 5; j++) line(c, '#150f3340', 1.6, x - w / 2 + (w * j) / 5, y - h / 2 + 2, x - w / 2 + (w * j) / 5, y + h / 2 - 2);
      line(c, '#a79bd8', 2.4, x - w / 2 + 2, y - h * 0.04, x + w / 2 - 2, y - h * 0.04);
      const u = x + (hash(n, 4) - 0.5) * w * 0.5;
      if (n % 4) {
        c.save();
        c.translate(u, y + h * 0.24);
        halo(c, 20, '255,200,100', 0.5);
        c.restore();
        box(c, u - 7, y + h * 0.1, 14, 14, 3, '#150f33');
        box(c, u - 5.4, y + h * 0.1 + 1.6, 10.8, 10.8, 2, '#ffcf6b');
        line(c, '#8a4a20', 1.4, u, y + h * 0.1 + 2, u, y + h * 0.1 + 12);
      } else {
        box(c, u - 6, y - h * 0.44, 12, 14, 2, '#150f33');
        box(c, u - 4.6, y - h * 0.44 + 1.4, 9.2, 11.2, 1.4, '#9a5a5a');
        for (let j = 0; j < 3; j++) oval(c, u + j * 5, y - h * 0.5 - j * 11, 6 + j * 2, 5 + j, `#cfc6ee${['60', '44', '28'][j]}`);
      }
    }, 0.26);
    // The ledge we are standing on, and cloud drifting past below it.
    c.beginPath();
    c.rect(-32, -32, SIZE + 64, SIZE + 64);
    c.strokeStyle = '#150f33';
    c.lineWidth = 8;
    c.stroke();
    box(c, -32, -32, SIZE + 64, SIZE + 64, 0, '#4b4182');
    for (let j = 0; j < 15; j++) for (const p of [-26, SIZE + 4]) {
      box(c, -28 + j * 39, p, 34, 22, 4, '#6f63ab');
      box(c, p, -28 + j * 39, 22, 34, 4, '#6f63ab');
    }
    scatter(v, 22, 90, d, (x, y) => {
      for (let j = 0; j < 5; j++) oval(c, x - 52 + j * 26, y + (j % 2) * 6, 34, 11, '#d9d2f638');
    });
  },
};

/** The whole screen around the yard. */
export function around(c: Ink, n: number, dusky: boolean, v: Outlook) {
  const k = look[n]!;
  ground(c, v, k.land[0]);
  c.save();
  lands[k.id](c, v, k, sow(53 + n * 17));
  c.restore();
  dusk(c, v, SIZE, SIZE, k.veil, 0.5);
  if (!dusky) return;
  c.save();
  c.globalCompositeOperation = 'multiply';
  ground(c, v, k.dusk);
  c.restore();
}
