import type { Cabinet, Keys, Outlook } from '../contract';
import { dusk, ground, sow } from '../surround';
import { range } from './grid';
import { cols, drop, fits as room, refill, rock, rows, RUBBLE, settle, shapes, type Point } from './stack-board';
import { again, center, count, finished, fresh, goal, isRace, spawn, tallyFor, valid, wayOf, type Stack, type Way } from './stack-modes';
import { falling, MAX_OWED, pace, plan, rise, rivals, type Level } from './stack-rival';
import { stackPicker } from './stack-picker';

const pigments = [
  ['#fe8756', '#ae392f'],
  ['#58d7ef', '#2378a2'],
  ['#feca48', '#c07b1b'],
  ['#e595ea', '#904695'],
  ['#bbdc50', '#548640'],
  ['#ff6987', '#b62763'],
  ['#5ae4b0', '#158779'],
  // Rows sent over in a race.
  ['#aab7ba', '#5a6b72'],
];
function fits(s: Stack, x = s.x, y = s.y, rotation = s.rotation, piece = s.piece) {
  return room(s.board, piece, rotation, x, y);
}
function landing(s: Stack) {
  return drop(s.board, s.piece, s.rotation, s.x, s.y);
}
// Test the replacement at the gate before changing either the bag or the board.
function reserve(s: Stack) {
  if (!fits(s, 3, 0, 0, s.reserve ?? s.bag[0])) return;
  const old = s.piece;
  if (s.reserve === undefined) spawn(s);
  else {
    s.piece = s.reserve;
    center(s);
  }
  s.reserve = old;
  s.swapped = true;
}

// Peek past the end of a pack on a scratch copy. Previewing never consumes the seed.
function following(s: Stack) {
  if (s.bag.length > 1) return s.bag[1];
  const future = { seed: s.seed, bag: [] as number[] };
  refill(future);
  return future.bag[0];
}

const stage = (s: Stack) => Math.min(2, Math.floor(s.lines / 6));
// The flag belongs to the zone where the piece started, even at a boundary.
function reward(s: Stack, cleared: number) {
  const zone = stage(s);
  const chain = !!cleared && !!s.streak;
  const calm = s.calm ?? 0;
  const flag = [cleared >= 2, chain, cleared === 3 || (cleared >= 2 && calm > 0)][zone];
  if (flag) s.flags = (s.flags ?? 0) | (1 << zone);
  s.calm = cleared >= 2 ? cleared + 1 : zone >= 1 && chain ? Math.max(2, calm - 1) : Math.max(0, calm - 1);
  s.streak = !!cleared;
}

/** Rows cleared by one side cancel its waiting rows first; the rest go across. */
function send(mine: { owed?: number }, theirs: { owed?: number }, rowsSent: number) {
  const cancel = Math.min(mine.owed!, rowsSent);
  mine.owed! -= cancel;
  theirs.owed = Math.min(MAX_OWED, theirs.owed! + rowsSent - cancel);
  return rowsSent - cancel;
}
function decide(s: Stack, over: 'won' | 'lost') {
  s.over = over;
  count(s, s.way as Level, over === 'won');
}

