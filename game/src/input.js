// Salt & Cinder — mouse and keyboard input. Translates clicks on the
// renderer's regions and key presses into rules-engine actions, and
// turns combat events into floating text, shake and sound.
import { RELICS, POTIONS } from './cards.js';
import {
  enterNode, nodeById, playCard, endTurn, usePotion, claimReward, buyShopItem,
  restHeal, applyEventChoice, upgradeCard, removeCard, cardDef, canPlay,
} from './state.js';
import { sfx, setMuted, isMuted } from './audio.js';

export function makeUi() {
  return {
    mouse: { x: -100, y: -100 }, regions: [], handRects: [], enemyPos: [],
    hoverCard: -1, floaters: [], shake: 0, time: 0, showDeck: false, tooltip: null,
  };
}

function floater(ui, x, y, text, color, size = 30) {
  ui.floaters.push({ x, y, text, color, size, t: 0 });
}

export function showEvents(ui, run, events) {
  for (const event of events) {
    if (event.kind === 'damage') {
      const i = run.combat.enemies.indexOf(event.enemy);
      const pos = ui.enemyPos[i] || { x: 850, y: 300 };
      floater(ui, pos.x, pos.y - 60, event.amount > 0 ? `-${event.amount}` : 'Blocked',
        event.amount > 0 ? '#ffd166' : '#aed6f1', event.killed ? 40 : 30);
      if (event.killed) { floater(ui, pos.x, pos.y - 110, 'DISSOLVED', '#2ec4b6', 24); sfx.death(); }
      else sfx.hit();
    } else if (event.kind === 'playerDamage') {
      floater(ui, 190, 230, event.amount > 0 ? `-${event.amount}` : 'Blocked',
        event.amount > 0 ? '#ff6b5e' : '#aed6f1', 32);
      if (event.amount > 0) { ui.shake = 1; sfx.hurt(); } else sfx.block();
    } else if (event.kind === 'heal') {
      floater(ui, 190, 230, `+${event.amount} HP`, '#7be495', 28); sfx.heal();
    } else if (event.kind === 'gold') {
      floater(ui, 190, 230, `+${event.amount} gold`, '#ffd678', 26); sfx.gold();
    }
  }
  if (run.screen === 'win') sfx.win();
  if (run.screen === 'lose') sfx.lose();
}

function tryPlayCard(ui, run, index) {
  const combat = run.combat;
  if (!combat || !canPlay(run, index)) return;
  const def = cardDef(combat.hand[index]);
  const living = combat.enemies.filter((e) => e.hp > 0);
  if (def.target === 'enemy' && living.length > 1 && combat.selected !== index) {
    combat.selected = index; // wait for a target click
    sfx.click();
    return;
  }
  const events = playCard(run, index);
  sfx.card();
  if (def.type === 'power') sfx.power();
  showEvents(ui, run, events);
}

export function handleAction(ui, run, action, data, restart) {
  switch (action) {
    case 'start': run.screen = 'map'; sfx.click(); break;
    case 'restart': restart(); break;
    case 'toggleDeck': ui.showDeck = !ui.showDeck; sfx.click(); break;
    case 'node': enterNode(run, nodeById(run, data)); sfx.click(); break;
    case 'enemy': {
      const combat = run.combat;
      if (combat && combat.selected >= 0) {
        const events = playCard(run, combat.selected, data);
        sfx.card();
        showEvents(ui, run, events);
      }
      break;
    }
    case 'endTurn': sfx.turn(); showEvents(ui, run, endTurn(run)); break;
    case 'potion': showEvents(ui, run, usePotion(run, data)); break;
    case 'rewardCard': claimReward(run, data); sfx.gold(); break;
    case 'buyCard': if (buyShopItem(run, 'card', data)) sfx.gold(); break;
    case 'buyTile':
      if (data === 'remove') {
        if (run.gold >= run.shop.removePrice && !run.shop.removed) {
          run.returnScreen = 'shop';
          run.screen = 'remove';
        }
      } else if (buyShopItem(run, data)) sfx.gold();
      break;
    case 'restHeal': restHeal(run); sfx.heal(); break;
    case 'restUpgrade': run.returnScreen = 'rest'; run.screen = 'upgrade'; break;
    case 'upgradePick':
      upgradeCard(run, data);
      sfx.power();
      run.screen = run.returnScreen === 'rest' ? 'map' : run.returnScreen;
      break;
    case 'removePick':
      removeCard(run, data);
      if (run.shop) { run.gold -= run.shop.removePrice; run.shop.removed = true; }
      sfx.click();
      run.screen = 'shop';
      break;
    case 'pickerBack': run.screen = run.returnScreen; break;
    case 'eventChoice': applyEventChoice(run, data); sfx.click(); break;
    case 'leaveRoom': run.shop = null; run.event = null; run.screen = 'map'; sfx.click(); break;
    case 'relicInfo': break; // tooltip only
  }
}

