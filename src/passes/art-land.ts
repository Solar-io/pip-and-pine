import { brush, bone, ink, gold, type Pen } from './art-ink';
import { maps, locate, totals } from './maps';
import { WIDTH, HEIGHT, type Point } from './model';

type Dice = () => number;
// One high-resolution background at a time, not five retained canvases or a save-game texture.
let plate: { map: number; canvas: HTMLCanvasElement } | undefined;
export function landscape(c: CanvasRenderingContext2D, map: number) {
  if (typeof document === 'undefined') return;
  if (plate?.map !== map) {
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH * 2;
    canvas.height = HEIGHT * 2;
    const ctx = canvas.getContext('2d')!;
    ctx.scale(2, 2);
    ctx.lineCap = ctx.lineJoin = 'round';
    let seed = 743 + map;
    const roll = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const p = brush(ctx);
    grass(p, roll, map);
    [pinefold, reedwater, quarry, thaw, ridge][map](p, roll);
    roads(p, map, roll);
    if (map === 0) bridge(p, 284, 395, 8);
    if (map === 1) {
      bridge(p, 388, 243, 12);
      bridge(p, 117, 392, 6);
    }
    if (map === 3) ford(p, roll);
    const gates = new Set<string>();
    for (const route of maps[map].routes) {
      const [x, y] = route[route.length - 1];
      if (!gates.has(`${x},${y}`)) {
        if (map === 4) beacon(p, x, y);
        else if (map === 3 && y < 85) {
          p.at(x, y, 0.71);
          lodge(p, 0, 0);
          p.end();
        } else lodge(p, x, y);
      }
      gates.add(`${x},${y}`);
    }
    for (let i = 0; i < 79000; i++) {
      ctx.fillStyle = roll() < 0.5 ? '#fffad61d' : '#341d1320';
      ctx.fillRect(roll() * WIDTH, roll() * HEIGHT, roll() * 1.8 + 0.5, 0.8);
    }
    plate = { map, canvas };
  }
  c.drawImage(plate.canvas, 0, 0, WIDTH, HEIGHT);
}

function grass({ at, end, shape, oval, box, wash }: Pen, r: Dice, map: number) {
  const colors = [
    ['#669348', '#a8c754', '#c8d965', '#86b84e', '#477f46'],
    ['#498448', '#8dbc52', '#c2cd5b', '#85b249', '#4e954c'],
    ['#643731', '#bd6941', '#db8750', '#b66b43', '#754332'],
    ['#89becc', '#d4f1e9', '#fffbe8', '#cde9ef', '#85b0c4'],
    ['#aa6639', '#df913a', '#e7b84d', '#ac9444', '#846636'],
  ];
  const cool = map === 3,
    arid = map === 2;
  box(0, 0, WIDTH, HEIGHT, 0, wash(0, 490, ...colors[map]));
  for (let i = 0; i < 380; i++) {
    at(r() * 920 - 20, r() * 500, 0.3 + 1.6 * r(), 0.3 + r());
    shape(
      'M-44 1Q-41 -6 -16 -7L-24 -10Q-3 -18 21 -8L13 -7Q44 -6 51 3L31 1L35 6Q8 13 -26 6L-15 4Z',
      i % 3 ? (cool ? '#ffffff68' : '#ffe3792b') : arid ? '#7633263d' : cool ? '#457cac21' : '#226d4c29',
    );
    end();
  }
  for (let i = 0; i < 2200; i++) {
    const x = r() * 880,
      y = r() * 490;
    if (arid || cool) {
      const size = r() * 4 + 1;
      oval(x, y, size, size * 0.53, cool ? '#6da7c458' : '#7e381e80');
      oval(x - 0.6, y - 1, size * 0.85, size * 0.4, cool ? '#ffffffdc' : '#f5b767b0');
    } else if (i % 3) oval(x, y, r() * 3 + 0.5, 0.9, i % 2 ? '#3a723b57' : '#fcf99685');
    else {
      at(x, y, 0.35 + r());
      shape('M-4 1L-8 -4L-3 -2L-4 -8L0 -3L4 -6L3 -2L8 -4L4 1Z', r() < 0.5 ? '#63973f92' : '#f4ed898c');
      if (r() < 0.11) {
        oval(1, -6, 2, 2, bone);
        oval(-4, -4, 1.8, 1.8, '#ff8733');
        oval(5, -3, 1.4, 1.4, gold);
      }
      end();
    }
  }
}

