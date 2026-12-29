import type { Cabinet } from '../../contract';
import { coil, type Creek } from '../coil';
import { levels, rank, type Arena } from './world';
import { validArena } from './validate';
import { start, swim } from './swim';
import { paintArena } from './paint';
import { beatenCount, kings } from './depth';

type Run = Arena | Creek;
export function inRiver(s: unknown): s is Arena {
  return (s as Arena | null)?.kind === 'creek-arena-v1';
}

// Only a new game changes boards. In-flight tile games retain their precise
// countdown, buffered corners, collision rules and score even after restore.
export const river: Cabinet<Run> & { restart(s: Run): Arena } = {
  ...coil,
  minutes: 'Full match',
  blurb: 'Weave through the islands and steal the lead from 16 rivals.',
  pitch:
    'Grow longer than 16 rival swimmers and hold first alone for ten seconds. Take the crown, then see how long you can grow before your second crash.',
  rules: [
    'Pick Quiet, Swift or Wild before Start. Faster currents give rivals a longer start and quicker turns. Lead outright for ten seconds to win the crown. Keep swimming for a record. New game keeps your best length and crown count in each current.',
    'Drag anywhere in the water to steer. You can cross over your own body. Lift to keep your heading. On a keyboard use arrows or WASD, including diagonals. Hold a second thumb anywhere, Boost or Space for speed at the cost of about four links per second. Boost cuts out at six.',
    'Eat seeds to grow. Every swimmer widens as it gets longer, up to three times as wide at 500 links, and gathers from further out. The bloom on the map moves every 20 seconds and pays double. Or lure a rival into your wake and scoop up the spill before another swimmer does.',
    'After the first minute, rival kings arrive. They do not count in the standings. Old Bramble rings the pink bloom without looking: swim straight across his circle, because he spots a curled-up swimmer. Duke Pike flashes, then dashes in a straight line: get out of the way, then bump his head while he is dizzy. When you are well clear, Queen Magpie stares at a power-up, then dives blind: dart across her path. Each king you beat gives links, both hearts and a skin, and stays beaten in your next game. A king who is not beaten swims off after about 45 seconds and calls again later.',
    'Swim over a power-up to use it. Bubble: swimmers cannot bump you, though land still can. Magnet: nearby seeds swim to you. Free dash: Boost costs no links. Frost: rivals and kings slow to half speed.',
    'Press Skins and kings before Start to choose a skin, see how to earn the others and check which kings you have beaten. Skins and beaten kings are shared by all three currents; best length and crown count are kept for each.',
    'Avoid the banks, islands and rival snakes. A first crash halves your length, down to six. You restart shielded from swimmers, not land. The second ends your run. Rivals return after crashing.',
    'Resuming an older square board? Swipe corners to turn. Boost with blue arrows for free. Reach 35 links before the other three snakes or be the last one swimming. Choose New game to enter the arena.',
  ],
  hint: 'Drag or use arrows to steer · Space to boost · P to pause',
  initial: () => start(),
  restart: (s) => (inRiver(s) ? start(s.level, s.records, s.rng, s.depth) : start()),
  valid: (s) => (inRiver(s) ? validArena(s) : coil.valid(s)),
  result: (s) => {
    if (!inRiver(s)) return coil.result(s);
    if (s.lives) return null;
    const where = {
      bank: 'Hit the bank',
      island: 'Hit an island',
      tail: 'Caught your tail',
      rival: 'Hit a rival',
      '': 'Run over',
    };
    return `${s.lead === 600 ? 'Creek champion!' : where[s.crash]} · Peak ${s.score} · Best ${s.records[s.level].length}`;
  },
  tick: (s, input, dt) => (inRiver(s) ? swim(s, input) : coil.tick(s, input, dt)),
  paint: (ctx, s, bleed) => (inRiver(s) ? paintArena(ctx, s, bleed) : coil.paint(ctx, s)),
  status: (s) => {
    if (!inRiver(s)) return coil.status(s);
    const best = s.records[s.level];
    const hunt = s.depth ? ` · Kings ${beatenCount(s.depth.beaten)}/${kings.length}` : '';
    return `${levels[s.level]} · #${rank(s)} · ${s.swimmers[0].length} links · Best ${best.length} · ${best.crowns} ${best.crowns === 1 ? 'crown' : 'crowns'}${hunt}`;
  },
};