function lock(s: Stack) {
  const cleared = settle(s.board, s.piece, s.rotation, s.x, s.y);
  reward(s, cleared);
  s.lines += cleared;
  s.score += 10 + 100 * cleared * cleared;
  let spilled = false;
  if (s.foe) {
    if (cleared) s.sent! += send(s, s.foe, cleared);
    else if (s.owed) {
      spilled = rise(s, s.owed);
      s.owed = Math.max(0, s.owed - 4);
    }
  }
  if (s.way === 'endless') s.best = Math.max(s.best ?? 0, s.score);
  spawn(s);
  if (s.foe && (spilled || !fits(s))) decide(s, 'lost');
}
// The computer sets one rock each time it has thought long enough.
function think(s: Stack, dt: number) {
  const f = s.foe!,
    level = s.way as Level;
  s.clock! += dt;
  f.time += dt;
  if (f.time < pace(level, s.clock!)) return;
  f.time = 0;
  const cleared = settle(f.board, f.piece, f.rotation, f.x, drop(f.board, f.piece, f.rotation, f.x));
  let spilled = false;
  if (cleared) send(f, s as { owed: number }, Math.max(0, cleared - rivals[level].keeps));
  else if (f.owed) {
    spilled = rise(f, f.owed);
    f.owed = Math.max(0, f.owed - 4);
  }
  f.piece = f.bag.shift()!;
  if (!f.bag.length) refill(f);
  if (spilled || !room(f.board, f.piece, 0, 3, 0)) {
    f.x = 3;
    f.rotation = 0;
    decide(s, 'won');
  } else plan(f, level);
}
function end(s: Stack) {
  const way = wayOf(s);
  if (isRace(way)) {
    if (!s.over) return null;
    const [won, lost] = tallyFor(s, way);
    const { name } = rivals[way],
      victory = s.over === 'won';
    // Grey rows still in the loser's pile mean the winner's rows had a hand in it.
    const sent = (victory ? s.foe!.board : s.board).includes(RUBBLE);
    const cause = victory
      ? sent
        ? `Your rows helped push the ${name}’s pile to the top.`
        : `The ${name}’s own rocks reached the top.`
      : sent
        ? `The ${name}’s rows helped push your pile to the top.`
        : 'Your own rocks reached the top.';
    return `${victory ? `You beat the ${name}!` : `The ${name} wins this one.`} ${cause} · ${won} won, ${lost} lost`;
  }
  if (!finished(s, way)) return null;
  if (way === 'endless') return `Pass blocked · ${s.lines} rows · ${s.score} points · Best ${Math.max(s.best ?? 0, s.score)}`;
  return s.lines >= goal
    ? `Summit reached · ${s.score} points!${s.flags === 7 ? ' · All pennants' : ''}`
    : `Pass blocked · ${s.score} points`;
}
// Seconds a rock takes to fall one row.
function interval(s: Stack) {
  // The climb steps up every three rows. Endless starts the same and keeps gaining, a little each row.
  if (!s.way) return Math.max(0.18, 0.78 - 0.105 * Math.floor(s.lines / 3));
  if (s.way === 'endless') return Math.max(0.08, 0.78 * 0.97 ** s.lines);
  // Against the Cub the rocks fall gently and never hurry; the others quicken as the race runs on.
  return s.way === 'cub' ? 1.2 : Math.max(0.2, 0.78 * 0.5 ** (s.clock! / 240));
}
function slowed(s: Stack) {
  const usual = interval(s);
  if (!s.calm) return usual;
  return s.way ? Math.max(usual, Math.min(0.95, usual * 2.5)) : Math.max(0.95, usual);
}
function steering(s: Stack, held: Keys, pressed: Keys, dt: number) {
  const dir = Number(!!(held.right || pressed.right)) - Number(!!(held.left || pressed.left));
  s.repeat = Math.max(0, s.repeat - dt);
  if (dir && (dir !== s.direction || pressed.left || pressed.right || !s.repeat)) {
    if (fits(s, s.x + dir)) s.x += dir;
    s.repeat = dir === s.direction ? 0.075 : 0.18;
  }
  s.direction = dir;
  if (pressed.a || pressed.up) {
    const rotation = (s.rotation + 1) % 4;
    for (const dx of [0, -1, 1, -2, 2]) {
      if (!fits(s, s.x + dx, s.y, rotation)) continue;
      s.rotation = rotation;
      s.x += dx;
      break;
    }
  }
}

