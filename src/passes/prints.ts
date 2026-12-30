// Small, original two-plane landscape prints for the campaign trail. Only closed
// illustration data enters SVG markup; saves and forecast text never do.
const inks = [
  ['#ffd688', '#fff0bc', '#c47a42', '#647f65', '#356955', '#143f36'],
  ['#b8e2d7', '#fff3bd', '#729e8a', '#3c877e', '#265e5c', '#103d40'],
  ['#ffbe72', '#ffe69a', '#df7740', '#b05234', '#853b2f', '#492c2a'],
  ['#c9e5ea', '#fff8de', '#81aeb4', '#678e9c', '#396978', '#193e4a'],
  ['#f69663', '#ffdc85', '#b35639', '#924038', '#643434', '#362a30'],
];
const features = [
  // Timber lookout
  '<path d="M87 129 95 66h28l9 63ZM87 62h44v18H87Z"/><path fill="#f7af4d" d="M92 66h8v9h-8zm13 0h8v9h-8zm13 0h8v9h-8zM102 117v-17q7-13 14 0v17Z"/><path d="m78 64 31-29 31 29ZM108 44V16h3v29Z"/><path fill="#c94a24" d="M111 17h25l-7 5 9 6h-27Z"/>',
  // Ferry, moorings and ripples
  '<path d="M50 110h92l-15 12H64Zm45 2V42h3v70Z"/><path d="M90 52 57 106h33Zm13 7 28 43h-28Z" fill="#fff0b2"/><path d="M98 44h21l-9 7H98Z" fill="#e25c32"/><path d="M0 129h50v-20h6v20h8v7H0Zm165-12h6v18h29v7h-35Z"/><path d="M73 128h56m-39 7h45m-53 5h30" stroke="#fff1bb" stroke-width="2"/>',
  // Quarry derrick and ore bucket
  '<path fill="none" stroke="currentColor" stroke-width="5" d="M48 128 67 55l24 73M57 93h23L53 114h34L63 80l11-9M29 58h118L69 33Z"/><path d="M65 63V25h5v38Zm67-6v36h-3V57Zm-14 33h25l-4 15h-17ZM23 61h27v13H23Z"/><path d="M0 95h41v12h20v20h22v29H0Zm200 5h-25v9h-18v18h-45v21h88Z"/>',
  // Snowed-in lodge
  '<path d="M48 121V87l32-32 30 16h28l21 27v23Z"/><path d="M41 91 80 49l22 17h18V48h10v18h12l22 27h-50L80 62 48 96Z" fill="#fff8de"/><path d="M61 101h11v13H61zm25 0h10v13H86zm29 1h9v10h-9zm16 0h9v10h-9z" fill="#ffbc51"/><path d="M124 45q-13-7 2-13t15-12q7 10-7 15t-10 10" fill="#fff8de"/>',
  // Last beacon
  '<path d="M66 128 86 66h29l20 62ZM78 70l-9-15h62l-9 15Zm-39 47 9-32h12l5 32Zm99 0 5-32h12l9 32ZM36 78h32l-6 8H44Zm101 0h26l-5 8h-16Z"/><path fill="#ffcf5c" d="M85 54Q75 40 96 15q-1 17 8 19l7-12q15 23 3 32ZM45 76q-1-9 8-17l6 17Zm98 0 6-19 8 19ZM95 114V88q5-10 10 0v26Z"/><path fill="#fff6c8" d="m94 54 5-16 7 16Z"/>',
];
export function print(i: number) {
  const [sky, sun, peak, rock, wood, ink] = inks[i];
  function trees(n: number, y: number, shade: string, scale: number) {
    return Array.from({ length: n }, (_, j) => {
      const x = ((j * 37 + 13) % 208) - 4;
      const h = scale * (0.5 + ((j * 43) % 51) / 50);
      return `<path fill="${shade}" transform="translate(${x} ${y + Math.sin(j) * 4}) scale(${h})" d="M0-40-8-21h4l-8 12h6l-9 9h30L6-9h6L4-21h4Z"/>`;
    }).join('');
  }
  return `<svg class="pw-print" viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <path fill="${sky}" d="M0 0h200v150H0Z"/><circle fill="${sun}" cx="${i % 2 ? 65 : 135}" cy="51" r="35"/>
    <path fill="${sun}" d="M0 38h33l5-5h19l5 5h16l7 3H0Zm124 27h40l7-6h26l5 7Z"/>
    <path fill="${peak}" d="M0 58 18 66 48 21 93 76 128 49 146 64 178 23 202 48v76H0Z"/>
    <path fill="${sun}" d="m31 47 17-26 18 22-18-12-3 9-3-4Zm128 1 19-25 15 16-15-7-4 9-2-4Z"/>
    <path fill="${rock}" d="M0 45 26 56 61 85 91 80 128 94 154 70 179 61 200 38v86H0Z"/>
    ${trees(24, 104, wood, 0.65)}<path fill="${wood}" d="M0 94q104 27 200-4v64H0Z"/>
    ${i === 1 ? `<path fill="${peak}" d="M0 103h200v48H0Z"/>` : ''}
    <g fill="${ink}" color="${ink}">${features[i]}</g>
    <path fill="${ink}" d="M0 106 26 113 ${i === 1 ? '62 139 97 152 164 136' : '62 120 97 115 164 121'} 200 103v48H0Z"/>
    ${[0, 3].includes(i) ? trees(13, 159, ink, 1.2) : ''}
    <path d="M18 23q5 0 7 4 2-4 7-4m0-6q4 0 6 3 2-3 6-3" fill="none" stroke="${ink}" stroke-width="1.5"/>
  </svg>`;
}

