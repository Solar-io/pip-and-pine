// The pond and everything round it. Still parts are drawn once; whatever moves is a layer of its own
// that only slides, turns or fades, so a slow phone keeps up. Colors all come from hours.ts.
import { el } from '../../journeys/table';
import type { Corner, Critter } from '../types';
import { CRITTERS, draw } from './critters';
import { type Light, shine } from './hours';
import { CAMPS, HEIGHT, HUB, NEST, NESTS, type Spot, stoneAt, STONES } from './map';

const SHORE = 226;
// The land runs on past the pond, far enough for a wide, short table with its panel on the right.
const LEFT = -600;
const RIGHT = 2360;
const SPAN = RIGHT - LEFT;
const WORLD = `${LEFT} 0 ${SPAN} ${HEIGHT}`;
const NEAR = `-100 0 1200 ${HEIGHT}`; // just the pond and its camps

/** The same scatter every time. */
const grain = (i: number) => {
  const f = Math.sin(i * 92.83 + 17.1) * 4318.13;
  return f - Math.floor(f);
};
const n = (v: number) => Math.round(v * 10) / 10;
const path = (fill: string, d: string, more = '') => `<path fill="${fill}" d="${d}" ${more}/>`;
const line = (ink: string, width: number, d: string, more = '') =>
  `<path fill="none" stroke="${ink}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" d="${d}" ${more}/>`;
const range = (count: number) => Array.from({ length: count }, (_, i) => i);

/** A soft closed outline through these points. */
function blob(points: Spot[]) {
  const at = (i: number) => points[(i + points.length) % points.length];
  let d = `M${n(points[0].x)} ${n(points[0].y)}`;
  points.forEach((p, i) => {
    const [a, b, c] = [at(i - 1), at(i + 1), at(i + 2)];
    d += `C${n(p.x + (b.x - a.x) / 6)} ${n(p.y + (b.y - a.y) / 6)} ${n(b.x - (c.x - p.x) / 6)} ${n(b.y - (c.y - p.y) / 6)} ${n(b.x)} ${n(b.y)}`;
  });
  return d + 'Z';
}
const ring = (x: number, y: number, rx: number, ry: number, seed: number, rough = 0.07) =>
  blob(
    range(8).map((i) => {
      const a = (i / 8) * Math.PI * 2;
      const r = 1 + (grain(seed + i * 3) - 0.5) * 2 * rough;
      return { x: x + Math.cos(a) * rx * r, y: y + Math.sin(a) * ry * r };
    }),
  );

// ---------- the far shore ----------
const shape = (x: number, base: number, w: number, h: number, points: number[]) =>
  `M${range(points.length / 2).map((i) => `${n(x + points[i * 2] * w)} ${n(base - points[i * 2 + 1] * h)}`).join('L')}Z`;
