import { type Brush, cut, dots, glow, line, oval, poly, wash } from './ink';
import { chevron, cross, key } from './marks';
import type { Obstacle } from './model';

/** Rings of foam where something stands in the river. */
function foam(c: Brush, w: number, t: number, x = 0) {
  const beat = 1 + 0.05 * Math.sin(t * 0.8 + x);
  c.lineWidth = 5;
  c.strokeStyle = '#eafff6';
  c.beginPath();
  c.ellipse(x, 1, w * beat, w * 0.2, 0, 0.12, Math.PI - 0.12);
  c.stroke();
  c.lineWidth = 3;
  c.strokeStyle = '#eafff690';
  c.beginPath();
  c.ellipse(x, 5, w * 1.18 * beat, w * 0.28, 0, 0.35, Math.PI - 0.35);
  c.stroke();
}

function snag(c: Brush, t: number) {
  c.save();
  c.translate(0, 2 * Math.sin(t * 0.35));
  cut(c, '#5b4a4a', 'M22 -40L38 -78L34 -96L46 -82L62 -92L52 -72L44 -36Z', key, 4);
  cut(c, '#5b4a4a', 'M-34 -38L-52 -70L-66 -74L-50 -80L-46 -96L-38 -76L-18 -42Z', key, 4);
  cut(c, '#57a05c', 'M44 -86Q56 -108 74 -98Q68 -82 44 -86ZM-48 -84Q-66 -104 -80 -90Q-70 -76 -48 -84Z', key, 3);
  cut(c, wash(c, -56, 2, '#c9a27c', '#8d6a58', '#4d3a42'), 'M-60 -26Q-58 -46 -34 -50L20 -56Q46 -58 60 -42Q66 -22 52 -6L20 4H-40Q-60 -4 -60 -26Z', key, 5);
  cut(c, '#e8cfa4', 'M-52 -34Q-46 -46 -30 -46L22 -52Q42 -54 52 -42Q30 -46 8 -42Z');
  cut(c, '#4d3a42', 'M-46 -20L-22 -24L-6 -16L-34 -14ZM30 -14L52 -20L46 -10ZM34 -36L54 -32L40 -28Z');
  c.restore();
  foam(c, 62, t);
  chevron(c, -28, true);
}

function rope(c: Brush, t: number) {
  const sway = 3 * Math.sin(t * 0.4);
  for (const x of [-52, 52]) {
    cut(c, '#6b4335', `M${x - 8} 2V-146H${x + 8}V2Z`, key, 5);
    cut(c, '#d8a066', `M${x - 5} 0V-143H${x - 1}V0Z`);
    cut(c, '#fff3d6', `M${x - 9} -132H${x + 9}V-114H${x - 9}Z`, key, 4);
    foam(c, 15, t, x);
  }
  c.beginPath();
  c.moveTo(-52, -124);
  c.quadraticCurveTo(sway, -104, 52, -124);
  c.lineWidth = 13;
  c.strokeStyle = key;
  c.stroke();
  c.lineWidth = 7;
  c.strokeStyle = '#f0c37c';
  c.stroke();
  // Pennants show how low it hangs.
  for (const [x, y, ink] of [[-39, -119, '#fff3d6'], [39, -119, '#fff3d6'], [-25, -116, '#3a8f8c'], [25, -116, '#3a8f8c']] as const) {
    cut(c, ink, `M${x - 9} ${y}H${x + 9}L${x} ${y + 54}Z`, key, 3.5);
  }
  chevron(c, -88, false);
}

const heads = 'M0 -50A50 50 0 1 1 -.01 -50Z';
function barrel(c: Brush, t: number, lean: number) {
  c.save();
  c.translate(0, -47 + 3 * Math.sin(t * 0.33));
  c.rotate(-lean * 2.2);
  cut(c, '#5a2f28', heads, key, 6);
  cut(c, '#4e6470', 'M0 -48A48 48 0 1 1 -.01 -48ZM0 -40A40 40 0 1 0 .01 -40Z');
  cut(c, '#b5cbc8', 'M-46 -10A48 48 0 0 1 10 -47L8 -40A40 40 0 0 0 -39 -8Z');
  c.save();
  c.scale(0.8, 0.8);
  cut(c, '#c07a43', heads);
  cut(c, '#e2a462', 'M-20 -46A50 50 0 0 0 -20 46ZM18 -47V47L4 50V-50Z');
  line(c, '#6b3a2c', 4, -20, -46, -20, 46);
  line(c, '#6b3a2c', 4, 2, -49, 2, 49);
  line(c, '#6b3a2c', 4, 24, -44, 24, 44);
  c.restore();
  cross(c, 0, 0, 1.12);
  c.restore();
  foam(c, 50, t);
}