const symbols = {
  Hero: '<path fill="#e76a35" d="M3 29 7 9 16 2l9 7 4 20-13-4Z"/><path fill="#203b36" d="M9 14q7-13 14 0v5l-7 4-7-4Z"/><path d="M11 14l3 1m4 0 3-1" stroke="#ffebad"/>',
  Block:
    '<path fill="#c5804a" d="M4 28V11l4-6 4 6v17Zm9 0V8l4-6 4 6v20Zm9 0V11l4-6 4 6v17Z"/><path fill="#ffcf70" d="M2 23v-6l28-5v6Z"/>',
  Flare:
    '<path fill="#f57a42" d="M2 24 9 11 30 2l-9 21-12 7Z"/><path fill="#ffed86" d="m8 21 4-7 12-7-6 12-7 5Z"/>',
  Squall:
    '<path fill="none" stroke="#a9ecff" stroke-width="3.5" d="M2 17h23a4 4 0 1 0-4-5M6 11h7a4 4 0 1 0-4-5M7 23h13a3 3 0 1 1-3 3"/>',
  Briar:
    '<path fill="#92d576" d="M13 29q3-11-9-13l5-1L3 5q14 3 14 13L28 3l-2 11 5-1-11 10v6Z"/><path stroke="#ffe790" d="M17 23 10 12m8 11 5-10"/>',
  Archer: '<path fill="none" stroke="#ffd273" stroke-width="3" d="M3 6Q26 4 26 29L3 6ZM4 28 27 5m-7 0h7v7"/>',
  Frost: '<path fill="#76dcef" d="M16 1 29 15 16 31 3 15Z"/><path fill="#e0ffff" d="m16 1 3 14-3 16-6-16Z"/>',
  Ember:
    '<path fill="#ff7344" d="M10 29Q1 21 8 9l4 7L17 1q18 17 5 28Z"/><path fill="#ffe482" d="m11 26 6-12 5 11-5 5Z"/>',
  heart:
    '<path fill="#ff765c" d="M16 29 4 17C-4 5 9-2 16 8c7-10 20-3 12 9Z"/><path d="M7 12q0-4 4-4" stroke="#ffe4af" fill="none"/>',
  coin: '<circle cx="16" cy="16" r="14" fill="#eca13e"/><circle cx="16" cy="15" r="10" fill="#ffdf74" stroke="#bf701e"/><path d="M17 9v12" stroke="#c37c29" stroke-width="4"/>',
  star: '<path fill="currentColor" d="m16 1 4.6 9.4L31 12l-7.5 7.3 1.8 10.3L16 25l-9.3 4.6 1.8-10.3L1 12l10.4-1.6Z"/>',
  lock: '<path fill="none" stroke="currentColor" stroke-width="4" d="M9 16V9a7 7 0 0 1 14 0v7"/><path fill="currentColor" d="M5 13h22v16H5Z"/>',
  arrow: '<path fill="none" stroke="currentColor" stroke-width="4" d="M4 16h23M17 6l10 10-10 10"/>',
  play: '<path fill="currentColor" stroke="currentColor" stroke-width="3" d="M9 5 26 16 9 27Z"/>',
  pause: '<path fill="currentColor" d="M7 5h6v22H7Zm12 0h6v22h-6Z"/>',
  exit: '<path fill="none" stroke="currentColor" stroke-width="3" d="M3 11h8V3m10 0v8h8M3 21h8v8m10 0v-8h8"/>',
  close: '<path stroke="currentColor" stroke-width="4" d="M6 6l20 20M6 26 26 6"/>',
  flag: '<path stroke="#ffedbf" stroke-width="3" d="M7 3v26"/><path fill="#ff9355" d="M8 4h22l-7 7 7 7H8Z"/>',
};
export function icon(key: keyof typeof symbols) {
  return `<svg class="pw-icon" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="#2c3027" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.6">${symbols[key]}</svg>`;
}
