import { type Brush, cut, glow, grain, line, oval, poly, wash } from '../ink';
import { deck, haze, type Land, slab, type Slice, strip, type View } from '../land';
import { clamp, type Plane } from '../road';
import { overhead } from '../seams';

// Underground: everything is lit from the ember lake at the far end, so whatever is
// near is dark with a hot edge.
const rib =
  'M-3000 -3000H3000V3000H760L700 1500L640 700L735 430L655 250L705 60L610 -70L668 -210L560 -330L484 -300L452 -448L372 -404L338 -516L262 -470L214 -404L186 -530L110 -578L52 -500L16 -426L-22 -556L-96 -600L-150 -520L-196 -468L-246 -560L-310 -480L-352 -372L-410 -470L-486 -420L-520 -300L-622 -310L-646 -140L-712 -40L-636 100L-744 260L-684 430L-766 700L-720 3000H-3000Z';
const rimlight =
  'M-712 -40L-646 -140L-622 -310L-520 -300L-486 -420L-410 -470L-352 -372L-310 -480L-246 -560L-196 -468L-150 -520L-96 -600L-22 -556L16 -426L52 -500L110 -578L186 -530L214 -404L262 -470L338 -516L372 -404L452 -448L484 -300L560 -330L668 -210L610 -70L705 60L655 250L735 430L640 700L624 700L714 430L634 250L684 62L590 -68L646 -206L552 -312L474 -280L442 -426L364 -382L330 -496L268 -448L210 -372L178 -512L112 -558L62 -484L14 -392L-28 -538L-96 -580L-144 -500L-198 -440L-244 -536L-302 -466L-352 -340L-406 -448L-476 -402L-510 -278L-606 -288L-626 -134L-692 -40L-616 100L-724 260L-664 430L-746 700L-766 700L-684 430L-744 260L-636 100Z';
const teeth =
  'M-210 -420H210V-70L188 -34L176 -78L150 -60L138 6L122 -58L96 -82L78 -22L62 -74L36 -92L14 22L-6 -86L-30 -70L-46 -20L-60 -78L-86 -90L-104 34L-124 -74L-148 -54L-160 -12L-172 -70L-196 -48L-210 -80Z';

