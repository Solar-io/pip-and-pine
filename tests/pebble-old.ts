// The Pebble Dash the shelf offered before the rebuild, for the tests that still exercise it.
import { familiar } from '../src/familiar';
import { originalRelays } from '../src/relays';
import { dashV2 } from '../src/relays/dash-v2';
import { raceBeats, raceView } from '../src/relays/race-view';

export const oldPebble = familiar({ ...dashV2, render: raceView, cpuBeats: raceBeats }, originalRelays[0]);
