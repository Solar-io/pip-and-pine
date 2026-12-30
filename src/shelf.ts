import type { Id, Listing, Mode, ShelfApi } from './contract';
import { reportButton } from './bug';
import { keyboardNote } from './touch';
import { bird, card, coal, cream, dot, grove, orange, pine, rays, repeat, sprig, title, tree } from './shelf/print';
import { freecell, pyramid, tripeaks, blackjack, spider, pairs } from './shelf/deck';
import { checkers, dots, gomoku, morris, tictactoe } from './shelf/boards';
import { sudoku, mines, pegs, slide, lights } from './shelf/puzzles';
import { pig, yacht, shut } from './shelf/dice';
import { draw, holdem, stud, color } from './shelf/hands';
import { spades, hearts, dominoes } from './shelf/tricks';
import { chess, backgammon, mahjong, fleet, farkle, peaks } from './shelf/parlour';
import { cove, jewels, orchard, blocks } from './shelf/cascade';
import { rally, star, reef } from './shelf/motion';
import { fuse } from './shelf/fuse';
import { runner } from './shelf/runner';
import { angler } from './shelf/angler';
import { glow, coil, brook, pinewatch } from './shelf/woodland';
import { climb } from './shelf/climb';
import { years, ribbon, harbor, pebble, post, dewdrop, loom } from './shelf/tabletop';
import { lanes, quarry } from './shelf/keeps';
import { rustwood } from './shelf/rustwood';
import { rush } from './shelf/rush';
import { thunderbell } from './shelf/thunderbell';
import { overcrest } from './shelf/overcrest';
import { tansy } from './shelf/tansy';
import { mudpie } from './shelf/mudpie';
import { rumble } from './shelf/rumble';