function mountains({ at, end, shape, oval, box, wash }: Pen, r: Dice) {
  box(0, 0, 880, 58, 0, wash(0, 58, '#62c7ce', '#ffe8a6', '#ffa446'));
  oval(575, 34, 34, 34, '#fff3be66');
  oval(575, 34, 27, 27, '#fff8c9');
  oval(575, 34, 24, 24, wash(8, 44, '#ffe963', '#ff9640'));
  for (const [x, y, s] of [
    [48, 21, 1],
    [286, 28, 0.9],
    [509, 33, 0.66],
    [788, 21, 1.2],
  ]) {
    at(x, y, s);
    shape('M-58 0L-22 -3Q-16 -8 -10 -7Q2 -20 13 -8Q27 -10 31 -4L67 -1L17 0L36 3H-14Z', bone);
    end();
  }
  shape(
    'M0 40L109 16L180 41L257 17L307 36L340 28L385 44L473 22L512 36L549 29L601 42L641 27L671 39L749 12L880 35V60H0Z',
    '#8bb6ae',
  );
  for (const [x, y, s] of [
    [14, 16, 1],
    [133, 0, 1.2],
    [216, 17, 0.77],
    [400, 5, 1],
    [678, 11, 0.87],
    [771, -2, 1.25],
    [884, 15, 1],
  ]) {
    at(x, y, s);
    shape('M-108 61L-46 22L-31 25L-3 4L10 12L21 8L54 34L71 32L114 61Z', '#497d89');
    shape(
      'M-108 61L-46 22L-63 43L-31 25L-3 4L-16 31L-1 23L-23 48L14 34L5 49L41 38L35 48L71 32L60 49L99 61Z',
      '#74a59f',
    );
    shape(
      'M-66 35L-46 22L-31 25L-3 4L10 12L21 8L45 27L30 22L35 28L14 18L2 30L5 19L-14 31L-9 20L-38 36L-33 29L-48 31L-45 27Z',
      '#fff5de',
    );
    shape('M-3 4L10 12L21 8L45 27L14 18L2 30L9 16L-2 19Z', '#bde2e5');
    end();
  }
  shape('M0 42L70 35L148 52L257 35L321 49L407 32L484 47L554 42L600 51L698 32L763 44L880 27V66H0Z', '#356d67');
  shape('M0 51Q182 60 267 48T524 54Q732 48 880 43V74Q739 60 512 65T0 74Z', '#265b4e');
  for (let x = 0; x < 880; x += 2) {
    const y = 48 + Math.sin(x / 38) * 4 + Math.cos(x / 78) * 3;
    shape(`M${x - 5} 66L${x} ${y - r() * 12}L${x + 6} 66Z`, '#25564e');
  }
  shape('M0 61Q120 72 190 66T321 66T484 61T655 63T880 55V76Q736 83 633 70T383 76T0 84Z', '#699747');
  shape('M474 14q6 -1 10 4q3 -6 10 -6M497 7q5 0 7 3q2 -4 6 -4M491 24q4 -1 7 2q2 -4 6 -4', '', '#23504b', 1.7);
}

