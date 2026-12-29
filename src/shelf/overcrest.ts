import { at, cut, glint, gold, line, paper } from './ink';
import { bird, coal, cream, dot, grove, repeat, title } from './print';

const tangerine = '#f0642c', burnt = '#b83f22', apricot = '#ffb066', teal = '#2fb8a4', sea = '#2a8088', far = '#2c6a70', near = '#17474d', tar = '#2c4249', chrome = '#e9e2c4';
const inked = (ink: string, d: string, w = 5) => `<path fill="${ink}" stroke="${coal}" stroke-width="${w}" stroke-linejoin="round" d="${d}"/>`;

// Evening over the pass, with the harbor road running up to its crest.
function pass() {
  return (
    paper('#a93a28') + repeat(12, (i) => at(150, 214, i * 15 - 82, 1, cut('#c04e2d', 'M-13-116L-34-330H34L13-116Z'))) + dot(150, 214, 116, '#d9682f') + dot(150, 214, 96, '#f0923a') + dot(150, 214, 75, '#ffc45e') +
    cut(far, 'M-4 262L34 202 54 226 84 172 112 214 132 196 158 240 186 206 214 232 248 184 304 256V330H-4Z') +
    cut('#3f8a88', 'M84 172L112 214 132 196 158 240 150 262 128 236 104 246 96 214ZM34 202L54 226 60 250 40 236ZM248 184L304 256V280L262 240 252 214ZM186 206L214 232 206 254Z') +
    cut(cream, 'M84 172L99 195 92 200 86 192 79 203 70 197ZM248 184L262 202 254 206 248 200 240 208 233 203ZM34 202L43 213 36 216 27 213Z') +
    cut(sea, 'M-4 262H304V330H-4Z') + line('#7cc4b8', 3, 'M176 274H214M226 282H262M250 270H284M190 288H208') +
    // The light on the point.
    cut(near, 'M214 300Q240 268 304 276V330H200Z') + inked(cream, 'M262 232H276L281 280H257Z', 4) + cut(tangerine, 'M261 246H277L278.5 258H259.500Z') + cut(tangerine, 'M258.5 268H279.500L281 279H257Z') + inked(tangerine, 'M259 232L269 218 279 232Z', 4) + dot(269, 229, 2.4, cream) +
    grove(-10, 312, [58, 76, 62, 48, 40, 30], near, 15) + bird(212, 118, 0.7, coal) + bird(238, 134, 0.5, coal)
  );
}
function crest() {
  return (
    cut(coal, 'M-6 392V326Q74 258 172 262 254 266 306 304V392Z') + cut(tar, 'M-6 392V333Q76 265 172 269 252 273 306 311V392Z') +
    // Kerb, centre line, and the marks of everyone who came before.
    repeat(9, (i) => {
      const t = (k: number) => { const u = k / 9, a = (1 - u) ** 2, b = 2 * u * (1 - u), c = u * u; return [a * -6 + b * 118 + c * 306, a * 331 + b * 226 + c * 309]; };
      const [x0, y0] = t(i), [x1, y1] = t(i + 1);
      return line(i % 2 ? cream : tangerine, 8, `M${x0.toFixed(1)} ${y0.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}`);
    }) +
    cut(gold, 'M20 392L52 338 64 332 40 392ZM74 326L100 310 112 309 90 326ZM126 303L156 299 164 302 136 308Z') +
    line('#1f3238', 6, 'M96 392Q128 336 198 318M136 392Q162 350 224 330') +
    `<ellipse cx="172" cy="326" rx="86" ry="11" fill="${coal}" opacity=".55"/>`
  );
}
const wheel = (x: number, y: number) =>
  dot(x, y, 24.5, coal) + dot(x, y, 15, chrome) + dot(x, y, 12, '#5b6f73') + repeat(5, (i) => at(x, y, i * 72 + 12, 1, cut(chrome, 'M-2.8 0L-2-13H2L2.8 0Z'))) + dot(x, y, 3.8, tangerine);

// The Sparrow, off the top and still climbing.
function sparrow() {
  return (
    // Nitro.
    inked(teal, 'M-96 2C-116-10-126-2-142-10-136 0-152 4-170 4-150 10-152 18-140 20-126 16-116 24-96 12Z', 4.5) + cut('#c9f3e4', 'M-98 5C-112 0-118 4-130 1-124 7-132 9-140 9-126 13-114 14-98 10Z') +
    inked(tangerine, 'M-99 8C-105-4-103-15-96-20L-68-27C-54-45-38-55-15-57 15-59 32-48 50-28 70-27 88-22 97-14 105-7 105 3 102 11L87 15A27 27 0 0 0 33 15H-35A27 27 0 0 0-89 15Z', 6) +
    // Light along the shoulder, shade under the doors.
    cut(apricot, 'M-94-17L-66-23.500C-20-27 20-26 48-24 68-23 84-19 93-12 60-19 0-20-94-13Z') + cut(burnt, 'M-99 3C-60 7 60 8 103 5L101 10 87 13.500A27 27 0 0 0 82 0H38A27 27 0 0 0 33 13H-35A27 27 0 0 0-40 0H-84A27 27 0 0 0-89 13L-97 7Z') +
    cut(cream, 'M-101-7L104-2.500V2L-101-1Z') +
    inked('#1d4a52', 'M-54-28C-42-42-32-49-14-50L-12-28Z', 4) + inked('#1d4a52', 'M-5-50C14-51 24-44 38-28H-5Z', 4) + cut('#8fd0c6', 'M-44-31L-30-44-23-47-36-31ZM8-31L16-46 23-42 16-31Z') +
    line(coal, 3, 'M-8-27V8M-20-13H-12') +
    inked(chrome, 'M98 4L108 5V12L94 14Z', 4) + inked(chrome, 'M-106 4L-94 5V13L-106 11Z', 4) + dot(93, -8, 8, coal) + dot(93, -8, 5.4, '#fff3b0') + inked('#c5271d', 'M-101-15H-93V-7H-102Z', 3.5) +
    cut(coal, 'M-99-27L-72-31-71-27-97-22Z') +
    wheel(-62, 17) + wheel(60, 17)
  );
}
export function overcrest() {
  return (
    pass() + crest() +
    // Dust where the wheels let go.
    dot(64, 292, 13, '#e8b184') + dot(46, 300, 10, '#e8b184') + dot(82, 298, 9, '#f6d0a4') + dot(30, 308, 6, '#f6d0a4') +
    at(166, 214, -15, 1.06, sparrow()) + glint(263, 176, 9) +
    title('OVERCREST', cream)
  );
}
