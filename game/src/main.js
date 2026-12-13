// Salt & Cinder — entry point. Wires the rules engine, renderer and
// input together and runs the frame loop. No network, no libraries.
import { createRun } from './state.js';
import { draw, W, H } from './render.js';
import { makeUi, attachInput } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seedParam = Number.parseInt(params.get('seed') || '', 10);
let seed = Number.isFinite(seedParam) ? seedParam : Math.floor(Math.random() * 1e9);
let run = createRun(seed);
const shot = params.get('shot');
if (shot) stageShot(run, shot);

const canvas = document.getElementById('game');
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const ui = makeUi();

function restart() {
  seed = Math.floor(Math.random() * 1e9);
  run = createRun(seed);
  ui.showDeck = false;
  ui.floaters = [];
  run.screen = 'map';
}

function toLogical(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (W / rect.width),
    y: (event.clientY - rect.top) * (H / rect.height),
  };
}
attachInput(canvas, ui, () => run, restart, toLogical);

let last = performance.now();
let statusTick = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  ui.time += dt;
  ui.shake = Math.max(0, ui.shake - dt * 3);
  for (const floater of ui.floaters) floater.t += dt;
  ui.floaters = ui.floaters.filter((f) => f.t < 1.15);
  draw(ctx, ui, run);
  if (++statusTick % 30 === 0 && status) {
    status.textContent = run.screen === 'combat' && run.combat
      ? `Combat turn ${run.combat.turn}. Health ${run.hp} of ${run.maxHp}. Energy ${run.combat.energy}. Hand: ${run.combat.hand.length} cards.`
      : `Salt and Cinder. Screen: ${run.screen}. Health ${run.hp} of ${run.maxHp}. Gold ${run.gold}.`;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for the maker's play-tests and screenshot staging checks.
window.__saltcinder = { get run() { return run; }, ui };
