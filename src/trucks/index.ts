/**
 * Shared truck-driving core. Pure (no DOM), deterministic, state is plain JSON.
 * Units: metres, seconds, radians; x right, y down, so positive steer turns right.
 *
 *   const track = makeTrack({ points, width, patches?, ramps?, pickups?, obstacles? });
 *   const race = createRace(track, [{ upgrades }, { skill: 0.8 }], laps, { gravity, tricks });
 *   each tick (fixed STEP = 1/60):
 *     step(track, race, race.trucks.map((t, i) => (t.ai ? aiInput(track, race, i, 0) : playerInput)));
 *   then read race.trucks, race.events (this tick only), race.finished, standings(race), lapOf().
 *
 * Save/resume: JSON.stringify(race); keep the track definition with the game.
 * Input { steer -1..1, gas, brake, nitro }. Brake also reverses. Drift: at speed, hold gas,
 * steer and tap brake; straighten after 0.4 s or more of slide for a boost.
 * Air (rules.tricks): brake flips, steer spins; hands off settles to the nearest whole turn.
 * A clean flip or spin refills nitro; landing crooked or half-turned is a crash.
 * Stadium game: try gravity 14 with ramps about 8 long and 3 high.
 * Progress is credited only along the loop in order, so crossings give no shortcut.
 * truck.wrong = seconds going backwards. resetTruck() rescues a lost player.
 * Renderers: z is height, pitch the flip angle, squash the suspension (-1..1).
 */
export * from './track';
export * from './sim';
export { aiInput } from './ai';
