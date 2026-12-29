// Places for the board games. Each game owns one entry; see SCENERY.md.
import { bird, cloud, dot, glints, grove, repeat, ridge, tile, type Scenes } from './kit';

const at = (x: number, y: number, k: number, svg: string, flip = 1) => `<g transform="translate(${x} ${y}) scale(${k * flip} ${k})">${svg}</g>`;
const cut = (ink: string, d: string) => `<path fill="${ink}" d="${d}"/>`;
const line = (ink: string, w: number, d: string) => `<path fill="none" stroke="${ink}" stroke-width="${w}" stroke-linecap="round" d="${d}"/>`;
const n1 = (v: number) => String(+v.toFixed(1));
/** Shapes that share an ink, cut as one path: far fewer strokes to print than one path each. */
const each = (n: number, inks: string[], d: (i: number) => string) => inks.map((ink, k) => cut(ink, repeat(n, i => (i % inks.length === k ? d(i) : '')))).join('');
/** A ring of `n` points about (x, y): petals, sails, stars. */
const star = (x: number, y: number, n: number, out: number, hole: number, turn = 0) =>
  repeat(2 * n, i => { const a = turn + (i * Math.PI) / n, r = i % 2 ? hole : out; return `${i ? 'L' : 'M'}${n1(x + Math.sin(a) * r)} ${n1(y - Math.cos(a) * r)}`; }) + 'Z';
/** Bands of ground running back from the line `y1` towards (vx, y0): furrows, flower beds, planks. */
const rows = (vx: number, y0: number, y1: number, k: number, from: number, wide: number, n: number, inks: string[]) =>
  each(n, inks, i => { const x = from + i * wide, far = Math.round(vx + (x - vx) * k); return `M${far} ${y0}h${n1(wide * k)}L${x + wide} ${y1}h${-wide}Z`; });

/* ---------- Chess: two castles across a valley at golden hour ---------- */
const realm = { sky: '#f2bd63', low: '#f8d58d', sun: '#fff1c9', far: '#d3925c', snow: '#fbe3b4', hill: '#8ca37c', field: '#5f8a74', near: '#2f6560', water: '#7fb9ae', ink: '#143a3d' };
/** A tower standing on (x, y) with merlons along its top. */
const tower = (x: number, y: number, w: number, h: number, ink: string, n = 3) => {
  const m = +(w / (2 * n - 1)).toFixed(1);
  return `<path fill="${ink}" d="M${x - w / 2} ${y}v${-h}${repeat(n, i => `v-9h${m}v9${i < n - 1 ? `h${m}` : ''}`)}V${y}Z"/>`;
};
interface Stone { wall: string; shade: string; roof: string; cap: string; slit: string; flag: string }
const castle = (x: number, y: number, k: number, c: Stone) => {
  const keep = (at: number, w: number, h: number, roof = 0, n = 3) =>
    tower(at, 0, w, h, c.wall, n) + `<path fill="${c.shade}" d="M${at + w * .16} 0V${-h}H${at + w / 2}V0Z"/>` +
    (roof ? `<path fill="${c.roof}" d="M${at - w * .62} ${-h - 6}L${at} ${-h - roof}L${at + w * .62} ${-h - 6}Z"/><path fill="${c.cap}" d="M${at} ${-h - roof}L${at + w * .62} ${-h - 6}H${at + w * .2}Z"/>
      <path stroke="${c.slit}" stroke-width="2" d="M${at} ${-h - roof + 4}v-26"/><path fill="${c.flag}" d="M${at + 1} ${-h - roof - 22}q12-6 26 1-8 4-4 9-12-5-22 2Z"/>` : '') +
    `<path fill="${c.slit}" d="M${at - 2.5} ${-h * .72}q2.5-6 5 0v13h-5Z"/>`;
  return `<g transform="translate(${x} ${y}) scale(${k})">${keep(30, 30, 176, 52)}${keep(-34, 34, 150, 0)}${keep(-86, 36, 112, 48)}${keep(92, 34, 126, 46)}
    ${tower(4, 0, 168, 66, c.wall, 9)}<path fill="${c.shade}" d="M-80-58H88v6H-80Z"/>${keep(2, 58, 92, 0, 4)}
    <path fill="${c.slit}" d="M-14 0V-28Q2-54 18-28V0Z"/><path fill="${c.flag}" d="M-9-84H13V-60L2-68-9-60Z"/><path fill="${c.slit}" d="M-60-40q3-7 6 0v14h-6Zm108 0q3-7 6 0v14h-6Zm-128 0q3-7 6 0v14h-6Z"/></g>`;
};
const ivory: Stone = { wall: '#fff3d4', shade: '#e3bf86', roof: '#d9542f', cap: '#a93a24', slit: '#6a3a22', flag: '#e2562b' };
const jade: Stone = { wall: '#1f5955', shade: '#123f41', roof: '#0f3134', cap: '#0a2427', slit: '#ffd98a', flag: '#ffc95c' };
const poplar = (x: number, y: number, h: number, ink: string) => `<path fill="${ink}" d="M${x} ${y}q${-h * .2}-${h * .42} 0-${h} ${h * .2} ${h * .58} 0 ${h}Z"/>`;
const kingdom = `<rect width="1600" height="500" fill="${realm.sky}"/>
  <path fill="${realm.low}" d="M0 214q260-40 520-10t560-14 520 6v304H0Z"/>
  ${dot(806, 316, 118, '#fbe2a6')}${dot(806, 316, 84, realm.sun)}
  ${cloud(196, 232, 190, '#fdeabb')}${cloud(1240, 196, 230, '#fdeabb')}${cloud(622, 168, 120, '#f9dc9c')}
  ${bird(700, 236, .8, '#8a4a2c')}${bird(738, 220, .55, '#8a4a2c')}${bird(930, 244, .6, '#8a4a2c')}
  ${ridge([0, 372, 120, 306, 214, 346, 330, 262, 440, 344, 560, 304, 690, 384, 800, 410, 916, 382, 1020, 298, 1130, 352, 1262, 258, 1372, 340, 1480, 290, 1600, 350], 440, realm.far, realm.snow, 310)}
  <path fill="${realm.hill}" d="M0 398q170-54 350-26t290 38 330-12 300-34 330 26v110H0Z"/>
  <path fill="${realm.water}" d="M700 416h210q-50 16-24 30 60 26 300 54H470q220-28 262-54 16-14-32-30Z"/>
  <path fill="#d9f0dc" d="M752 424h96l-18 5h-66Zm-6 18h110l-22 5h-70Zm-48 20h190l-38 6H718Zm-70 20h300l-60 7H652Z" opacity=".75"/>
  <path fill="${realm.field}" d="M0 430q190-46 370-34 210 14 330 52-120 30-300 52H0Zm1600-8q-200-46-400-28-190 18-300 54 130 30 330 52h370Z"/>
  <path fill="#e6c56e" d="M60 444l150-34 74 8-150 40Zm1290-22 84-10 120 34-66 12Z"/><path stroke="${realm.field}" stroke-width="3" d="M96 446l140-34M126 450l134-34M1380 420l104 34M1410 416l106 34"/>
  ${castle(500, 436, 1, ivory)}${castle(1122, 432, 1.06, jade)}
  <path fill="${realm.near}" d="M724 452h148v-9q-74-26-148 0Z"/><path fill="${realm.water}" d="M742 454q14-20 28 0Zm42 0q14-22 28 0Zm42 0q14-20 28 0Z"/>
  ${repeat(9, i => poplar(28 + i * 27, 456 - (i % 3) * 4, 52 + (i % 4) * 13, realm.near))}${repeat(5, i => poplar(622 + i * 19, 456, 30 + (i % 3) * 9, realm.near))}${repeat(11, i => poplar(1296 + i * 28, 452 - (i % 3) * 4, 50 + (i % 4) * 15, realm.near))}
  <path fill="${realm.near}" d="M0 462q240-30 470-6 180 18 330 20 170-4 340-24 230-22 460 8v40H0Z"/>
  ${grove(-14, 498, [150, 108, 168, 118, 142, 92, 112, 70], realm.ink, 38)}${grove(1338, 498, [74, 112, 92, 146, 110, 164, 126, 158], realm.ink, 38)}
  <path fill="${realm.ink}" d="M0 474q200-6 420 12 340 12 740 0 220-14 440-14v28H0Z"/>`;
const knight = `<path d="M-46 74H50V90H-46ZM-38 66Q-36 28 4-2L-12-10-34 6-54-4-24-44-26-66 0-54Q54-52 44 66ZM-18-34q4-7 11-5l-5 8Z" fill-rule="evenodd"/>`;
/** Laid stone, two courses to a tile. */
const paving = tile(168, 112, '<path stroke="#04191c" stroke-opacity=".34" stroke-width="2" d="M0 1h168M0 57h168M42 1v56M126 57v56M0 113h168"/><path stroke="#dff5ea" stroke-opacity=".07" stroke-width="1.5" d="M0 3.5h168M0 59.5h168M44.5 3v53M128.5 59v53"/>');

