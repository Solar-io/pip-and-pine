// Places for the card tables. Each game owns one entry; see SCENERY.md.
import { bird, cloud, dot, felt, glints, grove, puff, rays, repeat, ridge, tile, type Scenes } from './kit';

/* ---------- Klondike: northern lights over the Yukon ---------- */
const north = { sky: '#0c2a38', far: '#2c6072', snow: '#d3ebe4', hill: '#134651', bank: '#0d3641', river: '#1d6f78', gold: '#ffcf6b', ink: '#071d25' };
/** A curtain of light: three depths on one slow hem, then the upright strokes of the gouge. */
const curtain = (from: number, to: number, base: number, sway: number, tall: number) => {
  const hem = (x: number) => base + sway * Math.sin(x / 152) + sway * .3 * Math.sin(x / 61);
  const rise = (x: number) => Math.sin((Math.PI * (x - from)) / (to - from)) ** .7 * tall * (.84 + .16 * Math.sin(x / 74));
  const fold = (share: number, ink: string) => {
    let top = '', foot = '';
    for (let x = from; x <= to; x += 24) {
      top += `L${x} ${Math.round(hem(x) - rise(x) * share)}`;
      foot = `L${x} ${Math.round(hem(x))}` + foot;
    }
    return `<path fill="${ink}" d="M${top.slice(1)}${foot}Z"/>`;
  };
  let cuts = '';
  for (let x = from + 40, i = 0; x < to - 40; x += 17 + (i * 7) % 19, i++) {
    const high = rise(x) + 1, long = high * (.38 + ((i * 5) % 7) * .07);
    cuts += `M${x} ${Math.round(hem(x) - high)}h${3 + (i % 3)}l-2 ${Math.round(long)}Z`;
  }
  return fold(1, '#1a6865') + fold(.6, '#2fa287') + fold(.26, '#93e6ab') + `<path fill="${north.sky}" d="${cuts}"/>`;
};
const cabin = `<g transform="translate(1068 466)">
  <path fill="${north.ink}" d="M-74 6V-46H74V6Z"/><path fill="#7a4a2a" d="M-68 4V-44H68V4Z"/>
  <path stroke="#4f2c18" stroke-width="3" d="M-68-32H68M-68-20H68M-68-8H68"/>
  <path fill="${north.ink}" d="M42-78H58V-52H42Z"/><path fill="${north.snow}" d="M-88-40-50-86H52L90-40Z"/><path fill="#8fc3c4" d="M-88-40l5-7H84l6 7ZM52-86l38 46H70L38-86Z"/>
  <path fill="${north.snow}" d="M39-83H61V-77H39Z"/><path fill="${north.gold}" d="M-52-32H-26V-10H-52ZM28-32H54V-10H28Z"/><path stroke="${north.ink}" stroke-width="2.5" d="M-39-32v22M-52-21h26M41-32v22M28-21h26"/>
  <path fill="${north.ink}" d="M-14 4V-32H14V4Z"/><path fill="#c4612f" d="M-10 4V-28H10V4Z"/>
  <path fill="#9fd9c6" opacity=".55" d="M46-84Q30-104 50-120T46-160Q72-138 62-118T56-84Z"/></g>`;
const diggings = `<g transform="translate(566 470)">
  <path fill="${north.ink}" d="M-104-46 78-6 76 4-106-36Z"/><path fill="#a86a38" d="M-104-56 78-16V-6L-104-46Z"/><path fill="${north.gold}" d="M-92-50 70-15V-11L-92-45Z"/>
  <path stroke="${north.ink}" stroke-width="7" d="M-90-40l-10 46M-90-40l12 46M-14-24l-9 30M-14-24l9 30"/>
  <path fill="#e9dcbc" d="M-196 10-150-66-104 10Z"/><path fill="#b9b292" d="M-150-66-104 10H-128Z"/><path fill="${north.ink}" d="M-158 10-150-34-138 10Z"/>
  <path stroke="${north.ink}" stroke-width="5" d="M104 6 128-52"/><path stroke="#d6e4da" stroke-width="6" stroke-linecap="round" fill="none" d="M108-48Q126-62 150-44"/></g>`;
const yukon = `<rect width="1600" height="500" fill="${north.sky}"/>
  <path fill="#103746" d="M0 210q400-60 800-20t800-30v340H0Z"/>
  ${repeat(40, i => dot((i * 617) % 1600, 10 + (i * i * 43) % 210, i % 6 ? 1.6 : 2.8, i % 4 ? '#bfe3da' : north.gold))}
  ${curtain(620, 1560, 214, 36, 150)}${curtain(70, 940, 262, 34, 176)}
  ${ridge([0, 356, 96, 290, 176, 338, 300, 236, 404, 330, 486, 288, 590, 356, 706, 262, 800, 344, 896, 300, 980, 352, 1106, 232, 1216, 336, 1300, 284, 1392, 346, 1504, 250, 1600, 330], 430, north.far, north.snow, 304)}
  <path fill="${north.hill}" d="M0 392q170-50 330-14t330 4 300 10 330-22 310 4v110H0Z"/>
  ${grove(8, 414, [40, 58, 48, 66, 44, 60, 52, 38, 46, 34, 28], north.bank, 24)}${grove(1290, 410, [30, 44, 38, 56, 48, 64, 50, 60, 44, 56, 48, 40, 50], north.bank, 25)}${grove(690, 408, [22, 34, 28, 40, 30, 36, 24], north.bank, 21)}
  <path fill="${north.river}" d="M640 408h250q-46 14-30 26 40 22 250 38 180 14 250 28H170q80-20 240-34 190-16 240-34 24-10-10-24Z"/>
  <path fill="#8ce0b4" d="M690 414h140l-24 5H704Zm-8 14h110l-20 5H688Zm-30 16h170l-34 5H664Zm-70 18h240l-46 6H604Zm-60 18h300l-60 6H548Z" opacity=".8"/>
  ${glints(420, 470, 620, 26, 9, north.gold)}
  <path fill="${north.bank}" d="M0 436q220-18 420 6 120 14 210 14-150 20-290 44H0Zm1600-10q-200-16-420 6-130 14-240 20 190 26 330 48h330Z"/>
  ${diggings}${cabin}
  ${grove(-10, 494, [168, 122, 190, 138, 164, 112, 132, 88], north.ink, 40)}${grove(1236, 494, [96, 140, 108, 168, 128, 184, 142, 196, 156, 178], north.ink, 40)}
  <path fill="${north.ink}" d="M0 472q180-6 380 10 280 14 540 6 340-14 680-20v32H0Z"/>`;
const pickaxe = `<path d="M-6-52h12L10 88Q0 96-10 88Z"/><path d="M-88-28Q-46-78 0-78T88-28Q44-54 0-54T-88-28Z"/><path d="M-60 52l10-16h22l10 16-14 18h-14ZM24 60l9-14h20l9 14-12 16H36Z"/>`;

/** Stands a drawing `by` units higher on plain ground, so the rail in front hides no one's feet.
    Worked-out coordinates come with a tail of digits nobody can see, so those are cut here. */
const raise = (by: number, ground: string, land: string) => `<g transform="translate(0 -${by})">${land.replace(/\d*\.\d{3,}/g, n => String(+(+n).toFixed(1)))}</g><path fill="${ground}" d="M0 ${499 - by}H1600V500H0Z"/>`;
const round = Math.round;

/* ---------- FreeCell: four hives in the lavender ---------- */
const comb = { sky: '#ffdf98', low: '#fff0c9', sun: '#fffaea', far: '#b9cf9f', hill: '#7fae85', field: '#4b8568', row: '#5e9a70', bloom: '#8a72ba', deep: '#67519a', petal: '#ffbe2e', straw: '#f0b24c', shade: '#c97f22', coil: '#97560f', lite: '#ffe3a0', wood: '#6d3f1a', ink: '#33260f' };
/** A straw skep: five coils and a doorway, lit from the left. */
const skep = (x: number, y: number, k: number) => `<g transform="translate(${x} ${y}) scale(${k})">
  <path fill="${comb.straw}" d="M-50 0Q-60-36-45-64-29-95 0-97 29-95 45-64 60-36 50 0Z"/><path fill="${comb.shade}" d="M50 0Q60-36 45-64 29-95 0-97 24-80 28-48 31-20 20 0Z"/><path fill="${comb.shade}" d="M-8-95Q0-110 8-95Z"/>
  <path stroke="${comb.coil}" stroke-width="3" d="M-54-17Q0-6 54-17M-53-36Q0-25 53-36M-46-56Q0-45 46-56M-34-75Q0-66 34-75"/><path stroke="${comb.lite}" stroke-width="3.5" stroke-linecap="round" d="M-46-25q12 4 24 5M-46-44q12 4 24 5M-37-64q11 4 21 5M-22-82q8 3 15 3"/>
  <path fill="${comb.ink}" d="M-14 0V-9Q0-30 14-9V0Z"/><path fill="${comb.lite}" d="M-24 0h48v5H-24Z"/></g>`;
const bee = (x: number, y: number, k: number, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})"><path fill="${comb.sun}" d="M-2-5Q-16-24-5-26 4-24 2-5ZM2-5Q8-24 17-19 18-9 4-4Z"/><ellipse rx="13" ry="8" fill="#ffc02b"/><path fill="${comb.ink}" d="M-6-7Q-3 0-6 7L-1 8Q2 0-1-8ZM4-7.6Q7 0 4 7.6L9 6Q12 0 9-6Z"/><path fill="${comb.ink}" d="M13-1l5 1-5 2Z"/></g>`;
const sunflower = (x: number, y: number, r: number, foot: number) => `<path stroke="#2f6b4d" stroke-width="${round(r * .22)}" d="M${x} ${y}Q${x + 7} ${(y + foot) / 2} ${x - 2} ${foot}"/><path fill="#2f6b4d" d="M${x + 1} ${y + r * 1.9}q${r}-${r * .9} ${r * 1.7}-${r * .3}-${r * .7} ${r * .9}-${r * 1.7} ${r * .3}ZM${x} ${y + r * 2.4}q-${r}-${r * .9}-${r * 1.6}-${r * .2} ${r * .7} ${r * .8} ${r * 1.6} ${r * .2}Z"/>
  <g transform="translate(${x} ${y}) scale(${r / 40})" fill="${comb.petal}">${repeat(13, i => `<path transform="rotate(${round(i * 27.7)})" d="M-8-18Q-12-38 0-46 12-38 8-18Z"/>`)}<circle r="21" fill="#6b3411"/><circle r="12" fill="#8f4f1a"/></g>`;
const rows = repeat(19, i => {
  const a = (i - 9) * 18, b = (i - 9) * 124;
  return `<path fill="${i % 2 ? comb.deep : comb.bloom}" d="M${800 + a} 386L${800 + b - 34} 500H${800 + b + 40}L${800 + a + 6} 386Z"/>`;
});
const farmhouse = `<g transform="translate(1236 392)"><path fill="#fff1d2" d="M-62 0V-46H50V0Z"/><path fill="#e9c893" d="M50 0V-46H84V0Z"/><path fill="#d8633a" d="M-72-44-54-70H46L58-44Z"/><path fill="#a8422a" d="M46-70 58-44H92L78-62Z"/><path fill="#5f8f86" d="M-46-30h13v16h-13Zm34 0h13v16h-13Zm68 4h11v12H56Z"/><path fill="${comb.wood}" d="M20 0V-24H34V0Z"/><path fill="#e9c893" d="M-38-80h12v14h-12Z"/></g>`;
const cypress = (x: number, y: number, h: number) => `<path fill="#356b52" d="M${x} ${y}q-${h * .17}-${h * .4} 0-${h} ${h * .17} ${h * .6} 0 ${h}Z"/><path fill="#264f41" d="M${x} ${y}q${h * .1}-${h * .46} 0-${h} ${h * .17} ${h * .6} 0 ${h}Z"/>`;
const apiary = `<rect width="1600" height="500" fill="${comb.sky}"/><path fill="${comb.low}" d="M0 236q380-46 820-18t780-22v304H0Z"/>${rays(560, 262, 84, '#ffd067')}${dot(560, 262, 80, comb.sun)}
  ${cloud(930, 214, 210, comb.sun)}${cloud(196, 232, 170, comb.sun)}${cloud(1330, 252, 220, comb.sun)}
  <path fill="${comb.far}" d="M0 352q160-76 330-40t290-10 330-14 330 6 320-26v232H0Z"/><path fill="${comb.hill}" d="M0 380q210-52 430-24t410-10 400-6 360-14v174H0Z"/><path fill="${comb.field}" d="M0 398q400-24 800-14t800-14v130H0Z"/>
  ${rows}${farmhouse}${repeat(5, i => cypress(1120 + i * 17, 394, 62 + (i % 3) * 22))}${repeat(4, i => cypress(1338 + i * 22, 392, 56 + (i % 2) * 34))}${repeat(7, i => cypress(262 + i * 24, 396, 50 + (i * 37) % 52))}
  <path stroke="${comb.wood}" stroke-opacity=".7" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 9" d="M592 380q-70-22-52-74t96-30M876 306q50-60 110-26t120 6M735 332q14-46 66-52"/>
  <path fill="${comb.wood}" d="M524 438H1076V450H524Z"/><path fill="${comb.ink}" d="M556 450h16v44h-16Zm236 0h16v44h-16Zm236 0h16v44h-16ZM524 447H1076v4H524Z"/>
  ${[600, 733, 867, 1000].map(x => skep(x, 438, 1.12)).join('')}
  ${bee(640, 274, 1.3, -14)}${bee(806, 282, 1.05, 8)}${bee(1110, 288, 1.2, -10)}${bee(552, 392, .9, 30)}${bee(934, 350, .85, -20)}${bee(420, 300, 1, 12)}${bee(1420, 322, 1.05, -8)}
  ${sunflower(188, 372, 42, 500)}${sunflower(96, 340, 48, 500)}${sunflower(18, 392, 44, 500)}${sunflower(276, 420, 30, 500)}${sunflower(1398, 398, 36, 500)}${sunflower(1482, 356, 50, 500)}${sunflower(1572, 394, 44, 500)}
  <path fill="#2f6b4d" d="M0 478q200-12 420 6 380 14 780 2 220-14 400-10v24H0Z"/>`;
const honeybee = `<path d="M-8-34Q-62-98-78-62-84-22-12-12ZM8-34Q62-98 78-62 84-22 12-12Z"/><path d="M-20-36Q0-62 20-36L16-24H-16ZM-30-4Q0-22 30-4L34 14H-34ZM-35 24H35Q36 34 32 44H-32Q-36 34-35 24ZM-28 54H28Q16 80 0 92-16 80-28 54Z"/>`;
/** Honeycomb, one cell every 64 pixels. */
const wax = tile(64, 111, '<path stroke="#ffe7a8" stroke-opacity=".17" stroke-width="2" d="M32 0V18.5L64 37V74L32 92.5 0 74V37L32 18.5M32 92.5V111"/>');

