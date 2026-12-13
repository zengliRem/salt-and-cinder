// Salt & Cinder — card, relic, potion, enemy and event definitions.
// Every name, creature and effect here is original to this game.
//
// Card fields: cost, type (attack/skill/power), rarity, target
// (enemy/all/none), text(upgraded) for the card face, and the effect
// numbers the combat engine reads. `up` overrides fields when upgraded.

export const CARD_DEFS = {
  jab: {
    name: 'Harpoon Jab', cost: 1, type: 'attack', rarity: 'starter', target: 'enemy',
    dmg: 6, up: { dmg: 9 }, icon: 'harpoon',
    text: (c) => `Deal ${c.dmg} damage.`,
  },
  brace: {
    name: 'Brace', cost: 1, type: 'skill', rarity: 'starter', target: 'none',
    block: 5, up: { block: 8 }, icon: 'shield',
    text: (c) => `Gain ${c.block} Block.`,
  },
  flare: {
    name: 'Lantern Flare', cost: 1, type: 'attack', rarity: 'starter', target: 'enemy',
    dmg: 4, weak: 1, up: { dmg: 6, weak: 2 }, icon: 'lantern',
    text: (c) => `Deal ${c.dmg} damage. Apply ${c.weak} Weak.`,
  },
  saltward: {
    name: 'Salt Ward', cost: 1, type: 'skill', rarity: 'starter', target: 'none',
    block: 4, draw: 1, up: { block: 7, draw: 1 }, icon: 'ward',
    text: (c) => `Gain ${c.block} Block. Draw ${c.draw} card.`,
  },
  riptide: {
    name: 'Riptide Slash', cost: 1, type: 'attack', rarity: 'common', target: 'all',
    dmg: 5, up: { dmg: 8 }, icon: 'wave',
    text: (c) => `Deal ${c.dmg} damage to ALL enemies.`,
  },
  brinedart: {
    name: 'Brine Dart', cost: 1, type: 'attack', rarity: 'common', target: 'enemy',
    dmg: 3, brine: 4, up: { dmg: 5, brine: 6 }, icon: 'dart',
    text: (c) => `Deal ${c.dmg} damage. Apply ${c.brine} Brine.`,
  },
  cinderhook: {
    name: 'Cinder Hook', cost: 1, type: 'attack', rarity: 'common', target: 'enemy',
    dmg: 7, draw: 1, up: { dmg: 10, draw: 1 }, icon: 'hook',
    text: (c) => `Deal ${c.dmg} damage. Draw ${c.draw} card.`,
  },
  eelbite: {
    name: 'Glass Eel Bite', cost: 1, type: 'attack', rarity: 'common', target: 'enemy',
    dmg: 3, hits: 2, up: { dmg: 4, hits: 2 }, icon: 'eel',
    text: (c) => `Deal ${c.dmg} damage ${c.hits} times.`,
  },
  secondwind: {
    name: 'Second Wind', cost: 0, type: 'skill', rarity: 'common', target: 'none',
    draw: 2, up: { draw: 3 }, icon: 'wind',
    text: (c) => `Draw ${c.draw} cards.`,
  },
  fogveil: {
    name: 'Fog Veil', cost: 1, type: 'skill', rarity: 'common', target: 'all',
    weak: 2, up: { weak: 3 }, icon: 'fog',
    text: (c) => `Apply ${c.weak} Weak to ALL enemies.`,
  },
  kelpwall: {
    name: 'Kelp Wall', cost: 2, type: 'skill', rarity: 'common', target: 'none',
    block: 13, up: { block: 18 }, icon: 'kelp',
    text: (c) => `Gain ${c.block} Block.`,
  },
  scavenge: {
    name: 'Scavenge', cost: 0, type: 'skill', rarity: 'common', target: 'none',
    gold: 9, exhaust: true, up: { gold: 16, exhaust: true }, icon: 'coin',
    text: (c) => `Gain ${c.gold} gold. Exhaust.`,
  },
  anchordrop: {
    name: 'Anchor Drop', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy',
    dmg: 14, vuln: 2, up: { dmg: 19, vuln: 2 }, icon: 'anchor',
    text: (c) => `Deal ${c.dmg} damage. Apply ${c.vuln} Vulnerable.`,
  },
  leechbarb: {
    name: 'Leeching Barb', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy',
    dmg: 6, heal: 4, up: { dmg: 9, heal: 6 }, icon: 'barb',
    text: (c) => `Deal ${c.dmg} damage. Heal ${c.heal} HP.`,
  },
  shattershell: {
    name: 'Shatter Shell', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy',
    dmg: 8, bonusVsBlock: 8, up: { dmg: 11, bonusVsBlock: 11 }, icon: 'shell',
    text: (c) => `Deal ${c.dmg} damage. +${c.bonusVsBlock} if the enemy has Block.`,
  },
  tidepool: {
    name: 'Tide Pool', cost: 1, type: 'skill', rarity: 'uncommon', target: 'none',
    block: 6, energyNext: 1, up: { block: 9, energyNext: 1 }, icon: 'pool',
    text: (c) => `Gain ${c.block} Block. +${c.energyNext} Energy next turn.`,
  },
  ebbflow: {
    name: 'Ebb and Flow', cost: 1, type: 'skill', rarity: 'uncommon', target: 'none',
    block: 5, draw: 2, up: { block: 8, draw: 2 }, icon: 'ebb',
    text: (c) => `Gain ${c.block} Block. Draw ${c.draw} cards.`,
  },
  mendnet: {
    name: 'Mend Net', cost: 1, type: 'skill', rarity: 'uncommon', target: 'none',
    heal: 7, exhaust: true, up: { heal: 11, exhaust: true }, icon: 'net',
    text: (c) => `Heal ${c.heal} HP. Exhaust.`,
  },
  mirrorshell: {
    name: 'Mirror Shell', cost: 1, type: 'power', rarity: 'uncommon', target: 'none',
    thorns: 3, up: { thorns: 5 }, icon: 'mirror',
    text: (c) => `Whenever you are attacked, deal ${c.thorns} back.`,
  },
  emberheart: {
    name: 'Ember Heart', cost: 1, type: 'power', rarity: 'uncommon', target: 'none',
    strength: 2, up: { strength: 3 }, icon: 'heart',
    text: (c) => `Gain ${c.strength} Strength.`,
  },
  stormtrident: {
    name: 'Storm Trident', cost: 2, type: 'attack', rarity: 'rare', target: 'enemy',
    dmg: 9, hits: 3, up: { dmg: 12, hits: 3 }, icon: 'trident',
    text: (c) => `Deal ${c.dmg} damage ${c.hits} times.`,
  },
  maelstrom: {
    name: 'Maelstrom', cost: 2, type: 'attack', rarity: 'rare', target: 'all',
    dmg: 11, vuln: 1, up: { dmg: 15, vuln: 2 }, icon: 'maelstrom',
    text: (c) => `Deal ${c.dmg} damage to ALL. Apply ${c.vuln} Vulnerable.`,
  },
  deepcurrent: {
    name: 'Deep Current', cost: 2, type: 'power', rarity: 'rare', target: 'none',
    drawPerTurn: 1, up: { cost: 1, drawPerTurn: 1 }, icon: 'current',
    text: () => 'Draw 1 extra card each turn.',
  },
  stormlantern: {
    name: 'Storm Lantern', cost: 2, type: 'power', rarity: 'rare', target: 'none',
    energyPerTurn: 1, up: { cost: 1, energyPerTurn: 1 }, icon: 'stormlantern',
    text: () => 'Gain 1 extra Energy each turn.',
  },
  brineaura: {
    name: 'Brine Aura', cost: 1, type: 'power', rarity: 'rare', target: 'none',
    brinePerTurn: 3, up: { brinePerTurn: 5 }, icon: 'aura',
    text: (c) => `At turn start, apply ${c.brinePerTurn} Brine to ALL enemies.`,
  },
  ironhide: {
    name: 'Ironhide', cost: 1, type: 'power', rarity: 'rare', target: 'none',
    blockPerTurn: 4, up: { blockPerTurn: 6 }, icon: 'ironhide',
    text: (c) => `Gain ${c.blockPerTurn} Block at turn start.`,
  },
  lastpage: {
    name: 'The Last Page', cost: 0, type: 'skill', rarity: 'rare', target: 'none',
    draw: 3, energy: 1, exhaust: true, up: { draw: 4, energy: 1, exhaust: true }, icon: 'page',
    text: (c) => `Draw ${c.draw} cards. Gain ${c.energy} Energy. Exhaust.`,
  },
};

