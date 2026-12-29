// Nine places on one long climb: dusk by the lake, ice, northern lights, a mountain on fire,
// waterfalls, the moon, copper canyons, a blizzard, and morning above the clouds.
import type { Outlook } from '../contract';
import { bend, cut, halo, line, oval, placed, poly, ring, rnd, wash, type Brush } from './ink';
import {
  along, band, below, cloud, fall, fir, heaven, leafy, mesa, mount, orb, pillar, puffs, skyline, snag, snowFir, spires, stars, tent, wood, type Rock,
} from './terrain';

export type Dress = 'none' | 'snow' | 'ash' | 'moss' | 'leaf';
export type Weather = 'none' | 'motes' | 'flakes' | 'embers' | 'spray' | 'leaves' | 'blizzard';
export type Land = {
  dress: Dress; // what lies on the bridges
  weather: Weather;
  lamp: string; // the beacon's own colour
  shade: string; // r,g,b the scenery settles into beyond the field
  chip: readonly [string, string]; // the peak's card before its picture is ready
  view: readonly [number, number]; // the corner of the card's picture
  geese?: string;
  paint(c: Brush, v: Outlook): void;
};

// --- The home valley, peaks 1 to 3 --------------------------------------------------------------
type Home = Record<'sun' | 'light' | 'cloud' | 'mist' | 'distant' | 'rock' | 'face' | 'snow' | 'ice' | 'ridge' | 'hill' | 'fir' | 'river', string> & { frost?: string };
/** Turning the same valley over at each edge keeps every ridge line unbroken. */
function tiled(c: Brush, v: Outlook, draw: (home: boolean) => void) {
  for (let i = Math.floor(v.left / 500); i * 500 < v.right; i++)
    placed(c, i * 500 + (i % 2 ? 500 : 0), 0, () => draw(!i), i % 2 ? -1 : 1, 1);
}
const tree = (c: Brush, x: number, y: number, h: number, ink: string, p: Home, light?: string) =>
  p.frost && h > 24 ? snowFir(c, x, y, h, ink, p.frost) : fir(c, x, y, h, ink, light);
function massif(c: Brush, p: Home) {
  cut(c, p.distant, 'M0 198L40 161 55 180 71 176 110 215 133 201 155 214 222 163 257 196 330 157 359 184 421 144 432 148 452 130 500 173V391H0Z');
  cut(c, p.mist, 'M21 182L40 161 55 180 42 174 40 182 37 172ZM371 177L421 144 432 148 452 130 485 160 458 146 460 155 450 138 428 164 431 153 421 152 403 176 409 158Z');
  // The knife-edge ridge splits the warm western face from the hanging glaciers.
  cut(c, wash(c, 166, 373, p.rock, p.rock, p.mist), 'M-5 236L55 184 76 212 86 207 127 241 176 197 190 198 211 173 220 175 269 126 279 134 290 161 298 157 323 185 329 182 367 225 389 207 401 214 439 173 466 199 482 190 510 228V400H-5Z');
  cut(c, p.face, 'M-5 236L55 184 44 222 23 247 54 234 13 276 -4 278ZM26 327L176 197 190 198 211 173 220 175 269 126 252 179 255 189 207 264 216 240 149 291 169 257 121 278 74 319ZM291 285L389 207 401 214 439 173 419 232 395 261 397 244 342 292Z');
  cut(c, p.ice, 'M176 197L190 198 211 173 220 175 269 126 279 134 290 161 298 157 323 185 329 182 358 217 327 195 319 200 304 178 311 203 289 177 287 196 267 153 250 185 238 189 203 210 210 190 195 205Z');
  cut(c, p.snow, 'M143 227L176 197 190 198 211 173 220 175 269 126 276 133 265 136 253 164 254 154 222 195 232 174 218 182 212 178 182 216 190 202 176 207 180 201ZM290 161L298 157 314 176 298 163 294 173ZM0 232L55 184 76 212 54 196 44 220 47 203ZM381 235L439 173 461 196 439 183 428 210 427 195 410 219 415 206Z');
  cut(c, p.ice + '99', 'M250 186L268 156 280 197 267 179 268 200 259 181 223 230ZM296 190L343 250 323 235ZM145 292L216 241 173 282 180 269ZM406 279L440 211 432 236 460 216 435 247 441 234Z');
  cut(c, p.rock + 'b5', 'M79 299L187 204 149 253 159 234ZM185 250L243 174 217 221 221 204ZM231 303L279 203 270 263 264 240 259 263 256 251ZM405 233L447 170 441 191Z');
  cut(c, p.mist + '93', 'M0 248L108 260 72 263 148 271 17 268 103 282 0 285ZM500 249L356 267 414 266 294 283 440 276 379 285 500 284Z');
  c.fillStyle = wash(c, 220, 370, p.mist + '00', p.mist + '92', p.mist);
  c.fillRect(0, 220, 500, 170);
}

function valley(c: Brush, p: Home) {
  c.fillStyle = wash(c, 340, 544, p.mist, p.river, p.fir);
  c.fillRect(0, 340, 500, 280);
  // A long reflection in the gap between two wooded spurs.
  for (let i = 0; i < 68; i++) {
    const x = 220 + 36 * Math.sin(i * 2.8) + i,
      y = 353 + i * 2.2;
    line(c, p.sun + '88', 1 + (i % 3) / 2, `M${x} ${y}h${8 + ((i * 23) % 48)}`);
  }
  cut(c, p.ridge, 'M0 246L61 279 74 277 119 316 175 337 231 361 295 372 0 379ZM500 261L442 282 402 314 338 335 277 366 500 369Z');
  cut(c, p.hill, 'M0 304Q70 316 147 367L216 385 176 390 252 395 0 401ZM500 297Q436 320 394 357L323 385 293 399 359 398 268 407 500 411Z');
  for (let i = 0; i < 62; i++) {
    const x = i * 3.3,
      h = 13 + ((i * 23) % 17);
    tree(c, x, 311 + x * 0.42, h, p.hill, p);
    tree(c, 500 - x, 313 + x * 0.49, h + 9, p.hill, p);
  }
  c.fillStyle = wash(c, 331, 412, p.mist + '00', p.mist + '60');
  c.fillRect(0, 331, 500, 84);
  cut(c, p.fir, 'M0 365Q107 388 180 435L315 478 390 423 500 368V620H0Z');
  for (let i = 0; i < 80; i++) {
    const x = i * 6.5,
      h = 30 + ((i * 43) % 37);
    tree(c, x, 504 - Math.abs(282 - x) * 0.42, h, p.fir, p);
  }
  c.fillStyle = wash(c, 395, 550, p.river + '00', p.river + '60');
  c.fillRect(0, 395, 500, 165);
  for (let i = 0; i < 29; i++) {
    const x = i * 18.5 + 6 * Math.sin(3.7 * i);
    const h = 58 + ((i * 37) % 75) + Math.abs(x - 270) * 0.28;
    tree(c, x, 578 + (i % 4) * 11, h, p.fir, p, p.river + (i % 3 ? '48' : '23'));
  }
  for (const [x, y, h] of [
    [5, 445, 183],
    [68, 465, 98],
    [463, 457, 114],
    [502, 476, 228],
    [119, 601, 129],
    [373, 613, 168],
  ])
    tree(c, x, y, h, '#102c32', p, p.river + '66');
}

