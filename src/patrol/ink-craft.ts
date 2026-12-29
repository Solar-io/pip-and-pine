import { clamp, line, oval, poly, type Ink } from '../action/kit';
import { cost, type Enemy, type Patrol } from './model';
import { bone, brass, cut, dark, finish, ice, light, mirror, slab, tau, tint } from './ink-brush';

// The round windscreen is the whole vulnerable area. Nothing on the outriggers can be hit.
export function patrolPlane(c: Ink, s: Patrol, t: number) {
  const boost = s.boost > 9, ready = s.charge >= cost(s);
  const bank = clamp(s.vx / 2100, -.16, .16);
  c.save();
  c.translate(s.x, s.y);
  oval(c, 7, 17, 31, 14, '#04132356', undefined, 0, bank);
  if (s.safe > 0) {
    const r = 39 + 1.5 * Math.sin(t * 6);
    oval(c, 0, 0, r, r, '#55f9ff22', '#aaffffbc', 1.6);
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.arc(0, 0, r + 3, t * 3 + i * tau / 3, t * 3 + i * tau / 3 + 1);
      c.strokeStyle = ice;
      c.lineWidth = 3;
      c.stroke();
    }
  }
  c.rotate(bank);
  c.scale(1 - Math.abs(bank), 1);
  mirror(c, side => {
    const reach = (boost ? 55 : 31) + 4 * Math.cos(t * 32 + side);
    light(c, 13, 19, boost ? 35 : 19, boost ? '#ff872abc' : '#36dbfebb');
    poly(c, boost ? '#ff6517' : '#19c5eb', 8, 10, 18, 10, 17, reach * .58, 13, reach, 10, reach * .7);
    poly(c, boost ? '#ffe448' : ice, 9, 12, 17, 12, 13, reach * .83);
    poly(c, bone, 10, 12, 16, 12, 13, reach * .63);
    // Forked tail, cambered gull wing, vermilion leading edge and brass tip light.
    cut(c, '#ee4a27', dark, 2, 1, 10, 16, 20, 18, 26, 1, 22);
    line(c, bone, 2, 6, 16, 12, 20);
    cut(c, tint(c, 10, -8, 10, 14, bone, '#fffdeb', '#99bccc', '#32557a'), dark, 2.8,
      4, -15, 18, -8, 34, 4, 36, 13, 22, 11, 7, 7);
    cut(c, '#f34926', dark, 1, 22, -4, 34, 4, 35, 12, 27, 10);
    line(c, bone, 1.4, 28, 2, 30, 9);
    line(c, '#455876', 1.3, 16, 4, 25, 6);
    line(c, '#ffe777', 2, 32, 5, 33, 9);
    cut(c, tint(c, 9, 0, 17, 0, '#974529', brass, bone, '#ff9e21', '#b4381c'), dark, 1.7,
      9, -7, 13, -14, 17, -6, 17, 12, 9, 13);
    slab(c, dark, 10, 7, 6, 4);
    line(c, boost ? brass : ice, 2, 11, 12, 15, 12);
    for (let i = 0; i < s.rig.fork; i++) line(c, dark, 1, 18 + i * 2, -4 + i, 18 + i * 2, -1 + i);
  });
  const enamel = tint(c, -10, 0, 10, 0, '#386281', '#cfede6', bone, '#fffbde', '#679ab5');
  cut(c, enamel, dark, 2.6, 0, -31, 5, -25, 10, -10, 10, 6, 5, 22, 0, 26, -5, 22, -10, 6, -10, -10, -5, -25);
  poly(c, '#f34621', -5, -22, 0, -29, 5, -22, 7, -14, 0, -18, -7, -14);
  line(c, '#e94724', 4, 0, 11, 0, 21);
  if (s.cooldown > .095) light(c, 0, -29, 14, '#d9fff8db');
  oval(c, 0, 0, 10, 10, dark, bone, 1.6);
  oval(c, 0, 0, 8, 8, '#105780', ready ? brass : ice, 2);
  oval(c, -1, -2, 5.7, 4.6, '#50e0ea');
  oval(c, -3, -4, 3.2, 1.6, '#fff', undefined, 0, -.7);
  c.restore();
}

