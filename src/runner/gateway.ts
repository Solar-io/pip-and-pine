import { type Brush, cut, glow, line, oval, shape } from './ink';
import { deck, type View } from './land';
import type { PlaceId } from './model';
import { clamp, type Plane } from './road';
import type { Seam } from './seams';

// All drawn at an opening 600 wide and 520 high; the road's own height is zero.
const arch = 'M-300 1600V-330C-300 -450 -190 -520 0 -520C190 -520 300 -450 300 -330V1600Z';
const square = 'M-300 1600V-470L-250 -520H250L300 -470V1600Z';
const rough = 'M-300 1600L-292 900L-330 500L-296 210L-318 -40L-286 -220L-300 -350L-236 -430L-204 -500L-120 -508L-40 -546L60 -524L148 -536L216 -470L278 -404L292 -250L322 -90L290 140L324 420L296 800L300 1600Z';
const crag = 'M-1900 1600L-1700 -160L-1540 -210L-1420 -420L-1190 -470L-1070 -690L-820 -730L-700 -900L-460 -940L-330 -1090L-60 -1130L130 -1060L360 -1120L560 -930L780 -900L900 -700L1130 -660L1240 -450L1460 -390L1560 -200L1720 -140L1900 1600Z';
const town = 'M-1900 1600V-250H-1720V-420H-1500V-300H-1330V-560L-1180 -700L-1030 -560V-430H-860V-820H-600V-880H-520V-820H-440V-880H-360V-820H-280V-880H-200V-820H-120V-880H-40V-820H40V-880H120V-820H200V-880H280V-820H360V-880H440V-820H520V-880H600V-820H860V-470H1010V-620L1150 -760L1290 -620V-360H1480V-480H1700V-260H1900V1600Z';
const holed = (outer: string, inner: string) => outer + inner;

