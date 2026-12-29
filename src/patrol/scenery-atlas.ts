import { line, oval, poly, type Ink } from '../action/kit';
import { cut, light, slab, tau, tint } from './ink-brush';
import { glow, harbor, place } from './scenery-ports';
import type { Dice } from './scenery';

const shade = '#10182e84', metal = '#272536';
function crater(c: Ink, r: number) {
  oval(c, 2, 3, r, r * .77, '#20253a77', '#969fa9', 2);
  oval(c, 0, 0, r, r * .75, '#4d586c', '#737e90', 4);
  oval(c, -r * .1, -r * .14, r * .78, r * .58, '#292c42');
  oval(c, r * .15, r * .06, r * .62, r * .42, '#444e64');
}
function cleft(c: Ink, d: Dice, length: number, depth: number) {
  let x = 0;
  for (let i = 0; i < length; i += 18) {
    const u = x + d() * 39 - 19;
    line(c, '#aad6dc9e', depth * 3, x, i - 3, u, i + 15);
    line(c, '#19315899', depth * 1.7, x, i, u, i + 18);
    if (d() < .48) line(c, '#d7f2ec87', 1.4, u, i + 18, u + 16, i + 35, u + 13, i + 48);
    x = u;
  }
}

// Beds are visible between the escarpments, below buildings and treelines.
export function bed(c: Ink, id: number, d: Dice) {
  if (id === 2) for (let i = 0; i < 23; i++) {
    place(c, 50 + d() * 380, 190 + d() * 1540, 1, d() * 6, () => {
      cut(c, '#80c5d434', '#c4ede94c', 2, -52, 18, -18, -94, 38, -63, 79, 54, 3, 111);
      cleft(c, d, 119, 1.6);
    });
  }
  if (id === 3) for (let i = 0; i < 24; i++) {
    const y = 32 + i * 80;
    for (let j = 0; j < 6; j++) {
      c.beginPath(); c.moveTo(0, y - 45 + j * 4);
      c.bezierCurveTo(166, y + 103, 358, y - 108 + j * 14, 480, y + 42);
      c.lineWidth = j === 3 ? 7 : 1.6; c.strokeStyle = j % 2 ? '#ffd27923' : '#3e173835'; c.stroke();
    }
  }
  if (id === 4 || id === 9) {
    const crown = id === 9;
    for (let y = -12; y < 1920; y += 24) for (let x = -24; x < 480; x += 48) {
      const u = x + (y % 48 > 0 ? 24 : 0);
      if (!crown && d() < .57) continue;
      slab(c, d() < .5 ? '#040c2061' : '#83948a29', u, y, 47, 23);
      line(c, '#e1cb8b33', 1, u, y + 23, u, y, u + 46, y);
    }
    for (let y = 235; y < 1920; y += 480) place(c, 240, y, 1, 0, () => {
      for (const r of [125,119,94,73,68]) oval(c, 0, 0, r, r, 'transparent', '#f1d69055', 2);
      for (let j = 0; j < 24; j++) {
        c.rotate(tau / 24);
        cut(c, '#c7be851d', '#ede29433', 1.5, 0, -117, 9, -103, 0, -80, -9, -103);
        if (!(j % 3)) cut(c, '#d0b97a24', '#d6b36963', 1.4, 0, -63, 13, -20, 0, 0, -13, -20);
      }
    });
  }
  if (id === 5) for (let i = 0; i < 145; i++) {
    const x = d() * 480, y = 72 + d() * 1776;
    place(c, x, y, .4 + d(), d() * 4, () => {
      light(c, 0, 0, 44, '#ffb92b8a');
      cut(c, '#552239', '#ef6427', 2, -28, 5, -11, -28, 18, -23, 22, 4, -6, 13);
      line(c, '#ffad39', 2, -25, 6, -6, 15, 16, 9);
    });
  }
  if (id === 6) for (let i = 0; i < 62; i++) {
    const x = d() * 480, y = 140 + d() * 1640;
    for (let j = 0; j < 9; j++) {
      const u = x + d() * 104 - 52, v = y + d() * 58 - 29;
      light(c, u + 13, v + 13, 68, '#13244096');
      light(c, u, v, 62, '#bcd4dc77');
    }
  }
  if (id === 8) for (let i = 0; i < 113; i++) place(c, d() * 480, 65 + d() * 1790, 1, 0, () => crater(c, 3 + d() ** 3 * 46));
}