const plates = [
  ['#ffe763', '#d53b26'], ['#ff9d4e', '#ab213c'], ['#d7fcff', '#267ac8'], ['#ffda85', '#d04716'],
  ['#ffbbcb', '#b5246a'], ['#ffde38', '#f03817'], ['#fff4ab', '#39659a'], ['#ffdfbc', '#ea5370'],
  ['#e2ffed', '#37888e'], ['#fff090', '#ce1a38'],
];

function wing(c: Ink, length: number, depth: number, pigment: string) {
  c.save();
  c.scale(length / 25, depth / 17);
  c.beginPath();
  c.moveTo(6, 4);
  c.bezierCurveTo(4, -6, 18, -19, 25, -16);
  c.bezierCurveTo(28, -6, 20, 3, 6, 4);
  finish(c, tint(c, 12, -16, 16, 4, bone, pigment, '#64879f'), dark, 1.6);
  line(c, '#17304c99', .8, 9, 2, 20, -9, 24, -14);
  line(c, '#17304c99', .8, 18, -14, 17, -6, 23, -6);
  line(c, bone, .9, 16, -12, 21, -15);
  c.restore();
}

function mask(c: Ink, eye: string) {
  oval(c, 0, 7, 13, 9, dark);
  mirror(c, () => {
    cut(c, bone, dark, 1.4, 7, 12, 10, 16, 5, 21, 6, 16, 3, 13);
    oval(c, 6, 8, 4.3, 3.4, eye, '#361425', 1, -.5);
    oval(c, 5, 7, 1.6, 1.3, '#fff');
  });
}

function insect(c: Ink, e: Enemy, t: number) {
  const tank = e.kind === 'tank', guard = e.kind === 'guard', wasp = e.kind === 'hornet';
  const shell = guard ? '#329ee7' : tank ? '#e37019' : wasp ? '#ffb51c' : '#eb3644';
  mirror(c, () => {
    line(c, dark, 3, 7, 4, 17, 10, 18, 15);
    line(c, brass, 1.3, 10, 5, 17, 10);
    if (tank) {
      cut(c, '#94302b', dark, 2, 8, -15, 19, -19, 23, -9, 21, 9, 12, 16, 9, 2);
      for (let i = -9; i < 8; i += 6) line(c, brass, 2.5, 15, i, 20, i - 2);
    } else {
      c.rotate(.17 * Math.sin(26 * t + e.slot));
      if (wasp) { c.save(); c.rotate(.87); wing(c, 21, 9, '#ffae4a'); c.restore(); }
      wing(c, guard ? 30 : 24, wasp ? 22 : 15, guard ? ice : '#ffd594');
    }
  });
  if (guard) {
    cut(c, '#175477', dark, 3, 0, -25, 22, -5, 19, 10, 0, 23, -19, 10, -22, -5);
    cut(c, shell, ice, 2.3, 0, -21, 18, -4, 0, 15, -18, -4);
    cut(c, bone, dark, 1.2, 0, -15, 9, -5, 0, 4, -9, -5);
    poly(c, '#16a3e0', 0, -10, 5, -5, 0, 0, -5, -5);
  } else if (wasp) {
    cut(c, shell, dark, 2, 0, -24, 9, -10, 10, 5, -10, 5, -9, -10);
    for (const y of [-12, -4]) line(c, dark, 3.2, -7, y, 0, y - 4, 7, y);
  } else {
    const r = tank ? 16 : 13;
    oval(c, 0, -3, r, r, shell, dark, 2.3);
    line(c, dark, 1.6, 0, -r - 2, 0, 3);
    for (const k of [-1, 1]) oval(c, k * 6, -5, 3.3, 3.6, tank ? brass : '#5b172c');
    oval(c, -6, -11, 4, 2, '#ffddaa', undefined, 0, -.45);
  }
  mask(c, guard ? ice : '#ffce31');
  if (e.fire > 0 && e.fire < .4) {
    light(c, 0, 17, 16, '#ff6628');
    oval(c, 0, 16, 4, 4, bone, '#ff7e18', 2);
  }
}