function pinefold(p: Pen, r: Dice) {
  const { shape, oval, at, end, box } = p;
  mountains(p, r);
  const water = 'M270 61C253 126 374 115 349 197S230 199 262 279S307 369 278 407S217 426 190 505';
  for (const [width, col] of [
    [41, '#4c773a'],
    [36, '#955939'],
    [32, '#eeb664'],
    [29, '#a2efcb'],
    [24, '#37bfba'],
    [17, '#2089a2'],
  ] as const)
    shape(water, '', col, width);
  at(270, 57);
  shape('M-28 12L-20 -8L-4 -13L14 -10L28 8L16 19L-12 16Z', '#34544f');
  shape('M-28 12L-20 -8L-4 -13L14 -10L21 -1L6 -5L-13 -2L-11 11Z', '#6b8c77');
  shape('M-8 -5L8 -5L13 18H-16Z', '#aff2df');
  shape('M-6 -3L-3 14L2 0L2 11L5 -2L11 19H-11Z', '#42b9c1');
  for (let i = 0; i < 12; i++) oval(i * 2.6 - 15, 18 - r() * 4, 3, 3, '#e9fff2');
  end();
  for (const [x, y] of [
    [273, 85],
    [318, 125],
    [350, 161],
    [347, 204],
    [317, 222],
    [262, 247],
    [267, 290],
    [292, 353],
    [264, 421],
    [221, 460],
  ]) {
    for (let i = 0; i < 5; i++) oval(x + 13 * r() - 6, y + 18 * r() - 9, r() * 5 + 1, 0.95, '#c6fff3');
  }
  groves(p, r, [
    [86, 73, 110, 7, 21, 46],
    [210, 69, 26, 6, 6, 34],
    [364, 64, 45, 6, 9, 32],
    [634, 64, 65, 5, 12, 25],
    [763, 93, 76, 15, 16, 46],
    [862, 110, 40, 20, 11, 66],
    [10, 236, 33, 50, 14, 84],
    [7, 356, 29, 90, 18, 85],
    [53, 468, 84, 21, 14, 74],
    [140, 183, 26, 7, 4, 36],
    [87, 280, 20, 12, 5, 48],
    [104, 334, 32, 7, 6, 34],
    [358, 272, 20, 12, 6, 40],
    [370, 345, 12, 10, 4, 32],
    [273, 356, 9, 8, 3, 36],
    [490, 162, 17, 12, 5, 31],
    [477, 325, 25, 17, 7, 55],
    [557, 257, 34, 14, 6, 45],
    [598, 424, 42, 18, 8, 60],
    [705, 243, 30, 18, 7, 48],
    [778, 294, 9, 25, 6, 41],
    [874, 300, 13, 91, 19, 78],
    [856, 465, 52, 49, 16, 70],
    [89, 510, 95, 22, 22, 77],
    [347, 502, 81, 22, 18, 60],
    [475, 509, 58, 20, 10, 69],
    [681, 505, 152, 17, 23, 52],
    [867, 504, 71, 6, 15, 85],
  ]);
  for (const [x, y, s] of [
    [65, 301, 0.75],
    [86, 311, 0.45],
    [310, 131, 0.59],
    [366, 207, 0.7],
    [327, 242, 0.4],
    [261, 314, 0.65],
    [265, 428, 1],
    [280, 432, 0.47],
    [564, 202, 0.6],
    [472, 341, 0.8],
    [540, 417, 0.5],
    [701, 111, 0.72],
    [687, 119, 0.4],
    [773, 303, 0.74],
    [839, 415, 1.1],
  ])
    rock(p, x, y, s);
  // The beekeeper's garden, knot fence and skep combs beside the home stretch.
  at(732, 256, 0.87);
  for (const y of [0, 8]) box(-46, y, 85, 4, 1, '#e5a153', '#703f25', 1.4);
  for (const x of [-40, -12, 14, 36]) {
    box(x - 2, -6, 5, 23, 1, '#bc7334', '#583827', 1.5);
    oval(x, -5, 2.5, 1.7, bone);
  }
  for (const x of [-22, 6]) {
    at(x, -8);
    oval(3, 3, 16, 4, '#44401b60');
    box(-11, -4, 22, 6, 1, '#9d5230', ink);
    for (let i = 0; i < 4; i++) box(-9 + i, -8 - 5 * i, 18 - i * 2, 7, 3, gold, '#995426', 1.5);
    oval(0, -7, 3, 4, ink);
    end();
  }
  end();
  // The mill is a side elevation, not a second flagged gate.
  at(152, 451, 0.86);
  box(-36, -33, 68, 37, 2, '#984523', ink, 2.5);
  for (let i = -30; i <= 0; i += 6) box(-34, i, 64, 3, 1, '#d77f39');
  shape('M-43 -28L-30 -52H22L40 -28Z', '#27574d', ink, 3);
  shape('M-39 -32L-30 -50H20L26 -43H-24L-28 -35Z', '#509572');
  shape('M-30 -51H21', '', bone, 3);
  for (const x of [-25, -6]) {
    box(x, -19, 12, 14, 1, '#ffe372', ink);
    shape(`M${x + 6} -19v14m-6 -7h12`, '', '#733b25', 1.5);
  }
  end();
  at(188, 440);
  oval(0, 0, 17, 17, '#54331f', '#321f1c', 2);
  oval(0, 0, 12, 12, '#537965', '#d08338');
  for (let j = 0; j < 8; j++) {
    p.c.rotate(Math.PI / 4);
    box(-2, 0, 4, 17, 1, '#ae6337', ink, 1);
    box(-4, 16, 9, 4, 1, '#ffc563', ink, 1.5);
  }
  oval(0, 0, 5, 5, gold, ink);
  end();
}

function groves(p: Pen, r: Dice, groups: number[][], snow = false) {
  const { at, end, shape, oval } = p;
  const trees: number[][] = [];
  for (const [x, y, w, h, n, size] of groups)
    for (let i = 0; i < n; i++)
      trees.push([x + w * (r() * 2 - 1), y + h * (r() * 2 - 1), size * (0.66 + r() * 0.6)]);
  trees.sort((a, b) => a[1] - b[1]);
  for (const [x, y, h] of trees) {
    at(x, y, (h / 64) * (0.85 + r() * 0.28), h / 64);
    oval(9, 0, 26, 7, '#224b3969');
    shape('M-4 0L-2 -27H3L5 0Z', '#57301e');
    if (!snow && r() < 0.17) {
      const warm = r() < 0.65;
      for (const [a, b, s] of [
        [-4, -20, 16],
        [10, -26, 14],
        [-10, -34, 13],
        [3, -40, 14],
        [0, -49, 11],
      ]) {
        oval(a, b, s, s, warm ? '#ac4627' : '#326744', '#453822', 1);
        oval(a - 2, b - 3, s - 2, s - 2, warm ? '#ef7921' : '#79ab3a');
        oval(a - 5, b - 7, s - 6, s - 7, warm ? '#ffc337' : '#c9d943');
      }
      shape('M0 0V-30M0 -11L-12 -22M0 -19L10 -29', '', '#532f22', 2.6);
    } else {
      const [low, mid, lit] = [
        ['#113e3a', '#19614c', '#4f9859'],
        ['#122f3a', '#1c504b', '#30806a'],
        ['#174536', '#357342', '#88ba46'],
        ['#154338', '#267656', '#5eac50'],
      ][Math.floor(r() * 4)];
      for (let i = 0; i < 3; i++) {
        at(0, -4 - 14 * i, 1 - 0.225 * i, 1 - 0.09 * i);
        shape(
          'M0 -40Q-7 -20 -21 -6L-15 -7L-20 -2L-6 -4L-8 0L7 -2L6 -5L19 -2L14 -8L22 -6Q8 -21 0 -40Z',
          low,
          low,
          1.2,
        );
        shape('M0 -40Q-8 -19 -21 -6L-9 -11L-12 -6L-1 -11L7 -8L5 -14L16 -9Z', mid);
        shape('M0 -40L-3 -19L0 -16L-5 -18L-12 -12L-10 -16L-18 -10Q-5 -27 0 -40Z', lit);
        if (snow) {
          shape('M0 -40Q-5 -21 -17 -10L-7 -13L-9 -8L0 -11L10 -8L8 -14L15 -10Z', '#99cbd9');
          shape('M0 -40Q-6 -20 -18 -11L-5 -16L-7 -12L0 -16L7 -14Z', '#fbffef');
        }
        end();
      }
    }
    end();
  }
}
function rock({ at, end, shape, oval }: Pen, x: number, y: number, s: number) {
  at(x, y, s);
  oval(4, 3, 19, 6, '#37331e52');
  shape('M-15 2L-7 -11L1 -13L13 -8L16 3L4 6L-12 5Z', '#576965', '#464c40', 1.3);
  shape('M-15 2L-7 -11L1 -13L13 -8L1 -6L-5 2Z', '#ddd29d');
  shape('M1 -6L13 -8L11 0L-5 2Z', '#909f89');
  end();
}

