import data from './enable.txt';

// Keep the bundled text cold until somebody opens a word game. Sorted ranges
// let both searches prune a branch as soon as its prefix disappears.
let list: string[];
export function vocabulary() {
  return list ??= data.trimEnd().split('\n');
}
export function lowerBound(prefix: string, start = 0, end = vocabulary().length) {
  while (start < end) {
    const mid = (start + end) >>> 1;
    if (list[mid] < prefix) start = mid + 1;
    else end = mid;
  }
  return start;
}
export function accepts(word: string) {
  return vocabulary()[lowerBound(word)] === word;
}

export function shuffle(text: string, random = Math.random) {
  const letters = [...text];
  for (let i = letters.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }
  return letters.join('');
}