function undergrowth(c: Brush, p: Home) {
  cut(c, '#10252b', 'M0 576Q45 594 89 598L163 611 246 605 290 613 403 595 500 566V620H0Z');
  for (const [x, scale] of [
    [-7, 1.2],
    [65, 0.72],
    [194, -0.46],
    [348, 0.63],
    [496, -1.32],
  ]) {
    c.save();
    c.translate(x, 620);
    c.scale(scale, Math.abs(scale));
    for (let i = 0; i < 3; i++) {
      cut(c, i === 1 ? '#3e7764' : '#205153', 'M0 0Q2 -26 -10 -44Q6 -41 5 -19Q12 -34 22 -33Q8 -20 4 -2Z');
      line(c, p.light + '60', 1, 'M0 -23L-7 -40M9 -21L18 -31');
      c.rotate(0.57);
    }
    c.rotate(-3 * 0.57);
    for (const [a, b] of [
      [20, -11],
      [25, -18],
      [29, -11],
    ]) {
      oval(c, '#df4d23', a, b, 3.8);
      oval(c, '#ffba55', a - 1, b - 1.5, 1.5);
    }
    c.restore();
  }
}

const pines = ['#17393c', '#122c32', '#0d2026', '#09171c'];
const homes: Home[] = [
  {
    sun: '#fff6bb', light: '#ffcf79', cloud: '#ffab78', mist: '#ffc891', distant: '#ce7462', rock: '#71465a', face: '#ae5452',
    snow: '#ffe5ad', ice: '#ed9180', ridge: '#734952', hill: '#424052', fir: '#1b3842', river: '#ed9461',
  },
  {
    sun: '#fffbd4', light: '#ffeaa7', cloud: '#fff4cf', mist: '#ffe5b9', distant: '#79a2aa', rock: '#315675', face: '#55949b',
    snow: '#fffbde', ice: '#9fcfda', ridge: '#40797a', hill: '#225760', fir: '#1d565d', river: '#8bd6c2', frost: '#46888e',
  },
  {
    sun: '#e5ffe7', light: '#a6ffdc', cloud: '#78d9bb', mist: '#96dbc9', distant: '#377583', rock: '#172e4e', face: '#26536e',
    snow: '#bcf7df', ice: '#5095a3', ridge: '#1f4a60', hill: '#142f49', fir: '#0f2438', river: '#44adad',
  },
];

const ember: Land = {
  dress: 'none', weather: 'motes', lamp: '#ffbd50', shade: '8,20,28', chip: ['#f08a5c', '#4b3a50'], view: [60, 104], geese: '#512f3c',
  paint(c, v) {
    const p = homes[0];
    heaven(c, v, [[-260, '#0e1c38'], [-40, '#183955'], [64, '#5d4f69'], [150, '#de7061'], [226, '#ffb461'], [310, '#ffe5a8']]);
    stars(c, v, 84);
    orb(c, 169, 174, 54, p.sun, p.light, p.light + 'ea');
    for (let y = 1; y < 54; y += 6) line(c, p.cloud + '99', y / 15, `M${169 - Math.sqrt(54 * 54 - y * y)} ${174 + y}h${2 * Math.sqrt(54 * 54 - y * y)}`);
    for (const [x, y, s] of [[-44, 58, 1.22], [257, 76, 0.66], [532, 153, -1.25], [28, 185, 0.69], [375, 252, -0.84], [-330, 96, 1.3], [820, 60, -1.4], [120, -70, 1.1], [470, -120, -1.3], [40, -180, 0.8]])
      cloud(c, p.cloud + '98', p.sun + 'b0', x, y, s);
    tiled(c, v, () => {
      massif(c, p);
      valley(c, p);
      undergrowth(c, p);
    });
    // The lookout hut where the hike begins, lit for the evening, with its jetty.
    placed(c, 208, 412, () => {
      halo(c, 2, -14, 44, '#ffcf79a0');
      cut(c, '#2a2836', 'M-24 0V-19L-28 -18 -2 -36 26 -18 22 -19V0Z');
      cut(c, '#8c4a3c', 'M-21 0V-18L-2 -32 19 -18V0Z');
      cut(c, '#ffe08a', 'M-14 -4V-14H-5V-4ZM4 -4V-14H13V-4Z');
      line(c, '#2a2836', 1.4, 'M-9.500 -14V-4M8.500 -14V-4M-14 -9H-5M4 -9H13');
      line(c, '#2a2836', 3.4, 'M20 0H58M28 0V7M40 0V8M52 0V9');
      line(c, '#ffe08a88', 1.6, 'M-14 7h24M-8 12h30M-2 17h18');
    }, 0.9);
    bend(c, '#ffe5a866', 3, 215, 380, 206, 362, 220, 340);
    below(c, v, pines, p.river, (x, y, h, ink, k) => fir(c, x, y, h, ink, k < 2 ? p.river + '30' : undefined));
    tent(c, 372, 716, p.light, '#0b1a20');
  },
};

