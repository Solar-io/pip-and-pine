// Phones and tablets: a game takes the whole screen and is played by gesture. Ask about touch,
// never the user agent, because an iPad calls itself a Mac. A coarse primary pointer covers
// every size of tablet in either orientation, even with a trackpad attached. A laptop with a
// touch screen has a fine one and keeps the desktop table. Style sheets say `(pointer: coarse)`.
export const coarse = '(pointer: coarse)';

/** Watch `media` for changes; ask `matches` for the answer. A small touch window counts too. */
export function handheld() {
  const media = matchMedia(`${coarse}, (max-width: 800px), (max-height: 530px)`);
  return { media, matches: () => !!navigator.maxTouchPoints && media.matches };
}
