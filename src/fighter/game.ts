import type { Game } from '../contract';
import { art } from './art';
import { mountThunderbell } from './session';
import { initial, valid, type ThunderbellState } from './state';

export const thunderbell: Game<ThunderbellState> = {
  id: 'thunderbell',
  name: 'Thunderbell',
  modes: ['solo', 'together'],
  keys: ['together'],
  blurb: 'Seven festival fighters. Ring the great bell.',
  minutes: '2–3 min a fight',
  pitch: 'A one-on-one bout at the mountain bell festival, with three specials each, a super and a very silly finishing move. Climb past six rivals to the Bellwarden, on Normal or on Easy for little ones, or challenge a friend at the same keyboard. On Normal, mix your blows: a rival who sees the same one over and over starts to answer it.',
  rules: [
    'Win two rounds to take a fight. A round lasts 60 seconds; if nobody is down, the fuller health bar takes it.',
    'Finishing move: when you win the deciding round, tap the big button (or press punch, kick or special) while it says “Finish it!”. Your fighter does something very silly and the great bell rings. Miss it and you have still won.',
    'Power meter: it fills as you hit and as you are hit, and is kept from round to round. When it is full, tap SUPER! (M, or for two players B and M) to send out your super: three blows that nothing interrupts while it starts. Block it to lose only a sliver.',
    'Just me: pick one of seven, fight the other six and then the Bellwarden. Each is tougher than the last. Lose a fight and Continue lets you meet that rival again.',
    'Easy, for one player: rivals are slow and gentle, your blows count for more and theirs for less, a punch or kick steps forward to reach, and your meter fills faster. The Clean climb medal is only for a climb made entirely on Normal.',
    'Specials, first then second then third. Marlow: Lamp Flare, Gull Rise, Storm Shutter; Tika: Gust Dash, Kite Dive, Ribbon Flip; Bo Anvil: Anvil Quake, Iron Charge, Bear Hoist; Sister Yew: Bee Cloud, Smoke Step, Honey Patch; Rook: Piston Reach, Spring Heel, Cuckoo Box; Pepper: Pan Spin, Chili Puff, Flapjack Toss; Nils: Long Line, Ice Slick, Big Catch; The Bellwarden: Toll Wave, Falling Stone, Earth Stamp.',
    'Third specials: Storm Shutter turns a blow back if it arrives while the shutter is up. Ribbon Flip hops away kicking. Bear Hoist grabs through any guard. Honey Patch and Cuckoo Box wait on the floor: jump them. Flapjack Toss comes down on top, so block it standing. Big Catch bursts up a step ahead. Earth Stamp runs both ways along the floor, so crouch to block it or jump.',
    'Super and finishing move for each. Marlow: Great Beam, Spotlight Jig; Tika: Thousand Ribbons, Wrapped Present; Bo Anvil: Forge Storm, Party Hat; Sister Yew: Queen’s Swarm, Flower Crown; Rook: Overwound, Jack-in-the-Box; Pepper: Dinner Rush, Pancake Stack; Nils: Blizzard, Snowman; The Bellwarden: The Great Toll, Sleepy Chime.',
    'Blocking: stand to block jump attacks and the falling stone, crouch to block low punches, sweeps and ground shocks. Everything else can be blocked either way. Specials still take a sliver through a block. A throw cannot be blocked.',
    'Blows: punch, kick, crouching punch and sweep, and jumping punch and kick. The uppercut tosses them in the air: crouch while pushing toward your rival and punch, or punch just as you stand up. A punch that lands flows into a kick, and a kick into a special. A standing punch can pass over a crouching rival.',
    'Touch, left thumb: slide to walk, push up to jump, pull down to crouch; down and toward your rival, then Punch, to uppercut. Right thumb: Punch, Kick, hold Block, Special, and SUPER! when it appears. Swipe on the right side toward your rival for the first special, up for the second, down for the third, away to throw. Walking away also blocks when a blow is coming.',
    'Keyboard, just me: arrows or WASD move (up or Space jumps), J punch, K kick, L block, U or I special, O second special, ; third special, M super, H throw. Special with up held also gives the second, with down held the third, and punch with kick throws. Escape or P pauses, and resumes.',
    'Keyboard, together: Player 1 uses W A S D, F punch, G kick, H block, R special, T second, Y third, B super, V throw. Player 2 uses the arrows, K punch, L kick, ; block, I special, O second, J third, M super, U throw (or on the number pad 1–5, then 7 third, 8 super and 6 throw). Escape or P pauses and resumes. Two players need a keyboard.',
  ],
  records: true,
  renew: 'Your climb or match in progress is dropped. Your best climb stays.',
  restart: (old, mode) => ({ ...initial(mode), best: old.best, clean: old.clean, ...(old.easy && mode === 'solo' && { easy: true as const }) }),
  noUndo: true,
  initial,
  valid: (state, mode) => valid(state, mode),
  turn: () => 0,
  move: (state) => state,
  result: () => null,
  render() {
    throw Error('Mount Thunderbell through its session.');
  },
  mountSession: (root, state, save) => mountThunderbell(root, state, save, art),
};