export const STARTER_DECK = [
  'jab', 'jab', 'jab', 'jab', 'brace', 'brace', 'brace', 'brace', 'flare', 'saltward',
];

export const RELICS = {
  brasscompass: { name: 'Brass Compass', icon: 'compass', text: 'Start each combat with 6 Block.' },
  emberbead: { name: 'Ember Bead', icon: 'bead', text: 'Start each combat with 1 Strength.' },
  tidecharm: { name: 'Tide Charm', icon: 'charm', text: 'Draw 1 extra card on turn 1.' },
  saltpurse: { name: 'Salt Purse', icon: 'purse', text: 'Gain 8 extra gold after each battle.' },
  barnacleplate: { name: 'Barnacle Plate', icon: 'plate', text: 'Heal 4 HP after each battle.' },
  gullfeather: { name: 'Gull Feather', icon: 'feather', text: 'Rest sites heal 12 more HP.' },
  inkwell: { name: 'Bottomless Inkwell', icon: 'inkwell', text: 'Your first card each combat costs 0.' },
  captainskey: { name: "Captain's Key", icon: 'key', text: 'Shop prices are 25% lower.' },
};

export const POTIONS = {
  emberflask: { name: 'Ember Flask', icon: 'flask', text: 'Deal 14 damage to ALL enemies.' },
  salttonic: { name: 'Salt Tonic', icon: 'tonic', text: 'Heal 16 HP.' },
  surgedraught: { name: 'Surge Draught', icon: 'surge', text: 'Gain 2 Energy. Draw 2 cards.' },
};

