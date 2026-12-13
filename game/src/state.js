// Salt & Cinder — run state and rules engine. Pure logic, no DOM:
// the renderer draws this state, input calls these actions, and the
// headless simulation plays whole runs through the same functions.
import { Rng } from './random.js';
import { CARD_DEFS, STARTER_DECK, RELICS, POTIONS, ENEMY_DEFS, ENCOUNTERS, EVENTS } from './cards.js';

let uidCounter = 1;
export function makeCard(id, upgraded = false) {
  return { uid: uidCounter++, id, upgraded };
}
export function cardDef(card) {
  const base = CARD_DEFS[card.id];
  return card.upgraded && base.up ? { ...base, ...base.up } : base;
}
export function cardText(card) {
  const def = cardDef(card);
  return def.text(def);
}

export const FLOORS = 9; // map rows before the boss row

export function createRun(seed) {
  const rng = new Rng(seed);
  const run = {
    seed, rng,
    screen: 'title', // title | map | combat | reward | shop | rest | event | upgrade | remove | win | lose
    hp: 78, maxHp: 78, gold: 60,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    relics: [], potions: ['emberflask'],
    map: generateMap(rng),
    floor: -1, nodeId: null, visited: [],
    combat: null, reward: null, shop: null, event: null,
    message: '', log: [], stats: { battles: 0, cardsPlayed: 0, goldEarned: 0, damageDealt: 0 },
    returnScreen: 'map', // where upgrade/remove pickers go back to
  };
  return run;
}

// Branching map: FLOORS rows of 3-4 rooms, then one boss room. Edges go
// from each room to the nearest rooms in the next row, so every path
// reaches the boss and the choice is which dangers to route through.
export function generateMap(rng) {
  const rows = [];
  for (let f = 0; f < FLOORS; f++) {
    const count = f === 0 ? 3 : rng.int(3, 4);
    const row = [];
    for (let i = 0; i < count; i++) {
      row.push({ id: `${f}-${i}`, floor: f, col: i, type: roomType(rng, f, i), next: [] });
    }
    rows.push(row);
  }
  rows.push([{ id: 'boss', floor: FLOORS, col: 0, type: 'boss', next: [] }]);
  for (let f = 0; f < FLOORS; f++) {
    const cur = rows[f], nxt = rows[f + 1];
    for (const node of cur) {
      if (f === FLOORS - 1) { node.next = ['boss']; continue; }
      const x = cur.length === 1 ? 0.5 : node.col / (cur.length - 1);
      const sorted = [...nxt].sort((a, b) =>
        Math.abs(a.col / (nxt.length - 1) - x) - Math.abs(b.col / (nxt.length - 1) - x));
      node.next = sorted.slice(0, 2).map((n) => n.id);
    }
    // Guarantee every next-row room is reachable from somewhere.
    for (const target of nxt) {
      if (!cur.some((n) => n.next.includes(target.id))) {
        const x = nxt.length === 1 ? 0.5 : target.col / (nxt.length - 1);
        const nearest = [...cur].sort((a, b) =>
          Math.abs(a.col / (cur.length - 1) - x) - Math.abs(b.col / (cur.length - 1) - x))[0];
        nearest.next.push(target.id);
      }
    }
  }
  return rows;
}

function roomType(rng, floor, col = 0) {
  if (floor === 0) return 'battle';
  if (floor === FLOORS - 1) {
    // one guaranteed rest before the boss, the rest of the row varies
    return col === 0 ? 'rest' : rng.weighted([['rest', 3], ['shop', 2], ['battle', 2], ['event', 1]]);
  }
  if (floor === 4) return rng.weighted([['rest', 2], ['shop', 2], ['battle', 2], ['event', 1]]);
  return rng.weighted([
    ['battle', 46], ['event', 16], ['elite', floor >= 3 ? 13 : 0],
    ['rest', 12], ['shop', 9],
  ]);
}

