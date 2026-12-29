// Five places down the river country, two acts each and a machine at the end of the second. Every
// act has a sluice that running straight on will not climb. Each second act has its own gadget.
import { pen, type Level } from './level';

function lagoon(): Level {
  const p = pen('lagoon', 'Shell Lagoon', 'lagoon', 'Hills give speed. When a climb beats you, stand still, hold down, then let go.');
  // First lesson: a knee-high step that only asks for a jump.
  p.flat(420).pearls(-200, 24, 5).sign('Tap the right side to jump', -250, 270).step(-48).flat(220).pearls(-170, 24, 4).step(48).flat(60);
  p.hill(320, 120).flat(160).hill(280, -100).pearls(-180, 40, 4);
  p.flat(260).foe('crab', -100).pearls(-200, 24, 3);
  // A loop, with a water jet to carry you in.
  p.flat(120).booster(-60).flat(240).loop(84);
  p.flat(200);
  // Spring up to the high boards, or stay by the water.
  p.spring(40).ledge(170, 200, 520).ledge(780, 220, 420);
  p.pearls(260, 226, 10).pearls(820, 250, 8).big(1150, 270).booster(560, 200);
  p.flat(480).foe('crab', -120).flat(320).thorns(-60).pearls(-240, 24, 4).flat(400);
  p.post(-300).sign('Hold the jump to fly farther', -220, 250);
  p.arc(-10, 30, 150, 70).gap(130).flat(300).pearls(-200, 24, 4);
  p.hill(300, 140).flat(200).foe('crab', -60);
  p.arc(0, 40, 170, 80).gap(150).flat(460).shield(-300);
  p.sluice();
  p.post(-60).flat(160).hill(520, 190).pearls(-400, 30, 8, 40);
  p.flat(200).kicker(220, -90).pearls(20, 30, 6).big(150, 90).gap(180, 90).flat(420).foe('crab', -200);
  p.flat(160).loop(84);
  p.flat(300).spring(-80).ledge(30, 190, 360).big(300, 220).pearls(80, 216, 6);
  p.flat(520).thorns(-220).flat(300).pool(500, 130);
  p.flat(400).pearls(-260, 24, 6);
  p.flat(200).big(-90, 130).spring(-90, 0, -Math.PI / 2, 560).flat(300);
  p.arc(0, 40, 160, 80).gap(140).flat(200).big(120, 24).flat(300);
  return p.done();
}

function reeds(): Level {
  const p = pen('reeds', 'Whispering Reeds', 'reeds', 'Under water, tap to paddle. Catch bubbles before your breath runs out.');
  p.flat(380).pearls(-160, 24, 4).hill(260, 90).flat(200).foe('frog', -80);
  p.flat(160).ledge(-60, 90, 300).pearls(0, 116, 6).ledge(330, 170, 420).pearls(370, 196, 9).big(700, 210);
  p.flat(700).thorns(-360).foe('crab', -120);
  p.flat(120).pool(700);
  p.post(-20).flat(260).foe('frog', -100);
  p.arc(0, 40, 170, 80).gap(150).flat(340).loop(80);
  p.flat(200).booster(-80).flat(220).kicker(200, -80).ledge(120, 60, 500).pearls(180, 90, 9).big(560, 100);
  p.gap(170, 80).flat(520).foe('crab', -260).thorns(-90);
  p.flat(300).shield(-160);
  p.sluice();
  p.post(-60).flat(100).hill(480, 190).flat(200).foe('frog', -60);
  p.pool(1000, 190).big(-640, 40).thorns(-820, 32, -190).thorns(-480, 32, -190);
  p.flat(300).spring(-60).ledge(60, 190, 380).pearls(120, 216, 8).big(380, 230);
  p.flat(520).foe('frog', -200);
  p.arc(0, 40, 190, 90).gap(170).flat(260).big(100, 24).flat(240).post(-100);
  p.hill(300, 100).flat(200).foe('gull', 0, 90).flat(300);
  p.arc(0, 40, 160, 80).gap(140).flat(420);
  return p.done();
}