// Enemy move patterns: each move is an intent the player sees before it
// lands. kind: attack (value, maybe hits), defend (block), buff
// (strength), debuff (weak/vuln on the player), brine (brine on player).
export const ENEMY_DEFS = {
  crab: {
    name: 'Snapper Crab', hp: [24, 30], art: 'crab', tint: '#e2703a',
    moves: [
      { kind: 'attack', value: 7, label: 'Snap' },
      { kind: 'defend', value: 8, label: 'Shell Up' },
      { kind: 'attack', value: 5, hits: 2, label: 'Double Pinch' },
    ],
  },
  eel: {
    name: 'Lantern Eel', hp: [26, 33], art: 'eel', tint: '#f2c14e',
    moves: [
      { kind: 'attack', value: 6, label: 'Lunge' },
      { kind: 'debuff', weak: 1, label: 'Blinding Glow' },
      { kind: 'attack', value: 10, label: 'Coil Strike' },
    ],
  },
  scribe: {
    name: 'Drowned Scribe', hp: [30, 38], art: 'scribe', tint: '#7fb3d5',
    moves: [
      { kind: 'brine', value: 3, label: 'Ink Flood' },
      { kind: 'attack', value: 8, label: 'Quill Stab' },
      { kind: 'buff', value: 2, label: 'Marginalia' },
    ],
  },
  jelly: {
    name: 'Glass Jelly', hp: [20, 26], art: 'jelly', tint: '#c39bd3',
    moves: [
      { kind: 'attack', value: 4, hits: 3, label: 'Sting Drift' },
      { kind: 'debuff', vuln: 1, label: 'Glass Spines' },
      { kind: 'attack', value: 9, label: 'Pulse' },
    ],
  },
  brute: {
    name: 'Kelp Brute', hp: [46, 56], art: 'brute', tint: '#58b368',
    moves: [
      { kind: 'attack', value: 12, label: 'Slam' },
      { kind: 'defend', value: 12, label: 'Kelp Wrap' },
      { kind: 'attack', value: 8, label: 'Drag Under' },
      { kind: 'buff', value: 2, label: 'Swell' },
    ],
  },
  warden: {
    name: 'Rust Warden', hp: [78, 88], art: 'warden', tint: '#b03a2e', elite: true,
    moves: [
      { kind: 'attack', value: 13, label: 'Rustfall Blow' },
      { kind: 'defend', value: 16, label: 'Gate Stance' },
      { kind: 'attack', value: 7, hits: 2, label: 'Twin Locks' },
      { kind: 'debuff', weak: 1, vuln: 1, label: 'Chain Rattle' },
    ],
  },
  choir: {
    name: 'Choir of Teeth', hp: [64, 74], art: 'choir', tint: '#ecf0f1', elite: true,
    moves: [
      { kind: 'attack', value: 5, hits: 3, label: 'Harmony Bite' },
      { kind: 'buff', value: 3, label: 'Crescendo' },
      { kind: 'attack', value: 16, label: 'Final Note' },
    ],
  },
  archivist: {
    name: 'The Archivist Below', hp: [150, 150], art: 'archivist', tint: '#f7dc6f', boss: true,
    moves: [
      { kind: 'attack', value: 14, label: 'Ledger Slam' },
      { kind: 'brine', value: 4, label: 'Flood the Stacks' },
      { kind: 'attack', value: 8, hits: 2, label: 'Stamp Twice' },
      { kind: 'defend', value: 20, label: 'Sealed Vault' },
      { kind: 'buff', value: 2, label: 'Rewrite' },
      { kind: 'attack', value: 20, label: 'Due Date' },
    ],
  },
};

