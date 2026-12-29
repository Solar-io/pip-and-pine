import { type Brush, cut, glow, grain, line, oval, poly, wash } from './ink';

// The same alpine valley at three times of day. Each layer picks up more of the
// sky colour with distance; only the very closest trees reach the key colour.
export const hours = [
  {
    sky: ['#338caa', '#93d9d4', '#ffe09b', '#fff1bb'],
    sun: '#fffddd',
    halo: '#ffca61',
    cloud: '#fff4cb',
    rock: '#819fa4',
    slope: '#e2bb96',
    ice: '#fff3cf',
    ridge: '#599693',
    fog: '#ffe5ac',
    fir: '#287570',
    pine: '#115450',
    deep: '#092e35',
    leaf: '#428960',
    lip: '#b3c765',
    roof: '#bd5033',
  },
  {
    sky: ['#7e5260', '#e27150', '#ffaf4e', '#ffe7a2'],
    sun: '#fff5bd',
    halo: '#ffda63',
    cloud: '#ffd38b',
    rock: '#9a5852',
    slope: '#dc7046',
    ice: '#ffdd96',
    ridge: '#924642',
    fog: '#ffc66d',
    fir: '#853e31',
    pine: '#593237',
    deep: '#2a2330',
    leaf: '#cb5428',
    lip: '#ffac32',
    roof: '#7e3232',
  },
  {
    sky: ['#091e35', '#0c4256', '#258296', '#a8dfcf'],
    sun: '#edffe2',
    halo: '#9affdf',
    cloud: '#9ddbcf',
    rock: '#1b5068',
    slope: '#367e92',
    ice: '#a4e0d7',
    ridge: '#174355',
    fog: '#71c3bf',
    fir: '#0c3849',
    pine: '#092636',
    deep: '#051929',
    leaf: '#14546a',
    lip: '#389497',
    roof: '#3c374a',
  },
];
type Light = (typeof hours)[number];

function sky(c: Brush, half: number, t: number, p: Light, night: boolean, top: number) {
  c.fillStyle = wash(c, 0, 258, ...p.sky);
  c.fillRect(-half, -top, half * 2, 335 + top);
  const x = -44 + 17 * Math.sin(t / 95);
  if (night) {
    for (let i = 0; i < half / 2; i++) {
      oval(c, i % 3 ? '#fffce6a0' : '#b4fcf6', (grain(i) * 2 - 1) * half, grain(-i) * 198, grain(i + 52) + 0.26);
    }
  }
  glow(c, x, 161, 173, p.halo + 'e0');
  glow(c, x, 161, 75, p.sun);
  oval(c, p.sun + '37', x, 161, 41);
  oval(c, p.sun, x, 161, 34);
  if (night) {
    oval(c, '#74c5b54a', x - 12, 144, 7);
    oval(c, '#74c5b546', x + 14, 174, 11);
    oval(c, '#74c5b540', x + 18, 156, 4);
  }
  const drift = t * 0.33;
  for (let i = Math.floor((drift - half - 140) / 130); i < (drift + half + 140) / 130; i++) {
    c.save();
    c.translate(i * 130 - drift + 30, 88 + 105 * grain(i + 8));
    c.scale(i % 2 ? 0.9 : -0.64, 0.6 + 0.6 * grain(i));
    cut(
      c,
      p.cloud + '82',
      'M-133 0L-65 -4Q-58 -11 -48 -10Q-35 -31 -18 -25Q6 -53 30 -26Q52 -27 58 -11L127 -6L74 -4L112 -2L-35 3L-9 0Z',
    );
    cut(
      c,
      p.cloud,
      'M-123 0L-13 -2L-25 1L78 0L-8 4L-99 6L-62 3ZM-81 13L52 8L2 13ZM-49 -9Q-35 -32 -18 -25Q7 -54 31 -26Q6 -46 -16 -20Q-32 -28 -49 -9',
    );
    c.restore();
  }
  for (let i = 0; i < 5; i++) {
    c.save();
    c.translate(53 + i * 12 + 38 * Math.sin(t / 38), 139 - i * 6 + grain(i) * 11);
    c.scale(0.48 + grain(i) * 0.39, 0.8 + 0.4 * Math.sin(t * 0.45 + i));
    cut(c, p.pine, 'M-10 -3Q-4 -4 0 0Q6 -5 11 -4Q4 -2 0 3Q-4 -1 -10 -3');
    c.restore();
  }
}