function cliffs(): Level {
  const p = pen('cliffs', 'Kite Cliffs', 'cliffs', 'Roll downhill to fly. Something is winding itself up further on.');
  p.flat(400).pearls(-200, 24, 5).hill(420, 220).pearls(-260, 90, 6, 40).flat(120);
  p.kicker(200, -100).pearls(30, 40, 5, 36).big(130, 110).gap(200, 100).flat(360);
  p.foe('gull', -100, 110).flat(200).spring(-60);
  p.ledge(80, 210, 340).ledge(500, 250, 340).ledge(920, 210, 300).pearls(140, 236, 6).pearls(560, 276, 6).big(760, 300);
  p.flat(520).foe('crab', -200).arc(0, 40, 150, 80).gap(130).flat(320).thorns(-140).flat(320);
  p.post(-20).hill(380, -130).flat(160).foe('gull', -40, 100);
  p.arc(0, 40, 180, 80).gap(160).flat(300).hill(460, 240).flat(140).loop(92);
  p.flat(240).arc(0, 40, 170, 80).gap(150).flat(420).shield(-260).foe('frog', -100);
  p.sluice();
  p.post(-60).flat(200).spring(-40, 0, -Math.PI / 3.2, 640).gap(240).flat(480).big(-380, 150).pearls(-440, 120, 6);
  p.hill(520, 210).pearls(-380, 100, 6, 40).flat(160);
  p.kicker(210, -90).gap(210, 90).flat(300).thorns(-120).flat(260).big(-160, 24);
  p.flat(200).foe('gull', -60, 80).flat(300).big(-200, 120).spring(-200, 0, -Math.PI / 2, 540);
  p.deck(); // the winch waits at the end of the next act now
  return p.done();
}

function millworks(): Level {
  const p = pen('millworks', 'The Old Millworks', 'millworks', 'Water jets and loops. Bristling puffers bite even a rolling otter.');
  p.flat(320).booster(-60).pearls(20, 24, 8, 40).flat(420).loop(92);
  p.flat(260).thorns(-90).foe('puffer', 120, 50).flat(320);
  p.arc(0, 40, 160, 80).gap(140).flat(260).spring(-60);
  p.ledge(90, 200, 560).pearls(140, 226, 12).booster(360, 200).ledge(750, 240, 440).pearls(800, 266, 9).big(1100, 290);
  p.flat(620).foe('crab', -400).foe('crab', -200).thorns(-90);
  p.flat(400).post(-200);
  p.pool(800, 160).thorns(-600, 32, -160).big(-520, 40);
  p.flat(260).booster(-40).flat(260).kicker(230, -110).gap(260, 110).pearls(-230, 190, 6, 36).big(-120, 210).flat(460).foe('puffer', -200, 60);
  p.flat(200).loop(96);
  p.flat(300).thorns(-200).arc(0, 40, 170, 80).gap(150).flat(360).shield(-200);
  p.sluice();
  p.post(-60).flat(100).hill(500, 190).booster(-20).flat(420).loop(84);
  // A post before the end stretch: two pits, where slow runners fell most.
  p.flat(140).foe('puffer', -100, 44).post(0, true).flat(340).thorns(-60);
  p.arc(0, 40, 180, 90).gap(170).flat(140).arc(0, 40, 160, 80).flat(100).gap(150).flat(300).big(-180, 24);
  p.flat(200).spring(-60).ledge(60, 190, 360).pearls(100, 216, 8).big(330, 224);
  p.flat(560).foe('crab', -260).post(-80).flat(300);
  return p.done();
}

function moonfalls(): Level {
  const p = pen('moonfalls', 'Moonfalls', 'moonfalls', 'Everything at once. The pike waits one act further on.');
  p.flat(380).pearls(-200, 24, 5).hill(400, 200).flat(100).kicker(210, -100).gap(200, 100).flat(360).foe('frog', -120);
  p.flat(160).loop(92);
  p.flat(240).spring(-60).ledge(80, 210, 420).pearls(130, 236, 8).ledge(580, 250, 380).booster(640, 250).pearls(700, 276, 8).big(930, 300);
  p.flat(540).foe('puffer', -340, 46).thorns(-120);
  p.flat(120).arc(0, 40, 170, 80).gap(150).flat(300).post(-200);
  p.pool(900, 200).thorns(-700, 32, -200).thorns(-420, 32, -200).big(-560, -90);
  p.flat(260).foe('gull', -60, 100).flat(300);
  p.sluice();
  p.post(-60).flat(120).hill(520, 230).booster(-10).flat(420).loop(100);
  p.flat(200).thorns(-70).arc(0, 40, 190, 90).gap(180).flat(150).arc(0, 40, 170, 80).flat(100).gap(160).flat(360).big(-220, 24);
  p.foe('crab', -100).shield(40).flat(300);
  p.sluice();
  p.post(-60).flat(120).hill(440, 190).flat(160).kicker(200, -90).gap(220, 90).pearls(-190, 170, 5, 34).big(-100, 190).flat(400);
  p.foe('frog', -150).flat(200).big(-90, 130).spring(-90, 0, -Math.PI / 2, 560).flat(220);
  p.deck(); // and the pike one act further on
  return p.done();
}