// The mark also appears on the game table, without any shelf CSS.
export function mark(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60" width="44" height="44" fill="none" aria-hidden="true">
    <rect x="3" y="3" width="54" height="54" rx="14" fill="#14483c"/>
    <circle cx="42" cy="17" r="6" fill="#ff854c"/>
    <path fill="#fff3d3" d="M26 9 15 26l6-1-10 13 7-1-7 8 13-1v6h5v-6l14 1-8-9 7 1-11-12 6 1Z"/>
  </svg>`;
}

// A single panoramic print behind the masthead. Keep the centre open for the controls.
function landscape() {
  return `<svg class="ps-landscape" viewBox="0 0 1440 250" preserveAspectRatio="none" aria-hidden="true">
    ${dot(272, 130, 52, '#ffbc73')}
    <path fill="#ecdcb6" d="M0 80 98 126 151 91 224 144 266 133 360 181 410 172 535 224 0 245ZM1440 123l-162-37-60 27-74-14-111 80-35-9-144 62h586Z"/>
    <path fill="#b8c8ae" d="M0 119 77 69 139 113 178 105 325 177 399 148 556 220 670 244H0ZM840 238l175-77 46 14 155-119 86 69 58-22 80 38v101Z"/>
    <path fill="#fcf4e0" d="m36 96 41-27 62 44-53-22 4 11-20-15ZM352 165l47-17 63 29-55-15 5 8-18-12ZM1090 153l126-97 86 69-65-36 8 22-31-29-29 33 4-14-42 33 8-13Z"/>
    <path fill="#80a995" d="M0 141q92-36 216 13t240 64l123 17H0Zm922 94q106-53 221-61t297-72v132Z"/>
    ${grove(12, 214, [110,87,77,93,61,58,73,64,43,49,41,38,42,34,24,32,21,25,16,16], '#548576', 18)}
    ${grove(1112, 204, [16,23,19,36,28,47,37,43,52,38,65,67,75,50,65,89,92,84,102,113,91], '#548576', 17)}
    <path fill="#548576" d="M0 180q126-10 249 12t263 43H0Zm1008 40q183-40 432-57v65Z"/>
    <path fill="#bad1be" d="M0 209q264 0 430 10l530-2 480-13v46H0Z"/>
    <path fill="#fbf1da" d="m306 222 199 3-198 2zm134 12 170 2-163 2zm338-11 279-1-65 5zm82 15 315-7-97 6z"/>
    <path fill="#376d5e" d="M0 168q99 11 188 43l188 20L0 244Zm1440 17q-170-11-268 23l-158 21 426 3Z"/>
    <g transform="translate(1220 160)">
      <path fill="#fce8b9" d="M0 20 20 2l46 4 9 14v22H0Z"/><path fill="#da6338" d="M19 3 0 21v21h39V21Z"/>
      <path fill="#234c43" d="M-6 23 18-1h45l20 23-47 1L18 5-1 24ZM13 42V26h10v16ZM47 26h7v9h-7zm15 0h7v9h-7zM44 2v-13h7V2Z"/>
      <path fill="#fff5d9" d="M48-14q-11-7 6-14t-1-15q29 7 5 18-13 5-10 11"/>
    </g>
    ${grove(0, 243, [166,105,201,105,119,71,92,59,49], '#1a5347', 25)}
    ${grove(1315, 239, [61,89,65,166,110,209,130], '#1a5347', 24)}
    <path fill="#1a5347" d="M0 197q153 23 206 23l109 19-315 5Zm1440-2-173 10-79 17-78 8 330 9Z"/>
    ${bird(348, 89, .6)}${bird(379, 77, .48)}${bird(395, 96, .36)}${bird(1030, 117, .5)}${bird(1056, 106, .32)}
    <path fill="var(--paper, #faf5e9)" d="M0 235q155 20 367 8t339-5q183 10 338-1t396-6v19H0Z"/>
  </svg>`;
}

function klondike() {
  return `<rect width="300" height="380" fill="#13615a"/>
    ${rays(151, 181, 69, '#ffbd5c')}${dot(151, 181, 69, '#ffb64e')}
    <path fill="#65a698" d="M0 161 52 130 107 180 186 189 243 138 300 181V300H0Z"/>
    <path fill="${cream}" d="m0 161 52-31 34 31-31-15 6 14-19-11-21 19 2-10ZM218 161l25-23 57 43-48-22 1 8-10-14Z"/>
    <path fill="#235058" d="m0 238 82-62 28 3 37-49 27 31 16 4 63 56 47 9v100H0Z"/>
    <path fill="#fff2cf" d="m25 219 57-43 28 3 37-49 27 31 16 4 56 50-54-30 8 19-41-33-10-25-15 43-3-15-33 34 9-20-25 13 3-14Z"/>
    <path fill="#71a89f" d="m103 226 45-69-17 46 18-11-20 33zm51-43 25 21-7 5 33 18-36-8Z"/>
    ${bird(80, 115, .58, cream)}${bird(103, 105, .34, cream)}
    ${grove(0, 253, [80,66,56,86,51,44,60,41,39,50,67,52,72,48,78,100], '#123d42', 20)}
    <path fill="${coal}" d="M0 207q150 97 300 1v172H0Z"/>
    ${grove(4, 286, [171,113,94], coal, 24)}${grove(252, 281, [91,127,172], coal, 23)}
    ${card(108, 280, -26, 1.03, 'heart')}${card(151, 274, -4, 1.04, 'diamond')}${card(192, 279, 18, 1.06, 'spade')}
    ${sprig(12, 383, 21, 1.03, '#268376')}${sprig(287, 390, -22, 1.16, '#268376')}
    ${sprig(31, 383, 55, .82, '#eba648')}${sprig(282, 386, -57, .81, '#eba648')}
    ${title('KLONDIKE', cream)}`;
}

function golf() {
  return `<rect width="300" height="380" fill="#8ed4dc"/>
    ${dot(222, 161, 41, '#fff0bc')}
    <path fill="#fff5d3" d="M0 125h19q12-24 28-3 12-5 22 6l21 5H0Zm174 29 35-5q17-26 37-10 27-35 54-9v24ZM0 176l80-6 39 6Z"/>
    <path fill="#508d77" d="m0 171 36-11 58 19 53-14 78 19 75-25v77H0Z"/>
    ${grove(151, 207, [26,37,30,25,33,47,52,34,71,86], '#285953', 17)}
    <path fill="#9fb146" d="M0 188q101-17 208 6l92 9v177H0Z"/>
    <path fill="#f1dc88" d="M0 215q41-19 152-23-63 14-33 25t181 8v77H0Z"/>
    <path fill="#549240" d="M0 250q99-23 202-17t98-15v162H0Z"/>
    <path fill="#b8cb54" d="M0 285q38-51 190-34l110 15v114H0Z"/>
    <ellipse cx="71" cy="232" rx="23" ry="5" fill="${pine}"/>
    <path d="M71 232V112" stroke="${coal}" stroke-width="4"/>
    <path fill="#d8381c" d="M73 114q26-3 56 17l-56 15Z"/>
    ${dot(71, 112, 4, cream)}${bird(154, 143, .44)}${bird(174, 132, .28)}
    ${tree(8, 273, 137, pine)}${tree(36, 259, 99, pine)}
    <path fill="#2c704c" d="M0 266q156 29 300-36v150H0Z"/>
    ${card(181, 281, -10, .97, 'spade')}${card(218, 280, 15, .97, 'heart')}
    <ellipse cx="93" cy="336" rx="67" ry="9" fill="${pine}"/>
    ${dot(94, 292, 47, '#c6dcca')}${dot(89, 285, 41, '#fff7d9')}
    <g fill="#83ab9e" opacity=".6">${repeat(6, row => repeat(7, col => {
      const x = col * 12 - 38 + (row % 2) * 6, y = row * 13 - 31;
      return x * x + y * y < 1610 ? `<ellipse cx="${94 + x}" cy="${292 + y}" rx="4" ry="3"/>` : '';
    }))}</g>
    <g transform="translate(91 234)">
      <path stroke="${coal}" stroke-width="3" d="M-6 6v6h-4M5 4v9h-5"/>
      <path fill="${coal}" d="M25-18Q17-53-3-31L-21-15-45-22l18 18Q-1 21 22-7l14-10Z"/>
      <path fill="#f66934" d="M25-18Q2-24-9 7q32 9 34-25"/>
      <path fill="${cream}" d="M-2-24q-1 18-26 13ZM23-19l13 2-13 6Z"/>${dot(14, -25, 2.4, cream)}
    </g>
    ${sprig(0, 385, 19, 1, pine)}${sprig(297, 387, -34, .95, pine)}${sprig(266, 388, -58, .67, '#a2c34d')}
    ${title('GOLF', coal, 173, 25, 49, 5)}${title('SOLITAIRE', coal, 150, 84, 18, 0)}`;
}

function four() {
  const chips = ['.......', '...r...', '...yr..', '..yrry.', '.yrryyr', 'yryyrry'];
  return `<rect width="300" height="380" fill="#ffbf45"/>
    ${rays(151, 246, 116, '#fff09a')}${dot(151, 246, 114, '#ffe691')}
    <path fill="#df6639" d="M0 184q41-55 110 42t190-69v223H0Z"/>
    <path fill="#a63722" d="M0 259q128-61 300-38v159H0Z"/>
    ${tree(10, 316, 167, '#812a22')}${tree(291, 288, 170, '#812a22')}
    <path fill="#742723" d="M0 298q92-58 300-12v94H0Z"/>
    <g transform="rotate(-6 150 258)">
      <path stroke="${coal}" stroke-width="13" d="M40 311v31h-19m20 0h24m196-28v28h-24m22 0h20"/>
      <rect x="33" y="152" width="237" height="181" rx="10" fill="${coal}"/>
      <rect x="32" y="145" width="235" height="180" rx="10" fill="#16716b" stroke="${coal}" stroke-width="4"/>
      ${chips.map((row, i) => [...row].map((chip, j) => {
        const x = 54 + 32 * j, y = 165 + 28 * i;
        return dot(x, y, 13, coal) + (chip === '.' ? dot(x + 1, y + 2, 10, '#ffca56') :
          dot(x, y, 11.5, chip === 'r' ? '#fa4c24' : cream) + dot(x, y, 8, chip === 'r' ? '#c33122' : '#f2b545'));
      }).join('')).join('')}
      <path stroke="#fff4b8" stroke-width="3" d="M54 305 150 221"/>
      <g transform="translate(150 127)">${dot(0, 3, 14, coal)}${dot(0, 0, 14, orange)}${dot(0, 0, 10, '#ba2b1e')}
        <path d="M-20-4l-14-5m17 15-9 3m45-14 15-7M20 6l14 4" stroke="${pine}" stroke-width="3"/>
      </g>
    </g>
    ${sprig(7, 385, 49, .86, '#df5625')}${sprig(310, 380, -41, .92, orange)}
    ${title('FOUR', coal, 158, 24, 46, 5)}${title('IN A ROW', coal, 151, 81, 21, 0)}`;
}

function reversi() {
  const swan = (ink: string, feather: string, eye: string) => `<path fill="${ink}" d="M-6 229q32 21 82 4c36-12-6-52 4-94 7-33 53-38 55-4l-10 9c-38-24-8 45 1 70 23 64-101 86-132 15Z"/>
    <path fill="${feather}" d="M81 254Q22 266 16 192q16 24 39 27l-17-23q62 22 59 51-12-11-36-12Z"/>
    <path fill="${orange}" d="m134 134 13 22-23-12Z"/><path fill="${coal}" d="m134 134 3 6-13 4-5-6Z"/>${dot(121, 128, 3, eye)}`;
  return `<rect width="300" height="380" fill="#f48365"/>
    ${dot(150, 186, 84, '#ffbd73')}${dot(150, 186, 66, '#ffe3a2')}
    <path fill="#be4441" d="M0 154q62 10 123 60l66-8 111-50v91H0Z"/>
    ${grove(0, 231, [109,84,94,40,30], '#6c3840')}${grove(239, 231, [39,42,105,81,114], '#6c3840')}
    <path fill="#2e7875" d="M0 213h300v167H0Z"/>
    ${swan(cream, '#f2b477', coal)}<g transform="translate(300 0) scale(-1 1)">${swan(coal, '#206060', cream)}</g>
    <path fill="#fcb982" d="m25 278 103-2-35 5zm97-13 60-3 23 4zm41 16 118-5-57 6zm-36-45 21-3 21 3-20 2Z"/>
    <path fill="#144641" d="M-6 320 156 270 321 322V380H-6Z"/>
    <path fill="none" stroke="#60a58b" stroke-width="2" d="M28 311 223 380M82 293l213 77M136 277l165 57M282 309 84 380m141-88L0 369m171-93L0 335"/>
    ${[ [150,294], [96,313], [204,313], [150,333], [96,353], [204,353] ].map(([x,y], i) => `<g transform="translate(${x} ${y}) scale(1 .48)">${dot(0, 9, 23, '#081e23')}${dot(0, 0, 23, i % 2 ? coal : cream)}<circle r="21" fill="none" stroke="${i % 2 ? '#62878a' : '#daa879'}" stroke-width="2"/></g>`).join('')}
    ${sprig(9, 390, 14, 1.13, '#082f31')}${sprig(291, 390, -14, 1.13, '#082f31')}
    ${title('REVERSI', coal, 224)}`;
}

function mancala() {
  const colors = ['#f65c37', '#ffd559', '#69d0ba', cream];
  function stone(x: number, y: number, i: number) {
    return `<g transform="translate(${x} ${y}) rotate(${i * 53})">${dot(0,0,11,colors[i % 4])}<path fill="white" opacity=".72" d="M-7-2q3-8 10-5l-7 5Z"/></g>`;
  }
  return `<rect width="300" height="380" fill="#203e5b"/>
    ${repeat(30, i => dot((i * 71) % 300, 90 + i * 31 % 78, 1 + i % 3 * .5, '#ecad6a'))}
    ${dot(186, 142, 37, '#ffda75')}${dot(201, 132, 32, '#203e5b')}
    <path fill="#d86b3a" d="M0 148q93 23 138 51l94-24 68 12v83H0Z"/>
    <path fill="#ffb144" d="M0 179q60-13 153 22l147-38v116H0Z"/>
    <path fill="#943d2e" d="M0 199q102-6 164 22l136-28v100H0Z"/>
    <path fill="${coal}" d="M0 204q140 5 166 35 96-27 134-24v165H0Z"/>
    <path fill="${coal}" d="m46 229 8-65-31-21 33 11 4-28 5 34 33-16-31 26 5 54ZM0 130Q6 111 27 117q14-24 52-9 27-2 26 16l-34 3q42-1 61 13l-49 5-23-9-17 6-47-3Zm248 95 9-51-24-8 27 2 13-15-8 22 1 50Zm-30-64q15-25 37-18 31-27 54 1v14Z"/>
    <g transform="rotate(-12 150 277)">
      <rect x="-12" y="220" width="324" height="141" rx="44" fill="#873927"/>
      <rect x="-13" y="208" width="324" height="137" rx="44" fill="#ec883d" stroke="#ffbc56" stroke-width="4"/>
      ${repeat(10, i => `<g transform="translate(${21 + 64 * (i % 5)} ${244 + 65 * Math.floor(i / 5)})">
        ${dot(0, 2, 28, '#ffb855')}${dot(0, 0, 28, '#873427')}${dot(0, 4, 23, '#482933')}
        ${stone(-10, 6, i)}${i === 3 ? '' : stone(9, 7, i + 1)}${i % 3 ? stone(0, -9, i + 2) : ''}
      </g>`)}
    </g>
    ${sprig(-5, 319, 15, 1.52, pine)}${sprig(11, 343, 9, 1.22, '#349182')}${sprig(282, 403, -17, 1.14, '#288173')}
    ${sprig(0, 375, 56, 1.12, '#17645a')}${stone(212, 349, 0)}${stone(238, 340, 2)}
    ${title('MANCALA', cream, 238)}`;
}

function eights() {
  const face = `<path fill="#5f8580" stroke="${coal}" stroke-width="6" d="M-61-33Q-90-114-30-61L-15-41Z"/>
    <path fill="${coal}" d="M-58-42Q-73-91-34-52Z"/>
    <path fill="${cream}" d="M0-48Q-28-56-66-18L-92 5-75 4-87 18Q-53 42 0 49Z"/>
    <path fill="${coal}" d="M0 17Q-22-58-80 11-54 9-50 27-32 40 0 17"/>
    ${dot(-32, 0, 10, '#ffc451')}${dot(-30, 0, 6, coal)}${dot(-32, -3, 2, cream)}`;
  return `<rect width="300" height="380" fill="#bd3927"/>
    ${rays(150,224,115,'#fb9a54')}${dot(150,224,111,'#ffb344')}
    ${grove(0, 320, [120,195,122,91], '#743636', 20)}${grove(243, 320, [123,136,192,116], '#743636', 20)}
    <path fill="${pine}" d="M0 234q144 54 300-3v149H0Z"/>
    <g transform="translate(148 201) rotate(-8)">
      ${dot(0, 99, 83, coal)}${dot(0, 0, 64, '#5f8580')}${face}<g transform="scale(-1 1)">${face}</g>
      <path fill="#5f8580" d="m-25-49 18 38 6 25 13-31 14-34Z"/>
      <path fill="${coal}" d="M-14 17Q0 10 14 17 0 40-14 17Z"/>
      <path stroke="${coal}" stroke-width="3" fill="none" d="M0 26q10 13 22 3"/>
    </g>
    ${card(103, 297, -24, .86, 'spade', '8')}${card(147, 291, -3, .9, 'diamond', '8')}${card(192, 295, 19, .91, 'heart', '8')}
    ${repeat(3, i => dot(58 + i * 3, 299 + i * 13, 10, coal) + dot(239 - i * 3, 295 + i * 13, 10, coal))}
    ${sprig(14, 390, 19, .9, '#388471')}${sprig(283,390,-17,.91,'#388471')}
    ${title('CRAZY', cream, 161, 23, 35, 4)}${title('EIGHTS', cream, 207, 67, 40, 2)}`;
}

const art = {
  years, ribbon, harbor, pebble, post, dewdrop, loom,
  klondike, golf, four, reversi, kalah: mancala, eights,
  freecell, pyramid, tripeaks, blackjack, spider, pairs, checkers, dots, gomoku, morris, tictactoe,
  sudoku, mines, pegs, slide, lights, pig, yacht, shut,
  color, spades, hearts, draw, holdem, stud, chess, backgammon, dominoes, fleet, mahjong, cove, jewels, orchard, farkle, peaks,
  rally, glow, blocks, star, coil, reef, brook, fuse, climb, runner, angler, pinewatch, lanes, quarry, tansy, mudpie, rustwood, rumble, rush, thunderbell, overcrest,
};
const edge = { klondike: '#103e36', golf: '#3d7543', four: '#963b20', reversi: '#16443a', kalah: '#18394a', eights: '#822f20',
  freecell: '#975026', pyramid: '#903f29', tripeaks: '#18425a', blackjack: '#69232c', pairs: '#205344',
  checkers: '#70292a', dots: '#185f69', gomoku: '#733a24', morris: '#214654', tictactoe: '#194338',
  sudoku: '#20554a', mines: '#152e49', pegs: '#593322', slide: '#963322', lights: '#172e42',
  spider: '#1d4853', yacht: '#15435a', pig: '#287662', shut: '#79392b',
  color: '#16534c', spades: '#0c1f33', hearts: '#471530', draw: '#10483a', holdem: '#6b3024', stud: '#193749', chess: '#6e2522',
  backgammon: '#703727', dominoes: '#4a2a18', fleet: '#154453', mahjong: '#12463b', cove: '#155065', jewels: '#113838',
  orchard: '#286144', farkle: '#5a2523', peaks: '#194661', rally: '#214943', glow: '#112d3b',
  blocks: '#214767', star: '#172e44', coil: '#205a4b', reef: '#15556b', brook: '#195658',
  years: '#963426', ribbon: '#36365a', harbor: '#18445a', pebble: '#155058',
  post: '#8d3220', dewdrop: '#154d44', loom: '#612646',
  fuse: '#6a2926', climb: '#793921', runner: '#103f41', angler: '#0b3040', pinewatch: '#133f36', lanes: '#1a3046', quarry: '#752e21', tansy: '#2c6b60', mudpie: '#5e2f1d', rustwood: '#7a2a22', rumble: '#153f47', rush: '#a33632', thunderbell: '#1f3a5f', overcrest: '#1f3a5f',
};
function cover(id: Id) {
  return `<span class="ps-box" style="--ps-edge:${edge[id]}" aria-hidden="true">
    <svg viewBox="0 0 300 380" xmlns="http://www.w3.org/2000/svg" fill="none">
      ${art[id]()}
      <path stroke="#ffefc7" stroke-width="1.6" opacity=".8" d="M26 11H274Q274 26 289 26V354Q274 354 274 369H26Q26 354 11 354V26Q26 26 26 11Z"/>
      <path fill="#ffefc7" d="M13 7l5 6-5 6-5-6Zm274 0 5 6-5 6-5-6ZM13 361l5 6-5 6-5-6Zm274 0 5 6-5 6-5-6Z"/>
    </svg>
  </span>`;
}

const icon = (paths: string) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const pawn = '<path fill="currentColor" stroke="none" d="M12 2a5 5 0 0 0-2.7 9.2C9 14 7.7 16.5 6 17v2h12v-2c-2-.8-3-3-3.3-5.8A5 5 0 0 0 12 2M5 20h14v2H5Z"/>';
const modeIcon = { solo: icon(pawn), together: icon(`<g transform="translate(-2 0) scale(.86)">${pawn}</g><g transform="translate(9 6) scale(.74)">${pawn}</g>`) };
const clock = icon('<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>');
const arrow = icon('<path d="M4 12h16m-7-7 7 7-7 7"/>');
const resume = icon('<path d="M5 9a8 8 0 1 1-.4 5M4 4v6h6"/>');
const settings = icon('<path d="m10 2-.6 2.4-2.1 1.2L5 5l-2 3.5 1.7 1.8v3.4L3 15.5 5 19l2.3-.6 2.1 1.2L10 22h4l.6-2.4 2.1-1.2 2.3.6 2-3.5-1.7-1.8v-3.4L21 8.5 19 5l-2.3.6-2.1-1.2L14 2Z"/><circle cx="12" cy="12" r="3.3"/>');

export function gameBox(game: Listing, api: ShelfApi) {
  const saved = api.saved[game.id] != null;
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.id = game.id;
  button.className = `ps-game${saved ? ' ps-saved' : ''}`;
  button.setAttribute('aria-label', `${saved ? 'Resume' : 'View game:'} ${game.name}`);
  button.innerHTML = `${cover(game.id)}
    <span class="ps-caption">
      <span class="ps-time">${clock}<span></span></span>
      <span class="ps-action">${saved ? `${resume} Resume` : `View game ${arrow}`}</span>
    </span>
    <span class="ps-blurb"></span>`;
  const minutes = /^\s*[\d–—\-\s+]+$/.test(game.minutes) ? `${game.minutes} min` : game.minutes;
  button.querySelector('.ps-time span')!.textContent = minutes;
  const info = button.querySelector('.ps-blurb')!;
  info.id = `ps-info-${game.id}`;
  info.textContent = game.blurb;
  const described = [info.id];
  const needs = keyboardNote(game, api.mode);
  if (needs) {
    const note = document.createElement('span');
    note.className = 'ps-needs';
    note.id = `ps-needs-${game.id}`;
    note.textContent = needs;
    described.push(note.id);
    info.before(note);
  }
  const record = api.awards?.[game.id];
  if (record) {
    const badge = document.createElement('span');
    badge.className = 'ps-record';
    badge.dataset.gold = String(record.gold);
    badge.id = `ps-record-${game.id}`;
    badge.textContent = (record.gold ? '★ ' : '') + record.label;
    if (record.gold) badge.setAttribute('aria-label', 'Gold earned. ' + record.label);
    described.push(badge.id);
    info.before(badge);
  }
  button.setAttribute('aria-describedby', described.join(' '));
  button.onclick = () => api.play(game.id);
  return button;
}

export function shelf(root: HTMLElement, api: ShelfApi): void {
  const page = document.createElement('div');
  page.className = 'ps-shelf';
  page.innerHTML = `<div class="ps-head">
      ${landscape()}
      <h1>${mark()}<span>Pip <em>&amp;</em> Pine</span></h1>
      <button type="button" class="ps-settings" aria-label="Settings" title="Settings">${settings}</button>
      <div class="ps-modes" role="group" aria-label="Players"></div>
    </div>
    <div class="ps-games" role="group" aria-label="Games"></div>`;
  const gear = page.querySelector<HTMLButtonElement>('.ps-settings')!;
  gear.onclick = () => api.settings();
  gear.before(reportButton('ps-report'));
  const modes = page.querySelector('.ps-modes')!;
  const addMode = (mode: Mode, label: string) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-pressed', String(api.mode === mode));
    button.innerHTML = modeIcon[mode];
    button.append(label);
    button.onclick = () => {
      if (api.mode === mode) return;
      api.switchMode(mode);
      root.querySelector<HTMLButtonElement>('.ps-modes [aria-pressed="true"]')?.focus({ preventScroll: true });
    };
    modes.append(button);
  };
  addMode('solo', 'Just me');
  addMode('together', 'Together');
  const games = page.querySelector('.ps-games')!;
  for (const game of api.games) games.append(gameBox(game, api));
  if (api.offline) {
    const status = document.createElement('p');
    status.className = 'ps-offline';
    status.innerHTML = icon('<path d="M6 18a4.5 4.5 0 0 1-.8-9A7 7 0 0 1 19 10a4 4 0 0 1 0 8M9 16l3 3 5-6"/>');
    status.append('Available offline');
    page.append(status);
  }
  root.replaceChildren(page);
}
