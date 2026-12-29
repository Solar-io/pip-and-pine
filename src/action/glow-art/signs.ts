// The two sign boards over the first and last hedge: which maze, blooms and hearts above; what
// matters right now, the way to a bloom and the score below. Drawn in 520 units.
import { exits, gateFlips, groups, HALO, next, reach, type Grove, type Maze } from '../glow-model';
import { box, gold, ivory, line, mint, oval, poly, type Ink } from '../kit';
import { at, type Look } from './look';
import { emblem, WARN } from './stage';

const CORAL = '#ff8f78';
function heart(c: Ink, full: boolean) {
  const color = full ? '#ff6d63' : '#ffffff30';
  for (const d of [-1, 1]) oval(c, 4.2 * d, -2.6, 5.6, 5.4, color);
  poly(c, color, -9.2, 0, 9.2, 0, 0, 10.4);
  if (full) oval(c, -4.6, -4.2, 1.9, 1.6, '#ffc9bd');
}
function flower(c: Ink, live: boolean) {
  for (let j = 0; j < 6; j++) oval(c, 5.2 * Math.sin(j * 1.047), 5.2 * Math.cos(j * 1.047), 3.6, 3.6, live ? gold : '#ffffff2e');
  oval(c, 0, 0, 2.7, 2.7, live ? '#e06a1c' : '#ffffff2e');
}
export function signs(c: Ink, s: Grove, m: Maze, k: Look, target: number | undefined, pivot: number, reachable: boolean) {
  const y1 = 16,
    y2 = 504;
  for (const y of [y1, y2]) {
    box(c, 7, y - 14, 506, 28, 13, `rgba(${k.veil},.92)`);
    line(c, k.rim + '40', 1, 22, y === y1 ? y + 13 : y - 13, 498, y === y1 ? y + 13 : y - 13);
  }
  c.textBaseline = 'middle';
  c.textAlign = 'left';
  c.font = 'bold 17px system-ui';
  c.fillStyle = ivory;
  c.fillText(`${s.level + 1} · ${m.name}`, 20, y1 + 1, 190);
  const beds = [...m.cells].flatMap((cell, i) => (cell === '*' ? [i] : []));
  for (const [i, bed] of beds.entries()) {
    const x = 236 + 26 * i;
    if (s.halo && target === bed) oval(c, x, y1, 12, 12, 'transparent', mint, 2);
    at(c, x, y1, 1, () => flower(c, s.lights[bed] === '*'));
  }
  for (let i = 0; i < Math.max(3, s.hearts); i++) at(c, 494 - 25 * i, y1, 1, () => heart(c, i < s.hearts));

  if (s.halo) {
    // The light runs down, and beside it stands what the next hunter is worth.
    box(c, 18, y2 - 7, 86, 14, 7, '#00000070');
    box(c, 20, y2 - 5, Math.max(9, (82 * s.halo) / HALO), 10, 5, s.halo < 1.6 ? CORAL : gold);
    const prize = 200 * 2 ** s.shades.filter((_, j) => s.caught & (1 << j)).length;
    if (prize <= 200 * 2 ** (m.crew - 1)) {
      c.fillStyle = gold;
      c.fillText(`Next catch ${prize.toLocaleString('en-US')}`, 112, y2 + 1, 140);
    }
  } else if (s.stage === 'play' && /[AB]/.test(m.cells)) {
    const left = gateFlips(s.time),
      soon = left < WARN;
    for (const [j, kind] of (['A', 'B'] as const).entries()) at(c, 29 + j * 25, y2, 1, () => emblem(c, kind, 9.6));
    c.fillStyle = soon ? CORAL : ivory;
    c.fillText(soon ? 'Gates swap now' : `Gates swap in ${Math.ceil(left)}`, 74, y2 + 1, 150);
  } else {
    c.fillStyle = ivory;
    c.fillText(groups[m.group].name, 20, y2 + 1);
  }
  if (target !== undefined) {
    const dist = reach(m, target, s.time),
      step = exits(m, pivot, s.time).find((d) => dist[next(m, pivot, d)] < dist[pivot]);
    const x = 322;
    if (step !== undefined) {
      const turn = step === 1 ? 0 : step === -1 ? Math.PI : step > 0 ? Math.PI / 2 : -Math.PI / 2;
      c.fillStyle = !s.halo ? ivory : reachable ? mint : gold;
      const color = c.fillStyle as string;
      at(c, x - 36, y2, 1, () => {
        line(c, color, 3.2, -7, 0, 6, 0);
        line(c, color, 3.2, 1, -5.4, 6.6, 0, 1, 5.4);
      }, turn);
      c.fillStyle = color;
      c.textAlign = 'center';
      c.fillText(String(dist[pivot]), x - 11, y2 + 1);
    }
    at(c, x + 14, y2, 1, () => flower(c, true));
  }
  c.textAlign = 'right';
  c.fillStyle = gold;
  c.fillText(s.score.toLocaleString('en-US'), 500, y2 + 1);
}