const glacier: Land = {
  dress: 'snow', weather: 'flakes', lamp: '#9dffff', shade: '8,34,44', chip: ['#8fd3d2', '#2c6573'], view: [200, 86], geese: '#3c5a63',
  paint(c, v) {
    const p = homes[1];
    heaven(c, v, [[-260, '#0c4a76'], [-20, '#176485'], [80, '#3b9bac'], [160, '#92d6cd'], [235, '#ffdfac'], [310, '#fff1ce']]);
    orb(c, 339, 137, 54, p.sun, p.light, p.light + 'ea');
    for (const [x, y, s] of [[-44, 58, 1.22], [257, 76, 0.66], [532, 153, -1.25], [28, 185, 0.69], [-300, 100, 1.4], [830, 80, -1.2], [90, -80, 1.2], [450, -130, -1.4]])
      cloud(c, p.cloud + '98', p.sun + 'b0', x, y, s);
    tiled(c, v, () => {
      massif(c, p);
      valley(c, p);
    });
    // The glacier itself, pouring through the gap and breaking up in the lake.
    for (const [dx, k] of [[0, 1], [-560, 1], [610, -1]] as const)
      placed(c, 256 + dx, 0, () => {
        cut(c, wash(c, 292, 344, '#e9fbf600', '#f4fff9'), 'M14 286Q34 318 2 338T-72 370 -128 410L-104 414 -84 404 -56 418 -24 406 6 416 36 404 66 416 92 404 122 410Q108 388 80 372T62 332 58 286Z');
        cut(c, wash(c, 292, 344, '#a9dbe300', '#9fd2de'), 'M44 286Q52 318 46 336T56 376 74 412L92 404 122 410Q108 388 80 372T62 332 58 286Z');
        // Lines of carried stone show which way it is moving.
        line(c, '#86b9c4', 2.4, 'M34 314Q32 334 -8 350T-92 406M42 318Q42 342 14 360T-30 406M46 334Q48 356 38 374T30 404');
        line(c, '#6db7c8', 1.4, 'M-34 356l14 9M-52 366l12 10M-72 378l11 10M-6 352l13 8M-22 368l14 9M-44 386l14 8M22 358l12 6M6 374l14 8M-6 390l16 7M48 356l10 2M50 370l16 2M52 386l24 2');
        line(c, '#ffffff', 2.4, 'M-58 374l-16 13M-20 356l-18 9M-28 386l-14 10M22 344l-12 9M14 382l-10 11');
        // Its front stands in the water as cliffs of ice.
        cut(c, '#c3e8ec', 'M-128 410L-104 414 -84 404 -56 418 -24 406 6 416 36 404 66 416 92 404 122 410 116 424 90 420 66 432 34 420 6 432 -26 421 -56 434 -84 420 -106 428 -122 422Z');
        line(c, '#5fa9b7', 1.4, 'M-110 414v10M-90 407v14M-66 414v16M-42 412v14M-12 410v18M18 411v16M46 407v18M76 411v17M102 407v14');
      }, k, 1);
    for (const [x, y, s] of [[196, 452, 0.9], [300, 462, 1.2], [246, 486, 0.7], [-190, 470, 1.3], [-330, 450, 0.9], [700, 474, 1.2], [850, 452, 0.9]])
      placed(c, x, y, () => {
        cut(c, '#5fa9b7', 'M-22 3Q0 9 24 3L18 9 -14 9Z');
        cut(c, '#f7fffa', 'M-22 3L-14 -7 -3 -13 4 -8 13 -10 24 3Z');
        cut(c, '#a8d9e0', 'M4 -8L13 -10 24 3H7Z');
      }, s);
    tiled(c, v, () => {
      cut(c, '#bfe0de', 'M0 584Q45 600 89 604L163 615 246 609 290 617 403 601 500 574V622H0Z');
      for (const [x, h] of [[26, 76], [78, 52], [452, 88], [486, 60]]) snowFir(c, x, 612, h, '#174a52', '#cfeae6');
    });
    below(c, v, ['#1c5a61', '#16474f', '#10363d', '#0b282e'], '#d8f3ea', (x, y, h, ink, k) => snowFir(c, x, y, h, ink, ['#8fc0c0', '#6ea3a7', '#47797f', '#2c565d'][k]));
  },
};

/** Curtains of light: tall strokes that fade upward from a bright hem. */
function curtain(c: Brush, v: Outlook, y: number, tall: number, hem: string, high: string, salt: number, sway: number) {
  const at = (x: number) => y + Math.sin(x / 118 + salt) * sway + Math.sin(x / 47 + salt * 2) * sway * 0.3;
  const from = v.left - 10;
  c.save();
  c.fillStyle = wash(c, y - tall, y + sway, high + '00', high + '66', hem + 'c8');
  c.beginPath();
  c.moveTo(from, at(from));
  for (let x = from; x <= v.right + 10; x += 8) c.lineTo(x, at(x));
  for (let x = v.right + 10; x >= from; x -= 8) c.lineTo(x, at(x) - tall * (0.55 + 0.45 * Math.sin(x / 61 + salt)));
  c.fill();
  for (let i = Math.floor(from / 9); i * 9 < v.right; i++) {
    const x = i * 9 + rnd(i, salt) * 6,
      h = tall * (0.3 + rnd(i, salt + 1) * 0.7);
    c.fillStyle = wash(c, at(x) - h, at(x), high + '00', hem + '66');
    c.fillRect(x, at(x) - h, 1.5 + rnd(i, salt + 2) * 4, h);
  }
  c.strokeStyle = '#eafff2b0';
  c.lineWidth = 1.6;
  c.beginPath();
  for (let x = from; x <= v.right + 10; x += 6) c.lineTo(x, at(x));
  c.stroke();
  c.restore();
}

