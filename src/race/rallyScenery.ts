import { cream, ink, oval, poly, type Pen } from './art';
import { gleam } from './rallyArt';

// Where each stage's sky and ground meet the edge of the picture.
export const airs = [['#12699f', '#279ccf'], ['#52307a', '#915bac'], ['#0b0d2c', '#171a4d']];
export const turf = ['#6da93f', '#206580', '#badcee'];

// The camera is centred on 480. Only the sky and ground washes span the entire
// viewport; peaks, structures and sprites keep their own size as the lens widens.
function wash(c: Pen, radius: number, y: number, end: number, ...colors: string[]) {
  const g = c.createLinearGradient(0, y, 0, end);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  c.fillStyle = g;
  c.fillRect(480 - radius, y, 2 * radius, end - y);
}

function peaks(c: Pen, pan: number, t: number, radius: number) {
  wash(c, radius, 0, 230, '#279ccf', '#87dfe6', '#ffedb5');
  oval(c, '#fff5b946', 699, 110, 78, 78);
  oval(c, '#fff3a8', 699, 110, 52, 52);
  for (let i = -2; i < 7; i++) {
    const x = i * 271 + 72 + pan * 0.4,
      y = 57 + ((i + 4) % 3) * 21;
    oval(c, '#fff6d5', x, y, 65, 7);
    oval(c, '#fff6d5', x + 17, y - 6, 20, 10);
    oval(c, '#fff6d5', x - 7, y - 3, 33, 8);
  }
  for (let i = -3; i < 8; i++) {
    const x = 251 * i + pan - 126,
      y = 86 + Math.sin(i * 8) * 32;
    poly(c, '#647fa6', x - 210, 218, x - 55, y + 49, x, y, x + 86, y + 70, x + 112, y + 68, x + 210, 218);
    poly(c, '#9fc7db', x - 210, 218, x - 55, y + 49, x, y, x - 30, y + 76, x + 9, y + 65, x - 92, 218);
    poly(c, '#799aba', x, y, x + 86, y + 70, x + 112, y + 68, x + 166, 190, x + 72, y + 91);
    poly(c, '#c8dfdd', x, y, x - 63, y + 85, x - 54, y + 64, x - 157, 180);
    poly(
      c,
      '#fff6dd',
      x - 78,
      y + 74,
      x,
      y,
      x + 85,
      y + 71,
      x + 33,
      y + 48,
      x + 41,
      y + 63,
      x - 4,
      y + 36,
      x - 37,
      y + 60,
      x - 28,
      y + 42,
    );
  }
  // High pasture, a stone railway and a second, closer layer of forest.
  for (let i = -5; i <= 11; i++) {
    const x = i * 158 + pan * 1.38,
      y = 156 + Math.sin(i * 5) * 19;
    oval(c, '#469b98', x, y + 71, 161, 71);
    poly(c, '#8fbf83', x - 114, y + 21, x - 30, y, x + 7, y, x + 97, y + 18, x, y + 8);
  }
  c.fillStyle = '#33777a';
  c.fillRect(-345, 164, 1650, 9);
  for (let i = -12; i <= 27; i++) {
    const x = 64 * i + pan * 1.67;
    poly(
      c,
      '#33777a',
      x - 28,
      172,
      x + 28,
      172,
      x + 14,
      178,
      x + 8,
      189,
      x + 8,
      222,
      x - 8,
      222,
      x - 8,
      189,
      x - 14,
      178,
    );
    poly(c, '#75b6a3', x + 8, 212, x + 3, 212, x + 3, 188, x + 12, 176, x + 27, 172, x + 14, 178, x + 8, 189);
  }
  // A cable catenary follows the full valley, not the edges of the old screen.
  const cable = (x: number) => 133 - (x - 480) ** 2 * 0.00018;
  c.beginPath();
  c.moveTo(-345, cable(-345));
  c.quadraticCurveTo(480, 133 + 825 ** 2 * 0.00018, 1305, cable(1305));
  c.strokeStyle = '#29405c';
  c.lineWidth = 2;
  c.stroke();
  for (const side of [-1, 1]) {
    const x = 480 + side * (260 + 83 * Math.sin(t * 0.39)) + pan * 0.78;
    c.save();
    c.translate(x, cable(x));
    c.fillStyle = ink;
    c.fillRect(-2, -1, 4, 17);
    poly(c, ink, -20, 12, 20, 12, 24, 23, 21, 40, 12, 45, -14, 45, -23, 39, -24, 22);
    poly(
      c,
      side === 1 ? '#ff512c' : '#ffc539',
      -19,
      15,
      18,
      15,
      21,
      23,
      18,
      39,
      10,
      42,
      -13,
      42,
      -20,
      37,
      -21,
      22,
    );
    c.fillStyle = ink;
    c.fillRect(-19, 19, 38, 12);
    c.fillStyle = '#8adde3';
    c.fillRect(-15, 20, 11, 9);
    c.fillRect(0, 20, 12, 9);
    c.fillStyle = cream;
    c.fillRect(-16, 33, 33, 3);
    c.restore();
  }
  // Little red mountain local crossing the arches.
  for (let i = 0; i < 4; i++) {
    const x = 888 + pan * 1.67 + 268 * Math.sin(t * 0.19) - 49 * i;
    c.fillStyle = '#284c61';
    c.fillRect(x - 1, 148, 49, 16);
    c.fillStyle = '#d64a36';
    c.fillRect(x + 1, 150, 45, 12);
    c.fillStyle = '#ffdf91';
    for (let j = 0; j < 4; j++) c.fillRect(x + 5 + 10 * j, 152, 7, 5);
  }
  for (let i = -44; i <= 110; i++) {
    const x = i * 15 + pan * 1.87;
    const y = 187 + 7 * Math.sin(i * 0.34) + 11 * Math.cos(i * 3.7);
    poly(c, '#216e70', x - 16, 218, x, y, x + 16, 218);
  }
}
// An alpine logging valley, a western harbour at low sun, then a night climb
// through the observatory. Distant silhouettes lag the trees in the foreground.
export function stageSky(c: Pen, stage: number, pan: number, t: number, radius: number) {
  if (!stage) {
    peaks(c, pan, t, radius);
    // A string of scarlet kites against the peaks.
    for (let i = 0; i < 3; i++) {
      const x = 108 + i * 31 + pan * 0.38,
        y = 119 - 15 * i + 4 * Math.sin(t + i);
      poly(c, ink, x, y, x + 1, y, x - 21, y + 66, x - 22, y + 66);
      poly(c, '#f3512b', x - 11, y, x - 2, y - 12, x + 10, y - 4, x, y + 18);
      poly(c, cream, x - 11, y, x + 10, y - 4, x, y + 4);
    }
    wash(c, radius, 207, 640, '#368583', '#92be58', '#b8d759', '#8bb83c', '#6da93f');
    return;
  }
  const night = stage === 2;
  if (night) {
    wash(c, radius, 0, 240, '#171a4d', '#674c98', '#e4889c');
    for (let i = 0; i < 90; i++) {
      const x = ((i * 151) % 1650) - 345,
        y = (i * 73) % 164;
      if (i % 8) oval(c, cream, x, y, 1.6, 1.6);
      else gleam(c, x, y, 5, '#a4f9ff');
    }
    oval(c, '#fdedba32', 685, 116, 76, 76);
    oval(c, cream, 685, 116, 53, 53);
    oval(c, '#d9ab9e', 662, 117, 9, 5);
    oval(c, '#eac494', 691, 87, 6, 6);
    for (let j = -3; j <= 9; j++) {
      const x = j * 185 + pan * 0.8,
        y = 86 + Math.sin(j * 5) * 35;
      poly(c, '#423466', x - 140, 218, x - 18, y + 21, x, y, x + 119, 214);
      poly(c, '#9680bb', x - 140, 218, x, y, x - 14, y + 53, x + 2, y + 42, x - 56, 218);
      poly(c, '#ffe7d3', x - 45, y + 54, x, y, x + 34, y + 36, x + 4, y + 25, x + 9, y + 39, x - 12, y + 31);
    }
    for (let j = -2; j < 5; j++) {
      const x = 110 + j * 385 + pan * 1.15;
      oval(c, '#27415c', x, 230, 190, 63);
      if (j === 1) continue;
      c.fillStyle = ink;
      c.fillRect(x - 46, 143, 92, 48);
      c.fillStyle = '#dea69c';
      c.fillRect(x - 43, 145, 84, 34);
      oval(c, ink, x, 140, 42, 35);
      oval(c, '#73afc8', x, 139, 39, 32);
      poly(c, '#ecf7eb', x - 37, 133, x - 23, 110, x - 5, 107, x - 17, 116, x - 22, 146);
      c.fillStyle = ink;
      c.fillRect(x - 47, 141, 94, 8);
      poly(c, ink, x - 6, 120, x + 45, 86, x + 55, 103, x, 133);
      poly(c, '#b2dced', x, 120, x + 45, 90, x + 49, 97, x + 4, 126);
      c.fillStyle = '#ffdf78';
      for (let k = -3; k <= 3; k++) c.fillRect(x + k * 11, 157, 6, 9);
    }
    for (let i = -30; i < 80; i++) {
      const x = i * 22 + pan * 1.58,
        y = 197 + 11 * Math.sin(i * 0.37);
      poly(c, '#273d68', x - 30, 213, x, y - 11, x + 32, 213);
      if (i % 3) oval(c, '#ffcc78', x, y + 3, 2, 2);
    }
    wash(c, radius, 207, 640, '#383f77', '#7789be', '#badcee');
  } else {
    wash(c, radius, 0, 225, '#915bac', '#ff9865', '#ffd680');
    oval(c, '#ffdda852', 301, 143, 100, 100);
    oval(c, '#fff29c', 301, 143, 68, 68);
    for (let i = -3; i < 9; i++) {
      const x = 201 * i + pan,
        y = 99 + Math.cos(i * 5) * 28;
      poly(c, '#995274', x - 164, 207, x - 45, y + 57, x, y, x + 24, y + 8, x + 67, y + 61, x + 124, 207);
      poly(c, '#eb7362', x - 103, 189, x, y, x + 18, y + 53, x - 18, y + 44, x - 39, 161);
    }
    wash(c, radius, 172, 640, '#ffbd6e', '#c8767d', '#3a889c', '#206580');
    for (let i = 0; i < 88; i++) {
      const x = ((i * 199 + pan * 0.3 + 1650) % 1650) - 345;
      const y = 185 + ((i * 87) % 207);
      oval(c, '#ffdf9e52', x, y, 6 + (i % 5) * 7, 1.4);
    }
    for (let i = 0; i < 26; i++) oval(c, '#ffe58c', 302 + 74 * Math.sin(i * 4), 172 + i * 2, 36 - i, 1.6);
    for (let j = -2; j < 6; j++) {
      const x = j * 342 + 95 + pan * 1.45;
      if (j % 2 === 0) {
        poly(c, ink, x - 87, 211, x - 39, 187, x + 27, 187, x + 106, 215);
        poly(c, cream, x - 24, 185, x - 12, 94, x + 10, 94, x + 24, 185);
        for (let k = 0; k < 3; k++)
          poly(
            c,
            '#ca3635',
            x - 14 - k * 4,
            105 + k * 29,
            x + 13 + k * 4,
            105 + k * 29,
            x + 15 + k * 4,
            118 + k * 29,
            x - 16 - k * 4,
            118 + k * 29,
          );
        c.fillStyle = ink;
        c.fillRect(x - 18, 78, 36, 19);
        c.fillStyle = '#fff47b';
        c.fillRect(x - 12, 80, 24, 12);
        poly(c, ink, x - 23, 79, x, 64, x + 23, 79);
        poly(c, '#fffbd347', x - 12, 85, x - 110, 104, x - 127, 79);
      }
      poly(c, cream, x + 65, 134, x + 65, 192, x + 104, 192);
      poly(c, '#ef4329', x + 62, 149, x + 62, 192, x + 39, 190);
      poly(c, ink, x + 30, 194, x + 111, 194, x + 99, 202, x + 47, 202);
    }
  }
}
function marker(c: Pen, stage: number, d: number) {
  if (stage === 1) {
    oval(c, '#21445355', 0, 1, 94, 17);
    for (const side of [-1, 1]) {
      c.fillStyle = '#63382e';
      c.fillRect(side * 54 - 12, -98, 24, 96);
      c.fillStyle = '#eb8a47';
      c.fillRect(side * 54 - 11, -93, 7, 85);
      oval(c, cream, side * 54, -97, 12, 6);
    }
    oval(c, ink, 0, -64, 54, 54);
    oval(c, '#f74f32', 0, -64, 48, 48);
    oval(c, cream, 0, -64, 36, 36);
    oval(c, '#1d5669', 0, -64, 23, 23);
    for (const j of [-1, 1]) {
      c.fillStyle = cream;
      c.fillRect(j * 37 - 10, -71, 20, 14);
      c.fillRect(-8, -72 + j * 37, 16, 16);
    }
  } else if (stage === 2) {
    oval(c, '#7ddfdd55', 0, 0, 98, 16);
    poly(c, ink, -18, 0, -9, -107, 9, -107, 18, 0);
    oval(c, '#ffe7a436', 0, -147, 82, 83);
    poly(c, ink, -25, -90, -36, -170, 36, -170, 25, -90);
    poly(c, '#ef7635', -20, -98, -28, -163, 28, -163, 20, -98);
    poly(c, '#fff69b', -13, -98, -18, -163, 18, -163, 13, -98);
    poly(c, ink, -47, -166, 0, -205, 47, -166);
    poly(c, '#30bab0', -41, -172, 0, -195, 11, -172);
  } else {
    // A cedar lodge cut from three planes, with a little sawn log stack.
    oval(c, '#14453170', 0, 0, 138, 22);
    c.fillStyle = ink;
    c.fillRect(-109, -127, 212, 125);
    for (let j = 0; j < 8; j++) {
      c.fillStyle = j % 2 ? '#c86734' : '#df7941';
      c.fillRect(-105, -116 + j * 14, 204, 13);
    }
    // A long side in shadow, chimney, gable and timber trim.
    poly(c, '#743f37', 99, -116, 151, -131, 151, -23, 99, -2);
    poly(c, ink, -3, -225, 59, -232, 170, -118, 118, -103);
    poly(c, '#bc3931', 6, -222, 57, -226, 161, -122, 127, -111);
    c.fillStyle = ink;
    c.fillRect(74, -218, 31, 61);
    c.fillRect(68, -221, 43, 12);
    c.fillStyle = '#c47948';
    c.fillRect(79, -209, 16, 51);
    poly(c, ink, -134, -108, 0, -225, 134, -108);
    poly(c, '#f8442e', -126, -117, 0, -217, 126, -117);
    poly(c, '#ffb445', -81, -124, 0, -195, 85, -124);
    poly(c, '#854330', -105, -108, 99, -108, 99, -96, -105, -88);
    oval(c, ink, 0, -148, 20, 20);
    oval(c, '#76d8d0', 0, -148, 14, 14);
    c.fillStyle = ink;
    c.fillRect(-26, -85, 52, 85);
    for (const j of [-1, 1]) {
      c.fillStyle = cream;
      c.fillRect(j * 64 - 19, -82, 38, 40);
      c.fillStyle = '#40bcd5';
      c.fillRect(j * 64 - 15, -79, 29, 29);
      c.fillStyle = cream;
      c.fillRect(j * 64 - 2, -79, 4, 29);
      c.fillRect(j * 64 - 15, -67, 29, 4);
      c.fillRect(j * 64 - 23, -48, 46, 6);
    }
    for (let i = 0; i < 3; i++) {
      const x = (d % 2 ? -1 : 1) * (73 + (i % 2) * 29),
        y = i === 2 ? -40 : -13;
      oval(c, ink, x, y, 19, 19);
      oval(c, '#ffbc65', x, y, 15, 15);
      oval(c, '#b24c2c', x, y, 8, 8);
    }
  }
}
function fir(c: Pen, snow: boolean) {
  oval(c, '#26534466', 8, 0, 97, 12);
  c.fillStyle = '#673f36';
  c.fillRect(-11, -107, 22, 107);
  c.fillStyle = '#ae6944';
  c.fillRect(-10, -110, 7, 106);
  for (let i = 0; i < 3; i++) {
    const y = -37 - 56 * i,
      w = 87 - 14 * i;
    poly(
      c,
      snow ? '#1e3e61' : '#164b48',
      -w,
      y,
      0,
      y - 130,
      w,
      y,
      w * 0.62,
      y - 9,
      w * 0.74,
      y + 5,
      0,
      y - 6,
      -w * 0.6,
      y + 8,
      -w * 0.5,
      y - 10,
    );
    poly(
      c,
      snow ? '#356a83' : ['#228362', '#2a9568', '#48b071'][i],
      -w,
      y,
      0,
      y - 130,
      0,
      y - 31,
      -w * 0.48,
      y - 15,
      -w * 0.38,
      y - 31,
    );
    if (snow)
      poly(
        c,
        '#b5ddff',
        -w,
        y,
        0,
        y - 130,
        w * 0.57,
        y - 56,
        0,
        y - 82,
        -w * 0.35,
        y - 45,
        -w * 0.29,
        y - 61,
      );
    else poly(c, '#9cc858', -w, y, 0, y - 130, -w * 0.32, y - 56, -w * 0.19, y - 60, -w * 0.74, y - 11);
  }
}
function sign(c: Pen, right: boolean) {
  c.fillStyle = ink;
  c.fillRect(-6, -87, 12, 87);
  c.fillStyle = cream;
  c.fillRect(-55, -143, 110, 82);
  c.fillStyle = '#f8a52b';
  c.fillRect(-51, -139, 102, 74);
  if (!right) c.scale(-1, 1);
  for (const x of [-42, 0])
    poly(c, ink, x, -132, x + 21, -132, x + 44, -102, x + 21, -72, x, -72, x + 22, -102);
}