function brace(c: Brush) {
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    cut(c, '#7d432b', 'M42 0V-122H56V0Z', key, 5);
    cut(c, '#e09a56', 'M44 -2V-120H48V-2Z');
    cut(c, '#5d2f26', 'M44 -36L22 -62H38L46 -52Z', key, 4);
    cut(c, '#5b6670', 'M39 -26H59V-14H39Z', key, 3);
    c.restore();
  }
  // Loose rock lies on top of it.
  cut(c, '#5d3a40', 'M-52 -118L-46 -140L-28 -150L-14 -138L-2 -154L20 -152L30 -138L46 -144L54 -118Z', key, 4);
  cut(c, '#a86a50', 'M-46 -138L-28 -150L-16 -138L-28 -130ZM-2 -154L20 -152L26 -142L6 -140ZM46 -144L50 -132L36 -130Z');
  cut(c, '#ffb02e', 'M-12 -128L-4 -138L4 -128L-4 -122Z');
  cut(c, wash(c, -122, -60, '#c07a43', '#8e4d2f', '#5c2e26'), 'M-62 -121H60L62 -61H-60Z', key, 5);
  cut(c, '#f0b26a', 'M-60 -119H58V-113H-60Z');
  cut(c, '#5c2e26', 'M-54 -100L-34 -102L-40 -98ZM34 -74L54 -76L44 -71Z');
  for (const x of [-46, 46]) {
    cut(c, '#5b6670', `M${x - 6} -121h12v60h-12Z`, key, 3);
    dots(c, '#c9d4d2', [x, -110, 2.4, 2.4, x, -72, 2.4, 2.4]);
  }
  chevron(c, -90, false);
}

function cart(c: Brush, t: number) {
  glow(c, 0, -92, 70, '#ff9a2ea0');
  cut(c, '#5a2a24', 'M-44 -82L-36 -102L-18 -100L-6 -116L14 -108L26 -116L40 -98L46 -80Z', key, 5);
  cut(c, '#ff9a2e', 'M-38 -84L-34 -98L-20 -96L-14 -84ZM-10 -86L-4 -110L10 -104L12 -86ZM18 -86L26 -110L38 -96L40 -84Z');
  cut(c, '#fff0a0', 'M-32 -88L-30 -95L-23 -93ZM-4 -92L-3 -103L5 -99ZM24 -92L27 -103L33 -95Z');
  for (const s of [-1, 1]) {
    c.save();
    c.translate(s * 33, -11);
    oval(c, key, 0, 0, 14, 15);
    oval(c, '#8fa0a6', 0, 0, 9, 10);
    oval(c, key, 0, 0, 3, 3.4);
    c.restore();
  }
  cut(c, wash(c, -86, -14, '#6f8088', '#4a5862', '#2f3742'), 'M-56 -86H56L46 -16H-46Z', key, 6);
  cut(c, '#a9babd', 'M-60 -92H60V-80H-60Z', key, 4);
  cut(c, '#e4eee6', 'M-57 -90H57V-87H-57Z');
  cut(c, '#8b9ca2', 'M-50 -76H-40L-34 -20H-43Z');
  dots(c, '#d5dfda', [-48, -70, 2.6, 2.6, 48, -70, 2.6, 2.6, -40, -26, 2.6, 2.6, 40, -26, 2.6, 2.6]);
  cross(c, 0, -49, 1.12);
}