function channel(p: Pen, r: Dice, d: string, w: number, ice = false) {
  const { shape, c, oval } = p;
  for (const [thick, color] of [
    [w + 20, ice ? '#538aab' : '#507944'],
    [w + 14, ice ? '#acd3da' : '#a4643d'],
    [w + 10, ice ? '#f1fffc' : '#f7d491'],
    [w + 4, '#aaf8ed'],
    [w, '#46c8bf'],
    [w - 10, ice ? '#63bccc' : '#219eac'],
    [w - 25, ice ? '#448ba7' : '#2381a0'],
  ] as const)
    shape(d, '', color, thick);
  c.save();
  // Stipple only inside the channel, including around the outer curves.
  const path = new Path2D(d);
  c.lineWidth = w - 12;
  for (let i = 0; i < 2400; i++) {
    const x = r() * WIDTH,
      y = r() * HEIGHT;
    if (!c.isPointInStroke(path, x * 2, y * 2)) continue;
    oval(x, y, r() * 7 + 1, 1, r() < 0.55 ? '#beffed99' : '#2468875e');
    if (r() < 0.19) oval(x + 4, y + 3, 4, 1, '#d3fffa');
  }
  c.restore();
}
function reedwater(p: Pen, r: Dice) {
  const { shape, oval, box, at, end } = p;
  channel(p, r, 'M440 -60C288 58 164 26 133 159S38 253 84 341Q156 413 36 501', 43);
  channel(p, r, 'M427 -45C302 89 436 123 392 208S470 271 433 347S304 396 279 540', 69);
  channel(p, r, 'M940 27Q794 -18 820 108T938 271', 100);
  // Willows and cattails alternate with floating waterlilies at the low banks.
  groves(p, r, [
    [38, 37, 62, 8, 12, 48],
    [185, 32, 56, 8, 14, 46],
    [314, 65, 16, 12, 5, 51],
    [550, 34, 48, 13, 12, 49],
    [707, 65, 40, 22, 8, 52],
    [754, 147, 26, 17, 6, 43],
    [870, 302, 15, 21, 8, 52],
    [21, 314, 15, 35, 8, 62],
    [51, 165, 24, 21, 6, 45],
    [169, 491, 68, 22, 15, 58],
    [283, 429, 23, 8, 5, 33],
    [575, 418, 24, 13, 7, 51],
    [508, 500, 115, 12, 21, 53],
    [790, 482, 74, 10, 17, 52],
    [622, 246, 20, 9, 5, 33],
  ]);
  for (const [x, y] of [
    [11, 261],
    [70, 205],
    [115, 253],
    [152, 347],
    [160, 421],
    [296, 485],
    [333, 401],
    [503, 326],
    [492, 390],
    [348, 83],
    [442, 170],
    [343, 213],
    [431, 223],
    [780, 61],
    [741, 119],
    [859, 158],
  ]) {
    at(x, y, 0.75 + r() * 0.46);
    oval(0, 0, 14, 4, '#1d514446');
    shape('M-7 0L-17 -20L-6 -6L-10 -24L0 -7L6 -20L5 -6L17 -17L8 0Z', '#398145', '#32633c', 1.3);
    for (const i of [-7, 2, 8]) {
      box(i, -17, 2, 16, 1, '#d1d94e');
      box(i - 1, -24 - r() * 4, 4, 11, 2, '#ae572a', '#743620', 1.1);
    }
    end();
  }
  for (const [x, y] of [
    [102, 221],
    [66, 279],
    [121, 167],
    [373, 78],
    [396, 122],
    [448, 313],
    [436, 332],
    [388, 373],
    [827, 71],
    [852, 143],
    [298, 456],
  ]) {
    at(x, y);
    oval(4, 3, 11, 5, '#174d6980');
    shape('M0 -2L12 0C10 9 -13 7 -11 -1Q-8 -7 8 -5Z', '#70ae3c', '#1a7455', 1.5);
    shape('M-4 0Q-11 -10 -4 -6L-1 -11L2 -6Q9 -10 4 -2Z', '#fff4e7', '#e5918b', 1.4);
    oval(-1, -2, 2, 1.5, gold);
    end();
  }
  for (const [x, y, s] of [
    [420, 36, 0.9],
    [72, 303, 0.75],
    [836, 108, 0.88],
    [334, 421, 1.1],
  ]) {
    at(x, y, s);
    oval(5, 4, 31, 6, '#134b6099');
    shape('M-30 -9Q0 -3 30 -12L17 1Q0 6 -20 2Z', '#b85629', ink, 2.3);
    shape('M-27 -7L17 -5L26 -9', '', gold, 3);
    shape('M-3 -8V-50', '', ink, 3);
    shape('M-6 -46L-23 -13L-6 -17Z M0 -42L20 -15L0 -13Z', bone, '#683924', 1.6);
    shape('M-2 -50L13 -47L-2 -43Z', '#f35929', ink, 1.4);
    end();
  }
}

