// The people of the yards. Two couriers a child can tell apart by shape alone, a blue fox and a
// red hare, and three rivals in darker coats: a badger, a stoat and a mole. Each is drawn from the
// front, the back and the side around the middle of its tile, and stands a little taller than one.
import { box, gold, line, oval, type Ink } from '../kit';
import { arc, at, facet, form, stamp, strand, team } from './look';

export type Who = 'fox' | 'hare' | 'badger' | 'stoat' | 'mole';
export type Mood = 'calm' | 'glad' | 'glum';
type View = 'front' | 'back' | 'side';
export const cast: readonly Who[] = ['fox', 'badger', 'stoat', 'mole'];
export const pair: readonly Who[] = ['fox', 'hare'];

const INK = '#24152c';
type Kin = {
  fur: string;
  pale: string;
  dark: string;
  /** How far the nose stands out from the side. */
  snout: number;
  ears(c: Ink, v: View, k: Kin): void;
  hat(c: Ink, v: View, tone: readonly string[]): void;
  /** Drawn behind the body, or in front of it when seen from the back. */
  tail(c: Ink, v: View, k: Kin): void;
  mask?(c: Ink, v: View, k: Kin): void;
};
const both = (draw: (m: number) => void) => [-1, 1].forEach(draw);

const kin: Record<Who, Kin> = {
  fox: {
    fur: '#f27a37', pale: '#fff3dc', dark: '#54262a', snout: 7,
    ears(c, v, k) {
      const ear = (x: number, lean: number) => {
        form(c, k.fur, INK, 1.6, x - 5.4, -16, x - 5 + lean, -24, x - 1 + lean * 1.6, -31, x + lean * 2, -33, x + 3 + lean * 1.6, -30, x + 6, -23, x + 6, -16);
        form(c, k.dark, INK, 0, x - 2.4 + lean * 1.4, -27, x - 1 + lean * 1.8, -31, x + lean * 2, -33, x + lean * 2, -32.6, x + 2 + lean * 1.8, -31, x + 3.6 + lean, -27, x + 3.4 + lean, -26.6);
        if (v !== 'back') form(c, k.pale, INK, 0, x - 1.6, -18, x - 1.6 + lean * 0.7, -23, x + lean, -25.6, x + 0.4 + lean, -25.6, x + 2 + lean * 0.7, -23, x + 3, -20, x + 3, -18);
      };
      if (v === 'side') {
        ear(3.6, 0.5);
        ear(-7, -1);
      } else both((m) => ear(m * 11 - 0.4, m * 1.8));
    },
    hat(c, v, tone) {
      const s = v === 'side' ? 1.6 : 0;
      form(c, tone[1], INK, 1.6, s - 10, -17, s - 12, -25, s - 9, -28, s, -28, s + 9, -28, s + 12, -25, s + 10, -17, s + 5, -15.4, s - 5, -15.4, s - 10, -17);
      strand(c, tone[2], 2, s - 8, -23.6, s - 5, -26, s, -26.3, s + 4, -26);
      line(c, tone[0], 2.4, s - 9.6, -18.4, s + 9.6, -18.4);
      if (v === 'front') {
        form(c, tone[0], INK, 1.4, -9.6, -17, -6, -12.4, 6, -12.4, 9.6, -17, 5, -18.4, -5, -18.4, -9.6, -17);
        oval(c, 0, -22, 3.4, 3.4, gold, INK, 1);
      } else if (v === 'side') {
        form(c, tone[0], INK, 1.4, 9, -18, 14, -18, 18, -15.6, 17, -14.6, 14, -14, 10, -14.8, 8, -15.4, 7.6, -16.4, 8, -17.6, 9, -18);
        oval(c, 8.4, -21.6, 2.4, 3.2, gold, INK, 1);
      }
    },
    tail(c, v, k) {
      if (v === 'back') {
        form(c, k.fur, INK, 1.6, -3, 9, 0, 15, 12, 16, 17, 8, 21, 1, 21, -8, 14, -14, 14, -8, 13, -3, 9, 1, 5, 4, -2, 5, -3, 9);
        form(c, k.pale, INK, 0, 14, -14, 18.6, -10, 19.6, -5, 19, -1, 17, -3, 16, -1, 14.6, -3, 13.4, -4, 13, -3, 12, -2, 13.6, -6, 14, -9, 14, -14);
        return;
      }
      const s = v === 'side' ? 5 : 0;
      at(c, v === 'side' ? -6 : 6, 10, 1, () => {
        if (v === 'side') c.scale(-1, 1);
        form(c, k.fur, INK, 1.6, 0, 3, 8, 5, 17 + s, 1, 17 + s, -8, 17 + s, -14, 13 + s, -17, 10 + s, -17, 13 + s, -10, 6, -6, 0, -4, -2, -2, -2, 2, 0, 3);
        form(c, k.pale, INK, 0, 16.4 + s, -11, 16 + s, -15, 13 + s, -17, 10.4 + s, -17, 12 + s, -14, 11.6 + s, -12, 10 + s, -10, 12 + s, -9.4, 15 + s, -9, 16.4 + s, -11);
      });
    },
  },
  hare: {
    fur: '#f3dcb4', pale: '#fffaf0', dark: '#a8764a', snout: 4,
    ears(c, v, k) {
      const ear = (x: number, turn: number) =>
        at(c, x, -16, 1, () => {
          form(c, k.fur, INK, 1.6, -4.4, 1, -6.6, -10, -5.6, -24, 0, -26.6, 5.6, -24, 6.6, -10, 4.4, 1, 2, 2, -2, 2, -4.4, 1);
          if (v !== 'back') form(c, '#f29a92', INK, 0, -2, -3, -3.4, -11, -2.8, -20, 0, -22.4, 2.8, -20, 3.4, -11, 2, -3, 1, -2, -1, -2, -2, -3);
          form(c, k.dark, INK, 0, -3.4, -22, -2.6, -25, -1, -26.4, 0, -26.4, 1, -26.4, 2.6, -25, 3.4, -22, 1.4, -23, -1.4, -23, -3.4, -22);
        }, turn);
      if (v === 'side') {
        ear(1, -0.26);
        ear(-5, -0.5);
      } else both((m) => ear(m * 6.4, m * (m > 0 ? 0.34 : 0.14)));
    },
    hat(c, v, tone) {
      // A knitted band; the ears need the room above it.
      const s = v === 'side' ? 1 : 0;
      form(c, tone[1], INK, 1.6, s - 13, -13, s - 12.6, -20, s - 7, -22.6, s, -22.6, s + 7, -22.6, s + 12.6, -20, s + 13, -13, s + 6, -16.4, s - 6, -16.4, s - 13, -13);
      strand(c, tone[2], 2.2, s - 10.4, -17, s - 6, -20, s + 6, -20, s + 10.4, -17);
      if (v === 'front') oval(c, 0, -19, 3.4, 3.4, gold, INK, 1);
      if (v === 'back') both((m) => form(c, tone[1], INK, 1.3, 0, -17, m * 5, -20, m * 8, -18, m * 8, -14, m * 6, -12, m * 2, -14, 0, -17));
    },
    tail(c, v, k) {
      if (v === 'front') return;
      const x = v === 'back' ? 0 : -11;
      for (const [u, w, r] of [[-3, 1, 5], [3, 1, 5], [0, -2, 5.4]] as const) oval(c, x + u, 9 + w, r, r, k.pale, INK, 1.6);
      oval(c, x, 9, 5.4, 5, k.pale);
    },
  },
  badger: {
    fur: '#5a5364', pale: '#f6efe2', dark: '#2c2434', snout: 5,
    ears(c, v, k) {
      const ear = (x: number) => {
        oval(c, x, -19, 5, 5, k.fur, INK, 1.6);
        oval(c, x, -19.6, 2.6, 2.4, v === 'back' ? k.dark : k.pale);
      };
      if (v === 'side') ear(-5);
      else both((m) => ear(m * 11.4));
    },
    hat(c, v, tone) {
      // Flying goggles, pushed up.
      const s = v === 'side' ? 2 : 0;
      line(c, INK, 6.4, s - 12, -16, s + 12, -16);
      line(c, '#6d4028', 3.4, s - 12, -16, s + 12, -16);
      if (v === 'back') return;
      for (const m of v === 'side' ? [7] : [-6, 6]) {
        oval(c, m, -17.6, 5.8, 5.4, gold, INK, 1.6);
        oval(c, m, -17.6, 3.8, 3.5, tone[1]);
        oval(c, m - 1.2, -18.8, 1.4, 1, '#ffe9dc');
      }
    },
    tail(c, v, k) {
      if (v === 'front') return;
      at(c, v === 'back' ? 0 : -10, 9, 1, () => form(c, k.fur, INK, 1.6, -4, -4, -8, 0, -6, 6, 0, 6.4, 6, 6, 8, 0, 4, -4, 2, -5, -2, -5, -4, -4));
    },
    mask(c, v, k) {
      if (v === 'side') {
        form(c, k.pale, INK, 0, -4, -21, 4, -20.4, 12, -14, 17.6, -5, 12, -5, 8, -11, 0, -12, -4, -13, -8, -14, -8, -20, -4, -21);
        form(c, k.pale, INK, 0, 17, -2, 10, 3, -4, 4, -10, -3, -2, -3, 8, -4, 17, -2);
      } else if (v === 'front') {
        form(c, k.pale, INK, 0, -3.4, -21, -3, -14, -4.4, -6, -5, 0, -2, 3, 2, 3, 5, 0, 4.4, -6, 3, -14, 3.4, -21, 1, -22, -1, -22, -3.4, -21);
        both((m) => form(c, k.pale, INK, 0, m * 14.6, -9, m * 12, -4, m * 8, -2, m * 4, 2.6, m * 9, 1.6, m * 14, -3, m * 14.6, -9));
      } else form(c, k.pale, INK, 0, -2.6, -21.6, -2, -12, -2, -6, 0, 0, 2, -6, 2, -12, 2.6, -21.6, 1, -22, -1, -22, -2.6, -21.6);
    },
  },
  stoat: {
    fur: '#a96b45', pale: '#fbe9c8', dark: '#4a2430', snout: 6,
    ears(c, v, k) {
      const ear = (x: number) => {
        oval(c, x, -17.4, 4.6, 5, k.fur, INK, 1.6);
        if (v !== 'back') oval(c, x, -17, 2.2, 2.6, '#e6a583');
      };
      if (v === 'side') ear(-6.4);
      else both((m) => ear(m * 11.6));
    },
    hat(c, v, tone) {
      // A tall hat, worn at an angle.
      at(c, v === 'side' ? 0 : 1, -17.4, 1, () => {
        form(c, '#372046', INK, 1.6, -7.4, 0, -8, -6, -9.4, -12, -8.6, -15.4, -4, -17, 4, -17, 8.6, -15.4, 9.4, -12, 8, -6, 7.4, 0, 3, 1.4, -3, 1.4, -7.4, 0);
        strand(c, '#6c4a86', 2.2, -5.6, -5, -6, -8, -6.6, -11, -6.4, -13.6);
        form(c, tone[1], INK, 0, -7.7, -1, -7.8, -3, -8, -5, -8, -5.6, -4, -4, 4, -4, 8, -5.6, 8, -5, 7.8, -3, 7.7, -1, 3, 0.4, -3, 0.4, -7.7, -1);
        form(c, '#372046', INK, 1.5, -13.6, 0, -13, -3, -8, 1, 0, 1, 8, 1, 13, -3, 13.6, 0, 11, 4, -11, 4, -13.6, 0);
        if (v !== 'back') facet(c, '#fff6df', INK, 0.9, 4, -11, 8, -11.6, 8.8, -5.4, 4.8, -4.8);
      }, v === 'side' ? -0.06 : 0.13);
    },
    tail(c, v, k) {
      const m = v === 'side' ? -1 : 1;
      if (v === 'back') {
        form(c, k.fur, INK, 1.6, -3, 12, -6, 4, -4, -5, 1, -8, 5, -5, 6, 4, 3, 12, 1, 13, -1, 13, -3, 12);
        form(c, k.dark, INK, 0, -3.4, -2, -2, -6, 0, -8, 1, -8, 3, -7, 4, -4, 4.4, -2, 2, -3, -1, -3, -3.4, -2);
        return;
      }
      form(c, k.fur, INK, 1.6, m * 5, 12, m * 13, 14, m * 18, 9, m * 17, 1, m * 16, -1, m * 13, -1, m * 12.6, 1, m * 13, 6, m * 9, 8, m * 5, 7, m * 4, 9, m * 4, 11, m * 5, 12);
      form(c, k.dark, INK, 0, m * 17.2, 4, m * 17, 1, m * 16, -1, m * 14, -1, m * 13, -0.6, m * 12.6, 1, m * 13, 4, m * 14, 5, m * 16, 5, m * 17.2, 4);
    },
  },
  mole: {
    fur: '#5f5878', pale: '#8d85a6', dark: '#352d4a', snout: 8,
    ears() {},
    hat(c, v, tone) {
      // A miner's hat and its lamp.
      const s = v === 'side' ? 1 : 0;
      form(c, tone[1], INK, 1.6, s - 12.6, -14, s - 14, -25, s - 7, -28.6, s, -28.6, s + 7, -28.6, s + 14, -25, s + 12.6, -14, s + 6, -12.6, s - 6, -12.6, s - 12.6, -14);
      strand(c, tone[2], 2.4, s - 9.6, -20, s - 8, -25, s - 3, -26.4, s + 1, -26.4);
      form(c, tone[0], INK, 1.3, s - 15, -13.6, s - 9, -17, s + 9, -17, s + 15, -13.6, s + 9, -10.8, s - 9, -10.8, s - 15, -13.6);
      if (v === 'back') return line(c, tone[0], 2.4, 0, -28, 0, -17);
      const x = v === 'side' ? 11 : 0;
      oval(c, x, -21, 5.4, 5.4, '#6a5a66', INK, 1.5);
      oval(c, x, -21, 3.7, 3.7, '#ffe27a');
      oval(c, x - 1, -22, 1.4, 1.3, '#fffbe0');
    },
    tail() {},
    mask(c, v, k) {
      if (v === 'front') oval(c, 0, -2, 9.4, 6, k.pale);
      else if (v === 'side') oval(c, 10, -2.4, 8.6, 5.4, k.pale);
    },
  },
};