function far(c: Brush, v: View) {
  const { half, t } = v,
    sun = -v.pan * 0.22;
  c.fillStyle = wash(c, -v.top - 40, 330, '#1d0d18', '#3b1720', '#7d2c1f', '#e06a26', '#ffb347');
  c.fillRect(-half, -v.top, half * 2, 332 + v.top);
  c.fillStyle = wash(c, 326, 760, '#e8762a', '#8a3420', '#3a1720', '#1d0d18');
  c.fillRect(-half, 326, half * 2, 476 + v.bottom);
  glow(c, sun, 250, 260, '#ffb238');
  glow(c, sun, 262, 120, '#fff0a6');
  // Falls of embers, and the headframes that lift them.
  for (let i = Math.floor(-half / 210); i <= half / 210; i++) {
    const x = sun + 96 + i * 210 + 30 * grain(i);
    const w = 5 + 7 * grain(i + 9);
    poly(c, '#ff9a34', x - w, 40, x + w, 40, x + w * 1.3, 318, x - w * 1.3, 318);
    poly(c, '#fff0a0', x - w * 0.4, 40, x + w * 0.3, 40, x + w * 0.4, 318, x - w * 0.5, 318);
    oval(c, '#ffd069', x, 316, w * 5, 6);
    for (let j = 0; j < 3; j++) {
      oval(c, '#fff3b0', x + (grain(i * 5 + j) - 0.5) * 60, 306 - ((grain(j + i) * 70 + t * 1.7) % 74), 1.7);
    }
  }
  for (let i = Math.floor(-half / 330); i <= half / 330; i++) {
    c.save();
    c.translate(sun * 0.9 + (i < 0 ? 330 * i + 226 : 330 * i + 112), 300);
    c.scale(i % 2 ? 0.8 : -0.66, 0.78);
    cut(c, '#8c3d22', 'M-58 60L-14 -120H14L58 60H40L26 0H-26L-40 60ZM-20 -22H20L12 -60H-12ZM-9 -76H9L6 -104H-6ZM14 -120L96 60H80L10 -96Z');
    c.save();
    c.translate(0, -126);
    c.rotate(t * 0.09);
    line(c, '#8c3d22', 6, -26, 0, 26, 0);
    line(c, '#8c3d22', 6, 0, -26, 0, 26);
    c.lineWidth = 7;
    c.beginPath();
    c.arc(0, 0, 27, 0, 7);
    c.stroke();
    c.restore();
    cut(c, '#ffd36b', 'M-8 -48h6v8h-6ZM3 -48h6v8h-6ZM-14 14h8v10h-8ZM6 14h8v10h-8Z');
    c.restore();
  }
  // A trestle across the chamber, with ore going over.
  const deckY = 302;
  poly(c, '#6b2b22', -half, deckY, half, deckY, half, deckY + 7, -half, deckY + 7);
  c.fillStyle = '#6b2b22';
  for (let x = -Math.ceil(half / 46) * 46; x < half; x += 46) {
    c.fillRect(x - 3, deckY, 6, 190);
    line(c, '#6b2b22', 3, x, deckY + 6, x + 46, deckY + 66, x, deckY + 126);
  }
  for (let i = 0; i < half / 90; i++) {
    const x = ((i * 190 + t * 2.6) % (half * 2 + 80)) - half - 40;
    if (Math.abs(x) < 64) continue;
    poly(c, '#4c2020', x - 13, deckY - 14, x + 13, deckY - 14, x + 9, deckY - 2, x - 9, deckY - 2);
    oval(c, '#ffb53c', x, deckY - 14, 11, 5);
  }
  // Teeth of rock in three depths of haze.
  for (let layer = 0; layer < 2; layer++) {
    const w = layer ? 330 : 236;
    const drift = -v.pan * (layer ? 0.5 : 0.34);
    for (let i = -Math.ceil(half / w) - 1; i <= half / w + 1; i++) {
      c.save();
      c.translate(i * w + drift + layer * 90, (layer ? 26 : 96) + 26 * grain(i + layer * 7) - v.top * 0.4);
      c.scale(((i & 1 ? -1 : 1) * w) / 400, layer ? 1.35 : 0.9);
      cut(c, layer ? '#42191f' : '#6e2a21', teeth);
      c.restore();
    }
  }
  c.fillStyle = wash(c, 250, 420, '#ff9a3c00', '#ff9a3c52', '#ff9a3c00');
  c.fillRect(-half, 250, half * 2, 170);
  // Ribs of the tunnel come out past the runner.
  const step = 17;
  for (let i = Math.floor((t + 60) / step); i * step > t - 8; i--) {
    const z = i * step - t,
      k = 13 / (13 + z);
    if (k * 640 * Math.max(1, half / 330) > half + 60 && k * 400 > 224 + v.top) continue;
    const u = clamp((z - 6) / 46);
    c.save();
    c.translate(-v.pan * 0.4 * (1 - k), 220);
    c.scale((i & 1 ? -k : k) * (0.94 + 0.12 * grain(i)) * Math.max(1, half / 330), k);
    c.globalAlpha = clamp((60 - z) / 10);
    cut(c, haze('#1f101b', '#6b2820', u), rib);
    cut(c, haze('#6e2f2a', '#a8492a', u), rimlight);
    c.restore();
  }
}