function boat(c: Pen, side: number) {
  c.scale(side, 1);
  oval(c, '#1137596b', 0, 0, 139, 11);
  poly(c, ink, -112, -39, 113, -39, 76, -3, -81, -3);
  poly(c, '#f84c38', -105, -33, 94, -33, 80, -23, -95, -23);
  c.fillStyle = ink;
  c.fillRect(-6, -263, 9, 225);
  poly(c, cream, 3, -249, 109, -51, 3, -51);
  poly(c, '#ef834a', 35, -189, 53, -156, 3, -143, 3, -180);
  poly(c, '#ffbb38', -11, -201, -11, -49, -100, -49);
  poly(c, '#fd5034', 0, -263, -70, -248, 0, -230);
  oval(c, cream, 33, -3, 89, 4);
}

export function verge(
  c: Pen,
  stage: number,
  d: number,
  z: number,
  turn: number,
  radius: number,
  { x, y, w, scale }: { x: number; y: number; w: number; scale: number },
) {
  for (const side of [-1, 1]) {
    // A second row of staggered silhouettes opens out into the wings. Keep
    // occasional breaks so the viaduct, harbour and summit remain visible.
    if ((d + 6 * side) % 14 === 0 && z < 94) {
      const back = x + side * w * (2.4 + Math.sin(d) * 0.34);
      if (Math.abs(back - 480) < radius + 180 * scale) {
        c.save();
        c.translate(back, y);
        c.scale(scale, scale);
        if (stage === 1) boat(c, side);
        else {
          c.scale(1.55, 1.45 + 0.45 * Math.cos(d));
          fir(c, stage === 2);
          c.translate(side * 86, 0);
          c.scale(0.6, 0.68);
          fir(c, stage === 2);
        }
        c.restore();
      }
    }
    const board = d % 16 === 0 && z < 84 && turn * side < -0.36;
    const tree = !board && (d + (side === 1 ? 4 : 0)) % 12 === 0 && z < 103;
    const flag = !tree && !board && d % 40 === 2 && z < 80;
    if (!tree && !board && !flag && d % 6 && z > 36) continue;
    const px = x + side * w * (tree ? 1.71 + 0.12 * Math.sin(d) : board ? 1.3 : 1.17);
    if (Math.abs(px - 480) > radius + 151 * scale) continue;
    c.save();
    c.translate(px, y);
    c.scale(scale, scale);
    if (tree && (stage === 1 || d % 36 === 0 || d % 36 === 8)) {
      if (stage === 1) c.scale(0.9, 1.24);
      else if (stage === 0) c.scale(side, 1);
      marker(c, stage, d);
    } else if (tree) {
      c.scale(1.24, 1.53 + 0.29 * Math.sin(d * 3));
      fir(c, stage === 2);
    } else if (board) sign(c, turn > 0);
    else if (flag) {
      c.scale(side, 1);
      c.fillStyle = ink;
      c.fillRect(-5, -234, 10, 234);
      poly(c, ink, -5, -234, 80, -252, 80, -61, -5, -89);
      poly(c, d % 80 === 2 ? '#f94727' : '#00b8aa', 1, -230, 75, -245, 75, -68, 1, -92);
      for (const j of [0, 38, 76])
        poly(c, cream, 11, -191 + j, 38, -215 + j, 65, -191 + j, 65, -178 + j, 38, -200 + j, 11, -178 + j);
    } else if (d % 6 === 0) {
      c.fillStyle = cream;
      c.fillRect(-6, -52, 12, 52);
      c.fillStyle = '#ce4234';
      c.fillRect(-6, -45, 12, 16);
    } else if (z < 36 && d % 3 !== 1) {
      c.scale(side, 1);
      const a = 96 + Math.cos(d * 15 + side) * 64;
      if (stage) {
        oval(c, stage === 1 ? '#ffcd9188' : '#d5ffff91', a * 2, 0, 22 + a / 3, 3);
        oval(c, '#fff8dcbd', a * 2 + 38, 8, 16, 2);
      } else {
        poly(c, '#498044', a - 13, 1, a - 28, -14, a, -4, a + 7, -23, a + 11, -3, a + 28, -9, a + 16, 3);
        oval(c, d % 3 ? cream : '#fd6331', a + 7, -21, 7, 6);
        oval(c, '#ffb821', a + 7, -21, 3, 3);
      }
    }
    c.restore();
  }
}
