// A fingerprint of solo play, so that a change for two players or a new stage cannot
// quietly make the old stages any different for one.
import { stages } from '../src/side/gun/levels';
import { createWorld, type World } from '../src/side/gun/world';
import { drive, jumping, screens } from './side-gun-kit';
import { replay, type Move } from './side-gun-solver';

const mark = (w: World) =>
  [w.hero.x, w.hero.y, w.hero.hp, w.post, w.foes.length, w.foes.reduce((n, f) => n + f.x + f.y + f.hp, 0), w.orbs.reduce((n, o) => n + o.x + o.y, 0), w.cam.x, w.cam.y, w.boss ? w.boss.parts.reduce((n, p) => n + p.hp + p.x, 0) : 0]
    .map((v) => Math.round(v * 100) / 100)
    .join(' ') + ' ' + w.status;

export function trace(route: Move[]) {
  const out: Record<string, string[]> = {};
  const note = (name: string, run: (watch: (w: World) => void) => void) => {
    const rows: string[] = [];
    let n = 0;
    run((w) => void (n++ % 60 === 0 && rows.push(mark(w))));
    out[name] = rows;
  };
  note('sawmill cleared', (watch) => {
    const w = replay(createWorld(stages[0]), route, watch);
    watch(w);
    out['sawmill end'] = [mark(w)];
  });
  // The first five stages played carelessly for a minute, on three screens.
  for (const stage of stages.slice(0, 5))
    for (const [name, screen] of Object.entries(screens)) {
      const w = createWorld(stage, { screen });
      const rows: string[] = [];
      for (let second = 0; second < 60; second++) {
        drive(w, (f) => ({ x: second % 7 === 6 ? -1 : 1, fire: true, aim: second % 5 === 4 ? -Math.PI / 4 : null, ...jumping(50, f) }), 1);
        rows.push(mark(w));
      }
      out[`${stage.id} ${name}`] = rows;
    }
  return out;
}