function mountains(c: Brush, half: number, t: number, p: Light) {
  const shift = 16 * Math.sin(t / 49);
  for (let i = -Math.ceil(half / 176); i <= Math.ceil(half / 176); i++) {
    c.save();
    c.translate(107 + i * 176 + shift, 258);
    c.scale(i % 2 ? -1 : 1, 0.71 + grain(i + 4) * 0.49);
    cut(
      c,
      p.rock,
      'M-184 33L-124 -5L-81 -46L-72 -43L-21 -91L-13 -89L0 -104L27 -72L37 -67L68 -33L93 -56L127 -17L192 44L180 114H-182Z',
    );
    cut(
      c,
      p.slope,
      'M-182 34L-81 -46L-72 -43L-21 -91L-13 -89L0 -104L-4 -66L-13 -73L-31 -34L-31 -57L-73 -9L-59 -37L-92 2L-82 -29ZM45 -9L93 -56L80 -23L80 -33Z',
    );
    cut(
      c,
      p.ice,
      'M-62 -52L-21 -91L-13 -89L0 -104L27 -72L37 -67L56 -45L26 -65L20 -63L3 -86L8 -65L-5 -80L-17 -72L-15 -79L-39 -55L-32 -68Z',
    );
    cut(c, p.fog + '66', 'M-112 -8L-46 -12L-81 -7L45 -8L-108 3L-53 -4L-159 -1ZM8 -29L113 -35L60 -27Z');
    c.restore();
  }
  c.fillStyle = wash(c, 206, 330, p.fog + '00', p.fog + 'd0');
  c.fillRect(-half, 206, 2 * half, 140);
}

const crown =
  'M0 -100L-4 -86L-3 -87L-10 -76L-5 -78L-11 -66L-8 -68L-16 -57L-8 -60L-13 -49L-10 -51L-21 -38L-12 -40L-15 -34L-9 -37L-25 -19L-17 -22L-19 -18L-10 -21L-22 -8L-19 -9L-28 0L-12 -3L-15 1L4 -4L20 0L17 -3L27 -1L13 -16L18 -15L10 -23L23 -19L18 -25L20 -24L13 -32L15 -31L10 -39L19 -37L9 -52L14 -50L7 -61L15 -58L8 -68L10 -66L5 -77L9 -76L4 -87L5 -86Z';
function cedar(c: Brush, p: Light, x: number, y: number, w: number, h: number, detail: boolean) {
  c.save();
  c.translate(x, y);
  c.scale(w, h);
  c.fillStyle = detail ? p.deep : p.fir;
  c.fillRect(-2, -14, 4, 600);
  cut(c, detail ? p.pine : p.fir, crown);
  if (detail) {
    cut(c, p.deep, 'M-5 62L-1 -67L1 -49L8 -36L3 -38L5 -32L12 -28L4 -29L18 -15L4 -20L6 -11L22 -3L4 -6L7 62Z');
    cut(
      c,
      p.leaf,
      'M0 -100L-3 -78L-9 -74L-4 -82ZM-5 -77L-2 -68L-14 -59ZM-7 -61L-1 -55L-10 -52L-20 -39ZM-7 -48L-6 -38L-14 -34L-9 -37L-25 -19L-4 -30L-1 -35ZM-9 -22L-4 -17L-15 -9L-9 -9L-27 0Z',
    );
    cut(
      c,
      p.lip,
      'M0 -100L-6 -80L-2 -84ZM-5 -74L-12 -62L-6 -67ZM-9 -53L-19 -40L-14 -44ZM-10 -36L-22 -23L-16 -26ZM-14 -16L-24 -5L-15 -11Z',
    );
  }
  c.restore();
}

function lantern(c: Brush, x: number, y: number, size: number) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  glow(c, 0, 0, 44, '#ffac39b0');
  line(c, '#ff9956', 2, 0, 11, 0, 19);
  line(c, '#441f27', 5, -4, -12, 4, -12, 4, -10, -4, -10);
  oval(c, '#de4831', 0, 0, 11, 13);
  oval(c, '#ffb438', 0, 1, 8, 12);
  oval(c, '#fff5a2', 0, 1, 5, 11);
  line(c, '#743327', 4, -4, 12, 4, 12);
  c.restore();
}

