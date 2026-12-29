import { sections, type Id, type Listing, type Mode, type ShelfApi } from './contract';

const editorPicks: Record<Mode, Id[]> = {
  solo: [
    'pinewatch',
    'klondike',
    'rally',
    'chess',
    'farkle',
    'checkers',
    'sudoku',
    'four',
    'yacht',
    'blackjack',
    'freecell',
    'mines',
    'reversi',
    'kalah',
    'pig',
  ],
  together: [
    'chess',
    'backgammon',
    'fleet',
    'farkle',
    'peaks',
    'checkers',
    'eights',
    'four',
    'yacht',
    'pairs',
    'dots',
    'kalah',
    'pig',
    'reversi',
    'tictactoe',
    'gomoku',
    'morris',
  ],
};
const aliases: Partial<Record<Id, string>> = {
  years: 'tabletop careers family life spinner milestones',
  ribbon: 'tabletop fireflies color path race',
  harbor: 'tabletop property rent trade bidding auction houses hotels mortgage ferries deeds dice',
  pebble: 'tabletop dice die runners pawns race bump home',
  post: 'tabletop mail card race courier draw bump swap',
  dewdrop: 'tabletop word search letter hunt trace timed practice',
  loom: 'tabletop crossword letter tiles rack challenge',
  lanes: 'lantern lines tower defense',
  quarry: 'maze tower defense',
  pinewatch: 'tower defense strategy',
  rally: 'kart racer racing cars',
  glow: 'maze chase',
  star: 'space shooter',
  blocks: 'falling blocks puzzle',
  coil: 'snake arena',
  reef: 'brick breaker paddle',
  brook: 'frog crossing',
  climb: 'jump platformer',
  angler: 'fishing fish boat hook line lake sea catch',
  runner: 'endless runner running jump slide lanes red panda',
  fuse: 'bomb arena',
  mudpie: 'racing race truck monster trucks dirt track rally cars drift nitro mud overhead top down garage upgrades derby circuit',
  tansy: 'platformer jump squirrel side scroller world map boss courier',
  rush: 'momentum speed platformer side scroller otter pearls loops slopes dash boss',
  rustwood: 'run and gun shooter side scroller forest ranger machines boss action platformer',
  rumble: 'monster trucks truck racing race stadium 3d driving offroad jumps flips career garage',
  thunderbell: 'fighting fighter duel versus two player karate punch kick bell festival boss arcade ladder',
  overcrest: 'racing race car cars driving drift nitro stunt arcade racer takedown jumps garage',
  fleet: 'naval battle ships',
  mahjong: 'mahjongg tile matching',
  peaks: 'five dice yatzy',
  color: 'color matching wild cards',
  spades: 'trick taking partners bid nil bags whist cards',
  hearts: 'trick taking queen of spades shoot the moon cards',
  dominoes: 'domino bones tiles draw block all fives muggins boneyard spinner',
  draw: 'poker',
  stud: 'poker',
  holdem: 'poker texas holdem',
  cove: 'bubble pop break',
  jewels: 'match three jewels',
  orchard: 'fruit match three',
  klondike: 'solitaire patience',
  freecell: 'free cell solitaire',
  golf: 'patience',
  tripeaks: 'tri peaks solitaire',
  pyramid: 'solitaire',
  blackjack: '21 twenty one',
  pairs: 'matching concentration pairs',
  kalah: 'kalah',
  checkers: 'draughts',
  four: 'connect four 4',
  slide: 'sliding puzzle 15',
  mines: 'mine sweeper',
  gomoku: 'five in a row',
  morris: 'nine mens morris mill',
  dots: 'dots and boxes',
  tictactoe: 'noughts crosses',
};
const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const all = 'All games';
type Section = keyof typeof sections | typeof all;
export type Browse = { section: Section; query: string };
export const browse = (): Browse => ({ section: all, query: '' });
export function groupGames(games: Listing[], mode: Mode, saved: ShelfApi['saved'], filter: Browse) {
  const ids = games.map((g) => g.id);
  const groups: { title: string; ids: Id[] }[] = [];
  const remaining = new Set(ids);
  function take(title: string, choices: readonly Id[]) {
    const picks = choices.filter((id) => remaining.delete(id));
    if (picks.length) groups.push({ title, ids: picks });
  }
  const q = normalize(filter.query);
  if (filter.section !== all || q) {
    const pool: readonly Id[] = filter.section === all ? ids : sections[filter.section];
    take(
      q ? 'Search results' : filter.section,
      pool.filter((id) => {
        const game = games.find((g) => g.id === id);
        return game && (!q || [game.name, id, aliases[id] || ''].some((s) => normalize(s).includes(q)));
      }),
    );
  } else {
    take(
      'Continue playing',
      ids
        .filter((id) => saved[id] != null)
        .sort((a, b) => saved[b]! - saved[a]!)
        .slice(0, 5),
    );
    take('Popular picks', editorPicks[mode].filter((id) => remaining.has(id)).slice(0, 5));
    const order: (keyof typeof sections)[] = [
      'Tabletop',
      'Tower defense',
      'Arcade',
      'Card games',
      'Board games',
      'Puzzles',
      'Dice games',
    ];
    for (const name of order) take(name, sections[name]);
  }
  return groups;
}