/* ---------- Spider: a web across the harvest moon ---------- */
const hush = { sky: '#1b2026', haze: '#2a2f34', glow: '#43322b', ring: '#74431f', moon: '#f7a042', mare: '#e58a2c', far: '#30363b', hill: '#23282d', ink: '#0d1013', silk: '#f1ece0', pumpkin: '#e8782a', peel: '#b9521a', lamp: '#ffcf73', stone: '#4b5257', lit: '#6f767a' };
/** Spokes, then threads that sag towards the middle. `reach` gives each spoke its own length. */
const web = (x: number, y: number, r: number, spokes: number, rings: number, width: number, reach = (i: number) => 1 + .12 * Math.sin(i * 2.4)) => {
  const at = (i: number, share: number) => { const a = (i % spokes) * 2 * Math.PI / spokes + .16, d = r * share * reach(i % spokes); return [x + d * Math.cos(a), y + d * Math.sin(a)] as const; };
  let d = '';
  for (let i = 0; i < spokes; i++) { const [a, b] = at(i, 1.12); d += `M${x} ${y}L${round(a)} ${round(b)}`; }
  for (let k = 1; k <= rings; k++) {
    const share = (k / rings) ** 1.15 * .97 + .03;
    for (let i = 0; i <= spokes; i++) {
      const [a, b] = at(i, share); if (!i) { d += `M${round(a)} ${round(b)}`; continue; }
      const [p, q] = at(i - 1, share), mx = (a + p) / 2, my = (b + q) / 2; d += `Q${round(mx + (x - mx) * .17)} ${round(my + (y - my) * .17)} ${round(a)} ${round(b)}`;
    }
  }
  return `<path stroke="${hush.silk}" stroke-width="${width}" d="${d}"/>`;
};
const spinner = (x: number, y: number, k: number) => `<g transform="translate(${x} ${y}) scale(${k})"><path stroke="${hush.ink}" stroke-width="5.5" stroke-linejoin="round" stroke-linecap="round" d="M-12-6-46-34-62-10M-14 0-54-10-74 22M-14 6-52 14-66 50M-10 12-36 34-40 66M12-6 46-34 62-10M14 0 54-10 74 22M14 6 52 14 66 50M10 12 36 34 40 66"/>
  <ellipse cy="26" rx="25" ry="30" fill="${hush.ink}"/><circle cy="-10" r="17" fill="${hush.ink}"/><path fill="${hush.pumpkin}" d="M0 10 9 24 0 38-9 24Z"/><circle cx="-6" cy="-14" r="4.4" fill="${hush.silk}"/><circle cx="6" cy="-14" r="4.4" fill="${hush.silk}"/><circle cx="-5" cy="-13" r="1.9" fill="${hush.ink}"/><circle cx="7" cy="-13" r="1.9" fill="${hush.ink}"/><path fill="${hush.far}" d="M-20 18Q-18 4-8 1-16 12-15 26Z"/></g>`;
const gnarl = (x: number, y: number, k: number, lean = 1) => `<path fill="${hush.ink}" transform="translate(${x} ${y}) scale(${k * lean} ${k})" d="M-34 0Q-18-34-20-92-24-128-58-152L-96-160-94-167-58-162Q-74-184-72-212L-65-213Q-62-182-36-160-20-148-13-136-14-176-34-212L-28-216Q-8-190-3-158 4-200-4-262L4-263Q14-206 10-168 28-196 58-206L88-238 94-233 70-204 112-214 114-207 62-192Q30-176 16-126 24-140 54-146L92-138 91-131 56-137Q24-122 20-82 20-34 42 0Z"/>`;
const pumpkin = (x: number, y: number, k: number) => `<g transform="translate(${x} ${y}) scale(${k})"><path fill="${hush.peel}" d="M0-44Q46-52 46-20 44 2 0 2-44 2-46-20-46-52 0-44Z"/><path fill="${hush.pumpkin}" d="M0-44Q20-48 22-20 20 0 0 0-20 0-22-20-20-48 0-44ZM-28-42Q-44-20-28-2-42-6-43-20-42-38-28-42Z"/><path fill="#5f7a3c" d="M-5-44Q-6-58 6-62L11-56Q4-54 5-44Z"/></g>`;
const lonelyHouse = `<g transform="translate(286 392)"><path fill="${hush.ink}" d="M-56 0V-62H-20V-104H20V-54H58V0Z"/><path fill="${hush.ink}" d="M-66-58-38-88-10-58ZM-30-100 0-146 30-100ZM8-50 40-78 70-50ZM30-92h9v24h-9Z"/><path fill="${hush.lamp}" d="M-46-44h13v18h-13Zm38-42Q0-100 8-86v14H-8Zm36 50h13v18H28ZM-7 0V-24Q0-34 7-24V0Z"/><path stroke="${hush.ink}" stroke-width="2.5" d="M-39.5-44v18M0-96v24M34.5-36v18"/></g>`;
const gate = `<path fill="${hush.stone}" d="M1174 470V356h42v114Zm176 0V356h42v114Z"/><path fill="${hush.lit}" d="M1174 470V356h12v114Zm176 0V356h12v114ZM1166 346h58v12h-58Zm176 0h58v12h-58ZM1195 322l16 24h-32Zm176 0 16 24h-32Z"/><path stroke="${hush.ink}" stroke-width="5" d="M1216 392q67-52 134 0M1216 458h134M1233 392v72m25-86v86m25-90v90m25-86v86m25-72v72"/>`;
const vigil = `<rect width="1600" height="500" fill="${hush.sky}"/>${repeat(44, i => dot((i * 431) % 1600, 12 + (i * i * 37) % 290, i % 7 ? 1.5 : 2.6, i % 3 ? '#8b9399' : hush.lamp))}
  ${dot(800, 306, 236, hush.haze)}${dot(800, 306, 196, hush.glow)}${dot(800, 306, 162, hush.ring)}${dot(800, 306, 134, hush.moon)}<path fill="${hush.mare}" d="M716 250q30-26 58-10 4 28-28 34-34 2-30-24Zm120-40q26-12 44 8-4 22-28 16-20-8-16-24Zm36 86q34-14 48 14-6 30-36 22-22-14-12-36Zm-134 66q26-10 42 10-4 20-26 18-22-10-16-28Z"/>
  <path fill="${hush.haze}" d="M0 330q150-26 300-8t260-4q-90 22-250 22T0 356Zm1600-20q-170-24-330 0t-230 4q100 22 260 20t300 4Z"/>
  <path fill="${hush.far}" d="M0 392q170-60 350-22t330 34 310-14 300-30 310 10v130H0Z"/>${lonelyHouse}
  <path stroke="${hush.ink}" stroke-width="3" stroke-linecap="round" d="M400 246q12-14 22 0 10-14 22 0M452 214q9-10 16 0 8-10 16 0M1130 226q12-14 22 0 10-14 22 0M1096 262q8-10 15 0 7-10 15 0"/>
  <path fill="${hush.hill}" d="M0 424q240-46 480-14t420 10 380-16 320 2v94H0Z"/>
  ${gnarl(556, 474, 1.02)}${gnarl(1052, 474, 1.06, -1)}${web(800, 312, 168, 15, 8, 2.1)}
  ${repeat(22, i => dot(round(800 + (62 + (i * 41) % 104) * Math.cos(i * 1.9)), round(312 + (58 + (i * 37) % 96) * Math.sin(i * 1.9)), 2.6 + (i % 3) * .7, '#fffdf4'))}${spinner(800, 300, .96)}
  ${gate}${web(1283, 412, 44, 11, 5, 1.4)}
  ${pumpkin(640, 474, .82)}${pumpkin(588, 478, .54)}${pumpkin(974, 476, .7)}${pumpkin(1150, 480, .62)}${pumpkin(1424, 480, .86)}${pumpkin(1490, 482, .56)}${pumpkin(392, 480, .74)}${pumpkin(446, 482, .5)}
  ${gnarl(78, 484, 1.2)}${gnarl(1548, 484, 1.24, -1)}
  <path fill="${hush.ink}" d="M0 474q230-14 470 0t470 2 340-8 320 0v32H0Z"/>${repeat(34, i => `<path stroke="${hush.ink}" stroke-width="3" d="M${20 + i * 47} 480q${(i % 5) * 3 - 6}-12 ${(i % 7) * 3 - 9}-${16 + (i * 7) % 15}"/>`)}`;
const spiderMark = `<path fill-rule="evenodd" d="M0-58A22 22 0 0 1 17-22Q36-6 36 28 34 74 0 74-34 74-36 28-36-6-17-22A22 22 0 0 1 0-58ZM0 8 11 30 0 52-11 30Z"/><path d="M-22-14-60-46-84-8-78-4-59-34-26-4ZM-34 4-78-8-98 38-91 41-74 1-34 14ZM-35 26-72 32-88 84-81 86-66 40-34 36ZM22-14 60-46 84-8 78-4 59-34 26-4ZM34 4 78-8 98 38 91 41 74 1 34 14ZM35 26 72 32 88 84 81 86 66 40 34 36Z"/>`;
/** Old webs in the corners of slate, one to every crossing. */
const cobweb = tile(230, 230, `<g stroke="#eef2f2" stroke-opacity=".085" stroke-width="1.4">${[[0, 0], [230, 0], [0, 230], [230, 230]].map(([x, y]) => `<path d="${repeat(12, i => `M${x} ${y}l${round(104 * Math.cos(i * Math.PI / 6))} ${round(104 * Math.sin(i * Math.PI / 6))}`)}${[34, 60, 88].map(r => repeat(12, i => { const at = (j: number, k: number) => `${round(x! + k * Math.cos(j * Math.PI / 6))} ${round(y! + k * Math.sin(j * Math.PI / 6))}`; return `${i ? '' : `M${at(0, r)}`}Q${at(i + .5, r * .82)} ${at(i + 1, r)}`; })).join('')}"/>`).join('')}</g>`);

/* ---------- Golf: the seventh green, beside the sea ---------- */
const links = { sky: '#86cbe0', low: '#c4e8e6', cloud: '#fffaf0', sea: '#2a8cae', deep: '#1d7093', foam: '#e8f6f2', cliff: '#ecd9a8', scar: '#c5a36b', rough: '#3f7d3c', mown: '#6fac45', green: '#a5d159', stripe: '#bbe070', sand: '#fae9bd', lip: '#d8b97c', red: '#e5452f', wine: '#ad2c21', ink: '#17382c' };
const bunker = (x: number, y: number, k: number) => `<g transform="translate(${x} ${y}) scale(${k})"><path fill="${links.lip}" d="M-62 0Q-72-20-38-22-20-32 6-22 40-30 58-12 72 6 44 12 16 20-14 13-48 16-62 0Z"/><path fill="${links.sand}" d="M-56 3Q-60-13-34-14-18-22 6-13 38-20 52-6 60 7 40 11 16 17-14 11-46 14-56 3Z"/></g>`;
const flagstick = (x: number, y: number, h: number, w: number) => `<path fill="${links.ink}" opacity=".3" d="M${x} ${y}l${h * .5} ${h * .07}-${h * .5}-${h * .04}Z"/><ellipse cx="${x}" cy="${y}" rx="${w * .26}" ry="${w * .08}" fill="${links.ink}"/><path fill="${links.cloud}" d="M${x - 2.5} ${y}V${y - h}h5V${y}Z"/><path fill="${links.red}" d="M${x + 2.5} ${y - h}q${w * .3} ${w * .16} ${w * .55} ${w * .04}t${w * .5} ${w * .04}l-${w * .2} ${w * .26} ${w * .1} ${w * .26}q-${w * .24}-${w * .06}-${w * .45} ${w * .04}t-${w * .5}-${w * .02}Z"/><path fill="${links.wine}" d="M${x + 2.5} ${y - h + w * .4}q${w * .3} ${w * .16} ${w * .5} ${w * .06}t${w * .45} ${w * .02}l0 ${w * .14}q-${w * .24}-${w * .06}-${w * .45} ${w * .04}t-${w * .5}-${w * .02}Z"/>`;
/** A coast pine, pushed over by the wind. */
const monterey = (x: number, y: number, k: number) => `<g transform="translate(${x} ${y}) scale(${k})"><path fill="#5b3d27" d="M-14 0Q-10-60 14-104L46-150 54-146 32-104 78-136 82-128 26-84Q6-44 12 0Z"/>${([[92, -128, 30], [16, -128, 30], [56, -166, 38], [100, -160, 30], [30, -158, 28], [64, -132, 34]] as const).map(([a, b, r]) => puff(a, b, r, '#235a40', '#4c9160')).join('')}</g>`;
/** The end of a full swing. */
const golfer = `<g transform="translate(584 446)"><path fill="${links.ink}" opacity=".28" d="M-20 2q50-8 100 4-60 8-100-4Z"/><path stroke="${links.ink}" stroke-width="3.5" stroke-linecap="round" d="M-8-88Q-46-112-70-94"/><path fill="${links.ink}" d="M-74-98l8 1-2 11-9-3Z"/>
  <path fill="#f3efe2" d="M-14-4-6-46H18L24-6 14-4 8-34-3-2Z"/><path fill="${links.ink}" d="M-18-4h17v7h-19Zm28-3 14-3 6 9-20 3Z"/><path fill="${links.red}" d="M-8-44Q-14-66-4-82L16-84Q26-66 18-44Z"/><path fill="${links.wine}" d="M16-84Q26-66 18-44H8Q16-64 8-84Z"/><path stroke="${links.red}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" d="M12-78 6-98-8-90"/><circle cx="8" cy="-99" r="10" fill="#c98a5e"/><path fill="${links.cloud}" d="M-3-101Q0-114 11-112 20-109 19-100L30-97 18-96Z"/></g>`;
const clubhouse = `<g transform="translate(268 366)"><path fill="${links.cloud}" d="M-96 0V-44H100V0Z"/><path fill="#d6d3c2" d="M56 0V-44H100V0Z"/><path fill="${links.red}" d="M-108-42-86-70H88L112-42ZM-44-66-14-98 16-66Z"/><path fill="${links.wine}" d="M42-70H88L112-42H60Z"/><path fill="${links.cloud}" d="M-32-66-14-86 4-66Z"/><path fill="#2f5a6b" d="M-82-32h20v22h-20Zm30 0h20v22h-20Zm76 0h20v22H24Zm44 0h20v22H68ZM-20 0V-32H-6V0ZM-4 0V-32H10V0ZM-19-68h10v-9h-10Z"/><path stroke="${links.ink}" stroke-width="3" d="M76-70v-52"/><path fill="#ffc95c" d="M77-122q16 6 32 0l-6 9 6 9q-16 4-32 0Z"/></g>`;
const sail = (x: number, y: number, k: number) => `<path fill="${links.cloud}" transform="translate(${x} ${y}) scale(${k})" d="M2-44 24-8H2ZM-2-36V-8H-18Z"/><path fill="${links.wine}" transform="translate(${x} ${y}) scale(${k})" d="M-22-5H26L18 4H-14Z"/>`;
const seaside = `<rect width="1600" height="500" fill="${links.sky}"/><path fill="${links.low}" d="M0 246q360-30 760-10t840-16v280H0Z"/>${cloud(110, 214, 260, links.cloud)}${cloud(690, 236, 190, links.cloud)}${cloud(980, 190, 270, links.cloud)}${cloud(1330, 252, 220, links.cloud)}${cloud(470, 158, 150, links.cloud)}
  <path fill="${links.sea}" d="M0 326h1600v90H0Z"/><path fill="${links.deep}" d="M0 352q400-10 800 0t800-4v70H0Z"/>${glints(520, 332, 800, 40, 20, '#8fd0dc')}${sail(706, 330, .8)}${sail(1040, 334, 1.1)}${sail(1110, 330, .6)}${bird(610, 268, .8, links.ink)}${bird(650, 252, .55, links.ink)}${bird(960, 262, .7, links.ink)}
  <path fill="${links.scar}" d="M0 374q190-24 380-12 120 10 160 34l40 60H0Z"/><path fill="${links.mown}" d="M0 360q200-20 380-6 110 10 142 30-60 30-200 40T0 430Z"/>${clubhouse}
  <path fill="${links.cliff}" d="M1120 440q30-60 110-74 160-26 370-18v110Z"/><path fill="${links.scar}" d="M1134 424l30-26 6 40Zm62-46 22-10 2 60-20-14Zm84-20 24-4-6 70-20-20Zm96-10 26-2 4 60-24-20Z"/><path fill="${links.rough}" d="M1176 374q60-30 200-34t224 2v28q-200-10-300 2t-124 2Z"/><path fill="${links.foam}" d="M1070 440q30-14 60-6t60-4l10 14h-130Z"/>
  <path fill="${links.rough}" d="M0 420q210-32 470-8 190 14 420-4 250-20 420 6 150 16 290 0v86H0Z"/>
  <path fill="${links.mown}" d="M250 500q120-78 340-88 130-6 210-6 190 0 300 40 80 30 120 54Z"/><path fill="#7fba4f" d="M420 500q90-62 240-82h70q-150 26-200 82Zm250 0q30-54 110-86h60q-80 32-90 86Zm230 0q0-50-40-86h60q80 34 90 86Z"/>
  <path fill="#5a9640" d="M614 432q30-34 190-36t200 32q10 30-190 32t-200-28Z"/><path fill="${links.green}" d="M620 426q32-30 184-32t194 30q10 26-184 28t-194-26Z"/><path fill="${links.stripe}" d="M690 402q-40 10-38 26 2 12 30 18l44 4q-40-26 14-54Zm96-8q-46 28-16 58h54q-30-30 14-58Zm92 4q40 26 10 52l44-6q44-26-8-42Z"/>
  ${bunker(560, 462, .9)}${bunker(1052, 446, 1.05)}${bunker(930, 476, .7)}${bunker(1330, 440, .7)}${flagstick(812, 420, 160, 74)}${dot(756, 434, 5.5, links.ink)}${dot(755, 432, 5.5, '#fffdf6')}
  <path stroke="${links.cloud}" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 10" d="M604 420Q640 270 752 426"/>${golfer}${flagstick(1444, 366, 62, 32)}
  ${monterey(1186, 462, .96)}${monterey(1290, 474, .74)}${monterey(1486, 482, 1.2)}${monterey(30, 482, 1.14)}
  <path fill="${links.rough}" d="M0 470q160-16 330-4 120 10 230 34H0Zm1600-6q-200-20-370-2-130 14-240 38h610Z"/>${repeat(44, i => `<path stroke="${i % 3 ? '#2f6a35' : '#8cc255'}" stroke-width="3" stroke-linecap="round" d="M${(i < 22 ? 10 : 1130) + (i % 22) * 21} 494q${(i % 5) - 2}-12 ${(i % 7) * 3 - 9}-${16 + (i * 7) % 14}"/>`)}`;
