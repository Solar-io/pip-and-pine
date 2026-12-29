import {
  ahead,
  bypasses,
  halfWidth,
  lineAt,
  stages,
  bend,
  course,
  finish,
  flight,
  height,
  lap,
  pickup,
  place,
  pulse,
  target,
  weapon,
  type Rally,
} from './rally';
import { alert, colors, crate, dart, emblem, gleam, lock, obstacle, type Prize } from './rallyArt';
import type { Bleed, Outlook } from '../contract';
import { dusk } from '../surround';
import { clamp, cream, ink, oval, poly, type Pen } from './art';
import { airs, stageSky, turf, verge } from './rallyScenery';

function arch(c: Pen, exit: boolean) {
  // Posts sit just outside the committed line; the lane itself stays clear.
  for (const side of [-1, 1]) {
    const x = side * 117;
    oval(c, '#1d304377', x, 0, 22, 6);
    poly(c, ink, x - 12, 0, x - 16, -215, x + 16, -215, x + 12, 0);
    poly(c, '#fda624', x - 6, -4, x - 11, -211, x + 10, -211, x + 6, -4);
    for (let i = 0; i < 5; i++)
      poly(c, ink, x - 9, -24 - i * 35, x + 9, -34 - i * 35, x + 9, -19 - i * 35, x - 9, -9 - i * 35);
  }
  // Leave enough clearance for the antlers and ears of passing rivals.
  c.translate(0, -70);
  poly(c, ink, -138, -214, 138, -214, 130, -139, -130, -139);
  poly(c, exit ? '#7ff6db' : '#ffbc2d', -130, -207, 130, -207, 124, -146, -124, -146);
  for (let i = -1; i <= 1; i++) {
    const x = i * 77;
    poly(c, ink, x - 34, -153, x, -197, x + 34, -153, x + 16, -153, x, -174, x - 16, -153);
  }
}
const stageAt = (d: number) => Math.min(2, Math.max(0, Math.floor(d / lap)));
function kart(
  c: Pen,
  body: string,
  shine: string,
  trim: string,
  steer: number,
  fire: number,
  brake: boolean,
  driver: number,
) {
  c.rotate(steer * 0.055);
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    // Rear slicks and suspension.
    oval(c, '#111e2c', 78, -28, 24, 37);
    c.fillStyle = '#142232';
    c.fillRect(59, -58, 38, 60);
    c.fillStyle = '#3b4657';
    c.fillRect(63, -56, 31, 16);
    c.fillStyle = '#213042';
    c.fillRect(70, -61, 6, 61);
    c.fillRect(85, -59, 5, 60);
    poly(c, trim, 32, -64, 74, -55, 70, -29, 42, -21);
    poly(c, shine, 32, -64, 74, -55, 67, -48, 36, -51);
    c.restore();
  }
  oval(c, ink, 0, -77, 51, 46);
  // A little pennant streams out from the driver's collar.
  const end = -127 + steer * 24;
  poly(c, driver === 4 ? '#ffb717' : trim, -24, -85, end, -92, end + 14, -78, end, -67, -26, -72);
  poly(c, driver === 4 ? cream : shine, -35, -83, end, -92, end + 8, -84, -39, -78);
  // Distinct helmet silhouettes: hare, bear, stag, mouse and the fox in orange.
  c.save();
  c.translate(steer * 8, 0);
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    if (driver === 4) {
      poly(c, ink, 10, -133, 41, -171, 50, -129, 39, -110);
      poly(c, body, 14, -132, 40, -162, 45, -123, 33, -111);
      poly(c, trim, 26, -133, 39, -154, 40, -131);
    } else if (driver === 0) {
      oval(c, ink, 26, -153, 15, 35, 0.32);
      oval(c, shine, 26, -153, 11, 31, 0.32);
      oval(c, trim, 24, -150, 5, 22, 0.32);
    } else if (driver === 2) {
      poly(
        c,
        ink,
        17,
        -133,
        38,
        -157,
        31,
        -172,
        40,
        -168,
        48,
        -157,
        58,
        -163,
        61,
        -182,
        67,
        -173,
        66,
        -157,
        31,
        -127,
      );
    } else {
      oval(c, ink, 36, -137, driver === 1 ? 18 : 25, driver === 1 ? 18 : 25);
      oval(c, shine, 36, -137, driver === 1 ? 14 : 21, driver === 1 ? 14 : 21);
      oval(c, trim, 36, -137, 10, 10);
    }
    c.restore();
  }
  c.restore();
  oval(c, ink, steer * 8, -103, 48, 46);
  oval(c, body, steer * 8, -106, 44, 40);
  oval(c, shine, steer * 8 - 5, -117, 38, 27);
  poly(c, cream, steer * 8 - 9, -145, steer * 8 + 8, -145, steer * 8 + 15, -82, steer * 8 - 13, -82);
  oval(c, '#ffffffa8', steer * 8 - 23, -130, 12, 6, -0.5);
  oval(c, ink, steer * 8, -84, 44, 14);
  oval(c, trim, steer * 8, -87, 26, 6);
  poly(c, ink, -75, -58, 75, -58, 62, -6, -62, -6);
  poly(c, body, -69, -56, 69, -56, 58, -19, -58, -19);
  poly(c, shine, -70, -57, 70, -57, 60, -48, -60, -48);
  c.fillStyle = ink;
  c.fillRect(-75, -20, 150, 15);
  c.fillStyle = '#69808b';
  c.fillRect(-66, -18, 132, 4);
  for (const x of [-43, 43]) {
    oval(c, ink, x, -37, 18, 13);
    oval(c, brake ? '#fff492' : '#ff5260', x, -37, 14, 9);
    oval(c, cream, x - 3, -40, 7, 3);
    oval(c, ink, x * 0.68, -11, 13, 11);
    oval(c, '#84959a', x * 0.68, -12, 9, 7);
    oval(c, '#152537', x * 0.68, -11, 6, 5);
    if (fire) {
      const a = x * 0.68;
      poly(c, '#ff8835', a - 13, -11, a + 13, -11, a, fire);
      poly(c, '#fff7ae', a - 8, -11, a + 8, -11, a, fire * 0.64);
    }
  }
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    poly(c, ink, 15, -66, 79, -78, 84, -57, 18, -53);
    poly(c, body, 17, -64, 76, -74, 78, -62, 18, -56);
    poly(c, cream, 17, -64, 76, -74, 78, -70, 19, -61);
    poly(c, ink, 57, -61, 80, -64, 84, -52, 61, -52);
    c.restore();
  }
  poly(c, cream, 0, -59, 19, -42, 0, -23, -19, -42);
  poly(c, trim, 0, -53, 10, -40, 3, -40, 3, -32, -3, -32, -3, -40, -10, -40);
}
const paints = [
  ['#107e88', '#51dec8', '#135765'],
  ['#864296', '#de90e4', '#552d6c'],
  ['#f3a522', '#ffe172', '#ad5425'],
  ['#3166b4', '#6ebef2', '#22366d'],
  ['#ed4224', '#ff8544', '#952e30'],
];
const horizon = 207;
function point(s: Rally, z: number) {
  const scale = 18 / (18 + z);
  // Project the road in the camera's tangent plane. Sample the curvature ahead
  // rather than sliding every strip sideways when entering or leaving a bend.
  const turn = 0.6 * bend(s.distance + z * 0.25) + 0.4 * bend(s.distance + z * 0.68);
  return {
    x: 480 - s.lane * 380 * scale + turn * 385 * (1 - scale) ** 2,
    y: horizon + (558 - horizon) * scale,
    w: 400 * scale,
    scale,
  };
}
// Project every racer, pickup, launch lip and its shadow in the same tangent plane.
function road(c: Pen, s: Rally, radius: number, reach = 159, behind = 4) {
  let far = point(s, reach + 1);
  const route = bypasses.find((g) => g.end >= s.distance - 6 && g.start < s.distance + 160);
  for (let d = Math.floor(s.distance) + reach; d >= Math.floor(s.distance) - behind; d--) {
    const near = point(s, d - s.distance);
    const strip = (a: number, b: number, color: string) =>
      poly(
        c,
        color,
        near.x + near.w * a,
        near.y + 1,
        far.x + far.w * a,
        far.y,
        far.x + far.w * b,
        far.y,
        near.x + near.w * b,
        near.y + 1,
      );
    const stage = stageAt(d);
    // Let the long ground wash show through. Small changes in value, not a
    // zebra pattern, mark the mowing lines / wakes / snow banks at speed.
    if (d % 12 < 6) {
      c.fillStyle = stage === 1 ? '#fff8be0c' : '#132d5f0c';
      c.fillRect(480 - radius, far.y, radius * 2, near.y - far.y + 0.5);
    }
    if (stage === 1) {
      // Stagger the joints in the pier; the water beyond belongs to the sky scene.
      strip(-1.22, 1.22, d % 3 ? '#b86e42' : '#783f35');
      strip(-1.2, 1.2, d % 3 ? '#d4985a' : '#995939');
    } else strip(-1.12, 1.12, stage === 2 ? '#ebf6ff' : '#eab267');
    strip(-1.06, 1.06, Math.floor(d / 3) % 2 ? '#ff5234' : cream);
    strip(-1, 1, '#25394d');
    strip(-0.956, 0.956, d % 8 < 4 ? '#51617d' : '#53637e');
    if (d <= finish && d % lap < 6 && d % lap >= 2) strip(-0.95, 0.95, '#fff4ce14');
    for (const side of [-1, 1]) {
      // Rubber worn into the racing line, with highlights along the bevelled kerbs.
      if (near.scale > 0.22) {
        strip(0.52 * side, 0.68 * side, '#23345624');
        strip(0.55 * side, 0.58 * side, '#24314a24');
        strip(1.045 * side, 1.06 * side, '#36193048');
        strip(1.0 * side, 1.012 * side, '#ffffdc8a');
      }
      strip(0.939 * side, 0.952 * side, cream);
      if (d % 9 < 4) strip(0.31 * side, 0.326 * side, '#fff3d5b0');
      if (d % lap === 0 || d % lap === 1) {
        for (let j = 0; j < 10; j++)
          strip(j * 0.1 * side, (j + 1) * 0.1 * side, (d + j + Number(side > 0)) % 2 ? ink : cream);
      }
    }
    if (route && d >= route.start && d < route.end) {
      const lane = lineAt(route, d) * 0.95,
        w = halfWidth * 0.95;
      const active = s.action?.cut !== undefined;
      strip(lane - w, lane + w, active ? '#2eebca88' : '#ffae2060');
      for (const side of [-1, 1])
        strip(lane + side * w - 0.014, lane + side * w + 0.014, active ? '#83ffed' : '#ffda56');
      if (d % 5 < 2) strip(lane - 0.07, lane + 0.07, cream);
    }
    // A low continuous crash rail. Its top, face and cast shadow share the
    // same segment endpoints, so the rail follows even a reversing bend.
    if (near.scale > 0.2 && (d % 40 < 31 || stage === 1)) {
      for (const side of [-1, 1]) {
        const a = side * 1.165;
        const x = near.x + near.w * a,
          u = far.x + far.w * a;
        const rail = (top: number, bottom: number, color: string) =>
          poly(
            c,
            color,
            x,
            near.y - near.scale * top,
            u,
            far.y - far.scale * top,
            u,
            far.y - far.scale * bottom,
            x,
            near.y - near.scale * bottom,
          );
        strip(side * 1.12, side * 1.19, '#152e4842');
        rail(43, 12, stage === 2 ? '#354a84' : '#164052');
        rail(40, 33, stage === 2 ? '#8cfbfe' : cream);
        if (d % 10 < 4) rail(30, 16, stage === 1 ? '#ff9734' : '#299c98');
      }
    }
    far = near;
  }
}
function driver(c: Pen, s: Rally, i: number, t: number, reduced: boolean) {
  const a = s.action,
    me = i === 4,
    r = me ? s : s.rivals[i],
    f = me ? null : a?.field[i];
  const air = height((me ? a : f)?.air ?? 0),
    stun = me ? a?.crash : f?.stun;
  const jet = me ? s.boost || a?.landing : f?.landing || f?.nitro;
  const steer = me ? s.steer : bend(r.distance);
  const [body, shine, trim] = paints[i];
  oval(c, '#10142782', 0, 2, 112 - 25 * air, 19 - 7 * air);
  if (me && a?.slide && !air && !reduced) {
    for (const side of [-1, 1]) {
      const x = side * 77,
        trail = x - steer * 73;
      poly(c, '#22233788', x - 15, -6, x + 15, -6, trail + 14, 81, trail - 18, 81);
      for (let j = 0; j < 6; j++) {
        const u = (t * 3 + j * 0.37) % 1;
        const dx = x + side * (17 + j * 3) - steer * 42 * u;
        poly(
          c,
          a.slide >= 0.4 ? '#fff794' : '#45f5dc',
          dx,
          u * 54,
          dx + side * 10,
          u * 54 + 4,
          dx - 24 * steer,
          u * 54 + 21,
        );
      }
    }
  }
  if (me && !air && (Math.abs(s.lane) > 0.93 || stun || s.bump)) {
    for (let i = 0; i < 12; i++) {
      const n = (t * 2 + i * 0.289) % 1,
        x = (i % 2 ? 1 : -1) * (75 + n * 93);
      oval(c, stun ? '#465877bd' : '#ffdb8eb0', x, 36 * n, 9 + 16 * n, 9 + 12 * n);
      if (stun || s.bump) gleam(c, x, -n * 88, 10, '#ffd147');
    }
  }
  if (me && a?.cut !== undefined) {
    oval(c, '#60ffe681', 0, 0, 124, 22);
    for (const side of [-1, 1])
      for (let j = 0; j < 3; j++) {
        const x = side * (88 + 12 * j);
        poly(c, '#fff4bb', x - 9, -8, x, -24, x + 9, -8, x, 13);
      }
    c.translate(0, -24);
  }
  c.translate(0, -air * (reduced ? 58 : 123));
  if (me && a?.wave) {
    const u = 1 - a.wave / pulse;
    for (let i = 0; i < 2; i++) {
      oval(c, '#2af6ff3a', 0, -26, 130 + u * 450 + i * 65, 47 + u * 146 + i * 26);
      c.beginPath();
      c.ellipse(0, -26, 130 + u * 450 + i * 65, 47 + u * 146 + i * 26, 0, 0, 2 * Math.PI);
      c.strokeStyle = i ? '#70ffff' : '#c1ffff';
      c.lineWidth = 8;
      c.stroke();
    }
  }
  if (stun) {
    for (let j = 0; j < 5; j++) {
      const angle = t * 7 + j * 1.257;
      gleam(c, Math.cos(angle) * 89, Math.sin(angle) * 23 - 187, 17, '#ffd24a');
      gleam(c, Math.cos(angle) * 89, Math.sin(angle) * 23 - 187, 8);
    }
    if (!me) {
      poly(c, '#2affff', -22, -262, 26, -262, 5, -230, 29, -230, -12, -189, 0, -220, -27, -220);
    }
  }
  if (s.action?.dart?.target === i || (a?.item === 'sting' && target(s) === i)) {
    c.save();
    c.translate(0, -228);
    c.scale(0.55, 0.55);
    lock(c);
    c.restore();
  }
  if (air) c.rotate(steer * 0.12);
  if (stun) c.rotate(0.19 * Math.sin(t * 13));
  if (jet && !stun) {
    for (const side of [-1, 1]) {
      const x = side * 31;
      poly(c, '#ff853633', x - 30, -10, x + 30, -10, x + side * 34, 120, x, 104);
      for (let j = 0; j < 6; j++) {
        const u = (t * 3 + 0.237 * j) % 1;
        gleam(c, x + side * u * (36 + j * 4), u * 83, 11 - u * 7, '#ffea80');
      }
    }
  }
  kart(c, body, shine, trim, steer, jet && !stun ? 65 + 11 * Math.sin(t * 31) : 0, me && s.speed === 19, i);
}
function panel(c: Pen, x: number, y: number, width: number, color: string) {
  poly(c, ink, x + 8, y, x + width, y, x + width - 9, y + 59, x, y + 59);
  poly(c, color, x + 10, y + 3, x + width - 4, y + 3, x + width - 11, y + 54, x + 3, y + 54);
}
function label(c: Pen, text: string, x: number, y: number, size: number, color = cream) {
  c.fillStyle = color;
  c.textAlign = 'center';
  c.font = `italic 900 ${size}px system-ui, sans-serif`;
  c.fillText(text, x, y);
}
function slot(c: Pen, kind: Prize | null, x: number) {
  panel(
    c,
    x,
    561,
    176,
    kind ? (kind === 'sting' ? '#c62433' : kind === 'storm' ? '#1260b9' : colors.boost) : '#253954',
  );
  if (!kind) {
    const left = x < 480;
    c.save();
    c.translate(x + 34, 589);
    c.scale(0.62, 0.62);
    if (left) emblem(c, 'boost');
    else lock(c);
    c.restore();
    label(c, left ? 'BOOST' : 'FIRE', x + 107, 600, 28, '#c1e1df');
    return;
  }
  c.save();
  c.translate(x + 35, 589);
  c.scale(0.65, 0.65);
  emblem(c, kind);
  c.restore();
  label(c, kind.toUpperCase(), x + 108, 600, 27, kind === 'boost' ? ink : cream);
}
function hud(c: Pen, s: Rally, radius: number) {
  const a = s.action,
    rank = place(s);
  const wide = radius > 480;
  const left = 480 - radius + 24;
  // Top row clears Pause. Prompts below it can use the entire right inset.
  const right = 480 + radius - 96;
  panel(c, left, 18, 130, '#ffbb36');
  label(c, ['', '1st', '2nd', '3rd', '4th', '5th'][rank], left + 65, 60, 42, ink);
  const x = left + 164,
    w = right - x - 170;
  c.fillStyle = ink;
  c.fillRect(x, 41, w, 14);
  c.fillStyle = '#ffe9ab';
  c.fillRect(x, 46, w, 4);
  for (let i = 0; i <= 3; i++) {
    const px = x + (w * i) / 3;
    c.fillStyle = ink;
    c.fillRect(px - 3, 33, 6, 30);
    if (i === 3) {
      for (let j = 0; j < 8; j++) {
        c.fillStyle = j % 2 === Math.floor(j / 4) ? ink : cream;
        c.fillRect(px + (j % 4) * 7, 21 + 7 * Math.floor(j / 4), 7, 7);
      }
    }
  }
  [...s.rivals, s].forEach((r, i) => {
    const px = x + w * clamp(r.distance / finish, 0, 1),
      rad = i === 4 ? 14 : 9;
    oval(c, ink, px, 48, rad + 3, rad + 3);
    oval(c, i === 4 ? cream : paints[i][1], px, 48, rad, rad);
    if (i === 4) oval(c, paints[i][0], px, 48, 10, 10);
    else if (a?.field[i].stun) gleam(c, px, 38, 10);
  });
  panel(c, right - 126, 18, 126, ink);
  label(c, `${Math.min(3, 1 + Math.floor(s.distance / lap))} / 3`, right - 63, 58, 33);
  const inset = wide ? 224 : 18;
  const boostX = 480 - radius + inset,
    itemX = 480 + radius - inset - 176;
  slot(c, s.charge || s.boost || a?.landing ? 'boost' : null, boostX);
  slot(c, a?.item ?? null, itemX);
  if (a?.slide) {
    c.save();
    if (wide && radius < 525) {
      // Compress the meter, not the kart, on nearly square touch displays.
      const fit = (radius - 400) / 125;
      c.translate(480 * (1 - fit), 590 * (1 - fit));
      c.scale(fit, fit);
    }
    panel(c, 365, 561, 230, ink);
    label(c, a.slide >= 0.4 ? 'RELEASE!' : 'DRIFT', 480, 596, 27, cream);
    c.fillStyle = '#3bf6d4';
    c.fillRect(377, 604, 200 * (a.slide / 0.4), 8);
    c.restore();
  }
  if (s.boost || a?.landing) {
    c.fillStyle = cream;
    c.fillRect(boostX + 8, 607, 155 * Math.max(s.boost / 1.55, (a?.landing ?? 0) / 0.84), 5);
  }
  if (a?.item === 'storm') {
    const count = s.rivals.filter(
      (r, i) => !a.field[i].stun && Math.abs(r.distance - s.distance) <= 48,
    ).length;
    if (count) {
      oval(c, ink, itemX + 28, 540, 26, 26);
      oval(c, '#52f3ff', itemX + 28, 540, 22, 22);
      label(c, String(count), itemX + 28, 550, 29, ink);
    }
  }
  const gate = bypasses.find((g) => g.end > s.distance && g.start - s.distance < 95);
  if (gate && (gate.start > s.distance || a?.cut !== undefined)) {
    const aiming = gate.start > s.distance;
    const side = (aiming ? gate.from : gate.to) < 0 ? 'LEFT' : 'RIGHT';
    const x = side === 'LEFT' ? left : 480 + radius - 248;
    panel(c, x, 87, 224, aiming ? '#ffc335' : '#50f3d4');
    label(c, `${aiming ? 'CUT' : 'EXIT'} ${side}`, x + 112, 126, 29, ink);
    if (!aiming) {
      c.fillStyle = ink;
      c.fillRect(x + 12, 136, 198 * clamp((s.distance - gate.start) / (gate.end - gate.start), 0, 1), 5);
    }
  } else if (!a?.flash && s.distance % lap < 78) {
    panel(c, 320, 87, 320, ink);
    label(c, stages[stageAt(s.distance)].toUpperCase(), 480, 126, 29);
  }
  if (a?.flash) {
    const color = a.crash ? '#ff6944' : a.air ? '#3bf6d4' : '#ffcc56';
    panel(c, 337, 86, 286, color);
    label(c, a.message.toUpperCase(), 480, 126, 28, ink);
  }
  // Keep the pursuer cues in the gap between slots, above the drift meter if active.
  const spread = Math.min(238, itemX - 480 - 42);
  s.rivals.forEach((r, i) => {
    const gap = s.distance - r.distance;
    const locked = a?.dart?.target === i || (a?.item === 'sting' && target(s) === i);
    if (gap <= 0 || gap > (locked ? 100 : 48)) return;
    const px = 480 + clamp((r.lane - s.lane) * 280, -spread, spread),
      py = (a?.slide ? 541 : 614) - Math.min(gap, 46) * 0.8;
    if (locked) {
      c.save();
      c.translate(px, py);
      c.scale(0.52, 0.36);
      lock(c);
      c.restore();
    }
    if (a?.field[i].stun) gleam(c, px, py - 27, 13, '#ffe042');
    poly(c, ink, px - 25, py - 15, px + 25, py - 15, px, py + 11);
    poly(c, paints[i][1], px - 15, py - 11, px + 15, py - 11, px, py + 5);
  });
}
// A letterboxed race still has a sky over it, and the same tarmac runs on
// under the kart and out past the bottom of the glass.
export function roadside(c: Pen, s: Rally, v: Outlook) {
  const stage = stageAt(s.distance),
    wide = v.right - v.left;
  if (v.top < -2) {
    const air = c.createLinearGradient(0, v.top, 0, 0);
    air.addColorStop(0, airs[stage][0]);
    air.addColorStop(1, airs[stage][1]);
    c.fillStyle = air;
    c.fillRect(v.left - 2, v.top - 2, wide + 4, 4 - v.top);
    for (const [x, k, r] of [[150, 0.24, 62], [690, 0.4, 88], [330, 0.62, 46], [860, 0.72, 54]]) {
      const y = v.top * k;
      c.globalAlpha = stage === 1 ? 0.35 : 0.8;
      oval(c, '#fff6d5', x, y, r, r * 0.13);
      oval(c, '#fff6d5', x + r * 0.28, y - r * 0.11, r * 0.34, r * 0.17);
      oval(c, '#fff6d5', x - r * 0.14, y - r * 0.07, r * 0.5, r * 0.15);
      c.globalAlpha = 1;
    }
  }
  if (v.bottom > 642) {
    c.fillStyle = turf[stage];
    c.fillRect(v.left - 2, 638, wide + 4, v.bottom - 636);
    road(c, s, Math.max(480, wide / 2 + 2), 2, 14);
  }
  dusk(c, v, 960, 640, '9,22,36', 0.5);
}
export function paintRally(c: Pen, s: Rally, bleed: Bleed = { side: 0, top: 0, bottom: 0 }) {
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const t = reduced ? 0 : s.time,
    a = s.action;
  // Leave the original playfield coordinates intact. Wider canvases expose
  // more of the same camera plane without changing the size of any kart.
  const width = Math.max(960, (c.canvas?.width ?? 1920) / 2);
  const radius = width / 2;
  c.save();
  c.translate(radius - 480, 0);
  const pan = reduced ? 0 : 100 * Math.sin(s.distance * 0.008) - s.lane * 14;
  stageSky(c, stageAt(s.distance), pan, t, radius);
  if (bleed.top) {
    c.fillStyle = airs[stageAt(s.distance)][1];
    c.fillRect(480 - radius, -bleed.top, width, bleed.top + 1);
  }
  if (bleed.bottom) {
    c.fillStyle = turf[stageAt(s.distance)];
    c.fillRect(480 - radius, 639, width, bleed.bottom + 1);
  }
  road(c, s, radius, 159, bleed.bottom ? 8 : 4);
  // Fade the far cut of the road into the air above the valley floor.
  const haze = c.createLinearGradient(0, horizon, 0, horizon + 70);
  haze.addColorStop(0, 'transparent');
  haze.addColorStop(0.47, ['#83bca387', '#eeb78c80', '#6b79b080'][stageAt(s.distance)]);
  haze.addColorStop(1, 'transparent');
  c.fillStyle = haze;
  c.fillRect(480 - radius, horizon, width, 70);
  // Bucket by road metre, so a close kart can hide a distant ramp but not its warning.
  const start = Math.floor(s.distance);
  const objects: { z: number; lane: number; draw: () => void }[] = [];
  for (const g of bypasses)
    for (const exit of [false, true]) {
      const z = (exit ? g.end : g.start) - s.distance;
      if (z >= -3 && z < 130) objects.push({ z, lane: exit ? g.to : g.from, draw: () => arch(c, exit) });
    }
  s.rivals.forEach((r, i) => {
    const z = (r.distance - s.distance + finish) % lap;
    if (z < 130) objects.push({ z, lane: r.lane, draw: () => driver(c, s, i, t, reduced) });
  });
  for (const f of course) {
    const z = f.distance - s.distance;
    if (z >= -3 && z < 130) objects.push({ z, lane: f.lane, draw: () => obstacle(c, f.kind) });
  }
  for (let i = s.next; i < 36 && i <= s.next + 1; i++) {
    const p = pickup(i),
      box = weapon(i),
      z = p.distance - s.distance;
    if (z < 130 && (a?.cut === undefined || p.distance > bypasses[a.cut].end)) {
      objects.push(
        { z, lane: p.lane, draw: () => crate(c, 'boost', t) },
        { z, lane: box.lane, draw: () => crate(c, box.kind, t) },
      );
    }
  }
  objects.sort((a, b) => b.z - a.z);
  let next = 0;
  for (let d = start + 130; d >= start - 3; d--) {
    const z = d - s.distance;
    verge(c, stageAt(d), d, z, bend(d + 15), radius, point(s, z));
    while (next < objects.length && Math.floor(objects[next].z + s.distance) === d) {
      const obj = objects[next++];
      const p = point(s, obj.z);
      c.save();
      c.translate(p.x + obj.lane * p.w * 0.95, p.y);
      c.scale(p.scale, p.scale);
      obj.draw();
      c.restore();
    }
  }
  // Keep the signal visible above intervening traffic on narrow screens.
  const upcoming = ahead(s.distance);
  if (upcoming && upcoming.distance - s.distance < 68 && !a?.air) {
    const p = point(s, upcoming.distance - s.distance);
    c.save();
    c.translate(p.x + upcoming.lane * p.w * 0.95, Math.min(337, p.y - p.scale * 130 - 18));
    c.scale(0.86, 0.86);
    alert(c, upcoming.kind === 'ramp');
    c.restore();
  }
  if (!reduced && s.speed > 34) {
    const boost = s.boost || a?.landing;
    const strength = clamp((s.speed - 34) / 6, 0, 1);
    const focus = point(s, 72).x;
    // Rays draw out from the vanishing point. Their tips pass out of frame
    // before recycling, and only the outer field gets the long boost strokes.
    for (let i = 0; i < 24; i++) {
      const n = (i * 0.378 + t * (boost ? 1.9 : 1.25)) % 1,
        side = i % 2 ? 1 : -1;
      const x = 480 + side * radius * (0.49 + n * 0.56);
      const y = 192 + (0.47 + n * 0.66) * (66 + (i % 7) * 72);
      const length = (boost ? 0.33 : 0.14) * n * strength;
      const end = x + (x - focus) * length,
        tip = y + (y - horizon) * length;
      poly(c, boost ? '#fffbcbad' : '#fffcea72', x, y, end, tip, end, tip + (boost ? 7 : 4) * n);
    }
  }
  c.save();
  c.translate(480, 558);
  c.scale(1.14, 1.14);
  if (!reduced && !a?.air) c.rotate(s.steer * (a?.slide ? 0.11 : 0.045));
  driver(c, s, 4, t, reduced);
  c.restore();
  if (a?.dart) {
    const d = a.dart,
      p = point(s, Math.max(0, d.distance - s.distance));
    c.save();
    c.translate(
      p.x + p.w * d.lane * 0.95,
      p.y - 92 - p.scale * 43 - 102 * Math.sin((Math.PI * d.life) / flight),
    );
    const scale = Math.max(0.6, p.scale);
    c.scale(scale, scale);
    dart(c);
    c.restore();
  }
  hud(c, s, radius - bleed.side);
  c.restore();
}