function washing(c: Brush, t: number) {
  const b = 3 * Math.sin(t * 0.5);
  for (const x of [-54, 54]) {
    line(c, key, 10, x, 0, x, -142);
    line(c, '#d8a066', 4.5, x - 0.8, -2, x - 0.8, -141);
    oval(c, key, x, -144, 8, 7);
    oval(c, '#e9b24a', x, -145, 5, 4);
  }
  line(c, key, 5, -54, -134, 0, -129, 54, -134);
  line(c, '#fff3d6', 2, -54, -134, 0, -129, 54, -134);
  // A shirt, a sheet and a pair of stockings.
  c.save();
  c.transform(1, 0, b * 0.012, 1, -b * 0.9, 0);
  cut(c, '#3f8fa0', 'M-52 -134L-30 -133L-24 -122L-30 -112L-32 -66H-52L-53 -104Z', key, 4);
  cut(c, '#8fd0cf', 'M-50 -131L-40 -131L-42 -69H-49Z');
  cut(c, '#f4b23c', 'M34 -134H52L53 -66H43V-104L42 -70H33Z', key, 4);
  cut(c, '#fff0c0', 'M34 -126H52V-120H34ZM33 -84H42V-78H33ZM43 -84H53V-78H43Z');
  cut(c, '#fff6e0', 'M-31 -132H33V-64Q22 -70 12 -63Q0 -70 -10 -63Q-20 -70 -31 -64Z', key, 5);
  cut(c, '#dcc9c4', 'M20 -130H31V-68Q26 -69 20 -65ZM-28 -76Q-10 -82 6 -74Q20 -80 31 -74V-66Q22 -70 12 -65Q0 -70 -10 -65Q-20 -70 -28 -66Z');
  c.restore();
  for (const x of [-46, -27, 0, 29, 48]) cut(c, '#d8904e', `M${x - 2.5} -140h5v13h-5Z`, key, 2);
  chevron(c, -96, false);
}

function chimney(c: Brush, t: number) {
  // Smoke first, so that it drifts behind the pots.
  for (let i = 0; i < 3; i++) {
    const u = (t * 0.045 + i / 3) % 1;
    oval(c, `rgba(255,243,220,${(0.62 * (1 - u)).toFixed(2)})`, -16 + 26 * u + 5 * Math.sin(i * 2 + u * 5), -128 - 58 * u, 8 + 15 * u);
  }
  for (const x of [-18, 18]) {
    cut(c, '#c9693f', `M${x - 11} -102L${x - 9} -126H${x + 9}L${x + 11} -102Z`, key, 4);
    cut(c, '#f7b07a', `M${x - 8} -104L${x - 6} -124H${x - 1}L${x - 2} -104Z`);
    oval(c, '#4d2430', x, -126, 9, 3.4);
  }
  cut(c, '#a5483a', 'M-44 0V-90H44V0Z', key, 5);
  cut(c, '#d9754f', 'M-41 -2V-88H8V-2Z');
  c.fillStyle = '#7c3130';
  for (let r = 0; r < 6; r++) {
    c.fillRect(-42, -76 + r * 14, 84, 2.4);
    if (r === 5) continue;
    for (let q = 0; q < 4 - (r % 2); q++) c.fillRect(-36 + q * 24 + (r % 2 ? 12 : 0) - 1.2, -88 + r * 14, 2.4, 13);
  }
  cut(c, '#f0c99a', 'M-52 -88V-104H52V-88L44 -82H-44Z', key, 5);
  cut(c, '#fff0cd', 'M-50 -102H50V-98H-50Z');
  cross(c, 0, -44, 1.15);
}

