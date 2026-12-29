// The courier's bag: what can be stored, and what each thing does when used on the map.
export const ITEMS = ['honeycake', 'ember', 'samara', 'bubble', 'whistle'] as const;
export type ItemId = (typeof ITEMS)[number];
export const BAG = 4;

export const items: Record<ItemId, { name: string; does: string }> = {
  honeycake: { name: 'Honeycake', does: 'Grow big for the next level.' },
  ember: { name: 'Emberberry', does: 'Throw sparks in the next level.' },
  samara: { name: 'Maple cap', does: 'Glide and fly in the next level.' },
  bubble: { name: 'Soap bubble', does: 'Takes one hit for you.' },
  whistle: { name: 'Tin whistle', does: 'Calls a visitor to where you stand.' },
};
