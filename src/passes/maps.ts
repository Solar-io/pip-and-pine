import type { Field, Point, Road } from './model';

export const maps: Field[] = [
  {
    name: 'Pinefold',
    brief: 'Catch the switchbacks. Send your ranger to the second bend before the rush.',
    routes: [
      [
        [-10, 107],
        [184, 107],
        [218, 142],
        [218, 361],
        [255, 395],
        [384, 395],
        [419, 361],
        [419, 129],
        [454, 94],
        [601, 94],
        [635, 128],
        [635, 327],
        [673, 365],
        [785, 365],
        [818, 331],
        [818, 196],
      ],
    ],
    sites: [
      [82, 170],
      [162, 252],
      [145, 374],
      [288, 175],
      [317, 321],
      [349, 90],
      [488, 215],
      [501, 374],
      [564, 145],
      [579, 306],
      [711, 165],
      [729, 302],
      [748, 425],
    ],
    hazard: { center: [419, 264], radius: 56, effect: 'Downhill · foes sprint' },
  },
  {
    name: 'Reedwater',
    brief: 'Two island roads meet at the ferry. Cover both banks or fortify the crossing.',
    routes: [
      [
        [-10, 72],
        [201, 72],
        [249, 118],
        [249, 202],
        [294, 243],
        [462, 243],
        [529, 179],
        [660, 179],
        [702, 219],
        [702, 346],
        [747, 390],
        [841, 390],
      ],
      [
        [-10, 392],
        [147, 392],
        [196, 342],
        [196, 289],
        [243, 243],
        [462, 243],
        [529, 179],
        [660, 179],
        [702, 219],
        [702, 346],
        [747, 390],
        [841, 390],
      ],
    ],
    sites: [
      [88, 135],
      [174, 177],
      [113, 307],
      [259, 354],
      [345, 161],
      [386, 305],
      [486, 107],
      [526, 262],
      [597, 108],
      [638, 291],
      [780, 237],
      [806, 328],
      [652, 414],
    ],
    hazard: { center: [388, 243], radius: 65, effect: 'Spring · enemies heal' },
  },
  {
    name: 'Ochre Cut',
    brief: 'Read the signal for the next entrance. Switch sides as the ore carts turn.',
    routes: [
      [
        [75, -10],
        [75, 274],
        [119, 318],
        [297, 318],
        [336, 280],
        [336, 132],
        [377, 91],
        [543, 91],
        [583, 131],
        [583, 351],
        [625, 393],
        [809, 393],
      ],
      [
        [890, 110],
        [760, 110],
        [718, 152],
        [718, 239],
        [679, 278],
        [497, 278],
        [445, 330],
        [445, 395],
        [408, 431],
        [185, 431],
      ],
    ],
    sites: [
      [148, 115],
      [158, 249],
      [270, 174],
      [264, 376],
      [399, 219],
      [449, 150],
      [508, 357],
      [530, 221],
      [651, 122],
      [655, 335],
      [794, 187],
      [804, 327],
      [370, 367],
    ],
    hazard: { center: [583, 278], radius: 70, effect: 'Iron dust · armor hardens' },
  },
  {
    name: 'Thawpine',
    brief: 'The frozen ford breaks roots. Meet raiders on dry ground before the paths divide.',
    routes: [
      [
        [-10, 239],
        [153, 239],
        [211, 181],
        [211, 99],
        [253, 57],
        [379, 57],
        [419, 98],
        [419, 240],
        [619, 240],
        [675, 184],
        [675, 101],
        [717, 61],
        [819, 61],
      ],
      [
        [-10, 239],
        [153, 239],
        [211, 297],
        [211, 386],
        [253, 428],
        [379, 428],
        [419, 388],
        [419, 240],
        [619, 240],
        [675, 296],
        [675, 389],
        [717, 429],
        [819, 429],
      ],
    ],
    sites: [
      [93, 167],
      [93, 311],
      [154, 80],
      [154, 405],
      [283, 149],
      [283, 344],
      [352, 230],
      [491, 142],
      [491, 336],
      [600, 138],
      [600, 349],
      [754, 156],
      [754, 333],
    ],
    hazard: { center: [528, 240], radius: 84, effect: 'Thaw · resists control' },
  },
  {
    name: 'Beacon Ridge',
    brief: 'Guard both beacons. Split your sentries and race the vanguard across the saddle.',
    routes: [
      [
        [-10, 95],
        [177, 95],
        [227, 145],
        [227, 304],
        [268, 345],
        [366, 345],
        [490, 144],
        [530, 105],
        [738, 105],
        [787, 154],
        [787, 233],
      ],
      [
        [890, 392],
        [701, 392],
        [656, 348],
        [656, 194],
        [615, 153],
        [517, 153],
        [393, 354],
        [349, 390],
        [149, 390],
        [100, 341],
        [100, 248],
      ],
    ],
    sites: [
      [90, 159],
      [156, 282],
      [295, 146],
      [308, 272],
      [234, 446],
      [391, 184],
      [480, 314],
      [567, 230],
      [605, 323],
      [643, 50],
      [724, 221],
      [739, 316],
      [821, 330],
    ],
    hazard: { center: [442, 247], radius: 75, effect: 'Tailwind · elite sprint' },
  },
];
export const gap = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const lengths = maps.map((m) => m.routes.map((r) => r.slice(1).map((p, i) => gap(r[i], p))));
export const totals = lengths.map((rs) => rs.map((ls) => ls.reduce((a, b) => a + b, 0)));
export function locate(map: number, road: Road): Point {
  const route = maps[map].routes[road.route],
    ls = lengths[map][road.route];
  let d = Math.max(0, road.distance);
  for (let i = 0; i < ls.length; i++) {
    if (d <= ls[i]) {
      const [x, y] = route[i],
        [u, v] = route[i + 1];
      return [x + ((u - x) * d) / ls[i], y + ((v - y) * d) / ls[i]];
    }
    d -= ls[i];
  }
  return route[route.length - 1];
}
export function project(map: number, point: Point): Road & { at: Point; gap: number } {
  let best = { route: 0, distance: 0, at: point, gap: Infinity };
  maps[map].routes.forEach((r, route) => {
    let d = 0;
    for (let i = 1; i < r.length; i++) {
      const [x, y] = r[i - 1],
        dx = r[i][0] - x,
        dy = r[i][1] - y,
        size = lengths[map][route][i - 1];
      const t = Math.max(0, Math.min(1, ((point[0] - x) * dx + (point[1] - y) * dy) / (size * size)));
      const at: Point = [x + t * dx, y + t * dy],
        delta = gap(point, at);
      if (delta < best.gap) best = { route, distance: d + t * size, at, gap: delta };
      d += size;
    }
  });
  return best;
}
