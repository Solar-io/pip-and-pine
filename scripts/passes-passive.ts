import { newBattle, apply, tick, validBattle } from '../src/passes/combat';
import { maps, locate, totals, gap } from '../src/passes/maps';
import { tools, type Kind } from '../src/passes/model';
let wins = 0,
  count = 0;
for (let map = 0; map < 5; map++)
  for (const first of ['Archer', 'Frost', 'Ember', 'pair', 'mixed'] as const)
    for (const path of [null, 0, 1] as const)
      for (const mode of ['natural', 'reach', 'back'] as const) {
        const b = newBattle(map, 'Normal');
        const coverage = (site: number, kind: Kind) =>
          totals[map].reduce((n, length, route) => {
            for (let d = 0; d < length; d += 15)
              if (gap(maps[map].sites[site], locate(map, { distance: d, route })) <= tools[kind].range) n++;
            return n;
          }, 0);
        let i = 0;
        const order = b.towers.map((_, j) => j);
        if (mode === 'back') order.reverse();
        if (mode === 'reach') order.sort((a, b) => coverage(b, 'Archer') - coverage(a, 'Archer'));
        for (let w = 0; w < 12 && !b.result; w++) {
          for (; i < order.length; i++) {
            const kind: Kind =
              first === 'pair'
                ? i % 2 === 0
                  ? 'Archer'
                  : 'Frost'
                : first === 'mixed'
                  ? (['Archer', 'Frost', 'Ember'] as const)[i % 3]
                  : first;
            const site = order[i];
            if (!b.towers[site] && !apply(b, { type: 'build', site, kind })) break;
            if (path !== null && !apply(b, { type: 'upgrade', branch: path, site })) break;
          }
          if (!apply(b, { type: 'launch' })) throw Error('launch');
          for (let t = 0; t < 9000 && b.live; t++) tick(b, 1 / 60);
          if (b.live || !validBattle(b)) throw Error('checkpoint');
        }
        count++;
        if (b.result === 'won') {
          wins++;
          console.log('win', map, first, path, mode, b.lives, order.join(','));
        }
      }
console.log({ wins, count });