// Move the actual game buttons, not copies: each accessible description and cover SVG has one owner.
export function organize(root: HTMLElement, api: ShelfApi, filter: Browse) {
  const page = root.querySelector<HTMLElement>('.ps-shelf')!;
  const old = page.querySelector<HTMLElement>('.ps-games')!;
  const tiles = new Map(
    [...old.querySelectorAll<HTMLElement>('.ps-game')].map((t) => [t.dataset.id as Id, t]),
  );
  const area = document.createElement('div');
  area.className = 'pcat';
  area.innerHTML = `<nav aria-label="Game categories"><div class="pcat-categories"></div><label class="pcat-search"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><input type="search" placeholder="Find a game" aria-label="Find a game" maxlength="64" autocomplete="off"></label></nav><div class="pcat-rows"></div>`;
  old.replaceWith(area);
  const categories = area.querySelector<HTMLElement>('.pcat-categories')!,
    rows = area.querySelector<HTMLElement>('.pcat-rows')!,
    input = area.querySelector('input')!;
  const options: Section[] = [
    all,
    ...(Object.keys(sections) as (keyof typeof sections)[]).filter((k) =>
      sections[k].some((id) => tiles.has(id)),
    ),
  ];
  if (!options.includes(filter.section)) filter.section = all;
  input.value = filter.query;
  function render() {
    rows.replaceChildren();
    for (const b of categories.querySelectorAll('button'))
      b.setAttribute('aria-pressed', String(b.dataset.category === filter.section));
    const groups = groupGames(api.games, api.mode, api.saved, filter);
    for (const { title, ids } of groups) {
      const section = document.createElement('section');
      section.className = 'pcat-row';
      const heading = document.createElement('h2');
      heading.textContent = title;
      const grid = document.createElement('div');
      grid.className = 'ps-games';
      grid.setAttribute('role', 'group');
      grid.setAttribute('aria-label', title);
      for (const id of ids) grid.append(tiles.get(id)!);
      section.append(heading, grid);
      rows.append(section);
    }
    if (!groups.length) {
      const empty = document.createElement('div');
      empty.className = 'pcat-empty';
      empty.innerHTML =
        '<h2>No matching games</h2><p>Try another name or switch who’s playing.</p><button>Show all games</button>';
      empty.querySelector('button')!.onclick = () => {
        filter.query = input.value = '';
        filter.section = all;
        render();
        input.focus();
      };
      rows.append(empty);
    }
  }
  for (const option of options) {
    const b = document.createElement('button');
    b.dataset.category = option;
    b.setAttribute('aria-label', option);
    b.textContent = option;
    b.onclick = () => {
      filter.section = option;
      filter.query = input.value = '';
      render();
    };
    categories.append(b);
  }
  input.oninput = () => {
    filter.query = input.value;
    render();
  };
  render();
}