const golfMark = `<path d="M-30 86V-92L62-58-20-24V86ZM-66 92Q-66 74-25 72 16 74 16 92Z"/><path fill-rule="evenodd" d="M54 44A24 24 0 0 1 54 92 24 24 0 0 1 54 44ZM46 56A4 4 0 0 0 46 64 4 4 0 0 0 46 56ZM62 58A4 4 0 0 0 62 66 4 4 0 0 0 62 58ZM52 72A4 4 0 0 0 52 80 4 4 0 0 0 52 72Z"/>`;
/** Mown up and back, with a few blades standing. */
const turf = `repeating-linear-gradient(98deg, #eaffb014 0 74px, transparent 74px 148px), ${tile(46, 46, '<path stroke="#dcf7a6" stroke-opacity=".16" stroke-width="1.5" stroke-linecap="round" d="M8 14l2-7M12 14l-1-6M31 35l3-7M35 36l0-6M22 6l1-4"/>')}`;

/* ---------- Blackjack: a paddle steamer after dark ---------- */
const delta = { sky: '#0f2233', mid: '#1f4356', low: '#c9583c', ember: '#ffab5e', far: '#17323f', river: '#143746', deep: '#0c2430', boat: '#fff0d3', shade: '#d8b384', red: '#dc3d2a', wine: '#90211a', gold: '#ffc75e', lamp: '#ffe19a', ink: '#081319', smoke: '#5d7680', puff: '#8ba1a4' };
const pane = (x: number, y: number, w: number, h: number) => `M${x} ${y}V${y - h + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y}Z`;
const deckRow = (x: number, y: number, n: number, step: number, w: number, h: number) => `<path fill="${delta.gold}" d="${repeat(n, i => pane(x + i * step, y, w, h))}"/><path fill="${delta.lamp}" d="${repeat(n, i => i % 3 === 1 ? '' : pane(x + i * step, y, w * .5, h))}"/>`;
const rail = (x: number, y: number, w: number, n: number) => `<path stroke="${delta.boat}" stroke-width="2.5" d="M${x} ${y}h${w}M${x} ${y + 12}h${w}${repeat(n + 1, i => `M${round(x + i * w / n)} ${y}v13`)}"/>`;
const stack = (x: number) => `<path fill="${delta.ink}" d="M${x - 9} -96V-206H${x + 9}V-96Z"/><path fill="${delta.wine}" d="M${x - 9} -152H${x + 9}V-140H${x - 9}Z"/><path fill="${delta.gold}" d="M${x - 9} -156h18v4h-18Zm0 16h18v4h-18Z"/><path fill="${delta.ink}" d="M${x - 20} -230l7 12 6-13 7 13 7-13 6 13 7-12-6 26h-28Z"/><path fill="${delta.smoke}" d="M${x + 4} -110V-204h5V-110Z"/>`;
const wheel = `<g transform="translate(276 -36)"><circle r="62" fill="${delta.ink}"/><circle r="56" stroke="${delta.red}" stroke-width="9"/><circle r="32" stroke="${delta.red}" stroke-width="5"/><path stroke="${delta.red}" stroke-width="5" d="${repeat(6, i => { const a = i * Math.PI / 6 + .1, c = round(60 * Math.cos(a)), s = round(60 * Math.sin(a)); return `M${c} ${s}L${-c} ${-s}`; })}"/><path stroke="${delta.boat}" stroke-width="7" d="${repeat(12, i => { const a = i * Math.PI / 6 + .1; return `M${round(46 * Math.cos(a))} ${round(46 * Math.sin(a))}L${round(66 * Math.cos(a))} ${round(66 * Math.sin(a))}`; })}"/><circle r="10" fill="${delta.gold}"/></g>`;
const steamer = `<g transform="translate(776 442)">
  <path fill="${delta.smoke}" d="M-96-226Q-98-256-66-262-40-292 4-274 40-296 74-270 120-280 150-254 96-250 60-242 10-230-30-238-66-226-84-222Z"/><path fill="${delta.puff}" d="M-92-228Q-90-250-62-254-36-280 4-262 34-278 60-260 20-256-6-246-40-250-60-236Z"/>
  ${stack(-112)}${stack(-72)}
  <path fill="${delta.boat}" d="M-36-128V-160H26V-128Z"/><path fill="${delta.red}" d="M-46-158Q-5-194 36-158Z"/><path fill="${delta.ink}" d="M-8-176h6v-22h-6Z"/><path fill="${delta.gold}" d="M-28-152h15v18h-15Zm20 0H7v18H-8Zm20 0h11v18H12Z"/>
  <path fill="${delta.boat}" d="M-150-92V-124H132V-92Z"/>${deckRow(-140, -94, 13, 21, 11, 22)}<path fill="${delta.boat}" d="M-162-130H144V-122H-162Z"/><path fill="${delta.shade}" d="M-162-124H144V-120H-162Z"/>
  <path fill="${delta.shade}" d="M-214-46V-86H206V-46Z"/>${deckRow(-206, -48, 17, 24, 13, 28)}<path fill="${delta.boat}" d="M-230-94H216V-85H-230Z"/><path fill="${delta.red}" d="M-230-86H216V-82H-230Z"/>${rail(-226, -64, 436, 34)}
  <path fill="${delta.shade}" d="M-226-4V-42H214V-4Z"/>${deckRow(-216, -4, 16, 26, 15, 30)}<path fill="${delta.boat}" d="M-250-52H222V-42H-250Z"/><path fill="${delta.red}" d="M-250-43H222V-39H-250Z"/>${rail(-246, -18, 462, 36)}
  ${wheel}<path fill="${delta.wine}" d="M-292-8Q-276 22-246 24H300L306-4H-250Z"/><path fill="${delta.red}" d="M-292-8Q-286 4-278 10H304L306-4H-250Z"/><path fill="${delta.gold}" d="M-292-9-250-6H306v3H-252L-290-6Z"/>
  <path stroke="${delta.boat}" stroke-width="4" d="M-270-10V-128"/><path stroke="${delta.lamp}" stroke-width="7" stroke-linecap="round" stroke-dasharray=".1 17" d="M-270-126Q-210-122-122-222M-62-222Q80-120 286-108"/></g>`;
/** A swamp cypress hung with moss. */
const cypressTree = (x: number, y: number, k: number, lean = 1) => `<g transform="translate(${x} ${y}) scale(${k * lean} ${k})" fill="${delta.ink}"><path d="M-46 4Q-14-20-14-90-16-190-6-262L8-264Q6-170 12-90 14-20 48 4 24 0 14-8 6 8-6-8-20 2-46 4ZM-8-196Q-60-210-98-250L-94-256Q-52-226-6-218ZM4-168Q58-176 92-216L98-211Q72-164 6-146ZM0-226Q40-240 60-276L66-272Q50-222 2-206Z"/>
  <path d="M-126-250Q-124-286-86-284-62-312-30-292-4-322 26-298 60-312 78-284 116-282 112-246 70-262 30-250-14-258-64-244-98-236-126-250Z"/>${([[-104, -250, 64], [-86, -248, 90], [-62, -238, 58], [-40, -250, 80], [36, -252, 70], [58, -254, 46], [76, -228, 80], [94, -248, 54]] as const).map(([a, b, h]) => `<path d="M${a - 7} ${b}h14q2 ${h * .5}-5 ${h * .8}l-2 ${h * .2}-3-${h * .24}q-5-${h * .4}-4-${h * .76}Z"/>`).join('')}</g>`;
const bayou = `<rect width="1600" height="500" fill="${delta.sky}"/>${repeat(46, i => dot((i * 389) % 1600, 14 + (i * i * 41) % 230, i % 6 ? 1.6 : 2.7, i % 3 ? '#a9c0c4' : delta.lamp))}
  <path fill="${delta.mid}" d="M0 250q400-36 800-10t800-16v276H0Z"/><path fill="#7b4a4b" d="M0 318q380-22 820-10t780-14v206H0Z"/><path fill="${delta.low}" d="M0 346q420-14 820-4t780-8v166H0Z"/><path fill="${delta.ember}" d="M0 370q500-8 900 0t700-4v134H0Z"/>
  ${dot(1230, 182, 46, delta.lamp)}${dot(1212, 172, 42, delta.sky)}
  <path fill="${delta.far}" d="M0 384q40-26 84-16 40-22 86-4 60-20 104 2 70-18 120 6 60-16 110 4h560q60-24 118-8 48-26 96-4 70-22 120 2 60-16 202-4v44H0Z"/>
  <path fill="${delta.river}" d="M0 402h1600v98H0Z"/><path fill="#a04b3a" d="M60 408h420l-60 5H96Zm1080 2h380l-40 5h-300Z" opacity=".8"/>${glints(80, 414, 1400, 24, 18, '#e07b4d')}
  ${steamer}
  <path fill="${delta.deep}" d="M0 462q100-12 200 0t200 0 200 0 200 0 200 0 200 0 200 0 200 0v38H0Z"/><path fill="${delta.gold}" d="M560 470h86l-20 5h-48Zm120 4h110l-26 6h-58Zm150-4h120l-30 5h-66Zm-250 14h70l-14 5h-40Zm160 4h140l-34 5h-76Zm210-6h80l-18 5h-46Z" opacity=".85"/><path fill="${delta.red}" d="M984 474h110l-22 6h-66Zm26 14h70l-14 5h-44Z" opacity=".8"/>
  ${cypressTree(250, 482, 1.02)}${cypressTree(66, 490, 1.26, -1)}${cypressTree(1372, 484, 1.06, -1)}${cypressTree(1546, 490, 1.3)}
  ${repeat(15, i => dot((i < 8 ? 120 : 1180) + (i * 67) % 300, 350 + (i * 47) % 110, 3.2, delta.lamp))}
  <path fill="${delta.ink}" d="M0 482q160-16 330-2 90 8 160 20H0Zm1600-4q-180-14-330 4-90 8-150 18h480Z"/>${repeat(30, i => `<path stroke="${delta.ink}" stroke-width="4" d="M${(i < 15 ? 330 : 1120) + (i % 15) * 13} 498q${(i % 5) - 2}-20 ${(i % 7) * 3 - 9}-${24 + (i * 11) % 26}"/>`)}`;
const paddle = `<path fill-rule="evenodd" d="M0-84A84 84 0 0 1 0 84 84 84 0 0 1 0-84ZM0-70A70 70 0 0 0 0 70 70 70 0 0 0 0-70ZM0-44A44 44 0 0 1 0 44 44 44 0 0 1 0-44ZM0-34A34 34 0 0 0 0 34 34 34 0 0 0 0-34Z"/><g>${repeat(10, i => `<path transform="rotate(${i * 36})" d="M-4-34H4V-72H-4ZM-12-98H12V-76H-12Z"/>`)}</g><circle r="16"/>`;
/** Fans in thin gold on red lacquer. */
const fans = tile(96, 48, `<g stroke="#ffd48a" stroke-opacity=".15" stroke-width="1.5">${[[48, 48], [0, 24], [96, 24], [0, 72], [96, 72]].map(([x, y]) => `<path d="M${x! - 48} ${y}a48 48 0 0 1 96 0M${x! - 34} ${y}a34 34 0 0 1 68 0M${x! - 20} ${y}a20 20 0 0 1 40 0"/>`).join('')}</g>`);