/** Something left on the table beside a board, seen from above. boards.css says where it lies; elsewhere it is not drawn. */
const lying = (svg: string) => `${tile(320, 220, svg).replace('width="320" height="220"', 'viewBox="0 0 320 220"')} var(--lies, -999vw 0) / var(--span, 0) no-repeat, `;
const shadow = (d: string) => `<path fill="#000" fill-opacity=".26" d="${d}"/>`;
const disc = (x: number, y: number, r: number) => `M${n1(x - r)} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

/* ---------- Checkers: harvest at the red barn ---------- */
const farm = { sky: '#a8d3c6', low: '#d9e8c9', sun: '#fff4c9', far: '#86b39b', hill: '#5d8d74', gold: '#f0b848', straw: '#dc9431', rust: '#b9541f', red: '#cb432b', shade: '#8f2a20', trim: '#fff1d2', roof: '#5b2a22', ink: '#3d1712' };
const barn = (x: number, y: number, k: number) => at(x, y, k, cut(farm.shade, 'M44 0V-54H152V0Z') + line('#7a2019', 2, 'M62-2V-50M80-2V-50M98-2V-50M116-2V-50M134-2V-50') +
  cut(farm.trim, 'M66-36h18v16H66Zm42 0h18v16h-18Z') + cut(farm.ink, 'M69-33h12v10H69Zm42 0h12v10h-12Z') +
  cut(farm.roof, 'M0-100H106L144-79 156-52H48L37-79Z') + line('#8a4a36', 2.5, 'M46-92H112M52-84H124M58-74H140M60-64H146') +
  cut(farm.red, 'M-46 0V-54L-36-78 0-99 36-78 46-54V0Z') + line(farm.shade, 2, 'M-32-6V-70M32-6V-70M-24-52V-82M24-52V-82') +
  line(farm.trim, 5, 'M-51-51L-38-80 0-103 38-80 51-51M-46-48H46') +
  cut(farm.trim, 'M-24 0V-41H24V0ZM-11-56V-76H11V-56Z') + cut(farm.ink, 'M-7-58V-72H7V-58Z') + cut(farm.shade, 'M-20 0V-37H-1.5V0ZM1.5 0V-37H20V0Z') +
  line(farm.trim, 2.5, 'M-20-36L-2-1M-2-36L-20-1M2-36L20-1M20-36L2-1') + line(farm.ink, 2, 'M0-102V-122M-9-116H9') + cut(farm.ink, 'M-10-122q8-1 9-8l5-4 5 4-4 3q0 8-8 8Z'));
const silo = (x: number, y: number, k: number) => at(x, y, k, cut('#e7d2ac', 'M-17 0V-112H17V0Z') + cut('#c39f70', 'M3 0V-112H17V0Z') + cut(farm.roof, 'M-19-110Q-17-136 0-138 17-136 19-110Z') + line('#a27e52', 2, 'M-17-90H17M-17-66H17M-17-42H17M-17-18H17'));
/** A water pump turned by the wind. */
const pump = (x: number, y: number, k: number) => at(x, y, k, line(farm.ink, 3, 'M-17 0L-3-112M17 0L3-112M-15-18L10-48-7-74 5-98M15-18L-10-48 7-74-5-98') + cut(farm.ink, 'M2-116L34-126V-104L2-112Z') +
  each(12, [farm.red, farm.trim], i => { const a = (i * Math.PI) / 6, p = (t: number, r: number) => `${n1(Math.sin(a + t) * r)} ${n1(-114 - Math.cos(a + t) * r)}`; return `M${p(-.3, 6)}L${p(-.24, 29)} ${p(.24, 29)} ${p(.3, 6)}Z`; }) + dot(0, -114, 5, farm.ink));
const farmhouse = (x: number, y: number, k: number) => at(x, y, k, cut(farm.rust, 'M92-88h16v-34H92Z') + cut('#e3c394', 'M40 0V-64H128V0Z') + cut(farm.red, 'M0-108H104L138-60H42Z') + line('#e2674b', 2.5, 'M30-96H106M36-86H114M42-76H122') +
  cut(farm.trim, 'M-42 0V-62L0-106 42-62V0Z') + line(farm.shade, 6, 'M-50-56L0-108 50-56') + cut(farm.ink, 'M-9 0V-32H9V0ZM-9-50V-72H9V-50ZM-31-14V-34H-18V-14ZM18-14V-34H31V-14ZM58-20V-42H74V-20ZM92-20V-42H108V-20Z') +
  line(farm.gold, 2, 'M0-50V-72M-9-61H9M-24.5-14V-34M24.5-14V-34M66-20V-42M100-20V-42') + cut(farm.shade, 'M-48-38H48L42-46H-42Z') + line(farm.trim, 3, 'M-44-38V0M44-38V0'));
const bale = (x: number, y: number, r: number) => cut(farm.rust, `M${x} ${y - 2 * r}h${r * 1.3}q${r} ${r} 0 ${2 * r}h${-r * 1.3}Z`) + dot(x, y - r, r, farm.gold) + `<path fill="none" stroke="${farm.straw}" stroke-width="2.5" d="M${x} ${y - r}q4-6 8 1t-9 9-12-10 16-14 18 16-18 19"/>`;
const sunflower = (x: number, y: number, h: number, lean = 0) => at(x, y, 1, line('#2d2a14', 4, `M0 0Q${lean / 2} ${-h / 2} ${lean} ${-h}`) + cut('#2d2a14', `M1 ${-h * .3}q-26-20-30-6 12 16 30 14Zm2-12q22-24 30-10-8 16-30 18Z`) +
  cut(farm.straw, star(lean, -h, 11, 28, 13, .28)) + cut(farm.gold, star(lean, -h, 11, 27, 12)) + dot(lean, -h, 12, farm.ink) + dot(lean - 3, -h - 3, 6, '#7a3b1c'));
const harvest = `<rect width="1600" height="500" fill="${farm.sky}"/>
  ${cut(farm.low, 'M0 300q240-34 520-8t560-10 520 4v214H0Z')}${dot(790, 326, 92, '#eff0c8')}${dot(790, 326, 66, farm.sun)}
  ${cloud(330, 276, 170, '#eef6e4')}${cloud(1120, 250, 200, '#eef6e4')}${cloud(700, 214, 110, '#dcefe0')}
  ${cut(farm.far, 'M0 392q120-58 270-34 150-54 300 4 180-40 330 2 170-52 330-6 160-46 370-2v110H0Z')}
  ${cut(farm.hill, 'M0 418q200-44 420-14 250-26 440 8 260-36 740-4v92H0Z')}${each(17, ['#c9632a', '#e09a35', '#417160'], i => `M${2 + i * 98} 418q-6-${26 + (i * 5) % 9} 18-${27 + (i * 5) % 9} 24 1 18 ${27 + (i * 5) % 9}Z`)}
  ${rows(800, 416, 500, .32, -900, 100, 34, [farm.gold, farm.straw, '#f6cc6a', farm.straw])}
  ${line(farm.rust, 2, repeat(16, i => `M${60 + i * 100} ${440 + (i * 17) % 40}l${(i - 8) * 3 + 2} 8`))}
  ${silo(536, 464, 1)}${barn(600, 466, .98)}${pump(1040, 464, 1.1)}${farmhouse(1376, 472, 1.16)}${silo(1318, 472, .95)}${pump(182, 466, 1)}
  ${bale(792, 440, 13)}${bale(838, 447, 17)}${bale(926, 441, 14)}${bale(968, 450, 18)}${bale(1130, 470, 20)}${bale(330, 470, 20)}${bale(60, 470, 20)}${bale(1230, 474, 18)}
  ${cut(farm.trim, repeat(14, i => `M${756 + i * 20} 470v-18l3.5-4 3.5 4v18Z`) + 'M750 455h278v3.5H750Zm0 8h278v3.5H750Z')}
  ${bird(640, 300, .7, farm.ink)}${bird(676, 286, .5, farm.ink)}${bird(952, 330, .6, farm.ink)}${bird(1216, 352, .6, farm.ink)}
  ${sunflower(424, 486, 60, -8)}${sunflower(456, 488, 40, 5)}${sunflower(1100, 484, 42, -5)}${sunflower(1200, 486, 66, 8)}${sunflower(1236, 488, 44, 4)}${sunflower(14, 488, 74, 6)}${sunflower(118, 488, 46, 6)}${sunflower(1556, 486, 78, -8)}${sunflower(1590, 488, 52, -4)}
  ${cut(farm.ink, 'M0 482q300-10 620 0t560-2 420 0v20H0Z')}`;
const crown = '<path d="M-78 44L-90-34-46 2 0-66 46 2 90-34 78 44ZM-78 56H78V74H-78Z"/><circle cx="-92" cy="-44" r="10"/><circle cy="-78" r="12"/><circle cx="92" cy="-44" r="10"/>';
/** A checked picnic cloth. */
const gingham = tile(56, 56, '<path fill="#ffe9c8" fill-opacity=".1" d="M0 0h28v56H0Z"/><path fill="#ffe9c8" fill-opacity=".1" d="M0 0h56v28H0Z"/><path stroke="#2a0a06" stroke-opacity=".13" stroke-width="1" d="M0 4h56M0 9h56M0 14h56M0 19h56M0 24h56M4 0v56M9 0v56M14 0v56M19 0v56M24 0v56"/>');
const apple = (x: number, y: number, r: number, skin: string, light: string) => shadow(disc(x + 6, y + 8, r)) + cut(skin, disc(x, y, r)) + cut(light, disc(x - r * .12, y - r * .14, r * .8)) + cut(skin, disc(x, y - 2, r * .32)) + line('#4a2a16', 4, `M${x} ${y - 2}l${n1(r * .22)} ${n1(-r * .5)}`) + cut('#4f7a35', `M${n1(x + r * .2)} ${n1(y - r * .4)}q${n1(r * .3)} ${n1(-r * .5)} ${n1(r * .8)} ${n1(-r * .34)}-${n1(r * .2)} ${n1(r * .5)} ${n1(-r * .8)} ${n1(r * .34)}Z`);
/** A cherry pie and two apples. */
const pie = lying(shadow(disc(118, 122, 94)) + cut('#cdbb98', disc(112, 112, 94)) + cut('#efe0bd', disc(112, 112, 88)) + cut('#c9813a', star(112, 112, 26, 80, 73)) + cut('#e6a857', disc(112, 112, 72)) + cut('#a3271f', disc(112, 112, 63)) + cut('#c43a2a', disc(82, 84, 8) + disc(118, 98, 9) + disc(150, 82, 8) + disc(92, 132, 9) + disc(134, 142, 8) + disc(74, 112, 6) + disc(156, 118, 7)) +
  line('#b9702f', 13, 'M58 81L142 165M78 57L166 145M56 119L105 168M118 53L168 103') + line('#eeb566', 10, 'M58 79L142 163M78 55L166 143M56 117L105 166M118 51L168 101') + line('#b9702f', 13, 'M166 81L82 165M146 57L58 145M168 119L119 168M106 53L56 103') + line('#f3c178', 10, 'M166 79L82 163M146 55L58 143M168 117L119 166M106 51L56 101') +
  apple(258, 160, 40, '#b93220', '#e2553a') + apple(246, 62, 34, '#7f9a2f', '#a9bf4a'));

/* ---------- Four in a Row: a fairground at noon ---------- */
const fair = { sky: '#ffc944', ray: '#ffd869', sun: '#fff3bd', far: '#e79a36', red: '#d6402a', dusk: '#a32a22', cream: '#fff1cd', teal: '#1f7a7c', deep: '#144e56', brown: '#7a430f', ink: '#432406' };
const bigTop = (x: number, y: number, w: number, h: number, a: string, b: string, flag = fair.teal) => {
  const n = 9, eave = -h * .46, s = (2 * w) / n;
  return at(x, y, 1, each(n, [b, a], i => `M${n1((-w + i * s) * .88)} 0V${n1(eave)}h${n1(s * .88)}V0Z`) + cut(fair.ink, `M${n1(-w * .16)} 0V${n1(eave * .55)}Q0 ${n1(eave * 1.02)} ${n1(w * .16)} ${n1(eave * .55)}V0Z`) +
    each(n, [a, b], i => `M0 ${-h}Q${n1((-w + i * s) * .4)} ${n1(-h * .66)} ${n1(-w + i * s)} ${n1(eave)}h${n1(s)}Q${n1((-w + i * s + s) * .4)} ${n1(-h * .66)} 0 ${-h}Z`) +
    each(n, [b, a], i => `M${n1(-w + i * s)} ${n1(eave)}h${n1(s)}v5q${n1(-s / 2)} 13 ${n1(-s)} 0Z`) +
    `<path fill="${fair.ink}" opacity=".16" d="M0 ${-h}Q${n1(w * .4)} ${n1(-h * .66)} ${w} ${n1(eave)}v6H${n1(w * .88)}V0H${n1(w * .4)}Z"/>` + line(fair.ink, 2.5, `M0 ${-h + 2}V${-h - 28}`) + cut(flag, `M1 ${-h - 28}q14-6 32 2-10 5-6 11-14-4-26 1Z`));
};
const wheel = (x: number, y: number, r: number) => {
  const rim = (i: number) => { const a = (i * Math.PI) / 6; return [Math.round(Math.sin(a) * r), Math.round(-Math.cos(a) * r)] as const; };
  return at(x, y, 1, line(fair.deep, 7, `M${n1(-r * .52)} 0L0 ${-r - 26} ${n1(r * .52)} 0`) + at(0, -r - 26, 1, `<g fill="none" stroke="${fair.red}"><circle r="${r}" stroke-width="6"/><circle r="${n1(r * .8)}" stroke-width="2.5"/><circle r="${n1(r * .3)}" stroke-width="4"/></g>` +
    line(fair.dusk, 2.5, repeat(12, i => `M0 0L${rim(i).join(' ')}`)) + dot(0, 0, r * .12, fair.cream) +
    each(12, [fair.teal, fair.cream, fair.red], i => `M${rim(i)[0] - 11} ${rim(i)[1] + 8}h22l-3 13h-16Z`) + each(12, [fair.cream, fair.deep, fair.cream], i => `M${rim(i)[0] - 13} ${rim(i)[1] + 4}q13-15 26 0Z`)));
};
/** The slide that winds down a striped tower. */
const slide = (x: number, y: number, k: number) => at(x, y, k, cut(fair.cream, 'M-24 0L-15-130H15L24 0Z') + cut(fair.teal, 'M-22-22L23-2 24 0H-24ZM-20-58L20-36 22-20-21-40ZM-17-94L18-72 19-56-19-76ZM-15-128L16-108 17-92-16-112Z') + cut(fair.ink, 'M-6 0V-18q6-8 12 0V0Z') +
  line(fair.red, 7, 'M-20-100Q-34-88 0-84T34-66 0-54-36-36 0-24 50-3') + cut(fair.red, 'M-22-128L0-168 22-128Z') + cut(fair.dusk, 'M0-168L22-128H6Z') + line(fair.ink, 2.5, 'M0-166V-186') + cut(fair.teal, 'M1-186q12-5 24 2-8 4-5 8-10-3-19 1Z'));
const bunting = (x: number, y: number, w: number, dip: number, n: number) => line(fair.brown, 2, `M${x} ${y}q${w / 2} ${dip * 2} ${w} 0`) +
  each(n, [fair.red, fair.teal, fair.cream], i => { const t = (i + .5) / n, v = Math.round(y + 4 * dip * t * (1 - t)); return `M${Math.round(x + w * t) - 8} ${v}h16l-8 17Z`; });
const stall = (x: number, y: number, a: string) => at(x, y, 1, cut(fair.brown, 'M-34 0V-46H34V0Z') + cut(fair.cream, 'M-37 0V-19H37V0Z') + cut(a, 'M-37 0V-19h12V0Zm24 0V-19h12V0Zm24 0V-19h12V0Z') +
  each(6, [a, fair.cream], i => `M${n1(-32 + i * 10.7)} -58h10.7l${n1((i - 2) * 1.6 + .8)} 20q-6 9-12.3 0Z`));
const balloons = (x: number, y: number) => line(fair.brown, 1.5, `M${x} ${y}L${x - 16} ${y - 54}M${x} ${y}L${x + 2} ${y - 70}M${x} ${y}L${x + 19} ${y - 52}`) + repeat(3, i => `<ellipse cx="${x + [-17, 2, 20][i]!}" cy="${y - [66, 84, 64][i]!}" rx="12" ry="15" fill="${[fair.teal, fair.red, fair.cream][i]}"/><path fill="#fff" opacity=".4" d="M${x + [-23, -4, 14][i]!} ${y - [68, 86, 66][i]!}q1-9 7-10-3 5-4 11Z"/>`);
const fairground = `<rect width="1600" height="500" fill="${fair.sky}"/>
  ${cut(fair.ray, repeat(18, i => { const a = (i * Math.PI) / 9 + .1; return `M800 372L${Math.round(800 + Math.sin(a - .033) * 930)} ${Math.round(372 - Math.cos(a - .033) * 930)} ${Math.round(800 + Math.sin(a + .033) * 930)} ${Math.round(372 - Math.cos(a + .033) * 930)}Z`; }))}${dot(800, 372, 122, '#ffdf80')}${dot(800, 372, 88, fair.sun)}
  ${cloud(610, 262, 120, '#ffe7a2')}${cloud(1180, 236, 150, '#ffe7a2')}${cloud(180, 268, 150, '#ffe7a2')}
  ${cut(fair.far, 'M0 420q140-40 300-18 170-40 330 0 160-30 330 6 200-44 340-6 160-34 300 0v100H0Z')}
  ${cut(fair.brown, 'M0 462q400-22 800-8t800-4v50H0Z')}
  ${bigTop(734, 452, 36, 70, '#e06a2c', '#ffdf9a')}${bigTop(884, 452, 40, 78, '#2f8c8a', '#ffdf9a', fair.red)}
  ${wheel(1010, 466, 72)}${slide(62, 478, .92)}${bigTop(588, 470, 98, 144, fair.red, fair.cream)}${bigTop(1420, 476, 116, 156, fair.teal, fair.cream, fair.red)}${bigTop(196, 476, 62, 106, fair.red, fair.cream)}
  ${stall(806, 462, fair.red)}${stall(1140, 478, fair.teal)}${stall(1238, 480, fair.red)}${stall(332, 480, fair.teal)}${stall(430, 478, fair.red)}
  ${bunting(676, 412, 94, 10, 5)}${bunting(842, 412, 100, 10, 5)}${bunting(1090, 424, 210, 16, 11)}${bunting(262, 424, 230, 16, 12)}${bunting(1530, 420, 90, 10, 5)}
  ${balloons(1184, 474)}${balloons(382, 474)}${balloons(1580, 476)}
  ${cut(fair.ink, 'M0 484q300-10 620-2t560-2 420 2v18H0Z')}`;
const quartet = '<circle cx="-57" cy="57" r="24"/><circle cx="-19" cy="19" r="24"/><circle cx="19" cy="-19" r="24"/><circle cx="57" cy="-57" r="24"/><path d="M-96-20A98 98 0 0 1-20-96L-17-84A86 86 0 0 0-84-17ZM96 20A98 98 0 0 1 20 96L17 84A86 86 0 0 0 84 17Z"/>';
/** Striped canvas. */
const canvas = tile(180, 120, '<path fill="#fff0c4" fill-opacity=".085" d="M0 0h90v120H0Z"/><path stroke="#2c1600" stroke-opacity=".28" stroke-width="1.5" d="M0 0v120M90 0v120"/><path stroke="#fff0c4" stroke-opacity=".12" stroke-width="1" stroke-dasharray="7 6" d="M5 0v120M85 0v120"/>');
/** Two lollipops and a strip of tickets. */
const sweets = lying(`<g transform="rotate(-14 190 150)">${shadow('M104 122h196v66H104Z')}${cut('#fff0c9', 'M98 114h190v14a9 9 0 0 0 0 18v14a9 9 0 0 0 0 18v2H98v-2a9 9 0 0 0 0-18v-14a9 9 0 0 0 0-18Z')}${line('#c9502f', 2.5, 'M162 118v58M226 118v58')}${cut('#d6402a', star(130, 147, 5, 17, 7.500) + star(194, 147, 5, 17, 7.500) + star(257, 147, 5, 17, 7.500))}</g>`.replaceAll('7.500', '7.5') +
  shadow('M66 78l78 118-8 5L58 84Z') + line('#fff6df', 8, 'M62 72L138 190') + shadow(disc(68, 74, 50)) + cut('#fff0c9', disc(62, 66, 50)) + cut('#d6402a', repeat(6, i => { const a = (i * Math.PI) / 3, p = (t: number, r: number) => `${n1(62 + Math.cos(a + t) * r)} ${n1(66 + Math.sin(a + t) * r)}`; return `M62 66Q${p(.1, 30)} ${p(.7, 50)}A50 50 0 0 1 ${p(1.22, 50)}Q${p(.62, 30)} 62 66Z`; })) +
  shadow('M238 52l-52 46-5-6 50-46Z') + line('#fff6df', 7, 'M236 46L186 90') + shadow(disc(256, 42, 34)) + cut('#fff0c9', disc(252, 36, 34)) + cut('#1f7a7c', repeat(6, i => { const a = (i * Math.PI) / 3, p = (t: number, r: number) => `${n1(252 + Math.cos(a + t) * r)} ${n1(36 + Math.sin(a + t) * r)}`; return `M252 36Q${p(.1, 20)} ${p(.7, 34)}A34 34 0 0 1 ${p(1.22, 34)}Q${p(.62, 20)} 252 36Z`; })));

/* ---------- Reversi: a white swan and a black one on a lake at dusk ---------- */
const lake = { sky: '#f4937c', low: '#fac09a', sun: '#ffeec6', far: '#c96a79', hill: '#96496d', wood: '#5f3059', water: '#dd7f80', deep: '#a9537a', ink: '#331a33', white: '#fff5e4', grey: '#e2b9b4', gold: '#ffc266' };
/** Facing right, afloat on (x, y). */
const swan = (x: number, y: number, k: number, body: string, wing: string, beak: string, flip = 1) => at(x, y, k, line(body, 15, 'M52-24Q84-54 58-84 40-108 58-122') + line(body, 11, 'M56-124q8-8 18-3') +
  cut(beak, 'M76-133L102-117 74-113Z') + cut(body, 'M60-134q18-6 22 8l-6 14q-14 4-20-8Z') + dot(73, -126, 2.6, beak === lake.gold ? lake.ink : lake.white) +
  cut(body, 'M-88-34Q-62-34-46-56-10-88 34-56 74-36 60-10 50 2 20 3H-32Q-74 0-88-34Z') +
  cut(wing, 'M-84-36Q-56-40-40-60-18-78 6-66-16-54-28-38-52-20-84-36ZM-62-20Q-24-20-6-48 8-60 28-52 10-40 4-26-18-4-62-20ZM-34-6Q2-6 18-34q12-8 24-2-14 8-20 20Q8 2-34-6Z'), flip) +
  at(x, y, k, `<g opacity=".34">${cut(body, 'M-70 6H56Q40 18 10 18H-34Q-58 16-70 6Zm28 17H44L30 29H-26ZM2 35H40l-8 5H8Z')}</g>`, flip);
const cygnet = (x: number, y: number, k: number, ink: string, flip = 1) => at(x, y, k, line(ink, 6, 'M14-10q10-10 4-20') + cut(ink, 'M-26-10Q-8-26 12-14 24-6 14 2H-14Q-24 0-26-10ZM12-34q12-4 13 6l-8 3Z') + cut(lake.gold, 'M24-31l8 5-9 1Z'), flip);
const reed = (x: number, y: number, h: number, lean: number, ink: string) => line(ink, 3, `M${x} ${y}q${lean / 3} ${-h / 2} ${lean} ${-h}`) + line(ink, 9, `M${n1(x + lean * .9)} ${y - h}l${n1(lean * .13)} ${-h * .2}`);
const blades = (x: number, y: number, n: number, h: number, ink: string) => cut(ink, repeat(n, i => { const lean = ((i * 37) % 60) - 30, tall = h * (.6 + ((i * 29) % 40) / 100); return `M${x + i * 9} ${y}q${n1(lean * .2)} ${n1(-tall * .6)} ${lean} ${n1(-tall)} ${n1(4 - lean * .5)} ${n1(tall * .5)} ${7 - lean} ${n1(tall)}Z`; }));
/** Lily pads are the game's discs: dark on one side, pale on the other. */
const pad = (x: number, y: number, r: number, top: string, rim: string) => `<ellipse cx="${x}" cy="${y + 3}" rx="${r}" ry="${n1(r * .3)}" fill="${rim}"/><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${n1(r * .3)}" fill="${top}"/>`;
const swanLake = `<rect width="1600" height="500" fill="${lake.sky}"/>
  ${cut(lake.low, 'M0 262q320-54 640-12t560-22 400 14v258H0Z')}${dot(800, 356, 128, '#fbcf9f')}${dot(800, 356, 94, lake.sun)}
  ${cloud(560, 226, 190, '#f8ad8b')}${cloud(1010, 262, 150, '#fbcfa8')}${cloud(150, 288, 200, '#fbcfa8')}${cloud(1330, 236, 210, '#f8ad8b')}
  ${ridge([0, 380, 130, 322, 236, 360, 372, 296, 500, 366, 640, 390, 800, 398, 960, 388, 1080, 352, 1210, 300, 1330, 362, 1460, 312, 1600, 372], 420, lake.far, '#f3b39c', 324)}
  ${cut(lake.hill, 'M0 392q150-34 320-8t330 20 300 2 320-20 330 2v40H0Z')}
  ${grove(300, 420, [44, 62, 38, 54, 46, 30, 24], lake.wood, 21)}${grove(1190, 420, [22, 34, 48, 40, 62, 50, 42], lake.wood, 21)}
  ${cut(lake.water, 'M0 414H1600V500H0Z')}${cut('#fbd0a0', 'M716 416h168l-20 6h-128Zm20 10h132l-14 6h-104Zm-26 11h178l-20 6H734Zm34 11h118l-14 5H756Zm-22 10h158l-22 6H742Z')}
  ${cut(lake.deep, 'M0 452q180-12 340-2t300 8 340-4 320-2 300 0v48H0Z')}${glints(20, 428, 660, 44, 14, '#f4ab95')}${glints(930, 428, 640, 44, 14, '#f4ab95')}
  ${swan(612, 456, .84, lake.white, lake.grey, lake.gold)}${swan(988, 456, .84, lake.ink, '#6d3f66', '#e4502f', -1)}
  ${swan(1424, 466, .92, lake.white, lake.grey, lake.gold, -1)}${cygnet(1290, 470, .9, lake.grey, -1)}${cygnet(1236, 474, .8, lake.grey, -1)}${swan(140, 468, .8, lake.ink, '#6d3f66', '#e4502f')}
  ${pad(742, 447, 17, lake.white, lake.grey)}${pad(782, 441, 14, lake.ink, '#1c0d1f')}${pad(824, 448, 18, lake.white, lake.grey)}${pad(862, 441, 15, lake.ink, '#1c0d1f')}${pad(500, 478, 24, lake.ink, '#1c0d1f')}${pad(1096, 476, 22, lake.white, lake.grey)}${pad(1150, 482, 20, lake.white, lake.grey)}${pad(270, 480, 24, lake.white, lake.grey)}
  ${blades(352, 500, 13, 78, lake.ink)}${blades(1142, 500, 12, 70, lake.ink)}${blades(-10, 500, 8, 96, lake.ink)}${blades(1530, 500, 10, 104, lake.ink)}
  ${reed(384, 492, 74, -12, lake.ink)}${reed(412, 492, 96, 8, lake.ink)}${reed(440, 492, 62, 14, lake.ink)}${reed(1172, 492, 92, -8, lake.ink)}${reed(1204, 492, 70, 12, lake.ink)}${reed(1556, 492, 112, -10, lake.ink)}${reed(1584, 492, 82, 8, lake.ink)}${reed(18, 492, 92, 10, lake.ink)}
  ${cut(lake.ink, 'M0 488q400-10 800-2t800 0v14H0Z')}`;
