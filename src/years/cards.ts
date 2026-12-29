// One deck. A card's index is its id in TABLES.md and in saves.
import type { Card } from './types';

export const CARDS: Card[] = [
  { text: 'Your giant pumpkin wins first prize. Collect $30,000', effect: { do: 'money', amount: 30_000 } },
  { text: 'A jar of old coins turns up under the porch. Collect $20,000', effect: { do: 'money', amount: 20_000 } },
  { text: 'Your apple butter recipe is a hit. Collect $40,000', effect: { do: 'money', amount: 40_000 } },
  { text: 'You sell a painting of a cow. Collect $20,000', effect: { do: 'money', amount: 20_000 } },
  { text: 'Great-aunt Maude remembers you in her will. Collect $50,000', effect: { do: 'money', amount: 50_000 } },
  { text: 'A goose eats your phone. Pay $10,000', effect: { do: 'money', amount: -10_000 } },
  { text: 'The wagon needs four new wheels. Pay $20,000', effect: { do: 'money', amount: -20_000 } },
  { text: 'You bid on a tractor by scratching your nose. Pay $30,000', effect: { do: 'money', amount: -30_000 } },
  { text: 'You take up the bagpipes. Pay $10,000 for lessons', effect: { do: 'money', amount: -10_000 } },
  { text: 'It is your birthday. Collect $10,000 from each other player', effect: { do: 'each', amount: 10_000 } },
  { text: 'You sell everyone raffle tickets. Collect $10,000 from each other player', effect: { do: 'each', amount: 10_000 } },
  { text: 'You host the harvest supper. Pay each other player $10,000', effect: { do: 'each', amount: -10_000 } },
  { text: 'New shoes all round. Pay $10,000 for each child you have', effect: { do: 'children', amount: -10_000 } },
  { text: 'The children run a lemonade stand. Collect $10,000 for each child you have', effect: { do: 'children', amount: 10_000 } },
  { text: 'The roof leaks. If you own a house, pay $20,000', effect: { do: 'home', amount: -20_000 } },
  { text: 'You rent out the spare room. If you own a house, collect $30,000', effect: { do: 'home', amount: 30_000 } },
  { text: 'The boss loved your idea. Get a raise', effect: { do: 'raise' } },
  { text: 'You train the new helper. Get a raise', effect: { do: 'raise' } },
  { text: 'A photograph falls out of a book. Take a keepsake', effect: { do: 'keepsake' } },
  { text: 'An old friend stops by. Take a keepsake', effect: { do: 'keepsake' } },
  { text: 'Somebody\u2019s goat ate your garden. Choose who pays you $30,000', effect: { do: 'claim', amount: 30_000 } },
  { text: 'Somebody backed a cart into your fence. Choose who pays you $20,000', effect: { do: 'claim', amount: 20_000 } },
  { text: 'Pie contest! Choose a rival. You both spin, and the higher spin takes $30,000 from the other', effect: { do: 'duel', amount: 30_000 } },
  { text: 'Wagon race! Choose a rival. You both spin, and the higher spin takes $20,000 from the other', effect: { do: 'duel', amount: 20_000 } },
];

/** What happened, without the order that follows it. */
export function cardStory(card: number): string {
  const { text, effect } = CARDS[card];
  if (effect.do === 'duel') return text.match(/^[^!.]+[!.]/)![0];
  return text.slice(0, Math.max(text.lastIndexOf('. '), text.lastIndexOf('! ')) + 1);
}
