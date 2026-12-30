import { ink, pine, gold, bone, type Pen } from './art-ink';
import { maxLevel, towerLevel, type Tower, type Enemy, type Hero } from './model';

// Taller, wider and more decorated with every level; pips count it out.
const sizes = [1, 1.08, 1.17, 1.27];
export function site(p: Pen, t: Tower | null, index: number, active: boolean, time: number) {
  const { c, shape, oval, box, wash, at, end } = p;
  oval(4, 7, 28, 20, '#382c2063');
  if (active) {
    oval(0, 0, 29, 27, '#ffed69', pine, 4);
    oval(0, 0, 29, 27, '', '#fff781', 2.5);
  }
  if (!t) {
    oval(0, 3, 24, 22, '#995731', ink, 2.5);
    oval(0, 0, 24, 22, wash(-21, 44, '#fff7bd', '#d19448'), ink, 2.5);
    oval(0, 0, 20, 18, active ? gold : pine, '#80592f', 1.5);
    c.font = '900 23px system-ui,sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = active ? pine : bone;
    c.fillText(String(index + 1), 0, 0, 33);
    if (active) shape('M-9 -39H9L0 -28Z', gold, ink, 2.4);
    return;
  }
  const up = t.branch !== null;
  const rank = towerLevel(t);
  at(0, 0, sizes[rank - 1]);
  if (rank === 4) {
    oval(0, 6, 33, 19, '#ffcf52', ink, 2.5);
    oval(0, 6, 28, 15, '#b8322f', ink, 1.5);
  } else if (rank === 3) oval(0, 7, 30, 16, '#d9e2df', ink, 2.5);
  oval(0, 9, 25, 12, '#623929', ink, 2.5);
  oval(0, 5, 25, 12, rank === 4 ? '#ffd766' : rank === 3 ? '#cbd5d3' : '#efbd76', ink, 2);
  if (rank >= 3) {
    // Pennants on both shoulders; the last level flies longer, golden ones.
    for (const side of [-1, 1]) {
      shape(`M${side * 23} 8V-33`, '', ink, 3.5);
      shape(
        `M${side * 23} -33L${side * (rank === 4 ? 40 : 34)} -28L${side * 23} -${rank === 4 ? 19 : 22}Z`,
        rank === 4 ? gold : '#e8564a',
        ink,
        1.8,
      );
      if (rank === 4) oval(side * 23, -35, 3.5, 3.5, bone, ink, 1.5);
    }
  }
  shape(
    'M-19 11L-15 -17H15L19 11Z',
    t.kind === 'Frost' ? '#7db5c5' : t.kind === 'Archer' ? '#c88945' : '#95422c',
    ink,
    2.6,
  );
  shape('M-17 9L-13 -11H-1L-6 9Z', t.kind === 'Frost' ? '#c6f3ec' : '#f1b763');
  for (const y of [-6, 2]) shape(`M-15 ${y}H16M-9 ${y}v6M11 ${y}v6`, '', '#552e2370', 1.6);
  shape('M-6 11V3Q-6 -4 0 -4T6 3V11Z', ink, '#ffc66c', 1.8);
  if (t.kind === 'Ember') shape('M-3 9Q-5 5 -1 1L1 5L3 2L4 9Z', '#ff8125');
  box(-20, -17, 40, 8, 2, '#763925', ink, 2.5);
  box(-19, -16, 38, 3, 1, up ? gold : bone);
  if (t.kind === 'Archer') {
    box(-14, -30, 28, 14, 1, '#57321f', ink);
    for (const x of [-13, 10]) box(x, -30, 4, 15, 1, '#ebb55b', ink, 1.3);
    if (t.branch === 0) {
      shape('M-17 -21Q-15 -40 0 -35Q15 -40 17 -21L0 -30Z', '#fbb83d', ink, 2.4);
      shape('M0 -18V-43', '', ink, 5);
      shape('M0 -19V-42', '', bone, 2);
      shape('M0 -51L-6 -38L0 -40L6 -38Z', bone, ink);
      shape('M-17 -21L0 -15L17 -21', '', gold, 1.5);
    } else {
      for (const x of t.branch === 1 ? [-9, 0, 9] : [0]) {
        at(x, -22, t.branch === 1 ? 0.78 : 1);
        oval(0, 0, 5, 6, '#e5bb7a', ink, 1.5);
        shape('M-7 -1Q-6 -13 0 -13T7 -1L-1 -4Z', '#4ea269', ink, 1.7);
        oval(2, 0, 1.4, 1.5, ink);
        end();
      }
      if (t.branch === 1) {
        shape('M-21 -28L-11 -42L-4 -35L0 -47L6 -36L13 -41L21 -28L0 -32Z', '#d77324', ink, 2.4);
        shape('M-17 -30L-11 -38L-8 -32M-3 -35L0 -42L3 -34M10 -32L13 -37L17 -30', gold);
      } else {
        shape('M-22 -28L-3 -44L20 -29L17 -26L-1 -30L-19 -25Z', '#b86d1f', ink, 2.4);
        shape('M-20 -29L-3 -42L7 -34L-1 -35Z', gold);
        shape('M-2 -43V-50L9 -47L-2 -44Z', '#ef5324', ink, 1.4);
      }
    }
  } else if (t.kind === 'Frost') {
    if (t.branch === 1) {
      shape('M-19 -35Q0 -17 19 -35Q15 -16 0 -14Q-15 -16 -19 -35Z', '#24adc2', ink, 2.4);
      at(0, -36 + Math.sin(time * 3) * 2);
      oval(0, 0, 12, 12, '#027194', ink, 2.5);
      shape('M-10 0Q0 -12 10 0Q0 12 -10 0Z', '#d5fff7');
      oval(0, 0, 4, 6, ink);
      oval(-2, -2, 2, 2, bone);
      end();
    } else {
      for (const x of t.branch === 0 ? [-17, 17, -10, 10, 0] : [-12, 12, 0]) {
        at(x, -16, x ? 1 : 0.99, x ? 0.69 : t.branch === 0 ? 1.2 : 1);
        c.rotate(x * 0.032);
        shape('M-9 -15L0 -31L10 -15L5 0H-5Z', '#0688aa', ink, 2.4);
        shape('M-9 -15L0 -31L2 -14L-5 0Z', '#d6fffa');
        shape('M0 -31L10 -15L2 -14Z', '#54e4ec');
        end();
      }
    }
  } else {
    if (t.branch === 0) {
      shape('M-16 -15L-13 -31H-9V-45H9V-31H13L16 -15Z', '#5c3940', ink, 2.5);
      box(-12, -46, 24, 7, 1, '#ef8935', ink);
      box(-7, -32, 14, 11, 4, '#eb491b', ink);
      shape('M-4 -22L0 -31L4 -22Z', gold);
      for (let j = 0; j < 3; j++) oval(j * 5 - 6, -50 - 4 * Math.sin(j + time * 5), 2, 3, gold, '#ce3f18', 1);
    } else {
      for (const x of t.branch === 1 ? [-13, 13, 0] : [0]) {
        at(x, -16, x ? 0.75 : 1, x ? 0.74 : 1);
        c.rotate(x * 0.027);
        shape(
          'M-13 0Q-18 -7 -9 -20L-7 -11Q-2 -14 -1 -33Q10 -22 7 -12L13 -19Q19 -6 12 0Z',
          '#ef421a',
          ink,
          2.5,
        );
        shape('M-8 0Q-10 -6 -4 -12L-3 -7L3 -20L5 -8L9 -11L7 0Z', gold);
        oval(0, -4, 4, 5 + Math.sin(time * 8), bone);
        end();
      }
    }
  }
  if (rank === 4) {
    const bob = Math.sin(time * 3) * 1.5;
    shape(`M-9 ${-52 + bob}L-11 ${-63 + bob}L-4 ${-57 + bob}L0 ${-66 + bob}L4 ${-57 + bob}L11 ${-63 + bob}L9 ${-52 + bob}Z`, gold, ink, 2);
  }
  end();
  if (up) {
    // Level pips: filled for every level bought.
    box(-25, 17, 50, 12, 6, ink, bone, 1.2);
    for (let i = 0; i < maxLevel; i++)
      oval(-18 + i * 12, 23, 4, 4, i < rank ? (rank === maxLevel ? gold : '#7dffd8') : '#5d5248');
  }
}
function health({ box }: Pen, y: number, hp: number, max: number, w: number, color: string) {
  box(-w / 2 - 1, y - 1, w + 2, 6, 2, ink);
  box(-w / 2, y, Math.max(0.2, (w * hp) / max), 4, 1, color);
}
export function foe(p: Pen, e: Enemy, dir: number, time: number, above: number) {
  const { oval, shape, box, at, end } = p;
  const crown = e.kind === 'Crown',
    ram = e.kind === 'Ram',
    runner = e.kind === 'Runner',
    warden = e.kind === 'Warden';
  const s = crown ? 1.48 : ram ? 1.2 : runner ? 0.88 : 1;
  const step = e.root > 0 ? 0 : Math.sin(e.distance * 0.28 + e.id);
  oval(2, 5, 17 * s, 6 * s, '#3e251c60');
  if (e.slow > 0) oval(0, 4, 18 * s, 8 * s, '#6dd9e996', '#e0ffff', 2.4);
  at(0, 2, s * dir, s);
  // Feet planted against the road; swing feelers, shell and claws in counterphase.
  for (const x of [-10, 0, 10]) {
    const k = step * (x ? 1 : -1);
    shape(`M${x} -5l${3 * k} 7l4 1`, '', ink, 4.2);
  }
  at(0, -Math.abs(step) * 2);
  if (warden) {
    shape('M0 -7Q-12 -34 -24 -21L-18 -17L-22 -13L-12 -8Z', '#8b447c', ink, 2.5);
    shape('M-18 -20L-7 -13L-14 -15Z', '#ffa483');
  }
  if (runner) {
    shape('M5 -5L-21 -4L-15 -10L-20 -15L-4 -13L2 -17Z', '#ec6527', ink, 2.4);
    shape('M-16 -7L-2 -13L-6 -7Z', gold);
  } else {
    const shell = ram
      ? '#77442d'
      : warden
        ? '#694372'
        : e.kind === 'Guard'
          ? '#526879'
          : crown
            ? '#b0233a'
            : '#df3e2c';
    shape('M-15 -3Q-16 -21 -4 -21Q10 -21 11 -4Q-1 1 -15 -3Z', shell, ink, 2.5);
    if (e.kind === 'Scout') {
      shape('M-12 -10Q-9 -21 0 -18L-6 -12Z', '#ff9561');
      oval(-7, -7, 2.5, 2.2, ink);
      oval(-1, -14, 2.8, 2.5, ink);
    } else if (ram) {
      shape('M-17 -4L-20 -16L-14 -12L-13 -23L-7 -18L-4 -25L2 -14L-3 -7Z', '#ad7043', ink, 2);
    } else if (warden) {
      shape('M-11 -11L-4 -19L2 -11L-4 -4Z', '#fd9f64', ink, 1.5);
    } else {
      shape('M-14 -10L-12 -19L-2 -24L6 -20L-5 -14L-5 -6Z', crown ? gold : '#ccd2c8', ink, 2);
    }
  }
  shape(`M6 -12Q4 -23 ${step * 3 + 1} -22M12 -13Q13 -22 ${step * 3 + 18} -21`, '', ink, 2.3);
  oval(8, -9, 9, 9, '#3b2630', ink, 2.3);
  shape('M3 -12L10 -10L9 -6L5 -6Z M12 -10L16 -13L15 -7L12 -6Z', warden ? '#7dfaf2' : '#fff2b0');
  if (ram) shape('M8 -16Q-2 -19 1 -10Q4 -6 7 -11Q5 -8 10 -6Q0 1 -5 -9Q-8 -26 9 -21Z', bone, ink, 2);
  if (e.kind === 'Guard') shape('M-1 -11L3 -21L14 -20L19 -11L9 -13Z', '#8299a5', ink, 2);
  if (crown) {
    shape('M-7 -16L-12 -30L-3 -25L2 -35L8 -25L17 -30L14 -16Z', gold, ink, 2.3);
    shape('M2 -28L6 -22L2 -18L-2 -22Z', '#d32934', ink, 1.2);
    shape('M9 -4Q20 -3 21 -12Q24 1 10 1Z', bone, ink, 1.4);
  }
  end();
  end();
  if (e.armor > 0) {
    at(-12 * s, 0);
    shape('M-7 -9L0 -11L7 -9V-2L0 4L-7 -2Z', '#829caa', ink, 2);
    shape('M-5 -7L0 -9V1L-5 -3Z', bone);
    end();
  }
  if (e.root > 0) shape('M-17 3Q-8 -5 1 4T17 0M-11 2L-15 -5M10 1L13 -6', '', '#236139', 3.3);
  if (e.mark > 0) {
    at(0, -9 * s);
    cog(p, 20 * s + Math.sin(time * 5));
    end();
  }
  if (crown || e.hp < e.maxHp) {
    const clearance = crown ? 61 : 30 * s;
    health(p, above < clearance + 2 ? 12 * s : -clearance, e.hp, e.maxHp, crown ? 54 : 26, '#fd6154');
  }
}
function cog({ at, end, c, shape }: Pen, r: number) {
  at(0, 0);
  for (let j = 0; j < 4; j++) {
    c.rotate(Math.PI / 2);
    shape(`M${r + 5} -4l-6 4l6 4Z`, '#fff3c1', '#ba233f', 2);
  }
  end();
}
export function ranger(p: Pen, h: Hero, time: number, selected: boolean, levelUp = false, thrown = false) {
  const { c, oval, shape, box, at, end } = p;
  const fallen = h.revive > 0,
    moving = Math.hypot(h.to[0] - h.at[0], h.to[1] - h.at[1]) > 1;
  const stride = moving ? Math.sin(time * 18) * 3 : 0;
  if (levelUp) {
    oval(0, -16, 40, 40, '#ffe44c55', gold, 4);
    for (const x of [-30, 30]) shape(`M${x} -22l-8 10h5v12h6v-12h5Z`, gold, ink, 2);
  }
  // In hand: the whole figure lights up, so the next tap clearly belongs to it.
  if (selected && !fallen) {
    oval(0, -18, 39, 43, '#ffe98a70', ink, 5);
    oval(0, -18, 39, 43, '', '#ffd75e', 3.5);
  }
  oval(0, 5, 24, 11, '#10453eb0', ink, 4.4);
  oval(0, 5, 24, 11, '', selected ? '#fff964' : '#52fff1', 3);
  if (fallen) {
    shape('M-5 4V-5H-13V-14H-5V-22H5V-14H13V-5H5V4Z', bone, pine, 2.5);
    return;
  }
  at(0, -Math.abs(stride) * 0.7, h.to[0] < h.at[0] ? -1.2 : 1.2, 1.2);
  // The fox ranger, in a sea-green hood and a saffron scarf.
  shape('M-3 -1Q-29 4 -24 -21Q-18 -14 -9 -16Z', '#de6028', ink, 2.4);
  shape('M-22 -16L-14 -12L-19 -11L-16 -7Q-23 -7 -22 -16Z', bone);
  for (const k of [-1, 1]) oval((5 + stride) * k, 3, 4, 3, '#6a3a27', ink, 2);
  shape('M-6 -16L-11 0Q0 4 11 0L7 -17Z', '#008a7b', ink, 2.6);
  shape('M-10 -11L-22 -7L-17 -14L-23 -17L-7 -17Z', gold, ink, 2);
  shape('M-10 -13L-14 -35L-6 -30Q0 -36 8 -30L15 -36L14 -17L6 -10Z', '#0e887c', ink, 2.6);
  shape('M-9 -24L-11 -31L-5 -26M10 -25L13 -32L12 -24', gold);
  shape('M-8 -22Q1 -30 12 -23L14 -17L4 -11L-7 -16Z', '#fb883a', ink, 1.8);
  shape('M-7 -19L3 -17L13 -20L11 -15L4 -12L-5 -16Z', bone);
  oval(0, -21, 1.6, 2.1, ink);
  oval(10, -21, 1.6, 2.1, ink);
  oval(6, -17, 2.2, 1.6, ink);
  shape('M-8 -13L3 -10L10 -13L7 -7L-5 -8Z', gold, ink, 1.7);
  if (!thrown) {
    shape('M11 -7L17 -25L22 -30L23 -22L15 -5Z', '#d3fcfa', ink, 2);
    shape('M8 -10L19 -5', '', ink, 4);
    shape('M8 -10L19 -5', '', gold, 2);
  }
  if (h.level > 2) shape('M-5 -29L-2 -39L2 -34L8 -39L7 -30Z', gold, ink, 1.6);
  end();
  health(p, -52, h.hp, h.maxHp, 40, '#48ffcb');
  box(-20, -68, 40, 14, 5, ink, gold, 1.5);
  c.font = '900 11px system-ui,sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = bone;
  c.fillText(`Lv ${h.level}`, 0, -61, 36);
}
/** Crossed blades over a raider the ranger has stopped. */
export function engaged({ shape }: Pen, y: number) {
  for (const d of [`M-9 ${y - 9}L9 ${y + 9}`, `M9 ${y - 9}L-9 ${y + 9}`]) {
    shape(d, '', ink, 6);
    shape(d, '', '#62fff1', 2.8);
  }
}
