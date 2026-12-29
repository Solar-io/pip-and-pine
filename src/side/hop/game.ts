import type { Game } from '../../contract';
import { art } from './art';
import { mountTansy } from './session';
import { initial, valid, type TansyState } from './state';

export const tansy: Game<TansyState> = {
  id: 'tansy',
  name: 'Tansy’s Trail',
  modes: ['solo'],
  blurb: 'Run, stomp and soar to get the post through.',
  minutes: '3–6 min a level',
  pitch: 'Carry the post through fifteen levels on two maps: the wood, then across the sea to the Saltwind Isles. Fill your bag from visitors’ games, find the golden seals and face two great guardians.',
  rules: [
    'Reach the mailbox arch at the end of each level. Clearing a level opens the next road on the map. Walk with the arrows or by tapping a place, then play it.',
    'Touch: hold anywhere on the left half and slide to move; push far to run. Tap the lower right to jump and hold for height. Tap the upper right, or flick, to throw. Slide down to duck into a log. Turning the phone pauses the game; tap Resume to carry on.',
    'Keyboard: arrows or A and D move, Space, Z or up jumps, X or Shift runs and throws, down ducks, Escape or P pauses.',
    'Stomp snails, then kick the shell. Never stomp anything spiny. A honeycake lets you grow and take a hit, an emberberry lets you throw sparks, and a maple cap lets you glide with taps, or fly after a long run.',
    'Each level hides three golden seals. A mailbox halfway saves your place. You have five lives, a hundred acorns earn another, and Continue always keeps your map and seals. After a few falls in one level Tansy starts it big, then with a soap bubble, a storm blows slower and a guardian tires sooner.',
    'Bag: up to four things, won from visitors, wrapped in parcels, or given by Nutmeg. Use one from the map before a level by tapping it (keys 1 to 4). A honeycake, emberberry or maple cap changes what you wear, a soap bubble takes one hit, a tin whistle calls a visitor.',
    'Visitors: after some deliveries one wanders onto the map and moves about. Walk up for a short game: follow the Magpie’s cups, match the Mole’s stamps (arrows and Enter), or catch the Hedgehog’s acorns (tap a lane, or left and right). Losing costs nothing.',
    'Clear the keep and a ferry runs from the quay to the Saltwind Isles. A shut snapshell is a springboard, blowholes throw you high once the bubbles stop, rotten planks give way, gannets dive and can be stomped while stuck, and jellies sting. Old Longshanks can be hurt while his bill is stuck, or from above when he perches.',
  ],
  records: true,
  renew: 'Your level in progress, lives and power go back to a fresh start. Cleared levels and golden seals stay.',
  // A new game starts the journey again but keeps what was opened and found.
  restart: (old) => ({ ...initial(), done: [...old.done], secret: old.secret, seals: { ...old.seals } }),
  noUndo: true,
  initial,
  valid: (state) => valid(state),
  turn: () => 0,
  move: (state) => state,
  result: () => null,
  render() {
    throw Error('Mount Tansy’s Trail through its session.');
  },
  mountSession: (root, state, save) => mountTansy(root, state, save, art),
};