// Encounters by depth: [enemyIds, weight].
export const ENCOUNTERS = {
  early: [[['crab'], 3], [['eel'], 3], [['jelly', 'jelly'], 2], [['crab', 'jelly'], 2]],
  mid: [[['brute'], 3], [['scribe', 'eel'], 2], [['crab', 'crab'], 2], [['jelly', 'scribe'], 2], [['brute', 'jelly'], 1]],
  late: [[['brute', 'scribe'], 2], [['eel', 'eel', 'jelly'], 2], [['brute', 'crab'], 2], [['scribe', 'scribe'], 1]],
  elite: [[['warden'], 1], [['choir'], 1]],
  boss: [[['archivist'], 1]],
};

export const EVENTS = [
  {
    id: 'fountain', title: 'The Reading Fountain',
    body: 'A fountain still runs in the flooded hall, its water clear and faintly warm. Pages drift on the surface like lilies.',
    choices: [
      { label: 'Drink deep', detail: 'Heal 18 HP', effect: { heal: 18 } },
      { label: 'Fish out a page', detail: 'Add a random rare card to your deck', effect: { rareCard: true } },
      { label: 'Walk on', detail: 'Nothing happens', effect: {} },
    ],
  },
  {
    id: 'merchant', title: 'The Drowned Merchant',
    body: 'A figure in a oilskin coat tends a stall of salvaged goods, humming through a mouthful of seawater.',
    choices: [
      { label: 'Buy a mystery bundle (40 gold)', detail: 'A random relic', effect: { buyRelic: 40 } },
      { label: 'Sell a memory', detail: 'Lose 8 HP, gain 55 gold', effect: { hp: -8, gold: 55 } },
      { label: 'Walk on', detail: 'Nothing happens', effect: {} },
    ],
  },
  {
    id: 'shrine', title: 'Shrine of the Ninth Tide',
    body: 'Nine candles burn underwater, impossibly. The shrine-keeper\'s statue holds out two hands: one open, one closed.',
    choices: [
      { label: 'Take the open hand', detail: 'Upgrade a random card', effect: { upgradeRandom: true } },
      { label: 'Take the closed hand', detail: 'Gain a potion and 30 gold', effect: { potion: true, gold: 30 } },
      { label: 'Walk on', detail: 'Nothing happens', effect: {} },
    ],
  },
  {
    id: 'wreck', title: 'The Catalogued Wreck',
    body: 'A reading desk is wedged in a doorway, its drawers swollen shut. Something glints inside the top one.',
    choices: [
      { label: 'Force the drawer', detail: 'Lose 6 HP, gain 45 gold', effect: { hp: -6, gold: 45 } },
      { label: 'Pry gently', detail: 'Gain a random card', effect: { randomCard: true } },
      { label: 'Walk on', detail: 'Nothing happens', effect: {} },
    ],
  },
];
