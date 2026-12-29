export type Mode = 'solo' | 'together';
export const sections = {
  'Card games': [
    'klondike',
    'freecell',
    'spider',
    'golf',
    'blackjack',
    'pyramid',
    'tripeaks',
    'pairs',
    'eights',
    'color',
    'spades',
    'hearts',
    'draw',
    'holdem',
    'stud',
  ],
  'Board games': [
    'checkers',
    'four',
    'reversi',
    'kalah',
    'dots',
    'tictactoe',
    'gomoku',
    'morris',
    'chess',
    'backgammon',
    'dominoes',
    'fleet',
  ],
  Puzzles: ['sudoku', 'mines', 'pegs', 'slide', 'lights', 'mahjong', 'cove', 'jewels', 'orchard'],
  'Dice games': ['yacht', 'pig', 'shut', 'farkle', 'peaks'],
  Tabletop: ['years', 'ribbon', 'harbor', 'pebble', 'post', 'dewdrop', 'loom'],
  'Tower defense': ['pinewatch', 'lanes', 'quarry'],
  Arcade: ['rally', 'glow', 'blocks', 'star', 'coil', 'reef', 'brook', 'fuse', 'climb', 'runner', 'angler', 'tansy', 'mudpie', 'rustwood', 'rumble', 'rush', 'thunderbell', 'overcrest'],
} as const;
export type Id = (typeof sections)[keyof typeof sections][number];
export type Seat = 0 | 1;
export interface Listing {
  id: Id;
  name: string;
  modes: Mode[];
  blurb: string;
  minutes: string;
  keys?: Mode[]; // modes that cannot be played by touch alone
}
export interface ShelfApi {
  games: Listing[]; // already filtered for mode
  mode: Mode;
  saved: Partial<Record<Id, number>>; // timestamps, current mode only
  awards?: Partial<Record<Id, { label: string; gold: boolean }>>;
  switchMode(mode: Mode): void;
  play(id: Id): void;
  settings(): void;
  offline: boolean; // true if available offline
}
export interface Session {
  pause(): void; // checkpoint before leaving, backgrounding or opening a dialog
  destroy(): void; // release resources only; a newer turn may already be saved
}
export interface Context<A> {
  restored?: boolean; // first render of a resumed slot
  mode: Mode;
  busy: boolean; // finished or waiting for CPU
  confirmConcession?(copy: string, action: A): void;
  dispatch(action: A): void; // synchronous; root replaced on valid move
}
export interface Game<S = any, A = any> extends Listing {
  rules: string[]; // plain text paragraphs
  cabinet?: Cabinet<S>;
  // Real-time titles with multiple screens can keep the cabinet for older saves.
  rulesFor?(state: S): string[];
  // The game's own choices, shown in the app's Settings window. Each change applies at once.
  preferences?(root: HTMLElement): void;
  mountSession?(root: HTMLElement, state: S, save: (snapshot: unknown, finished: boolean) => void): Session;
  privateHands?: boolean;
  publicFinish?: boolean; // private games opt in only if their terminal render omits all hands
  // The table fills a phone's screen and never scrolls (see big-table.css). The two
  // colours meet the scene at its top and bottom edges, for the browser's own bars.
  flood?: readonly [top: string, bottom: string];
  // Private games: true while the whole table is public, such as a summary. It is shown
  // without a handoff screen, and the move that ends it always raises one.
  open?(state: S): boolean;
  // Public facts to show on the handoff screen, such as the trick on the table. Never a hand.
  cover?(root: HTMLElement, state: S): void;
  // Tables without cpuBeats: stretch or shorten the wait before this rival step. 1 is the chosen pace.
  dwell?(state: S): number;
  noUndo?: boolean;
  renew?: string; // what New game gives up, when that is more than the current round
  pitch?: string;
  // Chairs at the table (1–4) offered per mode, default first. Solo: chair 0 is the
  // person, the rest are computers. Together: every chair is a person.
  seats?: Partial<Record<Mode, readonly number[]>>;
  chairs?(state: S): number; // chairs in this saved table; required with `seats`
  initial(mode: Mode, chairs?: number): S;
  restart?(previous: S, mode: Mode, chairs?: number): S; // opt in to carry records into a fresh match, never undo history
  valid(state: unknown, mode: Mode): boolean; // untrusted JSON backup
  turn(state: S): number; // chair 0–3; 0 for solitaire
  result(state: S, mode: Mode): string | null; // short result title or null
  move(state: S, action: A): S; // immutable, same reference if illegal
  records?: boolean; // a solo game outside the cabinets that keeps a shelf best
  cpu?(state: S): A; // only called on a live solo computer chair (turn > 0)
  // Decorate a locked solo table. No action means hold the already saved result.
  cpuBeats?(root: HTMLElement, state: S, action?: A): import('./farkle-pace').Beat[];
  render(root: HTMLElement, state: S, ctx: Context<A>): void | Session; // ephemeral UI internal to root
}