const turned = '<path d="M0-90A90 90 0 0 0 0 90A45 45 0 0 0 0 0A45 45 0 0 1 0-90Z"/><path d="M0-90A90 90 0 0 1 0 90V82A82 82 0 0 0 0-82Z"/><circle cy="-45" r="13" fill-opacity=".5"/><circle cy="45" r="13"/>';
/** Slow ripples. */
const ripples = tile(220, 96, '<path stroke="#ffd2bd" stroke-opacity=".13" stroke-width="2" stroke-linecap="round" d="M8 14q26-9 52 0t52 0M132 30q22-8 44 0t36-2M34 52q30-10 60 0t44 0M160 72q20-7 40 0M4 84q24-8 48 0t40-1"/><path stroke="#1c0718" stroke-opacity=".22" stroke-width="2" stroke-linecap="round" d="M12 20q24-8 48 0t44 0M138 36q20-7 40 0t28-2M40 58q28-9 56 0t38 0M10 90q22-7 44 0t34-1"/>');
/** Two water lilies, one in each color. */
const leaf = (x: number, y: number, r: number, turn: number, ink: string, vein: string) => `<g transform="translate(${x} ${y}) rotate(${turn})">${shadow(`M6 8L${n1(r * .96 + 6)} ${n1(-r * .22 + 8)}A${r} ${r} 0 1 0 ${n1(r * .9 + 6)} ${n1(r * .4 + 8)}Z`)}${cut(ink, `M0 0L${n1(r * .96)} ${n1(-r * .22)}A${r} ${r} 0 1 0 ${n1(r * .9)} ${n1(r * .4)}Z`)}${line(vein, 2, repeat(7, i => { const a = .9 + i * .78; return `M0 0L${n1(Math.cos(a) * r * .84)} ${n1(Math.sin(a) * r * .84)}`; }))}</g>`;
const lily = (x: number, y: number, r: number, [out, mid, heart]: string[]) => cut(out!, star(x, y, 9, r, r * .5)) + cut(mid!, star(x, y, 9, r * .72, r * .36, .35)) + cut(heart!, disc(x, y, r * .2));
const lilies = lying(leaf(96, 124, 82, -30, '#2f5f5a', '#4d8278') + leaf(232, 82, 70, 160, '#28504f', '#447370') + leaf(246, 182, 36, 60, '#2f5f5a', '#4d8278') + lily(108, 112, 50, ['#f1ddd6', '#fffaf0', '#ffc65f']) + lily(226, 88, 44, ['#1d0e20', '#3d2240', '#e4502f']));

/* ---------- Mancala: the savannah as the moon comes up ---------- */
const plain = { sky: '#1c2f54', high: '#3d3f6c', glow: '#e4703a', low: '#f7b252', moon: '#ffedbb', far: '#6a3f5a', snow: '#f3c99a', earth: '#a34a24', near: '#5d2a1b', ink: '#22120f', lit: '#d9672f' };
const acacia = (x: number, y: number, k: number, ink: string, lit: string) => at(x, y, k, cut(ink, 'M-7 0Q-2-34-8-58L-46-92-42-95-6-68 2-96 7-96 4-66 40-94 44-91 8-56Q4-30 10 0Z') +
  cut(ink, 'M-92-92Q-78-112-50-110-34-122-10-114 4-106-2-94-30-84-54-88-76-82-92-92ZM-34-110Q-22-136 14-136 44-142 62-124 74-112 60-106 20-98-10-104-28-102-34-110ZM18-90Q30-108 58-106 84-108 96-92 84-82 60-86 34-80 18-90Z') +
  cut(lit, 'M-86-96Q-74-108-50-106-34-117-14-111-40-110-52-101-70-102-86-96ZM-28-113Q-16-132 14-132 40-137 54-124 28-129 12-122-10-122-28-113ZM26-93Q36-104 58-102 74-103 84-96 66-99 56-95 40-97 26-93Z'));