/* ---------- Pyramid: seven courses of stone ---------- */
const nile = { sky: '#1e8e8d', low: '#79c9b4', haze: '#d6ecc4', sun: '#fff6d6', sand: '#eebc62', dune: '#e0a448', lit: '#ffe0a0', course: '#e3ad58', shade: '#bd7b35', seam: '#97591f', river: '#1b5f8c', reed: '#2f7a55', palm: '#1a5546', leaf: '#3a8a62', ink: '#1d2c4d', red: '#d6452f' };
/** The game itself in stone: row n holds n blocks, lit on the left. */
const greatPyramid = (x: number, top: number, foot: number, half: number) => {
  const h = (foot - top) / 7, at = (k: number) => half * k / 7; let seams = '', dark = '';
  for (let k = 1; k <= 7; k++) {
    const y = round(top + k * h), w = at(k); if (k < 7) seams += `M${round(x - w)} ${y}L${round(x + w * .3)} ${y + 6}L${round(x + w)} ${y}`;
    for (let i = 1; i < k; i++) { const share = i / k, up = round(top + (k - 1) * h), edge = (s: number, q: number) => round(x - q + s * 2 * q); if (share < .66) seams += `M${edge(share, w)} ${y + 3}V${up + 4}`; else dark += `M${edge(share, w)} ${y + 2}V${up + 3}`; }
  }
  return `<path fill="${nile.lit}" d="M${x} ${top}L${x - half} ${foot}H${round(x + half * .3)}Z"/><path fill="${nile.shade}" d="M${x} ${top}L${round(x + half * .3)} ${foot}H${x + half}Z"/><path stroke="${nile.shade}" stroke-width="3" d="${seams}"/><path stroke="${nile.seam}" stroke-width="3" d="${dark}"/><path fill="${nile.sun}" d="M${x} ${top - 3}L${round(x - half / 7)} ${round(top + h)}L${round(x + half * .043)} ${round(top + h) + 6}Z"/><path fill="#ffc64f" d="M${x} ${top - 3}L${round(x + half * .043)} ${round(top + h) + 6}L${round(x + half / 7)} ${round(top + h)}Z"/>`;
};
const smallPyramid = (x: number, top: number, foot: number, half: number) => `<path fill="${nile.course}" d="M${x} ${top}L${x - half} ${foot}H${x + half * .3}Z"/><path fill="${nile.shade}" d="M${x} ${top}L${x + half * .3} ${foot}H${x + half}Z"/><path fill="${nile.lit}" d="M${x} ${top}l-${half * .2} ${(foot - top) * .2} 9 8 7-7 9 9 ${half * .05} -5Z"/><path stroke="${nile.shade}" stroke-width="2.5" d="M${x - half * .5} ${top + (foot - top) * .58}h${half * .34}m-${half * .5} ${(foot - top) * .2}h${half * .56}"/>`;
const palm = (x: number, y: number, h: number, lean = 1) => `<g transform="translate(${x} ${y}) scale(${h / 150 * lean} ${h / 150})"><path fill="#6d4223" d="M-9 0Q2-70 16-140L24-138Q14-66 10 0Z"/><path stroke="${nile.shade}" stroke-width="3" d="M-5-20l14 3M-2-44l13 3M2-68l12 3M7-92l11 3M12-114l10 3"/><path fill="${nile.palm}" d="M20-142Q-20-190-64-152-26-168 12-138-40-140-56-92-26-128 16-134 0-104 14-74 14-110 24-134 50-122 58-76 66-122 28-140 74-150 96-110 88-164 24-146 50-186 90-178 52-204 22-150 14-190-20-196 14-180 20-142Z"/><path fill="${nile.leaf}" d="M18-144Q-14-180-56-156-20-164 14-140ZM26-146Q56-166 88-140 66-162 28-150ZM16-138Q-24-134-46-104-18-130 18-134Z"/><path fill="#a3542a" d="M12-140h15l-3 14-9 1Z"/></g>`;
const camel = (x: number, y: number, k: number, robe: string) => `<g transform="translate(${x} ${y}) scale(${k})"><path fill="${nile.ink}" d="M-44 0-40-30Q-52-40-46-54-38-66-26-62-16-88 0-62 8-58 16-60 26-60 30-78 32-96 40-102L58-96Q62-90 54-88L46-86Q46-66 36-50 30-42 28-34L32 0H25L20-32H-14L-10 0H-17L-24-32-32-26-37 0ZM-46-52Q-58-46-56-28L-60-20-62-30Q-62-48-48-58Z"/><path fill="${robe}" d="M-22-58Q-20-92-4-92 10-92 12-58L6-40H-14Z"/><circle cx="-4" cy="-98" r="8" fill="${nile.ink}"/><path fill="${nile.sun}" d="M-13-99Q-10-112-2-110 7-108 6-99-4-104-13-99Z"/></g>`;
const obelisk = (x: number, y: number, h: number) => `<path fill="${nile.lit}" d="M${x - 9} ${y}l3-${h}L${x} ${y - h - 13}V${y}Z"/><path fill="${nile.shade}" d="M${x + 9} ${y}l-3-${h}L${x} ${y - h - 13}V${y}Z"/><path fill="${nile.shade}" d="M${x - 14} ${y - 6}h28v8h-28Z"/>`;
const temple = `<g transform="translate(1372 412)"><path fill="${nile.shade}" d="M-104-78H112V-62H-104ZM-94-10H102V0H-94Z"/><path fill="${nile.lit}" d="M-104-92H112V-76H-104Z"/><path fill="${nile.seam}" d="M-84-62H92V-10H-84Z"/>${[-84, -48, -12, 24, 60].map(a => `<path fill="${nile.lit}" d="M${a}-10V-50q-8-4-6-12h30q2 8-6 12V-10Z"/><path fill="${nile.course}" d="M${a + 12}-10V-62h12q2 8-6 12V-10Z"/>`).join('')}<path fill="${nile.red}" d="M-6-88h20v8H-6Zm-34 0h20v8h-20Zm68 0h20v8H28Z"/></g>`;
const giza = `<rect width="1600" height="500" fill="${nile.sky}"/><path fill="${nile.low}" d="M0 236q360-34 800-12t800-16v292H0Z"/><path fill="${nile.haze}" d="M0 322q420-26 820-8t780-12v198H0Z"/>${rays(1060, 246, 80, '#fff0b8')}${dot(1060, 246, 76, nile.sun)}
  <path stroke="${nile.haze}" stroke-width="7" stroke-linecap="round" d="M190 214h190m-150 14h230M1290 178h170m-230 15h190M560 172h90"/>${bird(620, 252, .8, nile.ink)}${bird(660, 236, .55, nile.ink)}${bird(1180, 290, .6, nile.ink)}
  <path fill="${nile.dune}" d="M0 392q220-30 460-16t520-8 620 10v122H0Z"/>${smallPyramid(1162, 286, 410, 150)}${smallPyramid(452, 300, 408, 138)}${smallPyramid(272, 344, 404, 72)}${greatPyramid(782, 204, 416, 246)}
  <path fill="${nile.sand}" d="M0 410q300-22 700-2t900-10v102H0Z"/><path fill="${nile.lit}" d="M0 410q300-22 700-2 90 4 180 6-160 6-330 2T0 422ZM1040 414q240-18 560-16v8q-260 0-560 8Z"/>${temple}${obelisk(1216, 420, 82)}${obelisk(346, 418, 66)}
  <path fill="${nile.dune}" d="M0 442q190-26 420-10 150 12 330 4 240-22 470 2 180 16 380-4v66H0Z"/><path fill="${nile.shade}" d="M300 430q200 6 330 12 60 2 120-6-60 16-160 14-160-4-290-20Zm800 4q150 14 300 8-110 14-210 8Z" opacity=".5"/>
  ${camel(640, 446, .74, nile.red)}${camel(738, 444, .7, nile.sun)}${camel(832, 446, .74, '#2c79a8')}${camel(926, 444, .68, '#e88a2e')}
  <path fill="${nile.river}" d="M0 462q240-14 520-2t560-2 520 2v40H0Z"/>${glints(40, 466, 1500, 22, 20, '#7cc4cf')}<path fill="${nile.reed}" d="M0 472q150-14 330-2l60 30H0Zm1600-4q-190-14-330 4l-70 28h400Z"/>
  ${palm(98, 484, 214)}${palm(182, 486, 158, -1)}${palm(26, 490, 170)}${palm(1510, 486, 206, -1)}${palm(1580, 490, 168)}${palm(1256, 474, 108)}${repeat(28, i => `<path stroke="${nile.palm}" stroke-width="4" stroke-linecap="round" d="M${(i < 14 ? 196 : 1290) + (i % 14) * 15} 494q${(i % 5) - 2}-16 ${(i % 7) * 3 - 9}-${22 + (i * 7) % 18}"/>`)}`;
const ankh = `<path fill-rule="evenodd" d="M0-92Q44-92 44-54 44-24 12-6H64V18H12V90H-12V18H-64V-6H-12Q-44-24-44-54-44-92 0-92ZM0-72Q-22-72-22-52-22-34 0-18 22-34 22-52 22-72 0-72Z"/>`;
/** The painted ceiling of a tomb: gold stars in rows on lapis. */
const starry = tile(88, 88, `<g fill="#ffd677" fill-opacity=".22">${[[22, 22], [66, 66]].map(([x, y]) => `<path transform="translate(${x} ${y})" d="M0-10 2.4-3 10-3 4 1.5 6 9 0 4.5-6 9-4 1.5-10-3-2.4-3Z"/>`).join('')}</g>`);

/* ---------- Tri Peaks: three summits at first light ---------- */
const alp = { sky: '#ee8a7c', low: '#fbc3a0', haze: '#fde2c2', snow: '#fff5e6', rose: '#ffad92', coral: '#ea7a69', rock: '#5f86a6', shade: '#3f668d', deep: '#2b4d73', lake: '#1f9b9b', shine: '#9be6d3', meadow: '#4f9a73', fir: '#1b5a5a', ink: '#0f3540', red: '#d93a2a', wood: '#7a4526', gold: '#ffd479' };
/** One summit: morning on the left face, ice blue on the right, a broken ridge between. */
const summit = (x: number, y: number, w: number, h: number) => { const at = (a: number, b: number) => `${round(x + a * w)} ${round(y + b * h)}`; return `<path fill="${alp.shade}" d="M${at(0, 0)}L${at(.1, .1)} ${at(.17, .3)} ${at(.3, .42)} ${at(.36, .62)} ${at(.52, .74)} ${at(.62, 1)}H${round(x - w * .1)}Z"/><path fill="${alp.rose}" d="M${at(0, 0)}L${at(-.08, .16)} ${at(-.2, .3)} ${at(-.24, .5)} ${at(-.4, .66)} ${at(-.46, .84)} ${at(-.62, 1)}H${round(x + w * .06)}L${at(-.05, .82)} ${at(.08, .62)} ${at(-.03, .42)} ${at(.05, .22)}Z"/>
  <path fill="${alp.snow}" d="M${at(0, 0)}L${at(-.08, .16)} ${at(-.2, .3)} ${at(-.21, .4)} ${at(-.15, .34)} ${at(-.14, .5)} ${at(-.08, .36)} ${at(-.06, .56)} ${at(-.01, .4)} ${at(.05, .22)}Z"/><path fill="${alp.rock}" d="M${at(0, 0)}L${at(.05, .22)} ${at(-.03, .42)} ${at(.05, .36)} ${at(.09, .5)} ${at(.12, .32)} ${at(.2, .44)} ${at(.17, .3)} ${at(.1, .1)}Z"/>
  <path fill="${alp.coral}" d="M${at(-.24, .5)}L${at(-.17, .6)} ${at(-.24, .8)} ${at(-.3, .62)}ZM${at(-.1, .62)}L${at(-.04, .72)} ${at(-.12, .92)} ${at(-.16, .74)}ZM${at(-.4, .72)}L${at(-.33, .8)} ${at(-.4, .96)} ${at(-.47, .86)}Z"/><path fill="${alp.deep}" d="M${at(.12, .54)}L${at(.2, .7)} ${at(.15, .92)} ${at(.08, .7)}ZM${at(.28, .56)}L${at(.35, .74)} ${at(.31, .94)} ${at(.24, .74)}Z"/>`; };
const gondola = (x: number, y: number, k: number) => `<g transform="translate(${x} ${y}) scale(${k})"><path stroke="${alp.ink}" stroke-width="4" d="M0-6V20M-12-3H12"/><path fill="${alp.red}" d="M-30 18H30Q38 40 28 58H-28Q-38 40-30 18Z"/><path fill="#fff0d0" d="M-26 25H-4V42H-29ZM2 25H26L29 42H2Z"/><path fill="${alp.snow}" d="M-32 16H32V22H-32Z"/></g>`;
const chalet = (x: number, y: number, k: number) => `<g transform="translate(${x} ${y}) scale(${k})"><path fill="${alp.haze}" d="M-34 0V-18H34V0Z"/><path fill="${alp.wood}" d="M-38-16V-40L0-60 38-40V-16Z"/><path fill="${alp.ink}" d="M-56-32 0-70 56-32 50-26 0-58-50-26Z"/><path fill="${alp.snow}" d="M-54-34 0-70 54-34 46-34 0-62-46-34Z"/><path fill="${alp.gold}" d="M-24-36h13v13h-13Zm36 0h13v13H12ZM-7-14H7V0H-7Z"/><path fill="${alp.red}" d="M-28-22H30v5H-28Z"/></g>`;
const church = (x: number, y: number, k: number) => `<g transform="translate(${x} ${y}) scale(${k})"><path fill="${alp.haze}" d="M-12 0V-74H14V0ZM14 0V-34H66V0Z"/><path fill="${alp.ink}" d="M-18-72 1-126 20-72ZM10-32 22-56H60L74-32Z"/><path fill="${alp.wood}" d="M-6 0V-16Q1-24 8-16V0Z"/><circle cx="1" cy="-58" r="6" fill="${alp.gold}"/></g>`;
const ibex = `<g transform="translate(402 420)"><path fill="${alp.deep}" d="M-92 60-70 14-30 4 30 0 58 18 84 60Z"/><path fill="${alp.rock}" d="M-70 14-30 4 30 0 8 14-34 16Z"/><path fill="${alp.ink}" d="M-34 2-30-24Q-34-46-14-48L18-50Q24-64 32-72L30-78Q34-82 40-78L54-68Q54-62 46-62 42-44 34-34L34 0H27L23-26H-14L-18 2H-24L-24-22-28 2ZM36-76Q26-104 0-104 20-94 28-74ZM42-76Q38-110 8-116 32-100 34-76Z"/></g>`;
const alps = `<rect width="1600" height="500" fill="${alp.sky}"/><path fill="${alp.low}" d="M0 206q400-40 800-14t800-14v322H0Z"/><path fill="${alp.haze}" d="M0 296q420-24 820-6t780-12v222H0Z"/>${cloud(150, 176, 190, alp.haze)}${cloud(1240, 146, 230, alp.haze)}${cloud(600, 122, 150, '#f8a48f')}
  <path fill="${alp.rock}" d="M0 330 84 262 150 312 226 238 330 340 420 396H0ZM1600 316 1520 244 1450 306 1372 226 1280 330 1180 396H1600Z"/><path fill="${alp.snow}" d="M84 262 48 291 74 288 88 304 104 288 118 288ZM226 238 186 276 212 272 222 292 238 274 262 274ZM1520 244 1486 275 1510 272 1522 288 1536 270 1552 273ZM1372 226 1338 264 1364 262 1374 282 1388 262 1406 262Z"/>
  ${summit(492, 208, 400, 212)}${summit(1120, 200, 420, 220)}${summit(804, 152, 460, 268)}
  <path stroke="${alp.ink}" stroke-width="3" d="M0 268Q250 300 492 208 640 330 804 152 966 336 1120 200 1330 310 1600 236"/>${gondola(644, 260, .86)}${gondola(964, 262, .86)}${gondola(292, 267, .62)}${gondola(1345, 268, .66)}${bird(716, 214, .7, alp.ink)}${bird(890, 226, .5, alp.ink)}
  <path fill="${alp.meadow}" d="M0 396q200-26 420-10 130 10 260 10h300q190-30 360-24t260 10v118H0Z"/><path fill="#7dbb82" d="M1040 398q160-26 300-22t260 8v12q-240-14-560 2ZM0 398q190-22 400-10l90 6q-220 0-490 14Z"/>
  ${grove(560, 402, [26, 34, 24, 38, 30, 42, 28, 36, 26], alp.fir, 17)}${grove(900, 400, [24, 36, 28, 40, 30, 26], alp.fir, 17)}${chalet(1100, 420, .86)}${chalet(1196, 412, .74)}${church(1272, 412, .84)}${chalet(1378, 422, .92)}
  <path fill="${alp.lake}" d="M0 442q180-22 420-18 200-22 420-20 190 2 300 18 190 0 460 14v64H0Z"/><path fill="${alp.rose}" d="M452 430l60 62 40-50Zm320-10 40 74 60-66Zm300 12 40 58 50-50Z" opacity=".55"/><path fill="${alp.shine}" d="M560 428h200l-40 5H590Zm260-8h170l-30 5H850Zm-120 26h260l-50 6H740Zm-260 14h180l-40 5H470Zm560-8h220l-50 6h-130Zm-300 24h300l-60 6H790Z" opacity=".8"/>
  ${ibex}<path fill="${alp.ink}" d="M0 446q150 0 300 30l80 24H0ZM1600 440q-170 0-330 36l-60 24h390Z"/>${grove(-20, 494, [176, 132, 198, 148, 182, 124, 152, 104, 128], alp.ink, 40)}${grove(1244, 494, [94, 132, 110, 160, 126, 186, 144, 200, 168], alp.ink, 40)}
  <path fill="${alp.ink}" d="M0 474q200-10 420 8 140 10 250 12 200 0 380-6 200-22 550-16v28H0Z"/>`;