// Second lagoon act: clams that fling him to the high boards. Hold jump to fly higher.
function shallows(): Level {
  const p = pen('lagoon-2', 'Clam Shallows', 'lagoon', 'Land on a clam to bounce. Hold jump for a bigger one.', 2);
  p.flat(400).pearls(-200, 24, 5).sign('Clams bounce. Hold jump to go higher', -80, 300);
  p.gadget('clam', 160, 48, 28).ledge(330, 180, 380).pearls(360, 206, 11).big(620, 230).flat(760);
  p.hill(300, 110).flat(120).gadget('clam', 0, 48, 28).arc(60, 90, 200, 110, 6).flat(380).foe('crab', -80);
  p.flat(100).arc(0, 40, 170, 80).gap(150).flat(360).shield(-220);
  p.gadget('clam', -100, 48, 28).ledge(20, 190, 300).ledge(420, 260, 300).gadget('clam', 260, 48, 28).pearls(60, 214, 7).pearls(460, 286, 7).big(690, 310);
  p.flat(800).thorns(-260).post(-100);
  p.flat(120).pool(420, 130).big(-520, 30);
  p.flat(260).loop(84).flat(200);
  p.sluice();
  p.post(-60).flat(120).hill(440, 170).flat(120).gadget('clam', 0, 48, 28).big(150, 150).pearls(60, 110, 5, 40).flat(420);
  p.arc(0, 40, 180, 80).gap(160).flat(360).foe('crab', -160).post(-60);
  p.flat(200).gadget('clam', -60, 48, 28).big(60, 170).flat(300);
  p.arena('crab');
  return p.done();
}

// Second reeds act: lily pads that sink a moment after he lands. Keep moving.
function lilies(): Level {
  const p = pen('reeds-2', 'Lily Deeps', 'reeds', 'Lily pads sink a moment after you land. Keep hopping.', 2);
  p.flat(400).pearls(-200, 24, 4).sign('Lily pads sink: hop on!', -150, 330);
  p.lily(20).lily(170, 10).arc(0, 40, 320, 60, 7).gap(320).flat(360).foe('frog', -100);
  p.flat(200).lily(-40, 80).lily(120, 140).lily(290, 190, 140).pearls(310, 216, 5).big(370, 250).flat(700).thorns(-260);
  p.post(-120).hill(300, 120).flat(200).foe('crab', -60);
  p.lily(20).lily(180, 30).lily(340).big(236, 110).gap(480).flat(420).shield(-280);
  p.flat(100).pool(700, 160).thorns(-520, 32, -160).big(-420, 40);
  p.flat(240).post(-60).loop(80).flat(160);
  p.sluice();
  p.post(-60).flat(200).lily(30).lily(190, 40).lily(350, 10).pearls(60, 60, 12, 36).gap(490).flat(300).big(-200, 24);
  p.hill(420, 160).flat(200).foe('frog', -80).arc(0, 40, 170, 80).gap(150).flat(300);
  p.lily(20, -10).arc(0, 40, 180, 70).gap(180).flat(300).big(-160, 24).post(-60);
  p.flat(300);
  p.arena('frog');
  return p.done();
}

// Second cliffs act: updrafts over gaps far too wide to jump.
function updrafts(): Level {
  const p = pen('cliffs-2', 'Gale Steps', 'cliffs', 'Run into the rising wind and steer: it carries you over.', 2);
  p.flat(400).pearls(-200, 24, 5).sign('Ride the wind: keep going', -200, 330);
  p.gadget('wind', 0, 360, 380, -260).pearls(40, 110, 8, 40).gap(360).flat(400).foe('crab', -100);
  p.hill(360, -120).flat(200).foe('gull', -60, 110);
  p.gadget('wind', 0, 420, 380, -260).big(200, 140).pearls(40, 110, 9, 40).gap(420, -60).flat(420).shield(-280);
  p.gadget('wind', -200, 130, 420).ledge(-40, 260, 420).pearls(-10, 286, 10).big(330, 310).flat(520).post(-80);
  p.hill(420, 220).flat(160).loop(92).flat(200);
  p.arc(0, 40, 170, 80).gap(150).flat(380).thorns(-140);
  p.sluice();
  p.post(-60).flat(200).gadget('wind', 0, 480, 380, -260).pearls(60, 110, 10, 40).big(240, 150).gap(480).flat(400);
  p.flat(200).foe('frog', -80).gadget('wind', 0, 120, 380).ledge(100, 250, 300).big(330, 300).flat(500).post(-100);
  p.kicker(200, -90).gadget('wind', 0, 300, 380, -260).gap(300, 90).flat(300).big(-160, 24);
  p.flat(200);
  p.arena('winch');
  return p.done();
}