const crystal = 'M-10 0L-26 -34L-12 -78L2 -54L4 0ZM0 0L6 -96L22 -122L36 -92L30 0ZM30 0L44 -44L62 -58L64 -26L48 0Z';
function prop(c: Brush, v: View, p: Plane, side: number, i: number) {
  const edge = v.lane * deck;
  // Props straddle the whole gallery every other step.
  if (i % 3 === 0 && side > 0 && overhead(i * 7)) {
    const w = edge + 34;
    c.save();
    c.translate(p.x, p.y);
    c.scale(p.k, p.k);
    for (const s of [-1, 1]) {
      c.save();
      c.scale(s, 1);
      poly(c, '#22121c', w - 5, 900, w - 5, -590, w + 33, -590, w + 33, 900);
      poly(c, '#7d432b', w, 900, w, -584, w + 28, -584, w + 28, 900);
      poly(c, '#d5803f', w, 900, w, -584, w + 7, -584, w + 7, 900);
      poly(c, '#22121c', w + 4, -400, w - 120, -560, w - 88, -560, w + 4, -446);
      poly(c, '#5c2e24', w + 2, -412, w - 108, -556, w - 94, -556, w + 2, -436);
      c.restore();
    }
    poly(c, '#22121c', -w - 76, -552, w + 76, -552, w + 76, -606, -w - 76, -606);
    poly(c, '#8e4d2f', -w - 70, -558, w + 70, -558, w + 70, -600, -w - 70, -600);
    poly(c, '#f09a4a', -w - 70, -558, w + 70, -558, w + 70, -567, -w - 70, -567);
    for (const x of [-w - 48, w + 48]) {
      line(c, '#22121c', 4, x, -556, x, -526);
      if (p.k < 0.9) glow(c, x, -506, 60, '#ffb23c');
      oval(c, '#22121c', x, -508, 14, 20);
      oval(c, '#ffb23c', x, -506, 10, 15);
      oval(c, '#fff3b0', x, -504, 5, 10);
    }
    c.restore();
    return;
  }
  const near = i % 3 === 1;
  const x = p.x + side * p.k * (edge + (near ? 96 : 300) + 170 * grain(i * 3 + side));
  if (Math.abs(x) > v.half + 260 * p.k) return;
  c.save();
  c.translate(x, p.y);
  c.scale(p.k * side, p.k);
  if (near) {
    // A stub of rock standing out of the dark, full of ore.
    cut(c, '#1c0f18', 'M-52 900L-60 90L-44 20L-20 -6L34 -10L62 26L78 120L70 900Z');
    cut(c, '#5d2a24', 'M-52 900L-60 90L-44 20L-20 -6L-2 -8L-24 40L-20 130L-34 420L-30 900Z');
    cut(c, '#d8692c', 'M-57 90L-44 20L-20 -6L34 -10L-12 2L-36 30L-48 96Z');
    const teal = i & 1;
    c.translate(-8, 4);
    cut(c, teal ? '#1c6a6c' : '#b3451c', crystal, '#1c0f18', 5);
    cut(c, teal ? '#63d6c4' : '#ffa23a', 'M-10 0L-26 -34L-12 -78L-10 -40ZM0 0L6 -96L22 -122L16 -80L14 0ZM30 0L44 -44L62 -58L46 -24L42 0Z');
    cut(c, teal ? '#d6fff0' : '#fff0a2', 'M6 -96L22 -122L17 -98L10 -60ZM-22 -36L-12 -78L-14 -52Z');
  } else {
    // A pillar from floor to roof, hollowed out and lived in.
    const wide = 0.9 + 0.5 * grain(i + 8);
    c.scale(wide, 1);
    cut(c, '#1c0f18', 'M-190 1600L-150 820L-104 420L-88 160L-66 -60L-84 -260L-74 -470L-110 -700L-160 -980L-250 -2000H290L190 -960L120 -690L96 -430L104 -220L74 -20L92 200L130 470L176 860L230 1600Z');
    cut(c, '#4d2226', 'M-190 1600L-150 820L-104 420L-88 160L-66 -60L-84 -260L-74 -470L-110 -700L-160 -980L-250 -2000H-60L-40 -980L20 -690L-10 -440L16 -230L-14 -30L10 180L-24 460L-50 860L-60 1600Z');
    cut(c, '#8a3d2a', 'M-150 820L-104 420L-88 160L-66 -60L-84 -260L-74 -470L-110 -700L-160 -980L-122 -960L-74 -700L-44 -466L-56 -258L-34 -58L-58 164L-72 424L-112 830Z');
    cut(c, '#f07a30', 'M-150 820L-104 420L-88 160L-66 -60L-84 -260L-74 -470L-110 -700L-160 -980L-146 -976L-98 -700L-62 -468L-72 -258L-54 -58L-76 162L-92 422L-136 824Z');
    cut(c, '#2c1520', 'M20 -640L70 -560L44 -470L60 -560ZM30 60L64 160L40 260L46 160ZM-10 520L60 640L30 780L36 640Z');
    if (i % 2) {
      // A lit doorway with its ladder.
      cut(c, '#5a2c24', 'M-34 -132H62V-120H-34Z', '#1c0f18', 5);
      cut(c, '#ffb238', 'M-14 -134V-196Q14 -226 42 -196V-134Z', '#1c0f18', 7);
      cut(c, '#fff0a2', 'M-4 -138V-190Q8 -204 18 -200V-138Z');
      line(c, '#1c0f18', 13, -16, -120, -20, 210);
      line(c, '#1c0f18', 13, 18, -120, 18, 210);
      c.lineWidth = 5;
      c.strokeStyle = '#c07a43';
      c.beginPath();
      c.moveTo(-16, -120);
      c.lineTo(-20, 210);
      c.moveTo(18, -120);
      c.lineTo(18, 210);
      for (let y = -96; y < 210; y += 30) {
        c.moveTo(-17, y);
        c.lineTo(18, y);
      }
      c.stroke();
    } else {
      cut(c, '#ff9a34', 'M20 -380L52 -300L36 -220L74 -130L56 -50L64 -130L24 -216L38 -300ZM-20 100L4 190L-24 290L8 380L-2 290L18 190Z');
      c.translate(40, 40);
      cut(c, '#1c6a6c', crystal, '#1c0f18', 5);
      cut(c, '#63d6c4', 'M-10 0L-26 -34L-12 -78L-10 -40ZM0 0L6 -96L22 -122L16 -80L14 0ZM30 0L44 -44L62 -58L46 -24L42 0Z');
    }
  }
  c.restore();
}

