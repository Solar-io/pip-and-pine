# Scenery: a place for every table

A scene is a drawn place along the top, a rail, and the coloured surface the game stands on. It is
looked up by game id. Views, rules and saves know nothing about it, and a game without an entry
stays as it was. Finished examples: `klondike`, `chess`, `sudoku`, `yacht`.

## Add one

1. Add an entry to your group's file: `cards.ts`, `boards.ts`, `puzzles.ts` or `dice-words.ts` in
   `src/scenery/`. That alone gives you a working full-screen table.

   ```ts
   pegs: {
     sky: '#f7d9a8',      // top colour of the drawing; also the phone's status bar
     land: pegsLand,      // SVG for a 1600 x 500 box
     cloth: '#5a2f1c',    // the surface
     lit: '#8a5230',      // the same colour in the light
     rim: '#3b1d10',      // the rail
     plate: '#2a130a',    // darkest shade, behind words that stand on the land
     weave: tile(80, 40, '<path .../>'),  // surface pattern; felt if left out
     mark: '<path .../>', // faint emblem, one colour, -100 -100 200 200 box
     perch: true,         // see below
   },
   ```

2. Fit the game in your group's `.css` if it needs it: one commented block per game, every selector
   starting with `.pp-scenic`.
3. Look at it on a phone both ways, a tablet both ways and a desktop, in full screen, mid-game and
   finished. Then run `bun test` and `bun run build`.

Touch only your group's two files. Change `scenery.css` or `frame.ts` only for something every
table needs.

## Drawing the land

- Linocut: flat shapes, four to six colours, a lit edge and a few gouge cuts. No outlines, no text.
  One idea per game that you can name in a word, and one light source.
- The drawing stands on its bottom edge and is cropped to fit:

  | Screen | Visible part of 1600 x 500 |
  |---|---|
  | Phone | x 370 to 1230, y 240 to 500, with the toolbar over the top half |
  | Wide desktop | full width, often only the bottom 90 to 200 |
  | Tall desktop (1400 x 1280) | full width, bottom 330 or so |

  So put the subject at x 450 to 1150 and y 300 to 470, and the big sky shapes above it.
- Leave the last 20 units plain: the rail covers them. On a wide screen a board stands in front of
  x 200 to 1000, so put something worth seeing at x 1050 to 1400 as well.
- `kit.ts` has the shared tools: `ridge`, `tree`, `grove`, `sprig`, `rays`, `bird`, `cloud`, `glints`,
  `puff`, `repeat`, `tile`. Keep a drawing under 20 KB. Constant markup only: no ids, gradients,
  `style`, images or links, and never a name or anything from a save.
- Cream words (`#fff6df`) must read on `cloth`, `lit` and `plate` (4.5 to 1).

`tests/table-scenery.test.ts` checks the markup, size, colours and contrast of every entry.

## Colours already taken

Spades navy lake at night, Hearts crimson sunset, Dominoes blue cove on walnut, Klondike green under
the aurora, Chess teal paving and gold sky, Sudoku indigo and blush garden, Yacht teak and blue sea.
Give the next game a surface that does not repeat its neighbours on the shelf. Pieces, cards and
board must stand out from it.

## Fitting the game

In these sheets `px` is a design pixel that grows with the table; `Px` is a real one.

- `perch: true` puts a game's status row on the land as small dark plates. It works for tables that
  draw `.pc-status` or `.ppz-head`. Leave it out for boards, `cl-`, `pt-`, `dt-` and word games.
- Set these on `.pp-room.pp-scenic[data-game='id']`:

  | Variable | Meaning |
  |---|---|
  | `--w`, `--h` | Design size on a tablet or desktop. Raise `--h` if the board came out smaller or the table scrolls |
  | `--tuck` | How far the game stands up in front of the land |
  | `--low`, `--high` | Least and most land, as a share of `var(--tall)` |
  | `--part` | On an upright tablet: how much of the land's share this game gives (1, or .72 with `perch`) |
  | `--shape` | Width over height of a board that is not square, on a phone turned over |
  | `--mark-x`, `--mark-y`, `--mark-size` | Where the emblem goes when the game covers it |

- The board comes first. Land shrinks to nothing before the board gets smaller than it was, and
  nothing may scroll that did not scroll before. The one exception is an upright tablet, where a
  square board would leave a sliver: there the land keeps up to 18% of the height (`--part` in
  `scenery.css`) and the board gives up about an eighth at most. If a game loses more than that,
  first lower its `--h` to the height it really needs, then its `--part`.
- Remove a game's old panel, but keep trays, pads and boards that are real objects, and recolour
  them to belong to the place.
- `[data-game]` needs its own `.pp-stage.pp-scenic` rule to win over a rule in `stage.css`.

Known to need fitting: Backgammon on an upright tablet and Letter Loom on a sideways one come out
a few percent smaller until `--h` is raised. Blackjack's two status plates wrap on a phone. Minesweeper's
row sits beside the board on a wide screen: copy Sudoku's block. FreeCell, Golf, Pyramid, Tri Peaks,
Memory, the poker games, Pegs, Fifteen, Lights Out and Minesweeper still scroll on a phone turned
over, as they always have; Klondike and Yacht show how to lay a table out sideways.
