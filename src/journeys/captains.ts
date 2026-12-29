import { print } from './table';

// Fixed by seat so the same captain returns on reload without changing old saves.
const captains = [
  { name: 'Marlowe', skin: '#dd9259', coat: '#862f54', sky: '#ffcf79' },
  { name: 'Piper', skin: '#a85b40', coat: '#32598c', sky: '#86d7ce' },
  { name: 'Finch', skin: '#ffbe85', coat: '#bc492c', sky: '#ffdf96' },
];
export const captainName = (seat: number) => captains[seat - 1].name;

export function portrait(parent: HTMLElement, seat: number) {
  const { skin, coat, sky } = captains[seat - 1];
  const hat = [
    '<path fill="#fff1ce" d="M12 26Q-1 11 20 9Q37-2 54 12Q64 18 51 26Z"/><path fill="#1a3d45" d="M12 23Q32 15 52 23L50 29H11Q6 28 12 23Z"/><path stroke="#ffbd52" d="M32 10v9m-5-5h10m-10 2q5 6 10 0"/>',
    '<path fill="#f58538" d="M10 26Q11 5 30 5Q51 4 54 26Z"/><path stroke="#c2512f" d="M23 8l-3 12m11-12v12m8-11 4 11"/><path fill="#ffd364" d="M9 21Q30 16 55 22L53 29Q29 24 10 29Z"/>',
    '<path fill="#15534f" d="M10 24 19 8Q29 12 43 6L54 23Z"/><path fill="#ea823b" d="M14 18 50 15 53 22 12 24Z"/><path fill="#276658" d="M4 24Q31 19 60 22Q53 31 31 29Q12 29 4 24Z"/>',
  ][seat - 1];
  const features = [
    '<path fill="#f8dfad" d="M13 34 19 43Q32 48 45 42L51 35Q52 54 34 59Q14 55 13 34Z"/><path fill="#fff3ce" d="M32 40Q25 37 18 45Q24 48 32 43Q40 47 46 44Q39 38 32 40Z"/><path d="M29 49q4 2 8-1"/>',
    '<path fill="#42263a" d="M12 25Q7 35 13 45T9 56Q20 58 19 47L16 27M47 26Q53 32 49 43T54 55Q42 59 45 43Z"/><path stroke="#ffd45b" d="M13 41v5m38-5v5"/><path d="M24 43q8 8 16-1"/><path fill="#fff6cf" stroke="none" d="M26 43q6 4 12 0-6 8-12 0Z"/>',
    '<g fill="#fff6d447"><circle cx="23" cy="34" r="7"/><circle cx="41" cy="34" r="7"/><path d="M30 33h4"/></g><path fill="#6d3b28" d="M32 42q6-4 15 0-5 9-15 2-9 8-15-1 9-5 15-1Z"/>',
  ][seat - 1];
  print(
    parent,
    '0 0 64 64',
    `<circle cx="32" cy="32" r="32" fill="${sky}"/><g stroke="#182e35" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"><path fill="${coat}" d="M5 66Q7 48 27 48H40Q59 50 60 66Z"/><path fill="#ffdf93" d="M21 49 32 64 43 49Z"/><path fill="${skin}" d="M15 32Q7 31 11 39L15 40Q18 52 32 53Q46 52 49 40Q57 35 49 31L47 19H16Z"/>${hat}<path d="M20 31l6-1m12 0 6 1"/><path stroke-width="4" d="M23 35v1m18-1v1"/><path stroke="#833f2e" d="M32 34l-2 5h4"/>${features}</g>`,
    'jy-captain',
  );
}