const aurora: Land = {
  dress: 'none', weather: 'flakes', lamp: '#abffab', shade: '4,14,28', chip: ['#3fae9a', '#17304f'], view: [40, 18],
  paint(c, v) {
    const p = homes[2];
    heaven(c, v, [[-260, '#040f22'], [-60, '#07182f'], [70, '#0d2e50'], [170, '#135a62'], [250, '#4bada0'], [320, '#d9cc9b']]);
    stars(c, v, 215);
    curtain(c, v, -96, 210, '#8f7bff', '#5a4ad0', 5, 26);
    curtain(c, v, 26, 190, '#7dffb4', '#3f9be0', 2, 24);
    curtain(c, v, 92, 130, '#c6ffa6', '#58e6b8', 8, 17);
    orb(c, 169, 152, 34, p.sun, p.light, p.light + 'c0');
    for (const [x, y, s] of [[-16, -7, 7], [-7, -18, 4], [13, 15, 5], [18, 6, 3]]) oval(c, '#8cd7c34d', 169 + x, 152 + y, s);
    tiled(c, v, () => {
      massif(c, p);
      valley(c, p);
      // The same light again, lying on the lake.
      for (let i = 0; i < 15; i++) line(c, i % 3 ? '#8dffc370' : '#d7ffbe80', 1.6, `M${205 + rnd(i, 3) * 110} ${356 + i * 5.4}h${14 + rnd(i, 4) * 46}`);
      undergrowth(c, p);
    });
    below(c, v, ['#12304a', '#0d2539', '#0a1b2b', '#07131f'], p.river, (x, y, h, ink, k) => fir(c, x, y, h, ink, k < 2 ? '#8dffc33a' : undefined));
    tent(c, 372, 716, p.light, '#07131f');
  },
};

// --- Across the divide ---------------------------------------------------------------------------
const cinder: Land = {
  dress: 'ash', weather: 'embers', lamp: '#ffbd50', shade: '18,6,16', chip: ['#ff7a3c', '#3a1d33'], view: [140, 84],
  paint(c, v) {
    heaven(c, v, [[-260, '#120a1f'], [-60, '#231330'], [90, '#4b1f3d'], [190, '#8c2f3b'], [270, '#d8573a'], [340, '#ffa552']]);
    stars(c, v, 60, '#ffd9c2', 0.7);
    // Its smoke fills the sky and is lit from below.
    const smoke = [[318, 96, 26], [292, 70, 34], [330, 44, 38], [276, 30, 44], [214, 12, 48], [300, -18, 58], [226, -46, 66], [130, -36, 60], [40, -70, 72], [160, -104, 84], [-70, -110, 90], [-190, -160, 108], [60, -190, 110]] as const;
    for (const [dx, dy, k, ink] of [[0.1, 0.16, 1, '#a34a48'], [0, 0, 1, '#5b3149'], [-0.16, -0.2, 0.74, '#6e3f55'], [-0.3, -0.36, 0.4, '#805064']] as const)
      for (const [x, y, r] of smoke) oval(c, ink, x + r * dx, y + r * dy, r * k);
    skyline(c, v, '#7a2f42', 270, 62, 74, 21, 420);
    const rock: Rock = { dark: '#371a31', lit: '#6b2b3b', scar: '#4d2036', gleam: '#552740' };
    mount(c, -330, 420, 480, 210, rock, 31, 1);
    mount(c, 860, 420, 560, 236, rock, 37, -1);
    mount(c, 40, 410, 360, 150, rock, 33, 1);
    halo(c, 318, 118, 130, '#ff8b3ab8');
    // The burning mountain has no top.
    placed(c, 318, 420, () => {
      cut(c, '#3b1b33', 'M-290 0L-214 -62 -176 -108 -132 -146 -104 -196 -62 -238 -44 -292 -30 -286 -12 -296 8 -284 30 -294 48 -286 74 -226 112 -188 138 -138 188 -98 226 -50 292 0Z');
      cut(c, '#74303c', 'M-290 0L-214 -62 -176 -108 -132 -146 -104 -196 -62 -238 -44 -292 -30 -286 -38 -232 -66 -190 -58 -158 -96 -112 -84 -80 -130 -36 -118 0Z');
      cut(c, '#542439', 'M-30 -286L-12 -296 8 -284 -4 -232 -22 -206 -10 -168 -44 -118 -30 -84 -66 -30 -60 0H-118L-130 -36 -84 -80 -96 -112 -58 -158 -66 -190 -38 -232Z');
      cut(c, '#ffd166', 'M-44 -292L-30 -286 -12 -296 8 -284 30 -294 48 -286 40 -276 20 -280 6 -272 -14 -280 -32 -274Z');
      for (const [ink, w] of [['#c43a24', 9], ['#ff7a2f', 5.5], ['#ffd97a', 2]] as const) {
        line(c, ink, w, 'M-6 -278L-14 -236 -2 -206 -20 -160 -4 -122 -30 -74 -12 -34 -34 8');
        line(c, ink, w * 0.66, 'M30 -280L44 -226 34 -190 66 -140 58 -100 96 -56 92 -20 120 8');
        line(c, ink, w * 0.5, 'M-34 -276L-58 -214 -48 -184 -88 -128M-20 -160L-48 -122 -42 -96M66 -140L88 -124 92 -100');
      }
    });
    band(c, v, wash(c, 320, 430, '#ff8a4a00', '#ff8a4a6e'), 320, 430);
    skyline(c, v, '#331a2f', 424, 26, 58, 44, 470);
    band(c, v, wash(c, 430, 620, '#331a2f', '#1f1220'), 440);
    // Rivers of fire between banks of black rock.
    for (const [x, k] of [[250, 1], [-300, -1], [790, 1]] as const)
      placed(c, x, 0, () => {
        for (const [ink, w] of [['#7c2622', 1.5], ['#e2562a', 1], ['#ffb347', 0.46], ['#fff0a8', 0.14]] as const) {
          line(c, ink, w * 6, 'M44 424Q18 436 26 446');
          line(c, ink, w * 9, 'M26 446Q34 456 14 468');
          line(c, ink, w * 13, 'M14 468Q-16 484 8 504');
          line(c, ink, w * 19, 'M8 504Q40 524 12 556');
          line(c, ink, w * 28, 'M12 556Q-24 590 22 660');
        }
        for (const [a, b] of [[20, 453], [2, 482], [18, 520], [4, 562]]) cut(c, '#4d2036', `M${a - 9} ${b}l6 -6 9 1 5 5 -8 5Z`);
      }, k, 1);
    for (const [y, h, step, ink, salt] of [[474, 58, 46, '#2a1628', 61], [546, 92, 64, '#20111f', 67], [622, 126, 88, '#170c18', 71]] as const)
      wood(c, v, (x) => y + Math.sin(x / 70 + salt) * 9, h, step, salt, (x, ty, th, i) => {
        if (Math.abs(x - 250) < 44 && y < 600) return;
        if (i % 3) snag(c, x, ty, th, ink, '#ff8a4a52');
        else poly(c, ink, [[x - th * 0.5, ty + 6], [x - th * 0.26, ty - th * 0.3], [x - th * 0.02, ty - th * 0.24], [x + th * 0.2, ty - th * 0.4], [x + th * 0.5, ty + 6]]);
      });
    below(c, v, ['#241226', '#1b0e1d', '#140a16', '#0e0710'], '#ff7a3c', (x, y, h, ink, k, i) => {
      if (i % 2) snag(c, x, y, h * 0.9, ink, k < 2 ? '#ff8a4a40' : undefined);
      else {
        poly(c, ink, [[x - h * 0.5, y + 6], [x - h * 0.24, y - h * 0.36], [x, y - h * 0.3], [x + h * 0.2, y - h * 0.46], [x + h * 0.54, y + 6]]);
        if (k < 3 && i % 4 === 0) for (const [glow, w] of [['#c43a24', 5], ['#ffab47', 2]] as const) line(c, glow, w, `M${x - h * 0.1} ${y - h * 0.28}l${h * 0.08} ${h * 0.12} ${-h * 0.05} ${h * 0.1} ${h * 0.1} ${h * 0.12}`);
      }
    });
  },
};