const threePeaks = `<path fill-rule="evenodd" d="M-98 74-54-8-34 20 0-66 34 20 54-8 98 74ZM0-34-14 2-4-4 2 10 10-2 15 4ZM-54 20-66 42-56 38-50 48-42 40ZM54 20 42 40 50 48 56 38 66 42Z"/><path d="M-3-68V-96L28-85 3-76V-68Z"/>`;
/** Contour lines around two small summits. */
const contours = tile(320, 240, '<g stroke="#d9fff4" stroke-opacity=".11" stroke-width="1.6"><path d="M0 30Q60 8 110 26T210 16 320 30M0 210Q50 236 120 220T230 232 320 210"/><path d="M0 62Q30 44 66 52 108 60 128 42 170 18 220 40 262 56 320 62M0 178Q40 204 92 196 140 186 180 206 250 220 320 178"/><path d="M196 62Q258 58 276 98 288 150 240 174 178 192 134 164 96 126 132 88 158 64 196 62ZM202 84Q246 82 256 108 262 142 226 154 178 162 152 142 134 118 154 100 174 86 202 84ZM206 104Q232 104 234 118 232 134 208 136 182 134 180 122 184 106 206 104Z"/><path d="M0 92Q44 78 62 108 74 142 44 156 20 162 0 150M320 92Q306 98 304 120 306 142 320 150M0 114Q24 108 32 122 34 136 0 134"/></g>');

/* ---------- Memory: everything twice, and elephants never forget ---------- */
const savanna = { sky: '#f6ab35', low: '#fcc95a', haze: '#fde19a', ring: '#fddb80', sun: '#fff3cc', far: '#dd8a38', hill: '#bf6528', plain: '#9b4a1e', grass: '#6e3116', ink: '#34170d', hide: '#667085', light: '#8c96a8', dark: '#454c60', tusk: '#fff3d8', water: '#2f8c93', shine: '#a9dccb', leaf: '#4d5a26', top: '#7d8a35' };
const elephant = (x: number, y: number, k: number, turn = 1) => `<g transform="translate(${x} ${y}) scale(${k * turn} ${k})"><path stroke="${savanna.dark}" stroke-width="5" stroke-linecap="round" d="M-103-118Q-122-94-114-62"/><path fill="${savanna.dark}" d="M-122-66l9-4 6 20-8-5-7 7ZM-60-60-56 0H-24L-18-60ZM10-60 20 0H52L56-70Z"/>
  <path fill="${savanna.hide}" d="M-102 0L-106-58Q-120-112-94-138-62-164-14-160 18-160 38-148 52-178 88-172 118-166 122-134 128-112 126-92 128-62 144-58 156-56 160-74L173-72Q174-42 146-42 114-42 108-82 100-72 84-74 70-76 60-64L40-50 36 0H2L-2-48Q-22-42-44-44L-62-52-66 0Z"/>
  <path fill="${savanna.light}" d="M-104-100Q-104-128-86-142-56-164-14-160 18-160 38-148 52-178 88-172 104-169 112-158 78-164 58-140 40-136 20-146-40-158-74-136-96-124-104-100Z"/><path fill="${savanna.dark}" d="M46-148Q18-158 6-128-2-92 20-68 34-58 44-74 62-82 62-112 60-138 46-148Z"/><path fill="${savanna.light}" d="M44-142Q22-148 13-124 7-96 22-76 32-70 40-82 54-90 54-114 53-132 44-142Z"/>
  <circle cx="84" cy="-128" r="5" fill="${savanna.ink}"/><circle cx="85.5" cy="-129.5" r="1.6" fill="${savanna.tusk}"/><path stroke="${savanna.ink}" stroke-width="2.5" d="M74-136q9-7 18-1M116-116l9-2M118-102l9-1M120-88l9-2M126-72l8-5"/><path fill="${savanna.tusk}" d="M98-92Q114-70 138-80L139-74Q112-58 90-82ZM-100-7h8v7h-9Zm12 0h8v7h-8Zm12 0h9l-1 7h-8ZM4-7h8v7H4Zm12 0h8v7h-8Zm12 0h8l-1 7h-7Z"/></g>`;
const acacia = (x: number, y: number, k: number, turn = 1) => `<g transform="translate(${x} ${y}) scale(${k * turn} ${k})"><path fill="${savanna.ink}" d="M-11 0Q-2-60-8-104L-66-164l5-5L-5-124 4-176h7L8-122 62-168l5 6L8-96Q6-40 13 0Z"/><path fill="${savanna.leaf}" d="M-128-160Q-120-186-86-184-60-206-24-196 10-214 44-196 88-202 104-180 132-178 134-158 60-148 0-154-70-146-128-160Z"/><path fill="${savanna.top}" d="M-120-166Q-112-184-84-181-58-201-24-192 10-208 42-193 82-198 100-178 40-186 6-180-60-190-120-166Z"/></g>`;
const giraffe = (x: number, y: number, k: number, turn = 1) => `<g transform="translate(${x} ${y}) scale(${k * turn} ${k})"><path fill="#a8551f" d="M-34 0-32-62Q-44-80-26-90 0-92 14-100L36-178Q34-190 42-196L40-206h4l3 9 5-9h4l-2 11 18 10-3 9-20-2Q44-110 30-74L30 0H23L18-58H-18L-27 0ZM-34-84Q-46-66-42-46l4-1Q-42-66-30-78Z"/><path fill="${savanna.haze}" d="M-22-84l10-2 2 9-11 3Zm17-2 10-3 4 10-12 3Zm19-8 8-6 3 12-9 5Zm12-26 8-2-1 12-9 3Zm6-24 7-2-1 12-8 2Zm6-22 6-1-1 10-7 2ZM-22-70l12-2-1 9-11 1Zm18-1 12-3-1 10-11 2Zm18-4 10-4-2 12-9 2Z"/></g>`;
const drinkers = `${elephant(622, 462, 1.12)}${elephant(978, 462, 1.12, -1)}${elephant(436, 464, .5)}${elephant(1164, 464, .5, -1)}`;
const waterhole = `<rect width="1600" height="500" fill="${savanna.sky}"/><path fill="${savanna.low}" d="M0 214q400-40 800-14t800-14v314H0Z"/><path fill="${savanna.haze}" d="M0 306q400-28 800-8t800-10v212H0Z"/>${dot(800, 300, 168, savanna.ring)}${dot(800, 300, 132, savanna.sun)}
  <path stroke="${savanna.sun}" stroke-width="8" stroke-linecap="round" d="M250 196h170m-120 16h200M1180 196h170m-250 16h200M540 142h100M960 142h100"/>${bird(690, 196, .9, savanna.ink)}${bird(728, 178, .62, savanna.ink)}${bird(872, 178, .62, savanna.ink)}${bird(912, 196, .9, savanna.ink)}
  <path fill="${savanna.far}" d="M0 368 150 350 250 300h120l84 44 146 24 200 6 200-6 146-24 84-44h120l100 50 150 18v132H0Z"/><path fill="${savanna.hill}" d="M0 390q240-34 460-16t680 0 460-2v128H0Z"/>${repeat(8, i => acacia(500 + i * 88 + (i % 3) * 14, 392, .2 + (i % 3) * .05))}
  <path fill="${savanna.plain}" d="M0 414q300-26 620-14t600 0 380 0v100H0Z"/>${giraffe(296, 420, .82)}${giraffe(1304, 420, .82, -1)}${giraffe(238, 424, .6)}${giraffe(1362, 424, .6, -1)}
  <path fill="${savanna.grass}" d="M0 440q180-22 420-6h760q240-16 420 6v60H0Z"/><path fill="${savanna.water}" d="M452 468q120-20 348-20t348 20q30 22-20 32H472q-50-10-20-32Z"/><path fill="${savanna.sun}" opacity=".8" d="M716 458h168l-26 5H742Zm-26 13h220l-40 6H730Zm44 15h132l-22 6h-88Z"/><path fill="${savanna.shine}" d="M520 472h110l-24 5h-66Zm450 0h110l-24 5h-66ZM560 488h84l-16 5h-52Zm396 0h84l-16 5h-52Z" opacity=".7"/>
  ${drinkers}${acacia(150, 476, 1.18)}${acacia(1450, 476, 1.18, -1)}
  <path fill="${savanna.ink}" d="M0 478q200-18 380 0 60 8 90 22H0Zm1600 0q-200-18-380 0-60 8-90 22h470Z"/>${repeat(52, i => { const side = i < 26 ? 1 : -1, n = i % 26, x = round(800 - side * (330 + n * 18)); return `<path stroke="${n % 3 ? savanna.ink : savanna.grass}" stroke-width="4" stroke-linecap="round" d="M${x} 498q${side * ((n % 5) - 2)}-18 ${side * ((n % 7) * 4 - 12)}-${26 + (n * 11) % 30}"/>`; })}`;
const elephantMark = `<path fill-rule="evenodd" d="M-90 60L-92 6Q-100-44-66-60-30-72 4-66 20-90 54-84 82-76 84-46 90-10 88 8 88 24 98 20L98 34Q72 42 72 12L70-8Q60-2 52-4L44 10 42 60H12L10 22Q-16 28-40 22L-52 18-56 60ZM14-58Q-10-52-8-22-4 6 16 4 34-6 34-32 32-54 14-58ZM56-48A6 6 0 0 0 56-36 6 6 0 0 0 56-48Z"/>`;
/** Mud cloth: every figure is printed twice. */
const mudcloth = tile(168, 168, '<g stroke="#ffe9c4" stroke-opacity=".13" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M14 14 28 28 14 42M28 14 42 28 28 42M126 14 112 28 126 42M140 14 126 28 140 42M70 10V46M84 10V46M14 70H42M14 84H42M14 98H42M126 70H154M126 84H154M126 98H154M84 62 106 84 84 106 62 84ZM84 76 92 84 84 92 76 84ZM14 126 28 140 14 154M28 126 42 140 28 154M126 126 112 140 126 154M140 126 126 140 140 154M70 122V158M84 122V158M98 10V46M98 122V158"/></g>');