const elephant = (x: number, y: number, k: number, ink: string, lit: string, flip = 1) => at(x, y, k, cut(ink, 'M-58-58Q-46-84-16-84 8-84 20-88 44-92 56-76 64-62 62-40 62-20 70-10 78-8 82-16l6 3Q86 0 72 0 56-2 52-24L49-38Q42-32 34-34L36 0H18L15-26Q-4-20-22-26L-20 0H-38L-41-26-44-24-42 0H-58Q-62-26-60-44L-66-22-69-23Z') +
  cut(lit, 'M16-82Q0-72 5-52 10-36 24-40 38-54 34-74 28-84 16-82ZM-54-60Q-42-80-16-80-34-74-42-58-50-50-54-60Z') + cut(plain.moon, 'M54-42Q62-30 76-34 66-40 60-48Z'), flip);
const giraffe = (x: number, y: number, k: number, ink: string, lit: string, flip = 1) => at(x, y, k, cut(ink, 'M-34-66Q-22-78 4-78L24-136Q24-146 20-154l4-1 4 9 2-9 4 1-1 9Q46-140 54-130 52-124 42-126L35-128Q32-94 24-64L23 0H16L13-46Q-4-42-18-46L-17 0H-24L-29-44-33 0H-40Q-42-40-38-54L-46-34-48-35Z') +
  cut(lit, 'M-28-66l12-7 5 8-10 7Zm21-7 10-1-1 9-9-1ZM-22-54l9-5 4 7-9 4ZM-3-60l9-2 0 9-9 1ZM10-68l8-4 0 11-7 2ZM14-88l7-3-2 11-8 1ZM20-106l6-3-2 10-7 2ZM26-122l5-1-2 10-6 1Z'), flip);
const hut = (x: number, y: number, k: number) => at(x, y, k, cut('#c4622f', 'M-30 0V-28H30V0Z') + cut(plain.near, 'M8 0V-28H30V0Z') + cut(plain.moon, 'M-9 0V-20q8-9 16 0V0Z') + cut('#8a4a24', 'M-46-22Q-14-44 0-70 14-44 46-22 0-34-46-22Z') + cut(plain.ink, 'M0-70Q14-44 46-22 28-29 12-30Z') + line('#e08a48', 2, 'M-34-27Q-12-42-2-60M-20-29Q-8-42-2-54') + line(plain.moon, 2, 'M-26-11l5-6 5 6'));
const savannah = `<rect width="1600" height="500" fill="${plain.sky}"/>
  ${cut(plain.high, 'M0 262q420-50 800-20t800-14v272H0Z')}${cut('#93484f', 'M0 318q380-40 760-16t840-14v212H0Z')}${cut(plain.glow, 'M0 356q360-34 780-14t820-12v170H0Z')}${cut(plain.low, 'M0 392q400-24 800-10t800-8v126H0Z')}
  ${cut(plain.moon, 'M1012 262A50 50 0 1 0 1012 350A42 42 0 1 1 1012 262Z')}${cut(plain.moon, repeat(34, i => { const x = (i * 397 + 60) % 1600, y = 30 + (i * 83) % 260; return `M${x} ${y - (i % 3) - 2}l1.500 3 1.500 0-1.500 1.500-1.500 3-1.500-3-1.500-1.500 1.500 0Z`.replaceAll('.500', '.5'); }))}
  ${cut(plain.far, 'M0 404q90-20 170-22l60-22h84l54 24q120 18 230 10 60-6 110-34l46-32h92l44 34q60 32 150 34 150-2 230-30l40-18h96l34 24q100 20 160 24v40H0Z')}${cut(plain.snow, 'M746 338l28-14h72l22 14-16-3-12 9-14-10-18 12-14-10-20 9-12-10Z')}
  ${cut(plain.earth, 'M0 424q210-26 420-8t400 2 400 0 380 0v82H0Z')}${line(plain.lit, 3, 'M30 430q90-12 180-10M470 426q90 4 170-2M960 424q100-6 210 0M1290 424q110-6 200 0')}
  ${acacia(870, 432, .46, plain.near, plain.earth)}${acacia(300, 436, .62, plain.near, plain.earth)}${acacia(1246, 436, .6, plain.near, plain.earth)}
  
  ${cut(plain.near, 'M0 456q240-18 480-4t480-2 640-4v60H0Z')}
  ${acacia(556, 468, 1.06, plain.ink, plain.lit)}${giraffe(668, 466, .84, plain.ink, plain.lit)}${giraffe(716, 462, .56, plain.ink, plain.lit)}${acacia(420, 476, .8, plain.ink, plain.lit)}
  ${elephant(966, 464, .92, plain.ink, '#7c3a22', -1)}${elephant(1058, 468, .56, plain.ink, '#7c3a22', -1)}${acacia(1160, 476, .9, plain.ink, plain.lit)}
  ${hut(1376, 476, 1.1)}${hut(1450, 480, .86)}${acacia(1528, 478, 1.16, plain.ink, plain.lit)}${giraffe(1292, 478, .84, plain.ink, plain.lit)}
  ${acacia(66, 476, 1.05, plain.ink, plain.lit)}${elephant(186, 480, .8, plain.ink, '#7c3a22')}
  ${cut(plain.ink, repeat(40, i => { const x = 10 + i * 40 + (i * 17) % 23, h = 12 + (i * 13) % 14; return `M${x} 488l-7 ${-h} 6 ${h - 7} 3 ${-h - 4} 2 ${h + 3} 8 ${-h + 5} -4 ${h}Z`; }))}${cut(plain.ink, 'M0 480q300-6 640-1t520-1 440-2v24H0Z')}`;
const tusker = '<path d="M-80-28Q-64-72-20-72 12-72 28-78 62-82 76-58 88-34 84-4 84 24 94 38 104 40 108 28L118 32Q114 54 94 54 72 52 66 18L62-2Q52 8 42 6L46 60H18L14 14Q-10 24-34 14L-32 60H-58L-62 16-66 18-64 60H-86Q-92 20-88-8L-98 26-102 24ZM22-68Q-2-54 6-24 16 0 36-6 56-28 50-56 40-72 22-68Z" transform="translate(-6 8) scale(.92)" fill-rule="evenodd"/>';
/** Mud-dyed cotton: rows of painted signs. */
const mudcloth = tile(192, 200, '<g stroke="#f6d7a4" stroke-opacity=".17" stroke-width="3"><path d="M0 6h192M0 66h192M0 106h192M0 166h192"/><path d="M8 50l20-28 20 28 20-28 20 28 20-28 20 28 20-28 20 28 20-28M24 122l16 28M40 122l-16 28M88 122l16 28M104 122l-16 28M152 122l16 28M168 122l-16 28"/><path d="M12 86h20M44 86h20M76 86h20M108 86h20M140 86h20M172 86h12M12 184h8M36 184h8M60 184h8M84 184h8M108 184h8M132 184h8M156 184h8M180 184h8"/></g><g fill="#f6d7a4" fill-opacity=".17"><path d="M60 136l8-9 8 9-8 9ZM124 136l8-9 8 9-8 9Z"/></g>');

/* ---------- Dots & Boxes: kites over square fields ---------- */
const breeze = { sky: '#7cc6de', low: '#c4e8e2', sun: '#ffe08a', cloud: '#f7fcf2', far: '#8fc3a4', hill: '#7db65c', field: '#5b9c4a', near: '#3b7c3f', ink: '#1b4a2c', red: '#de4a2e', cream: '#fff1cf', gold: '#f8bd43', teal: '#1f7f8b' };
const kite = (x: number, y: number, k: number, turn: number, a: string, b: string, tail: number) => `<g transform="translate(${x} ${y}) scale(${k}) rotate(${turn})">${cut(a, 'M0-52V0H-34ZM0 0H34L0 62Z')}${cut(b, 'M0-52L34 0H0ZM-34 0H0V62Z')}${line(breeze.ink, 2.5, 'M0-52L34 0 0 62-34 0ZM0-52V62M-34 0H34')}${line(breeze.ink, 2, `M0 62q22 20 0 40t0 ${tail - 40}`)}${cut(b, `M4 78l12-8v16Zm12 0 12-8v16ZM-4 112l-12-8v16Zm-12 0-12-8v16Z`)}${cut(a, `M8 ${tail + 28}l12-8v16Zm12 0 12-8v16Z`)}</g>`;
const tree = (x: number, y: number, r: number) => cut('#5c4326', `M${x - 2} ${y}v${-r}h4v${r}Z`) + dot(x, y - r * 1.5, r, breeze.ink) + dot(x - r * .22, y - r * 1.68, r * .62, breeze.near);
/** Corner `c`, `r` of the square field, laid back up the hill. */
const plot = (c: number, r: number) => { const y = 398 + r * (12 + r * 5); return `${n1(800 + (c - 3.5) * (38 + (y - 398) * .6))} ${y}`; };
/** Someone small, holding a string. */
const flyer = (x: number, y: number, ink: string, flip: number) => at(x, y, .92, line(breeze.ink, 4.5, 'M-3 0V-12M4 0V-12') + cut(ink, 'M-8-10L-5-28H5L8-10Z') + line(ink, 4, 'M3-25L10-34') + dot(0, -34, 6, '#e9b487') + cut(breeze.ink, 'M-7-34Q-8-43 0-43 6-42 6-37-1-39-3-32Z'), flip);
const kites = `<rect width="1600" height="500" fill="${breeze.sky}"/>
  ${cut(breeze.low, 'M0 330q300-60 640-30t560-20 400 6v214H0Z')}${dot(900, 300, 62, '#ffeeb4')}${dot(900, 300, 44, breeze.sun)}
  ${cloud(250, 300, 230, breeze.cloud)}${cloud(610, 306, 190, breeze.cloud)}${cloud(820, 232, 150, breeze.cloud)}${cloud(1180, 338, 200, breeze.cloud)}${cloud(1390, 262, 220, breeze.cloud)}${cloud(20, 214, 150, breeze.cloud)}
  ${cut(breeze.far, 'M0 398q170-50 360-18 170-48 350-6 200-46 420-6 200-40 470 4v128H0Z')}
  ${cut(breeze.hill, 'M0 436q180-70 420-34 170-36 380-6t420-6 380 10v100H0Z')}
  ${cut(breeze.field, 'M0 500V452q210-34 420-22 200-46 380-46t380 46q210-12 420 20v50Z')}
  ${each(8, [breeze.gold, breeze.red, breeze.cream], i => { const [c, r] = [[1, 0], [4, 0], [2, 1], [5, 1], [0, 1], [3, 2], [6, 2], [1, 2]][i]!; return `M${plot(c!, r!)}L${plot(c! + 1, r!)} ${plot(c! + 1, r! + 1)} ${plot(c!, r! + 1)}Z`; })}
  ${line(breeze.ink, 3, repeat(4, r => `M${plot(0, r)}L${plot(7, r)}`) + repeat(8, c => `M${plot(c, 0)}L${plot(c, 4)}`))}
  ${repeat(32, i => { const [x, y] = plot(i % 8, i >> 3).split(' ').map(Number); return dot(x!, y! - 3, 4.5 + (i >> 3) * 1.6, breeze.ink); })}
  ${line('#fbffef', 1.5, 'M590 352Q628 420 566 452M1024 356Q1000 420 1064 452M1346 384Q1360 436 1420 474M160 382Q170 430 230 474')}
  ${kite(586, 332, .76, 24, breeze.red, breeze.cream, 74)}${kite(1028, 336, .72, -22, breeze.teal, breeze.gold, 74)}${kite(1342, 366, .74, 18, breeze.gold, breeze.red, 60)}${kite(152, 362, .7, -20, breeze.cream, breeze.red, 60)}${kite(790, 282, .5, -14, breeze.gold, breeze.teal, 74)}${kite(1510, 330, .56, -24, breeze.cream, breeze.teal, 74)}
  ${tree(396, 478, 24)}${tree(438, 482, 17)}${tree(512, 472, 20)}${tree(1110, 470, 20)}${tree(1196, 480, 22)}${tree(1232, 484, 16)}${tree(40, 478, 28)}${tree(92, 484, 19)}${tree(1560, 480, 28)}${tree(1508, 484, 18)}
  ${at(1448, 478, 1, cut(breeze.cream, 'M-30 0V-34H30V0Z') + cut(breeze.red, 'M-38-32L-22-58H22L38-32Z') + cut(breeze.ink, 'M-7 0V-22H7V0ZM-23-12V-24H-13V-12ZM13-12V-24H23V-12Z') + cut('#d8c59d', 'M16 0V-34H30V0Z'))}${flyer(562, 464, breeze.red, 1)}${flyer(1068, 464, breeze.gold, -1)}${flyer(232, 482, breeze.red, -1)}
  ${cut(breeze.ink, 'M0 484q260-14 560 0t520-2 520 0v18H0Z')}`;