const falls: Land = {
  dress: 'moss', weather: 'spray', lamp: '#fff39a', shade: '6,34,52', chip: ['#6ec9ee', '#2f7d5b'], view: [80, 214], geese: '#3d5a78',
  paint(c, v) {
    heaven(c, v, [[-260, '#0f5fae'], [-40, '#2a86cd'], [110, '#6cc0ea'], [220, '#bfe8ee'], [310, '#fdf6d6']]);
    halo(c, 420, -30, 240, '#fff8cfb0');
    for (const [x, y, s] of [[20, 40, 1.4], [330, 64, 0.9], [-260, 70, 1.6], [700, 34, 1.6], [900, 90, -1], [120, -70, 1.5], [440, -120, -1.7], [60, -190, 1.1]])
      cloud(c, '#ffffffd8', '#ffffff', x, y, s);
    skyline(c, v, '#8fc3d6', 206, 56, 92, 3, 330);
    const green: Rock = { dark: '#3f8784', lit: '#79b78b', scar: '#5aa189', gleam: '#549a93', snow: '#f7fff2', ice: '#c4e6ea' };
    for (const [x, w, h, s] of [[-420, 380, 210, 4], [-170, 330, 170, 5], [90, 300, 176, 6], [452, 330, 200, 7], [690, 340, 180, 8], [960, 400, 220, 9]]) mount(c, x, 380, w, h, green, s, 1, 0.24);
    band(c, v, wash(c, 250, 380, '#eafbf200', '#eafbf2a8'), 250, 380);
    // A wall of green stone with the river coming over it in three steps.
    along(v, 500, 520, (at) =>
      placed(c, at, 0, () => {
        cut(c, '#2f6f63', 'M-6 268L30 250 72 256 104 246 150 262 190 254 214 268 226 262 288 262 300 270 330 256 372 264 408 248 452 260 506 268V470H-6Z');
        cut(c, '#4b9470', 'M-6 268L30 250 72 256 104 246 150 262 190 254 214 268 206 282 188 270 160 284 138 270 100 268 76 280 40 268 14 284 -6 280ZM300 270L330 256 372 264 408 248 452 260 506 268V280L470 274 440 282 412 266 380 282 344 274 318 288Z');
        for (let i = 0; i < 26; i++) {
          const x = rnd(i, 12) * 500;
          if (x > 200 && x < 312) continue;
          line(c, i % 2 ? '#26594f' : '#438a72', 3, `M${x} ${286 + rnd(i, 13) * 50}l${(rnd(i, 14) - 0.5) * 12} ${26 + rnd(i, 15) * 44}`);
        }
        fall(c, 256, 258, 372, 58, 5);
        cut(c, '#2b665c', 'M-6 372L60 362 130 376 192 366 214 378 300 380 330 368 396 378 452 362 506 372V520H-6Z');
        cut(c, '#3f8a68', 'M-6 372L60 362 130 376 192 366 214 378 196 390 150 384 96 392 44 378 -6 388ZM300 380L330 368 396 378 452 362 506 372V388L456 380 400 394 344 386 316 394Z');
        fall(c, 270, 374, 470, 82, 9);
      }),
    );
    // A bow stands in the spray.
    for (const [i, ink] of ['#ff8f8f', '#ffd27a', '#fff7a0', '#9be8a4', '#86cdf5'].entries()) ring(c, ink + '70', 4.4, 178, 486, 150 - i * 4.4, Math.PI * 1.04, Math.PI * 1.9);
    band(c, v, wash(c, 474, 600, '#7fd2d6', '#2c8a94'), 474);
    along(v, 46, 60, (x, i) => line(c, i % 2 ? '#e6fffa96' : '#1f747f88', 2, `M${x + rnd(i, 31) * 30} ${486 + rnd(i, 32) * 92}h${16 + rnd(i, 33) * 34}`));
    along(v, 500, 520, (at) => {
      cut(c, '#2f7d57', `M${at - 6} 466H${at + 186}Q${at + 176} 494 ${at + 120} 502T${at - 6} 508ZM${at + 506} 466H${at + 334}Q${at + 344} 492 ${at + 400} 502T${at + 506} 508Z`);
      cut(c, '#4b9a60', `M${at - 6} 466H${at + 186}Q${at + 120} 482 ${at + 60} 478T${at - 6} 484ZM${at + 506} 466H${at + 334}Q${at + 400} 484 ${at + 450} 477T${at + 506} 484Z`);
    });
    const leaves = [['#1f5a49', '#2f7d57', '#59a964'], ['#1a4d42', '#2a6e4f', '#4b985b']] as const;
    wood(c, v, (x) => 498 + Math.abs((((x % 500) + 500) % 500) - 250) * -0.12 + 16, 82, 44, 81, (x, y, h, i) => {
      const local = ((x % 500) + 500) % 500;
      if (local > 172 && local < 366) return;
      if (i % 3) leafy(c, x, y, h, leaves[0], i, '#7b6a4e');
      else fir(c, x, y, h * 1.2, '#1f5a49', '#7cc58466');
    });
    for (const [ink, y] of [['#2f7d57', 0], ['#164238', 9]] as const)
      along(v, 250, 260, (x, i) => cut(c, ink, `M${x} ${584 + y}Q${x + 60} ${568 + y + (i % 2) * 8} ${x + 128} ${582 + y}T${x + 254} ${584 + y}V640H${x}Z`));
    wood(c, v, () => 624, 104, 70, 91, (x, y, h, i) => (i % 2 ? leafy(c, x, y, h, leaves[1], i, '#5c4f3d') : fir(c, x, y, h * 1.2, '#164238', '#5aa77666')));
    below(c, v, ['#1c5b4c', '#164a40', '#103932', '#0b2925'], '#9fe6d8', (x, y, h, ink, k, i) =>
      i % 2 ? leafy(c, x, y, h, [ink, ['#2a7a58', '#205f48', '#174839', '#10352c'][k], ['#4d9d62', '#357a52', '#235c42', '#184537'][k]], i, '#3f3a2e') : fir(c, x, y, h * 1.15, ink));
  },
};

