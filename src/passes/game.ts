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
    'Tap a numbered site and choose a tower. Try an Archer near two bends and Frost to slow the pack. Ember blasts groups. You can spend gold even during a wave. Pick a built tower to change its target, sell it or specialize it. Each tower picks one permanent branch at level 2, then climbs that branch to levels 3 and 4: more damage, range, targets or blast, with the price and the gain shown before you buy. The pips under a tower show its level. Selling returns 70% of everything spent on it.',
    'Read the forecast and watch the marked stretch of road: each region changes the fight. Choose when to start. Auto sends a wave five seconds after you are ready, even at 2×. Switch it off to cancel. Pause freezes the countdown; a reopened save starts in manual mode.',
    'Your ranger fights on its own. It guards the dashed teal circle: it runs to raiders inside, stops a few of them in their tracks, shoots them and walks back. To guard somewhere else, choose Ranger, tap a spot and confirm. The solid ring is its shooting reach. Every 24 defeated raiders it gains a level, hitting harder, reaching further and lasting longer; if it falls it returns after seven seconds. Place a roadblock on the trail to buy time for a second line of fire.',
    'During a wave, aim Flare at armor, Squall to push raiders back or Briar to hold a pack in place. Preview the area before committing. Powers start on the leading enemy. Block follows ahead of the leader until you tap the road or use an arrow key to fix its position. Each power recharges separately in combat.',
    'Rams cost four hearts and Wardens five. Elites resist Frost. Briar roots and marks them for extra damage. A roadblock exposes the Crown to extra damage while it tries to break through. Stop the escorts before they tear the block down.',
    'Keyboard: Tab between buttons, arrows to aim and Enter to choose. H moves the ranger’s post, B sets a block, 1–3 choose powers and C cancels. W sends the wave, A toggles Auto, X changes speed and P pauses.',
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
