# Switchback Post: rules

- **Board:** 64 squares, 8 x 8, numbered in switchbacks from 1 (bottom left, left to right) to 64 (the Summit Post Office, top left). Rows 1-2 meadow, 3-4 pine forest, 5-6 rock, 7-8 snow.
- **Players:** solo vs 1-3 rivals, or 2-4 together. Each picks an animal courier: fox, hare, badger, goat, owl, marmot. Each player has **3** couriers of that animal and colour. Seat 0 starts. Rivals: Marlowe, Piper, Finch.
- **Start:** one courier of each player stands on square 1; two wait in the depot (off the board).
- **Turn:** draw one card (face up, everyone sees it) and make one move with it. If a move is legal you must take one; if none is, the turn passes.
- **Ladders and chutes:** a move that *ends* on a ladder foot climbs it; one that ends on a chute top slides down. A swap or Return to Sender landing does not ride (those squares are already empty of riders).
- **Bump:** end (after any ride) on a rival and they go back to their depot. No courier may end on a friend; such a move is not legal.
- **Safe stretch:** squares 59-63 and the summit: nobody is bumped, swapped or returned there, and any number may share. A move past 64 stops at the summit (no exact count). Couriers at the summit are finished.
- **Win:** first to get all 3 couriers to the summit.

| Card | Count | Effect |
|---|---|---|
| 1 | 6 | Send a courier out to square 1, or move 1 |
| 2 | 4 | Send a courier out to square 1, or move 2. Then draw again |
| 3 | 5 | Move 3 |
| 4 | 7 | Move **back** 4 (not below square 1) |
| 5 | 4 | Move 5 |
| 7 | 3 | Move 7, or split 7 between two couriers |
| 8 | 2 | Move 8 |
| 10 | 3 | Move 10, or back 1 |
| 11 | 3 | Move 11, or swap one of your couriers with a rival on the trail |
| 12 | 2 | Move 12 |
| Return to Sender | 2 | Take a courier from your depot, put it where a rival stands, and send the rival home. With no courier waiting or no rival in reach, move 4 |

41 cards, shuffled, reshuffled when spent. Sending out onto a rival at square 1 bumps them. A 2 draws again even if it could not be played. A move that would not change a courier's square (back from square 1) is not offered.

Ladders (foot > top): 4>14, 11>19, 21>30, 29>39, 41>50.
Chutes (top > bottom): 18>2, 27>7, 35>15, 44>22, 48>26, 56>24.
These and the card counts were tuned by `scripts/post-balance.ts`. No ladder or chute end may be shared or sit on 1 or 59-64.

**Levels:** Easy (`relaxed`, default): picks among decent moves, rarely swaps or returns on purpose. Tough (`sharp`): takes bumps, avoids chutes and threats. Tough must clearly beat Easy in simulation.
**Targets:** a 2-4 player solo match at Slow speed lasts 10-20 minutes; no stalls.
**Measured** (`scripts/post-balance.ts`, 4000 Easy matches per row; 4 s per draw at Slow, human and computer): median 8 minutes with 2 players (10th-90th percentile 5-11), 13 with 3 (9-18), 19 with 4 (12-27); no stalls. Two players run short of the target and four can run long: bumps grow with the number of players. One Tough seat among Easy seats wins 81% of 2-player, 63% of 3-player and 53% of 4-player matches.