function cliff(p: Pen, r: Dice, x: number, y: number, s: number, ridge = false) {
  const { at, end, shape, oval } = p;
  const [edge, dark, mid, light, top] = ridge
    ? ['#503338', '#6f423b', '#a05235', '#d2773d', '#ffb143']
    : ['#542c28', '#733528', '#99442a', '#d67a3e', '#ffbe6a'];
  at(x, y, s);
  oval(9, 1, 49, 11, '#3c211959');
  shape(
    'M-47 -1L-45 -25L-33 -31L-29 -46L-13 -55L14 -52L27 -42L36 -22L45 -17L48 -1L13 7L-6 2L-15 6Z',
    dark,
    edge,
    2,
  );
  shape(
    'M-45 -23L-35 -31L-29 -45L-12 -53L-2 -47L-9 -26L-24 -16L-21 3L-42 -1Z M6 -34L32 -28L26 -7L11 0Z',
    mid,
  );
  shape('M-43 -25L-27 -38L-9 -36L-23 -30L-28 -20L-40 -14Z M-18 -16L8 -26L36 -21L12 -18L3 -11Z', light);
  shape('M-31 -44L-14 -55L14 -52L27 -42L5 -38L-11 -42L-16 -37Z', top, edge, 1.5);
  shape('M-25 -45L-13 -52L7 -50L17 -46L6 -44Z', light);
  for (let i = 0; i < 10; i++) {
    const a = r() * 76 - 38,
      b = r() * 10 - 3;
    oval(a, b, 4, 2, dark);
    oval(a - 1, b - 1, 3, 1.5, light);
  }
  end();
}
function quarry(p: Pen, r: Dice) {
  const { shape, oval, box, at, end, c } = p;
  for (const [x, y, s] of [
    [1, 84, 1],
    [8, 161, 0.86],
    [4, 285, 1.4],
    [125, 53, 0.72],
    [195, 75, 1.24],
    [287, 98, 0.9],
    [354, 50, 1],
    [436, 25, 1],
    [617, 51, 1.3],
    [744, 56, 1.3],
    [835, 42, 1.5],
    [886, 236, 1.3],
    [842, 275, 1.04],
    [749, 320, 0.59],
    [821, 478, 0.96],
    [699, 499, 1.4],
    [559, 483, 1.3],
    [476, 491, 0.9],
    [93, 484, 1.4],
    [0, 435, 1.2],
    [155, 404, 0.72],
    [232, 262, 0.97],
    [409, 292, 0.62],
    [492, 211, 0.8],
    [656, 219, 0.63],
  ])
    cliff(p, r, x, y, s);
  // Split pine sleepers, steel rails, then a brace of copper ore tubs.
  const rail = 'M-20 383Q107 355 106 429T130 524 M465 -12Q500 61 598 29T901 45';
  shape(rail, '', '#63312166', 30);
  c.setLineDash([5, 8]);
  shape(rail, '', '#532e24', 26);
  shape(rail, '', '#aa5c2d', 21);
  c.setLineDash([]);
  for (const [w, col] of [
    [18, ink],
    [15, '#c5b690'],
    [11, '#46342b'],
    [8, '#874329'],
  ] as const)
    shape(rail, '', col, w);
  for (const [x, y, angle] of [
    [47, 373, 0],
    [537, 37, 0.08],
    [641, 18, -0.18],
  ]) {
    at(x, y);
    c.rotate(angle);
    for (const i of [-12, 12]) {
      oval(i, 0, 7, 7, '#5e5751', ink, 2);
      oval(i, 0, 3, 3, '#d5bc8c', ink, 1.3);
    }
    shape('M-23 -26L-17 -5H16L23 -26Z', '#974222', ink, 2.5);
    for (let i = 0; i < 3; i++) {
      at(-13 + i * 12, -25 - (i % 2) * 5);
      shape('M-8 1L-6 -9L1 -13L9 -5L6 3Z', '#ea8622', ink, 1.5);
      shape('M-7 -4L1 -12L5 -8L-3 -5L-4 -1Z', gold);
      end();
    }
    box(-24, -27, 48, 6, 1, '#eea559', ink);
    box(-17, -14, 34, 5, 1, '#b88052', ink, 1.4);
    end();
  }
  for (const [x, y, s] of [
    [210, 139, 1],
    [820, 250, 0.87],
    [469, 485, 0.84],
  ]) {
    at(x, y, s);
    oval(0, 0, 36, 7, '#50261e68');
    shape('M-22 0V-16A22 22 0 0 1 22 -16V0Z', '#351f1c', ink, 3);
    for (const i of [-25, 17]) box(i, -34, 8, 36, 1, '#c76f31', ink, 2);
    box(-33, -40, 65, 9, 1, '#e19247', ink);
    shape('M-27 -38H28', '', gold, 1.6);
    for (const i of [-23, 21]) {
      oval(i, -36, 2.5, 2.5, ink);
      oval(i, -17, 13, 13, '#fcba442f');
      box(i - 5, -23, 10, 14, 3, gold, ink);
      oval(i, -17, 2, 4, bone);
    }
    end();
  }
  for (const [x, y, s] of [
    [160, 190, 1],
    [215, 284, 0.8],
    [286, 129, 0.64],
    [510, 134, 0.7],
    [640, 180, 1],
    [35, 306, 0.74],
    [551, 446, 0.9],
    [791, 465, 1],
    [399, 173, 0.65],
  ]) {
    at(x, y, s);
    rock(p, 0, 0, 1.1);
    for (const a of [-0.48, 0.34, 0.95]) {
      at(0, 0);
      c.rotate(a);
      shape('M-5 -2L-6 -18L-2 -28L4 -20L5 -3Z', '#e4751e', '#753820', 1.5);
      shape('M-5 -17L-2 -26L2 -18L-2 -9Z', '#ffdd58');
      end();
    }
    end();
  }
}