export function nodeById(run, id) {
  for (const row of run.map) for (const node of row) if (node.id === id) return node;
  return null;
}
export function availableNodes(run) {
  if (run.floor < 0) return run.map[0];
  const current = nodeById(run, run.nodeId);
  return current ? current.next.map((id) => nodeById(run, id)) : [];
}

// ---- entering rooms -------------------------------------------------------

export function enterNode(run, node) {
  run.floor = node.floor;
  run.nodeId = node.id;
  run.visited.push(node.id);
  run.message = '';
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    startCombat(run, node.type);
  } else if (node.type === 'shop') {
    run.shop = makeShop(run);
    run.screen = 'shop';
  } else if (node.type === 'rest') {
    run.screen = 'rest';
  } else if (node.type === 'event') {
    run.event = { ...run.rng.pick(EVENTS), resolved: '' };
    run.screen = 'event';
  }
}

function encounterFor(run, kind) {
  if (kind === 'boss') return run.rng.weighted(ENCOUNTERS.boss);
  if (kind === 'elite') return run.rng.weighted(ENCOUNTERS.elite);
  const tier = run.floor <= 2 ? 'early' : run.floor <= 5 ? 'mid' : 'late';
  return run.rng.weighted(ENCOUNTERS[tier]);
}

export function startCombat(run, kind) {
  const rng = run.rng;
  const scale = 1 + run.floor * 0.04; // deeper rooms hit a little harder
  const enemies = encounterFor(run, kind).map((id, i) => {
    const def = ENEMY_DEFS[id];
    const hp = Math.round(rng.int(def.hp[0], def.hp[1]) * (def.boss ? 1 : scale));
    return {
      id, name: def.name, art: def.art, tint: def.tint, elite: !!def.elite, boss: !!def.boss,
      hp, maxHp: hp, block: 0, strength: 0, weak: 0, vuln: 0, brine: 0,
      moveIndex: rng.int(0, def.moves.length - 1), intent: null, slot: i,
    };
  });
  const combat = {
    kind, enemies, turn: 0,
    drawPile: rng.shuffle(run.deck.map((c) => ({ ...c }))),
    hand: [], discard: [], exhaust: [],
    energy: 0, maxEnergy: 3, energyNext: 0,
    playerBlock: 0, playerStrength: 0, playerWeak: 0, playerVuln: 0, playerBrine: 0,
    powers: { thorns: 0, drawPerTurn: 0, energyPerTurn: 0, brinePerTurn: 0, blockPerTurn: 0 },
    firstCardFree: run.relics.includes('inkwell'),
    selected: -1, over: false, won: false,
  };
  run.combat = combat;
  run.screen = 'combat';
  if (run.relics.includes('brasscompass')) combat.playerBlock += 6;
  if (run.relics.includes('emberbead')) combat.playerStrength += 1;
  for (const enemy of enemies) rollIntent(run, enemy);
  startPlayerTurn(run, run.relics.includes('tidecharm') ? 1 : 0);
  log(run, kind === 'boss' ? 'The Archivist Below rises from the stacks.'
    : kind === 'elite' ? `${enemies[0].name} blocks the way.` : 'Something stirs in the floodwater.');
}

function rollIntent(run, enemy) {
  const def = ENEMY_DEFS[enemy.id];
  const move = def.moves[enemy.moveIndex % def.moves.length];
  enemy.moveIndex++;
  enemy.intent = { ...move };
}

export function intentText(enemy) {
  const move = enemy.intent;
  if (!move) return '';
  const dmg = move.kind === 'attack'
    ? Math.max(0, Math.floor((move.value + enemy.strength) * (enemy.weak > 0 ? 0.75 : 1)))
    : 0;
  switch (move.kind) {
    case 'attack': return move.hits > 1 ? `ATK ${dmg}x${move.hits}` : `ATK ${dmg}`;
    case 'defend': return `DEF ${move.value}`;
    case 'buff': return `+${move.value} STR`;
    case 'debuff': return 'DEBUFF';
    case 'brine': return `BRINE ${move.value}`;
    default: return move.label;
  }
}