function nest(c: Brush) {
  // Eggs over the rim, plaited twigs below.
  for (const [x, y, r] of [[-24, -50, -0.2], [22, -51, 0.2], [0, -55, 0]] as const) {
    c.save();
    c.translate(x, y);
    c.rotate(r);
    cut(c, '#cfe6dc', 'M-13 8Q-14 -20 0 -22Q14 -20 13 8Z', key, 4);
    cut(c, '#fffdf0', 'M-10 0Q-10 -16 -1 -19Q-6 -8 -5 4Z');
    dots(c, '#7fa3a0', [5, -9, 2, 2, 8, -2, 1.6, 1.6, 1, -14, 1.4, 1.4]);
    c.restore();
  }
  cut(c, '#8a6a4c', 'M-58 -46Q0 -30 58 -46Q60 -6 34 2H-34Q-60 -6 -58 -46Z', key, 5);
  for (const [d, ink] of [
    ['M-66 -44L-20 -36M-62 -28L-12 -20M-50 -12L6 -4M66 -46L18 -36M62 -28L10 -14M50 -10L-4 -2M-70 -36L-44 -24M70 -36L46 -20', '#4a3640'],
    ['M-60 -40L-24 -33M-54 -24L-20 -16M58 -40L24 -32M56 -22L22 -10M-42 -8L-12 -4M44 -6L16 -2', '#dcb27c'],
  ] as const) {
    c.lineWidth = ink === '#dcb27c' ? 3 : 5;
    c.strokeStyle = ink;
    c.stroke(twigs(d));
  }
  chevron(c, -24, true);
}
const strokes = new Map<string, Path2D>();
function twigs(d: string) {
  let p = strokes.get(d);
  if (!p) strokes.set(d, (p = new Path2D(d)));
  return p;
}

// Wings right across the lane, and an order board in its claws: duck under.
function owl(c: Brush, t: number, lean: number) {
  const beat = Math.sin(t * 0.62);
  c.save();
  c.translate(0, -4 + 4 * beat);
  c.rotate(-lean * 0.34);
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    c.translate(15, -110);
    c.rotate(0.12 - 0.26 * beat);
    cut(c, '#7a4e40', 'M-6 -14Q20 -40 60 -30Q56 -22 60 -14Q51 -13 54 -2Q44 -4 43 8Q33 3 29 14Q20 7 12 17Q4 12 -4 14Z', key, 5);
    cut(c, '#c98f64', 'M-2 -12Q22 -34 54 -27Q34 -21 22 -8Q10 0 0 4Z');
    cut(c, '#f2d3a0', 'M4 -13Q24 -30 50 -26Q30 -21 16 -10Z');
    c.restore();
  }
  cut(c, '#8d5c47', 'M-26 -88Q-34 -120 -22 -136L-26 -160L-9 -149Q0 -152 9 -149L26 -160L22 -136Q34 -120 26 -88Q0 -70 -26 -88Z', key, 5);
  cut(c, '#c98f64', 'M-22 -92Q-29 -118 -19 -135L-22 -152L-10 -145Q-4 -147 0 -147Q-14 -128 -12 -90Z');
  cut(c, '#ffe9c4', 'M-23 -124Q-20 -140 -2 -132H2Q20 -140 23 -124Q22 -106 2 -108H-2Q-22 -106 -23 -124Z');
  dots(c, key, [-11, -123, 9.5, 9.5, 11, -123, 9.5, 9.5]);
  dots(c, '#ffcf2e', [-11, -123, 7.6, 7.6, 11, -123, 7.6, 7.6]);
  dots(c, key, [-10, -122, 3.6, 4.4, 10, -122, 3.6, 4.4]);
  dots(c, '#fffdf0', [-12, -125, 1.5, 1.5, 8, -125, 1.5, 1.5]);
  line(c, key, 5, -22, -135, -6, -129);
  line(c, key, 5, 22, -135, 6, -129);
  cut(c, '#f09a3c', 'M-5 -117H5L0 -106Z', key, 2.5);
  for (const x of [-15, 15]) line(c, '#f09a3c', 5, x, -96, x, -86);
  c.restore();
  chevron(c, -83 + 4 * beat, false);
}

function stump(c: Brush) {
  cut(c, '#4a4d70', 'M-62 2L-42 -22L-46 -74L-36 -112L-24 -88L-14 -122L2 -92L16 -114L26 -86L42 -100L42 -30L62 0L34 -4L10 4L-22 -4Z', key, 6);
  cut(c, '#7f89ae', 'M-54 -2L-38 -22L-42 -74L-35 -104L-24 -82L-14 -114L-6 -88L-12 -40L-18 -8Z');
  cut(c, '#dbe2f0', 'M-42 -74L-35 -104L-24 -82L-14 -114L-10 -100L-20 -72L-34 -74L-34 -24L-40 -24Z');
  cut(c, '#2c2238', 'M12 -84L18 -40L14 -6L22 -36L20 -84ZM32 -84L34 -34L48 -6L38 -30Z');
  cut(c, '#4fa58a', 'M-60 0L-42 -20L-26 -10L-14 0ZM40 -98L43 -70L36 -78ZM62 0L42 -28L30 -8Z');
  // One toadstool, so that it belongs to the wood.
  cut(c, '#cfeee2', 'M44 -44V-56H49V-44Z', key, 2.5);
  cut(c, '#46d0b8', 'M34 -54Q36 -70 47 -70Q59 -70 60 -54Q47 -49 34 -54Z', key, 3.5);
  cross(c, 0, -52, 1.15);
}