type Dress = { hole: string; wall(c: Brush, t: number): void };
const wood = '#321b22';
const dress: Record<PlaceId, Dress> = {
  // A crag with a timbered mouth.
  mine: {
    hole: square,
    wall(c, t) {
      c.fillStyle = '#5b3b40';
      c.fill(shape(holed(crag, square)), 'evenodd');
      cut(c, '#8d5a4a', 'M-1540 -210L-1420 -420L-1190 -470L-1070 -690L-820 -730L-700 -900L-460 -940L-330 -1090L-420 -760L-610 -700L-560 -480L-800 -420L-760 -130L-1040 -60L-1000 240L-1300 300ZM360 -1120L560 -930L780 -900L640 -760L700 -560L500 -500L560 -300L420 -260L380 -560L460 -720Z');
      cut(c, '#d08a55', 'M-1420 -420L-1190 -470L-1070 -690L-820 -730L-700 -900L-460 -940L-330 -1090L-60 -1130L-300 -1010L-430 -890L-640 -850L-780 -690L-1020 -640L-1140 -430L-1400 -380ZM360 -1120L560 -930L780 -900L900 -700L1130 -660L880 -650L740 -840L540 -870L370 -1040Z');
      cut(c, '#2f1d28', 'M-340 1600L-460 700L-380 300L-520 60L-420 -300L-360 -560H360L430 -330L390 -60L500 240L400 620L470 1600H300V-470L250 -520H-250L-300 -470V1600Z');
      for (const s of [-1, 1]) {
        c.save();
        c.scale(s, 1);
        cut(c, '#7a4129', 'M300 1600V-560H372V1600Z', wood, 10);
        cut(c, '#c07a43', 'M304 1600V-552H322V1600Z');
        cut(c, '#5d2f26', 'M296 -300L170 -508H236L300 -400Z', wood, 9);
        line(c, '#ffc56f', 10, 300, 20, 374, 6);
        line(c, '#ffc56f', 10, 300, 44, 374, 30);
        c.restore();
      }
      cut(c, '#8a4b2c', 'M-440 -520H440V-600L410 -612H-420L-440 -596Z', wood, 10);
      cut(c, '#d8904e', 'M-432 -606H420V-590H-432Z');
      for (const s of [-1, 1]) lamp(c, s * 336, -430, '#ffb23c');
    },
  },
  // Out of the dark: the mine's own rock, rimmed with daylight and hung with vines.
  river: {
    hole: rough,
    wall(c) {
      c.fillStyle = '#25131f';
      c.fill(shape(holed('M-1900 -1700H1900V1600H-1900Z', rough)), 'evenodd');
      c.lineWidth = 30;
      c.strokeStyle = '#7b3a35';
      c.stroke(shape(rough));
      c.lineWidth = 12;
      c.strokeStyle = '#ffe3a0';
      c.stroke(shape(rough));
      cut(c, '#43222c', 'M-1100 -900L-760 -640L-900 -300L-620 -420L-480 -760ZM560 -900L820 -560L700 -240L980 -420L1200 -800ZM-900 100L-560 -40L-640 360ZM620 60L980 160L700 420Z');
      for (let i = 0; i < 9; i++) {
        const x = -270 + i * 68;
        const long = 60 + ((i * 47) % 90);
        line(c, '#1f5a45', 9, x, -540, x + 8, -500 + long * 0.5, x - 4, -500 + long);
        cut(c, '#58a86a', `M${x - 4} ${-496 + long}q-26 -8 -30 -36q28 2 30 36q4 -30 32 -34q-4 28 -32 34Z`);
      }
    },
  },
  // The town's water gate.
  roofs: {
    hole: arch,
    wall(c) {
      c.fillStyle = '#c79f7b';
      c.fill(shape(holed(town, arch)), 'evenodd');
      cut(c, '#8e6a66', 'M-1900 1600V-250H-1860V1600ZM-1500 1600V-300H-1440V1600ZM-860 1600V-820H-780V1600ZM860 1600V-820H800V1600ZM1290 1600V-620H1240V1600ZM1480 1600V-480H1530V1600Z');
      cut(c, '#ecd0a2', 'M-780 -820H-600V-880H-520V-820H-440V-880H-360V-820H-280V-880H-200V-820H-120V-880H-40V-820H40V-880H120V-820H200V-880H280V-820H360V-880H440V-820H520V-880H600V-820H800V-786H-780Z');
      cut(c, '#b3523c', 'M-1360 -556L-1180 -730L-1000 -556ZM980 -616L1150 -790L1320 -616Z', '#54303a', 10);
      c.lineWidth = 44;
      c.strokeStyle = '#8b6460';
      c.stroke(shape(arch));
      c.lineWidth = 26;
      c.strokeStyle = '#f3dcae';
      c.stroke(shape(arch));
      cut(c, '#a9826c', 'M-700 -560h90v26h-90ZM-560 -300h100v26h-100ZM-740 -60h90v26h-90ZM520 -420h110v26h-110ZM650 -180h90v26h-90ZM470 60h100v26h-100ZM-520 180h90v26h-90Z');
      for (const s of [-1, 1]) {
        c.save();
        c.scale(s, 1);
        cut(c, '#c93a2c', 'M430 -700H560V-300L495 -350L430 -300Z', '#54303a', 9);
        cut(c, '#ffcf5e', 'M495 -620C540 -570 540 -510 495 -500C450 -510 455 -560 480 -590Z');
        c.restore();
      }
    },
  },
  // A hollow tree older than the town.
  dusk: {
    hole: rough,
    wall(c, t) {
      const trunk = 'M-900 1600L-760 700L-700 100L-640 -400L-800 -760L-1200 -960L-760 -930L-560 -760L-480 -1100L-700 -1500H700L520 -1120L600 -800L860 -900L1240 -880L820 -700L660 -420L700 120L780 720L920 1600Z';
      c.fillStyle = '#33263a';
      c.fill(shape(holed(trunk, rough)), 'evenodd');
      cut(c, '#5b3d49', 'M-640 -380L-560 -620L-440 -900L-470 -500L-400 -260L-450 60L-380 420L-520 1200L-560 500L-620 100ZM560 -700L460 -380L520 -60L430 300L520 900L600 300L560 -60L620 -380Z');
      cut(c, '#d98a5c', 'M-650 -390L-570 -640L-480 -900L-540 -600L-600 -340L-640 60ZM-700 100L-660 60L-700 620L-790 1100Z');
      c.lineWidth = 26;
      c.strokeStyle = '#1b1430';
      c.stroke(shape(rough));
      c.lineWidth = 9;
      c.strokeStyle = '#8fb8e8';
      c.stroke(shape(rough));
      cut(c, '#3f6b57', 'M-900 -930Q-760 -1060 -600 -900Q-520 -1080 -330 -960Q-200 -1120 0 -980Q200 -1130 340 -960Q540 -1080 620 -900Q780 -1040 940 -880Q860 -760 700 -800Q560 -700 420 -800Q240 -690 60 -790Q-140 -680 -300 -800Q-480 -690 -620 -800Q-800 -740 -900 -930Z');
      cut(c, '#7d9a55', 'M-880 -940Q-760 -1050 -600 -900Q-520 -1080 -330 -960Q-200 -1120 0 -980Q200 -1130 340 -960Q540 -1080 620 -900Q500 -1010 350 -900Q180 -1050 10 -920Q-180 -1040 -320 -900Q-500 -1010 -610 -850Q-740 -980 -880 -940Z');
      const blink = Math.sin(t * 0.4) > 0.96 ? 0.12 : 1;
      for (const x of [-560, -500]) oval(c, '#ffd23f', x, -180, 15, 17 * blink);
    },
  },
  // A ruined arch at the edge of the wood; sky on the far side.
  crumble: {
    hole: arch,
    wall(c) {
      const ruin = 'M-1500 1600L-1380 500L-1100 420L-1060 120L-820 60L-760 -340L-640 -360L-660 -640L-520 -690L-500 -760L-300 -740L-210 -800L-20 -770L150 -820L250 -720L420 -740L440 -560L600 -540L640 -200L780 -160L800 180L1080 260L1180 540L1420 640L1500 1600Z';
      c.fillStyle = '#4b5a78';
      c.fill(shape(holed(ruin, arch)), 'evenodd');
      cut(c, '#33415f', 'M430 -380H640V-330H430ZM440 -60H700V-10H440ZM420 200H790V250H420ZM-700 -200H-430V-150H-700ZM-800 160H-420V210H-800ZM-560 -500H-430V-450H-560Z');
      cut(c, '#8fa3c0', 'M-660 -640L-520 -690L-500 -760L-300 -740L-210 -800L-20 -770L150 -820L250 -720L420 -740L430 -690L250 -680L150 -770L-20 -720L-200 -750L-300 -690L-480 -710L-510 -640ZM-820 60L-760 -340L-700 -300L-760 100Z');
      c.lineWidth = 40;
      c.strokeStyle = '#2d3957';
      c.stroke(shape(arch));
      c.lineWidth = 22;
      c.strokeStyle = '#ffeec2';
      c.stroke(shape(arch));
      cut(c, '#5f8a63', 'M-520 -700Q-440 -610 -470 -470Q-420 -560 -390 -700ZM300 -740Q360 -650 340 -540Q400 -620 410 -730Z');
    },
  },
  // The Ember gate: red pillars, gold caps, two fires.
  gate: {
    hole: square,
    wall(c, t) {
      for (const s of [-1, 1]) {
        c.save();
        c.scale(s, 1);
        cut(c, '#9c2a26', 'M300 1600V-560H430V1600Z', '#4a1420', 12);
        cut(c, '#d8492e', 'M306 1600V-556H346V1600Z');
        cut(c, '#ffc84a', 'M286 -420H444V-380H286ZM286 -160H444V-120H286ZM286 120H444V160H286Z', '#7c3a14', 7);
        cut(c, '#7d1f24', 'M430 1600V-300H900V-250L1500 -180V1600Z', '#4a1420', 12);
        cut(c, '#ffc84a', 'M430 -300H900V-262H430ZM900 -250L1500 -180V-150L900 -216Z');
        cut(c, '#b7352b', 'M470 -210H640V1600H470ZM690 -210H860V1600H690Z');
        c.restore();
      }
      cut(c, '#b7352b', 'M-470 -520H470V-640H-470Z', '#4a1420', 12);
      cut(c, '#5a1826', 'M-640 -640Q-420 -650 0 -700Q420 -650 640 -640L700 -720Q420 -690 330 -770H-330Q-420 -690 -700 -720Z', '#33101c', 12);
      cut(c, '#ffc84a', 'M-700 -720Q-420 -690 -330 -770H330Q420 -690 700 -720L684 -696Q420 -664 320 -744H-320Q-420 -664 -684 -696Z');
      for (const s of [-1, 1]) blaze(c, s * 366, -770, 1.5, t + s);
    },
  },
  // Two great trunks and a lantern rope lead home to the bridge.
  forest: {
    hole: arch,
    wall(c) {
      for (const s of [-1, 1]) {
        c.save();
        c.scale(s, 1);
        cut(c, '#3a2430', 'M300 1600L320 200L296 -340L200 -520L60 -600L320 -600L420 -1500H760L640 -500L700 200L880 1600Z');
        cut(c, '#8a4a35', 'M316 1600L340 200L320 -340L240 -510L340 -570L440 -1400L400 -400L420 260L410 1600Z');
        cut(c, '#2f6b4c', 'M160 -640Q240 -780 420 -700Q540 -860 700 -740Q900 -860 1040 -680Q960 -560 800 -600Q660 -500 520 -590Q340 -500 160 -640Z');
        cut(c, '#8fb84f', 'M160 -640Q240 -780 420 -700Q540 -860 700 -740Q900 -860 1040 -680Q880 -780 710 -680Q540 -780 430 -650Q260 -720 160 -640Z');
        lamp(c, 250, -400, '#ff9a3c');
        c.restore();
      }
    },
  },
};

