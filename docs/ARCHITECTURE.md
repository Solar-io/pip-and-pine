# Pip & Pine architecture

A static, device-only game shelf in Bun + TypeScript with no runtime dependencies. There is no
application server: the site is six files, and games, opponents and saves all live in the browser.

```mermaid
flowchart LR
  subgraph Build
    S[src/ + art/] --> B[scripts/build.ts]
    R[report client<br>+ public key settings] -. "--reports only" .-> B
    B --> O[index.html, sw.js,<br>manifest, two icons,<br>link preview image]
  end
  O -- "upload" --> W[pip-n-pine.com<br>static files behind Cloudflare]
  subgraph Browser
    P[index.html: shelf + games]
    L[(localStorage)]
    C[(service worker cache)]
    Q[(IndexedDB report outbox)]
    P <--> L
    P --- Q
  end
  W --> P
  W --> C
  P <-- "Export / Import backup" --> F[JSON file the player keeps]
  Q -- "encrypted report, official site only" --> I[report intake service]
  P -- "anonymous count and time played: POST /count and /t, official site only" --> W
```

## Pieces

| Where | What |
|---|---|
| `src/main.ts` | The shell: shelf, dialogs, saving, recovery, Settings, About, reporting |
| `src/contract.ts` | The `Game` interface every title implements (`initial`, `move`, `valid`, `cpu`, `render` or `mountSession`) |
| `src/catalog.ts`, `src/shelf.ts`, `src/sections.ts` | Which games exist and how the shelf shows them |
| `src/scenery/` | The full-screen place around a card, board, puzzle, dice or word table, by game id: `frame.ts` mounts it beside the game, `scenery.css` lays it out. [SCENERY.md](../SCENERY.md) |
| `src/shots.ts` | What towers fire in Pinewatch and Quarry Keep. The rules hit at once; this only draws the arrow or shell on its way and its target as it was until the shot lands. Never saved |
| `src/stage.css` | Sizes a table to the screen: every one on a tablet, those with a scene on a desktop too |
| `src/library.ts` | The save format `pip-and-pine/1`: one slot per game per mode, validated on load |
| `src/backup.ts` | Backup reminder (14 days) and the copy kept before an update |
| `src/about.ts` | Disclaimer, privacy and security contact |
| `src/usage.ts` | Anonymous play counts |
| `src/played.ts` | Time played: active time per game, queued and sent under a daily random number |
| `scripts/usage.ts` | Reads the server's count log and prints people and plays |
| `src/reports.ts` | A stub. `--reports` swaps in the shared reporter at build time |
| `src/sw.js` | Offline cache; its name is a hash of the built files |
| `scripts/build.ts` | Bundles everything, art and word lists included, into one HTML file |

## Builds

- `bun run build` writes `dist/`. It reads no settings and cannot send anything.
- `scripts/build.ts --reports` writes `.scratch/official/`. The upload settings are inside the
  page, so the intake treats them as public-facing: reports are sealed to our public key, and the
  signing key only filters casual abuse.
- The official page uploads only when its own directory address equals `https://pip-n-pine.com/`.
  A copy opened anywhere else, including from a file, offers "Copy report text".

## Play counts

The official page sends `navigator.sendBeacon` POSTs to `/count`: `event=open` with `new`, `day`,
`week` and `month` set to 1 when this is the device's first visit ever or in that period, and
`event=play&game=<id>` when a game is opened from the shelf (New game and Play again do not count
again). These counts carry no visitor ID and no cookie. The last-visit date (`pip-and-pine:seen:1`) stays on
the device and is not part of a backup. Counts are not queued or retried. Only the Settings switch turns
counting off: Do Not Track and Global Privacy Control browsers are counted, since nothing here
follows anyone from one day to the next.

The web server answers 204 and logs only those requests, with addresses, ports and headers removed.
The server configuration lives outside this repository. To read the numbers:

```sh
ssh <server> 'sudo sh -c "zcat -f /var/log/caddy/pip-count*"' | bun scripts/usage.ts
```

The numbers are estimates: a cleared browser counts as a new device, each browser or Home Screen
app counts separately, and anyone can send a request by hand. Days are those of the machine running
the report.

