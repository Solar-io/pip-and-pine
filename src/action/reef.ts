// Reef Break on the shelf: the cabinet and the order its picture is painted in. The rules live
// in reef-model.ts and the art in reef-art/.
import type { Cabinet } from '../contract';
import { still } from './arcade-ink';
import type { Ink } from './kit';
import { aim, bubble, counters, gift, net, ray, urchin } from './reef-art/crew';
import { guardian, guardianOf } from './reef-art/guardians';
import { look, stamp, type Look } from './reef-art/look';
import { around, frame, lagoon } from './reef-art/sea';
import { cord, halo, shell } from './reef-art/shells';
import { flooded, party, prompt, settling, signs, splashes, streams, tide } from './reef-art/stage';
import { reefMap } from './reef-map';
import {
  boards, bossX, bossY, CELL, cellX, cellY, depart, half, launch, legacyResult, linksOf, MAX_LIVES, NET, overrun, PER_GROUP,
  powers, progress, REEFS, resting, start, tick, upgrade, valid, vein, WINGS, type Sea,
} from './reef-model';

// What a painter reads. A save from the three-reef game is shown, never rewritten here.
function view(saved: Sea): Sea {
  if ('v' in saved) return overrun(saved) ? upgrade(structuredClone(saved)) : saved;
  const copy = structuredClone(saved);
  if (legacyResult(copy as never) === null) return upgrade(copy);
  const { bed, coral, lives, x, vx, ball, time, fx } = copy as never as Sea & { bed: number };
  return { ...start(bed, bed, 0, 0, lives), coral, x, vx, ball, time, fx, stage: lives ? 'done' : 'lost' };
}
const commas = (n: number) => n.toLocaleString('en-US');
const power = (s: Sea) =>
  s.pierce ? `Drill ×${s.pierce}`
    : s.catches ? `Catch ×${s.catches}`
    : s.wide ? `Wide ${Math.ceil(s.wide)}s`
    : s.narrow ? `Pinched ${Math.ceil(s.narrow)}s`
    : s.slow ? `Slow ${Math.ceil(s.slow)}s`
    : s.shield ? 'Net' : '';

export const reef: Cabinet<Sea> = {
  id: 'reef',
  name: 'Reef Break',
  modes: ['solo'],
  minutes: '10–30 min',
  blurb: 'Ricochet through gardens of sea glass.',
  pitch: `Aim a bubble through ${REEFS} coral reefs before the tide carries them ashore. Split it in three, catch it, drill with it, and see off Old Snapper, the Stone Turtle and the Lantern Queen.`,
  width: 480,
  height: 560,
  grain: 3,
  controls: { left: 'Left', right: 'Right', a: 'Serve' },
  hint: 'Space to serve · Aim for the linked suns',
  rules: [
    'Drag anywhere or use the arrow keys to move your wings. Tap, or press Serve (Space), to launch. A second thumb can serve while you aim. Where the bubble lands on your wings decides where it goes: the middle sends it straight up, the tips send it wide. Moving into the bubble adds spin.',
    'Break every shell to clear a reef. Rock shells take two hits. Hit an orange sun to break every gold shell and sun linked to it; each group of reefs links them its own way.',
    'After the first reef the tide carries the reef a little closer every time you return the bubble. If it reaches the dotted shore line, the round is lost. Aim well, and clear the low shells first to buy time.',
    `Clams and suns let go of power-ups. ${Object.values(powers).map((p) => `${p.name}: ${p.text}`).join(' ')}`,
    'Urchin shells drop urchins. One that touches your wings pinches them short for seven seconds, so decide whether to dodge it or reach for the bubble.',
    `Every tenth reef is guarded. Hit the guardian until it leaves, and watch for the urchins it throws.`,
    `Break shells without touching the bubble again to build a combo, worth up to eight times as much. You start with four serves and win one back, up to ${MAX_LIVES}, for each reef you sail on from.`,
    'Lose a round and you try that reef again with four serves. Each loss there makes the bubble a little slower and holds back the tide a little longer. Your place is kept, and Reef map (shown before you start and on Pause) plays any reef you have reached.',
  ],
  initial: () => start(),
  restart(previous) {
    const done = progress(previous);
    return start(done >= REEFS ? 0 : done, done, 0, previous.best ?? 0);
  },
  valid,
  status(saved) {
    const s = view(saved);
    return [`Reef ${s.board + 1}/${REEFS}`, commas(s.score), power(s), `${s.lives} ${s.lives === 1 ? 'serve' : 'serves'}`]
      .filter(Boolean)
      .join(' · ');
  },
  result: (s) => (!('v' in s) ? legacyResult(s) : s.stage === 'done' ? 'Every reef cleared!' : null),
  tick(s, input, dt) {
    if (reef.result(s)) return;
    tick(upgrade(s), input, dt);
  },
  pitStop: (s) => 'v' in s && (s.stage === 'clear' || s.stage === 'lost'),
  nextFor: (s) => (s.stage === 'lost' ? 'Try again' : 'Next reef'),
  depart: (s) => depart(upgrade(s)),
  setup(panel, saved, changed) {
    // A finished game from before the reefs grew keeps its last picture.
    if (!('v' in saved) && legacyResult(saved) !== null) return panel.replaceChildren();
    reefMap(panel, upgrade(saved), changed);
  },
  surround: {
    key: (s) => groupIndex(s) * 1e6 + (still() ? 0 : Math.floor(s.time * 12)),
    paint: (c, s, v) => around(c, groupIndex(s), still() ? 0 : Math.floor(s.time * 12) / 12, v),
  },
  paint(c, saved) {
    const s = view(saved),
      calm = still(),
      t = calm ? 0 : s.time,
      group = groupIndex(s),
      k = look[group],
      playing = s.stage === 'play',
      lift = calm ? 0 : settling(s);
    lagoon(c, group, t);
    streams(c, s, t, lift);
    tide(c, s, t, lift);
    reefs(c, s, k, t, lift);
    if (s.boss) boss(c, s, t, lift);
    if (s.stage === 'lost') flooded(c, k, t);
    if (s.stage === 'clear' || s.stage === 'done') party(c, s.board);
    for (const u of s.urchins) put(c, u.x, u.y, () => urchin(c, t * 2 + u.x));
    if (s.shield) net(c, NET + 8, t);
    put(c, s.x, WINGS, () => ray(c, s, half(s), t, playing ? 'play' : s.stage === 'lost' ? 'lost' : 'glad'));
    for (const p of s.drops) put(c, p.x, p.y, () => stamp(c, 'gift-' + p.kind, -62, -24, 124, 72, (pen) => gift(pen, p.kind, powers[p.kind].name)));
    if (playing) {
      const balls = [s.ball, ...s.extra];
      if (resting(s.ball)) aim(c, s, s.ball);
      for (const b of balls) bubble(c, s, b, t, calm);
    }
    splashes(c, s, calm);
    frame(c, group);
    signs(c, s, k, MAX_LIVES);
    if (!playing) return;
    const west = s.x > 240;
    counters(c, s, west ? 34 : 446, 524, west ? 1 : -1);
    if (!resting(s.ball)) return;
    // Beside the bubble, on the side it is not about to take.
    const { x } = s.ball,
      right = launch(s, 0) < 0 ? x < 262 : x < 218;
    prompt(c, k, right ? x + 127 : x - 127, 468, s.hold ? 'Caught  ·  Tap to let go' : 'Serve  ·  Aim for a sun', 196);
  },
};
// A finished save from before has no board; its bed was one of the first three.
const groupIndex = (s: Sea) => Math.floor((s.board ?? 0) / PER_GROUP);