const luna: Land = {
  dress: 'none', weather: 'motes', lamp: '#d8ccff', shade: '10,8,36', chip: ['#8f86e6', '#2b2860'], view: [40, 62],
  paint(c, v) {
    heaven(c, v, [[-260, '#0b0a2c'], [-40, '#161347'], [120, '#2f2b78'], [230, '#6156ab'], [330, '#b79fd6']]);
    stars(c, v, 250, '#f3efff');
    orb(c, 214, 150, 82, '#fffbe6', '#e6dcff', '#cfc4ffb8', 2.6);
    for (const [x, y, r] of [[-34, -22, 17], [-8, -46, 9], [26, 10, 21], [-22, 34, 12], [48, -30, 8], [8, 52, 7], [-56, 14, 7]]) {
      oval(c, '#d9cdf0', 214 + x, 150 + y, r, r * 0.92);
      oval(c, '#efe7f7', 214 + x + r * 0.16, 150 + y + r * 0.2, r * 0.8, r * 0.7);
    }
    for (const [x, y, s] of [[-30, 96, 1.2], [300, 196, -1], [560, 110, -1.3], [-320, 60, 1.3], [840, 170, -1.2], [90, -90, 1.4], [420, -150, -1.2]]) cloud(c, '#7f73c49c', '#d9ccffb0', x, y, s);
    puffs(c, v, 330, 46, '#6e62b4', '#a99be0', 3, 400);
    const far = { rock: '#4a4192', lit: '#7a6dc2', crack: '#3c3580', tree: '#38317c' };
    for (const [x, w, h, s] of [[-360, 74, 200, 1], [-210, 54, 150, 2], [40, 58, 186, 3], [352, 50, 160, 4], [470, 70, 212, 5], [640, 58, 170, 6], [820, 80, 214, 7]]) pillar(c, x, 420, w, h, far, s);
    puffs(c, v, 404, 40, '#5a4fa2', '#9486d6', 9, 470);
    const near = { rock: wash(c, 250, 520, '#332c72', '#262158'), lit: '#5a4fa6', crack: '#221d55', tree: '#201b50' };
    for (const [x, w, h, s] of [[-270, 96, 250, 11], [132, 84, 214, 12], [418, 92, 196, 14], [730, 100, 260, 15], [930, 90, 220, 16]]) pillar(c, x, 520, w, h, near, s);
    // A hermitage on the tallest pillar, its windows warm.
    placed(c, 132, 309, () => {
      halo(c, 0, -10, 40, '#ffd98a90');
      cut(c, '#1f1a4c', 'M-17 0V-13L-23 -12 0 -28 23 -12 17 -13V0ZM-9 -20V-31H-4V-24Z');
      cut(c, '#ffe08a', 'M-11 -2V-10H-4V-2ZM4 -2V-10H11V-2Z');
    });
    puffs(c, v, 486, 46, '#463c8c', '#8276cc', 17, 560);
    puffs(c, v, 566, 58, '#362f76', '#6d62b8', 23);
    if (v.bottom > 622) {
      for (const [x, w, h, s] of [[-250, 90, 150, 31], [70, 84, 130, 32], [430, 96, 156, 33], [760, 90, 140, 34]]) pillar(c, x, 800, w, h, { rock: '#241f5a', lit: '#40388a', crack: '#1a1646', tree: '#17133f' }, s);
      puffs(c, v, 712, 62, '#2a2464', '#554ba0', 41);
      puffs(c, v, 806, 76, '#1e1a4e', '#403782', 47);
      puffs(c, v, 920, 90, '#15123c', '#2e2768', 53);
    }
  },
};