function iceberg(c: Ink, d: Dice) {
  oval(c, 0, 8, 85, 58, '#81cee145', '#adf6e281', 2);
  for (let i = 0; i < 9; i++) {
    const x = d() * 104 - 52, y = i * 9 - 27, h = 41 + d() * 74;
    poly(c, shade, x - 25, y, x + 33, y, x + 85, y + 45, x + 20, y + 31);
    cut(c, '#4378a2', '#a2dcec', 1, x - 34, y, x - 15, y - h, x + 16, y - h * .68, x + 26, y, x, y + 11);
    poly(c, '#93c7d3', x - 34, y, x - 15, y - h, x - 3, y - h * .5, x, y + 10);
    poly(c, '#def1dc', x - 28, y - 28, x - 15, y - h, x + 16, y - h * .68, x - 7, y - h * .4, x - 18, y - h * .5);
    line(c, '#c8f2df', 2, x - 4, y + 4, x - 12, y - h * .57);
  }
}
function butte(c: Ink, d: Dice) {
  oval(c, 45, 30, 91, 40, shade, undefined, 0, .42);
  for (let j = 0; j < 10; j++) {
    const x = (d() - .5) * 99, y = j * 9 - 19, w = 14 + d() * 25, h = 59 + d() * 50;
    cut(c, tint(c, x - w, 0, x + w, 0, '#d28342', '#a54d32', '#552535'), '#5d3035', 1.5,
      x - w, y, x - w * .7, y - h, x + w * .6, y - h, x + w, y, x + 2, y + 15);
    for (let k = 0; k < 6; k++) {
      const u = x + (d() - .5) * w;
      line(c, '#44212c65', 1 + d() * 4, u, y - h, u + 3, y - d() * 48);
      line(c, k % 2 ? '#eb9a4b81' : '#51223056', 1.6, x - w * .71, y - k * 9, x, y - k * 9 + 6, x + w * .61, y - k * 9 + 1);
    }
    cut(c, '#c8703a', '#f3b761', 1.5, x - w * .72, y - h, x, y - h - 8, x + w * .63, y - h, x + 3, y - h + 10);
  }
}
function bloom(c: Ink) {
  for (let i = 0; i < 5; i++) {
    c.rotate(tau / 5);
    oval(c, 0, -6, 5, 8, '#be5178', '#f6b093', 1);
    line(c, '#641d55', 1, 0, -9, 0, -3);
  }
  oval(c, 0, 0, 3, 3, '#ffd884');
}
function temple(c: Ink, d: Dice) {
  for (let i = 0; i < 6; i++) {
    const w = 89 - i * 11, y = -i * 5;
    slab(c, '#1a3440', -w, y - w * .72, 2 * w, w * 1.44 + 7);
    slab(c, i % 2 ? '#667661' : '#798068', -w, y - w * .72, 2 * w, w * 1.44);
    line(c, '#b7af7a', 2, -w, y + w * .72, -w, y - w * .72, w, y - w * .72);
    for (let x = -w; x < w; x += 13) line(c, '#253a3d99', 1.5, x, y + w * .72 - 7, x, y + w * .72 + 2);
  }
  for (let y = 0; y < 76; y += 6) {
    slab(c, '#354139', -16, y, 32, 5); slab(c, '#ae9e71', -16, y, 32, 3);
  }
  oval(c, 0, -30, 27, 21, '#153239', '#b7a265', 4);
  for (let i = 0; i < 42; i++) {
    const x = (i % 2 ? 1 : -1) * (24 + d() * 70), y = d() * 112 - 65;
    oval(c, x, y, 13, 7, '#2b533b', undefined, 0, x);
    if (d() < .46) place(c, x, y, .56 + d() * .65, d(), () => bloom(c));
  }
  place(c, 0, -30, 1.48, 0, () => bloom(c));
}
function stack(c: Ink, storm: boolean) {
  oval(c, 12, 16, 61, 33, shade, undefined, 0, .5);
  if (storm) {
    cut(c, '#27354d', '#7a9ea6', 2, -42, 0, -15, -81, 0, -133, 18, -74, 39, 0, 0, 26);
    poly(c, '#697b8e', -42, 0, 0, -133, -7, -16, 0, 26);
    line(c, '#b6e6e6', 2.5, -15, -12, -5, -56, -12, -50, 0, -126);
  } else {
    slab(c, tint(c, -35, 0, 35, 0, '#492633', '#994834', '#301e32'), -35, -62, 70, 71);
    oval(c, 0, 8, 35, 17, '#331c29');
    for (let i = 0; i < 8; i++) slab(c, '#ef6f29', -28 + i * 8, -39, 3, 34);
    for (let i = 0; i < 3; i++) oval(c, 0, -46 + i * 24, 35, 16, 'transparent', '#211a2c', 6);
  }
  for (let i = 0; i < 3; i++) {
    const y = -57 - i * 9;
    oval(c, 0, y, 41, 19, storm ? '#35495f' : metal, '#ac8461', 2.5);
    oval(c, 0, y + 1, 33, 15, storm ? '#a8e4e6' : '#ff7736');
  }
  light(c, 0, -75, 71, storm ? '#91edffa1' : '#ff651aba');
  if (storm) {
    oval(c, 0, -76, 21, 10, '#395375', '#a79876', 2);
    line(c, metal, 5, 0, -78, 0, -145);
    line(c, '#fae4a0', 1.5, -1, -81, -1, -145);
    oval(c, 0, -145, 6, 6, '#bafaff');
    light(c, 0, -145, 40, '#79f7f9');
  } else for (let i = 0; i < 8; i++) oval(c, 3 * i, -86 - 7 * i, 12 + i * 3, 13 + i * 2, '#38233657');
}
function atoll(c: Ink, d: Dice) {
  for (let i = 0; i < 5; i++) {
    const s = 121 - 13 * i;
    oval(c, 0, 0, s, s * .65, ['#74d1ba42','#aedab97f','#f4d893','#dbb871','#3d846c'][i], '#d4edc2a9', 2.3);
  }
  for (let i = 0; i < 22; i++) {
    const a = tau * i / 22, x = Math.sin(a) * 75, y = 49 * Math.cos(a);
    if (i % 3 === 1) {
      oval(c, x, y, 8, 7, '#fff2ce', '#755967', 1.5); oval(c, x - 2, y - 2, 3, 3, '#fff');
    } else place(c, x, y, .65 + d() * .56, d(), () => {
      line(c, '#85513b', 5, 0, 0, 4, -14, 3, -31);
      c.translate(3, -31);
      for (let j = 0; j < 9; j++) {
        c.rotate(tau / 9);
        cut(c, j % 2 ? '#225a49' : '#548347', '#193e3e', 1, 0, 0, -4, -11, -1, -25, 3, -17, 1, -15, 5, -13);
        line(c, '#a0af64', 1, 0, 0, -1, -20);
      }
    });
  }
}
function observatory(c: Ink) {
  for (const k of [-1, 1]) {
    slab(c, metal, k * 48 - 8, -73, 16, 156);
    for (let i = 0; i < 6; i++) {
      const x = k * 48 - 28, y = -90 + i * 31;
      slab(c, '#bbb7a7', x, y, 56, 28); slab(c, '#263c5b', x + 1, y + 1, 54, 26);
      for (let j = 1; j < 9; j++) slab(c, '#72818f', x + j * 6, y, 1, 28);
      slab(c, '#939999', x, y + 14, 56, 1);
    }
  }
  oval(c, 11, 14, 48, 34, shade);
  oval(c, 0, 1, 47, 35, '#222439', '#ad9474', 4);
  oval(c, 0, -13, 46, 36, '#a8a997', metal, 3);
  oval(c, 6, -9, 35, 30, '#737984');
  for (let i = 0; i < 12; i++) {
    const a = tau * i / 12;
    line(c, '#4a5261', 1.4, 39 * Math.cos(a), 31 * Math.sin(a) - 12, 8, -6);
  }
  line(c, metal, 3, 18, 14, -22, -48, 35, -22);
  oval(c, -22, -48, 7, 6, '#d3b986', metal, 1.5);
  glow(c, -23, -50, 18);
}
function turret(c: Ink) {
  oval(c, 31, 21, 58, 27, shade, undefined, 0, .62);
  slab(c, tint(c, -33, 0, 33, 0, '#cbae7f', '#786157', '#3d3949'), -33, -67, 66, 77);
  for (let i = 0; i < 5; i++) {
    const x = i * 12 - 24;
    slab(c, metal, x - 3, -42, 7, 27);
    slab(c, '#efbd67', x - 2, -41, 4, 19); glow(c, x, -38, 14);
  }
  oval(c, 0, -62, 40, 25, metal, '#ecb66b', 3);
  for (let i = 0; i < 12; i++) {
    const a = tau * i / 12, b = a + tau / 12;
    cut(c, i < 3 || i > 8 ? '#613345' : '#9c3940', '#c08554', 1.2,
      0, -141, 37 * Math.cos(a), 21 * Math.sin(a) - 63, 37 * Math.cos(b), 21 * Math.sin(b) - 63);
  }
  line(c, '#fedc83', 2, 0, -135, 0, -161);
  poly(c, '#c83b32', 0, -161, 30, -156, 19, -149, 28, -143, 0, -146);
}

