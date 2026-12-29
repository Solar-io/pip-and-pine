import extra from './loom-extra.txt';
import { accepts, vocabulary } from './lexicon';

// Keep Dewdrop's sorted list intact. Only allocate the merged index for search.
let extension: Set<string>, merged: string[];
export function loomAccepts(word: string) {
  if (word.length >= 3 && word.length <= 9) return accepts(word);
  extension ??= new Set(extra.trimEnd().split('\n'));
  return extension.has(word);
}
export function loomWords() {
  if (!merged) merged = vocabulary().concat(extra.trimEnd().split('\n')).sort();
  return merged;
}