function mountain(x: number, w: number, h: number, flip = 1) {
  const at = (points: number[]) => shape(x, SHORE, w * flip, h, points);
  return (
    path('var(--far)', at([-1, 0, -0.62, 0.36, -0.5, 0.38, -0.2, 0.84, -0.12, 0.82, 0, 1, 0.17, 0.8, 0.24, 0.72, 0.4, 0.5, 0.5, 0.53, 1, 0])) +
    path('var(--slope)', at([-1, 0, -0.62, 0.36, -0.5, 0.38, -0.2, 0.84, -0.12, 0.82, 0, 1, -0.04, 0.7, -0.12, 0.74, -0.2, 0.42, -0.26, 0.5, -0.42, 0.16, -0.5, 0.22, -0.6, 0])) +
    path('var(--cap)', at([-0.28, 0.72, -0.2, 0.84, -0.12, 0.82, 0, 1, 0.17, 0.8, 0.24, 0.72, 0.17, 0.74, 0.12, 0.64, 0.05, 0.76, -0.02, 0.62, -0.1, 0.74, -0.17, 0.64, -0.22, 0.74]))
  );
}
/** One jagged spruce. `lean` scatters the branches. */
function spruce(x: number, y: number, h: number, seed: number) {
  const w = h * 0.31;
  const right: string[] = [];
  const left: string[] = [];
  for (let i = 1; i <= 5; i++) {
    const v = y - h + (h * 0.96 * i) / 5;
    const out = ((w * i) / 5) * (0.86 + grain(seed + i) * 0.3);
    right.push(`${n(x + out)} ${n(v)}`, `${n(x + out * 0.52)} ${n(v - h * 0.03)}`);
    left.unshift(`${n(x - out * 0.52)} ${n(v - h * 0.03)}`, `${n(x - out)} ${n(v)}`);
  }
  // Drop the inner notch at the very bottom so the skirt closes flat.
  return `M${n(x)} ${n(y - h)}L${right.slice(0, -1).join('L')}L${n(x + 2)} ${y}H${n(x - 2)}L${left.slice(1).join('L')}Z`;
}
function litSpruce(x: number, y: number, h: number, seed: number) {
  const w = h * 0.31;
  const lit = range(4).map((i) => {
    const v = y - h + (h * 0.96 * (i + 1)) / 5;
    const out = (w * (i + 1)) / 5;
    return `M${n(x - out * 0.1)} ${n(v - h * 0.13)}L${n(x - out * 0.95)} ${n(v - 1)}L${n(x - out * 0.4)} ${n(v - h * 0.035)}Z`;
  });
  return (
    path('var(--bark)', `M${n(x - w * 0.09)} ${n(y - 8)}h${n(w * 0.18)}v${n(h * 0.1)}h${n(-w * 0.18)}Z`) +
    path('var(--woods)', spruce(x, y, h, seed)) + path('var(--bark)', `M${n(x)} ${n(y - h)}L${n(x + w * 0.9)} ${n(y - 3)}H${n(x + w * 0.1)}Z`, 'opacity=".45"') +
    path('var(--needle)', lit.join(''))
  );
}
/** A broad tree: green, gold, white or in blossom by the season. */
function tree(x: number, y: number, r: number, seed: number) {
  const crown = (dx: number, dy: number, k: number) => ring(x + dx, y - r * 1.75 + dy, r * k, r * 0.86 * k, seed, 0.13);
  return (
    path('var(--bark)', `M${n(x - r * 0.1)} ${n(y - r)}L${n(x - r * 0.17)} ${n(y + 4)}H${n(x + r * 0.17)}L${n(x + r * 0.1)} ${n(y - r)}Z`) +
    path('var(--shadow)', crown(0, 0, 1)) + path('var(--leaf)', crown(-r * 0.12, -r * 0.14, 0.82)) +
    range(7).map((i) => path(i % 3 ? 'var(--shadow)' : 'var(--cap)', ring(x + (grain(seed + i * 7) - 0.6) * r * 1.1, y - r * 1.8 + (grain(seed + i * 11) - 0.5) * r, r * 0.09, r * 0.06, i), 'opacity=".6"')).join('')
  );
}
function cabin(x: number, y: number) {
  const g = (body: string) => `<g transform="translate(${x} ${y})">${body}</g>`;
  return g(
    `<circle cx="-4" cy="-26" r="70" fill="url(#pb-g-lamp)" opacity="var(--lamps)"/>` +
      path('var(--bark)', 'M-40-4h7V22h-7ZM32-4h7V20h-7ZM-8-4h6V24h-6Z') + path('var(--bark)', 'M-50-4H124V3H-50ZM104 0h6V24h-6ZM74 0h6V22h-6Z') +
      path('var(--wall)', 'M-36-38H36V-4H-36Z') + path('var(--bluff)', 'M14-38H36V-4H14Z', 'opacity=".55"') +
      path('var(--bark)', 'M20-86h12v24H20Z') + path('var(--roof)', 'M-48-36L-20-72H22L48-36Z') + path('var(--bark)', 'M22-72L48-36H18Z', 'opacity=".3"') +
      line('var(--cap)', 3, 'M-46-36L-20-70H20', 'opacity=".55"') +
      path('var(--bark)', 'M-29-31h22v21h-22ZM16-30h15V-4H16Z') + path('var(--window)', 'M-26-28h7v7h-7ZM-17-28h7v7h-7ZM-26-19h7v6h-7ZM-17-19h7v6h-7Z') +
      path('var(--roof)', 'M66-4L72-16H112L104-4Z') + path('var(--wall)', 'M70-13H110L108-9H69Z'),
  );
}