// Only the central carapace and the exposed gem are shared. The ten local
// species are identifiable from the outline, even when the guard field is up.
function mantle(c: Ink, world: number, t: number, rim: string, paint: string) {
  const beat = Math.sin(12 * t);
  switch (world) {
    case 0: // A stag with asymmetric forks and folded, lacquered red wing cases.
      c.save(); c.rotate(beat * .12); wing(c, 54, 20, rim); c.restore();
      cut(c, rim, dark, 3, 12,-12, 27,-40, 25,-54, 33,-44, 44,-52, 39,-39, 51,-37, 34,-31, 24,-9);
      cut(c, paint, dark, 3, 8,-25, 34,-18, 40,4, 31,26, 12,14);
      line(c, rim, 2.5, 18,-18, 29,-12, 35,3, 28,19);
      oval(c, 28, -4, 4, 7, dark, rim, 1.6);
      break;
    case 1: // Lantern crab, jointed pincers and a pair of hanging lights.
      for (let i = 0; i < 3; i++) {
        const u = 37 + i * 5;
        line(c, dark, 7, 15,4, u,3 + i * 7, u + 6,14 + i * 7);
        line(c, rim, 3, 15,4, u,3 + i * 7, u + 6,14 + i * 7);
      }
      c.rotate(.08 * beat);
      cut(c, paint, dark, 3, 13,0, 31,-12, 30,-29, 44,-46, 41,-26, 50,-24, 59,-38, 61,-20, 51,-6, 29,6);
      line(c, rim, 3, 20,-1, 37,-12, 37,-26);
      oval(c, 47, -12, 7, 8, '#ff8b26', dark, 1.8); light(c, 47,-12,18,brass);
      line(c, bone, 2, 47,-16, 47,-9);
      break;
    case 2: // Jagged rime feathers.
      for (let i = 0; i < 4; i++) {
        c.rotate(.54);
        cut(c, '#a6eaf9', dark, 2.5, 6,-13, 9,-31, 2,-61 + i * 3, -10,-36, -4,-17);
        poly(c, paint, 0,-14, 2,-56 + i * 3, 7,-30);
        line(c, bone, 2, -4,-29, 2,-50 + i * 3);
      }
      break;
    case 3: // Copper ram, curled horns and a serrated chin guard.
      oval(c, 32, -17, 23, 26, paint, dark, 3);
      oval(c, 34, -16, 18, 19, dark, '#e78c35', 4);
      oval(c, 34, -14, 9, 10, paint, rim, 4);
      line(c, rim, 3, 30,-39, 40,-37, 48,-31);
      cut(c, '#b24925', dark, 3, 19,-1, 48,4, 41,14, 48,17, 36,24, 39,32, 21,39, 16,12);
      line(c, brass, 3, 40,9, 28,14, 32,27, 24,34);
      break;
    case 4: // Rosy orchid moth.
      c.rotate(-.8 + beat * .095);
      for (let i = 0; i < 4; i++) {
        oval(c, 32, 0, 28 - i, 15, paint, dark, 3);
        oval(c, 38, 0, 15, 10, '#f68583', rim, 2);
        oval(c, 42, 0, 7, 6, '#511645', brass, 1.8);
        line(c, rim, 1.8, 16,0, 33,-3); c.rotate(.5);
      }
      break;
    case 5: // Twin chimney stacks and rotating furnace wheels.
      cut(c, '#582c36', dark, 3, 14,-18, 25,-54, 44,-47, 37,-14, 43,22, 27,39, 15,14);
      for (let j = 0; j < 3; j++) line(c, j === 0 ? rim : paint, 4, 25-j*2,-49+j*8, 41-j*2,-44+j*8);
      light(c, 35, -47, 23, '#ff8b16');
      c.translate(34, 0); c.rotate(1.4 * t);
      for (let i = 0; i < 10; i++) {
        cut(c, '#ac4225', dark, 2, -5,-17, -4,-26, 4,-26, 5,-17); c.rotate(tau / 10);
      }
      oval(c, 0, 0, 20, 20, '#541c30', dark, 2);
      oval(c, 0, 0, 14, 14, paint, rim, 3);
      poly(c, bone, -9,-7, 7,-9, 0,10);
      break;
    case 6: // Forked storm cicada.
      c.rotate(.08 * beat);
      cut(c, paint, dark, 3, 8,-13, 64,-46, 47,-13, 60,-15, 38,10, 55,7, 25,39, 13,16);
      cut(c, rim, dark, 1.5, 14,-5, 55,-35, 37,-6, 50,-9, 26,11, 30,-7);
      line(c, ice, 2, 30,22, 44,12); light(c, 30,-10,15,ice);
      break;
    case 7: // Nautilus, fluted pearl fans and long feelers.
      c.beginPath(); c.moveTo(19, 9); c.bezierCurveTo(61, -2, 25, 55, 48 + beat * 4, 39);
      c.strokeStyle = dark; c.lineWidth = 7; c.stroke(); c.strokeStyle = rim; c.lineWidth = 3; c.stroke();
      c.rotate(-1);
      for (let i = 0; i < 6; i++) {
        oval(c, 32, 0, 22, 10, paint, dark, 1.8);
        line(c, rim, 2, 15,0, 47,-2); c.rotate(.3);
      }
      oval(c, 25, -22, 10, 10, '#e0aba4', dark, 2);
      oval(c, 24, -24, 7, 7, bone);
      break;
    case 8: // Articulated satellite panels and a gyroscope.
      c.rotate(.19 * Math.cos(t * 2));
      line(c, dark, 9, 14,0, 53,0); line(c, rim, 4, 14,0, 53,0);
      for (const k of [-1,1]) {
        cut(c, '#19556d', dark, 3, 27,k*4, 57,k*4, 55,k*32, 30,k*40);
        for (let i = 0; i < 4; i++) line(c, ice, 1.5, 31,k*(10+i*8), 53,k*(9+i*6));
        line(c, rim, 1.4, 42,k*5, 42,k*35);
      }
      oval(c, 41, 0, 12, 12, paint, dark, 2); oval(c, 41, 0, 7, 7, dark, rim, 2);
      break;
    case 9: // Royal swallowtail, trailing banners and gilded vambraces.
      c.save(); c.rotate(beat * .08); wing(c, 64, 42, rim); c.restore();
      cut(c, paint, dark, 3, 11,-15, 51,-39, 43,3, 55,40, 39,30, 31,49, 20,20);
      line(c, rim, 3, 19,-11, 44,-29, 37,5, 46,28, 37,20, 32,31);
      cut(c, rim, dark, 2, 23,0, 34,-12, 40,0, 32,17);
      oval(c, 32, 0, 4, 6, '#c41735');
      break;
  }
}