function put(c: Ink, x: number, y: number, draw: () => void) {
  c.save();
  c.translate(x, y);
  draw();
  c.restore();
}
/** Every shell, and the cords from each sun to the shells it would take with it. */
function reefs(c: Ink, s: Sea, k: Look, t: number, lift: number) {
  const links = new Set<number>();
  for (let i = 0; i < s.coral.length; i++) if (s.coral[i] === 'o') for (const j of vein(s, i)) links.add(j);
  for (let i = 0; i < s.coral.length; i++) {
    const kind = s.coral[i];
    if (kind === '.') continue;
    const lit = links.has(i),
      name = `shell-${kind}${kind === 'p' ? k.id : ''}${lit ? '-lit' : ''}`;
    put(c, cellX(s, i), cellY(s, i) + lift, () =>
      stamp(c, name, -2, -2, 59, 34, (pen) => {
        shell(pen, kind, k);
        if (lit) halo(pen);
      }),
    );
  }
  // Draw the actual connected joints, not a generic highlight around a whole row.
  const steps = { across: [1], slant: [7, 9], both: [1, 8] }[linksOf(s.board)];
  for (const i of links)
    for (const step of steps) {
      const j = i + step;
      if (!links.has(j) || Math.abs((j % 8) - (i % 8)) > 1) continue;
      cord(c, cellX(s, i) + CELL.w / 2, cellY(s, i) + CELL.h / 2 + lift, cellX(s, j) + CELL.w / 2, cellY(s, j) + CELL.h / 2 + lift, 0.65 + 0.35 * Math.sin(t * 4 - (i % 8) - Math.floor(i / 8)));
    }
}
function boss(c: Ink, s: Sea, t: number, lift: number) {
  const x = bossX(s),
    y = bossY(s),
    whole = boards[s.board].boss!,
    // Its own path turns it round: a quick flip at each end of the swim.
    way = Math.cos(s.time * 0.55) * 7,
    side = Math.sign(way || 1) * Math.max(0.3, Math.min(1, Math.abs(way))),
    hit = s.fx.some((f) => f.hot && f.life > 0.2 && Math.abs(f.x - x) < 76 && Math.abs(f.y - y) < 48);
  put(c, x, y + lift, () => guardian(c, guardianOf(s.board), whole - s.boss, whole, t, side, hit));
}