export type Key = 'left' | 'right' | 'up' | 'down' | 'a' | 'b';
export type Keys = Partial<Record<Key, boolean>>;
export interface Input {
  held: Keys;
  pressed: Keys;
  // Logical displacements since the last step. Apply in order so reversing off a wall works.
  dragY?: readonly number[]; // Star: ordered vertical travel, positive down.
  dragX?: readonly number[]; // Stack quantizes to columns.
  rise?: number; // Ladder travel in logical pixels.
  aim?: number; // Coil Creek: a new heading in radians; absent to keep swimming.
  wheel?: number; // Rally thumb position, -1 to +1; absent for buttons/keyboard.
  stow?: boolean; // Stack: a still thumb is charging the reserve. Never turns the rock.
  other?: { held: Keys; pressed: Keys }; // the second player, only while a cabinet's `duo` is on
}
// A phone screen measured in the field's own units. The field is 0,0 to width,height,
// so left and top are zero or negative. The scene carries on out to these edges.
export interface Outlook {
  left: number;
  top: number;
  right: number;
  bottom: number;
}
// Field units a full-screen world shows beyond its field, behind a notch or home bar.
export interface Bleed {
  side: number;
  top: number;
  bottom: number;
}
export interface Cabinet<S = any> extends Listing {
  width: number;
  height: number;
  /** Backing pixels for each unit of a fixed field. Two, unless fine art has to fill a tablet. */
  grain?: number;
  pitch: string;
  rules: string[];
  controls: Partial<Record<Key, string>>; // label e.g. {left:'Left',right:'Right',a:'Jump'}
  initial(mode?: Mode): S;
  restart?(previous: S, mode?: Mode): S; // retain local records through the existing Game.restart path
  // Two people on one screen: while `active`, the host gives each a multitouch area and a
  // set of keys (WASD + Space, arrows + Enter) and reports the second one as Input.other.
  duo?: {
    active(state: S): boolean;
    names: readonly [string, string];
    keys: string;
    touch: string;
    // Pictures for one player's touch area: beside the name, and on the button.
    face?(seat: 0 | 1): Node;
    mark?(seat: 0 | 1): Node;
  };
  // Optional controls on a stopped cabinet. A pit stop checkpoints before displaying them.
  setup?(panel: HTMLElement, state: S, changed: () => void): void;
  pitStop?(state: S): boolean;
  depart?(state: S): void;
  next?: string; // the start button's words at a pit stop
  nextFor?(state: S): string; // the same, when the words depend on the game
  renew?: string; // what New game gives up, as on Game
  // Worlds that take the screen's shape. `aspect` is width over height; returns the new world width.
  resize?(state: S, aspect: number): number;
  valid(state: unknown, mode?: Mode): boolean;
  result(state: S): string | null;
  tick(state: S, input: Input, dt: number): void;
  // Worlds that already fill the screen paint the bleed too, but keep instruments out of it.
  paint(ctx: CanvasRenderingContext2D, state: S, bleed?: Bleed): void;
  // Everything around a framed field: the same place continuing, in field units. It is
  // repainted when the key changes, or on every frame while the key is undefined.
  surround?: {
    paint(ctx: CanvasRenderingContext2D, state: S, view: Outlook): void;
    key?(state: S, view: Outlook): unknown;
  };
  status(state: S): string;
  hint?: string;
  tap?(state: S, x: number, y: number): void;
}