function eye(c: Ink, x: number, y: number, mood: Mood, small: boolean) {
  if (mood === 'glad') arc(c, INK, 2, x, y + 1, 2.8, Math.PI * 1.08, Math.PI * 1.92);
  else if (mood === 'glum') {
    line(c, INK, 1.9, x - 2.2, y - 2.2, x + 2.2, y + 2.2);
    line(c, INK, 1.9, x - 2.2, y + 2.2, x + 2.2, y - 2.2);
  } else {
    oval(c, x, y, small ? 1.9 : 2.7, small ? 2.2 : 3.6, INK);
    oval(c, x + 0.8, y - 1.2, small ? 0.7 : 1.1, small ? 0.7 : 1.2, '#ffffff');
  }
}
/** The whole figure but its boots. */
function figure(c: Ink, who: Who, tone: readonly string[], v: View, mood: Mood) {
  const k = kin[who],
    rival = who !== 'fox' && who !== 'hare';
  if (v !== 'back') k.tail(c, v, k);
  // Coat, belt and the courier's bag.
  const s = v === 'side' ? 0.86 : 1;
  form(c, tone[1], INK, 1.6, -8.6 * s, 1, -12.4 * s, 8, -11.6 * s, 14.6, -7 * s, 15, -3, 15.8, 3, 15.8, 7 * s, 15, 11.6 * s, 14.6, 12.4 * s, 8, 8.6 * s, 1, 4, -1, -4, -1, -8.6 * s, 1);
  form(c, tone[0], INK, 0, -11 * s, 11, -11.4 * s, 14, -10 * s, 14.8, -7 * s, 15, -3, 15.6, 3, 15.6, 7 * s, 15, 10 * s, 14.8, 11.4 * s, 14, 11 * s, 11, 5, 13, -5, 13, -11 * s, 11);
  if (v === 'front') {
    line(c, tone[0], 1.6, 0, 3, 0, 13);
    if (rival) oval(c, 0, 8, 1.6, 1.6, gold);
  }
  if (!rival) {
    line(c, '#5b301d', 2.6, v === 'back' ? 7 : -7, 3, v === 'back' ? -7 : 7, 11);
    box(c, v === 'back' ? -12.4 : v === 'side' ? -4 : 4.6, 7, 8, 7.4, 2, INK);
    box(c, v === 'back' ? -11.2 : v === 'side' ? -2.8 : 5.8, 8, 5.6, 5.2, 1.4, '#c98547');
  }
  const paw = who === 'mole' ? '#f0a39a' : who === 'badger' ? k.dark : k.fur;
  if (v === 'side') {
    oval(c, 2, 7.4, 3.4, 5.4, tone[1], INK, 1.5, -0.5);
    oval(c, 4.6, 10.6, 2.8, 2.6, paw, INK, 1.2);
  } else
    both((m) => {
      const up = mood === 'glad' && v === 'front';
      oval(c, m * 10.8, up ? 1 : 6.6, 3.3, 5.6, tone[1], INK, 1.5, up ? m * 0.9 : m * -0.35);
      oval(c, m * (up ? 15.4 : 12), up ? -3 : 10.6, who === 'mole' ? 3.8 : 2.8, who === 'mole' ? 3.5 : 2.6, paw, INK, 1.2);
    });
  if (v === 'back') k.tail(c, v, k);
  // Scarf.
  form(c, tone[2], INK, 1.5, -9.6, 0, -10, 4, -8, 6, 0, 6.2, 8, 6, 10, 4, 9.6, 0, 6, -2, -6, -2, -9.6, 0);
  if (v !== 'front') form(c, tone[2], INK, 1.4, v === 'side' ? -7 : 2, 2, v === 'side' ? -13 : 4, 3, v === 'side' ? -16 : 8, 7, v === 'side' ? -17 : 7, 12, v === 'side' ? -13 : 5, 12, v === 'side' ? -10 : 2, 9, v === 'side' ? -5 : -1, 5);
  else form(c, tone[2], INK, 1.4, -6, 4, -8, 8, -8, 12, -6.6, 13.6, -4, 13.4, -3, 13, -2, 12, -2.4, 9, -2, 6, -2, 4.4);
  // Head.
  k.ears(c, v, k);
  if (v === 'side') {
    const n = k.snout;
    form(c, k.fur, INK, 1.7, -13, -9, -13.6, -19, -6, -22, 1, -22, 8, -22, 12, -16, 12, -10.6, 12 + n * 0.5, -9, 12 + n, -6, 12 + n, -3.6, 12 + n, 0, 8, 2.8, 1, 3, -8, 3.2, -12.6, -1, -13, -9);
    if (k.mask) k.mask(c, v, k);
    else form(c, k.pale, INK, 0, 11.6 + n, -4.6, 8, -6, 4, -5, 0, -2, -3, 0, -5, 0.4, -7, 0, -4, 2.4, 0, 2.6, 2, 2.6, 8, 2.4, 11.6 + n, 0, 11.6 + n, -4.6);
    oval(c, 11.4 + n, -5.4, who === 'mole' ? 4 : 2.5, who === 'mole' ? 3.6 : 2.1, who === 'mole' ? '#ff9a94' : who === 'hare' ? '#d9645e' : INK, INK, who === 'mole' ? 1.3 : 0.6);
    eye(c, who === 'mole' ? 6 : 5.6, -9, mood, who === 'mole');
    if (rival && mood === 'calm') line(c, INK, 2.2, 2.4, -14, 8.6, -12);
  } else {
    form(c, k.fur, INK, 1.7, -14.6, -9, -15.4, -19, -8, -22.4, 0, -22.4, 8, -22.4, 15.4, -19, 14.6, -9, 14, -2, 7, 3.4, 0, 3.6, -7, 3.4, -14, -2, -14.6, -9);
    k.mask?.(c, v, k);
    if (v === 'front') {
      if (!k.mask) form(c, k.pale, INK, 0, -14, -7, -9, -9, -4, -6.6, 0, -3.6, 4, -6.6, 9, -9, 14, -7, 13, -1.4, 7, 2.8, 0, 3, -7, 2.8, -13, -1.4, -14, -7);
      if (!rival) both((m) => oval(c, m * 10, -3.4, 2.4, 1.6, '#ff9c86a6'));
      both((m) => eye(c, m * (who === 'mole' ? 5 : 6.2), -8.6, mood, who === 'mole'));
      if (who === 'mole') {
        both((m) => oval(c, m * 5.4, -8.4, 4.4, 4.2, 'transparent', gold, 1.5));
        line(c, gold, 1.5, -1.2, -8.6, 1.2, -8.6);
        oval(c, 0, -2.4, 4.6, 3.6, '#ff9a94', INK, 1.4);
        oval(c, -1.4, -3.6, 1.4, 0.9, '#ffe0dc');
      } else {
        if (rival && mood === 'calm') both((m) => line(c, INK, 2.3, m * 2.6, -12, m * 9.4, -14.6));
        oval(c, 0, -2.6, 2.5, 1.8, who === 'hare' ? '#d9645e' : INK);
        if (mood === 'glad') form(c, '#8a2232', INK, 1, -3.4, -0.4, -2, 3, 2, 3, 3.4, -0.4, 1, 0.4, -1, 0.4, -3.4, -0.4);
        else {
          both((m) => arc(c, INK, 1.2, m * 1.8, -0.8, 1.8, m > 0 ? 0.2 : 0.6, m > 0 ? 2.5 : 2.9));
          if (who === 'hare') box(c, -1.7, 0.4, 3.4, 2.6, 0.8, '#ffffff');
        }
        if (who === 'hare' || who === 'stoat') both((m) => line(c, '#7a5a48', 0.9, m * 6, -1.8, m * 12.6, -2.8));
      }
    }
  }
  k.hat(c, v, tone);
}