// ---------- the shoreline ----------
const right = (points: number[][]) => points.map(([x, y]) => ({ x: 1000 - x, y }));
const shore = [[250, SHORE + 12], [168, 340], [58, 404], [-26, 500], [-34, 660], [-22, 800], [40, 878], [118, 952], [226, 1040], [360, 1066]];
const POND = blob([...shore.map(([x, y]) => ({ x, y })).reverse(), { x: 380, y: SHORE + 2 }, { x: 500, y: SHORE - 2 }, { x: 620, y: SHORE + 2 }, ...right(shore), { x: 500, y: 1072 }]);

function reeds(x: number, y: number, count: number, tall: number, seed: number) {
  return range(count).map((i) => {
    const at = x + (grain(seed + i) - 0.5) * count * 13;
    const h = tall * (0.6 + grain(seed + i * 5) * 0.5);
    const lean = (grain(seed + i * 9) - 0.5) * 34;
    const stem = `M${n(at)} ${y}Q${n(at + lean * 0.2)} ${n(y - h * 0.6)} ${n(at + lean)} ${n(y - h)}`;
    return (
      line(i % 2 ? 'var(--turf)' : 'var(--grass)', 5.5, stem) +
      (i % 3 === 0 ? line('var(--bark)', 11, `M${n(at + lean)} ${n(y - h)}l${n(lean * 0.12)} -20`) : '')
    );
  }).join('');
}
const flowers = (x: number, y: number, seed: number) =>
  range(5).map((i) => {
    const [fx, fy] = [x + (grain(seed + i) - 0.5) * 92, y + (grain(seed + i * 3) - 0.5) * 40];
    return `<circle cx="${n(fx)}" cy="${n(fy)}" r="6" fill="var(--bloom)"/><circle cx="${n(fx)}" cy="${n(fy)}" r="2.400" fill="var(--cap)"/>`;
  }).join('');
const tufts = (x: number, y: number, seed: number) =>
  range(5).map((i) => {
    const [tx, ty] = [x + (grain(seed + i) - 0.5) * 210, y + (grain(seed + i * 4) - 0.5) * 120];
    return line('var(--turf)', 4, `M${n(tx - 9)} ${n(ty - 9)}Q${n(tx - 3)} ${n(ty - 4)} ${n(tx)} ${n(ty)}Q${n(tx + 2)} ${n(ty - 8)} ${n(tx + 9)} ${n(ty - 12)}`);
  }).join('');

