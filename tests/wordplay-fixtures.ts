import { loomMove, setup, type LoomAction, type Loom } from '../src/wordplay/loom';

// CPU self-play, seed 3 from wordplay-play.ts. Frozen so improvements to the
// search cannot silently change the integration recipe. No hand/board edits.
const deal = 'ROSEEBISANDAEIR?NETGKENFRKESPOUAOLRTAIMMNNQAEWEOWTZEXALSYBHDAL?DIUAIIOTCCTGAVOPNJEHGEUEEFVSYOLRDRAIOTISU';
const record: [string, number[]][] = [
  ["RIBOSE", [110, 111, 112, 113, 114, 115]], // RIBOSE · +13 · Ribbon +5
  ["NAIADES", [26, 41, 56, 71, 86, 101, 116]], // NAIADES + RIBOSES · +51 · Tassel +5
  ["EmRGENT", [85, 100, 130, 145, 160, 175, 190]], // EMERGENT + ED + ME · +51 · Lace +7
  ["KERF", [39, 54, 69, 84]], // KERF + FED · +28 · Loop +6
  ["OAP", [129, 144, 159]], // SOAP + OR + AG + PE · +27
  ["KERIA", [65, 80, 95, 125, 140]], // KERRIA · +31 · Braid +6
  ["MUMS", [12, 27, 42, 57]], // MUMS + NU + AM + IS · +25 · Fringe +6
  ["QAT", [51, 66, 81]], // QAT + KA + ET · +23
  ["LOWE", [49, 64, 79, 94]], // LOWE + OKA + WET + ER · +35
  ["EWE", [146, 161, 176]], // EWE + AGE + PEW + NE · +26
  ["STONY", [162, 177, 192, 207, 222]], // STONY + PEWS + NET · +31 · Tassel +5
  ["ZX", [139, 141]], // ZAX · +22
  ["ALLAeD", [218, 219, 220, 221, 223, 224]], // ALLAYED · +20 · Ribbon +5
  ["BA", [53, 68]], // BA + BE + AR · +23 · Lace +7
  ["OIC", [154, 169, 184]], // ZOIC · +18
  ["HNG", [98, 128, 143]], // HONG + NOR + GAGE · +22 · Loop +6
  ["CIVI", [180, 181, 182, 183]], // CIVIC · +23 · Ribbon +5
  ["JUD", [61, 62, 63]], // JUDOKA · +22
  ["OH", [76, 77]], // OH + JO + UH · +27 · Lace +7
  ["PUNNET", [75, 90, 105, 120, 135, 150]], // PUNNET + POH · +23 · Loop +6
  ["EF", [121, 136]], // EF + NE + EF · +22
  ["YODLE", [200, 201, 202, 203, 204]], // YODLE + LA + EL · +30 · Ribbon +5
  ["AVER", [213, 214, 215, 216]], // AVER + YE + OR · +23 · Lace +7
  ["SISTROI", [119, 134, 149, 164, 179, 194, 209]], // SISTROID · +32 · Rack out · rack costs 5 / 0 · finisher +5
];
function recipe(turn: number) {
  const actions = record.map(([word, places]) => ({
    type: 'play' as const, tiles: [...word].map((letter, i) => ({ at: places[i], letter })),
  }));
  const state = actions.slice(0, turn).reduce<Loom>((s, a) => {
    const next = loomMove(s, a);
    if (next === s) throw Error(`Rejected placement at ply ${s.moves.length + 1}`);
    return next;
  }, setup(deal));
  const action = actions[turn];
  const { tiles } = action;
  const clicks: string[] = [];
  if (tiles[0].at % 15 === tiles[1].at % 15) clicks.push('.wl-dir');
  clicks.push(`.wl-cell[data-spot="${tiles[0].at}"]`);
  for (const tile of tiles) {
    const letter = tile.letter.toUpperCase();
    const wild = letter !== tile.letter;
    clicks.push(`.wl-letter:not(.wl-used)[data-letter="${wild ? '?' : letter}"]`);
    if (wild) clicks.push(`.wl-pick[data-letter="${letter}"]`);
  }
  clicks.push('.wl-weave:enabled');
  return { state, action, clicks };
}
export const openingLoom = () => recipe(0);
export const contestedLoom = () => recipe(10);
export const wildLoom = () => recipe(12);
export const nearWinLoom = () => recipe(23);
