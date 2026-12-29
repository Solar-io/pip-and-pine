// Reach every landmark using combat orders, never by editing a saved battle.
import { mkdir } from 'node:fs/promises';
import { empty, slot } from '../src/library';
import { maps } from '../src/passes/maps';
import { tick, validBattle } from '../src/passes/combat';
import { atlas, initialCampaign, settle, validCampaign } from '../src/passes/progress';
import { breachCheckpoint } from './passes-breach';
import { simulate } from './passes-balance';
import { tools, type Battle, type Campaign, type Command } from '../src/passes/model';

const folder = '.scratch/passes';
await mkdir(folder, { recursive: true });
const campaign = initialCampaign();
async function save(name: string, b: Battle) {
  const state: Campaign = { ...campaign, screen: 'battle', difficulty: b.difficulty, map: b.map, battle: b };
  if (!b.live || !validCampaign(state)) throw Error(`Invalid ${name} checkpoint`);
  const lib = empty();
  lib.slots[slot('pinewatch', 'solo')] = { state, at: Date.now(), past: [] };
  await Bun.write(`${folder}/${name}.json`, JSON.stringify(lib));
  console.log(
    name,
    'map',
    b.map,
    'wave',
    b.wave,
    'hearts',
    b.lives,
    'remaining foes',
    b.enemies.length,
    'at',
    b.elapsed.toFixed(2),
  );
}
// Rewind a legal playthrough to a live checkpoint close enough to watch the
// conclusion. Only accept it if *unassisted* playback resolves as expected.
async function finish(name: string, map: number, plan: 'idle' | 'recover' | 'needle' | 'kiln') {
  const result = simulate(map, 'Normal', plan);
  if (result.result !== (plan === 'idle' ? 'lost' : 'won'))
    throw Error(`Unexpected ${name} policy outcome ${result.result}`);
  for (const lead of [4, 2, 1, 0.5, 0.25]) {
    const b = simulate(map, 'Normal', plan, result.wave, Math.max(0.1, result.elapsed - lead));
    if (!b.live) continue;
    const copy = structuredClone(b);
    for (let i = 0; i < 1200 && copy.live; i++) tick(copy, 1 / 60);
    if (copy.result !== result.result || !validBattle(copy)) continue;
    await save(name, b);
    return;
  }
  throw Error(`No unassisted ${name} finish`);
}
for (const strategy of ['recover', 'kiln'] as const) {
  const trace: { cmd: Command; wave: number; tick: number; label?: string }[] = [];
  const recovered = simulate(
    0,
    'Normal',
    strategy,
    12,
    Infinity,
    (b, cmd) => {
      const label = cmd.type === 'upgrade' ? tools[b.towers[cmd.site]!.kind].paths[cmd.branch][0] : undefined;
      trace.push({ cmd, wave: b.wave, tick: b.live ? Math.round(b.elapsed * 60) : -1, label });
    },
    3,
  );
  if (recovered.result !== 'won' || (strategy === 'recover' && recovered.lives === recovered.maxLives))
    throw Error('Recovery trace failed');
  await Bun.write(`${folder}/replay-${strategy}.json`, JSON.stringify(trace));
}
await save('breach', breachCheckpoint());
await finish('loss', 0, 'idle');
await finish('recovery', 0, 'recover');
for (let map = 0; map < maps.length; map++) {
  const plan = simulate(map, 'Normal', 'needle').result === 'won' ? 'needle' : 'kiln';
  await save(`field-${map}`, simulate(map, 'Normal', plan, 12, 7.2));
  if (map === maps.length - 1) await finish('last', map, plan);
  const b = simulate(map, 'Normal', plan);
  if (b.result !== 'won') throw Error(`Pass ${map} not cleared`);
  campaign.map = map;
  campaign.battle = b;
  campaign.screen = 'battle';
  settle(campaign);
  if (!validCampaign(campaign)) throw Error(`Invalid progression on ${map}`);
  atlas(campaign);
}