function thaw(p: Pen, r: Dice) {
  const { at, end, shape, oval } = p;
  channel(p, r, 'M540 -30C440 49 606 118 545 197S557 332 515 388T467 530', 64, true);
  groves(
    p,
    r,
    [
      [68, 46, 86, 26, 26, 72],
      [2, 154, 35, 47, 14, 83],
      [154, 153, 17, 14, 6, 39],
      [285, 20, 90, 11, 22, 51],
      [444, 63, 18, 12, 7, 51],
      [624, 72, 21, 17, 9, 68],
      [735, 30, 30, 9, 9, 38],
      [871, 169, 34, 55, 14, 80],
      [729, 240, 25, 25, 8, 54],
      [860, 335, 35, 54, 14, 86],
      [814, 493, 78, 21, 20, 56],
      [597, 477, 49, 29, 14, 68],
      [323, 505, 87, 6, 22, 50],
      [91, 481, 94, 22, 24, 72],
      [20, 391, 24, 33, 9, 78],
      [275, 261, 22, 21, 9, 57],
      [361, 350, 14, 16, 8, 51],
      [359, 165, 18, 8, 6, 46],
      [478, 399, 14, 12, 7, 40],
    ],
    true,
  );
  for (const [x, y, s] of [
    [510, 66, 0.85],
    [553, 142, 1],
    [519, 305, 0.65],
    [529, 373, 0.85],
    [499, 422, 0.75],
    [456, 473, 1.2],
    [789, 236, 1.3],
    [298, 188, 0.68],
    [128, 356, 1],
  ]) {
    at(x, y, s);
    shape('M-22 -1L-12 -13L12 -14L24 -3L20 6L-4 9L-17 7Z', '#68acbf', '#437e9b', 1.5);
    shape('M-22 -1L-12 -13L12 -14L24 -3L8 4L-13 3Z', '#fffdf2');
    shape('M-11 -13L1 -9L-4 -7L4 -3L-8 -7L-4 -10Z', '#8fc5d2');
    end();
  }
  // Snow hares tuck into drifts on both banks.
  for (const [x, y, s] of [
    [305, 291, 0.7],
    [651, 390, 0.92],
    [796, 285, 1],
    [112, 75, 0.8],
    [473, 90, -0.75],
  ]) {
    at(x, y, s, Math.abs(s));
    oval(-3, 2, 18, 4, '#468ba05e');
    oval(-13, -6, 5, 5, bone, '#587182', 1.5);
    oval(-3, -9, 11, 10, '#ecfaf2', '#526f83', 1.8);
    shape('M4 -18Q-8 -39 1 -37L8 -24Q10 -44 14 -35L12 -19Z', bone, '#526f83', 1.8);
    oval(9, -15, 8, 8, bone, '#526f83', 1.8);
    oval(11, -16, 1.8, 2, ink);
    oval(17, -13, 2, 1.5, '#88453e');
    end();
  }
}
function ford(p: Pen, r: Dice) {
  const { shape, oval, at, end } = p;
  shape('M474 215L514 212L579 215L582 262L500 265L471 262Z', '#629eb1', '#427188', 2);
  for (let i = 0; i < 12; i++) {
    at(486 + (i % 4) * 26, 222 + Math.floor(i / 4) * 16 + r() * 3);
    shape('M-14 -4L-8 -9L12 -6L14 3L5 9L-12 6Z', '#bdf1ec', '#5593a6', 1.7);
    shape('M-14 -4L-8 -9L12 -6L8 -3L-10 0Z', '#ffffea');
    end();
  }
  for (const x of [481, 565]) for (const y of [211, 265]) oval(x, y, 14, 2, '#e0fffd');
}
function ridge(p: Pen, r: Dice) {
  const { at, end, shape, box, oval, wash } = p;
  box(0, 0, 880, 105, 0, wash(0, 105, '#b15436', '#f7a246', '#fff298'));
  oval(342, 53, 48, 48, '#ffce64');
  oval(342, 53, 40, 40, '#fff3b1');
  shape(
    'M0 44L68 8L84 23L121 16L169 57L253 25L292 59L347 77L423 31L446 46L505 7L561 47L680 21L760 51L880 12V111H0Z',
    '#b55638',
  );
  shape(
    'M0 42L68 8L50 35L77 25L49 50L121 16L102 42L140 33L113 62L253 25L214 52L269 45L242 72L362 73L423 31L410 55L505 7L487 39L519 27L467 68L680 21L680 42L597 73L880 12V111H0Z',
    '#e8813d',
  );
  shape(
    'M0 61Q100 37 180 54T379 70L562 52L660 13L798 38L880 25V122L741 98L563 85L359 106L191 87L0 105Z',
    '#864336',
  );
  for (const [x, y, s] of [
    [45, 58, 0.7],
    [159, 53, 0.86],
    [236, 95, 0.78],
    [428, 115, 1.06],
    [585, 66, 0.76],
    [721, 70, 1.1],
    [811, 81, 1.4],
    [877, 161, 0.96],
    [7, 222, 1.07],
    [3, 362, 1.6],
    [137, 467, 1.1],
    [336, 493, 1.28],
    [419, 466, 0.9],
    [536, 462, 1.2],
    [645, 486, 1],
    [753, 484, 1],
    [855, 497, 1.1],
    [543, 380, 0.8],
    [853, 284, 0.7],
  ])
    cliff(p, r, x, y, s, true);
  groves(p, r, [
    [37, 173, 17, 16, 7, 50],
    [57, 324, 16, 23, 9, 54],
    [160, 201, 18, 21, 6, 47],
    [307, 220, 29, 10, 8, 54],
    [377, 318, 12, 9, 5, 44],
    [547, 313, 16, 9, 4, 44],
    [553, 436, 56, 16, 13, 47],
    [720, 182, 20, 11, 7, 34],
    [861, 257, 12, 13, 8, 66],
    [735, 473, 70, 14, 18, 56],
    [40, 490, 71, 29, 19, 76],
    [850, 485, 89, 16, 14, 62],
  ]);
  for (const [x, y, s] of [
    [315, 95, 0.64],
    [161, 347, 0.86],
    [761, 263, 0.55],
    [501, 435, 0.85],
    [840, 126, 0.69],
  ]) {
    at(x, y, s);
    oval(2, 0, 16, 4, '#7734215c');
    box(-3, -64, 6, 66, 2, '#a95c29', ink, 2);
    shape('M2 -60Q16 -68 38 -57L31 -48L39 -38Q14 -46 3 -40Z', '#b62925', ink, 2);
    shape('M10 -44L19 -57L27 -46L19 -49Z', gold);
    oval(0, -64, 5, 5, gold, ink);
    end();
  }
}
function beacon({ at, end, box, shape, oval }: Pen, x: number, y: number) {
  at(x, y);
  oval(0, 2, 34, 9, '#60381b88');
  shape('M-28 2L-20 -38H20L28 2Z', '#894533', ink, 2.8);
  shape('M-23 -2L-18 -34H3L-2 -2Z', '#dc8645');
  for (const y of [-12, -23]) shape(`M-23 ${y}H23M14 ${y}v-8M-9 ${y}v-8`, '', '#642e22', 2);
  shape('M-10 2V-12Q0 -28 10 -12V2Z', ink, gold, 2);
  oval(0, -56, 40, 40, '#ffbb3730');
  oval(0, -56, 32, 32, '#ffbe4342');
  shape(
    'M-22 -38Q-28 -52 -13 -65L-12 -52Q-2 -58 -5 -87Q12 -76 11 -55L20 -66Q30 -47 19 -38Z',
    '#ef481e',
    ink,
    2.8,
  );
  shape('M-15 -38L-12 -52L-6 -48L2 -71L9 -50L16 -55L13 -38Z', '#ffcc30');
  shape('M-6 -38L1 -56L7 -38Z', bone);
  box(-29, -41, 58, 9, 2, '#733828', ink, 2.5);
  box(-28, -40, 56, 3, 1, gold);
  end();
}