function land() {
  const far =
    [-560, -330, -60, 1070, 1330, 1600, 1880, 2150].map((x, i) => mountain(x, 190, 116 + 40 * grain(i), i % 2 ? -1 : 1)).join('') +
    mountain(318, 150, 104) + mountain(712, 170, 128, -1) + mountain(470, 120, 76) +
    path('var(--hill)', `M${LEFT} 196Q-480 158-330 190T40 178Q150 158 262 186T470 196Q560 176 690 190T930 170Q1060 158 1210 190T1700 176Q1820 160 2030 186T${RIGHT} 180V${SHORE + 14}H${LEFT}Z`) +
    path('var(--mist)', `M${LEFT} 190H${RIGHT}V${SHORE}H${LEFT}Z`, 'opacity=".28"') +
    path(
      'var(--woods)',
      range(Math.ceil(SPAN / 25)).map((i) => {
        const x = LEFT + i * 25 + grain(i) * 14;
        // Lower in the middle, so the mountains and the sun show over them.
        const open = Math.min(1, Math.abs(x - 500) / 330);
        return spruce(x, SHORE + 8, 18 + 26 * open + grain(i * 3) * (12 + 24 * open), i);
      }).join(''),
    ) +
    tree(352, SHORE + 8, 21, 4) + tree(392, SHORE + 10, 15, 9) + tree(742, SHORE + 8, 20, 21) +
    cabin(592, SHORE + 2);
  const sides =
    [[-60, 460, 66], [-150, 620, 82], [-46, 780, 60], [-190, 860, 90], [-250, 420, 70], [-330, 700, 96], [-120, 1000, 74], [-430, 980, 100], [-520, 560, 90]]
      .map(([x, y, r], i) => ({ x, y, r, i }))
      .sort((a, b) => a.y - b.y)
      .map(({ x, y, r, i }) => [x, 1000 - x].map((at, side) => (i % 3 === 1 ? litSpruce(at, y, r * 2.7, i + side) : tree(at, y, r * 0.62, i * 5 + side))).join(''))
      .join('');
  return draw(
    WORLD,
    `<defs>
      <linearGradient id="pb-g-water" gradientUnits="userSpaceOnUse" x1="0" y1="${SHORE}" x2="0" y2="${HEIGHT}"><stop offset="0" stop-color="var(--water0)"/><stop offset=".3" stop-color="var(--water1)"/><stop offset="1" stop-color="var(--water2)"/></linearGradient>
      <radialGradient id="pb-g-deep"><stop offset="0" stop-color="var(--deep)" stop-opacity=".85"/><stop offset=".55" stop-color="var(--deep)" stop-opacity=".42"/><stop offset="1" stop-color="var(--deep)" stop-opacity="0"/></radialGradient>
      <radialGradient id="pb-g-lamp"><stop offset="0" stop-color="#ffd76a" stop-opacity=".9"/><stop offset="1" stop-color="#ffb63c" stop-opacity="0"/></radialGradient>
      <clipPath id="pb-pond"><path d="${POND}"/></clipPath>
    </defs>
    <g id="pb-far">${far}</g>
    ${path('var(--grass)', `M${LEFT} ${SHORE + 6}Q-300 ${SHORE - 8} 0 ${SHORE + 8}H1000Q1300 ${SHORE - 8} 1700 ${SHORE + 6}H${RIGHT}V${HEIGHT}H${LEFT}Z`)}
    ${path('var(--turf)', `M${LEFT} 510Q-420 470-240 560T-40 700Q-220 690-330 800T${LEFT} 840ZM${RIGHT} 500L1700 520Q1420 470 1240 560T1040 700Q1220 690 1330 800T1700 840L${RIGHT} 860Z`, 'opacity=".35"')}
    ${range(10).map((i) => tufts(i % 2 ? 1120 + grain(i) * 440 : -120 - grain(i) * 440, 330 + i * 72, i * 13)).join('')}
    ${sides}
    <path d="${POND}" fill="var(--bluff)" stroke="var(--bluff)" stroke-width="44" stroke-linejoin="round" transform="translate(0 9)"/>
    <path d="${POND}" fill="var(--sand)" stroke="var(--sand)" stroke-width="40" stroke-linejoin="round"/>
    <path d="${POND}" fill="url(#pb-g-water)"/>
    <g clip-path="url(#pb-pond)">
      <use href="#pb-far" transform="matrix(1 0 0 -.62 0 ${SHORE * 1.62 + 4})" opacity=".3"/>
      ${path('url(#pb-g-water)', `M-60 300H1060V420H-60Z`, 'opacity=".55"')}
      <ellipse cx="${HUB.x}" cy="${HUB.y}" rx="440" ry="370" fill="url(#pb-g-deep)"/>
      <path d="${POND}" fill="none" stroke="var(--water0)" stroke-width="30" opacity=".5"/>
      <path d="${POND}" fill="none" stroke="var(--glint)" stroke-width="7" opacity=".7"/>
      ${range(26).map((i) => {
        const [x, y, w] = [40 + grain(i) * 900, 262 + (i / 26) * 780, 18 + grain(i * 3) * 34];
        return line('var(--glint)', 4, `M${n(x)} ${n(y)}q${n(w / 2)}-9 ${n(w)} 0t${n(w)} 0`, 'opacity=".3"');
      }).join('')}
    </g>
    ${reeds(-6, 560, 6, 88, 3)}${reeds(1006, 540, 6, 92, 8)}${reeds(-14, 770, 4, 70, 31)}${reeds(1012, 792, 5, 76, 41)}`,
    'pb-layer',
  );
}