export const stack: Cabinet<Stack> = {
  id: 'blocks',
  name: 'Summit Stack',
  modes: ['solo'],
  minutes: '4–10 min',
  blurb: 'Fit bright boulders together on a mountain pass.',
  pitch:
    'Steer and turn falling rocks to complete horizontal rows. Climb eighteen rows to the summit, see how far you get as endless rocks speed up, or race the computer and send your rows across.',
  rules: [
    'Guide each rock into the nine-column pass. By touch, drag to move it, tap to turn it clockwise, pull down slowly to lower it and flick down to drop and set it. On a keyboard use Left and Right to move, Space to turn, Down to descend faster and X to drop.',
    'The dotted footprint shows where the rock will land. You have a short moment to slide or turn it after it touches down. Look for the next shape above the pass. After the opening corner, each pack has seven different rocks.',
    'Full rows disappear and everything above slides down. Each rock scores 10; a single row adds 100, two together add 400 and three add 900. In the climb the pace increases every three rows.',
    'Hold a still thumb, Turn or Space for a third of a second to store a rock or swap with your reserve. One swap per landing. SET means the reserve is locked. The replacement must fit at the top. A quick tap still turns.',
    'Gold stripes preview full rows. A double earns three slow rocks, a triple four. From the ice ridge on, clear on consecutive landings to earn at least two slow rocks. You can still lower or drop them yourself. At night a second preview lets you plan two moves ahead.',
    'In the climb, win an optional pennant in each six-row zone (the zone before the drop counts): a double or better in the forest, consecutive clears on the ridge, then a double during calm or any triple at night.',
    'Choose Climb, Endless or Race before you start, or while paused. Each keeps its own run: change over and it waits where you left it. New game starts afresh only the one in play.',
    'Climb: clear 18 rows to reach the summit. If a new rock cannot enter at the top, the pass closes.',
    'Endless: there is no summit. The rocks start at the climb’s pace and fall a little faster with every row, until the pass closes. Your best endless score is saved apart from your climb best.',
    'Race: the computer builds its own pass beside yours. Each row you clear sends a grey row to the other side, cancelling rows on their way to you first. A red bar and a count show what is coming; it rises when your next rock lands without clearing, up to four rows at once. Each batch has one gap, so it can be cleared. Fill the other pass to win.',
    'Cub is slow and muddled and keeps one row back from every clear it makes, and in its race your rocks fall gently. Fox is steady. Owl is careful and soon very quick. Against Fox and Owl the race speeds up as it goes. The result says what filled the losing pass. Wins and losses are saved for each.',
  ],
  width: 414,
  height: 576,
  controls: { left: 'Left', right: 'Right', down: 'Fast', a: 'Turn', b: 'Drop' },
  hint: 'Tap Turn to rotate · Hold Turn to swap',
  initial: () => fresh('climb'),
  restart: again,
  renew: 'This starts a new run of this way of playing. Your bests, your race record and runs set aside stay.',
  setup: stackPicker,
  valid,
  result: end,
  status: (s) => {
    const way = wayOf(s),
      calm = s.calm ? ` · Calm ×${s.calm}` : '';
    if (isRace(way)) return `vs ${rivals[way].name} · ${s.lines} rows · ${s.sent} sent${s.owed ? ` · ${s.owed} coming` : ''}${calm}`;
    return way === 'endless' ? `Endless · ${s.lines} rows · ${s.score} pts${calm}` : `${s.lines}/${goal} rows · ${s.score} pts${calm}`;
  },
  tick(s, { held, pressed, dragX, stow }, dt) {
    if (end(s)) return;
    for (const columns of dragX ?? []) {
      const step = Math.sign(columns);
      for (let i = 0; i < Math.abs(columns) && fits(s, s.x + step); i++) s.x += step;
    }
    steering(s, held, pressed, dt);
    // Keep legacy tap-to-turn immediate; sustained presses charge the reserve. A still
    // thumb on the screen charges it too, but only a tap turns the rock.
    if (pressed.a || !(held.a || stow)) s.hold = 0;
    if (!s.swapped && (held.a || pressed.a || stow) && (s.hold ?? 0) >= 0) {
      s.hold = (s.hold ?? 0) + dt;
      if (s.hold >= 1 / 3 - 1e-8) {
        reserve(s);
        s.hold = -1;
      }
    }
    if (pressed.b) {
      s.y = landing(s);
      lock(s);
    } else {
      s.fall += dt / (held.down ? 0.055 : slowed(s));
      if (pressed.down) s.fall = 1;
      if (s.fall >= 1) {
        if (fits(s, s.x, s.y + 1)) s.y++;
        s.fall = 0;
      }
      if (fits(s, s.x, s.y + 1)) s.rest = 0;
      else if ((s.rest += dt) >= 0.34) lock(s);
    }
    if (s.foe && !s.over) think(s, dt);
  },
  surround: { key: stage, paint: (c, s, v) => mountains(c, stage(s), v) },
  paint,
};