function lamp(c: Brush, x: number, y: number, ink: string) {
  glow(c, x, y, 110, ink);
  oval(c, wood, x, y, 26, 32);
  oval(c, ink, x, y + 2, 19, 25);
  oval(c, '#fff3b0', x, y + 4, 10, 18);
}
/** A bowl of fire. */
export function blaze(c: Brush, x: number, y: number, size: number, t: number) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  glow(c, 0, -34, 88, '#ffb52e');
  c.save();
  c.scale(1 + 0.05 * Math.sin(t * 2.1), 1 + 0.11 * Math.sin(t * 2.9));
  cut(c, '#f2621d', 'M0 4C-34 4 -44 -26 -26 -50Q-24 -36 -16 -34Q-20 -66 4 -90Q4 -64 18 -52Q24 -58 24 -68C44 -40 36 4 0 4Z');
  cut(c, '#ffc42e', 'M0 4C-22 4 -28 -18 -14 -36Q-12 -26 -6 -24Q-8 -46 6 -62Q6 -42 14 -34C28 -16 20 4 0 4Z');
  cut(c, '#fff6bf', 'M0 4C-12 4 -14 -10 -5 -22Q0 -32 3 -36Q4 -24 9 -18C16 -8 10 4 0 4Z');
  c.restore();
  cut(c, '#8d3b1d', 'M-36 -4H36L24 22H-24Z', '#4a1420', 5);
  cut(c, '#ffc84a', 'M-38 -8H38V0H-38Z');
  c.restore();
}