// Fire lookouts perch on the old pines; the next ridge has cloth-sailed mills.
function lookout(c: Brush, x: number, y: number, scale: number, p: Light, mill: boolean, t: number) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  cut(c, p.pine, 'M-10 240L-4 42L-38 10L-36 3L-4 29L-7 5H8L5 30L31 6L37 9L7 42L15 240Z');
  cut(c, p.fir, 'M-34 9L-42 0H42L34 9ZM-28 -51L-14 -51L-14 0H-29Z');
  cut(c, '#ffcf82', 'M-18 -50L20 -50L25 0H-25Z');
  cut(c, '#a65134', 'M4 -50H20L25 0H8ZM-24 -15H25V-10H-24Z');
  cut(c, p.roof, 'M-36 -44Q-14 -60 0 -86Q16 -57 34 -44L17 -40H-19Z', p.pine, 3);
  cut(c, '#ffb052', 'M-32 -45Q-15 -59 0 -83L-7 -49Z');
  cut(c, p.pine, 'M-37 -44L34 -44L21 -36L-23 -38ZM-6 0V-14Q0 -22 6 -14V0Z');
  for (const side of [-1, 1]) {
    line(c, p.pine, 9, side * 12, -30, side * 12, -24);
    line(c, '#ffeb8c', 5, side * 12, -30, side * 12, -24);
  }
  line(c, p.pine, 2, 0, -83, 0, -104);
  cut(c, '#eb522b', 'M1 -104Q12 -110 26 -99L18 -99L24 -92L1 -94Z');
  line(c, p.deep, 4, -41, 0, 41, 0);
  line(c, p.pine, 2, -40, -9, 40, -9);
  for (let i = -40; i <= 40; i += 8) line(c, p.pine, 2, i, -10, i, 0);
  if (mill) {
    c.translate(0, -39);
    c.rotate(t / 25 + x * 0.001);
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2);
      cut(c, '#ffe4a4', 'M0 -12L-13 -18L-19 -64L0 -64Z', '#773836', 2);
      cut(c, '#e77436', 'M-1 -59H-18L-17 -53H-1ZM-1 -49H-17L-16 -46H-1Z');
      line(c, '#602d2c', 3, 0, 0, 0, -69);
    }
    oval(c, '#672630', 0, 0, 8);
    oval(c, '#ffd28a', -1, -2, 4);
  }
  c.restore();
}

function village(c: Brush, half: number, t: number, hour: number, p: Light) {
  const phase = 1 + 0.18 * Math.sin(t / 37);
  for (const side of [-1, 1]) {
    for (let i = 0; i < half / 235 + 1; i++) {
      const x = side * ((hour === 1 ? 94 : 115) * phase + 235 * i);
      const y = (side < 0 ? 262 : 235) + 13 * Math.sin(i * 2 + t / 85);
      const w = side * 237;
      for (const h of [0, -10]) {
        c.beginPath();
        c.moveTo(x, y + h);
        c.quadraticCurveTo(x + w * 0.5, y + 78 + h, x + w, y + h);
        c.strokeStyle = p.pine;
        c.lineWidth = h ? 1 : 4;
        c.stroke();
      }
      for (let j = 1; j < 18; j++) {
        const u = j / 18,
          b = y + 156 * u * (1 - u);
        line(c, p.pine, 1, x + w * u, b - 12, x + w * u, b);
        if (hour === 2 && j % 3 === 0) lantern(c, x + w * u, b + 8, 0.42);
      }
      lookout(c, x, y, (side < 0 ? 0.57 : 0.8) * phase, p, hour === 1, t);
    }
  }
}