function beam(c: Brush) {
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    cut(c, '#a89c88', 'M40 0V-120H58V0Z', key, 5);
    cut(c, '#f3e8cb', 'M43 -2V-118H47V-2Z');
    cut(c, '#8b8172', 'M50 -110H54V-6H50Z');
    cut(c, '#c9bda4', 'M36 0V-14H62V0Z', key, 4);
    c.restore();
  }
  cut(c, wash(c, -140, -60, '#fbf2dc', '#cfc2a7', '#97907f'), 'M-64 -126L-20 -132L-8 -122L10 -134L64 -128L62 -66L30 -60L18 -68L-6 -60L-62 -64Z', key, 5);
  cut(c, '#fffaea', 'M-62 -124L-20 -130L-8 -120L10 -132L62 -126V-120L12 -126L-8 -112L-22 -124L-62 -118Z');
  line(c, '#7a7164', 3.5, 36, -128, 30, -112, 40, -98, 33, -84, 42, -64);
  line(c, '#7a7164', 3, -48, -122, -42, -104, -52, -90);
  cut(c, '#6f9a6a', 'M-64 -126L-40 -129Q-42 -106 -50 -114Q-54 -96 -64 -108ZM48 -130L64 -128V-104Q56 -112 48 -130Z');
  chevron(c, -94, false);
}

function rubble(c: Brush) {
  cut(c, '#7b7770', 'M-26 -60L-8 -100L26 -104L42 -70L34 -44H-20Z', key, 5);
  cut(c, '#e6dabd', 'M-26 -60L-8 -100L26 -104L10 -88L-2 -58Z');
  cut(c, '#8d877c', 'M-58 2L-62 -40L-34 -62L-4 -52L2 2Z', key, 5);
  cut(c, '#f3e8cb', 'M-60 -38L-34 -60L-6 -50L-32 -40Z');
  cut(c, '#6b675f', 'M-32 -40L-6 -50L0 0H-28Z');
  cut(c, '#8d877c', 'M4 2L2 -46L38 -62L62 -38L58 2Z', key, 5);
  cut(c, '#f3e8cb', 'M4 -45L38 -60L60 -37L28 -30Z');
  cut(c, '#6f9a6a', 'M-8 -100L26 -104L32 -92Q18 -88 10 -94Q0 -86 -12 -92Z');
  cut(c, '#cfc2a7', 'M-20 4L-14 -14L4 -18L16 -2L10 6Z', key, 4);
  cross(c, 0, -48, 1.2);
}

/** The slab that stands at the near end of a fallen lane. */
function fallen(c: Brush) {
  c.save();
  c.rotate(0.07);
  cut(c, '#7b7770', 'M-46 4L-50 -78L-30 -96L-6 -88L12 -102L44 -86L46 2Z', key, 6);
  cut(c, '#d8ccb2', 'M-43 0L-47 -76L-28 -92L-6 -84L12 -97L30 -88L32 0Z');
  cut(c, '#fbf2dc', 'M-47 -76L-28 -92L-6 -84L12 -97L40 -85L38 -78L12 -88L-6 -75L-28 -82L-42 -70Z');
  line(c, '#8a8174', 3, 22, -86, 16, -70, 26, -58);
  c.restore();
  cut(c, '#cfc2a7', 'M-58 6L-54 -12L-36 -18L-24 6ZM30 6L36 -14L52 -14L60 4Z', key, 4);
  cross(c, -2, -46, 1.25);
}

export const hazards: Partial<Record<Obstacle, (c: Brush, t: number, lean: number) => void>> = {
  snag, rope, barrel, brace, cart, washing, chimney, nest, owl, stump, beam, rubble, fallen,
};