export function landmarks(c: Ink, id: number, d: Dice) {
  if (id < 2) return harbor(c, id === 1);
  for (let j = 0; j < 6; j++) {
    const x = j % 2 ? 397 : 83, y = 213 + j * 303;
    if (id === 6) {
      const a = j % 2 ? -1 : 1;
      const points = [x, y - 145, x + a * 31, y - 113, x + a * 28, y - 86, x + a * 75, y - 52, x + a * 60, y - 51, x + a * 118, y - 23];
      line(c, '#8ee2ff69', 9, ...points); line(c, '#d0f5f8', 2.2, ...points);
    }
    if (id === 5 || id === 9) {
      const a = j % 2 ? 1 : -1;
      for (let i = 0; i < 3; i++) {
        const u = x + i * a * 30;
        line(c, metal, 21, u, y - 28, u, y - 136, x + a * 119, y - 154);
        line(c, '#79524b', 16, u, y - 28, u, y - 136, x + a * 119, y - 154);
        line(c, '#dfa354', 3, u - 5, y - 28, u - 5, y - 136, x + a * 119, y - 154);
        for (let k = 0; k < 6; k++) slab(c, metal, u - 9, y - 130 + k * 18, 18, 3);
      }
    }
    place(c, x, y, j % 3 === 1 ? .8 : 1, 0, () => {
      switch (id) {
        case 2: iceberg(c, d); break;
        case 3: butte(c, d); break;
        case 4: place(c, 0, 0, 1, -.2, () => temple(c, d)); break;
        case 5: case 6: stack(c, id === 6); break;
        case 7: atoll(c, d); break;
        case 8: place(c, 0, 0, 1, .36, () => observatory(c)); break;
        case 9: turret(c); place(c, j % 2 ? 43 : -43, 34, .69, 0, () => turret(c)); break;
      }
    });
  }
}