function sign(c: Brush, name: string) {
  cut(c, '#4a2228', 'M-236 -524L-222 -622H222L236 -524L222 -500H-222Z', '#2a1420', 12);
  cut(c, '#a34326', 'M-222 -528L-210 -610H210L222 -528L212 -512H-212Z');
  cut(c, '#ffc45c', 'M-210 -610H210L212 -600H-212ZM-218 -520H218L212 -512H-212Z');
  c.fillStyle = '#2f151c';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '900 46px system-ui, sans-serif';
  c.fillText(name, 0, -556, 400);
  c.fillStyle = '#fff5d2';
  c.fillText(name, 0, -560, 400);
}

/** Paint the wall with the next place inside its arch. */
export function gateway(c: Brush, p: Plane, z: number, v: View, s: Seam, inside: () => void) {
  const { hole, wall } = dress[s.to];
  const across = (v.lane * deck + 72) / 300;
  // It rises out of the haze, then stands still in the world.
  const grown = clamp((58 - z) / 9);
  c.save();
  c.translate(p.x, p.y);
  c.scale(p.k * across * grown, p.k * grown);
  c.save();
  c.clip(shape(hole));
  c.scale(1 / (p.k * across * grown || 1), 1 / (p.k * grown || 1));
  c.translate(-p.x, -p.y);
  if (grown > 0.02) inside();
  c.restore();
  c.globalAlpha = grown;
  wall(c, v.t);
  c.scale(1 / across, 1);
  c.scale(across, across);
  c.translate(0, 560 - 560 / across);
  sign(c, s.name);
  c.restore();
}