function log(run, text) {
  run.log.push(text);
  if (run.log.length > 6) run.log.shift();
}

// ---- combat flow ----------------------------------------------------------

export function startPlayerTurn(run, bonusDraw = 0) {
  const c = run.combat;
  c.turn++;
  c.playerBlock = c.turn === 1 ? c.playerBlock : 0;
  if (c.powers.blockPerTurn) c.playerBlock += c.powers.blockPerTurn;
  if (c.powers.brinePerTurn) {
    for (const e of alive(c)) e.brine += c.powers.brinePerTurn;
  }
  c.energy = c.maxEnergy + c.powers.energyPerTurn + c.energyNext;
  c.energyNext = 0;
  drawCards(run, 5 + c.powers.drawPerTurn + bonusDraw);
  c.selected = -1;
}

export function drawCards(run, count) {
  const c = run.combat;
  for (let i = 0; i < count; i++) {
    if (c.hand.length >= 10) return;
    if (c.drawPile.length === 0) {
      if (c.discard.length === 0) return;
      c.drawPile = run.rng.shuffle(c.discard);
      c.discard = [];
    }
    c.hand.push(c.drawPile.pop());
  }
}

export function alive(combat) { return combat.enemies.filter((e) => e.hp > 0); }

export function cardCost(run, card) {
  const c = run.combat;
  if (c && c.firstCardFree) return 0;
  return cardDef(card).cost;
}
export function canPlay(run, index) {
  const c = run.combat;
  if (!c || c.over || index < 0 || index >= c.hand.length) return false;
  return cardCost(run, c.hand[index]) <= c.energy;
}

// Play hand[index]; targetIndex picks the enemy for single-target cards
// (defaults to the first living enemy). Returns an events list the
// renderer turns into floaters and sounds.
export function playCard(run, index, targetIndex = -1) {
  const c = run.combat;
  const events = [];
  if (!canPlay(run, index)) return events;
  const card = c.hand[index];
  const def = cardDef(card);
  c.energy -= cardCost(run, card);
  if (c.firstCardFree) c.firstCardFree = false;
  c.hand.splice(index, 1);
  c.selected = -1;
  run.stats.cardsPlayed++;

  const targets = def.target === 'all' ? alive(c)
    : def.target === 'enemy' ? [pickTarget(c, targetIndex)] : [];
  if (def.dmg) {
    for (const enemy of targets) {
      const hits = def.hits || 1;
      for (let h = 0; h < hits && enemy.hp > 0; h++) {
        let dmg = def.dmg + c.playerStrength;
        if (def.bonusVsBlock && enemy.block > 0) dmg += def.bonusVsBlock;
        if (c.playerWeak > 0) dmg = Math.floor(dmg * 0.75);
        if (enemy.vuln > 0) dmg = Math.floor(dmg * 1.5);
        events.push(damageEnemy(run, enemy, Math.max(0, dmg)));
      }
    }
  }
  for (const enemy of targets) {
    if (def.weak) enemy.weak += def.weak;
    if (def.vuln) enemy.vuln += def.vuln;
    if (def.brine) enemy.brine += def.brine;
  }
  if (def.block) c.playerBlock += def.block;
  if (def.heal) { run.hp = Math.min(run.maxHp, run.hp + def.heal); events.push({ kind: 'heal', amount: def.heal }); }
  if (def.gold) { run.gold += def.gold; run.stats.goldEarned += def.gold; events.push({ kind: 'gold', amount: def.gold }); }
  if (def.energy) c.energy += def.energy;
  if (def.energyNext) c.energyNext += def.energyNext;
  if (def.strength) c.playerStrength += def.strength;
  if (def.thorns) c.powers.thorns += def.thorns;
  if (def.drawPerTurn) c.powers.drawPerTurn += def.drawPerTurn;
  if (def.energyPerTurn) c.powers.energyPerTurn += def.energyPerTurn;
  if (def.brinePerTurn) c.powers.brinePerTurn += def.brinePerTurn;
  if (def.blockPerTurn) c.powers.blockPerTurn += def.blockPerTurn;
  if (def.draw) drawCards(run, def.draw);

  if (def.type === 'power') { /* powers stay in play, card leaves the piles */ }
  else if (def.exhaust) c.exhaust.push(card);
  else c.discard.push(card);
  log(run, `You play ${def.name}${card.upgraded ? '+' : ''}.`);
  checkCombatEnd(run, events);
  return events;
}