export function attachInput(canvas, ui, getRun, restart, toLogical) {
  canvas.addEventListener('mousemove', (event) => {
    ui.mouse = toLogical(event);
    ui.hoverCard = -1;
    ui.tooltip = null;
    const run = getRun();
    if (run.screen === 'combat' && !ui.showDeck) {
      (ui.handRects || []).forEach((rect, i) => {
        if (rect && ui.mouse.x >= rect.x && ui.mouse.x <= rect.x + rect.w
          && ui.mouse.y >= rect.y - 30 && ui.mouse.y <= rect.y + rect.h) ui.hoverCard = i;
      });
    }
    for (const region of ui.regions) {
      if (ui.mouse.x >= region.x && ui.mouse.x <= region.x + region.w
        && ui.mouse.y >= region.y && ui.mouse.y <= region.y + region.h) {
        if (region.action === 'relicInfo') {
          ui.tooltip = { title: RELICS[region.data].name, body: RELICS[region.data].text };
        } else if (region.action === 'potion') {
          const id = run.potions[region.data];
          if (id) ui.tooltip = { title: POTIONS[id].name, body: `${POTIONS[id].text} (click in combat)` };
        }
      }
    }
    canvas.style.cursor = ui.hoverCard >= 0 ? 'pointer' : 'default';
  });
  canvas.addEventListener('click', (event) => {
    const run = getRun();
    const pos = toLogical(event);
    if (ui.showDeck) {
      for (const region of [...ui.regions].reverse()) {
        if (region.action === 'toggleDeck' && hit(region, pos)) { handleAction(ui, run, 'toggleDeck', null, restart); return; }
      }
      ui.showDeck = false;
      return;
    }
    if (run.screen === 'combat' && ui.hoverCard >= 0) {
      tryPlayCard(ui, run, ui.hoverCard);
      return;
    }
    for (const region of [...ui.regions].reverse()) {
      if (hit(region, pos)) { handleAction(ui, run, region.action, region.data, restart); return; }
    }
    if (run.combat) run.combat.selected = -1;
  });
  window.addEventListener('keydown', (event) => {
    const run = getRun();
    const key = event.key.toLowerCase();
    if (key === 'm') { setMuted(!isMuted()); return; }
    if (key === 'd' && run.screen !== 'title') { ui.showDeck = !ui.showDeck; return; }
    if (key === 'escape') {
      if (ui.showDeck) ui.showDeck = false;
      else if (run.combat) run.combat.selected = -1;
      return;
    }
    if (run.screen === 'title' && (key === 'enter' || key === ' ')) { handleAction(ui, run, 'start', null, restart); return; }
    if ((run.screen === 'win' || run.screen === 'lose') && key === 'r') { restart(); return; }
    if (run.screen !== 'combat' || ui.showDeck) return;
    if (key === 'e' || key === ' ') { event.preventDefault(); handleAction(ui, run, 'endTurn', null, restart); }
    const num = Number.parseInt(key, 10);
    if (num >= 1 && num <= 9) tryPlayCard(ui, run, num - 1);
  });
}

function hit(region, pos) {
  return pos.x >= region.x && pos.x <= region.x + region.w && pos.y >= region.y && pos.y <= region.y + region.h;
}
