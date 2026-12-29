// A summer cove above a walnut table. Original linocut scenery; constant markup only.
import { place, ridge } from '../big-table';
import { bird, dot, grove, repeat } from '../shelf/print';

const day = { sky: '#a5dbe0', high: '#7cc3d2', cloud: '#fff3d8', far: '#7fa7b3', snow: '#fdf4e0', hill: '#5f9f7a', wood: '#2f7a5c', ink: '#1b5346', sea: '#2f93a6', deep: '#237b92', sand: '#f6d694' };
const boat = (x: number, y: number, k: number, sail: string) => `<g transform="translate(${x} ${y}) scale(${k})">
  <path fill="#fff6e0" d="M-3-112Q30-76 38-24L-3-18Z"/><path fill="${sail}" d="M-9-94Q-34-60-40-24L-9-18Z"/><path fill="#f0d6a5" d="M4-86q18 26 24 56l-10 2Q14-60 4-86Z"/>
  <path fill="#4b2a1a" d="M-9-118h5v112h-5ZM-52-10H52Q44 16 24 18H-28Q-46 14-52-10Z"/><path fill="#d8572f" d="M-50-3H49l-4 7H-46Z"/><path fill="#d8efe9" d="M-66 20q34-8 66 0t72-1l-14 8H-54Z"/></g>`;
const land = `<rect width="1600" height="500" fill="${day.high}"/>
  <path fill="${day.sky}" d="M0 132q230-38 470-6t430-12 380 14 320-16v390H0Z"/>
  ${dot(352, 150, 74, '#fff0bd')}${dot(352, 150, 54, '#ffd873')}
  <path fill="${day.cloud}" d="M560 176q8-34 48-30 18-40 66-24 44-26 74 14 44-4 52 32 24 6 26 20H532q4-12 28-12Zm560-74q8-24 36-22 18-30 54-16 32-16 52 12 32 0 38 24 18 4 20 14h-224q4-10 24-12ZM54 246q6-20 30-18 14-24 44-12 26-12 42 10 24 0 30 20l18 10H38Z"/>
  <path fill="#d5e6d8" d="M546 184h272l8 4H532Zm566-76h206l4 6h-224Z"/>
  ${bird(478, 214, .8, day.ink)}${bird(520, 196, .55, day.ink)}${bird(1034, 178, .7, day.ink)}
  ${ridge([0, 360, 110, 276, 188, 330, 302, 238, 412, 332, 520, 300, 640, 366, 1010, 372, 1100, 300, 1180, 344, 1296, 232, 1404, 326, 1488, 280, 1600, 344], 420, day.far, day.snow, 292)}
  <path fill="${day.hill}" d="M0 372q150-46 290-22t330 48v62H0Zm1600-10q-170-44-320-10t-330 48v60h650Z"/>
  ${grove(8, 398, [40, 56, 36, 62, 46, 54, 34, 48, 40, 30, 42, 28], day.wood, 25)}${grove(1258, 394, [28, 42, 34, 52, 40, 58, 46, 62, 50, 56, 44, 52, 40], day.wood, 26)}
  <path fill="${day.sea}" d="M0 398h1600v102H0Z"/><path fill="${day.deep}" d="M0 446q220-14 420 0t420-2 400 4 360-4v56H0Z"/>
  ${repeat(26, i => `<path fill="#c4ebe6" opacity=".75" d="m${(i * 263) % 1580} ${412 + (i * 29) % 78} ${40 + (i % 5) * 14}-2-${26 + (i % 3) * 8} 5Z"/>`)}
  ${boat(742, 436, .92, '#e8633a')}${boat(1016, 414, .46, '#f2b341')}
  <path fill="${day.sand}" d="M0 432q150-6 270 26 90 26 190 30l40 12H0Zm1600-8q-150 0-260 34-90 26-190 30l-40 12h490Z"/>
  <path fill="#fff3d8" d="M0 424q150-6 272 24 92 26 196 30l-10 7q-100-6-190-30Q150 426 0 432Zm1600-8q-152 0-262 32-90 26-190 30l10 7q100-6 184-30 110-32 258-32Z"/>
  ${grove(-14, 494, [150, 110, 168, 126, 146, 96, 118, 78], day.ink, 40)}${grove(1320, 494, [84, 122, 100, 152, 118, 172, 132, 160], day.ink, 41)}`;
const compass = `<svg viewBox="-100 -100 200 200" fill="currentColor"><path d="M0-94 14-14 94 0 14 14 0 94-14 14-94 0-14-14Z"/><path d="M52-52 24-10 10-24ZM52 52 10 24 24 10ZM-52 52-24 10-10 24ZM-52-52-10-24-24-10Z"/><path fill="none" stroke="currentColor" stroke-width="3" d="M0-66A66 66 0 0 1 0 66 66 66 0 0 1 0-66"/></svg>`;
export const coveScene = () => place('dominoes', land, compass);
