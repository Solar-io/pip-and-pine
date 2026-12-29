// The thirty reefs. Eight cells to a row:
//   .  open water      p  fan shell       g  gold crab
//   m  clam (drops a power-up)            o  sun (drops one, and cracks its linked shells)
//   r  rock shell (two hits)              u  urchin shell (lets an urchin fall when it breaks)

/** How an orange sun's shock travels. */
export type Links = 'across' | 'slant' | 'both';
export type Power = 'multi' | 'wide' | 'catch' | 'drill' | 'shield' | 'slow';
export type Board = {
  name: string;
  rows: string[];
  /** How this reef links its suns, where it differs from its group. */
  links?: Links;
  /** Rows that drift from side to side. Their end columns are always open water. */
  drift?: number[];
  /** Hits a boss takes. Only every tenth reef has one. */
  boss?: number;
};
export type Group = {
  id: 'shoals' | 'kelp' | 'urchins' | 'stones' | 'currents' | 'abyss';
  name: string;
  links: Links;
  /** What is new here. */
  brings: string;
};

export const PER_GROUP = 5;
export const groups: readonly Group[] = [
  { id: 'shoals', name: 'Sunlit shoals', links: 'across', brings: 'Rock shells and the rising tide' },
  { id: 'kelp', name: 'Kelp arches', links: 'slant', brings: 'Shells that drift, and Old Snapper' },
  { id: 'urchins', name: 'Urchin beds', links: 'across', brings: 'Falling urchins' },
  { id: 'stones', name: 'Stone gardens', links: 'both', brings: 'Walls of rock, and the Stone Turtle' },
  { id: 'currents', name: 'Racing currents', links: 'slant', brings: 'Drifting rows full of urchins' },
  { id: 'abyss', name: 'Lantern abyss', links: 'both', brings: 'Everything at once, and the Lantern Queen' },
];

const B = (name: string, rows: string[], extra: Partial<Board> = {}): Board => ({ name, rows, ...extra });

export const boards: readonly Board[] = [
  // Sunlit shoals. The first three are the three reefs of the earlier game, unchanged.
  B('First Light', ['...mm...', '.pmggmp.', 'pmgoogmp', 'ggp..pgg', '.p....p.']),
  B('Slant Garden', ['g..pp..g', 'pg.oo.gp', '.mgppgm.', '..goog..', '.pm..mp.', 'mg....gm'], { links: 'slant' }),
  B('Deep Lattice', ['..poop..', '.pmoomp.', 'pg.oo.gp', 'og.oo.go', '.pmggmp.', '..g..g..', 'm..pp..m'], { links: 'both' }),
  B('Pebble Step', ['r......r', 'pr.mm.rp', '.prggrp.', '..poop..', 'g.m..m.g']),
  B('Coral Crown', ['r..rr..r', 'rm.pp.mr', 'pggoogpp', '.pmggmp.', '..p..p..']),
  // Kelp arches.
  B('Swaying Fronds', ['.pmggmp.', '.gpoopg.', '.mgppgm.', '.pg..gp.', '.p....p.'], { drift: [1, 3] }),
  B('Two Tides', ['.rpmmpr.', 'pg....gp', '.pgoogp.', 'gm....mg', '.rpggpr.'], { drift: [0, 2, 4] }),
  B('Kelp Gate', ['rr....rr', '.pgmmgp.', 'r.poop.r', '.gmrrmg.', 'p.p..p.p'], { drift: [1, 3] }),
  B('Ribbon Dance', ['.gmppmg.', '.rgoogr.', '.pmrrmp.', '.goppog.', '.m.gg.m.'], { drift: [0, 1, 2, 3, 4] }),
  B('Old Snapper', ['........', '........', '........', 'r.pmmp.r', 'pg.oo.gp', '.m.pp.m.'], { boss: 10 }),
  // Urchin beds.
  B('Prickle Patch', ['p.u..u.p', 'gmpggpmg', '.pgoogp.', 'u..mm..u', '.p....p.']),
  B('Needle Lane', ['..umpu..', '.pgoogp.', 'mr.uu.rm', 'pg.pp.gp', 'g..mm..g']),
  B('Spiny Arch', ['ruppppur', 'pm....mp', 'g.uoou.g', 'r.gmmg.r', 'p.p..p.p']),
  B('Thorn Drift', ['.pumpup.', 'rg.oo.gr', '.mpuupm.', 'gr.pp.rg', '.pg..gp.'], { drift: [0, 2, 4] }),
  B('Urchin Court', ['u.rmmr.u', '.pgoogp.', 'ur.uu.ru', 'mgpggpgm', '..r..r..']),
  // Stone gardens.
  B('Low Wall', ['pmgoogmp', 'rrr..rrr', '.pmggmp.', 'g.r..r.g', 'm......m']),
  B('Stone Stair', ['rmp.....', 'grmp..om', 'pgrmo.gp', '.pgrmmg.', '..pgrrp.', 'u..pg..u']),
  B('Vault', ['rrrrrrrr', 'r.mooo.r', 'r.pggp.r', 'r.m..m.r', '..p..p..']),
  B('Sunken Keep', ['r.r..r.r', 'rmrrrrmr', 'rgoooogr', '.pumpup.', 'r.p..p.r']),
  B('Stone Turtle', ['........', '........', '........', 'rr.mm.rr', '.rgoogr.', 'pm.uu.mp'], { boss: 14 }),
  // Racing currents.
  B('Cross Current', ['.pumpup.', '.ggoogg.', '.mrpprm.', '.gu..ug.', '.pmggmp.'], { drift: [0, 1, 2, 3, 4] }),
  B('Eddy', ['.rumpur.', 'gp....pg', '.moooom.', 'pu....up', '.rgmmgr.'], { drift: [0, 2, 4] }),
  B('Whirl', ['..rmmr..', '.ruoour.', '.mgrrgm.', '.puggup.', '..pmmp..', '.r.pp.r.'], { drift: [1, 2, 3, 4] }),
  B('Race Gate', ['rrumpurr', '.gpoopg.', 'um.rr.mu', '.rgppgr.', 'p.m..m.p'], { drift: [1, 3] }),
  B('Riptide', ['.urmmru.', '.rgoogr.', '.pmuump.', '.grppgr.', '.umrrmu.'], { drift: [0, 1, 2, 3, 4] }),
  // Lantern abyss.
  B('Glow Steps', ['o..rr..o', 'gm.uu.mg', 'rpgmmgpr', '.urppru.', '..goog..']),
  B('Jelly Hall', ['.rumpur.', 'r.oggo.r', '.rmrrmr.', 'u.pmmp.u', '.g.rr.g.'], { drift: [0, 2, 4] }),
  B('Black Pearl', ['rurmmrur', 'rmo..omr', 'u.rrrr.u', 'pgmuumgp', 'r.p..p.r']),
  B('Last Lanterns', ['.rmoomr.', '.urggru.', '.mrpprm.', '.gurrug.', '.pmoomp.', '.r.uu.r.'], { drift: [0, 2, 4] }),
  B('Lantern Queen', ['........', '........', '........', 'rm.oo.mr', 'urgmmgru', '.p.uu.p.'], { boss: 18 }),
];