const copper: Land = {
  dress: 'leaf', weather: 'leaves', lamp: '#ffd36b', shade: '30,16,24', chip: ['#f3c078', '#8a4a46'], view: [66, 252], geese: '#5c3a42',
  paint(c, v) {
    heaven(c, v, [[-260, '#1d5f72'], [-60, '#2f8389'], [80, '#7bb7a4'], [180, '#f0d79a'], [260, '#ffcf86'], [330, '#ffe3ad']]);
    orb(c, 118, 196, 46, '#fffbd9', '#ffe39a', '#ffe9a8d8', 3.4);
    for (const [x, y, s] of [[150, 52, 1.5], [430, 108, -1], [-260, 80, 1.5], [760, 60, -1.7], [60, -80, 1.7], [480, -130, -1.6], [-140, -170, 1.4], [800, -150, 1.5]]) cloud(c, '#ffe9c4b8', '#fffbe8d0', x, y, s);
    const far = { rock: '#c98d80', lit: '#e8b18e', band: '#b97a77', top: '#f6cfa0' },
      mid = { rock: '#96586a', lit: '#c07c70', band: '#824a60', top: '#dba277' },
      near = { rock: '#643a55', lit: '#8c5059', band: '#52304c', top: '#b87a5d' };
    for (const [x, w, h, s] of [[-390, 150, 130, 1], [-190, 110, 160, 2], [40, 120, 110, 3], [240, 90, 164, 4], [372, 150, 120, 5], [600, 130, 168, 6], [830, 170, 126, 7]]) mesa(c, x, 372, w, h, far, s, -1);
    band(c, v, wash(c, 280, 380, '#ffe3ad00', '#ffe3ad9c'), 280, 380);
    for (const [x, w, h, s] of [[-300, 170, 172, 11], [-70, 120, 130, 12], [452, 150, 204, 14], [690, 130, 150, 15], [900, 180, 190, 16]]) mesa(c, x, 446, w, h, mid, s, -1);
    band(c, v, wash(c, 438, 540, '#d79a7c', '#8a5264'), 440, 560);
    along(v, 190, 200, (x, i) => cut(c, i % 2 ? '#b9796e' : '#c98a74', `M${x - 20} ${458 + (i % 3) * 8}Q${x + 60} ${440 + (i % 2) * 12} ${x + 130} ${456 + (i % 3) * 6}T${x + 260} ${470}V560H${x - 20}Z`));
    // The arch, with the evening showing through.
    placed(c, 196, 446, () => {
      cut(c, mid.rock, 'M-112 0L-96 -58 -88 -120 -62 -158 -14 -176 40 -170 78 -146 92 -92 104 -50 122 0H62L56 -54 40 -92 6 -108 -26 -96 -40 -52 -48 0Z');
      cut(c, mid.lit, 'M-112 0L-96 -58 -88 -120 -62 -158 -14 -176 -20 -160 -52 -140 -66 -104 -68 -52 -78 0ZM62 0L56 -54 40 -92 6 -108 22 -112 50 -96 66 -58 74 0Z');
      cut(c, mid.top, 'M-62 -158L-14 -176 40 -170 78 -146 38 -160 -14 -165Z');
      line(c, mid.band, 3, 'M-86 -122L-58 -128 -22 -138 22 -136 58 -126 84 -118M-94 -66L-72 -70M58 -72L98 -66');
    });
    for (const [x, w, h, s] of [[-420, 190, 150, 21], [-150, 170, 110, 22], [40, 150, 96, 23], [420, 170, 120, 24], [640, 160, 104, 25], [880, 190, 150, 26]]) mesa(c, x, 540, w, h, near, s, -1);
    band(c, v, wash(c, 520, 600, '#5a3450', '#3a2338'), 528);
    const gold = [['#8e4a2c', '#cf7a2c', '#f4b544'], ['#7a3a30', '#b8562c', '#e88a35'], ['#5f3032', '#93452f', '#c86e33']] as const;
    wood(c, v, (x) => 548 + Math.sin(x / 90) * 8, 66, 40, 101, (x, y, h, i) => leafy(c, x, y, h, gold[i & 1], i, '#f0dcc0'));
    wood(c, v, () => 626, 100, 66, 111, (x, y, h, i) => (i % 4 ? leafy(c, x, y, h, gold[1 + (i & 1)], i, '#d8bfa5') : fir(c, x, y, h * 1.25, '#3a2338', '#c86e3370')));
    below(c, v, ['#5a2f3a', '#472533', '#341b28', '#24121d'], '#ffb067', (x, y, h, ink, k, i) =>
      i % 3 ? leafy(c, x, y, h, [ink, ['#92452f', '#6e3530', '#4d2730', '#341b28'][k], ['#cf7a35', '#9c4f33', '#6b3833', '#46242c'][k]], i, ['#caa98f', '#8a6a66', '#5a4048', '#3a2833'][k]) : fir(c, x, y, h * 1.2, ink));
  },
};

const frost: Land = {
  dress: 'snow', weather: 'blizzard', lamp: '#b8f2ff', shade: '26,52,78', chip: ['#dbeef6', '#6d9cbd'], view: [262, 104],
  paint(c, v) {
    heaven(c, v, [[-260, '#3c648c'], [-40, '#5a86ab'], [110, '#8db4cc'], [230, '#c4dfe8'], [330, '#eef7f6']]);
    oval(c, '#ffffff5c', 330, 132, 74);
    oval(c, '#ffffff96', 330, 132, 50);
    skyline(c, v, '#a8c8d9', 214, 74, 82, 13, 360);
    const ice: Rock = { dark: '#6f9cbb', lit: '#a9cadb', scar: '#8db5cd', gleam: '#86afc9', snow: '#ffffff', ice: '#d3e8f0' };
    for (const [x, w, h, s] of [[-400, 330, 250, 41], [-150, 280, 216, 42], [96, 300, 262, 43], [396, 340, 236, 44], [640, 280, 226, 45], [900, 360, 268, 46]]) mount(c, x, 392, w, h, ice, s, 1, 0.55);
    band(c, v, wash(c, 250, 400, '#f3fafa00', '#f3fafae0'), 250, 400);
    const cold = [['#5f95ba', '#a8d6e6', '#f2ffff'], ['#47799f', '#86bdd6', '#e2f8ff']] as const;
    for (const [x, w, h, s] of [[-330, 120, 150, 1], [-90, 90, 110, 2], [70, 100, 132, 3], [300, 110, 160, 4], [470, 84, 120, 5], [690, 120, 158, 6], [880, 100, 130, 7]]) spires(c, x, 452, w, h, cold[0], s);
    band(c, v, wash(c, 360, 462, '#f3fafa00', '#e8f4f7'), 360, 462);
    puffs(c, v, 470, 34, '#dcecf3', '#ffffff', 31, 540);
    for (const [x, w, h, s] of [[-220, 130, 130, 11], [176, 124, 118, 12], [430, 120, 140, 13], [790, 140, 140, 14]]) spires(c, x, 548, w, h, cold[1], s);
    wood(c, v, (x) => 540 + Math.sin(x / 64) * 9, 84, 52, 121, (x, y, h) => snowFir(c, x, y, h, '#3e6d8d', '#f6fcfd'));
    puffs(c, v, 566, 50, '#c3dce9', '#ffffff', 37, 640);
    wood(c, v, () => 634, 110, 92, 131, (x, y, h) => snowFir(c, x, y, h, '#2f5a7a', '#eaf6f9'));
    if (v.bottom > 622) {
      puffs(c, v, 660, 58, '#a6c6da', '#eaf5f9', 41);
      wood(c, v, () => 742, 120, 74, 141, (x, y, h) => snowFir(c, x, y, h, '#2b5474', '#d5e8f1'));
      puffs(c, v, 744, 66, '#7ea6c2', '#c4dcea', 43);
      wood(c, v, () => 836, 150, 92, 151, (x, y, h) => snowFir(c, x, y, h, '#213f5c', '#a5c4d8'));
      puffs(c, v, 836, 80, '#54809f', '#93b6cd', 47);
    }
  },
};

