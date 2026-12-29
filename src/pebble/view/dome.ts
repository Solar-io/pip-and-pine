// The popper: a clear dome in the middle of the pond with one real, turning die inside. The number is
// settled and saved before it moves; the tumble only ever ends on it.
import type { Clock } from '../../harbor/view/clock';
import { el } from '../../journeys/table';
import { tableSound } from '../../sound';
import { draw } from './critters';

// Which way the cube turns to bring each number to the top, as degrees about x and y.
const TURNS: Record<number, [number, number]> = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };
const PIPS: Record<number, number[]> = { 1: [5], 2: [3, 7], 3: [3, 5, 7], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };

export function dieFace(value: number, cls = 'pb-face') {
  const face = el('span', `${cls}${value === 6 ? ' pb-six' : ''}`);
  face.setAttribute('aria-hidden', 'true');
  for (const at of PIPS[value]) {
    const pip = el('i');
    pip.style.gridArea = `${Math.ceil(at / 3)}/${((at - 1) % 3) + 1}`;
    face.append(pip);
  }
  return face;
}

const BASE =
  '<ellipse cx="180" cy="262" rx="176" ry="124" fill="var(--deep)" opacity=".5"/>' +
  '<path d="M10 232V252A170 122 0 0 0 350 252V232Z" fill="var(--own-dark)" stroke="#33212b" stroke-width="6"/>' +
  '<ellipse cx="180" cy="232" rx="170" ry="122" fill="var(--own)" stroke="#33212b" stroke-width="6"/>' +
  '<path d="M22 226A160 112 0 0 1 300 146" fill="none" stroke="var(--own-pale)" stroke-width="9" stroke-linecap="round"/>' +
  '<ellipse cx="180" cy="232" rx="136" ry="96" fill="#1d4a54" stroke="#33212b" stroke-width="6"/>' +
  '<path d="M49 244A131 91 0 0 0 311 244A131 78 0 0 1 49 244Z" fill="#3a7f86"/>';
const GLASS =
  '<path d="M46 228C46 20 314 20 314 228A134 95 0 0 1 46 228Z" fill="#fff" fill-opacity=".13" stroke="#fff" stroke-opacity=".85" stroke-width="5"/>' +
  '<path d="M72 196C78 118 116 84 160 74C122 104 98 144 92 212Q76 214 72 196Z" fill="#fff" fill-opacity=".62"/>' +
  '<path d="M246 92Q276 112 286 146Q268 132 246 92Z" fill="#fff" fill-opacity=".6"/>' +
  '<path d="M84 276Q178 326 280 272Q190 306 84 276Z" fill="#fff" fill-opacity=".38"/>';

export function popper(clock: Clock, press: () => void) {
  const node = el('button', 'pb-dome');
  node.type = 'button';
  node.setAttribute('aria-label', 'The die');
  const glass = el('span', 'pb-glass');
  glass.append(draw('0 0 360 360', GLASS));
  const well = el('span', 'pb-well');
  const lift = el('span', 'pb-lift');
  const cube = el('span', 'pb-cube');
  const faces = [1, 2, 3, 4, 5, 6].map((v) => {
    const face = dieFace(v);
    const [x, y] = TURNS[v];
    // Each face sits where the opposite turn would bring it to the top.
    face.style.transform = `rotateY(${-y}deg) rotateX(${-x}deg) translateZ(var(--half))`;
    return face;
  });
  cube.append(...faces);
  lift.append(cube);
  const shadow = el('span', 'pb-dieshade');
  well.append(shadow, lift);
  const word = el('span', 'pb-pop', 'Pop!');
  node.append(draw('0 0 360 360', BASE), well, glass, word);
  node.onclick = press;

  const pose = (x: number, y: number, z: number) => `rotateX(24deg) rotateZ(${z}deg) rotateX(${x}deg) rotateY(${y}deg)`;
  let at: [number, number, number] = [0, 0, -8];
  let odd = 0;
  function rest(value: number) {
    const [x, y] = TURNS[value];
    at = [x, y, value % 2 ? -9 : 7];
    cube.style.transform = pose(...at);
    faces.forEach((face, i) => face.classList.toggle('pb-up', i + 1 === value));
  }
  rest(6);

  return {
    node,
    /** Waiting for this person to press. */
    ready(on: boolean) {
      node.disabled = !on;
      node.classList.toggle('pb-ready', on);
    },
    label(text: string) {
      node.setAttribute('aria-label', text);
    },
    show: rest,
    async pop(value: number) {
      const from = pose(...at);
      const spin = odd++ % 2 ? -1 : 1;
      rest(value);
      const [x, y, z] = at;
      cube.classList.add('pb-rolling');
      const start = pose(x - 720 * spin, y - 1080, z - 200 * spin);
      await clock.animate(glass, [{ transform: 'none' }, { transform: 'scale(1.05,0.8)' }], 130, 'ease-in');
      if (!clock.fast) tableSound('pebble', 'roll');
      await Promise.all([
        clock.animate(
          glass,
          [{ transform: 'scale(1.05,0.8)' }, { transform: 'scale(0.96,1.09)', offset: 0.35 }, { transform: 'scale(1.02,0.97)', offset: 0.7 }, { transform: 'none' }],
          330,
          'ease-out',
        ),
        clock.animate(cube, [{ transform: from }, { transform: start, offset: 0.001 }, { transform: pose(x, y, z) }], 1050, 'cubic-bezier(0.2,0.55,0.35,1)'),
        ...[lift, shadow].map((part) => {
          const tall = [0, 1, 0, 0.46, 0, 0.14, 0];
          const when = [0, 0.2, 0.45, 0.6, 0.76, 0.86, 1];
          return clock.animate(
            part,
            tall.map((h, i) => ({
              transform: part === lift ? `translate(${[0, 7, 11, 4, -5, -2, 0][i]}%,${-62 * h}%)` : `scale(${1 - h * 0.45})`,
              offset: when[i],
              easing: h ? 'ease-in' : 'ease-out',
            })),
            1050,
          );
        }),
      ]);
      cube.classList.remove('pb-rolling');
    },
  };
}
