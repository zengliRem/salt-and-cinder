// Salt & Cinder — screenshot staging (?shot=combat|map|reward|boss).
// Each scene builds a real mid-run state through the rules engine
// (deck, relics, combat, rewards) so screenshots show the game itself.
import { makeCard, startCombat, nodeById } from './state.js';
import { ENEMY_DEFS } from './cards.js';

function enrichRun(run) {
  run.deck.push(
    makeCard('riptide'), makeCard('anchordrop'), makeCard('ebbflow', true),
    makeCard('emberheart'), makeCard('brinedart'), makeCard('maelstrom'),
    makeCard('jab', true), makeCard('kelpwall'),
  );
  run.relics = ['brasscompass', 'emberbead', 'saltpurse'];
  run.potions = ['emberflask', 'surgedraught'];
  run.gold = 148;
  run.hp = 54;
}

function setEnemy(enemy, id, hp, intentIndex, extra = {}) {
  const def = ENEMY_DEFS[id];
  Object.assign(enemy, {
    id, name: def.name, art: def.art, tint: def.tint, elite: !!def.elite, boss: !!def.boss,
    hp, maxHp: def.hp[1], intent: { ...def.moves[intentIndex % def.moves.length] },
  }, extra);
}

export function stageShot(run, shot) {
  if (shot === 'map') {
    enrichRun(run);
    // walk a plausible route down the first five floors
    let node = run.map[0][1];
    run.visited = [node.id];
    for (let f = 0; f < 4; f++) {
      node = nodeById(run, node.next[0]);
      run.visited.push(node.id);
    }
    run.floor = node.floor;
    run.nodeId = node.id;
    run.screen = 'map';
    return;
  }
  if (shot === 'reward') {
    enrichRun(run);
    run.floor = 5;
    run.reward = {
      gold: 47, cards: ['stormtrident', 'deepcurrent', 'leechbarb'],
      relic: 'inkwell', potion: 'salttonic', claimed: false,
    };
    run.screen = 'reward';
    return;
  }
  // combat (cover) and boss share the combat staging
  enrichRun(run);
  run.floor = shot === 'boss' ? 9 : 5;
  startCombat(run, shot === 'boss' ? 'boss' : 'battle');
  const c = run.combat;
  if (shot === 'boss') {
    run.hp = 41;
    setEnemy(c.enemies[0], 'archivist', 96, 0, { strength: 2, vuln: 2, brine: 5 });
    c.enemies.length = 1;
    c.turn = 6;
    c.hand = [makeCard('stormtrident'), makeCard('ebbflow', true), makeCard('lastpage'),
      makeCard('brace', true), makeCard('brinedart')];
    c.energy = 3;
    c.playerBlock = 8;
    c.playerStrength = 3;
    c.powers.drawPerTurn = 1;
    run.log = ['The Archivist Below uses Rewrite.', 'You play Ember Heart.', 'Brine ticks for 5.'];
  } else {
    // two enemies so intents, targeting and area cards all read at once
    while (c.enemies.length < 2) c.enemies.push({ ...c.enemies[0], slot: c.enemies.length });
    c.enemies.length = 2;
    setEnemy(c.enemies[0], 'brute', 38, 0, { vuln: 1 });
    c.enemies[0].slot = 0;
    setEnemy(c.enemies[1], 'scribe', 24, 0, { brine: 4, block: 6 });
    c.enemies[1].slot = 1;
    c.turn = 3;
    c.hand = [makeCard('maelstrom'), makeCard('anchordrop'), makeCard('ebbflow', true),
      makeCard('emberheart'), makeCard('jab', true)];
    c.energy = 2;
    c.playerBlock = 11;
    c.playerStrength = 2;
    run.log = ['Kelp Brute uses Slam.', 'You play Salt Ward.', 'Drowned Scribe floods you with brine.'];
  }
  c.drawPile = run.deck.slice(0, 9).map((card) => ({ ...card }));
  c.discard = run.deck.slice(9, 14).map((card) => ({ ...card }));
  run.screen = 'combat';
}