// ---------- the course: stones, nests and camps ----------
/** Painted on the last stone of a road: turn off here for the nest. */
function turnoff(p: Spot, to: Spot) {
  const angle = (Math.atan2((to.y - p.y) / 0.7, to.x - p.x) * 180) / Math.PI;
  return `<g transform="translate(${n(p.x)} ${n(p.y)}) scale(1 .7) rotate(${n(angle)})"><path d="M-22-9H2V-23L28 0L2 23V9H-22Z" fill="var(--own)" stroke="var(--own-dark)" stroke-width="4" stroke-linejoin="round"/></g>`;
}
function stone(p: Spot, i: number, launch: boolean) {
  const [rx, ry] = launch ? [47, 33] : [42.5, 29.5];
  const top = ring(p.x, p.y, rx, ry, i * 17, 0.055);
  return (
    `<ellipse cx="${n(p.x)}" cy="${n(p.y + 11)}" rx="${rx + 11}" ry="${ry + 9}" fill="none" stroke="var(--glint)" stroke-width="3" opacity=".38"/>` +
    `<path d="${top}" transform="translate(0 13)" fill="var(--deep)" stroke="var(--deep)" stroke-width="7"/>` +
    `<path d="${top}" transform="translate(0 9)" fill="var(--rock)"/>` +
    `<path d="${top}" fill="${launch ? 'var(--own)' : 'var(--stone)'}"/>` +
    (launch
      ? `<ellipse cx="${n(p.x)}" cy="${n(p.y)}" rx="33" ry="22" fill="none" stroke="var(--own-pale)" stroke-width="5"/>`
      : `<path d="${ring(p.x + 5, p.y + 6, rx * 0.72, ry * 0.62, i * 5, 0.1)}" fill="var(--rock)" opacity=".16"/>` +
        line('var(--cap)', 4, `M${n(p.x - rx * 0.66)} ${n(p.y - ry * 0.34)}Q${n(p.x - rx * 0.3)} ${n(p.y - ry * 0.86)} ${n(p.x + rx * 0.2)} ${n(p.y - ry * 0.8)}`, 'opacity=".7"') +
        (i % 4 === 1 ? path('var(--grass)', ring(p.x + rx * 0.62, p.y + ry * 0.5, 12, 7, i)) : ''))
  );
}
function pad(p: Spot, i: number) {
  const [rx, ry] = [37, 26.5];
  const at = (deg: number) => `${n(p.x + rx * Math.cos((deg * Math.PI) / 180))} ${n(p.y + ry * Math.sin((deg * Math.PI) / 180))}`;
  const turn = -70 + i * 38;
  const leaf = `M${n(p.x)} ${n(p.y)}L${at(turn + 14)}A${rx} ${ry} 0 1 1 ${at(turn - 14)}Z`;
  return (
    `<path d="${leaf}" transform="translate(0 7)" fill="var(--deep)" stroke="var(--deep)" stroke-width="7" stroke-linejoin="round"/>` +
    `<path d="${leaf}" fill="var(--own)" stroke="var(--own-pale)" stroke-width="4.500" stroke-linejoin="round"/>` +
    line('var(--own-dark)', 2.5, [70, 130, 190, 250, 310].map((d) => `M${n(p.x)} ${n(p.y)}L${at(turn + d).split(' ').map((v, k) => n(Number(v) * 0.72 + (k ? p.y : p.x) * 0.28)).join(' ')}`).join(''), 'opacity=".35"')
  );
}
function lantern(x: number, y: number) {
  return (
    `<g transform="translate(${x} ${y})"><circle cy="-62" r="76" fill="url(#pb-g-lamp)" opacity="var(--lamps)"/>` +
    line('var(--bark)', 7, 'M0 4V-44') + path('var(--bark)', 'M-13-82L0-94L13-82V-44H-13Z') + path('var(--window)', 'M-8-79H8V-50H-8Z') + line('var(--bark)', 2.5, 'M0-79V-50') + '</g>'
  );
}
function camp(corner: Corner) {
  const places = CAMPS[corner];
  const mid = { x: places.reduce((sum, p) => sum + p.x, 0) / 4, y: places.reduce((sum, p) => sum + p.y, 0) / 4 };
  const grow = (k: number, add: number) => {
    const [a, b, c, d] = places.map((p) => ({ x: mid.x + (p.x - mid.x) * k + Math.sign(p.x - mid.x) * add, y: mid.y + (p.y - mid.y) * k + Math.sign(p.y - mid.y) * add * 0.7 }));
    return `M${[a, b, d, c].map((p) => `${n(p.x)} ${n(p.y)}`).join('L')}Z`;
  };
  const near = corner === 0 || corner === 3;
  const left = corner < 2;
  const lamp = near ? { x: 196, y: 1046 } : { x: 212, y: 262 };
  return (
    path('var(--own-dark)', grow(1, 34), 'transform="translate(0 10)" stroke="var(--own-dark)" stroke-width="30" stroke-linejoin="round"') +
    path('var(--own)', grow(1, 34), 'stroke="var(--own)" stroke-width="28" stroke-linejoin="round"') +
    path('none', grow(1, 36), 'stroke="var(--own-pale)" stroke-width="4" stroke-linejoin="round" stroke-dasharray="13 10"') +
    places.map((p) => `<ellipse cx="${p.x}" cy="${p.y}" rx="33" ry="21" fill="var(--own-pale)" stroke="var(--own-dark)" stroke-opacity=".35" stroke-width="3"/>`).join('') +
    lantern(left ? lamp.x : 1000 - lamp.x, lamp.y)
  );
}
/** A corner nobody took goes wild. */
function wild(corner: Corner) {
  const places = CAMPS[corner];
  const flip = corner < 2 ? 1 : -1;
  const [a, b, c, d] = places;
  return (
    path('var(--turf)', ring(c.x, c.y + 6, 92, 44, corner * 9), 'opacity=".45"') +
    (corner === 0 || corner === 3 ? reeds(b.x + 10 * flip, b.y + 34, 8, 104, corner * 7 + 2) : tree(a.x - 42 * flip, a.y + 34, 40, corner * 7 + 3) + reeds(c.x + 14 * flip, c.y + 32, 5, 66, corner * 5)) +
    path('var(--rock)', ring(d.x + 26 * flip, d.y - 2, 30, 20, corner * 3)) + path('var(--stone)', ring(d.x + 24 * flip, d.y - 8, 26, 14, corner * 3)) +
    flowers(c.x + 6 * flip, c.y + 20, corner * 11 + 1)
  );
}
export interface Side {
  corner: Corner;
  critter: Critter;
}
export function course(seats: readonly Side[]): SVGSVGElement {
  // The names written into the markup are our own, never the ones read from a save.
  const players = seats.map(({ corner, critter }) => ({ corner, critter: CRITTERS[CRITTERS.indexOf(critter)] }));
  const launch = new Map(players.map((p) => [stoneAt(p.corner, 0), p.critter]));
  const items: { y: number; art: string }[] = [
    ...STONES.map((p, i) => ({ y: p.y, art: `<g class="${launch.has(i) ? `pb-${launch.get(i)}` : ''}">${stone(p, i, launch.has(i))}</g>` })),
    ...players.map(({ corner, critter }) => {
      const last = STONES[stoneAt(corner, NEST - 1)];
      return { y: last.y + 1, art: `<g class="pb-${critter}">${turnoff(last, NESTS[corner][0])}</g>` };
    }),
    ...players.flatMap(({ corner, critter }) => NESTS[corner].map((p, i) => ({ y: p.y, art: `<g class="pb-${critter}">${pad(p, i)}</g>` }))),
  ];
  const corners = ([0, 1, 2, 3] as Corner[]).map((corner) => {
    const side = players.find((p) => p.corner === corner);
    return side ? `<g class="pb-${side.critter}">${camp(corner)}</g>` : wild(corner);
  });
  return draw(NEAR, corners.join('') + items.sort((a, b) => a.y - b.y).map((i) => i.art).join(''), 'pb-near');
}