function monarch(c: Ink, world: number, t: number, sealed: boolean) {
  const [rim, paint] = plates[world];
  mirror(c, () => mantle(c, world, t, rim, paint));
  oval(c, 0, -5, 25, 31, paint, dark, 3);
  if (world === 9) cut(c, rim, dark, 2.5, -18,-14, -23,-41, -9,-30, 0,-48, 9,-30, 23,-41, 18,-14);
  else line(c, rim, 3, -17,-21, -8,-29, 0,-31, 8,-29, 17,-21);
  c.save(); c.translate(0, 6); c.scale(1.86, 1.86); mask(c, rim); c.restore();
  oval(c, 0, -11, 15, 15, dark, rim, 3);
  const core = sealed ? ice : '#ff4136';
  light(c, 0, -11, 26, core);
  cut(c, core, bone, 2.3, 0, -24, 10, -11, 0, 2, -10, -11);
  line(c, bone, 2, -4, -12, 0, -18);
  if (sealed) {
    oval(c, 0, 0, 49, 49, '#72ddff3b', ice, 3);
    c.rotate(t * .6);
    for (let i = 0; i < 10; i++) {
      line(c, bone, 3, -10, 51, 10, 51);
      c.rotate(tau / 10);
    }
  }
}

export function enemy(c: Ink, e: Enemy, t: number, world: number, sealed: boolean) {
  c.save();
  c.translate(e.x, e.y);
  const boss = e.kind === 'boss', r = boss ? 43 : 17;
  oval(c, 6, r * .58, r, r * .83, '#04122b65');
  c.rotate(.075 * Math.sin(t * 5 + e.slot));
  if (boss) monarch(c, world, t, sealed);
  else insect(c, e, t);
  c.restore();
  if (!boss && e.hp < e.max) {
    slab(c, dark, e.x - 14, e.y - 27, 28, 6);
    slab(c, brass, e.x - 13, e.y - 26, 26 * e.hp / e.max, 4);
  }
}