### Time played

`POST /t?d=<16 random hex>&e=<game>.<startUnix>.<activeSeconds>[,...]`, answered 204, at most 20
items a call. `game` is a catalog id, or `shelf` for the menu. There are no other fields. An item
may be sent again with more seconds; the server keeps the largest.

- `d` is made anew each local day. No name, account or cookie goes with it.
- Time counts only while the page is visible and a pointer, key or touch happened in the last 120
  seconds. A change of game, a longer gap or local midnight starts a new item.
- `pip-and-pine:played:1` holds the day's number and up to 200 unsent items, each with the number of
  its own day. It is not part of a backup. An item leaves only after a 204 (`fetch` with
  `keepalive`; `sendBeacon` cannot say what arrived), so offline play goes out after reconnecting or
  at the next launch.
- Nothing is sent unless the official build is on `pip-n-pine.com` and `navigator.webdriver` is
  false. The Settings switch turns it off and clears the number and the queue.

The server side lives outside this repository, and `scripts/usage.ts` reads only `/count`.

## Data

- `pip-and-pine:library:1` is the library. A damaged slot is skipped at startup and the original is
  kept; an import is all or nothing.
- `pip-and-pine:before-update:1` holds the library as the previous version left it (one copy).
- Settings (sound, pace, seats, Auto waves) are separate keys and are not part of a backup.
- What a game keeps across New game lives in its own slot, carried over by `restart`, so a backup
  needs nothing extra. Tall Water keeps its trophy wall and the easing of its goals that way.
- A save from an older build must still load. Tall Water's `valid` takes the shape from before the
  trophy wall as well as today's, and `refit` brings it up to date when the game opens. Real saves
  written by the older build are in `tests/angler-old-saves.json`; never regenerate them.
  The other `tests/*old-saves*`, `tests/*-saves-*` and `tests/fixtures/` files are the same for
  their games.
- Where the depth passes added to a save: Summit Stack keeps the way being played (`way`) with the
  other runs parked beside it, and the shelf best stays the climb's score; Coil Creek carries beaten
  kings and the chosen skin from game to game; Brook Hop marks its route with `course`, and an older
  route keeps its own rules; Tansy's Trail treats the bag and visitor fields as optional.
- Pearl Rush saves a checkpoint by number. A checkpoint added later takes the number after the old
  last one (`savedPost` and `worldPost` in `src/side/rush/level.ts`), so saved numbers keep their places.
- Saves belong to one browser on one origin. A Home Screen app on iPhone or iPad has its own.

## Rustwood: two players and the ride

`src/side/gun/`. The rules are a deterministic 60 Hz world with no DOM, so tests play them.

- A second ranger is `World.mate`, with its pad in `GunPad.mate`. With no mate every rule runs
  as it did for one; `tests/side-gun-old.test.ts` holds a trace recorded before two players existed.
- The save stays in the solo slot. `run.friend` (the second gun) is present only with two players,
  so a one-player save is unchanged. A screen too small for two plays such a run with one.
- A stage with `ride` moves every ranger forward at that speed until the arena. Rubble and beams
  are fixed boxes in the parsed map.
- Stages are only ever appended: `cleared` in a save is a prefix of the stage list.

## The status bar in a Home Screen app

iOS and iPadOS blur the top of an installed web app unless a fixed, full-width, solid-coloured box
over 10px tall sits there. `.pp-edge` in `src/mobile.css` is that box: it paints nothing, takes no
space and exists only in standalone mode on iOS. Its colour becomes the status bar's colour, so a
new full-screen game should add its own rule there. Only an installed app shows the difference.

## Releases and updates

An open page keeps running the old version. The new service worker caches the new files and takes
over, and the next load shows them.

## Release checks by hand

1. On the site: About shows the terms and `security@pip-n-pine.com`; Bug or idea on the games page opens the form.
2. On an iPhone and an iPad: add to Home Screen, play, go offline, reopen. The titles and buttons under the
   status bar are sharp, upright and sideways.
3. Export a backup, Start fresh, import it: the games return.