// ---------- the sky, and everything that moves ----------
const STAR = 'M0-7L1.700-1.700 7 0 1.700 1.700 0 7-1.700 1.700-7 0-1.700-1.700Z';
const starry = (from: number, water: boolean) =>
  draw(
    water ? NEAR : WORLD,
    range(56).map((i) => {
      const k = i * 2 + from;
      const x = LEFT + grain(k) * SPAN;
      const y = water ? 262 + grain(k * 3) * 700 : 6 + grain(k * 3) * 168;
      const size = 0.35 + grain(k * 5) * 0.75;
      if (water && (x < 20 || x > 980)) return '';
      return `<path d="${STAR}" fill="var(--glint)" transform="translate(${n(x)} ${n(y)}) scale(${n(size * (water ? 1.1 : 1) * 10) / 10} ${n(size * (water ? 0.5 : 1) * 10) / 10})"/>`;
    }).join(''),
    water ? 'pb-near' : 'pb-layer',
  );
const CLOUD =
  path('var(--cloud)', 'M4 58Q0 44 18 42Q20 22 42 26Q54 0 82 10Q102 16 104 32Q128 24 138 42Q160 42 156 58Z') +
  path('var(--mist)', 'M12 58Q34 48 60 54Q88 42 112 53Q134 48 156 58Z', 'opacity=".7"');