const kiteMark = '<path d="M-8-88L-52-14H-8ZM8-88L52-14H8ZM-52-2H-8V74ZM52-2H8V74ZM0 82Q34 92 8 100H-4Q12 94-6 84Z"/>';
/** Mown grass with clover in it. */
const meadow = tile(240, 200, '<path fill="#fff" fill-opacity=".035" d="M0 0h120v200H0Z"/><path stroke="#d8f0a0" stroke-opacity=".2" stroke-width="2" stroke-linecap="round" d="M20 40l-4-11M24 40v-14M28 40l5-10M150 92l-4-11M154 92v-14M158 92l5-10M70 150l-4-11M74 150v-14M78 150l5-10M206 30l-3-9M210 30l1-12M190 176l-4-11M194 176v-14M198 176l5-10"/><g fill="#0f3318" fill-opacity=".34"><path d="M108 44a4 4 0 1 1 6-5 4 4 0 1 1 5 6 4 4 0 1 1-6 5 4 4 0 1 1-5-6ZM36 112a4 4 0 1 1 6-5 4 4 0 1 1 5 6 4 4 0 1 1-6 5 4 4 0 1 1-5-6ZM216 130a4 4 0 1 1 6-5 4 4 0 1 1 5 6 4 4 0 1 1-6 5 4 4 0 1 1-5-6Z"/></g><g fill="#ffc94a" fill-opacity=".3"><circle cx="113.5" cy="44.5" r="2.5"/><circle cx="41.5" cy="112.5" r="2.5"/><circle cx="221.5" cy="130.5" r="2.5"/></g>');
/** Colored pencils and a rubber, for joining dots. */
const pencil = (x: number, y: number, turn: number, long: number, ink: string, dark: string) => `<g transform="translate(${x} ${y}) rotate(${turn})">${shadow(`M8 9H${long + 8}l30 11-30 11H8Z`)}${cut(ink, `M0 0H${long}V22H0Z`)}${cut(dark, `M0 14H${long}V22H0Z`)}${cut('#fff', `M0 5H${long}V8H0Z`).replace('/>', ' fill-opacity=".35"/>')}${cut('#efc68c', `M${long} 0L${long + 30} 11 ${long} 22Z`)}${cut(ink, `M${long + 19} 7L${long + 30} 11 ${long + 19} 15Z`)}${cut('#c9ccc4', 'M-12 0H0V22H-12Z')}${cut('#e98c7e', 'M-24 1h12v20h-12q-6-10 0-20Z')}</g>`;
const pencils = lying(pencil(44, 186, -34, 196, '#e2572f', '#a83a1c') + pencil(64, 52, 21, 178, '#1f7a5c', '#125240') + `<g transform="rotate(14 270 170)">${shadow('M240 156h64v36h-64Z')}${cut('#fbf3e0', 'M234 148h62v34h-62Z')}${cut('#3f86ad', 'M254 148h42v34h-42Z')}${cut('#d9ceb4', 'M234 176h20v6h-20Z')}</g>`);

/* ---------- Tic Tac Toe: the beach at low tide ---------- */
const shore = { sky: '#ffe2a0', low: '#fff0c8', sun: '#fffbea', sea: '#35aaa5', deep: '#1b7f88', foam: '#f3fbee', sand: '#eabf7a', wet: '#d39a56', red: '#e2512f', dark: '#a9331f', teal: '#1a6d74', ink: '#5a3216', cream: '#fff4d9' };
const crab = (x: number, y: number, k: number, flip = 1) => at(x, y, k, line(shore.dark, 5, 'M-26-10L-46-14-52 0M-28-6L-42-4-44 6M26-10L46-14 52 0M28-6L42-4 44 6') + line(shore.red, 7, 'M-26-22L-44-34-42-46M26-22L46-38 44-52') +
  cut(shore.red, 'M-42-44Q-64-46-60-68-54-60-48-60-50-70-40-74-26-62-32-48-36-42-42-44ZM44-50Q24-54 28-76 36-68 40-66 40-78 52-80 66-68 58-54 52-46 44-50Z') + line(shore.dark, 3, 'M-9-32V-44M9-32V-44') + dot(-9, -46, 6, shore.cream) + dot(9, -46, 6, shore.cream) + dot(-8, -46, 2.6, shore.ink) + dot(10, -46, 2.6, shore.ink) +
  cut(shore.red, 'M-34-16Q-30-36 0-36T34-16Q26 4 0 4T-34-16Z') + cut('#f0805a', 'M-27-20Q-22-32 0-32 10-32 18-28-10-29-27-20Z') + line(shore.dark, 2.5, 'M-10-10q10 8 20 0'), flip);
const parasol = (x: number, y: number, k: number, a: string, b: string) => at(x, y, k, line(shore.ink, 4, 'M0 0L-18-104') + `<g transform="translate(-19 -106) rotate(-10)">${each(6, [a, b], i => `M0-34Q${(i - 3) * 16}-30 ${(i - 3) * 24} 8q12-9 24 0Q${(i - 2) * 16}-30 0-34Z`)}<path fill="${shore.ink}" opacity=".14" d="M0-34Q32-30 72 8q-12-9-24 0-12-9-20-3Q24-24 0-34Z"/></g>` + dot(-26, -143, 4, a));
const beachHut = (x: number, y: number, k: number, a: string) => at(x, y, k, each(7, [a, shore.cream], i => `M${-28 + i * 8} 0V-50h8V0Z`) + cut(a, 'M-28-49L0-78 28-49Z') + line(shore.cream, 5, 'M-33-46L0-80 33-46') + cut(shore.cream, 'M-13 0V-38H13V0Z') + cut(shore.teal, 'M-9 0V-34H9V0Z') + cut(shore.ink, 'M-36 0H36V5H-36Z') + dot(0, -58, 4, shore.cream));
const ring = (x: number, y: number, r: number) => `<g fill="none" stroke-width="${n1(r * .46)}"><circle cx="${x}" cy="${y}" r="${r}" stroke="${shore.cream}"/><circle cx="${x}" cy="${y}" r="${r}" stroke="${shore.red}" stroke-dasharray="${n1(r * .785)} ${n1(r * .785)}"/></g>`;
const oars = (x: number, y: number, k: number) => at(x, y, k, repeat(2, i => `<g transform="rotate(${i ? 44 : -44})">${line(shore.teal, 6, 'M0 38V-22')}${cut(shore.teal, 'M-9-20Q-10-44 0-52 10-44 9-20 6-14 0-14T-9-20Z')}${cut(shore.cream, 'M-9-32H9L10-38H-10Z')}</g>`));
const sandcastle = (x: number, y: number, k: number) => at(x, y, k, cut(shore.wet, 'M-70 6Q-40-8 0-8T70 6Z') + tower(-34, 0, 30, 44, '#e0ab64', 3) + tower(34, 0, 30, 44, '#c98f4c', 3) + tower(0, 0, 40, 66, '#edc684', 4) + cut(shore.ink, 'M-8 0V-16q8-10 16 0V0ZM-3-40q3-6 6 0v10h-6ZM-37-26q3-6 6 0v9h-6ZM31-26q3-6 6 0v9h-6Z') + line(shore.ink, 2.5, 'M0-72V-100') + cut(shore.red, 'M1-100L24-92 1-84Z'));
const starfish = (x: number, y: number, r: number) => cut(shore.red, star(x, y, 5, r, r * .42, .2)) + cut('#f79a6a', repeat(5, i => { const a = .2 + (i * Math.PI) / 2.5; return `M${n1(x + Math.sin(a) * r * .5 - 1.5)} ${n1(y - Math.cos(a) * r * .5)}a1.500 1.500 0 1 0 3 0 1.500 1.500 0 1 0-3 0Z`; }).replaceAll('1.500', '1.5'));
const beach = `<rect width="1600" height="500" fill="${shore.sky}"/>
  ${cut(shore.low, 'M0 270q360-44 760-14t840-20v264H0Z')}${dot(800, 348, 108, '#fff6d6')}${dot(800, 348, 76, shore.sun)}
  ${cloud(560, 268, 170, '#fffaf0')}${cloud(1110, 290, 190, '#fffaf0')}${cloud(240, 250, 200, '#fff6df')}${cloud(1340, 236, 180, '#fff6df')}
  <g transform="translate(0 -24)">${cut('#7fb8a4', 'M0 392q70-46 170-40t180 40ZM1230 392q90-40 180-34t190-16v50Z')}
  ${cut(shore.deep, 'M0 388H1600V470H0Z')}${cut(shore.sea, 'M0 410q100-8 200 0t200 0 200 0 200 0 200 0 200 0 200 0 200 0v60H0Z')}${glints(20, 394, 1540, 14, 22, '#8ed7c6')}${glints(40, 416, 1500, 18, 20, '#bdeadb')}
  ${cut(shore.cream, 'M648 388l4-52q26 24 30 50ZM644 388l0-40q-16 20-18 38ZM972 388l3-40q20 18 22 38Z')}${cut(shore.red, 'M620 387h70l-10 9h-50ZM960 387h44l-8 7h-28Z')}
  ${cut(shore.foam, 'M0 440q60-12 130-4t140 0 150 0 140 2 150-4 140 2 150 0 140 0 150-2 140 2 170 0v24H0Z')}${cut(shore.wet, 'M0 450q80-10 170-2t160 0 150 2 160-4 150 4 160-2 150 0 160-2 170 2 170-2v52H0Z')}${cut(shore.sand, 'M0 466q240-12 480-2t480-2 640-2v70H0Z')}
  ${parasol(548, 482, .9, shore.red, shore.cream)}${crab(646, 478, .8)}${crab(962, 478, .86, -1)}${parasol(1078, 482, .82, shore.teal, shore.cream)}
  ${beachHut(1302, 474, 1, shore.red)}${beachHut(1376, 474, 1.06, '#e8a02f')}${beachHut(1452, 474, 1, shore.teal)}${beachHut(1526, 474, 1.05, shore.red)}
  ${sandcastle(180, 480, .92)}${parasol(68, 486, .98, '#e8a02f', shore.cream)}${starfish(290, 476, 15)}
  ${oars(740, 462, .5)}${ring(784, 469, 10)}${oars(828, 462, .5)}${ring(872, 469, 10)}${starfish(1150, 492, 13)}${starfish(420, 490, 14)}${starfish(1246, 480, 12)}${starfish(1586, 480, 14)}</g>
  ${cut(shore.ink, 'M0 487q420-6 820-1t780-1v15H0Z')}`;
const marks = '<path d="M-88-78L-74-92-44-62-14-92 0-78-30-48 0-18-14-4-44-34-74-4-88-18-58-48Z"/><path d="M44-2A46 46 0 1 0 44 90A46 46 0 1 0 44-2ZM44 18A26 26 0 1 1 44 70A26 26 0 1 1 44 18Z" fill-rule="evenodd"/>';
/** Sand ribbed by the tide, with the prints of a few shells: words stand on this, so nothing in it is pale. */
const ribbed = tile(260, 180, `<path stroke="#3a1e08" stroke-opacity=".13" stroke-width="2.5" stroke-linecap="round" d="M-10 16q40-12 84 0t92-2 104 2M-10 46q50-10 96 2t84-4 100 2M-10 78q36-12 80-2t100 0 100 2M-10 108q56-10 100 0t80-2 100 2M-10 140q40-12 90 0t96-2 94 2M-10 168q50-10 90 0t100-2 90 2"/><path stroke="#ffe6b4" stroke-opacity=".17" stroke-width="2" stroke-linecap="round" d="M-10 20q40-12 84 0t92-2 104 2M-10 50q50-10 96 2t84-4 100 2M-10 82q36-12 80-2t100 0 100 2M-10 112q56-10 100 0t80-2 100 2M-10 144q40-12 90 0t96-2 94 2M-10 172q50-10 90 0t100-2 90 2"/><path fill="#2e1806" fill-opacity=".24" d="M196 62q-12-2-12-12 4-8 12-8t12 8q0 10-12 12ZM58 126q-9-2-9-9 3-6 9-6t9 6q0 7-9 9Z"/><path stroke="#ffe6b4" stroke-opacity=".2" stroke-width="1.5" d="M196 61V44M196 61l-7-14M196 61l7-14M58 125v-12M58 125l-5-10M58 125l5-10"/><g fill="#ffe9bd" fill-opacity=".22">${repeat(46, i => `<circle cx="${(i * 97 + 13) % 260}" cy="${(i * 61 + 7) % 180}" r="${i % 3 ? 1 : 1.6}"/>`)}</g><g fill="#2e1806" fill-opacity=".3">${repeat(30, i => `<circle cx="${(i * 71 + 40) % 260}" cy="${(i * 43 + 21) % 180}" r="1.2"/>`)}</g>`);
/** A bucket's worth of finds. */
const shell = (x: number, y: number, k: number, turn: number, ink: string, rib: string) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})">${shadow('M4 50Q-46 30-42-10-22-46 6-44 38-46 56-10 60 30 14 50Z')}${cut(ink, 'M-4 44L-12 34Q-52 22-48-16-40-26-34-30-24-44-12-46 0-54 12-46 24-44 34-30 40-26 48-16 52 22 12 34L4 44Z')}${line(rib, 3, 'M0 34L-38-14M0 34L-22-34M0 34V-42M0 34L22-34M0 34L38-14')}</g>`;
const finds = lying(`<g transform="translate(110 112)">${shadow(star(8, 10, 5, 92, 40, .2))}${cut('#d9512f', star(0, 0, 5, 92, 40, .2))}${cut('#ee7a4f', star(0, 0, 5, 74, 28, .2))}${cut('#ffc9a0', repeat(20, i => { const a = .2 + ((i % 5) * Math.PI) / 2.5, r = 14 + (i / 5 | 0) * 15; return disc(+n1(Math.sin(a) * r), +n1(-Math.cos(a) * r), 3.500 - (i / 5 | 0) * .5); }))}</g>`.replaceAll('3.500', '3.5') + shell(246, 74, .92, 18, '#fbe3c4', '#d99a78') + shell(232, 176, .62, -24, '#f0b7a0', '#c4705a') + shell(296, 154, .42, 40, '#fff4de', '#d8b48a'));