/** The beacons already lit, far below on their own peaks. */
const lit: [number, number, number, string][] = [
  [58, 356, 0.72, '#ffc46b'], [172, 330, 0.62, '#a8fbff'], [300, 350, 0.66, '#b8ffb4'], [414, 326, 0.6, '#ffb35a'],
  [118, 432, 1, '#fff39a'], [246, 424, 0.9, '#ded2ff'], [352, 440, 1.04, '#ffd36b'], [462, 428, 0.94, '#c4f5ff'],
];
const zenith: Land = {
  dress: 'none', weather: 'motes', lamp: '#fff0a0', shade: '16,10,40', chip: ['#f7a88b', '#3b3273'], view: [70, 226],
  paint(c, v) {
    heaven(c, v, [[-260, '#080a2a'], [-90, '#12154a'], [40, '#33307a'], [130, '#83508f'], [210, '#e77f86'], [268, '#ffb77e'], [316, '#fff0b4']]);
    stars(c, v, 190, '#fff9e2', 1.25);
    // The first of the sun, and every ray of it.
    c.save();
    c.beginPath();
    c.rect(v.left - 2, v.top - 2, v.right - v.left + 4, 330 - v.top);
    c.clip();
    const ray = c.createRadialGradient(250, 318, 60, 250, 318, 430);
    ray.addColorStop(0, '#fff3b65c');
    ray.addColorStop(1, '#fff3b600');
    for (let i = 0; i < 24; i++) {
      const a = Math.PI + ((i + 0.5) / 24) * Math.PI,
        wide = 0.026 + (i % 2) * 0.014;
      poly(c, ray, [[250, 318], [250 + Math.cos(a - wide) * 900, 318 + Math.sin(a - wide) * 900], [250 + Math.cos(a + wide) * 900, 318 + Math.sin(a + wide) * 900]]);
    }
    orb(c, 250, 306, 50, '#fffce0', '#ffe08a', '#ffe9a0f0', 4);
    c.restore();
    for (const [x, y, s] of [[-60, 176, 1.3], [330, 158, -1.2], [420, 222, 0.8], [40, 236, 0.7], [-300, 200, 1.5], [800, 190, -1.6], [120, 26, 1], [560, -40, -1.4]]) cloud(c, '#c4688ea8', '#ffd3a8c8', x, y, s);
    skyline(c, v, '#c9749a', 312, 26, 64, 7, 360);
    puffs(c, v, 330, 26, '#e58f9c', '#ffd9b0', 5, 380);
    const rose: Rock = { dark: '#6b4b96', lit: '#c67aa0', scar: '#a265a0', gleam: '#7d59a4', snow: '#ffe9cf', ice: '#c9a6d6' };
    const beacons = (from: number, to: number) => {
      for (const [x, y, k, ink] of lit.slice(from, to)) {
        mount(c, x, y + 74 * k, 118 * k, 82 * k, rose, Math.round(x), x < 250 ? 1 : -1, 0.5);
        halo(c, x, y - 12 * k, 26 * k, ink + 'e0');
        placed(c, x, y - 6 * k, () => {
          cut(c, '#4a2f55', 'M-5 0L-4 -9H-6L0 -16 6 -9H4L5 0Z');
          cut(c, '#fffbe0', 'M-3 -3V-9H3V-3Z');
        }, k);
      }
    };
    for (const [x, w, h, s] of [[-360, 190, 120, 61], [-190, 150, 96, 62], [620, 170, 110, 63], [790, 200, 126, 64], [960, 170, 100, 65]]) mount(c, x, 424, w, h, rose, s, x < 250 ? 1 : -1, 0.45);
    beacons(0, 4);
    puffs(c, v, 392, 34, '#cf7d9f', '#ffc9ac', 11, 520);
    beacons(4, 8);
    puffs(c, v, 482, 42, '#a565a0', '#f3a7a6', 17, 660);
    // Our own summit: the last snow before the sky.
    const crown: Rock = { dark: '#43347c', lit: '#7a55a0', scar: '#5d4490', gleam: '#544293', snow: '#ffe3d2', ice: '#a48ccb' };
    for (const [x, w, h, s] of [[-330, 420, 150, 71], [36, 300, 118, 72], [250, 340, 92, 73], [470, 320, 126, 74], [830, 460, 160, 75]]) mount(c, x, 640, w, h, crown, s, x < 250 ? 1 : -1, 0.5);
    if (v.bottom > 622) {
      band(c, v, wash(c, 596, 636, '#43347c00', '#43347c'), 596, 636);
      band(c, v, wash(c, 636, 760, '#43347c', '#2a2360'), 636);
      for (const [x, w, h, s] of [[-240, 380, 150, 81], [90, 330, 130, 82], [400, 360, 146, 83], [760, 400, 160, 84]]) mount(c, x, 790, w, h, { dark: '#30276a', lit: '#5a4392', scar: '#463581', gleam: '#3a2f78', snow: '#d9b8d2', ice: '#7d6bb4' }, s, x < 250 ? 1 : -1, 0.42);
      puffs(c, v, 772, 56, '#54408a', '#a673ad', 31);
      puffs(c, v, 852, 72, '#372c6c', '#6f5398', 37);
      puffs(c, v, 960, 90, '#221c4e', '#463778', 43);
    }
  },
};

export const lands: readonly Land[] = [ember, glacier, aurora, cinder, falls, luna, copper, frost, zenith];
export const landOf = (level: number) => lands[level - 1];