// sky, horizon, water, forest, snow, pass, grid
const camps = [
  ['#217f92', '#ffce83', '#337885', '#194b46', '#fff0cc', '#173b40', '#245054'],
  ['#633563', '#ff9770', '#5d6395', '#282e52', '#ffe2bb', '#222e48', '#314161'],
  ['#091b48', '#48d7bb', '#315677', '#122742', '#c1ffe8', '#10243c', '#1c3855'],
];
type Pen = CanvasRenderingContext2D;
function polygon(c: Pen, color: string, ...points: Point[]) {
  c.fillStyle = color;
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.closePath();
  c.fill();
}
function plank(c: Pen, x: number, y: number, w: number, h: number, r: number, color: string) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = color;
  c.fill();
}
function circle(c: Pen, x: number, y: number, radius: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, radius, 0, Math.PI * 2);
  c.fill();
}
function peak(c: Pen, zone: number, x: number, y: number) {
  const [, , water, fir, snow] = camps[zone];
  polygon(c, water, [x - 127, y + 224], [x - 29, y + 47], [x - 21, y + 49], [x, y], [x + 111, y + 224]);
  polygon(c, fir, [x, y], [x + 111, y + 224], [x + 28, y + 196], [x + 16, y + 115], [x - 6, y + 125]);
  polygon(
    c,
    snow,
    [x - 40, y + 68],
    [x - 29, y + 47],
    [x - 21, y + 49],
    [x, y],
    [x + 32, y + 65],
    [x + 7, y + 38],
    [x + 4, y + 57],
    [x - 5, y + 21],
    [x - 22, y + 59],
    [x - 26, y + 53],
  );
  polygon(
    c,
    snow + '77',
    [x - 45, y + 95],
    [x - 17, y + 66],
    [x - 28, y + 91],
    [x - 21, y + 85],
    [x - 55, y + 125],
  );
}
function tree(c: Pen, zone: number, x: number, y: number, ink: string, size = 1) {
  const snow = camps[zone][4];
  for (let j = 0; j < 4; j++) {
    const d = (11 + j * 5) * size,
      h = y + j * 18 * size;
    polygon(
      c,
      ink,
      [x - d, h],
      [x, h - 39 * size],
      [x + d, h],
      [x + 3 * size, h - 5 * size],
      [x, h - 2 * size],
      [x - 5 * size, h - 7 * size],
    );
    if (zone)
      polygon(c, snow, [x - d, h], [x, h - 39 * size], [x - d * 0.31, h - 13 * size], [x - d * 0.33, h - 21 * size]);
  }
}
const pass: Outlook = { left: 0, top: 0, right: 414, bottom: 576 };
// A woodcut panorama shows through the empty pass, changing at each camp. On a phone the
// same range runs on past the timber frame: more sky, more peaks and the forest below.
function mountains(c: Pen, zone: number, v: Outlook = pass) {
  const [top, rim, water, fir] = camps[zone];
  const beyond = v !== pass;
  const d = sow(77 + zone);
  const sky = c.createLinearGradient(0, 0, 0, 576);
  sky.addColorStop(0, top);
  sky.addColorStop(0.46, rim);
  sky.addColorStop(1, water);
  ground(c, v, sky);
  if (beyond && v.top < 0) {
    const high = c.createLinearGradient(0, v.top, 0, 0);
    high.addColorStop(0, ['#125a75', '#3b2150', '#040d2b'][zone]);
    high.addColorStop(1, top);
    c.fillStyle = high;
    c.fillRect(v.left, v.top, v.right - v.left, -v.top);
  }
  if (zone === 2) {
    if (beyond)
      for (let i = 0; i < 160; i++)
        circle(c, v.left + d() * (v.right - v.left), v.top + d() * (206 - v.top), i % 4 ? 1 : 2, '#e8ffefbb');
    for (let i = 0; i < 94; i++) circle(c, (i * 137) % 414, (i * i) % 206, i % 4 ? 1 : 2, '#e8ffefbb');
    for (let x = Math.floor(v.left / 5) * 5; x < v.right; x += 5) {
      const crest = 62 + 31 * Math.sin(x / 44) + 14 * Math.cos(x / 28);
      polygon(c, '#70fbc848', [x, crest - 63], [x + 5, crest - 63], [x + 5, crest + 24], [x, crest + 24]);
    }
  }
  const sun = zone === 1 ? 384 : 29;
  circle(c, sun, 113, 49, '#ffefa12f');
  circle(c, sun, 113, 36, zone === 2 ? '#c8fffa' : '#ffdc75');
  if (zone === 2) circle(c, sun - 13, 104, 29, top);
  if (beyond)
    for (let i = 0; i < 26; i++) {
      const x = v.left + d() * (v.right - v.left),
        y = v.top + 24 + d() * (230 - v.top),
        w = 50 + d() * 60;
      plank(c, x - w / 3, y, w, 3, 2, '#fff2d2a0');
      plank(c, x - 9, y - 6, w * 0.42, 5, 2, '#fff2d278');
    }
  for (let i = 0; i < 8; i++) {
    const x = ((i * 127) % 441) - 12,
      y = 128 + i * 13;
    plank(c, x - 28, y, 85, 3, 2, '#fff2d2a0');
    plank(c, x - 9, y - 6, 36, 5, 2, '#fff2d278');
  }
  if (beyond)
    for (let i = 0; i < 12; i++) {
      const out = 116 + Math.floor(i / 2) * 104 + d() * 34;
      peak(c, zone, i % 2 ? 414 + out : -out, 132 + d() * 96);
    }
  for (const [x, y] of [
    [12, 207],
    [389, 155],
    [54, 144],
    [338, 230],
    [191, 120],
  ])
    peak(c, zone, x, y);
  polygon(
    c,
    fir,
    ...(beyond ? ([[v.left, 318], [v.left * 0.66, 352], [v.left * 0.3, 306]] as Point[]) : []),
    [0, 328],
    [116, 301],
    [269, 348],
    [414, 296],
    ...(beyond ? ([[414 + (v.right - 414) * 0.4, 340], [v.right, 308]] as Point[]) : []),
    [v.right, v.bottom],
    [v.left, v.bottom],
  );
  const shade = '#102c38';
  if (beyond) {
    // Rows of firs march down to the camera, larger and darker as they come.
    for (let row = 0; row < 15; row++) {
      const y = 318 + row * 34 + (row > 5 ? (row - 5) * 9 : 0),
        size = 0.85 + row * 0.09;
      if (y - 60 * size > v.bottom) break;
      for (let x = v.left - 20 + d() * 30; x < v.right + 30; x += (30 + d() * 26) * size) {
        const q = y + d() * 20;
        if (q + 60 * size < 576 && x > 30 && x < 384) continue;
        const deep = Math.max(0, (q - 540) / 200);
        tree(c, zone, x, q, deep > 0.75 ? '#0b2029' : (row + Math.round(x)) % 3 ? shade : deep > 0.2 ? fir : water, size);
      }
    }
    dusk(c, v, 414, 576, '6,20,30', 0.5);
  }
  for (let i = 0; i < 26; i++)
    tree(
      c,
      zone,
      i % 2 ? 12 + ((i * 37) % 53) : 411 - ((i * 61) % 53),
      320 + ((i * 67) % 225),
      i % 3 ? shade : water,
    );
}