export type Pose = { dir: number; left: number; tile: number };
/** A courier or a rival where it stands, in stride. `t` is zero when motion is reduced. */
export function walkOn(c: Ink, who: Who, n: number, w: Pose, t: number, density = 3) {
  const tone = team[n],
    v: View = w.dir === -13 ? 'back' : w.dir === 1 || w.dir === -1 ? 'side' : 'front',
    stride = t ? Math.sin(w.left * Math.PI) : 0,
    foot = w.tile % 2 ? 1 : -1,
    idle = t && !w.left ? Math.sin(t * 3.4 + n * 1.7) * 0.55 : 0;
  c.save();
  if (w.dir === -1) c.scale(-1, 1);
  both((m) => {
    const step = m === foot ? stride : 0;
    if (v === 'side') oval(c, m * 3.4 + (m === foot ? 5 : -5) * stride, 15.4 - step * 3, 4.8, 3, tone[0], INK, 1.5);
    else oval(c, m * 5, 15.4 - step * 4, 4.2, 3.2, tone[0], INK, 1.5);
  });
  c.translate(0, -stride * 2.6 + idle * 0.5);
  c.rotate(v === 'side' ? stride * 0.05 : stride * foot * 0.05);
  stamp(c, `fuse:folk:${who}:${n}:${v}`, 0, 0, 46, (pen) => figure(pen, who, tone, v, 'calm'), 1, density);
  c.restore();
}
/** The same person for a card or a sign, from the front, about 48 units tall. */
export function portrait(c: Ink, who: Who, n: number, mood: Mood = 'calm') {
  both((m) => oval(c, m * 5, 15.4, 4.4, 3.2, team[n][0], INK, 1.5));
  figure(c, who, team[n], 'front', mood);
}
/** Head and shoulders in a ring, `r` units across the middle. */
export function badge(c: Ink, who: Who, n: number, x: number, y: number, r: number, mood: Mood = 'calm') {
  stamp(c, `fuse:badge:${who}:${n}:${mood}`, x, y, 26, (pen) => {
    oval(pen, 0, 0, 22, 22, team[n][3], INK, 2.4);
    oval(pen, 0, 0, 19.6, 19.6, 'transparent', team[n][1], 2.6);
    pen.save();
    pen.beginPath();
    pen.moveTo(-18.4, -30);
    pen.lineTo(18.4, -30);
    pen.lineTo(18.4, 0);
    pen.arc(0, 0, 18.4, 0, Math.PI);
    pen.closePath();
    pen.clip();
    at(pen, 0, who === 'hare' ? 9 : 7, who === 'hare' ? 0.74 : 0.84, () => figure(pen, who, team[n], 'front', mood));
    pen.restore();
  }, r / 22, 4);
}