export function vista(c: Brush, half: number, t: number, hour: number, pan: number, top = 0, bottom = 0) {
  const p = hours[hour];
  c.save();
  c.translate(-pan * 0.22, 0);
  sky(c, half + 24, t, p, hour === 2, top);
  mountains(c, half + 24, t, p);
  c.restore();
  c.fillStyle = wash(c, 286, 713, p.ridge, p.fir, p.deep);
  c.fillRect(-half, 313, half * 2, 488 + bottom);
  for (let i = -Math.ceil(half / 12) - 3; i <= half / 12 + 3; i++) {
    const x = i * 12 + Math.sin(t / 24) * 12 - pan * 0.36;
    const y = 316 - 42 * Math.abs(Math.sin(x / 166));
    c.save();
    c.translate(x, y);
    c.scale(0.48, 0.18 + grain(i) * 0.41);
    cut(c, p.ridge, crown);
    c.fillStyle = p.ridge;
    c.fillRect(-14, -6, 28, (324 - y) / (0.18 + grain(i) * 0.41));
    c.restore();
  }
  village(c, half, t, hour, p);
  c.fillStyle = wash(c, 229, 408, p.fog + '00', p.fog + '6a', p.fog + '00');
  c.fillRect(-half, 229, half * 2, 179);
  // Treetops stream out from the valley, recycling only beyond the crop.
  for (let layer = 0; layer < 2; layer++) {
    const step = layer ? 92 : 36,
      drift = t * (layer ? 3.2 : 1.15);
    for (const side of [-1, 1]) {
      for (let i = Math.ceil(-drift / step); i < (half + 200 - drift) / step; i++) {
        const r = i * step + drift,
          n = grain(i * 3 + side);
        const x = side * (r + 10) - pan * 0.56;
        const k = Math.min(1, r / 205);
        const h = (layer ? 1.55 + 1.63 * n : 0.7 + 0.78 * n) * (0.38 + 0.8 * k);
        c.globalAlpha = Math.min(1, r / step);
        cedar(c, p, x, (layer ? 410 : 350) + k * 88, -side * h, h, !!layer);
        c.globalAlpha = 1;
      }
    }
  }
  if (hour === 2) {
    for (let i = 0; i < half / 15; i++) {
      lantern(c, (grain(19 + i) * 2 - 1) * half, 316 - ((grain(i) * 222 + t * 0.69) % 230), 0.17 + grain(-i) * 0.35);
    }
  } else {
    for (const x of [-45, -16, 49]) {
      poly(
        c,
        wash(c, 165, 502, '#fff4c84d', '#fff5be00'),
        -45 + x,
        151,
        -30 + x,
        151,
        x * 5 + 23,
        502,
        x * 5 - 74,
        502,
      );
    }
  }
}

// The big boles use the bridge's projection, not the distant parallax scroll.
export function redwood(c: Brush, x: number, y: number, scale: number, side: number, hour: number, seed: number) {
  const p = hours[hour];
  c.save();
  c.translate(x, y);
  c.scale(scale * -side, scale);
  cut(
    c,
    p.deep,
    'M-132 3300L-67 198L-152 60L-326 -61L-148 24L-62 89L-80 -354L-122 -2400H25L46 -321L49 -133L134 -229L235 -247L159 -197L47 -39L55 291L128 3300Z',
  );
  cut(
    c,
    hour === 2 ? '#1c4350' : '#674137',
    'M12 -1000L40 -114L148 -217L65 -104L34 -69L43 266L63 800L10 406L21 279L-2 55L12 -159L-16 -451L21 -310Z',
  );
  cut(
    c,
    p.leaf,
    'M37 -123L118 -208L53 -121L31 -101L23 -307ZM42 -16L55 290L35 142L39 65L29 41ZM-16 -140L-34 86L-30 393L-58 145ZM-17 114L1 336L-14 273Z',
  );
  cut(c, p.lip, 'M44 -101L121 -209L56 -135ZM43 -44L51 228L36 118Z');
  for (let i = 0; i < 5; i++) {
    c.save();
    c.translate(0, i * 236 - 514 + grain(seed + i) * 64);
    c.scale(i % 2 ? -0.87 : 0.74, 0.94);
    cut(c, p.deep, 'M0 13L64 -15L114 -68L247 -71L132 -49L112 -36L159 -29L95 -26L41 37L0 56Z');
    cut(
      c,
      p.pine,
      'M55 -56L83 -91L80 -83L119 -124L114 -104L162 -146L160 -119L193 -139L199 -108L224 -125L220 -103L265 -110L252 -93L305 -86L272 -77L328 -61L281 -59L299 -45L244 -56L250 -36L214 -49L212 -29L183 -48L135 -39L139 -61L104 -46L113 -67Z',
    );
    cut(
      c,
      p.leaf,
      'M87 -78L118 -120L114 -104L162 -146L158 -108L195 -134L197 -106L229 -122L216 -97L265 -110L252 -93L307 -85L261 -79L278 -68L243 -80L232 -64L217 -83L210 -67L188 -89L172 -75L171 -93L136 -80L147 -97Z',
    );
    cut(
      c,
      p.lip,
      'M135 -117L160 -145L154 -125ZM179 -119L195 -135L190 -117ZM209 -103L228 -123L219 -106ZM233 -100L266 -110L251 -98ZM258 -94L306 -85L282 -84Z',
    );
    if (hour === 2 && i % 2 === 0) {
      line(c, '#091923', 3, 162, -58, 162, -6);
      lantern(c, 162, 14, 1.65);
    }
    c.restore();
  }
  c.restore();
}