/* ---------- Gomoku: a pagoda under the great mountain ---------- */
const dawn = { sky: '#c9dac6', low: '#e6e6c8', mist: '#f4efd6', sun: '#db4630', mount: '#5d7f8c', slope: '#456672', snow: '#fdf7e6', hill: '#7f9f8e', wood: '#3f6a60', red: '#cf4329', shade: '#8e2a20', roof: '#24403f', wall: '#f6e5c0', ink: '#1c302c', water: '#9fc2b8' };
const pagoda = (x: number, y: number, k: number, tiers: number) => at(x, y, k, repeat(tiers, i => { const w = 58 - i * 7, up = -i * 34; return cut(dawn.wall, `M${-w * .56} ${up}v-24h${w * 1.12}v24Z`) + cut('#d9bd8c', `M${n1(w * .2)} ${up}v-24h${n1(w * .36)}v24Z`) + cut(dawn.red, `M${n1(-w * .56)} ${up}v-24h4v24ZM${n1(-w * .2)} ${up}v-24h4v24ZM${n1(w * .16)} ${up}v-24h4v24ZM${n1(w * .56 - 4)} ${up}v-24h4v24ZM${n1(-w * .7)} ${up - 2}h${n1(w * 1.4)}v4h${n1(-w * 1.4)}Z`); }) +
  repeat(tiers, i => { const w = 58 - i * 7, up = -i * 34 - 22; return cut(dawn.shade, `M${-w * .8} ${up}H${w * .8}v5H${-w * .8}Z`) + cut(dawn.roof, `M${-w - 6} ${up - 5}Q${n1(-w * .56)} ${up - 4} ${n1(-w * .42)} ${up - 16}H${n1(w * .42)}Q${n1(w * .56)} ${up - 4} ${w + 6} ${up - 5}Q${w - 4} ${up + 3} ${w - 12} ${up + 2}H${12 - w}Q${4 - w} ${up + 3} ${-w - 6} ${up - 5}Z`) + line('#4d7370', 1.5, `M${n1(-w * .3)} ${up - 13}L${n1(-w * .5)} ${up - 3}M0 ${up - 13}v10M${n1(w * .3)} ${up - 13}L${n1(w * .5)} ${up - 3}`); }) +
  line(dawn.shade, 4, `M0 ${-tiers * 34 - 2}v-34`) + cut(dawn.shade, `M-7 ${-tiers * 34 - 12}h14v3h-14ZM-6 ${-tiers * 34 - 19}h12v3h-12ZM-5 ${-tiers * 34 - 26}h10v3h-10Z`) + cut('#9b8a68', 'M-44 0H44L50 8H-50Z'));
const torii = (x: number, y: number, k: number) => at(x, y, k, cut(dawn.red, 'M-48 0L-41-92H-29L-34 0ZM48 0L41-92H29L34 0Z') + cut(dawn.shade, 'M-34 0L-29-92H-33L-39 0ZM48 0L41-92H37L42 0Z') + cut(dawn.red, 'M-60-76H60V-66H-60ZM-7-94H7V-74H-7Z') + cut(dawn.red, 'M-74-108Q0-94 74-108L70-92Q0-84-70-92Z') + cut(dawn.roof, 'M-80-118Q0-100 80-118L76-106Q0-92-76-106Z') + cut(dawn.ink, 'M-50 0H-32V6H-50ZM32 0H50V6H32Z'));
/** A clipped pine: flat clouds of needles on a leaning trunk. */
const pine = (x: number, y: number, k: number, flip = 1) => at(x, y, k, line('#4a2f22', 9, 'M0 0Q18-30-2-54T10-112') + line('#4a2f22', 5, 'M8-30Q34-40 48-52M-2-56Q-28-62-44-78M4-86Q24-92 36-104') +
  repeat(5, i => { const [u, v, w] = [[54, -52, 34], [-46, -78, 38], [38, -104, 30], [6, -126, 34], [-12, -100, 24]][i]!; return cut(dawn.ink, `M${u! - w!} ${v}Q${u! - w!} ${v! - 14} ${n1(u! - w! * .5)} ${v! - 13} ${u} ${v! - 27} ${n1(u! + w! * .5)} ${v! - 13} ${u! + w!} ${v! - 14} ${u! + w!} ${v}Q${u} ${v! + 9} ${u! - w!} ${v}Z`) + line('#4b7565', 2.5, `M${n1(u! - w! * .7)} ${v! - 7}q${n1(w! * .24)}-6 ${n1(w! * .5)}-3M${n1(u! - w! * .1)} ${v! - 13}q${n1(w! * .24)}-6 ${n1(w! * .5)} 1`); }), flip);
const crane = (x: number, y: number, k: number, flip = 1) => at(x, y, k, cut(dawn.snow, 'M-40 4Q-18-2-4 0-16-30-46-42-10-40 12-6 26-38 58-46 34-26 24 2 40 0 62-8L64-5Q42 6 20 9-4 14-40 4Z') + cut(dawn.ink, 'M-46-42Q-30-40-18-31L-30-29ZM58-46Q46-40 38-30L48-32Z') + line(dawn.ink, 2, 'M-40 4L-62 8M-40 6L-60 13') + dot(63, -7, 3, dawn.sun) + line(dawn.ink, 2, 'M66-7L77-5'), flip);
const mist = (x: number, y: number, w: number) => cut(dawn.mist, `M${x} ${y}q-9 0-9-6t9-6h${n1(w * .3)}q-8 0-8-6t8-6h${n1(w * .5)}q8 0 8 6t-8 6h${n1(w * .2)}q9 0 9 6t-9 6Z`);
const pilgrimage = `<rect width="1600" height="500" fill="${dawn.sky}"/>
  ${cut('#d7e0c7', 'M0 180h520q14 0 14 12t-14 12h-90q-14 0-14 12t14 12h400q-14 0-14 12t14 12h770v260H0Z')}${cut(dawn.low, 'M0 312h180q-12 0-12 12t12 12h460q12 0 12-12t-12-12h960v188H0Z')}
  ${dot(1090, 350, 60, dawn.sun)}${cut(dawn.mount, 'M330 440Q560 372 690 246q8-10 20-8l26-6 34 2 30 4q12-2 20 10 120 122 420 192Z')}${cut(dawn.slope, 'M820 248Q940 370 1240 440H930Q860 330 800 238q12-2 20 10Z')}
  ${cut(dawn.snow, 'M690 246q8-10 20-8l26-6 34 2 30 4q12-2 20 10 30 32 66 62l-22-6 4 22-30-28-8 34-24-40-20 46-20-44-26 38-8-34-30 26 4-24-24 8q26-28 48-62Z')}${cut('#c9d3c6', 'M820 248q30 32 66 62l-22-6 4 22-30-28-8 34-14-60-16-34q12-2 20 10Z')}
  ${cut(dawn.hill, 'M0 420q120-46 260-14 100-30 220 8 160 24 330 18 180 4 330-22 120-24 220-2 130-30 240 4v60H0Z')}${mist(560, 420, 300)}${mist(1010, 408, 210)}${mist(150, 398, 220)}${mist(1330, 392, 200)}
  ${grove(300, 446, [40, 56, 34, 48, 62, 38], dawn.wood, 18)}${grove(600, 446, [30, 42, 26, 36], dawn.wood, 16)}${grove(1210, 446, [44, 60, 40, 66, 48], dawn.wood, 18)}
  ${cut(dawn.water, 'M0 440H1600V500H0Z')}${glints(20, 446, 1540, 26, 26, '#d9e6cf')}${cut(dawn.wood, 'M330 482q110-34 250-22 70 6 110 22ZM1300 482q90-30 200-24 60 4 100 14v14ZM0 482V452q90-4 200 30Z')}
  ${pagoda(590, 458, .9, 4)}${pine(484, 472, .84)}${torii(1010, 470, .96)}${pine(1130, 480, .84, -1)}
  ${pagoda(1420, 464, 1, 3)}${pine(1540, 482, 1.16, -1)}${pine(1300, 482, .74)}${torii(86, 480, .9)}${pine(214, 482, 1)}
  ${crane(850, 372, .72)}${crane(926, 350, .5)}${crane(752, 398, .42)}${crane(1300, 330, .6, -1)}${crane(300, 340, .6)}
  ${cut(dawn.ink, 'M0 484q260-10 560-1t520 1 520-3v20H0Z')}`;
/** Five stones, set like plum petals. */
const five = '<circle cy="-52" r="32"/><circle cx="50" cy="-16" r="32"/><circle cx="31" cy="42" r="32"/><circle cx="-31" cy="42" r="32"/><circle cx="-50" cy="-16" r="32"/><circle r="13"/>';
/** Straw mats with cloth borders. */
const tatami = tile(320, 160, `<path stroke="#10170a" stroke-opacity=".2" stroke-width="1" d="${repeat(19, i => `M0 ${i * 8 + 8}h320`)}"/><path stroke="#f4f0c0" stroke-opacity=".08" stroke-width="1" d="${repeat(19, i => `M0 ${i * 8 + 10}h320`)}"/><path stroke="#1d2413" stroke-opacity=".75" stroke-width="9" d="M0 0h320M0 160h320"/><path stroke="#c9b26a" stroke-opacity=".26" stroke-width="1.500" stroke-dasharray="6 6" d="M0 0h320M0 160h320"/><path stroke="#10170a" stroke-opacity=".5" stroke-width="2" d="M160 5v150"/>`).replaceAll('1.500', '1.5');
/** The two bowls of stones, lids off. */
const bowl = (x: number, y: number, r: number, wood: string[], stone: string[]) => shadow(disc(x + 8, y + 12, r)) + cut(wood[0]!, disc(x, y, r)) + cut(wood[1]!, disc(x, y - 2, r - 5)) + cut(wood[2]!, disc(x, y, r - 13)) +
  repeat(15, i => { const a = i * 2.4, d = Math.sqrt(i + .4) * r * .175, u = +n1(x + Math.cos(a) * d), v = +n1(y + Math.sin(a) * d); return cut(stone[0]!, disc(u, v + 2, 13)) + cut(stone[1]!, disc(u, v, 13)) + cut(stone[2]!, `M${n1(u - 8)} ${n1(v - 2)}q2-7 9-7-6 3-7 8Z`); });
const bowls = lying(bowl(94, 120, 82, ['#5a2f1c', '#9a5a30', '#3a1d12'], ['#0a1110', '#212c2b', '#6f8280']) + bowl(244, 96, 70, ['#5a2f1c', '#9a5a30', '#3a1d12'], ['#b9ad94', '#fbf4e2', '#ffffff']));

/* ---------- Nine Men's Morris: mills among the tulips, in delft blue ---------- */
const delft = { sky: '#dce8ea', cloud: '#fbf8ee', pale: '#b9cfda', mid: '#7fa3bf', blue: '#3d6a96', dark: '#1f4470', ink: '#142f4f', red: '#d8432e', gold: '#f4b53a', pink: '#ee8d86', leaf: '#4f7f6b', cream: '#fff4d9' };
const mill = (x: number, y: number, k: number, turn: number, far = false) => { const [body, shade, cap, sail] = far ? [delft.mid, delft.mid, delft.blue, delft.blue] : [delft.cream, delft.pale, delft.dark, delft.ink]; return at(x, y, k, cut(body!, 'M-27 0L-16-98H16L27 0Z') + (far ? '' : cut(shade!, 'M4 0V-98H16L27 0Z') + cut(delft.blue, 'M-24-26L-20-62H20L24-26Z') + line(delft.cream, 2, 'M-23-34H23M-22-44H22M-21-54H21M-12-26V-62M0-26V-62M12-26V-62') + cut(delft.dark, 'M-8 0V-20q8-9 16 0V0ZM-4-76h8v11h-8Z') + cut(delft.dark, 'M-36-28H36V-23H-36Z') + line(delft.dark, 2, 'M-34-28V-38H34V-28M-17-28V-38M0-28V-38M17-28V-38')) +
  cut(cap!, 'M-20-96Q-20-124 2-126 20-122 20-96Z') + `<g transform="translate(0 -108) rotate(${turn})">${repeat(4, i => `<g transform="rotate(${i * 90})">${cut(far ? delft.pale : delft.cream, 'M2-14H20V-80H2Z')}<path d="${far ? 'M0 0V-82M2-14H20V-80H2M11-14V-80M2-36H20M2-58H20' : 'M0 0V-82M2-14H20V-80H2M11-14V-80M2-27H20M2-40H20M2-53H20M2-66H20'}"/></g>`).replace(/^/, `<g fill="none" stroke="${sail}" stroke-width="${far ? 2 : 2.5}">`)}</g>${dot(0, 0, 6, far ? sail! : delft.red)}</g>`); };