const KOI =
  path('var(--deep)', 'M10 26Q30 6 62 14Q78 18 90 26Q78 34 62 38Q30 46 10 26Z', 'opacity=".5" transform="translate(3 9)"') +
  path('#ff8a3d', 'M92 26Q104 14 114 12Q108 26 114 40Q104 38 92 26Z') + path('#ff8a3d', 'M46 16Q52 4 64 4Q62 12 58 17ZM46 36Q52 48 64 48Q62 40 58 35Z') +
  path('#fff1dc', 'M6 26Q26 8 60 15Q80 19 94 26Q80 33 60 37Q26 44 6 26Z') + path('#ff7a35', 'M12 22Q24 12 36 14Q34 28 22 33Q12 30 12 22ZM54 15Q72 17 78 22Q70 33 56 30Z') +
  `<circle cx="16" cy="21" r="2.200" fill="#33212b"/>`;

export interface Pond {
  node: HTMLElement;
  /** The part that hangs in front of the pieces. */
  front: HTMLElement;
  light(light: Light): void;
}
export function pond(players: readonly Side[]): Pond {
  const node = el('div', 'pb-world');
  const front = el('div', 'pb-air');
  for (const part of [node, front]) part.setAttribute('aria-hidden', 'true');
  const layer = (cls: string, ...art: Element[]) => {
    const box = el('div', cls);
    box.append(...art);
    return box;
  };
  const sky = draw(
    WORLD,
    `<defs><linearGradient id="pb-g-sky" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${SHORE}"><stop offset="0" stop-color="var(--sky0)"/><stop offset=".55" stop-color="var(--sky1)"/><stop offset="1" stop-color="var(--sky2)"/></linearGradient></defs>
    <rect x="${LEFT}" width="${SPAN}" height="${SHORE + 20}" fill="url(#pb-g-sky)"/>`,
    'pb-layer',
  );
  const halo = '<defs><radialGradient id="pb-g-halo"><stop offset="0" stop-color="var(--halo)" stop-opacity=".95"/><stop offset=".4" stop-color="var(--halo)" stop-opacity=".45"/><stop offset="1" stop-color="var(--halo)" stop-opacity="0"/></radialGradient></defs><circle cx="100" cy="100" r="100" fill="url(#pb-g-halo)"/>';
  const sun = layer('pb-orb', draw('0 0 200 200', `${halo}<circle cx="100" cy="100" r="42" fill="var(--sun)" opacity=".35"/><circle cx="100" cy="100" r="34" fill="var(--sun)"/>`));
  const moon = layer(
    'pb-orb',
    draw('0 0 200 200', `${halo}<circle cx="100" cy="100" r="31" fill="var(--sun)"/><g fill="var(--halo)" opacity=".6"><circle cx="90" cy="90" r="6"/><circle cx="112" cy="108" r="9"/><circle cx="108" cy="86" r="3.500"/></g>`),
  );
  const shimmer = layer('pb-shimmer');
  for (const k of [0, 1])
    shimmer.append(
      draw(
        '0 0 200 700',
        range(16).filter((i) => i % 2 === k).map((i) => {
          const [w, y] = [26 + i * 2.6 + grain(i * 7) * 34, 10 + i * i * 1.5 + i * 7];
          const x = 100 + (grain(i) - 0.5) * 34;
          const h = 2.2 + i * 0.26;
          return path('var(--sun)', `M${n(x - w / 2)} ${n(y)}Q${n(x)} ${n(y - h * 2)} ${n(x + w / 2)} ${n(y)}Q${n(x)} ${n(y + h * 2)} ${n(x - w / 2)} ${n(y)}Z`);
        }).join(''),
        `pb-glitter pb-g${k}`,
      ),
    );
  const clouds = range(5).map((i) => {
    const cloud = layer(`pb-cloud pb-c${i}`, draw('0 0 160 62', CLOUD));
    return cloud;
  });
  const flock = layer('pb-flock', draw('0 0 120 50', line('var(--bark)', 3.5, 'M6 30q7-9 13 0q7-9 13 0M40 16q7-9 13 0q7-9 13 0M66 34q6-8 11 0q6-8 11 0M88 12q5-7 10 0q5-7 10 0')));
  const waves = range(3).map((k) =>
    layer(
      `pb-waves pb-w${k}`,
      draw(
        NEAR,
        range(9).map((i) => {
          const [x, y, w] = [70 + grain(i * 3 + k * 40) * 800, 270 + ((i + grain(i + k * 9)) / 9) * 760, 20 + grain(i * 5 + k) * 26];
          return line('var(--glint)', 4.5, `M${n(x)} ${n(y)}q${n(w / 2)}-10 ${n(w)} 0t${n(w)} 0`);
        }).join(''),
        'pb-near',
      ),
    ),
  );
  const fish = [0, 1].map((k) => layer(`pb-koi pb-k${k}`, layer('pb-swim', draw('0 0 120 52', KOI))));
  node.append(
    sky, layer('pb-stars', starry(0, false)), layer('pb-stars pb-twinkle', starry(1, false)), sun, moon, ...clouds, flock, land(),
    shimmer, layer('pb-stars pb-sunk', starry(5, true)), ...waves, ...fish, layer('pb-mist'), layer('pb-course', course(players)),
  );

  // In front: petals, leaves or snow by the season, fireflies after dark and mist at first light.
  const falls = el('div', 'pb-falls');
  const flies = el('div', 'pb-flies');
  for (let i = 0; i < 26; i++) {
    const bit = el('i', `pb-fall pb-f${i % 4}`);
    bit.style.left = `${n(grain(i * 13) * 100)}%`;
    bit.style.animationDelay = `${n(-grain(i * 7) * 25)}s`;
    falls.append(bit);
  }
  for (let i = 0; i < 30; i++) {
    const fly = el('i', `pb-fly pb-y${i % 4}`);
    fly.style.left = `${n(4 + grain(i * 5 + 2) * 92)}%`;
    fly.style.top = `${n(18 + grain(i * 9 + 4) * 74)}%`;
    fly.style.animationDelay = `${n(-grain(i * 3) * 9)}s, ${n(-grain(i * 11) * 5)}s`;
    flies.append(fly);
  }
  front.append(
    falls, flies,
    layer('pb-dragonfly', draw('0 0 60 44', path('var(--cap)', 'M30 20Q12 2 4 8Q4 18 28 23ZM32 20Q46 0 55 6Q56 16 34 23ZM29 24Q14 24 10 32Q18 36 30 27ZM33 24Q48 24 50 32Q42 36 32 27Z', 'opacity=".85"') + line('#e2583a', 5, 'M31 16V40') + `<circle cx="31" cy="14" r="5" fill="#33212b"/>`)),
  );

  let up: HTMLElement | undefined; // whichever of the two is in the sky
  const hang = (orb: HTMLElement, x: number, y: number, jump = false) => {
    if (jump) orb.style.transition = 'none';
    orb.style.transform = `translate(${n(x / 10)}cqw,${n(y / 10)}cqw)`;
    if (!jump) return;
    void orb.offsetWidth;
    orb.style.transition = '';
  };
  const SET = SHORE + 110; // behind the hills
  function light(next: Light) {
    shine(node, next);
    shine(front, next);
    const now = next.hour === 'night' ? moon : sun;
    const x = 150 + 700 * next.path;
    const y = SHORE - 24 - 150 * Math.sin(Math.PI * next.path);
    if (!up) {
      hang(now, x, y, true);
      hang(now === sun ? moon : sun, x, SET, true);
    } else if (now !== up) {
      // One sets where it is, and the other rises from behind the hills.
      hang(up, up === moon ? 720 : 830, SET);
      hang(now, x, SET, true);
    }
    hang(now, x, y);
    hang(shimmer, x, 0, !up);
    up = now;
  }
  return { node, front, light };
}
