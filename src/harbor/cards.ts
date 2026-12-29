// Twelve cards in each deck. A card id is its index here.
import type { Deck } from './types';

export type Effect =
  | { do: 'money'; amount: number } // positive: from the bank; negative: to the bank
  | { do: 'go'; to: number }
  | { do: 'ferry' } // next ferry, double rent if owned
  | { do: 'back'; steps: number }
  | { do: 'jail' }
  | { do: 'pass' }
  | { do: 'collect'; amount: number } // from each player
  | { do: 'repairs'; house: number; hotel: number };

export interface Card {
  text: string;
  effect: Effect;
}

const money = (text: string, amount: number): Card => ({ text, effect: { do: 'money', amount } });
const card = (text: string, effect: Effect): Card => ({ text, effect });
const JAIL_PASS = 'Get out of jail free';

export const CARDS: Record<Deck, readonly Card[]> = {
  fund: [
    money('The regatta pays out. Collect $200', 200),
    money('Your chowder wins the fair. Collect $100', 100),
    money('An old boat finds a buyer. Collect $100', 100),
    money('Tide pool tours sell out. Collect $50', 50),
    money('The choir returns your loan. Collect $50', 50),
    money('Found coins in a coat. Collect $25', 25),
    money('New sails. Pay $50', -50),
    money('Roof repairs. Pay $100', -100),
    money("Vet bill for the ship's goat. Pay $50", -50),
    card(`A friend at the jailhouse. ${JAIL_PASS}`, { do: 'pass' }),
    card("It's your birthday. Collect $25 from each player", { do: 'collect', amount: 25 }),
    card('The band plays you home. Go to Start, collect $200', { do: 'go', to: 0 }),
  ],
  bottle: [
    card('Fair wind home. Go to Start, collect $200', { do: 'go', to: 0 }),
    card('A captain requests you. Go to Anchor Court', { do: 'go', to: 39 }),
    card('You are wanted for supper. Go to Candle Street', { do: 'go', to: 24 }),
    card('Catch the next ferry. If owned, pay double rent', { do: 'ferry' }),
    card('Missed the boat. Catch the next ferry. If owned, pay double rent', { do: 'ferry' }),
    card('Forgot your lunch. Go back 3 spaces', { do: 'back', steps: 3 }),
    card('Caught racing in the harbor. Go to jail', { do: 'jail' }),
    card(`The harbormaster owes you one. ${JAIL_PASS}`, { do: 'pass' }),
    money('Salvage reward. Collect $150', 150),
    money('Your crab wins its race. Collect $50', 50),
    money('Lost an anchor. Pay $50', -50),
    card('Storm repairs. Pay $25 per house, $100 per hotel', { do: 'repairs', house: 25, hotel: 100 }),
  ],
};
export const passCard = (deck: Deck) => CARDS[deck].findIndex((c) => c.effect.do === 'pass');
