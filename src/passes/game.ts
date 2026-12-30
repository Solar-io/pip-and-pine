import type { Game } from '../contract';
import { pinewatch } from '../pinewatch';
import { cartridge, mount } from '../cabinet';
import { initialCampaign, restartCampaign, validCampaign } from './progress';
import { mountCampaign } from './ui';
import type { Campaign } from './model';

type Watch = ReturnType<typeof pinewatch.initial>;
const classic = cartridge(pinewatch);
// Routing predicate for known-valid library states. Never reinterpret a future or
// corrupt tagged save as an old cabinet just because it has the old keys too.
function tagged(s: unknown): s is Campaign {
  return s !== null && typeof s === 'object' && Object.hasOwn(s, 'version');
}

export const fivePasses: Game<Watch | Campaign> = {
  ...classic,
  minutes: 'Full match',
  blurb: 'Lead your ranger across five passes. Survive twelve waves and defeat the Crown in each pass.',
  pitch:
    'Build at the bends, send your ranger to intercept raiders and aim powers at the gathering storm. Win each pass to open the road to the next.',
  rules: [
    'Pick a pass and difficulty. Survive twelve waves with at least one heart and defeat the Crown to open the next pass on every difficulty. If the Crown escapes, you lose immediately, even with full hearts. Half your hearts earns two stars; a perfect defense earns three. Bests are separate for each difficulty.',
    'Tap a number on the map and choose a tower. Try an Archer near two bends and Frost to slow the pack. Ember blasts groups. You can spend gold even during a wave. Pick a built tower to change its target, sell it or specialize it. Each tower picks one permanent branch at level 2, then climbs that branch to levels 3 and 4: more damage, range, targets or blast, with the price and the gain shown before you buy. The pips under a tower show its level. Selling returns 70% of everything spent on it.',
    'Read the forecast and watch the marked stretch of road: each region changes the fight. Press Start for the first wave. With Auto on, each later wave follows by itself after five seconds, even at 2×; an open menu or a ranger in hand holds it back, and Start skips the wait. Turn Auto off to start every wave yourself; this device remembers. A game you reopen always waits for you.',
    'Your ranger fights on its own. It guards the dashed teal circle: it runs to raiders inside, stops a few of them in their tracks, cuts at those close by, throws its blade at those further off and walks back. To guard somewhere else, tap the ranger (or the Ranger button), then tap where it should go. You can also drag it there. Tap Cancel, or the ranger’s button again, to change your mind. The solid ring is as far as it can throw. Every 24 defeated raiders it gains a level, hitting harder, reaching further and lasting longer; if it falls it returns after seven seconds. Place a roadblock on the trail to buy time for a second line of fire.',
    'During a wave, choose a power, then tap the raiders: Flare burns armor, Squall pushes them back and Briar holds a pack in place. Choose Block, then tap the road. The ring shows the area. Slide your finger to line it up: it lands where you lift, and sliding off the map keeps it in hand. Each power recharges separately in combat.',
    'Rams cost four hearts and Wardens five. Elites resist Frost. Briar roots and marks them for extra damage. A roadblock exposes the Crown to extra damage while it tries to break through. Stop the escorts before they tear the block down.',
    'Keyboard: Tab between buttons and Enter to choose. H picks up the ranger, B a block and 1–3 a power; arrows aim, Enter puts it down and C cancels. A block or power follows the leading raider until you press an arrow. W starts a wave, A toggles Auto, X changes speed and P pauses.',
    'New game gives up the current battle and keeps your records. Leaving for the shelf instead saves your place.',
  ],
  initial: initialCampaign,
  restart: (previous) => (tagged(previous) ? restartCampaign(previous) : initialCampaign()),
  valid: (s) => (tagged(s) ? validCampaign(s) : pinewatch.valid(s)),
  result: (s) => (tagged(s) ? null : pinewatch.result(s)),
  rulesFor: (s) => (tagged(s) ? fivePasses.rules : classic.rules),
  mountSession(root, state, save) {
    if (!tagged(state)) return mount(root, pinewatch, state, save);
    return mountCampaign(root, structuredClone(state), (next) => save(structuredClone(next), false));
  },
};