/** A clump of tulips from (x, y): stems and leaves in one cut, the cups by colour. */
const tulips = (x: number, y: number, n: number, tall: number, first: number) => {
  const h = (i: number) => tall + (i * 11) % 16, u = (i: number) => x + i * 17;
  return line(delft.leaf, 3.5, repeat(n, i => `M${u(i)} ${y}v${-h(i)}`)) + cut(delft.leaf, repeat(n, i => `M${u(i)} ${y}q-16-11-14-24 12 7 14 18 2-10 15-20-1 15-15 26Z`)) +
    [delft.red, delft.gold, delft.pink].map((ink, k) => { const mine = Array.from({ length: n }, (_, i) => i).filter(i => (i + first) % 3 === k); return cut(ink, mine.map(i => `M${u(i)} ${y - h(i) + 5}q-14-2-13-17 0-9 2-14l6 7 5-10 5 10 6-7q2 5 2 14 1 15-13 17Z`).join('')) + cut(['#f2805e', '#fbd879', '#f9c0b4'][k]!, mine.map(i => `M${u(i) - 1} ${y - h(i) + 2}q-7-6-7-15l3-8 5 7Z`).join('')); }).join('');
};
const beds = [delft.red, delft.gold, delft.pink, delft.cream, '#b72f3d', '#f7cf6a'];
const polder = `<rect width="1600" height="500" fill="${delft.sky}"/>
  ${cut('#eaf0ea', 'M0 336q400-40 820-16t780-10v190H0Z')}
  ${cloud(420, 330, 300, delft.cloud)}${cloud(760, 268, 330, delft.cloud)}${cloud(120, 250, 260, delft.cloud)}${cloud(1180, 318, 320, delft.cloud)}${cloud(-60, 352, 200, delft.cloud)}${cloud(980, 356, 170, '#f1f1e8')}${line(delft.pale, 4, 'M450 338H690M810 276H1050M150 258H350M1210 326H1470M1000 364H1130')}
  ${cut(delft.pale, 'M0 406q120-10 240-6t260 0 300 2 300-4 260 2 240-2v30H0Z')}${cut(delft.mid, 'M0 414q70-12 150-4 80-16 190-2 120-10 240 0 110-14 230 2 130-12 260 0 120-14 250-2 140-10 280 2v28H0Z')}
  ${mill(728, 422, .48, 20, true)}${mill(888, 422, .42, 38, true)}${mill(320, 422, .5, 8, true)}${mill(1250, 422, .48, 30, true)}${cut(delft.blue, 'M804 424V392h14v32Zm-1-32 8-30 8 30ZM818 424v-16l12-9 12 9v16Z')}
  ${rows(800, 426, 500, .26, -1000, 75, 48, beds)}
  ${cut('#8fb9cd', 'M776 426h48l70 74H706Z')}${cut('#d3e6ea', 'M788 440h24l3 5h-34Zm-6 14h44l4 6h-54Zm-10 16h48l5 6h-60Z')}${line(delft.leaf, 5, 'M776 426L706 500M824 426L894 500')}
  ${mill(600, 466, 1, 16)}${mill(1000, 466, 1, 32)}${mill(1416, 478, 1.16, 12)}${mill(120, 476, 1.02, 36)}
  ${at(1300, 478, 1, cut(delft.cream, 'M-34 0V-32H34V0Z') + cut(delft.dark, 'M-40-30L-28-58H28L40-30Z') + cut(delft.blue, 'M-8 0V-22H8V0ZM-26-12V-24H-14V-12ZM14-12V-24H26V-12Z'))}
  ${tulips(388, 494, 10, 34, 0)}${tulips(1060, 490, 12, 34, 1)}${tulips(8, 494, 4, 40, 0)}${tulips(1504, 494, 6, 38, 2)}
  ${cut(delft.ink, 'M0 487q400-8 800-1t800-2v18H0Z')}`;
const sails = `<g transform="rotate(20)">${repeat(4, i => `<path transform="rotate(${i * 90})" d="M-3 0V-96H3V-94H30V-24H3V0ZM8-88V-74H25V-88ZM8-68V-54H25V-68ZM8-48V-30H25V-48Z" fill-rule="evenodd"/>`)}<circle r="11"/></g>`;
/** Worn flagstones with moss in the joints. */
const flags = tile(300, 220, '<path stroke="#171310" stroke-opacity=".42" stroke-width="3" d="M0 1h300M0 74h130M130 1v146M130 112h170M0 147h130M214 1v111M60 74v73M74 147v73M210 112v108M130 147v73"/><path stroke="#fff3dc" stroke-opacity=".09" stroke-width="2" d="M2 5h126M133 5h78M217 5h81M3 78h54M63 78h64M133 116h75M213 116h85M3 151h68M77 151h51"/><path stroke="#9db77a" stroke-opacity=".34" stroke-width="3" stroke-linecap="round" d="M126 60l4 14-10 1M212 100l3 12 12 1M60 140l-1 7-12 1M208 204l2 14M130 172v16M70 1h22"/><path fill="#fff3dc" fill-opacity=".05" d="M132 3h80v107h-80ZM2 76h56v69H2ZM76 149h52v69H76Z"/><path fill="#0f0b08" fill-opacity=".1" d="M212 114h86v104h-86ZM2 3h126v69H2Z"/>');
/** A pair of clogs left on the step, and a tulip. */
const clog = (x: number, y: number, turn: number, flip: number) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${flip} 1)">${shadow('M10 96Q-34 92-34 48-32 18-38-22-38-66 0-92 40-74 46-26 44 10 44 48 46 92 10 96Z')}${cut('#c98724', 'M0 90Q-40 88-40 46-36 14-42-28-42-72-6-100 34-80 40-30 36 10 38 46 40 88 0 90Z')}${cut('#f0b13e', 'M-2 86Q-36 84-35 44-31 14-37-28-36-68-6-94 24-74 30-30 28 10 31 44 32 84-2 86Z')}${cut('#3b2412', 'M-2 76Q-27 74-26 44-24 18-28-4-14-18 0-18 14-18 23-4 20 18 23 44 23 74-2 76Z')}${cut('#6b4220', 'M-2 76Q-27 74-26 44-10 62 6 60 18 56 23 40 25 74-2 76Z')}${cut('#d8432e', 'M-6-72q-13 8-10 22 5-6 8-6 0 6 4 10 4-4 4-10 4 0 8 6 2-14-14-22Z')}${cut('#1f4470', 'M-24-30q8-8 20-8t18 8l-3 5q-7-7-15-7t-17 7Z')}</g>`;
const clogs = lying(clog(78, 112, -12, 1) + clog(172, 116, 8, -1) + `<g transform="translate(250 190) rotate(14)">${shadow('M8 6q-3-60 0-110h6q-2 60 0 110Z')}${line('#5f9a6c', 6, 'M0 0q-4-56 0-108')}${cut('#5f9a6c', 'M-2-14Q-38-46-30-92-10-60 2-26 20-46 26-76 34-34 2-8Z')}${cut('#c5362a', 'M0-100q-28-4-26-36 0-20 6-30l10 14 10-22 10 22 10-14q6 12 6 30 0 32-26 36Z')}${cut('#ee6f55', 'M-4-106q-14-10-14-28l5-16 11 14q-4 14-2 30Z')}</g>`);

/* ---------- Backgammon: the caravan comes in at sunset ---------- */
const silk = { sky: '#f3903f', low: '#fabb68', sun: '#ffeab8', far: '#d9713a', dune: '#c1562c', near: '#93372a', wall: '#f8dfae', shade: '#d9a468', dome: '#1f97a0', deep: '#12626f', gold: '#ffcf6d', ink: '#3b161c', palm: '#17474a' };
const dome = (x: number, y: number, w: number, h: number) => cut(silk.dome, `M${x - w} ${y}Q${n1(x - w * 1.28)} ${n1(y - h * .5)} ${n1(x - w * .3)} ${n1(y - h * .82)} ${x} ${y - h * .92} ${x} ${y - h - 6}Q${x} ${n1(y - h * .92)} ${n1(x + w * .3)} ${n1(y - h * .82)} ${n1(x + w * 1.28)} ${n1(y - h * .5)} ${x + w} ${y}Z`) + cut(silk.deep, `M${x + w * .34} ${y}Q${n1(x + w * .7)} ${n1(y - h * .5)} ${n1(x + 1)} ${n1(y - h * .9)}q${n1(w * 1.2)} ${n1(h * .2)} ${n1(w - 1)} ${n1(h * .9)}Z`) + line('#8fdcd2', 2, `M${n1(x - w * .7)} ${y - 5}Q${n1(x - w * .8)} ${n1(y - h * .5)} ${n1(x - w * .2)} ${n1(y - h * .74)}`) + line(silk.gold, 2.5, `M${x} ${y - h - 4}v-12`) + dot(x, y - h - 18, 3, silk.gold);
const minaret = (x: number, y: number, h: number) => cut(silk.wall, `M${x - 8} ${y}l2 ${-h}h12l2 ${h}Z`) + cut(silk.shade, `M${x + 1} ${y}v${-h}h5l2 ${h}Z`) + cut(silk.dome, `M${x - 10} ${n1(y - h * .66)}h20v5h-20ZM${x - 9} ${y - h + 6}h18v5h-18Z`) + cut(silk.dome, `M${x - 7} ${y - h}q-3-10 7-20 10 10 7 20Z`);
const arch = (x: number, y: number, w: number, h: number) => `M${x - w} ${y}V${n1(y - h * .6)}Q${x - w} ${n1(y - h * .84)} ${x} ${y - h} ${x + w} ${n1(y - h * .84)} ${x + w} ${n1(y - h * .6)}V${y}Z`;
const palace = (x: number, y: number, k: number) => at(x, y, k, dome(-46, -46, 17, 30) + dome(46, -46, 17, 30) + cut(silk.wall, 'M-74 0V-50H74V0Z') + cut(silk.shade, 'M34 0V-50H74V0Z') + cut(silk.wall, 'M-24 0V-74H24V0Z') + dome(0, -72, 25, 46) + cut(silk.dome, 'M-24-78H24V-70H-24ZM-74-54H-24V-47H-74ZM24-54H74V-47H24Z') + cut(silk.deep, arch(0, 0, 14, 56)) + cut(silk.ink, arch(0, 0, 9, 44) + arch(-49, 0, 7, 28) + arch(-34, 0, 5, 24) + arch(-64, 0, 5, 24) + arch(49, 0, 7, 28) + arch(34, 0, 5, 24) + arch(64, 0, 5, 24)) + minaret(-88, 0, 118) + minaret(88, 0, 118));
const palm = (x: number, y: number, h: number, lean: number) => line('#5c2a1c', 7, `M${x} ${y}q${n1(lean * .1)} ${n1(-h * .6)} ${lean} ${-h}`) + at(x + lean, y - h, h / 100, cut(silk.palm, 'M0 0Q-30-34-66-8-46-10-40-4-28-10-20-2-8-6 0 0ZM0 0Q-20-52-60-48-42-40-42-32-26-34-22-22-8-18 0 0ZM0 0Q0-50 34-62 26-46 32-38 18-32 20-20 6-14 0 0ZM0 0Q34-36 68-8 50-12 42-5 32-12 22-3 10-7 0 0ZM0 0Q-40-8-52 28-40 16-32 20-26 8-16 12-10 2 0 0ZM0 0Q42-6 52 30 40 18 32 21 28 9 17 13 10 3 0 0Z') + dot(-5, 5, 5, silk.dune) + dot(5, 6, 5, silk.dune));
const camp = (x: number, y: number, k: number, ink: string) => at(x, y, k, cut(silk.wall, 'M-52 0L-40-34 0-58 40-34 52 0Z') + cut(ink, 'M-42 0L-32-39-22-45-28 0ZM-14 0L-10-52 0-58 10-52 14 0ZM42 0L32-39 22-45 28 0Z') + cut(silk.ink, 'M-11 0Q-6-24 0-38 6-24 11 0Z') + line(silk.ink, 2.5, 'M0-56V-72') + cut(silk.gold, 'M1-72l18 5-18 6Z'));
const camel = (x: number, y: number, k: number, blanket: string, flip = 1) => at(x, y, k, cut(silk.ink, 'M-58-58Q-52-72-36-70-30-94-18-92-6-88 0-72 8-94 20-92 30-86 34-66 48-58 56-74 56-94 68-96 86-98 90-88 86-82 76-82 72-78 72-68 70-46 48-38L45-34 48 0H40L34-34Q8-28-28-36L-30 0H-38L-40-34-48-38-50 0H-58L-56-40Q-64-46-58-58Z') + cut(blanket, 'M-20-76Q-8-70 4-76L16-74 20-46H-22Z') + cut(silk.gold, 'M-22-48H20L21-42H-23Z') + line(silk.gold, 2, 'M66-90L56-62'), flip);
const oasis = `<rect width="1600" height="500" fill="${silk.sky}"/>
  ${cut(silk.low, 'M0 256q360-60 800-26t800-14v284H0Z')}${dot(800, 344, 128, '#fccb80')}${dot(800, 344, 94, silk.sun)}
  ${cut('#f8a654', 'M130 210h210q12 0 12 9t-12 9H130q-12 0-12-9t12-9Zm60 26h220q10 0 10 7t-10 7H190q-10 0-10-7t10-7ZM1120 236h240q12 0 12 9t-12 9h-240q-12 0-12-9t12-9Zm-70 26h170q10 0 10 7t-10 7h-170q-10 0-10-7t10-7Z')}
  ${cut(silk.far, 'M0 402q140-60 330-20 180-54 420 14 120-40 300-10 160-50 330 0 130-34 220-14v128H0Z')}
  ${palace(596, 448, .9)}${palace(1012, 448, .9)}${palace(1410, 456, 1.12)}${camp(96, 456, 1.1, '#cf402b')}${camp(178, 460, .86, silk.dome)}
  ${cut(silk.dune, 'M0 446q130-14 280 6 180-18 360-4t310-4 280 6 370-8v58H0Z')}${line('#e27d42', 3, 'M660 462q70-8 140-5t130 2M20 452q100-10 200 4M1210 454q90-8 190-2')}
  ${camel(732, 450, .5, '#e0452e')}${camel(800, 449, .5, silk.dome)}${camel(868, 450, .5, '#e0452e')}
  ${cut(silk.near, 'M0 476q200-24 430-8 300 16 560-2 260-14 610 6v28H0Z')}
  ${palm(486, 480, 116, -14)}${palm(520, 484, 78, 10)}${palm(1112, 480, 116, 14)}${palm(1080, 484, 78, -8)}${palm(380, 486, 96, -10)}${palm(1216, 486, 98, 12)}${palm(1560, 484, 122, -12)}${palm(1520, 486, 84, 10)}${palm(22, 484, 120, 14)}${palm(232, 486, 92, 12)}
  ${camel(1296, 480, .8, '#e0452e', -1)}
  ${cut(silk.ink, 'M0 485q300-10 640-1t520 0 440-2v20H0Z')}`;
