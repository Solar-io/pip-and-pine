// Five places, point to point, each roughly a minute and a half of road.
import type { PlaceId, Section, Track } from './contract';

const D = Math.PI / 180;
const S = (length: number, turn = 0, rise = 0, more: Partial<Section> = {}): Section => ({ length, turn: turn * D, rise, ...more });
const sum = (sections: Section[]) => sections.reduce((n, p) => n + p.length, 0);
const build = (t: Omit<Track, 'length'>): Track => ({ ...t, length: sum(t.sections) });

export const TRACKS: Record<PlaceId, Track> = {
  // A bright seaside town: promenade, lighthouse headland, a swing bridge.
  harbor: build({
    id: 'harbor', name: 'Saltwind Harbor', traffic: 10,
    sections: [
      S(260), S(200, 60), S(160), S(240, -90, 8), S(200, 0, -8), S(220, 45, 0, { kind: 'bridge' }), S(180, 0, 0, { kind: 'bridge' }),
      S(260, 110, 10), S(150, 0, -6), S(230, -70), S(240, -40, 6), S(200, 95, -10), S(260), S(220, -80), S(300, 20), S(180, 75), S(320),
    ],
    ramps: [{ s: 540, x: 0, width: 7, kind: 'jump', side: 1 }, { s: 1500, x: 4, width: 4, kind: 'roll', side: 1 }, { s: 2660, x: -4, width: 4, kind: 'roll', side: -1 }, { s: 3280, x: 0, width: 8, kind: 'jump', side: 1 }],
    shortcuts: [{ from: 840, to: 1090, side: 1, gain: 1.16, name: 'Fish market' }, { from: 2300, to: 2580, side: -1, gain: 1.15, name: 'Boardwalk' }],
    bottles: [{ s: 340, x: -4 }, { s: 720, x: 3 }, { s: 1180, x: 0 }, { s: 1900, x: -5 }, { s: 2100, x: 5 }, { s: 2860, x: 0 }],
  }),
  // Red desert: mesas, a canyon tunnel, big crests.
  mesa: build({
    id: 'mesa', name: 'Redstone Mesa', traffic: 12,
    sections: [
      S(300), S(260, -75, 18), S(200, 0, -22), S(220, 100), S(160), S(260, -130, 12), S(240, 0, 0, { kind: 'tunnel', width: 14 }), S(220, 55, -8, { kind: 'tunnel', width: 14 }),
      S(300, 0, 20), S(240, 85, -26), S(220, -60), S(260, -95, 10), S(200, 0, -4, { kind: 'bridge', width: 14 }), S(240, 120), S(200, -45), S(380, 0, 6),
    ],
    ramps: [{ s: 520, x: 0, width: 8, kind: 'jump', side: 1 }, { s: 1300, x: -4, width: 4, kind: 'roll', side: -1 }, { s: 2180, x: 0, width: 8, kind: 'jump', side: 1 }, { s: 3420, x: 4, width: 4, kind: 'roll', side: 1 }],
    shortcuts: [{ from: 960, to: 1240, side: -1, gain: 1.17, name: 'Old mine road' }, { from: 2820, to: 3120, side: 1, gain: 1.16, name: 'Dry wash' }],
    bottles: [{ s: 280, x: 4 }, { s: 820, x: -3 }, { s: 1700, x: 0 }, { s: 2040, x: 3 }, { s: 2600, x: -5 }, { s: 3600, x: 0 }],
  }),
  // A night city of lanterns and neon: square corners, overpasses, heavy traffic.
  lantern: build({
    id: 'lantern', name: 'Lantern City', traffic: 22,
    sections: [
      S(240), S(160, 90), S(220), S(160, -90), S(260, 0, 10), S(200, 0, -10, { kind: 'bridge' }), S(160, -90), S(180), S(160, 90), S(300, 0, 0, { kind: 'tunnel' }),
      S(200, 70), S(220, -110), S(240), S(180, 90), S(260, -30, 12, { kind: 'bridge' }), S(200, -80, -12), S(160, 90), S(340),
    ],
    ramps: [{ s: 700, x: 4, width: 4, kind: 'roll', side: 1 }, { s: 1180, x: 0, width: 7, kind: 'jump', side: 1 }, { s: 2420, x: -4, width: 4, kind: 'roll', side: -1 }, { s: 3060, x: 0, width: 8, kind: 'jump', side: 1 }],
    shortcuts: [{ from: 440, to: 660, side: -1, gain: 1.18, name: 'Noodle alley' }, { from: 2080, to: 2340, side: 1, gain: 1.15, name: 'Rail yard' }],
    bottles: [{ s: 220, x: 0 }, { s: 900, x: -4 }, { s: 1500, x: 4 }, { s: 1980, x: 0 }, { s: 2700, x: -3 }, { s: 3400, x: 3 }],
  }),
  // Snow and blue ice: hairpins down a mountain, frozen lake, ice caves.
  glacier: build({
    id: 'glacier', name: 'Frostbell Pass', traffic: 10,
    sections: [
      S(260, 0, 10), S(280, 140, -14), S(180, 0, -10), S(280, -150, -14), S(200, 0, -8), S(260, 100, -10), S(220, 0, 0, { kind: 'bridge', width: 13 }), S(240, -65, -12),
      S(300, 0, 0, { kind: 'tunnel' }), S(240, 130, -10), S(200, -50), S(280, -120, -12), S(360, 0, -6), S(220, 80), S(200, -70), S(320),
    ],
    ramps: [{ s: 620, x: 0, width: 8, kind: 'jump', side: 1 }, { s: 1700, x: 3, width: 4, kind: 'roll', side: 1 }, { s: 2980, x: -4, width: 4, kind: 'roll', side: -1 }, { s: 3360, x: 0, width: 8, kind: 'jump', side: 1 }],
    shortcuts: [{ from: 1080, to: 1360, side: 1, gain: 1.17, name: 'Goat track' }, { from: 3180, to: 3500, side: -1, gain: 1.15, name: 'Frozen lake' }],
    bottles: [{ s: 400, x: 3 }, { s: 940, x: 0 }, { s: 1520, x: -4 }, { s: 2200, x: 4 }, { s: 2760, x: 0 }, { s: 3820, x: -3 }],
  }),
  // A volcano island: jungle, black rock, lava bridges.
  ember: build({
    id: 'ember', name: 'Cinder Isle', traffic: 16,
    sections: [
      S(280), S(220, -100, 14), S(180, 70), S(240, 0, 16), S(260, 120, 8), S(220, 0, 0, { kind: 'bridge', width: 13 }), S(200, -135), S(240, 40, -14), S(260, 0, -12, { kind: 'tunnel', width: 14 }),
      S(220, -90), S(200, 115), S(300, 0, 10, { kind: 'bridge' }), S(240, -120, -8), S(180, 60), S(260, 90, -14), S(200, -100), S(400),
    ],
    ramps: [{ s: 500, x: -4, width: 4, kind: 'roll', side: -1 }, { s: 1240, x: 0, width: 8, kind: 'jump', side: 1 }, { s: 2540, x: 0, width: 8, kind: 'jump', side: 1 }, { s: 3500, x: 4, width: 4, kind: 'roll', side: 1 }],
    shortcuts: [{ from: 720, to: 980, side: 1, gain: 1.17, name: 'Temple steps' }, { from: 2900, to: 3200, side: -1, gain: 1.18, name: 'Lava tube' }],
    bottles: [{ s: 360, x: 0 }, { s: 1100, x: 4 }, { s: 1480, x: -3 }, { s: 2300, x: 0 }, { s: 2760, x: 5 }, { s: 3780, x: -4 }],
  }),
};
export const PLACES = Object.keys(TRACKS) as PlaceId[];