export const mine: Land = {
  far,
  prop,
  every: 7,
  streak: '#ffc25ec9',
  shade: ['#1a0c1600', '#1207106b'],
  // Three tracks on one bed: a lane is a track.
  slab(c, s, v) {
    const { a, b, n } = s,
      h = a.y - b.y;
    poly(c, '#1d1119', a.x - deck * a.lane, a.y + 14 * a.k, b.x - deck * b.lane, b.y, b.x + deck * b.lane, b.y, a.x + deck * a.lane, a.y + 14 * a.k);
    slab(c, n % 2 ? '#48303a' : '#4f3640', s, -deck, deck);
    if (h < 1.4) return;
    for (const lane of [-1, 0, 1]) {
      const g = grain(n * 3 + lane) * 0.03;
      slab(c, '#24151c', s, lane - 0.43 - g, lane + 0.43 + g, 0.12, 0.72);
      slab(c, (n + lane) % 3 ? '#a4663f' : '#b87546', s, lane - 0.42 - g, lane + 0.42 + g, 0.26, 0.76);
      if (h > 5) slab(c, '#e2a065', s, lane - 0.42 - g, lane + 0.42 + g, 0.68, 0.76);
    }
    if (h < 7) return;
    for (let i = 0; i < 5; i++) {
      const u = (grain(n * 5 + i) - 0.5) * 2.9,
        w = 0.03 + 0.03 * grain(n + i);
      slab(c, i % 2 ? '#74505a' : '#38232d', s, u, u + w, 0.02, 0.14);
    }
  },
  strips(c, run) {
    for (const lane of [-1, 0, 1]) {
      for (const u of [-0.27, 0.27]) {
        strip(c, '#1b131c', run, lane + u, 0.085);
        strip(c, '#8fa0a6', run, lane + u, 0.055, 6);
        strip(c, '#f4e3bd', run, lane + u - 0.012, 0.016, 7);
      }
    }
    for (const edge of [-1, 1]) {
      strip(c, '#22121c', run, edge * 1.55, 0.13);
      strip(c, '#8e4d2f', run, edge * 1.55, 0.11, 9);
      strip(c, '#f0a254', run, edge * 1.515, 0.028, 11);
    }
  },
  trim(c, { a, n }, edge) {
    if (n % 6) return;
    const x = a.x + edge * 1.55 * a.lane,
      k = a.k;
    c.save();
    c.translate(x, a.y);
    c.scale(k, k);
    cut(c, '#22121c', 'M-11 14V-74H11V14Z');
    cut(c, '#8e4d2f', 'M-7 12V-70H7V12Z');
    cut(c, '#f0a254', 'M-7 12V-70H-3V12Z');
    if (k > 0.24) glow(c, 0, -92, 46, '#ffb238');
    oval(c, '#22121c', 0, -90, 14, 18);
    oval(c, '#ffab33', 0, -89, 10, 14);
    oval(c, '#fff4b4', 0, -87, 5, 9);
    line(c, '#22121c', 5, -11, -108, 11, -108);
    c.restore();
  },
};