function pickTarget(combat, targetIndex) {
  const living = alive(combat);
  if (targetIndex >= 0 && combat.enemies[targetIndex]?.hp > 0) return combat.enemies[targetIndex];
  return living[0];
}

export function damageEnemy(run, enemy, amount) {
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  const dealt = amount - blocked;
  enemy.hp -= dealt;
  run.stats.damageDealt += dealt;
  if (enemy.hp <= 0) log(run, `${enemy.name} dissolves into the flood.`);
  return { kind: 'damage', enemy, amount: dealt, blocked, killed: enemy.hp <= 0 };
}

export function damagePlayer(run, amount) {
  const c = run.combat;
  let dmg = amount;
  if (c.playerVuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(c.playerBlock, dmg);
  c.playerBlock -= blocked;
  const dealt = dmg - blocked;
  run.hp -= dealt;
  return { kind: 'playerDamage', amount: dealt, blocked };
}

export function endTurn(run) {
  const c = run.combat;
  const events = [];
  if (!c || c.over) return events;
  c.discard.push(...c.hand);
  c.hand = [];
  c.selected = -1;
  // Brine ticks on enemies before they act.
  for (const enemy of alive(c)) {
    if (enemy.brine > 0) {
      events.push(damageEnemy(run, enemy, enemy.brine));
      enemy.brine = Math.max(0, enemy.brine - 1);
    }
  }
  if (checkCombatEnd(run, events)) return events;
  for (const enemy of alive(c)) {
    const move = enemy.intent;
    enemy.block = 0;
    if (move.kind === 'attack') {
      const hits = move.hits || 1;
      for (let h = 0; h < hits; h++) {
        let dmg = move.value + enemy.strength;
        if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
        events.push(damagePlayer(run, Math.max(0, dmg)));
        if (c.powers.thorns > 0 && enemy.hp > 0) events.push(damageEnemy(run, enemy, c.powers.thorns));
        if (run.hp <= 0) break;
      }
      log(run, `${enemy.name} uses ${move.label}.`);
    } else if (move.kind === 'defend') {
      enemy.block += move.value;
      log(run, `${enemy.name} gains ${move.value} Block.`);
    } else if (move.kind === 'buff') {
      enemy.strength += move.value;
      log(run, `${enemy.name} grows stronger.`);
    } else if (move.kind === 'debuff') {
      if (move.weak) c.playerWeak += move.weak;
      if (move.vuln) c.playerVuln += move.vuln;
      log(run, `${enemy.name} uses ${move.label}.`);
    } else if (move.kind === 'brine') {
      c.playerBrine += move.value;
      log(run, `${enemy.name} floods you with brine.`);
    }
    if (enemy.weak > 0) enemy.weak--;
    if (enemy.vuln > 0) enemy.vuln--;
    if (run.hp <= 0 || checkCombatEnd(run, events)) return events;
  }
  if (c.playerBrine > 0) {
    events.push(damagePlayer(run, c.playerBrine));
    c.playerBrine = Math.max(0, c.playerBrine - 1);
    if (run.hp <= 0) { checkCombatEnd(run, events); return events; }
  }
  if (c.playerWeak > 0) c.playerWeak--;
  if (c.playerVuln > 0) c.playerVuln--;
  for (const enemy of alive(c)) rollIntent(run, enemy);
  startPlayerTurn(run);
  return events;
}

function checkCombatEnd(run, events) {
  const c = run.combat;
  if (!c || c.over) return true;
  if (run.hp <= 0) {
    run.hp = 0;
    c.over = true;
    run.screen = 'lose';
    return true;
  }
  if (alive(c).length === 0) {
    c.over = true;
    c.won = true;
    run.stats.battles++;
    if (run.relics.includes('barnacleplate')) run.hp = Math.min(run.maxHp, run.hp + 4);
    if (c.kind === 'boss') {
      run.screen = 'win';
    } else {
      run.reward = makeReward(run, c.kind);
      run.screen = 'reward';
    }
    return true;
  }
  return false;
}

export function usePotion(run, index) {
  const c = run.combat;
  const events = [];
  if (!c || c.over || run.screen !== 'combat') return events;
  const id = run.potions[index];
  if (!id) return events;
  run.potions.splice(index, 1);
  if (id === 'emberflask') for (const e of alive(c)) events.push(damageEnemy(run, e, 14));
  if (id === 'salttonic') { run.hp = Math.min(run.maxHp, run.hp + 16); events.push({ kind: 'heal', amount: 16 }); }
  if (id === 'surgedraught') { c.energy += 2; drawCards(run, 2); }
  log(run, `You use ${POTIONS[id].name}.`);
  checkCombatEnd(run, events);
  return events;
}

// ---- rewards, shop, rest, events ------------------------------------------

function randomCardId(run, rarityBias = 0) {
  const pool = Object.entries(CARD_DEFS).filter(([, d]) => d.rarity !== 'starter');
  const rarity = run.rng.weighted([
    ['common', 58], ['uncommon', 32 + rarityBias], ['rare', 10 + rarityBias],
  ]);
  const choices = pool.filter(([, d]) => d.rarity === rarity).map(([id]) => id);
  return run.rng.pick(choices.length ? choices : pool.map(([id]) => id));
}
function randomRelic(run) {
  const owned = new Set(run.relics);
  const pool = Object.keys(RELICS).filter((id) => !owned.has(id));
  return pool.length ? run.rng.pick(pool) : null;
}
function randomPotion(run) { return run.rng.pick(Object.keys(POTIONS)); }

function makeReward(run, kind) {
  let gold = kind === 'elite' ? run.rng.int(35, 55) : run.rng.int(14, 28);
  if (run.relics.includes('saltpurse')) gold += 8;
  const cards = [];
  while (cards.length < 3) {
    const id = randomCardId(run, kind === 'elite' ? 14 : 0);
    if (!cards.includes(id)) cards.push(id);
  }
  return {
    gold, cards,
    relic: kind === 'elite' ? randomRelic(run) : null,
    potion: run.potions.length < 3 && run.rng.chance(0.4) ? randomPotion(run) : null,
    claimed: false,
  };
}

export function claimReward(run, cardId) {
  const reward = run.reward;
  if (!reward || reward.claimed) return;
  reward.claimed = true;
  run.gold += reward.gold;
  run.stats.goldEarned += reward.gold;
  if (cardId) run.deck.push(makeCard(cardId));
  if (reward.relic) run.relics.push(reward.relic);
  if (reward.potion && run.potions.length < 3) run.potions.push(reward.potion);
  run.reward = null;
  run.combat = null;
  run.screen = 'map';
}

function makeShop(run) {
  const discount = run.relics.includes('captainskey') ? 0.75 : 1;
  const price = (base) => Math.round(base * discount);
  const cards = [];
  while (cards.length < 5) {
    const id = randomCardId(run, 6);
    if (cards.some((c) => c.id === id)) continue;
    const rarity = CARD_DEFS[id].rarity;
    cards.push({ id, price: price(rarity === 'rare' ? 150 : rarity === 'uncommon' ? 95 : 55), sold: false });
  }
  const relicId = randomRelic(run);
  return {
    cards,
    relic: relicId ? { id: relicId, price: price(160), sold: false } : null,
    potion: { id: randomPotion(run), price: price(45), sold: false },
    removePrice: price(70), removed: false,
  };
}

export function buyShopItem(run, kind, index) {
  const shop = run.shop;
  if (!shop) return false;
  if (kind === 'card') {
    const item = shop.cards[index];
    if (!item || item.sold || run.gold < item.price) return false;
    run.gold -= item.price; item.sold = true;
    run.deck.push(makeCard(item.id));
  } else if (kind === 'relic') {
    if (!shop.relic || shop.relic.sold || run.gold < shop.relic.price) return false;
    run.gold -= shop.relic.price; shop.relic.sold = true;
    run.relics.push(shop.relic.id);
  } else if (kind === 'potion') {
    if (shop.potion.sold || run.gold < shop.potion.price || run.potions.length >= 3) return false;
    run.gold -= shop.potion.price; shop.potion.sold = true;
    run.potions.push(shop.potion.id);
  }
  return true;
}

export function restHeal(run) {
  const amount = Math.round(run.maxHp * 0.3) + (run.relics.includes('gullfeather') ? 12 : 0);
  run.hp = Math.min(run.maxHp, run.hp + amount);
  run.screen = 'map';
  return amount;
}

export function applyEventChoice(run, index) {
  const event = run.event;
  if (!event || event.resolved) return;
  const choice = event.choices[index];
  const fx = choice.effect;
  if (fx.buyRelic && run.gold < fx.buyRelic) { run.message = 'Not enough gold.'; return; }
  const notes = [];
  if (fx.buyRelic) { run.gold -= fx.buyRelic; const r = randomRelic(run); if (r) { run.relics.push(r); notes.push(`Gained ${RELICS[r].name}.`); } }
  if (fx.heal) { run.hp = Math.min(run.maxHp, run.hp + fx.heal); notes.push(`Healed ${fx.heal} HP.`); }
  if (fx.hp) { run.hp += fx.hp; notes.push(`Lost ${-fx.hp} HP.`); }
  if (fx.gold) { run.gold += fx.gold; run.stats.goldEarned += fx.gold; notes.push(`Gained ${fx.gold} gold.`); }
  if (fx.rareCard) { const id = run.rng.pick(Object.keys(CARD_DEFS).filter((k) => CARD_DEFS[k].rarity === 'rare')); run.deck.push(makeCard(id)); notes.push(`Added ${CARD_DEFS[id].name} to your deck.`); }
  if (fx.randomCard) { const id = randomCardId(run); run.deck.push(makeCard(id)); notes.push(`Added ${CARD_DEFS[id].name} to your deck.`); }
  if (fx.upgradeRandom) {
    const upgradable = run.deck.filter((c) => !c.upgraded);
    if (upgradable.length) { const card = run.rng.pick(upgradable); card.upgraded = true; notes.push(`Upgraded ${CARD_DEFS[card.id].name}.`); }
  }
  if (fx.potion && run.potions.length < 3) { const p = randomPotion(run); run.potions.push(p); notes.push(`Gained ${POTIONS[p].name}.`); }
  if (run.hp <= 0) { run.hp = 0; run.screen = 'lose'; return; }
  event.resolved = notes.join(' ') || 'You walk on, boots full of seawater.';
}

export function upgradeCard(run, uid) {
  const card = run.deck.find((c) => c.uid === uid);
  if (card && !card.upgraded) card.upgraded = true;
}
export function removeCard(run, uid) {
  const i = run.deck.findIndex((c) => c.uid === uid);
  if (i >= 0 && run.deck.length > 5) run.deck.splice(i, 1);
}

export function score(run) {
  return run.stats.battles * 120 + run.stats.damageDealt + run.stats.goldEarned
    + run.deck.length * 10 + run.relics.length * 80 + (run.screen === 'win' ? 1000 + run.hp * 10 : 0);
}