const khatam = `<path d="${star(0, 0, 8, 96, 73.5)}${star(0, 0, 8, 80, 61)}" fill-rule="evenodd"/><path d="${star(0, 0, 8, 54, 32, .39)}"/>`;
/** Glazed star and cross tiles. */
const tiles = tile(150, 150, `<path stroke="#04232c" stroke-opacity=".5" stroke-width="5" d="${star(75, 75, 8, 75, 57.4)}"/><path stroke="#bdf0e6" stroke-opacity=".17" stroke-width="2" d="${star(75, 75, 8, 69, 52.8)}"/><path fill="#ffd27a" fill-opacity=".15" d="${star(75, 75, 8, 24, 13, .39)}"/><path fill="#03202a" fill-opacity=".16" d="M0 0H52L58 34 34 58 0 52ZM150 0H98L92 34 116 58 150 52ZM0 150H52L58 116 34 92 0 98ZM150 150H98L92 116 116 92 150 98Z"/><path fill="#ffd27a" fill-opacity=".13" d="M0-14L14 0 0 14-14 0ZM150-14L164 0 150 14 136 0ZM0 136L14 150 0 164-14 150ZM150 136L164 150 150 164 136 150Z"/>`);
/** Tea on a brass tray, with sugar, and a dish of dates. */
const glass = (x: number, y: number) => shadow(disc(x + 5, y + 7, 31)) + cut('#f6ead0', disc(x, y, 31)) + cut('#d9b46a', star(x, y, 16, 27, 24)) + cut('#fbf3de', disc(x, y, 21)) + cut('#7a2410', disc(x, y, 17)) + cut('#c2541e', disc(x, y, 14)) + cut('#f09a4a', `M${x - 9} ${y - 2}q2-8 11-8-7 3-8 9Z`);
const tea = lying(shadow(disc(126, 122, 100)) + cut('#8a5a1e', disc(118, 110, 100)) + cut('#d9a748', disc(118, 108, 98)) + cut('#b9842f', disc(118, 110, 84)) + cut('#dcae52', disc(118, 109, 81)) + `<path fill="#a8752a" fill-rule="evenodd" d="${star(118, 109, 8, 76, 58)}${star(118, 109, 8, 70, 53)}${star(118, 109, 8, 26, 14)}"/>` + glass(82, 76) + glass(160, 134) +
  cut('#fffaf0', 'M146 62l18-6 6 17-18 6ZM80 146l17 7-7 17-17-7Z') + cut('#dcc9a6', 'M152 79l18-6 1 6-17 6ZM73 163l17 7-1 6-17-7Z') + shadow(disc(270, 158, 40)) + cut('#f6ead0', disc(265, 151, 40)) + cut('#1f97a0', star(265, 151, 18, 37, 33)) + cut('#fbf3de', disc(265, 151, 30)) + repeat(5, i => `<g transform="translate(265 151) rotate(${i * 72 + 20})">${cut('#4a2114', 'M-7-10Q-8-25 0-27 8-25 7-10 5-3 0-3-5-3-7-10Z')}${line('#a5613a', 2, 'M-2-22q-3 5-2 10')}</g>`));

/* ---------- Fleet Hunt: five ships in the fog ---------- */
const fog = { sky: '#bcd2cf', low: '#d9e3d4', sun: '#f6f2da', far: '#a3bdbc', mid: '#7d9fa3', steel: '#4b737c', hull: '#23464f', dark: '#132c35', red: '#d94f30', cream: '#fbf0d2', gold: '#f5b944', sea: '#6d979c', deep: '#35626b' };
/** Bow to the right. One ink for a ship lost in fog, four for one near enough to see. */
const ship = (x: number, y: number, k: number, ink: string[], flip = 1) => { const [hull, deck, trim, light] = ink; return at(x, y, k, line(deck!, 3, 'M6-60V-116M-7-104H19M-3-92H15M-62-42V-74M6-114L-62-72M6-114L104-30') + cut(deck!, 'M-26-30V-52H-16V-66H34V-52H46V-30ZM-6-66V-80H24V-66ZM-94-30V-44H-52V-30ZM62-30V-42H84V-30Z') + cut(light!, 'M-4-77H22V-71H-4ZM-14-62H32V-57H-14Z') + line(deck!, 4, 'M82-39L110-46M-92-41L-118-48') +
  cut(trim!, 'M-50-30L-46-66H-30L-32-30Z') + cut(hull!, 'M-47-66l1-9h17l0 9Z') + cut(hull!, 'M-138-32H112L144-40Q136-14 122 4H-126Z') + cut(trim!, 'M-128-4H126L121 4H-126Z') + line(light!, 2, 'M-128-26H106') + cut(light!, 'M88-22h5v5h-5Zm-14 0h5v5h-5Zm-14 0h5v5h-5Z'), flip); };
const lost = (ink: string) => [ink, ink, ink, ink];
const plume = (x: number, y: number, k: number, ink: string, flip = 1) => at(x, y, k, cut(ink, 'M0 0Q-4-16-22-16-26-32-46-28-58-46-82-36-108-46-120-30-150-34-156-20-130-24-116-14-96-22-80-12-62-20-46-8-28-14-14 0Z'), flip);
const buoy = (x: number, y: number, k: number) => at(x, y, k, cut(fog.red, 'M-15 0L-9-34H9L15 0Z') + cut(fog.cream, 'M-13-10L-11-22H11L13-10Z') + line(fog.dark, 2.5, 'M-6-34L0-52 6-34') + dot(0, -55, 5, fog.gold) + cut(fog.dark, 'M-20 0H20L14 7H-14Z'));
const gull = (x: number, y: number, k: number) => at(x, y, k, cut(fog.cream, 'M-34-8Q-14-14 0 0 14-16 36-12 16-6 6 8L-6 8Q-14-4-34-8Z') + cut(fog.dark, 'M-34-8L-22-10-20-6ZM36-12L24-13 20-8Z'));
const wake = (x: number, y: number, w: number) => cut(fog.cream, `M${x} ${y}q${n1(w * .2)}-9 ${n1(w * .4)}-3t${n1(w * .6)}-1l-${n1(w * .1)} 6h${n1(-w * .8)}Z`);
const bank = (y: number, ink: string) => cut(ink, `M0 ${y}q70-16 150-6t160-4 150 6 170-6 160 6 170-8 150 8 170-6 160 4 160-2v60H0Z`);
const squadron = `<rect width="1600" height="500" fill="${fog.sky}"/>
  ${cut(fog.low, 'M0 250q300-40 700-14t900-20v284H0Z')}${dot(800, 336, 116, '#e6ead8')}${dot(800, 336, 82, fog.sun)}
  ${cut('#cbdbd3', 'M120 268h300q14 0 14 11t-14 11H120q-14 0-14-11t14-11Zm-60 32h230q12 0 12 9t-12 9H60q-12 0-12-9t12-9ZM1080 250h340q14 0 14 11t-14 11h-340q-14 0-14-11t14-11Zm120 32h250q12 0 12 9t-12 9h-250q-12 0-12-9t12-9Z')}
  ${cut(fog.far, 'M0 400q60-60 130-54l50-26 90 30 70 50ZM1600 400q-60-70-140-64l-40-22-70 26-90 60Z')}${ship(800, 404, .5, lost(fog.far))}${plume(782, 366, .5, '#c3d2ca')}${bank(404, '#cfdcd3')}
  ${cut(fog.sea, 'M0 412H1600V500H0Z')}${ship(706, 424, .5, lost(fog.mid))}${plume(686, 388, .5, fog.far)}${ship(900, 422, .46, lost(fog.mid), -1)}${ship(330, 428, .66, lost(fog.mid))}${ship(1236, 426, .62, lost(fog.mid), -1)}
  ${bank(432, '#a9c3c1')}${cut(fog.sea, 'M0 446q100-8 200 0t200 0 200 0 200 0 200 0 200 0 200 0 200 0v54H0Z')}${glints(20, 448, 1540, 18, 26, '#b9d3cd')}
  ${ship(586, 462, .8, [fog.hull, fog.steel, fog.red, fog.cream])}${plume(555, 405, .8, '#e9ecdd')}${wake(490, 468, 200)}
  ${ship(1010, 463, .78, [fog.steel, fog.mid, fog.gold, fog.cream], -1)}${plume(1041, 408, .78, '#e9ecdd', -1)}${wake(910, 469, 200)}
  ${ship(1420, 468, 1.06, [fog.hull, fog.steel, fog.red, fog.cream], -1)}${plume(1462, 392, 1.05, '#e9ecdd', -1)}${wake(1280, 476, 270)}${ship(130, 468, .96, [fog.steel, fog.mid, fog.gold, fog.cream])}${wake(20, 475, 230)}
  ${cut(fog.deep, 'M0 474q50-9 100 0t100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0v26H0Z')}${buoy(752, 456, .6)}${buoy(420, 480, .9)}${buoy(1170, 482, .8)}${buoy(1232, 480, .9)}${buoy(290, 480, .9)}
  ${at(856, 454, .8, cut(fog.dark, 'M-3 0V-30Q-3-38 6-38H12V-30H4V0Z') + cut(fog.gold, 'M12-39h4v10h-4Z') + cut(fog.cream, 'M-20 1q18-9 42 0Z'))}
  ${gull(820, 388, .7)}${gull(870, 372, .5)}${gull(1290, 372, .6)}${gull(420, 372, .6)}
  ${cut(fog.dark, 'M0 486q50-7 100 0t100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0v16H0Z')}`;
const anchor = '<path d="M-9-52H-34V-66H-9V-70A19 19 0 1 1 9-70V-66H34V-52H9V66Q48 60 58 24L44 32 66-6 88 32 72 26Q60 84 0 92-60 84-72 26L-88 32-66-6-44 32-58 24Q-48 60-9 66ZM0-80A8 8 0 1 0 0-96 8 8 0 1 0 0-80Z" fill-rule="evenodd"/>';
/** Riveted deck plate. */
const plating = tile(260, 180, `<path stroke="#0b1418" stroke-opacity=".45" stroke-width="3" d="M0 1h260M0 91h260M90 1v90M220 91v90"/><path stroke="#dfeef0" stroke-opacity=".1" stroke-width="2" d="M0 5h260M0 95h260M94 5v84M224 95v84"/><g fill="#0b1418" fill-opacity=".4">${repeat(13, i => `<circle cx="${i * 20 + 11}" cy="15" r="3"/><circle cx="${i * 20 + 11}" cy="105" r="3"/>`)}</g><g fill="#eaf4f2" fill-opacity=".2">${repeat(13, i => `<circle cx="${i * 20 + 10}" cy="14" r="2"/><circle cx="${i * 20 + 10}" cy="104" r="2"/>`)}</g>`);
/** The navigator's compass. */
const compass = lying(shadow(disc(168, 122, 98)) + cut('#7d5420', disc(160, 110, 98)) + cut('#d9a64a', disc(160, 108, 96)) + cut('#8a5f26', disc(160, 109, 82)) + cut('#f7ebcd', disc(160, 109, 78)) + cut('#c9b78e', star(160, 109, 16, 74, 60)) + cut('#f7ebcd', disc(160, 109, 60)) + cut('#17404d', star(160, 109, 4, 56, 10, Math.PI / 4)) + cut('#2f6470', star(160, 109, 4, 70, 13)) + `<g transform="rotate(28 160 109)">${cut('#d94f30', 'M160 47L170 109H150Z')}${cut('#fffaf0', 'M160 171L150 109H170Z')}</g>` + cut('#d9a64a', disc(160, 109, 8)));

export const boards: Scenes = {
  chess: {
    sky: realm.sky, land: kingdom, cloth: '#173f45', lit: '#2f6d70', rim: '#6b4326', plate: '#0c2a30',
    weave: paving, mark: knight,
  },
  checkers: {
    sky: farm.sky, land: harvest, cloth: '#7a2a1c', lit: '#a04329', rim: '#5c3a1e', plate: '#3d1410',
    weave: pie + gingham, mark: crown,
  },
  four: {
    sky: fair.sky, land: fairground, cloth: '#7a430a', lit: '#9c5c10', rim: '#a32a22', plate: '#422405',
    weave: sweets + canvas, mark: quartet,
  },
  reversi: {
    sky: lake.sky, land: swanLake, cloth: '#4a2844', lit: '#774562', rim: '#5b3526', plate: '#2a142a',
    weave: lilies + ripples, mark: turned,
  },
  kalah: {
    sky: plain.sky, land: savannah, cloth: '#2c1a13', lit: '#553322', rim: '#8a4a24', plate: '#180d0a',
    weave: mudcloth, mark: tusker,
  },
  dots: {
    sky: breeze.sky, land: kites, cloth: '#2a5a2a', lit: '#47773a', rim: '#6b4a24', plate: '#163a20',
    weave: pencils + meadow, mark: kiteMark,
  },
  tictactoe: {
    sky: shore.sky, land: beach, cloth: '#77552a', lit: '#8e6a36', rim: '#1b7f88', plate: '#3f2814',
    weave: finds + ribbed, mark: marks,
  },
  gomoku: {
    sky: dawn.sky, land: pilgrimage, cloth: '#464c26', lit: '#696d3a', rim: '#8e2a20', plate: '#262b16',
    weave: bowls + tatami, mark: five,
  },
  morris: {
    sky: delft.sky, land: polder, cloth: '#4b443d', lit: '#6f6559', rim: '#5a3a24', plate: '#29231e',
    weave: clogs + flags, mark: sails,
  },
  backgammon: {
    sky: silk.sky, land: oasis, cloth: '#0d4a5c', lit: '#17728a', rim: '#7a3a1c', plate: '#08303d',
    weave: tea + tiles, mark: khatam,
  },
  fleet: {
    sky: fog.sky, land: squadron, cloth: '#2b3b45', lit: '#4a6470', rim: '#23464f', plate: '#16242c',
    weave: compass + plating, mark: anchor,
  },
};