function paint(c: CanvasRenderingContext2D, s: Stack) {
  const zone = stage(s);
  const [, , , , , field, grid] = camps[zone];
  const box = (x: number, y: number, w: number, h: number, r: number, color: string) =>
    plank(c, x, y, w, h, r, color);
  const disc = (x: number, y: number, radius: number, color: string) => circle(c, x, y, radius, color);
  const shape = (color: string, ...points: Point[]) => polygon(c, color, ...points);
  function label(text: string, x: number, y: number, size: number, ink = '#fff2cb') {
    c.fillStyle = ink;
    c.font = `bold ${size}px system-ui`;
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    c.fillText(text, x, y);
  }
  const way = wayOf(s),
    race = isRace(way);
  mountains(c, zone);
  function frame() {
  // Riveted timber frame, knotted rope and three camp pennants.
  box(47, 43, 320, 522, 13, '#0a202b');
  box(49, 40, 316, 519, 12, '#ae552e');
  box(51, 42, 312, 510, 11, '#ffda8f');
  box(55, 46, 304, 506, 9, field);
  for (const x of [51, 354])
    for (let j = 0; j < 8; j++) {
      const y = 85 + 60 * j;
      box(x, y, 9, 18, 2, '#662f25');
      for (let k = 0; k < 3; k++) box(x, y + 2 + k * 5, 9, 3, 1, '#ffca74');
    }
  }
  // In a race the player's pass moves left and shrinks a little, to leave room for the computer's.
  c.save();
  if (race) {
    c.translate(-40.3, 30);
    c.scale(0.9, 0.9);
  }
  frame();
  c.restore();
  box(9, 4, 396, 54, 12, '#0b2330');
  box(11, 6, 392, 48, 10, '#164049');
  box(135, 8, 3, 44, 1, '#0d2c34');
  box(268, 8, 3, 44, 1, '#0d2c34');
  label(s.swapped ? 'SET' : 'HOLD', 48, 30, 18, s.swapped ? '#a7bdc0' : '#ffdb74');
  label('NEXT', zone === 2 ? 166 : 178, 30, 18);
  label(race ? 'RACE' : ['PINES', 'RIDGE', 'NIGHT'][zone], 335, 30, 18);
  function stone(x: number, y: number, kind: number, d: number) {
    const [face, edge] = pigments[kind];
    box(x + 1, y + 1, d - 2, d - 2, d * 0.16, edge);
    box(x + 1, y + 1, d - 2, d * 0.8, d * 0.15, face);
    shape(
      '#fff5d6b5',
      [x + d * 0.1, y + d * 0.26],
      [x + d * 0.19, y + d * 0.09],
      [x + d * 0.85, y + d * 0.09],
      [x + d * 0.68, y + d * 0.2],
    );
    shape(
      edge,
      [x + d * 0.18, y + d * 0.68],
      [x + d * 0.46, y + d * 0.31],
      [x + d * 0.56, y + d * 0.46],
      [x + d * 0.65, y + d * 0.37],
      [x + d * 0.85, y + d * 0.68],
    );
    shape(
      '#fff9daab',
      [x + d * 0.32, y + d * 0.51],
      [x + d * 0.46, y + d * 0.31],
      [x + d * 0.56, y + d * 0.46],
      [x + d * 0.46, y + d * 0.42],
    );
    if (d > 20 && kind < rock.length) {
      shape('#fff3cf64', [x + 3, y + 9], [x + 6, y + 7], [x + 5, y + 21], [x + 3, y + 23]);
      shape('#4311324f', [x + 28, y + 6], [x + 30, y + 4], [x + 30, y + 25], [x + 22, y + 29]);
    }
  }
  function sample(piece: number, cx: number, d = 14) {
    const shape = shapes[piece][0];
    const dx = Math.max(...shape.map(([x]) => x)),
      dy = Math.max(...shape.map(([, y]) => y));
    for (const [x, y] of shape) stone(cx - d / 2 + (x - dx / 2) * d, 30 - d / 2 + (y - dy / 2) * d, piece, d);
  }
  if (zone === 2) {
    sample(s.bag[0], 211, 12);
    sample(following(s), 249, 11);
  } else sample(s.bag[0], 234);
  if (s.reserve !== undefined) sample(s.reserve, 103);
  else label('+', 103, 29, 27, '#82c6b8');
  if (!s.swapped && s.hold && s.hold > 0) box(20, 48, 105 * s.hold * 3, 4, 2, '#ffdf60');
  c.save();
  if (race) {
    c.translate(-40.3, 30);
    c.scale(0.9, 0.9);
  }
  const pixelX = (x: number) => 63 + 32 * x,
    pixelY = (y: number) => 64 + 32 * y;
  const y = landing(s),
    current = shapes[s.piece][s.rotation];
  // Preview the exact hard drop, including split clears. Don't mutate the board in paint.
  const clears = new Set<number>();
  for (const [, v] of current) {
    if (
      range(cols).every(
        (x) => s.board[(y + v) * cols + x] || current.some(([a, b]) => s.x + a === x && b === v),
      )
    )
      clears.add(y + v);
  }
  s.board.forEach((v, i) => {
    const x = pixelX(i % cols),
      row = Math.floor(i / cols),
      py = pixelY(row);
    if (v) stone(x, py, v - 1, 32);
    else {
      box(x + 1, py + 1, 30, 30, 4, (i + row) % 4 < 2 ? grid : field);
      disc(x + 16, py + 16, 1.4, '#b4f5f227');
    }
    if (clears.has(row)) {
      box(x, py, 32, 3, 1, '#ffe66e');
      box(x, py + 29, 32, 3, 1, '#ffe66e');
      if (i % cols === 0) shape('#ffe66e', [x - 17, py + 6], [x - 2, py + 16], [x - 17, py + 26]);
    }
  });
  for (let i = 0; way === 'climb' && i < goal; i++) {
    const h = 509 - 24 * i;
    box(377, h, 20, 17, 5, '#102934');
    if (i < s.lines) box(380, h + 2, 14, 11, 3, '#ffbc40');
    if (i % 6 === 5) {
      const won = (s.flags ?? 0) & (1 << Math.floor(i / 6));
      shape(
        won ? '#ffcf43' : '#b4cac7',
        [375, h - 16],
        [409, h - 16],
        [401, h - 6],
        [409, h + 3],
        [375, h + 3],
      );
      if (won) label('✓', 389, h - 7, 16, '#54261f');
    }
  }
  // Rows on their way up stand in red against the left post.
  if (s.owed) {
    box(52, 544 - 32 * s.owed, 8, 32 * s.owed, 3, '#ff5b4d');
    for (let i = 1; i < s.owed; i++) box(52, 544 - 32 * i, 8, 2, 0, '#5b1512');
  }
  box(60, 548, 294, 26, 7, '#0c2a33');
  const mission = [
    'Clear 2 together',
    s.streak ? 'Clear again now' : 'Clear twice in a row',
    s.calm ? 'Clear 2 in calm' : 'Triple or calm double',
  ][zone];
  const earned = (s.flags ?? 0) & (1 << zone);
  const preview =
    clears.size >= 2 ? `${clears.size === 2 ? 'Double' : 'Triple'} · Calm ×${clears.size + 1}` : null;
  const banner =
    way === 'climb'
      ? s.lines >= goal
        ? 'SUMMIT'
        : (preview ?? (earned ? 'Pennant earned' : mission))
      : way === 'endless'
        ? (preview ?? `Speed ${1 + Math.floor(s.lines / 3)} · Best ${Math.max(s.best ?? 0, s.score)}`)
        : s.over
          ? s.over === 'won'
            ? 'You win!'
            : `${rivals[way].name} wins`
          : s.owed
            ? `${s.owed} ${s.owed === 1 ? 'row' : 'rows'} coming!`
            : (preview ?? 'Clear rows to send them');
  label(banner, 207, 561, 17, s.owed ? '#ffb4a8' : '#ffde7c');
  if (way === 'endless') {
    box(373, 240, 38, 68, 10, '#102d40');
    label('SPEED', 392, 258, 10);
    label(String(1 + Math.floor(s.lines / 3)), 392, 286, 20, '#aeffef');
  }
  if (s.calm && !race) {
    box(3, 240, 42, 68, 10, '#102d40');
    shape('#6fe5ec', [8, 259], [24, 246], [40, 259], [25, 270]);
    label('×' + s.calm, 24, 286, 20, '#aeffef');
  }
  c.save();
  c.lineWidth = 2;
  c.strokeStyle = clears.size ? '#ffe66e' : '#fff6d4';
  c.setLineDash([4, 3]);
  for (const [u, v] of current) {
    const x = pixelX(s.x + u);
    box(x + 3, pixelY(y + v) + 3, 26, 26, 3, pigments[s.piece][0] + '45');
    c.strokeRect(x + 3, pixelY(y + v) + 3, 26, 26);
    stone(x, pixelY(s.y + v), s.piece, 32);
  }
  c.restore();
  c.restore();
  if (race) paintRival(s, way);

  function paintRival(s: Stack, level: Level) {
    const f = s.foe!,
      left = 301,
      top = 100,
      d = 12;
    box(295, 64, 117, 30, 9, '#0b2330');
    label(rivals[level].name.toUpperCase(), 353, 80, 17, '#ffde7c');
    box(left - 6, top - 5, cols * d + 12, rows * d + 10, 8, '#0a202b');
    box(left - 4, top - 3, cols * d + 8, rows * d + 6, 6, '#ffda8f');
    box(left - 1, top - 1, cols * d + 2, rows * d + 2, 3, field);
    f.board.forEach((v, i) => {
      if (v) stone(left + d * (i % cols), top + d * Math.floor(i / cols), v - 1, d);
    });
    const at = falling(f, level, s.clock!);
    for (const [u, v] of shapes[f.piece][f.rotation]) stone(left + d * (f.x + u), top + d * (at + v), f.piece, d);
    if (f.owed) box(left + cols * d + 6, top + rows * d - f.owed * d, 4, f.owed * d, 2, '#ff5b4d');
    const [won, lost] = tallyFor(s, level);
    // Rows in words and numbers: what you have sent, and what is still on its way to each side.
    box(295, 292, 117, 130, 9, '#0b2330e8');
    label(`You sent ${s.sent}`, 353, 310, 15);
    label(`Coming to you ${s.owed}`, 353, 333, 13, s.owed ? '#ffb4a8' : '#9db8bb');
    label(`Coming to ${rivals[level].name} ${f.owed}`, 353, 354, 12, f.owed ? '#ffdb74' : '#9db8bb');
    label(`You won ${won}`, 353, 383, 14, '#aeffef');
    label(`Lost ${lost}`, 353, 404, 14, '#aeffef');
  }
}