function roads(p: Pen, map: number, r: Dice) {
  const { c, at, end, shape, oval } = p;
  const routes = maps[map].routes;
  // Round the elbows a few units without changing route centers at gameplay scale.
  const path = routes
    .map((route) => {
      const toward = (a: Point, b: Point) =>
        [a[0] + (b[0] - a[0]) * 0.065, a[1] + (b[1] - a[1]) * 0.065].join(' ');
      return route
        .map((q, i) =>
          !i
            ? 'M' + q.join(' ')
            : i === route.length - 1
              ? 'L' + q.join(' ')
              : `L${toward(q, route[i - 1])}Q${q.join(' ')} ${toward(q, route[i + 1])}`,
        )
        .join('');
    })
    .join('');
  for (const [line, off, color] of [
    [52, 2, '#4c5c345e'],
    [46, 3, '#815133'],
    [45, 0, '#ad6d35'],
    [41, 0, '#ffe09b'],
    [38, 1, '#e8a358'],
    [34, 1, '#f5bd72'],
    [26, 0, '#ffd088'],
  ] as const) {
    at(0, off);
    shape(path, '', color, line);
    end();
  }
  const verge = [
    ['#7e9f42', '#c4d95c'],
    ['#7e9f42', '#c4d95c'],
    ['#a6532e', '#ea9d4c'],
    ['#81afc4', '#f2fff7'],
    ['#ae7136', '#e8b848'],
  ][map];
  const visited = new Set<string>();
  routes.forEach((_, route) => {
    const length = totals[map][route];
    for (let d = 0; d < length; d += 1.35) {
      const [x, y] = locate(map, { route, distance: d }),
        [u, v] = locate(map, { route, distance: d + 1 });
      const n = (r() < 0.6 ? r() * 20 : 14 + r() * 11) * (r() < 0.5 ? -1 : 1);
      const a = x + (v - y) * n,
        b = y + (x - u) * n,
        s = 1 + r() * 2.7;
      if (Math.abs(n) > 21) {
        oval(a, b, s + 1, s, verge[0]);
        oval(a - 0.6, b - 1, s, s * 0.5, verge[1]);
      } else if (Math.abs(n) > 13 && r() < 0.26) {
        oval(a, b, s, s * 0.7, '#ba743b');
        oval(a - 0.3, b - 1.2, s * 0.83, s * 0.43, '#ffe298');
      } else oval(a, b, s, s * 0.55, r() < 0.56 ? '#af5d284a' : '#fff4bd8a');
    }
    for (let d = 34; d < length - 45; d += 124) {
      const [x, y] = locate(map, { route, distance: d }),
        [u, v] = locate(map, { route, distance: d + 1 });
      const key = `${Math.round(x / 64)},${Math.round(y / 64)}`;
      if (visited.has(key)) continue;
      visited.add(key);
      at(x, y);
      c.rotate(Math.atan2(v - y, u - x));
      shape('M-5 -7L4 0L-5 7L-2 0Z', d === 34 ? '#b45226' : '#b761307d');
      if (d === 34) shape('M2 -7L11 0L2 7L5 0Z', '#b45226');
      end();
    }
  });
}
function bridge({ at, end, box, oval }: Pen, x: number, y: number, n: number) {
  at(x - n * 5, y);
  box(0, -23, n * 10, 51, 3, '#633a26', ink);
  for (let i = 0; i < n; i++) {
    box(10 * i + 0.5, -22, 9, 44, 1, i % 3 ? '#d38a43' : '#c27334');
    box(10 * i + 1, -21, 2, 42, 1, '#ffcd78');
    oval(10 * i + 6, 8 * Math.sin(i), 1, 8, '#905125');
  }
  for (const y of [-22, 22]) {
    box(-3, y - 4, n * 10 + 6, 8, 2, '#905032', ink, 1.7);
    box(-2, y - 4, n * 10 + 4, 3, 1, '#fec677');
    for (const x of [0, n * 5, n * 10]) {
      box(x - 4, y - 9, 8, 13, 1, '#95512a', ink, 1.6);
      oval(x, y - 8, 4.7, 3.6, '#ffdf8d', ink, 1.6);
      oval(x, y - 8, 2, 1, '#965638');
    }
  }
  end();
}
function lodge({ at, end, shape, box, oval }: Pen, x: number, y: number) {
  at(x, y);
  oval(3, 4, 40, 11, '#47281e66');
  box(-29, -41, 58, 45, 2, '#a2472a', ink, 3);
  for (let j = -28; j <= -3; j += 6) box(-29, j, 58, 3, 1, '#d57534');
  box(13, -60, 11, 23, 1, '#924325', ink);
  box(11, -61, 15, 6, 1, '#ffc66d', ink);
  shape('M-37 -33L-3 -65L37 -33L30 -26L0 -48L-30 -26Z', '#17554b', ink, 3);
  shape('M-37 -34L-3 -65L37 -34L-2 -53Z', '#459172');
  shape('M-36 -35L-3 -65L36 -35', '', bone, 2.8);
  shape('M-27 -29L-2 -51L26 -29Z', '#ffc96b', ink);
  oval(-1, -38, 4, 4, '#ef6728', ink);
  for (const x of [-20, 20]) {
    box(x - 5, -23, 10, 13, 2, '#ffe26e', ink);
    box(x - 6, -11, 12, 3, 1, bone);
    box(x - 5, -18, 10, 2, 1, '#ac4526');
  }
  shape('M-10 2V-15Q-10 -29 0 -29T10 -15V2Z', '#352023', '#ffd988', 3);
  box(-15, 1, 30, 6, 1, '#ffc96b', ink);
  shape('M-3 -65V-84L22 -79L15 -74L23 -69L-3 -71Z', '#f44c26', ink);
  shape('M0 -81L12 -78L0 -76Z', gold);
  end();
}