// Second millworks act: stampers. Wait for the lift, then go.
function stamps(): Level {
  const p = pen('millworks-2', 'Stamping Hall', 'millworks', 'Stampers rattle before they fall. Wait, then run under.', 2);
  p.flat(420).pearls(-200, 24, 5).sign('Wait for the stamper to lift', -100, 300);
  p.gadget('stamper', 240, 40, 90).pearls(160, 24, 6, 40).flat(560);
  p.booster(-60).flat(200).loop(92).flat(200);
  p.gadget('stamper', 100, 40, 90).gadget('stamper', 340, 40, 90).pearls(130, 24, 9).big(230, 30).flat(520).post(-160);
  p.flat(120).arc(0, 40, 170, 80).gap(150).flat(300).spring(-60).ledge(90, 200, 500).pearls(130, 226, 11).big(560, 250).flat(720).foe('crab', -200);
  p.hill(300, 130).flat(160).gadget('stamper', 0, 40, 90).big(150, 24).flat(360).shield(-60);
  p.pool(600, 150).thorns(-440, 32, -150).big(-340, 40);
  p.flat(300).post(-80).gadget('stamper', 0, 40, 90).flat(300);
  p.sluice();
  p.post(-60).flat(120).hill(440, 170).booster(-20).flat(360).loop(96).flat(200);
  // Over the stampers by the gantry, or under them.
  p.spring(-20).ledge(60, 190, 400).pearls(100, 216, 9).gadget('stamper', 60, 40, 90).gadget('stamper', 300, 40, 90).pearls(90, 24, 8).flat(480).foe('puffer', 0, 60).flat(160);
  p.arc(0, 40, 180, 90).gap(170).flat(360).big(-200, 24).post(-60);
  p.flat(240);
  p.arena('grinder');
  return p.done();
}

// Second moonfalls act: moonlight that makes him weigh next to nothing, and the pike at the end.
function moonlight(): Level {
  const p = pen('moonfalls-2', 'The Pike’s Weir', 'moonfalls', 'In moonlight you float: one jump goes a very long way.', 2);
  p.flat(400).pearls(-200, 24, 5).sign('Moonlight: jump and float', -150, 330);
  p.gadget('moon', -100, 560, 460, -200).arc(20, 60, 280, 150, 8).gap(320).flat(400).foe('frog', -100);
  p.flat(200).gadget('moon', -60, 760, 560, -100).ledge(150, 210, 260).ledge(520, 300, 260).pearls(180, 236, 6).pearls(550, 326, 6).big(740, 360).flat(760).post(-40);
  p.hill(380, 180).flat(120).loop(92).flat(200);
  p.gadget('moon', -100, 700, 520, -260).big(220, 160).arc(20, 60, 400, 170, 9).gap(440).flat(420).shield(-260);
  p.gadget('stamper', -100, 40, 90).flat(260).foe('puffer', -40, 60);
  p.sluice();
  p.post(-60).flat(120).pool(700, 180).thorns(-520, 32, -180).big(-420, 30);
  p.flat(240).gadget('moon', -40, 620, 500, -200).thorns(100, 160).arc(20, 60, 300, 150, 7).flat(520).big(-200, 24).post(-40);
  p.hill(440, 180).flat(120).kicker(200, -90).gadget('moon', -60, 520, 460, -260).big(150, 190).gap(300, 90).flat(400);
  p.sluice();
  p.post(-60).flat(240);
  p.arena('pike');
  return p.done();
}

export const levels: Level[] = [lagoon(), shallows(), reeds(), lilies(), cliffs(), updrafts(), millworks(), stamps(), moonfalls(), moonlight()];
export const levelById = (id: string) => levels.find((l) => l.id === id);
export const places: Record<Level['theme'], string> = { lagoon: 'Shell Lagoon', reeds: 'Whispering Reeds', cliffs: 'Kite Cliffs', millworks: 'The Old Millworks', moonfalls: 'Moonfalls' };
