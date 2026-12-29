# Mobile play

On phones and tablets a game owns the whole screen from its start cover on, in play and paused.

- `src/handheld.ts` is the one place that decides who gets this layout: a touch screen whose main pointer is a finger, at any size and either way up. iPad Safari calls itself a Mac, so never look at the browser's name. A touch laptop's main pointer is its trackpad, so it keeps the framed table.
- Tablets run the phone styles; `src/tablet.css` changes sizes only, from 600 px in both directions. Put a tablet fix there and it cannot move a phone or a desktop. Check with `tabletPlay` in `scripts/tablet-smoke.mjs`.
- `bindTouch(surface, canvas, cart, controls)` listens on the whole cabinet, so a gesture may begin on the scenery. Distances are measured against the canvas. The first finger steers; any other finger acts. On swipe games the newest finger leads.
- Each arcade game has a `coach` line for its start cover and a longer `hint` in `src/touch.ts`. Name gestures there, never buttons.
- Only actions without a clear gesture are drawn, as large areas in `src/thumbs.css`: Overdrive and Pulse (Star Patrol), Drift, Boost and Item (Pine Rally), Boost (Coil Creek). All other pad buttons are transparent. They stay in the accessibility tree and appear when a keyboard reaches them.
- `Cabinet.surround` paints the world around a framed field, in field units, on a second canvas behind it. It must read the state, never change it, and give the same picture for the same state. Return a `key` while the picture is still.
- Worlds that fill the screen (Pine Rally, Coil Creek, Ember Dash) receive a `Bleed` and run on behind the notch and home bar. Keep instruments and the camera inside the clear part.
- The field keeps its place: a hint that wraps to a different number of lines moves it, so check 320 to 440 px widths after changing one.
- `src/tint.ts` matches the browser bars to the edges of the picture and restores them when the game closes.
- Pause, the start cover and turning the phone keep the same picture. `arc-live` means the cabinet is laid out for the whole screen; `data-running` says whether it is playing. The shelf toolbar floats over a still picture and counts as one more inset: `shelfFoot` measures it, and the style sheets add it to `--safe-top`. Place anything new below `--safe-top`.
- A still picture has no next frame, so `phonePlay` repaints it after a change of size.
- No tower-defense screen scrolls in play or on Pause. Pinewatch's campaign map shrinks its prints to fit, down to 360 × 550; only a 320 px phone held upright still scrolls it.
- `scripts/phone-pause-smoke.mjs` checks all of this in a real browser, for every arcade and tower-defense game in both orientations.