/* ---------- Crazy Eights: eight arms, four suits ---------- */
const reef = { sky: '#0c5870', ray: '#17748a', glow: '#2a8f9e', far: '#0f6377', mid: '#0a4a5d', floor: '#e2bd7c', dune: '#c4935a', body: '#f26a3d', lite: '#ff9a63', dark: '#b93f26', cup: '#ffd9b0', eye: '#fff4dc', ink: '#0a2a38', pink: '#f0809a', rose: '#bd4a72', gold: '#ffc54d', kelp: '#7e9a36', stem: '#4f7a3a', pearl: '#fff6e2' };
/** A tapering arm through the given points, with suckers along one side. */
const tentacle = (points: number[][], wide: number, side: number, ink = reef.body) => {
  const line: number[][] = [], n = points.length;
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < 7; j++) {
    const t = j / 7, [a, b, c, d] = [points[Math.max(0, i - 1)]!, points[i]!, points[i + 1]!, points[Math.min(n - 1, i + 2)]!];
    line.push([0, 1].map(k => .5 * (2 * b[k]! + (c[k]! - a[k]!) * t + (2 * a[k]! - 5 * b[k]! + 4 * c[k]! - d[k]!) * t * t + (3 * b[k]! - a[k]! - 3 * c[k]! + d[k]!) * t ** 3)));
  }
  let up = '', down = '', cups = ''; const m = line.length - 1;
  line.forEach(([x, y], i) => {
    const [p, q] = [line[Math.max(0, i - 1)]!, line[Math.min(m, i + 1)]!], dx = q[0]! - p[0]!, dy = q[1]! - p[1]!, long = Math.hypot(dx, dy) || 1, w = wide * (1 - i / m) ** .8 / 2 + 2.5, nx = -dy / long, ny = dx / long;
    up += `L${round(x! + nx * w)} ${round(y! + ny * w)}`; down = `L${round(x! - nx * w)} ${round(y! - ny * w)}` + down;
    if (i > 1 && i < m - 1 && i % 2) cups += `<circle cx="${round(x! + nx * w * side * .5)}" cy="${round(y! + ny * w * side * .5)}" r="${Math.max(2, round(w * 3) / 10)}"/>`;
  });
  return `<path fill="${ink}" d="M${up.slice(1)}${down}Z"/><g fill="${reef.cup}">${cups}</g>`;
};
const suitCuts = ['M-7 20Q-1 12-2 5-20 14-22-2-20-14-9-13-12-30 0-31 12-30 9-13 20-14 22-2 20 14 2 5 1 12 7 20Z', 'M0-28 20 0 0 28-20 0Z', 'M0 25C-5 14-27 3-25-13-20-29-4-24 0-12 4-24 20-29 25-13 27 3 5 14 0 25Z', 'M0-28C-4-14-25-4-24 9-19 20-6 15-2 7Q-2 15-8 21H8Q2 15 2 7C6 15 19 20 24 9 25-4 4-14 0-28Z'];
const pearl = (x: number, y: number, i: number, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><circle r="38" fill="${reef.ink}" opacity=".35" cy="4"/><circle r="36" fill="${reef.pearl}"/><path fill="#fff" d="M-28-6Q-22-28 2-29-16-20-20-2Z"/><path fill="${i === 1 || i === 2 ? '#d23a2c' : reef.ink}" transform="scale(.8)" d="${suitCuts[i]}"/></g>`;
const octopus = `${tentacle([[720, 420], [640, 456], [540, 458], [420, 474], [330, 446], [330, 404], [364, 396]], 50, 1, reef.dark)}${tentacle([[880, 420], [960, 456], [1060, 458], [1180, 474], [1270, 446], [1270, 404], [1236, 396]], 50, -1, reef.dark)}
  ${tentacle([[738, 400], [640, 420], [560, 402], [514, 340], [522, 296], [560, 292]], 50, 1)}${tentacle([[862, 400], [960, 420], [1040, 402], [1086, 340], [1078, 296], [1040, 292]], 50, -1)}
  ${tentacle([[748, 384], [676, 372], [634, 322], [640, 262], [672, 236], [694, 254]], 46, 1)}${tentacle([[852, 384], [924, 372], [966, 322], [960, 262], [928, 236], [906, 254]], 46, -1)}
  <path fill="${reef.body}" d="M712 392Q668 330 690 262 716 190 800 188 884 190 910 262 932 330 888 392 866 430 800 432 734 430 712 392Z"/><path fill="${reef.lite}" d="M700 300Q702 218 790 200 734 224 726 300 722 352 742 390 706 360 700 300Z"/><path fill="${reef.dark}" d="M888 392Q932 330 910 262 900 226 872 208 894 252 888 312 884 366 844 428 874 420 888 392Z"/>
  ${dot(812, 214, 9, reef.lite)}${dot(840, 232, 6, reef.lite)}${dot(778, 226, 5, reef.lite)}${dot(860, 256, 5, reef.dark)}
  <ellipse cx="762" cy="334" rx="29" ry="33" fill="${reef.eye}"/><ellipse cx="838" cy="334" rx="29" ry="33" fill="${reef.eye}"/><ellipse cx="770" cy="338" rx="15" ry="20" fill="${reef.ink}"/><ellipse cx="830" cy="328" rx="15" ry="20" fill="${reef.ink}"/>${dot(765, 330, 5, reef.eye)}${dot(825, 320, 5, reef.eye)}<path stroke="${reef.dark}" stroke-width="7" stroke-linecap="round" d="M728 296q26-16 54-4M820 284q30-6 50 14"/><path stroke="${reef.ink}" stroke-width="6" stroke-linecap="round" d="M776 386q26 18 54-6"/>
  ${tentacle([[752, 414], [716, 456], [650, 476], [600, 458], [606, 426], [634, 432]], 48, 1)}${tentacle([[848, 414], [884, 456], [950, 476], [1000, 458], [994, 426], [966, 432]], 48, -1)}`;
const fish = (x: number, y: number, k: number, ink: string, turn = 1) => `<g transform="translate(${x} ${y}) scale(${k * turn} ${k})"><path fill="${ink}" d="M34 0Q14-22-14-12L-34-20-28 0-34 20-14 12Q14 22 34 0Z"/><path fill="${reef.pearl}" d="M4-14q8 14 0 28l-8-1q6-13 0-26Z"/><circle cx="20" cy="-3" r="3" fill="${reef.ink}"/></g>`;
const bubbles = (x: number, y: number, n: number) => `<g stroke="${reef.pearl}" stroke-width="2.5" stroke-opacity=".7">${repeat(n, i => `<circle cx="${x + ((i * 23) % 34) - 17}" cy="${y - i * 27}" r="${4 + (i * 5) % 8}"/>`)}</g>`;
const kelp = (x: number, y: number, h: number, ink: string) => `<path fill="${ink}" d="M${x} ${y}${repeat(round(h / 34), i => `q${i % 2 ? 16 : -16}-17 0-34`)}q8 12 5 34${repeat(round(h / 34) - 1, i => `q${i % 2 ? -14 : 18} 17 2 34`)}Z"/>${repeat(round(h / 34) - 1, i => `<path fill="${ink}" d="M${x} ${y - 30 - i * 34}q${i % 2 ? 30 : -30}-4 ${i % 2 ? 42 : -42}-26q${i % 2 ? -30 : 30}-2 ${i % 2 ? -42 : 42} 26Z"/>`)}`;
const coral = (x: number, y: number, k: number, ink: string, turn = 1) => `<path stroke="${ink}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" transform="translate(${x} ${y}) scale(${k * turn} ${k})" d="M0 0V-52Q0-84-26-96V-128M0-52Q4-78 32-84V-118M-26-96Q-52-96-56-124M32-84Q58-82 62-108M0-30Q-36-36-46-66M0-24Q34-28 50-54M0-70V-140"/>`;
const chest = `<g transform="translate(1398 452)"><path fill="#6b3a1c" d="M-60 0V-42H60V0Z"/><path fill="#8f5529" d="M-66-44Q-74-92-46-104H50Q78-92 66-60L62-44Z"/><path fill="${reef.gold}" d="M-56-42Q-40-66-20-54-6-74 14-58 34-70 56-42ZM-60-42H60v7H-60ZM-10-42h20v20h-20ZM-50-103h10v58h-10Zm84 0h10v58H34Z"/><path fill="${reef.ink}" d="M-3-34h6v8h-6Z"/>${dot(-30, -52, 6, reef.pearl)}${dot(26, -58, 6, reef.pearl)}</g>`;
const seabed = `<rect width="1600" height="500" fill="${reef.sky}"/><path fill="${reef.ray}" d="M260 0h150L250 500H-20ZM620 0h110l-40 500H440ZM940 0h170l200 500h-240ZM1330 0h110l240 500h-140Z"/><path fill="${reef.far}" d="M0 330q110-60 220-30t170 50 260 30 330 0 270-60 350 20v160H0Z"/>${dot(800, 318, 176, reef.glow)}
  <path fill="${reef.mid}" d="M0 392q60-70 130-54t110 60 180 24h780q60-60 130-70t120-46 150 20v174H0Z"/>${bubbles(596, 220, 6)}${bubbles(1018, 206, 5)}${bubbles(1240, 330, 7)}${bubbles(262, 330, 6)}
  ${fish(448, 236, .9, reef.gold)}${fish(392, 268, .62, reef.gold)}${fish(376, 222, .5, reef.gold)}${fish(1180, 224, 1, reef.pink, -1)}${fish(1250, 256, .7, reef.pink, -1)}${fish(1130, 176, .6, reef.pink, -1)}${fish(250, 160, .7, reef.gold)}${fish(1440, 236, .8, reef.gold, -1)}
  <path fill="${reef.dune}" d="M0 452q260-28 560-6t560-2 480 0v56H0Z"/>${kelp(212, 480, 238, reef.stem)}${kelp(262, 482, 170, reef.kelp)}${kelp(1500, 480, 250, reef.stem)}${kelp(1556, 484, 180, reef.kelp)}${coral(120, 478, 1.14, reef.pink)}${coral(1290, 474, .72, reef.pink, -1)}${chest}
  ${octopus}${pearl(566, 262, 0)}${pearl(1034, 262, 3)}${pearl(708, 228, 1, .86)}${pearl(892, 228, 2, .86)}
  <path fill="${reef.floor}" d="M0 478q200-14 420-2t380 6 400-6 400 0v24H0Z"/>${coral(56, 496, .8, reef.rose, -1)}${coral(1572, 494, .7, reef.rose)}${kelp(24, 492, 180, reef.kelp)}<path fill="${reef.gold}" d="M356 466l7 11 13 1-9 9 3 13-14-6-13 7 3-14-10-9 13-2ZM1222 470l6 9 11 1-8 8 2 11-11-5-11 6 2-12-8-8 11-1Z"/>`;
const octoMark = `<path fill-rule="evenodd" d="M0-92Q46-90 50-44 52-18 38 0 62 14 82-6 92-18 84-30L94-36Q108-14 90 8 66 32 32 18 36 46 66 48 80 48 80 34H92Q92 62 66 62 30 62 18 28 12 60 34 84L24 92Q0 66 0 34 0 66-24 92L-34 84Q-12 60-18 28-30 62-66 62-92 62-92 34H-80Q-80 48-66 48-36 46-32 18-66 32-90 8-108-14-94-36L-84-30Q-92-18-82-6-62 14-38 0-52-18-50-44-46-90 0-92ZM-18-44A11 11 0 0 0-18-22 11 11 0 0 0-18-44ZM18-44A11 11 0 0 0 18-22 11 11 0 0 0 18-44Z"/>`;

/** Suckers and slow swell. */
const swell = tile(180, 120, '<g stroke="#bff0ea" stroke-opacity=".12" stroke-width="2"><path d="M0 20Q22 6 45 20T90 20 135 20 180 20M0 80Q22 66 45 80T90 80 135 80 180 80"/><circle cx="45" cy="50" r="13"/><circle cx="45" cy="50" r="6"/><circle cx="135" cy="50" r="9"/><circle cx="135" cy="50" r="4"/><circle cx="0" cy="110" r="9"/><circle cx="0" cy="110" r="4"/><circle cx="180" cy="110" r="9"/><circle cx="180" cy="110" r="4"/><circle cx="90" cy="110" r="13"/><circle cx="90" cy="110" r="6"/></g>');

/* ---------- Color Rush: four balloons off the line ---------- */
const race = { sky: '#a9dbe6', low: '#d8eeea', haze: '#fdeecf', cloud: '#fffaf0', far: '#e8b79a', rock: '#dd9270', shade: '#b56a52', cap: '#8a4a40', field: '#6f9d6a', ground: '#4b7a5c', ink: '#24393c', basket: '#a8672f', weave: '#6d3d1a', cream: '#fff7dd' };
// Each balloon flies the emblem its color has on the cards.
const crews = [
  ['#dc4a3d', '#f4816a', '#a42c2b', 'M20 0 24 11 34 6 29 16 40 20 29 24 34 34 24 29 20 40 16 29 6 34 11 24 0 20 11 16 6 6 16 11Z'],
  ['#1f70b4', '#569fd6', '#134e87', 'M20 0Q22 6 32 16C50 42-10 49 8 16Q18 6 20 0Z'],
  ['#ffc034', '#ffe08a', '#dc8f17', 'M1 20 11 3H29L39 20 29 37H11Z'],
  ['#43874c', '#7fb873', '#2a6038', 'M20 1 35 20H29L40 34H24V39H16V34H0L11 20H5Z'],
] as const;
const balloon = (x: number, y: number, k: number, i: number, turn = 0) => { const [ink, lite, dark, cut] = crews[i]!; return `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})">
  <path stroke="${race.ink}" stroke-width="2" d="M-15 72-11 104M15 72 11 104M0 74V104"/><path fill="${race.basket}" d="M-14 102H14L11 122H-11Z"/><path fill="${race.weave}" d="M-16 100H16V105H-16ZM-12 111H12V114H-12Z"/><circle cx="-5" cy="95" r="5" fill="${race.ink}"/><circle cx="6" cy="94" r="5" fill="${race.ink}"/>
  <path fill="${ink}" d="M0-72Q70-70 70-6 68 34 18 74H-18Q-68 34-70-6-70-70 0-72Z"/><path fill="${dark}" d="M0-72Q70-70 70-6 68 34 18 74H8Q46 34 48-6 46-62 0-72Z"/><path fill="${lite}" d="M0-72Q-70-70-70-6-68 34-18 74H-10Q-50 34-52-6-48-60 0-72Z"/><path stroke="${dark}" stroke-width="2" d="M0-72Q-24-50-25-6-24 38-6 74M0-72Q24-50 25-6 24 38 6 74"/>
  <path fill="${race.cream}" d="M-66 16Q0 36 66 16L62 28Q0 48-62 28Z"/><path fill="${race.cream}" transform="translate(-29 -52) scale(1.45)" d="${cut}"/><path fill="${dark}" d="M-18 74H18L15 82H-15Z"/></g>`; };
const chimney = (x: number, y: number, h: number, w: number) => `<path fill="${race.rock}" d="M${x - w} ${y}Q${x - w * .6} ${y - h * .5} ${x - w * .3} ${y - h}H${x + w * .3}Q${x + w * .6} ${y - h * .5} ${x + w} ${y}Z"/><path fill="${race.shade}" d="M${x + w} ${y}Q${x + w * .6} ${y - h * .5} ${x + w * .3} ${y - h}H${x + 1}Q${x + w * .2} ${y - h * .4} ${x + w * .2} ${y}Z"/><path fill="${race.cap}" d="M${x - w * .48} ${y - h + 4}Q${x - w * .3} ${y - h - w * .7} ${x + 2} ${y - h - w * .8} ${x + w * .4} ${y - h - w * .5} ${x + w * .5} ${y - h + 4}Z"/>`;
const doors = (...spots: number[][]) => `<path fill="${race.cap}" d="${spots.map(([x, y]) => pane(x!, y!, 9, 16)).join('')}"/>`;
const cappadocia = `<rect width="1600" height="500" fill="${race.sky}"/><path fill="${race.low}" d="M0 224q400-36 800-12t800-14v302H0Z"/><path fill="${race.haze}" d="M0 330q400-24 820-8t780-10v188H0Z"/>${cloud(40, 236, 250, race.cloud)}${cloud(1120, 160, 260, race.cloud)}${cloud(430, 152, 200, race.cloud)}${cloud(1420, 282, 220, race.cloud)}${cloud(560, 356, 170, race.cloud)}${cloud(1160, 352, 190, race.cloud)}
  ${balloon(300, 186, .4, 2)}${balloon(1352, 190, .46, 1)}${balloon(1010, 142, .32, 0)}${balloon(640, 148, .3, 3)}${balloon(150, 302, .5, 3)}${balloon(1474, 330, .56, 0)}${balloon(226, 356, .34, 0)}${balloon(1276, 330, .34, 2)}
  <path fill="${race.far}" d="M0 420 70 392h150l60-22h130l50 26h200l70-16h140l60 18h180l60-30h140l60 22h230v110H0Z"/>${[[70, 440, 78, 26], [126, 444, 54, 20], [330, 440, 96, 28], [386, 444, 62, 22], [462, 446, 44, 18], [1090, 444, 58, 20], [1146, 442, 92, 28], [1206, 446, 52, 20], [1392, 442, 100, 30], [1450, 446, 66, 24], [1560, 444, 84, 28]].map(([x, y, h, w]) => chimney(x!, y!, h!, w!)).join('')}${doors([322, 414], [334, 390], [62, 418], [1138, 416], [1150, 390], [1384, 414], [1398, 384], [1552, 418])}
  <path fill="${race.field}" d="M0 446q240-26 520-10t560-2 520-2v68H0Z"/><path fill="#e3c06a" d="M560 452l120-12 90 8-110 14Zm330-6 110-10 100 10-90 14ZM196 458l100-10 60 8-80 12Z"/><path fill="${race.ground}" d="M0 470q260-22 560-4t560 0 480-2v36H0Z"/>${repeat(22, i => { const x = i < 11 ? 20 + i * 44 : 1100 + (i - 11) * 46, h = 34 + (i * 13) % 30; return `<path fill="${i % 3 ? '#35604c' : '#2a4f42'}" d="M${x} 488q-${round(h * .22)}-${round(h * .4)} 0-${h} ${round(h * .22)} ${round(h * .6)} 0 ${h}Z"/>`; })}
  ${balloon(512, 330, .98, 0, -5)}${balloon(708, 292, 1.12, 2, 4)}${balloon(912, 326, 1.04, 1, -3)}${balloon(1098, 286, .92, 3, 5)}`;
const balloonMark = `<path fill-rule="evenodd" d="M0-96Q66-94 66-34 64 8 18 48H-18Q-64 8-66-34-66-94 0-96ZM-30-34 -13-62H13L30-34 13-6H-13ZM-16 54H16L13 62H-13ZM-14 68H14L11 90H-11Z"/>`;
/** The floor of the basket: willow, over and under. */
const wicker = tile(56, 56, `<path fill="#120802" fill-opacity=".34" d="M0 0H56V56H0Z"/>${repeat(12, i => { const down = i > 5, k = i % 6, x = k < 3 ? 0 : 28, y = (k < 3 ? 0 : 28) + 1 + (k % 3) * 9; const [a, b, w, h] = down ? [28 - x + 1 + (k % 3) * 9, k < 3 ? 1 : 29, 8, 26] : [x + 1, y, 26, 8]; return `<rect x="${a}" y="${b}" width="${w}" height="${h}" rx="3" fill="#ffd79a" fill-opacity=".13"/><path stroke="#fff0d2" stroke-opacity=".16" stroke-width="1.5" stroke-linecap="round" d="M${a + 3} ${b + 2.5}${down ? 'v20' : 'h20'}"/>`; })}`);

/* ---------- Five Card Draw: the only street in town ---------- */
const west = { sky: '#4f8f8e', low: '#9cc3a4', haze: '#f7d9a0', sun: '#fff0c4', mesa: '#c9562f', lit: '#ee8a4c', dark: '#94361f', far: '#dd9a63', dust: '#e3a765', road: '#c98748', sage: '#6f8f68', brush: '#41644e', ink: '#2a1a1c', wood: '#8a4a26', plank: '#6b351b', cream: '#fff1d0', shade: '#d9b27c', teal: '#2f7a78', gold: '#ffc85a', red: '#d0432a' };
const butte = (x: number, y: number, w: number, h: number) => { const at = (a: number, b: number) => `${round(x + a * w)} ${round(y - b * h)}`; return `<path fill="${west.mesa}" d="M${at(-.8, 0)}L${at(-.5, .4)} ${at(-.44, .46)} ${at(-.4, 1)} ${at(-.12, .97)} ${at(-.06, 1.04)} ${at(.3, 1)} ${at(.38, .9)} ${at(.42, .46)} ${at(.5, .38)} ${at(.8, 0)}Z"/><path fill="${west.lit}" d="M${at(-.4, 1)}L${at(-.12, .97)} ${at(-.15, .46)} ${at(-.3, .42)} ${at(-.52, 0)}H${round(x - .8 * w)}L${at(-.5, .4)} ${at(-.44, .46)}Z"/><path fill="${west.dark}" d="M${at(.3, 1)}L${at(.38, .9)} ${at(.42, .46)} ${at(.5, .38)} ${at(.8, 0)}H${round(x + .4 * w)}L${at(.24, .44)}ZM${at(.02, .94)}L${at(.05, .5)} ${at(-.02, .5)}ZM${at(.16, .92)}L${at(.17, .56)} ${at(.11, .56)}Z"/>`; };
const saguaro = (x: number, y: number, k: number, turn = 1) => `<g transform="translate(${x} ${y}) scale(${k * turn} ${k})"><path fill="${west.brush}" d="M-11 0V-46Q-44-46-46-74V-98Q-46-107-37-107T-28-98V-76Q-27-64-11-64V-130Q-11-144 0-144T11-130V-46Q28-47 29-60V-82Q29-91 38-91T47-82V-58Q46-28 11-27V0Z"/><path stroke="${west.sage}" stroke-width="3.5" stroke-linecap="round" d="M-5-132V-6M2-134V-4M-39-100V-76Q-38-58-20-55M35-84V-60Q34-42 18-38"/></g>`;
/** Windows, doors and a false front: one shop on the street. */
const shop = (x: number, y: number, w: number, h: number, wall: string, trim: string, windows: number, awning = '') => `<g transform="translate(${x} ${y})"><path fill="${wall}" d="M${-w / 2} 0V${-h}H${w / 2}V0Z"/><path fill="${west.ink}" opacity=".18" d="M${w * .3} 0V${-h}H${w / 2}V0Z"/><path fill="${trim}" d="M${-w / 2 - 7} ${-h - 8}H${w / 2 + 7}V${-h + 3}H${-w / 2 - 7}Z"/><path fill="${west.gold}" d="${repeat(windows, i => `M${round(-w / 2 + (i + .5) * w / windows) - 9} ${-h + 22}h18v26h-18Z`)}"/><path stroke="${west.ink}" stroke-width="2.5" d="${repeat(windows, i => `M${round(-w / 2 + (i + .5) * w / windows)} ${-h + 22}v26m-9-13h18`)}"/>
  <path fill="${west.ink}" d="M-12 0V-36H12V0ZM${-w / 2 + 9}-34H${-20}V-12H${-w / 2 + 9}ZM20-34H${w / 2 - 9}V-12H20Z"/><path fill="${west.gold}" d="M${-w / 2 + 12}-31H-23V-15H${-w / 2 + 12}ZM23-31H${w / 2 - 12}V-15H23Z"/>${awning ? `<path fill="${awning}" d="M${-w / 2 - 10} -40L${-w / 2 + 2}-58H${w / 2 - 2}L${w / 2 + 10}-40Z"/><path fill="${west.cream}" d="${repeat(5, i => { const a = -w / 2 + 2 + (i + .5) * (w - 4) / 5.5; return `M${round(a)}-58h${round(w / 12)}l2 18H${round(a - 4)}Z`; })}"/>` : ''}</g>`;
const tinyCard = (x: number, y: number, turn: number, i: number) => `<g transform="translate(${x} ${y}) rotate(${turn})"><rect x="-9" y="-14" width="18" height="27" rx="2.5" fill="${west.cream}" stroke="${west.ink}" stroke-width="1.5"/><path fill="${i === 1 || i === 2 ? west.red : west.ink}" transform="scale(.26)" d="${suitCuts[i]}"/></g>`;
const saloon = `<g transform="translate(800 446)"><path fill="${west.red}" d="M-104 0V-132H104V0Z"/><path stroke="${west.dark}" stroke-width="2" d="M-104-118H104M-104-104H104M-104-90H104M-104-76H104"/><path fill="${west.dark}" d="M66 0V-132H104V0Z" opacity=".55"/><path fill="${west.cream}" d="M-112-126V-140H-78V-158H-58V-188H58V-158H78V-140H112V-126Z"/><path fill="${west.wood}" d="M-52-182H52V-138H-52Z"/>${[-32, -16, 0, 16, 32].map((a, i) => tinyCard(a, round(-160 + Math.abs(i - 2) ** 2 * 1.6), (i - 2) * 11, [3, 1, 0, 2, 3][i]!)).join('')}<path fill="${west.cream}" d="M-64-194H64V-186H-64Z"/>
  <path fill="${west.gold}" d="M-86-116h26v34h-26Zm43 0h26v34h-26Zm60 0h26v34H17Zm43 0h26v34H60Z"/><path stroke="${west.ink}" stroke-width="2.5" d="M-73-116v34M-30-116v34M30-116v34M73-116v34M-86-99h26m17 0h26m34 0h26m17 0h26"/>
  <path fill="${west.plank}" d="M-122-74H122V-64H-122ZM-118-64h7V0h-7Zm76 0h7V0h-7Zm77 0h7V0h-7Zm76 0h7V0h-7Z"/><path stroke="${west.cream}" stroke-width="3" d="M-120-92H120M-114-92v18m19-18v18m19-18v18m19-18v18m19-18v18m19-18v18m19-18v18m19-18v18m19-18v18m19-18v18m19-18v18m19-18v18m19-18v18"/>
  <path fill="${west.gold}" d="M-24 0V-52H24V0ZM-98-50h40v30h-40Zm156 0h40v30H58Z"/><path fill="${west.wood}" d="M-23-10V-40Q-12-32-2-40V-10ZM23-10V-40Q12-32 2-40V-10Z"/><path stroke="${west.ink}" stroke-width="2.5" d="M-78-50v30M78-50v30M-98-35h40m116 0h40M-19-26H-6M6-26H19M-19-19H-6M6-19H19"/><path fill="${west.plank}" d="M-132-2H132V8H-132Z"/></g>`;
const waterTower = `<g transform="translate(1168 446)"><path stroke="${west.plank}" stroke-width="7" d="M-34 0-24-92M34 0 24-92M-31-26 27-64M31-26-27-64M-30-44H30"/><path fill="${west.wood}" d="M-36-90V-150H36V-90Z"/><path fill="${west.plank}" d="M12-90V-150H36V-90ZM-40-94H40V-86H-40Z"/><path stroke="${west.gold}" stroke-width="3" d="M-36-106H36M-36-134H36"/><path fill="${west.dark}" d="M-44-148 0-182 44-148Z"/></g>`;
const tumble = (x: number, y: number, r: number) => `<g transform="translate(${x} ${y})" stroke="${west.wood}" stroke-width="2.5"><circle r="${r}"/><path d="M${-r} 0Q0 ${-r} ${r} 0 0 ${r} ${-r} 0M0 ${-r}Q${r} 0 0 ${r} ${-r} 0 0 ${-r}M${-r * .7} ${-r * .7}L${r * .7} ${r * .7}M${r * .7} ${-r * .7}L${-r * .7} ${r * .7}"/></g>`;
const wagonWheel = (x: number, y: number, r: number) => `<g transform="translate(${x} ${y})" stroke="${west.plank}"><circle r="${r}" stroke-width="6"/><circle r="${round(r * .2)}" stroke-width="5"/><path stroke-width="4" d="${repeat(5, i => { const a = i * Math.PI / 5; return `M${round(r * Math.cos(a))} ${round(r * Math.sin(a))}L${round(-r * Math.cos(a))} ${round(-r * Math.sin(a))}`; })}"/></g>`;
const frontier = `<rect width="1600" height="500" fill="${west.sky}"/><path fill="${west.low}" d="M0 216q400-34 800-10t800-16v310H0Z"/><path fill="${west.haze}" d="M0 296q400-28 820-8t780-12v224H0Z"/>${rays(1052, 268, 72, '#ffe7a8')}${dot(1052, 268, 68, west.sun)}
  <path stroke="${west.haze}" stroke-width="7" stroke-linecap="round" d="M150 190h170m-110 15h210M600 158h130m-60 14h110M1290 176h180m-140 15h200"/>${bird(560, 218, .9, west.ink)}${bird(604, 200, .6, west.ink)}${bird(936, 210, .6, west.ink)}
  <path fill="${west.far}" d="M0 376 90 352h170l40-20h120l30 22h150l50-26h260l40 24h180l44-18h180l40 22h246v90H0Z"/>${butte(350, 402, 190, 158)}${butte(544, 400, 96, 118)}${butte(1348, 402, 214, 170)}${butte(1160, 400, 80, 96)}${butte(120, 404, 110, 84)}
  <path fill="${west.dust}" d="M0 400q400-18 800-6t800-6v112H0Z"/>${shop(610, 446, 118, 112, west.teal, west.cream, 3, west.red)}${shop(486, 446, 104, 84, west.shade, west.plank, 2)}${shop(986, 446, 116, 122, west.gold, west.plank, 3, west.teal)}${waterTower}${saloon}
  <path fill="${west.road}" d="M0 446h1600v54H0Z"/><path fill="${west.dust}" d="M300 456h340l-40 6H350Zm420 10h260l-44 6H770Zm360-8h220l-34 6h-150ZM60 470h200l-30 6H96Z"/>
  ${wagonWheel(420, 440, 22)}<path fill="${west.plank}" d="M1040 462v-30h6v30Zm62 0v-30h6v30ZM1034 436h80v6h-80Z"/>${tumble(708, 470, 13)}${tumble(1290, 456, 17)}${saguaro(256, 466, .98)}${saguaro(1416, 464, 1.04, -1)}${saguaro(1500, 470, .7)}${saguaro(60, 484, 1.3, -1)}${saguaro(1574, 488, 1.16)}
  <path fill="${west.brush}" d="M0 482q180-14 360 0 60 6 90 18H0Zm1600-2q-180-14-340 2-60 6-100 18h440Z"/>${repeat(26, i => `<path fill="${i % 2 ? west.sage : west.brush}" d="M${(i < 13 ? 14 : 1180) + (i % 13) * 32} 498q-20-8-18-22 10 4 12 12-4-16 4-26 8 10 6 26 4-12 14-14 0 16-18 24Z"/>`)}`;
const cactusMark = `<path d="M-14 92V24Q-60 24-62-14V-46Q-62-58-50-58T-38-46V-18Q-37 0-14 0V-78Q-14-96 0-96T14-78V24Q40 22 42 4V-26Q42-38 54-38T66-26V8Q64 48 14 48V92Z"/>`;
/** A bandana: dots and turned drops. */
const bandana = tile(120, 120, '<g fill="#fff3d0" fill-opacity=".12"><path fill-rule="evenodd" d="M42 6Q34 18 22 22 8 30 14 46 24 60 40 50 54 38 48 22 44 14 42 6ZM32 30Q42 32 38 40 30 48 23 40 22 32 32 30ZM78 114Q86 102 98 98 112 90 106 74 96 60 80 70 66 82 72 98 76 106 78 114ZM88 90Q78 88 82 80 90 72 97 80 98 88 88 90Z"/><circle cx="90" cy="30" r="5"/><circle cx="30" cy="90" r="5"/><circle cx="60" cy="60" r="3"/><circle cx="0" cy="60" r="3"/><circle cx="120" cy="60" r="3"/><circle cx="60" cy="0" r="3"/><circle cx="60" cy="120" r="3"/><circle cx="90" cy="14" r="2"/><circle cx="106" cy="30" r="2"/><circle cx="90" cy="46" r="2"/><circle cx="74" cy="30" r="2"/><circle cx="30" cy="74" r="2"/><circle cx="46" cy="90" r="2"/><circle cx="30" cy="106" r="2"/><circle cx="14" cy="90" r="2"/></g>');

/* ---------- Texas Hold'em: bluebonnets under the lone star ---------- */
const ranch = { sky: '#223f73', mid: '#4a639a', low: '#e8926a', ember: '#ffc071', sun: '#ffe6ad', far: '#8c5b62', hill: '#4a5272', field: '#2f5a5c', near: '#1f4550', ink: '#101f38', star: '#fff2c6', hide: '#a4502b', dark: '#74321c', white: '#fdeed3', horn: '#fff3dc', tip: '#5b3a2c', bloom: '#4f7fe0', pale: '#a9c4ff', leaf: '#3f7d5c', barn: '#b83a2a', wood: '#5a3426' };
const starCut = 'M0-10 2.4-3 10-3 4 1.5 6 9 0 4.5-6 9-4 1.5-10-3-2.4-3Z';
const longhorn = (x: number, y: number, k: number, turn = 1) => `<g transform="translate(${x} ${y}) scale(${k * turn} ${k})"><path stroke="${ranch.dark}" stroke-width="6" stroke-linecap="round" d="M-120-108Q-138-70-128-34"/><path fill="${ranch.dark}" d="M-96-56-92 0h20l2-50ZM-12-56-4 0h20l4-56Z"/><path fill="${ranch.hide}" d="M-122-112Q-60-128 0-120 40-120 52-92 54-60 30-50L22 0H0L-6-44Q-40-38-74-46L-80-44-88 0H-110L-114-56Q-128-86-122-112Z"/><path fill="${ranch.white}" d="M-88-118Q-54-124-34-120-24-96-50-84-80-82-88-118ZM-108-62Q-92-68-84-52L-90-28H-110ZM-20-60Q0-70 12-54L10-42-4-42Z"/>
  <path fill="${ranch.horn}" d="M22-124Q-20-122-52-146-70-162-78-190-66-172-42-160-10-144 24-142ZM72-124Q114-122 146-146 164-162 172-190 160-172 136-160 104-144 70-142Z"/><path fill="${ranch.tip}" d="M-52-146Q-70-162-78-190-68-174-52-165ZM146-146Q164-162 172-190 162-174 146-165Z"/>
  <path fill="${ranch.dark}" d="M24-122Q4-126-8-112 6-102 26-108ZM70-122Q90-126 102-112 88-102 68-108Z"/><path fill="${ranch.hide}" d="M24-140Q47-150 70-140 76-112 64-82 58-62 47-62 36-62 30-82 18-112 24-140Z"/><path fill="${ranch.white}" d="M42-142H53Q56-110 60-86 58-60 47-60 36-60 34-86 38-110 42-142Z"/><path fill="${ranch.dark}" d="M34-78Q47-90 60-78 60-58 47-57 34-58 34-78Z"/><circle cx="33" cy="-112" r="4.5" fill="${ranch.ink}"/><circle cx="62" cy="-112" r="4.5" fill="${ranch.ink}"/><circle cx="41" cy="-72" r="3" fill="${ranch.ink}"/><circle cx="53" cy="-72" r="3" fill="${ranch.ink}"/></g>`;
const windmill = (x: number, y: number, k: number) => `<g transform="translate(${x} ${y}) scale(${k})"><path stroke="${ranch.ink}" stroke-width="5" d="M-38 0-7-172M38 0 7-172M-32-36 26-68M32-36-26-68M-25-74 19-106M25-74-19-106M-18-110 12-136M18-110-12-136M-34-22H34M-27-66H27"/><path fill="${ranch.ink}" d="M0-184 60-196 74-214V-160L60-176 0-178Z"/><g transform="translate(-4 -181)">${repeat(14, i => `<path fill="${i % 2 ? ranch.white : '#e2c79c'}" transform="rotate(${round(i * 25.7)})" d="M-4-13-10-50H10L4-13Z"/>`)}<circle r="49" stroke="${ranch.ink}" stroke-width="2.5"/><circle r="11" fill="${ranch.barn}"/></g></g>`;
/** Bluebonnets: one bloom, white at the tip. */
const bonnet = (x: number, y: number, h: number, lean: number) => `<path stroke="${ranch.leaf}" stroke-width="3.5" d="M${x} ${y}l${lean}-${h}"/><g transform="translate(${x + lean} ${y - h}) scale(${round(h / 6) / 10})"><path fill="${ranch.bloom}" d="M0-26Q9-14 7-4 18-4 15 9 22 14 15 24 6 34 0 26-6 34-15 24-22 14-15 9-18-4-7-4-9-14 0-26Z"/><path fill="${ranch.pale}" d="M0-28Q8-18 4-8H-4Q-8-18 0-28ZM-10 2l8 1-4 4ZM3 14l8 2-6 3Z"/></g>`;
const ranchBarn = `<g transform="translate(1212 418)"><path fill="${ranch.barn}" d="M-70 0V-62L-52-96 0-120 52-96 70-62V0Z"/><path fill="#7f2420" d="M28 0V-107L52-96 70-62V0Z"/><path fill="${ranch.ink}" d="M-82-56-60-102 0-130 60-102 82-56 70-56 52-94 0-118-52-94-70-56Z"/><path fill="${ranch.white}" d="M-26 0V-46H26V0H20V-40H-20V0Z"/><path stroke="${ranch.white}" stroke-width="4" d="M-22-2 22-42M22-2-22-42"/><path fill="${ranch.star}" transform="translate(0 -76) scale(1.9)" d="${starCut}"/><path fill="#4d6275" d="M92 0V-96Q92-116 112-116T132-96V0Z"/><path fill="#6d8595" d="M92 0V-96Q92-116 108-116V0Z"/></g>`;
const texas = `<rect width="1600" height="500" fill="${ranch.sky}"/>${repeat(38, i => dot((i * 617) % 1600, 12 + (i * i * 43) % 210, i % 6 ? 1.5 : 2.5, i % 3 ? '#a9bbdc' : ranch.star))}<path fill="${ranch.mid}" d="M0 252q400-40 800-14t800-16v278H0Z"/><path fill="#a9727a" d="M0 306q400-26 800-8t800-10v212H0Z"/><path fill="${ranch.low}" d="M0 338q400-22 800-6t800-8v176H0Z"/><path fill="${ranch.ember}" d="M0 370q420-14 820-2t780-6v138H0Z"/>
  ${dot(800, 232, 58, '#31538c')}${dot(800, 232, 38, '#4a6ea6')}<path fill="${ranch.star}" transform="translate(800 232) scale(3.3)" d="${starCut}"/><path fill="${ranch.sun}" d="M884 384a76 76 0 0 1 152 0Z"/>
  <path fill="${ranch.far}" d="M0 384q120-30 260-16t220-10 200 16 240 4 240-6 220-14 220 14v128H0Z"/><path fill="${ranch.hill}" d="M0 408q200-24 420-10t420-2 400-6 360 2v108H0Z"/><path fill="${ranch.field}" d="M0 428q260-22 560-8t560-4 480 0v84H0Z"/>${ranchBarn}${windmill(560, 440, 1.06)}
  <g transform="translate(1424 424)"><path stroke="${ranch.ink}" stroke-width="7" d="M-26 0 0-58 26 0M-17-20H17"/><path fill="${ranch.ink}" d="M-58-78 52-56 50-44-60-66ZM-58-92Q-82-76-72-48L-60-46Q-66-66-50-74ZM40-42h20v42H40Z"/></g>
  ${longhorn(790, 462, 1.02)}${longhorn(1040, 452, .66, -1)}${longhorn(366, 446, .56)}
  <path fill="${ranch.wood}" d="${repeat(17, i => i > 5 && i < 10 ? '' : `M${28 + i * 97} 480v-60h9v60Z`)}"/><path stroke="${ranch.ink}" stroke-width="2.5" d="M0 430H526M0 446H526M998 430H1600M998 446H1600"/><path fill="${ranch.near}" d="M0 462q220-14 440 0t360 8 400-10 400 2v40H0Z"/>
  ${repeat(32, i => { const x = i < 16 ? 8 + i * 43 : 926 + (i - 16) * 44; return bonnet(x, 502, 28 + (i * 17) % 30 + (x < 330 || x > 1290 ? 20 : 0), (i % 5) * 3 - 6); })}`;
const loneStar = `<path fill-rule="evenodd" d="M0-98A98 98 0 0 1 0 98 98 98 0 0 1 0-98ZM0-86A86 86 0 0 0 0 86 86 86 0 0 0 0-86ZM0-74 17-23H71L28 9 44 60 0 29-44 60-28 9-71-23H-17Z"/>`;
/** Denim twill, with a double seam in saddle thread. */
const denim = `repeating-linear-gradient(118deg, #ffffff12 0 1.2px, transparent 1.6px 5px), repeating-linear-gradient(28deg, #00000012 0 1px, transparent 1.4px 6px), ${tile(340, 12, '<path stroke="#f0a04a" stroke-opacity=".5" stroke-width="2" stroke-linecap="round" d="M20 2V9M30 2V9"/><path stroke="#00000055" stroke-width="2" d="M25 0V12"/>')}`;

/* ---------- Seven Card Stud: seven of them, before breakfast ---------- */
const stable = { sky: '#8fc6bd', low: '#cfe5c8', haze: '#f8efc9', sun: '#fffbe6', far: '#a5cda6', hill: '#6fae88', field: '#43876a', turf: '#2d6d58', near: '#1c4d45', ink: '#17302f', fence: '#fffaf0', post: '#d9dccb', barn: '#c23f2b', dark: '#8a281e', roof: '#33454e', oak: '#2f6f55', leaf: '#66a56b' };
const horse = (x: number, y: number, k: number, coat: string, shade: string, mane: string) => `<g transform="translate(${x} ${y}) scale(${k})"><path fill="${shade}" d="M-34-62-54-40-78-14-94-9-92 0-74-2-44-28-14-50ZM22-54 48-44 58-26 42-10 44-2 54-4 72-28 58-54 40-62Z"/><path fill="${mane}" d="M-60-92Q-92-112-124-96-146-88-158-98-150-72-122-74-94-74-62-70Z"/>
  <path fill="${coat}" d="M122-104 118-114 98-130 95-144 87-134Q66-128 46-104 22-94-4-92-30-98-50-94-66-90-70-72-70-60-88-48L-114-26-128-22-126-12-108-14-78-34-48-48Q-24-46 0-50 20-52 36-54L62-52 94-34 110-34 112-44 100-44 72-64 60-70Q66-88 84-98L104-92 116-95Z"/><path fill="${shade}" d="M-48-48Q-24-46 0-50 20-52 36-54L62-52 72-64 60-70Q30-62-4-62-40-62-60-66L-70-60-78-34Z"/>
  <path fill="${mane}" d="M95-138 87-134Q66-128 46-104L20-98Q8-106-8-104 12-116 26-116 18-124 6-126 30-132 44-126 40-136 32-142 56-142 66-134 70-142 86-142Z"/><circle cx="100" cy="-118" r="2.8" fill="${stable.ink}"/><path fill="${stable.ink}" d="M-128-22l2 10-8 1-4-9ZM110-34l2-10 9 2-2 9ZM-94-9l2 9-9 1-2-8ZM42-10l2 8-8 0-2-7Z"/></g>`;
const herd = [['#8a4526', '#5f2c18', '#2a1712'], ['#f3ead6', '#cdbfa3', '#b9a988'], ['#3a2a2a', '#241818', '#140d0e'], ['#c26a30', '#8f4720', '#f4d9a0'], ['#9aa3a5', '#6f7a7e', '#4c565b'], ['#e0a850', '#b57c2e', '#fff0cc'], ['#6b3320', '#472013', '#1f100c']] as const;
const oak = (x: number, y: number, k: number) => `<g transform="translate(${x} ${y}) scale(${k})"><path fill="${stable.ink}" d="M-12 0Q-2-40-10-70L-40-96l6-6L-4-82 0-110h8L10-80 38-104l6 6L14-66Q8-34 16 0Z"/>${([[-50, -112, 40], [-14, -146, 46], [38, -140, 42], [62, -106, 34], [4, -106, 40], [-76, -88, 24]] as const).map(([a, b, r]) => puff(a, b, r, stable.oak, stable.leaf)).join('')}</g>`;
const stables = `<g transform="translate(1262 404)"><path fill="${stable.barn}" d="M-150 0V-52H150V0Z"/><path fill="${stable.dark}" d="M92 0V-52H150V0Z"/><path fill="${stable.roof}" d="M-164-48-138-84H138L164-48Z"/><path fill="${stable.barn}" d="M-44 0V-76L0-112 44-76V0Z"/><path fill="${stable.roof}" d="M-58-70 0-120 58-70 48-64 0-106-48-64Z"/><path fill="${stable.fence}" d="M-12-122V-140H12V-122ZM-18 0V-44H18V0H12V-38H-12V0Z"/><path fill="${stable.roof}" d="M-18-138 0-158 18-138Z"/><path stroke="${stable.ink}" stroke-width="2.5" d="M0-156v-18m-10 4H10"/><path fill="${stable.ink}" d="M-136-38h22v24h-22Zm40 0h22v24h-22Zm148 0h22v24H52Zm44 0h22v24H96Z"/><path fill="${stable.fence}" d="M-138-40h26v5h-26Zm40 0h26v5h-26Zm148 0h26v5H50Zm44 0h26v5H94Z"/>${dot(0, -66, 8, stable.fence)}</g>`;
const whiteFence = (y: number, h: number, step: number) => `<path fill="${stable.fence}" d="M0 ${y - h}H1600v${round(h * .15)}H0ZM0 ${round(y - h * .7)}H1600v${round(h * .15)}H0ZM0 ${round(y - h * .4)}H1600v${round(h * .15)}H0Z"/><path fill="${stable.post}" d="${repeat(Math.ceil(1600 / step), i => `M${14 + i * step} ${y}v${-h - 6}h${round(h * .17)}V${y}Z`)}"/>`;
const bluegrass = `<rect width="1600" height="500" fill="${stable.sky}"/><path fill="${stable.low}" d="M0 208q400-36 800-12t800-14v318H0Z"/><path fill="${stable.haze}" d="M0 294q400-28 820-8t780-12v226H0Z"/>${rays(628, 278, 76, '#ffe9a6')}${dot(628, 278, 72, stable.sun)}${cloud(150, 212, 220, stable.haze)}${cloud(900, 188, 240, stable.haze)}${cloud(1340, 220, 200, stable.haze)}
  ${bird(760, 224, .9, stable.ink)}${bird(806, 206, .6, stable.ink)}${bird(846, 228, .5, stable.ink)}<path fill="${stable.far}" d="M0 344q150-56 340-34t330 22 330-34 330-8 270 18v192H0Z"/><path fill="${stable.hill}" d="M0 376q200-48 420-22t420 6 400-20 360 0v160H0Z"/>${repeat(12, i => puff(380 + i * 62, 366 - (i * 17) % 9, 10 + (i * 7) % 9, stable.oak, stable.leaf))}
  <path fill="${stable.field}" d="M0 402q260-26 560-10t560-6 480 0v114H0Z"/>${stables}${oak(1040, 412, .62)}${oak(1470, 414, .84)}${oak(236, 414, .96)}${oak(98, 420, 1.1)}${whiteFence(424, 38, 74)}
  <path fill="${stable.turf}" d="M0 420q400-12 800-2t800-4v86H0Z"/><path fill="${stable.field}" d="M80 446h260l-44 6H130Zm440-10h330l-60 6H570Zm500 14h280l-50 6h-190Z"/><path fill="#cdbf94" opacity=".5" d="M330 470q60-14 130-6t120-2 140 6 150-4 150 6 170-4 100 8q-60 10-180 8t-280 2-320-2-180-12Z"/>
  ${herd.map(([a, b, c], i) => horse(398 + i * 136, [462, 470, 458, 472, 462, 470, 460][i]!, [.76, .8, .74, .84, .76, .82, .76][i]!, a, b, c)).join('')}
  <path fill="${stable.near}" d="M0 480q180-10 400 2t400 6 420-8 380-2v24H0Z"/>${repeat(26, i => `<path stroke="${i % 3 ? stable.near : stable.leaf}" stroke-width="3.5" stroke-linecap="round" d="M${10 + i * 62} 496q${(i % 5) - 2}-10 ${(i % 7) * 3 - 9}-${14 + (i * 7) % 14}"/>`)}`;
const horseshoe = `<path fill-rule="evenodd" d="M0-92Q72-92 72-14 72 40 50 74L62 78 58 94H20L24 72Q42 40 42-10 42-60 0-60T-42-10Q-42 40-24 72L-20 94H-58L-62 78-50 74Q-72 40-72-14-72-92 0-92ZM0-80A5 5 0 0 0 0-70 5 5 0 0 0 0-80ZM-44-60A5 5 0 0 0-44-50 5 5 0 0 0-44-60ZM44-60A5 5 0 0 0 44-50 5 5 0 0 0 44-60ZM-58-16A5 5 0 0 0-58-6 5 5 0 0 0-58-16ZM58-16A5 5 0 0 0 58-6 5 5 0 0 0 58-16ZM-50 28A5 5 0 0 0-50 38 5 5 0 0 0-50 28ZM50 28A5 5 0 0 0 50 38 5 5 0 0 0 50 28Z"/>`;
/** Saddle leather, quilted in waxed thread. */
const quilt = tile(84, 84, '<path stroke="#1c0a04" stroke-opacity=".34" stroke-width="3" d="M0 42 42 0 84 42 42 84Z"/><path stroke="#ffe0ae" stroke-opacity=".26" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="5 5" d="M0 45.5 45.5 0M38.5 0 84 45.5M84 38.5 38.5 84M45.5 84 0 38.5"/>');

export const cards: Scenes = {
  klondike: {
    sky: north.sky, land: yukon, cloth: '#0d4537', lit: '#1d7559', rim: '#5d3a22', plate: '#08262b',
    weave: felt, mark: pickaxe, perch: true,
  },
  freecell: {
    sky: comb.sky, land: raise(18, '#2f6b4d', apiary), cloth: '#6b3f0a', lit: '#99651a', rim: '#4a2a0c', plate: '#38200a',
    weave: wax, mark: honeybee, perch: true,
  },
  spider: {
    sky: hush.sky, land: vigil, cloth: '#1f2428', lit: '#454d52', rim: '#a65a22', plate: '#111417',
    weave: cobweb, mark: spiderMark, perch: true,
  },
  golf: {
    sky: links.sky, land: raise(26, '#3f7d3c', seaside), cloth: '#2f5a1c', lit: '#4b7b2b', rim: '#dcc083', plate: '#17330f',
    weave: turf, mark: golfMark, perch: true,
  },
  blackjack: {
    sky: delta.sky, land: raise(40, '#081319', bayou), cloth: '#6d150f', lit: '#a62b1c', rim: '#c4923f', plate: '#2c0a08',
    weave: fans, mark: paddle, perch: true,
  },
  pyramid: {
    sky: nile.sky, land: raise(26, '#1b5f8c', giza), cloth: '#122c66', lit: '#2356a0', rim: '#d9a441', plate: '#0b1b42',
    weave: starry, mark: ankh, perch: true,
  },
  tripeaks: {
    sky: alp.sky, land: alps, cloth: '#0b4d55', lit: '#14787b', rim: '#7a4a2c', plate: '#07333a',
    weave: contours, mark: threePeaks, perch: true,
  },
  pairs: {
    sky: savanna.sky, land: raise(36, '#34170d', waterhole), cloth: '#74300f', lit: '#a84d1f', rim: '#3a1c10', plate: '#361508',
    weave: mudcloth, mark: elephantMark, perch: true,
  },
  eights: {
    sky: reef.sky, land: raise(36, '#d3ab69', seabed), cloth: '#07384c', lit: '#0f6076', rim: '#e2bd7c', plate: '#082531',
    weave: swell, mark: octoMark, perch: true,
  },
  color: {
    sky: race.sky, land: raise(14, '#4b7a5c', cappadocia), cloth: '#5a3a1a', lit: '#8a602f', rim: '#a8672f', plate: '#26190c',
    weave: wicker, mark: balloonMark, perch: true,
  },
  draw: {
    sky: west.sky, land: raise(24, '#41644e', frontier), cloth: '#30503f', lit: '#527a5f', rim: '#7a3d1f', plate: '#1c2f27',
    weave: bandana, mark: cactusMark, perch: true,
  },
  holdem: {
    sky: ranch.sky, land: raise(36, '#1f4550', texas), cloth: '#24405f', lit: '#41678c', rim: '#a86a35', plate: '#14263d',
    weave: denim, mark: loneStar, perch: true,
  },
  stud: {
    sky: stable.sky, land: raise(46, '#1c4d45', bluegrass), cloth: '#54250f', lit: '#874522', rim: '#2e150a', plate: '#2c1409',
    weave: quilt, mark: horseshoe, perch: true,
  },
};
