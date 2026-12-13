// Salt & Cinder — canvas renderer. Draws every screen from run state and
// records clickable regions into ui.regions for the input handler.
// All art is drawn in code: flooded-archive backdrop, creatures, cards.
import { CARD_DEFS, RELICS, POTIONS } from './cards.js';
import { cardDef, cardText, cardCost, canPlay, intentText, availableNodes, nodeById, score } from './state.js';

export const W = 1280, H = 720;
const INK = '#0a1f2e', PARCH = '#f3e5c3', AMBER = '#f2b544', TEAL = '#2ec4b6';
const RED = '#e4572e', PAPER = '#eaf6f6', MUTED = '#9fc5c9';
const TYPE_COLORS = { attack: '#c0392b', skill: '#2471a3', power: '#7d3c98' };
const RARITY_COLORS = { starter: '#8d8d8d', common: '#b8c4c4', uncommon: '#2ec4b6', rare: '#f2b544' };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function text(ctx, str, x, y, size, color = PAPER, align = 'left', weight = '600', font = 'system-ui, sans-serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function wrap(ctx, str, x, y, maxWidth, lineHeight, size, color, align = 'left') {
  ctx.font = `500 ${size}px system-ui, sans-serif`;
  const words = str.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxWidth && line) {
      text(ctx, line.trim(), x, yy, size, color, align, '500');
      line = ''; yy += lineHeight;
    }
    line += word + ' ';
  }
  if (line.trim()) text(ctx, line.trim(), x, yy, size, color, align, '500');
  return yy;
}
function region(ui, x, y, w, h, action, data) {
  ui.regions.push({ x, y, w, h, action, data });
}
function button(ctx, ui, x, y, w, h, label, action, data, opts = {}) {
  const hover = ui.mouse.x >= x && ui.mouse.x <= x + w && ui.mouse.y >= y && ui.mouse.y <= y + h;
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = opts.disabled ? '#33505e' : hover ? '#d98e2b' : (opts.color || '#b9770e');
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 19, opts.disabled ? '#7d9aa3' : '#fff8e7', 'center', '700');
  if (!opts.disabled) region(ui, x, y, w, h, action, data);
  return hover;
}

// ---- backdrop: flooded archive hall ---------------------------------------
function backdrop(ctx, ui, deep = 0) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#0d2b3d');
  grad.addColorStop(0.62, '#0a2233');
  grad.addColorStop(1, '#061623');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // bookshelf silhouettes with arched tops
  ctx.fillStyle = 'rgba(16,52,72,0.85)';
  for (let i = 0; i < 7; i++) {
    const x = 30 + i * 182, w = 140;
    ctx.beginPath();
    ctx.moveTo(x, 470); ctx.lineTo(x, 150);
    ctx.quadraticCurveTo(x + w / 2, 70, x + w, 150);
    ctx.lineTo(x + w, 470); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(242,181,68,0.10)';
    for (let shelf = 0; shelf < 4; shelf++) {
      const sy = 190 + shelf * 68;
      for (let b = 0; b < 7; b++) {
        const bh = 34 + ((i * 7 + shelf * 3 + b * 11) % 14);
        ctx.fillRect(x + 14 + b * 17, sy + 44 - bh, 11, bh);
      }
    }
    ctx.fillStyle = 'rgba(16,52,72,0.85)';
  }
  // floodwater with moving light streaks
  const waterY = 468;
  const wgrad = ctx.createLinearGradient(0, waterY, 0, H);
  wgrad.addColorStop(0, 'rgba(23,90,110,0.92)');
  wgrad.addColorStop(1, 'rgba(8,38,56,0.97)');
  ctx.fillStyle = wgrad;
  ctx.fillRect(0, waterY, W, H - waterY);
  ctx.strokeStyle = 'rgba(126,211,224,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const y = waterY + 12 + (i % 6) * 38 + Math.sin(ui.time * 0.7 + i) * 2;
    const x = (i * 173 + Math.sin(ui.time * 0.4 + i * 2) * 22) % W;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 46 + (i % 4) * 16, y); ctx.stroke();
  }
  if (deep) { ctx.fillStyle = `rgba(4,12,20,${deep})`; ctx.fillRect(0, 0, W, H); }
}

// ---- icons drawn with simple shapes ---------------------------------------
export function drawIcon(ctx, kind, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color; ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, s * 0.09); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const u = s / 2;
  const line = (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
  switch (kind) {
    case 'harpoon': line(-u * 0.7, u * 0.8, u * 0.5, -u * 0.6); line(u * 0.5, -u * 0.6, u * 0.15, -u * 0.55); line(u * 0.5, -u * 0.6, u * 0.55, -u * 0.2); break;
    case 'shield': case 'plate': case 'ironhide': case 'ward':
      ctx.beginPath(); ctx.moveTo(0, -u * 0.85); ctx.lineTo(u * 0.75, -u * 0.5); ctx.lineTo(u * 0.75, u * 0.15);
      ctx.quadraticCurveTo(u * 0.75, u * 0.7, 0, u * 0.9); ctx.quadraticCurveTo(-u * 0.75, u * 0.7, -u * 0.75, u * 0.15);
      ctx.lineTo(-u * 0.75, -u * 0.5); ctx.closePath(); ctx.stroke(); break;
    case 'lantern': case 'stormlantern':
      rr(ctx, -u * 0.45, -u * 0.55, u * 0.9, u * 1.25, 6); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, u * 0.05, u * 0.3, 0, 7); ctx.fill();
      line(-u * 0.3, -u * 0.85, u * 0.3, -u * 0.85); break;
    case 'wave': case 'ebb': case 'current': case 'maelstrom': case 'pool':
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        for (let px = -u; px <= u; px += 4) {
          const py = i * u * 0.45 + Math.sin((px / u) * 2.4 + i) * u * 0.18;
          px === -u ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.stroke();
      } break;
    case 'dart': case 'barb': line(-u * 0.8, u * 0.8, u * 0.7, -u * 0.7); line(u * 0.7, -u * 0.7, u * 0.2, -u * 0.75); line(u * 0.7, -u * 0.7, u * 0.75, -u * 0.2); break;
    case 'hook': ctx.beginPath(); ctx.arc(0, u * 0.25, u * 0.55, Math.PI * 0.1, Math.PI * 1.25); ctx.stroke(); line(0, -u * 0.85, 0, -u * 0.3); break;
    case 'eel': ctx.beginPath(); ctx.moveTo(-u, u * 0.5); ctx.quadraticCurveTo(-u * 0.3, -u * 0.8, u * 0.3, 0); ctx.quadraticCurveTo(u * 0.7, u * 0.5, u, -u * 0.4); ctx.stroke(); break;
    case 'wind': case 'fog': case 'feather':
      for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(-u * 0.9, i * u * 0.45); ctx.quadraticCurveTo(0, i * u * 0.45 - u * 0.35, u * 0.9, i * u * 0.45); ctx.stroke(); } break;
    case 'kelp': for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * u * 0.5, u * 0.9); ctx.quadraticCurveTo(i * u * 0.5 + u * 0.35, 0, i * u * 0.5, -u * 0.9); ctx.stroke(); } break;
    case 'coin': ctx.beginPath(); ctx.arc(0, 0, u * 0.75, 0, 7); ctx.stroke(); text(ctx, 'G', 0, 1, s * 0.55, color, 'center', '800'); break;
    case 'bead': ctx.beginPath(); ctx.arc(0, 0, u * 0.55, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(0, 0, u * 0.85, 0, 7); ctx.stroke(); break;
    case 'purse': ctx.beginPath(); ctx.moveTo(-u * 0.3, -u * 0.55); ctx.lineTo(u * 0.3, -u * 0.55);
      ctx.quadraticCurveTo(u * 0.85, u * 0.1, u * 0.6, u * 0.7); ctx.quadraticCurveTo(0, u * 0.95, -u * 0.6, u * 0.7);
      ctx.quadraticCurveTo(-u * 0.85, u * 0.1, -u * 0.3, -u * 0.55); ctx.closePath(); ctx.stroke();
      line(-u * 0.3, -u * 0.55, -u * 0.15, -u * 0.9); line(u * 0.3, -u * 0.55, u * 0.15, -u * 0.9); break;
    case 'anchor': line(0, -u * 0.85, 0, u * 0.75); line(-u * 0.55, -u * 0.45, u * 0.55, -u * 0.45);
      ctx.beginPath(); ctx.arc(0, u * 0.15, u * 0.65, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke(); break;
    case 'shell': case 'mirror': ctx.beginPath(); ctx.arc(0, u * 0.45, u * 0.85, Math.PI, 0); ctx.closePath(); ctx.stroke();
      for (let i = -2; i <= 2; i++) line(0, u * 0.45, i * u * 0.38, -u * 0.35); break;
    case 'net': rr(ctx, -u * 0.8, -u * 0.8, u * 1.6, u * 1.6, 4); ctx.stroke();
      line(-u * 0.27, -u * 0.8, -u * 0.27, u * 0.8); line(u * 0.27, -u * 0.8, u * 0.27, u * 0.8);
      line(-u * 0.8, -u * 0.27, u * 0.8, -u * 0.27); line(-u * 0.8, u * 0.27, u * 0.8, u * 0.27); break;
    case 'heart': ctx.beginPath(); ctx.moveTo(0, u * 0.8);
      ctx.bezierCurveTo(-u * 1.1, 0, -u * 0.55, -u * 0.95, 0, -u * 0.35);
      ctx.bezierCurveTo(u * 0.55, -u * 0.95, u * 1.1, 0, 0, u * 0.8); ctx.fill(); break;
    case 'trident': line(0, -u * 0.2, 0, u * 0.9); line(-u * 0.6, -u * 0.85, -u * 0.6, -u * 0.1); line(0, -u * 0.95, 0, -u * 0.2); line(u * 0.6, -u * 0.85, u * 0.6, -u * 0.1);
      ctx.beginPath(); ctx.arc(0, -u * 0.1, u * 0.6, 0, Math.PI); ctx.stroke(); break;
    case 'aura': ctx.beginPath(); ctx.arc(0, 0, u * 0.45, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(0, 0, u * 0.85, 0, 7); ctx.stroke(); break;
    case 'page': rr(ctx, -u * 0.6, -u * 0.85, u * 1.2, u * 1.7, 3); ctx.stroke();
      line(-u * 0.35, -u * 0.4, u * 0.35, -u * 0.4); line(-u * 0.35, 0, u * 0.35, 0); line(-u * 0.35, u * 0.4, u * 0.1, u * 0.4); break;
    case 'compass': ctx.beginPath(); ctx.arc(0, 0, u * 0.85, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -u * 0.7); ctx.lineTo(u * 0.22, 0); ctx.lineTo(0, u * 0.7); ctx.lineTo(-u * 0.22, 0); ctx.closePath(); ctx.fill(); break;
    case 'charm': case 'flask': case 'tonic': case 'surge': case 'inkwell':
      ctx.beginPath(); ctx.moveTo(-u * 0.25, -u * 0.85); ctx.lineTo(u * 0.25, -u * 0.85); ctx.lineTo(u * 0.25, -u * 0.3);
      ctx.quadraticCurveTo(u * 0.8, u * 0.1, u * 0.65, u * 0.65); ctx.quadraticCurveTo(u * 0.5, u * 0.9, 0, u * 0.9);
      ctx.quadraticCurveTo(-u * 0.5, u * 0.9, -u * 0.65, u * 0.65); ctx.quadraticCurveTo(-u * 0.8, u * 0.1, -u * 0.25, -u * 0.3);
      ctx.closePath(); ctx.stroke(); ctx.fillRect(-u * 0.5, u * 0.25, u, u * 0.5); break;
    case 'key': ctx.beginPath(); ctx.arc(-u * 0.4, 0, u * 0.42, 0, 7); ctx.stroke();
      line(0, 0, u * 0.85, 0); line(u * 0.55, 0, u * 0.55, u * 0.4); line(u * 0.85, 0, u * 0.85, u * 0.5); break;
    default:
      ctx.beginPath(); ctx.moveTo(0, -u * 0.85); ctx.lineTo(u * 0.7, 0); ctx.lineTo(0, u * 0.85); ctx.lineTo(-u * 0.7, 0);
      ctx.closePath(); ctx.stroke();
  }
  ctx.restore();
}

// ---- cards -----------------------------------------------------------------
export function drawCard(ctx, card, x, y, w, h, opts = {}) {
  const def = cardDef(card);
  const scale = w / 150;
  ctx.save();
  if (opts.angle) { ctx.translate(x + w / 2, y + h / 2); ctx.rotate(opts.angle); ctx.translate(-w / 2, -h / 2); x = 0; y = 0; }
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = opts.lift ? 22 : 10;
  ctx.shadowOffsetY = opts.lift ? 10 : 4;
  rr(ctx, x, y, w, h, 12 * scale);
  ctx.fillStyle = PARCH; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = opts.selected ? 4 : 2.5;
  ctx.strokeStyle = opts.selected ? AMBER : RARITY_COLORS[def.rarity];
  ctx.stroke();
  // header band by type
  rr(ctx, x + 4 * scale, y + 4 * scale, w - 8 * scale, 34 * scale, 8 * scale);
  ctx.fillStyle = TYPE_COLORS[def.type]; ctx.fill();
  const cardName = def.name + (card.upgraded ? '+' : '');
  let nameSize = 15.5 * scale;
  ctx.font = `800 ${nameSize}px system-ui, sans-serif`;
  while (ctx.measureText(cardName).width > w - 52 * scale && nameSize > 9 * scale) {
    nameSize -= 0.5 * scale;
    ctx.font = `800 ${nameSize}px system-ui, sans-serif`;
  }
  text(ctx, cardName, x + 42 * scale, y + 22 * scale, nameSize, '#fff8e7', 'left', '800');
  // cost orb
  ctx.beginPath(); ctx.arc(x + 20 * scale, y + 20 * scale, 16 * scale, 0, 7);
  ctx.fillStyle = opts.costOverride !== undefined && opts.costOverride !== def.cost ? '#1e8449' : '#154360';
  ctx.fill();
  ctx.strokeStyle = AMBER; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, String(opts.costOverride !== undefined ? opts.costOverride : def.cost),
    x + 20 * scale, y + 21 * scale, 19 * scale, '#fff', 'center', '800');
  // art window
  const ax = x + 10 * scale, ay = y + 46 * scale, aw = w - 20 * scale, ah = h * 0.34;
  const agrad = ctx.createLinearGradient(ax, ay, ax, ay + ah);
  agrad.addColorStop(0, '#14586e'); agrad.addColorStop(1, '#0b2e42');
  rr(ctx, ax, ay, aw, ah, 8 * scale); ctx.fillStyle = agrad; ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,20,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
  drawIcon(ctx, def.icon, x + w / 2, ay + ah / 2, Math.min(aw, ah) * 0.92, AMBER);
  // type line
  text(ctx, `${def.type.toUpperCase()} · ${def.rarity.toUpperCase()}`, x + w / 2, ay + ah + 15 * scale,
    11.5 * scale, '#7a5c1e', 'center', '700');
  // rules text
  wrap(ctx, cardText(card), x + w / 2, ay + ah + 40 * scale, w - 22 * scale, 19 * scale, 15 * scale, '#2c2110', 'center');
  if (opts.dim) { rr(ctx, x, y, w, h, 12 * scale); ctx.fillStyle = 'rgba(10,25,35,0.55)'; ctx.fill(); }
  ctx.restore();
}

// ---- creatures --------------------------------------------------------------
function drawCreature(ctx, enemy, x, y, s, time) {
  const bob = Math.sin(time * 1.6 + enemy.slot * 2) * 5;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, s * 0.62 - bob, s * 0.62, s * 0.13, 0, 0, 7); ctx.fill();
  const c = enemy.tint;
  ctx.fillStyle = c; ctx.strokeStyle = c; ctx.lineCap = 'round';
  const eye = (ex, ey, r = s * 0.045) => {
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex, ey, r * 1.7, 0, 7); ctx.fill();
    ctx.fillStyle = '#10222e'; ctx.beginPath(); ctx.arc(ex - r * 0.4, ey, r, 0, 7); ctx.fill();
    ctx.fillStyle = c;
  };
  switch (enemy.art) {
    case 'crab': {
      ctx.beginPath(); ctx.ellipse(0, 0, s * 0.52, s * 0.36, 0, 0, 7); ctx.fill();
      for (const side of [-1, 1]) {
        ctx.beginPath(); ctx.arc(side * s * 0.62, -s * 0.28, s * 0.2, 0, 7); ctx.fill();
        ctx.fillStyle = '#0d2b3d';
        ctx.beginPath(); ctx.moveTo(side * s * 0.62, -s * 0.28); ctx.lineTo(side * s * 0.86, -s * 0.42); ctx.lineTo(side * s * 0.8, -s * 0.14); ctx.closePath(); ctx.fill();
        ctx.fillStyle = c; ctx.lineWidth = s * 0.07;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath(); ctx.moveTo(side * s * 0.4, s * 0.2 + i * s * 0.12);
          ctx.lineTo(side * s * 0.78, s * 0.42 + i * s * 0.14); ctx.stroke();
        }
      }
      eye(-s * 0.16, -s * 0.3); eye(s * 0.16, -s * 0.3);
      break;
    }
    case 'eel': {
      ctx.lineWidth = s * 0.3;
      ctx.beginPath(); ctx.moveTo(s * 0.55, s * 0.4);
      ctx.quadraticCurveTo(-s * 0.5, s * 0.55, -s * 0.35, -s * 0.05);
      ctx.quadraticCurveTo(-s * 0.25, -s * 0.5, s * 0.25, -s * 0.42); ctx.stroke();
      ctx.beginPath(); ctx.arc(s * 0.32, -s * 0.42, s * 0.21, 0, 7); ctx.fill();
      // lantern lure
      ctx.strokeStyle = '#8a6d1f'; ctx.lineWidth = s * 0.04;
      ctx.beginPath(); ctx.moveTo(s * 0.32, -s * 0.6); ctx.quadraticCurveTo(s * 0.05, -s * 0.95, -s * 0.3, -s * 0.85); ctx.stroke();
      const glow = ctx.createRadialGradient(-s * 0.32, -s * 0.82, 2, -s * 0.32, -s * 0.82, s * 0.34);
      glow.addColorStop(0, 'rgba(255,230,150,0.95)'); glow.addColorStop(1, 'rgba(255,230,150,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(-s * 0.32, -s * 0.82, s * 0.34, 0, 7); ctx.fill();
      ctx.fillStyle = c; eye(s * 0.26, -s * 0.48);
      break;
    }
    case 'jelly': {
      ctx.globalAlpha = 0.88;
      ctx.beginPath(); ctx.arc(0, -s * 0.05, s * 0.48, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.lineWidth = s * 0.06;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath(); ctx.moveTo(i * s * 0.13, -s * 0.02);
        ctx.quadraticCurveTo(i * s * 0.13 + Math.sin(time * 3 + i) * s * 0.08, s * 0.3, i * s * 0.13, s * 0.58); ctx.stroke();
      }
      ctx.globalAlpha = 1; eye(-s * 0.16, -s * 0.24); eye(s * 0.16, -s * 0.24);
      break;
    }
    case 'scribe': case 'archivist': {
      const big = enemy.art === 'archivist' ? 1.25 : 1;
      ctx.scale(big, big);
      // robe
      ctx.beginPath(); ctx.moveTo(-s * 0.42, s * 0.6); ctx.quadraticCurveTo(-s * 0.4, -s * 0.35, 0, -s * 0.45);
      ctx.quadraticCurveTo(s * 0.4, -s * 0.35, s * 0.42, s * 0.6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e8e2d0';
      ctx.beginPath(); ctx.arc(0, -s * 0.52, s * 0.26, 0, 7); ctx.fill();
      ctx.fillStyle = '#10222e';
      ctx.beginPath(); ctx.arc(-s * 0.09, -s * 0.55, s * 0.045, 0, 7); ctx.arc(s * 0.09, -s * 0.55, s * 0.045, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, -s * 0.36, s * 0.06, s * 0.09, 0, 0, 7); ctx.fill();
      // ledger / book held open
      ctx.fillStyle = '#f3e5c3';
      ctx.beginPath(); ctx.moveTo(0, s * 0.05); ctx.lineTo(-s * 0.45, -s * 0.08); ctx.lineTo(-s * 0.45, s * 0.32); ctx.lineTo(0, s * 0.42);
      ctx.lineTo(s * 0.45, s * 0.32); ctx.lineTo(s * 0.45, -s * 0.08); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#7a5c1e'; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, s * 0.05); ctx.lineTo(0, s * 0.42); ctx.stroke();
      if (enemy.art === 'archivist') {
        ctx.strokeStyle = AMBER; ctx.lineWidth = s * 0.05;
        ctx.beginPath(); ctx.arc(0, -s * 0.52, s * 0.4, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
        for (let i = 0; i < 5; i++) {
          const a = Math.PI * (1.1 + i * 0.2);
          ctx.beginPath(); ctx.arc(Math.cos(a) * s * 0.4, -s * 0.52 + Math.sin(a) * s * 0.4, s * 0.05, 0, 7);
          ctx.fillStyle = AMBER; ctx.fill();
        }
      }
      break;
    }
    case 'brute': {
      ctx.beginPath(); ctx.ellipse(0, s * 0.05, s * 0.46, s * 0.55, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#2e7d46'; ctx.lineWidth = s * 0.09;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(i * s * 0.18, -s * 0.42);
        ctx.quadraticCurveTo(i * s * 0.18 + s * 0.16, -s * 0.75, i * s * 0.18, -s * 0.95); ctx.stroke();
      }
      ctx.fillStyle = c;
      for (const side of [-1, 1]) {
        ctx.beginPath(); ctx.ellipse(side * s * 0.55, s * 0.18, s * 0.16, s * 0.4, side * 0.35, 0, 7); ctx.fill();
      }
      eye(-s * 0.15, -s * 0.28); eye(s * 0.15, -s * 0.28);
      ctx.strokeStyle = '#173d24'; ctx.lineWidth = s * 0.05;
      ctx.beginPath(); ctx.arc(0, -s * 0.02, s * 0.18, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
      break;
    }
    case 'warden': {
      rr(ctx, -s * 0.4, -s * 0.5, s * 0.8, s * 1.05, s * 0.12); ctx.fill();
      ctx.fillStyle = '#7b241c'; rr(ctx, -s * 0.4, -s * 0.12, s * 0.8, s * 0.16, 4); ctx.fill();
      ctx.fillStyle = '#f9e79f';
      ctx.beginPath(); ctx.arc(0, -s * 0.3, s * 0.09, 0, 7); ctx.fill();
      ctx.fillStyle = '#10222e'; ctx.beginPath(); ctx.arc(0, -s * 0.3, s * 0.045, 0, 7); ctx.fill();
      ctx.strokeStyle = '#5d1a12'; ctx.lineWidth = s * 0.07;
      for (const side of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(side * s * 0.4, -s * 0.3); ctx.lineTo(side * s * 0.66, s * 0.3); ctx.stroke();
        ctx.beginPath(); ctx.arc(side * s * 0.66, s * 0.36, s * 0.13, 0, 7);
        ctx.fillStyle = '#922b21'; ctx.fill();
      }
      // keyhole
      ctx.fillStyle = '#f9e79f';
      ctx.beginPath(); ctx.arc(0, s * 0.22, s * 0.09, 0, 7); ctx.fill();
      ctx.fillRect(-s * 0.035, s * 0.22, s * 0.07, s * 0.2);
      break;
    }
    case 'choir': {
      ctx.beginPath(); ctx.ellipse(0, 0, s * 0.55, s * 0.48, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#7b241c';
      ctx.beginPath(); ctx.ellipse(0, s * 0.08, s * 0.4, s * 0.3, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 7; i++) {
        const tx = -s * 0.33 + i * s * 0.11;
        ctx.beginPath(); ctx.moveTo(tx, -s * 0.14); ctx.lineTo(tx + s * 0.05, s * 0.1); ctx.lineTo(tx + s * 0.1, -s * 0.14); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(tx, s * 0.3); ctx.lineTo(tx + s * 0.05, s * 0.08); ctx.lineTo(tx + s * 0.1, s * 0.3); ctx.closePath(); ctx.fill();
      }
      eye(-s * 0.3, -s * 0.42); eye(0, -s * 0.52); eye(s * 0.3, -s * 0.42);
      break;
    }
    default:
      ctx.beginPath(); ctx.arc(0, 0, s * 0.45, 0, 7); ctx.fill();
      eye(-s * 0.15, -s * 0.1); eye(s * 0.15, -s * 0.1);
  }
  ctx.restore();
}

function drawPlayer(ctx, x, y, s, time) {
  const bob = Math.sin(time * 1.8) * 4;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, s * 0.66 - bob, s * 0.5, s * 0.11, 0, 0, 7); ctx.fill();
  // coat
  ctx.fillStyle = '#1a5276';
  ctx.beginPath(); ctx.moveTo(-s * 0.34, s * 0.62); ctx.quadraticCurveTo(-s * 0.36, -s * 0.3, 0, -s * 0.4);
  ctx.quadraticCurveTo(s * 0.36, -s * 0.3, s * 0.34, s * 0.62); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2b544'; ctx.fillRect(-s * 0.34, s * 0.12, s * 0.68, s * 0.09);
  // head + sou'wester hat
  ctx.fillStyle = '#f0c8a0';
  ctx.beginPath(); ctx.arc(0, -s * 0.52, s * 0.24, 0, 7); ctx.fill();
  ctx.fillStyle = '#b9770e';
  ctx.beginPath(); ctx.ellipse(0, -s * 0.66, s * 0.42, s * 0.1, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -s * 0.68, s * 0.24, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#10222e';
  ctx.beginPath(); ctx.arc(s * 0.09, -s * 0.52, s * 0.035, 0, 7); ctx.fill();
  // arm holding lantern out toward the enemies
  ctx.strokeStyle = '#1a5276'; ctx.lineWidth = s * 0.13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(s * 0.28, -s * 0.15); ctx.lineTo(s * 0.62, s * 0.08); ctx.stroke();
  const lx = s * 0.68, ly = s * 0.22;
  const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, s * 0.85);
  glow.addColorStop(0, 'rgba(255,214,120,0.55)'); glow.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(lx, ly, s * 0.85, 0, 7); ctx.fill();
  drawIcon(ctx, 'lantern', lx, ly, s * 0.42, '#ffd678');
  // harpoon on the back
  ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = s * 0.05;
  ctx.beginPath(); ctx.moveTo(-s * 0.42, s * 0.55); ctx.lineTo(-s * 0.2, -s * 0.75); ctx.stroke();
  ctx.restore();
}

// ---- shared chrome ----------------------------------------------------------
function topBar(ctx, ui, run) {
  rr(ctx, 14, 12, W - 28, 52, 12);
  ctx.fillStyle = 'rgba(8,30,44,0.88)'; ctx.fill();
  ctx.strokeStyle = 'rgba(159,197,201,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
  drawIcon(ctx, 'heart', 44, 38, 30, RED);
  text(ctx, `${run.hp}/${run.maxHp}`, 66, 39, 21, PAPER, 'left', '800');
  const bw = 150;
  rr(ctx, 150, 30, bw, 16, 8); ctx.fillStyle = '#3a1522'; ctx.fill();
  rr(ctx, 150, 30, bw * Math.max(0, run.hp / run.maxHp), 16, 8); ctx.fillStyle = '#e74c3c'; ctx.fill();
  drawIcon(ctx, 'coin', 340, 38, 30, AMBER);
  text(ctx, String(run.gold), 362, 39, 21, '#ffd678', 'left', '800');
  const floorLabel = run.floor < 0 ? 'The Drowned Archive'
    : run.floor >= 9 ? 'BOSS FLOOR' : `Floor ${run.floor + 1} of 10`;
  text(ctx, floorLabel, 470, 39, 18, MUTED, 'left', '700');
  // relics
  let rx = 720;
  for (const id of run.relics) {
    rr(ctx, rx, 20, 38, 38, 9); ctx.fillStyle = 'rgba(242,181,68,0.16)'; ctx.fill();
    ctx.strokeStyle = 'rgba(242,181,68,0.6)'; ctx.stroke();
    drawIcon(ctx, RELICS[id].icon, rx + 19, 39, 28, AMBER);
    region(ui, rx, 20, 38, 38, 'relicInfo', id);
    rx += 44;
  }
  // potions (clickable in combat)
  let px = 1046;
  for (let i = 0; i < 3; i++) {
    const id = run.potions[i];
    rr(ctx, px, 20, 38, 38, 9);
    ctx.fillStyle = id ? 'rgba(46,196,182,0.2)' : 'rgba(255,255,255,0.05)'; ctx.fill();
    ctx.strokeStyle = id ? TEAL : 'rgba(159,197,201,0.3)'; ctx.stroke();
    if (id) {
      drawIcon(ctx, POTIONS[id].icon, px + 19, 39, 28, TEAL);
      region(ui, px, 20, 38, 38, 'potion', i);
    }
    px += 44;
  }
  button(ctx, ui, 1186, 20, 76, 38, `Deck ${run.deck.length}`, 'toggleDeck', null, { size: 15, color: '#1a5276' });
}

function hpBar(ctx, x, y, w, hp, maxHp, block) {
  rr(ctx, x, y, w, 20, 9); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill();
  rr(ctx, x, y, w * Math.max(0, hp / maxHp), 20, 9);
  ctx.fillStyle = hp / maxHp > 0.35 ? '#c0392b' : '#e74c3c'; ctx.fill();
  text(ctx, `${Math.max(0, hp)}/${maxHp}`, x + w / 2, y + 11, 15, '#fff', 'center', '800');
  if (block > 0) {
    ctx.beginPath(); ctx.arc(x - 4, y + 10, 17, 0, 7);
    ctx.fillStyle = '#2471a3'; ctx.fill();
    ctx.strokeStyle = '#aed6f1'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, String(block), x - 4, y + 11, 15, '#fff', 'center', '800');
  }
}

function statusChips(ctx, x, y, chips) {
  let cx = x;
  for (const [label, color] of chips) {
    ctx.font = '700 14px system-ui, sans-serif';
    const w = ctx.measureText(label).width + 18;
    rr(ctx, cx, y, w, 24, 12); ctx.fillStyle = color; ctx.fill();
    text(ctx, label, cx + w / 2, y + 13, 14, '#fff', 'center', '700');
    cx += w + 6;
  }
}

// ---- combat -----------------------------------------------------------------
function drawCombat(ctx, ui, run) {
  const c = run.combat;
  backdrop(ctx, ui);
  topBar(ctx, ui, run);
  text(ctx, `Turn ${c.turn}`, 36, 92, 17, MUTED, 'left', '700');
  if (c.kind === 'elite') text(ctx, 'ELITE', 120, 92, 17, RED, 'left', '800');
  if (c.kind === 'boss') text(ctx, 'BOSS', 120, 92, 17, RED, 'left', '800');

  // player
  const shake = ui.shake > 0 ? Math.sin(ui.time * 60) * ui.shake * 8 : 0;
  drawPlayer(ctx, 190 + shake, 330, 190, ui.time);
  text(ctx, 'You — Tide Cartographer', 190, 468, 16, PAPER, 'center', '700');
  const pChips = [];
  if (c.playerStrength) pChips.push([`STR +${c.playerStrength}`, '#b9770e']);
  if (c.playerWeak) pChips.push([`Weak ${c.playerWeak}`, '#616a6b']);
  if (c.playerVuln) pChips.push([`Vuln ${c.playerVuln}`, '#922b21']);
  if (c.playerBrine) pChips.push([`Brine ${c.playerBrine}`, '#1a7a6d']);
  if (c.powers.thorns) pChips.push([`Thorns ${c.powers.thorns}`, '#6c3483']);
  if (c.powers.drawPerTurn) pChips.push(['+1 Draw', '#6c3483']);
  if (c.powers.energyPerTurn) pChips.push(['+1 Energy', '#6c3483']);
  if (c.powers.brinePerTurn) pChips.push([`Brine Aura ${c.powers.brinePerTurn}`, '#6c3483']);
  if (c.powers.blockPerTurn) pChips.push([`Ironhide ${c.powers.blockPerTurn}`, '#6c3483']);
  statusChips(ctx, 92, 486, pChips);
  if (c.playerBlock > 0) {
    ctx.beginPath(); ctx.arc(268, 268, 24, 0, 7);
    ctx.fillStyle = '#2471a3'; ctx.fill(); ctx.strokeStyle = '#aed6f1'; ctx.lineWidth = 2.5; ctx.stroke();
    text(ctx, String(c.playerBlock), 268, 269, 19, '#fff', 'center', '800');
    text(ctx, 'BLOCK', 268, 302, 11, '#aed6f1', 'center', '700');
  }

  // enemies
  const living = c.enemies;
  const positions = living.length === 1 ? [880] : living.length === 2 ? [720, 1010] : [600, 850, 1100];
  ui.enemyPos = [];
  living.forEach((enemy, i) => {
    const x = positions[i], y = enemy.boss ? 288 : 298;
    const s = enemy.boss ? 175 : 178;
    ui.enemyPos[i] = { x, y, s };
    if (enemy.hp <= 0) return;
    const targeted = c.selected >= 0 && cardDef(c.hand[c.selected]).target === 'enemy';
    if (targeted) {
      ctx.beginPath(); ctx.ellipse(x, y + s * 0.55, s * 0.62, s * 0.2, 0, 0, 7);
      ctx.strokeStyle = AMBER; ctx.lineWidth = 3; ctx.setLineDash([8, 6]); ctx.stroke(); ctx.setLineDash([]);
    }
    drawCreature(ctx, enemy, x, y, s, ui.time);
    // intent badge — what it will do next, readable before the hit
    const label = intentText(enemy);
    ctx.font = '800 19px system-ui, sans-serif';
    const iw = ctx.measureText(label).width + 30;
    const ix = x - iw / 2, iy = y - s * (enemy.boss ? 1.02 : 0.92);
    rr(ctx, ix, iy, iw, 34, 17);
    ctx.fillStyle = enemy.intent.kind === 'attack' ? '#922b21' : '#1a5276'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, label, x, iy + 18, 19, '#fff', 'center', '800');
    text(ctx, enemy.intent.label, ix - 10, iy + 18, 14, MUTED, 'right', '600');
    const nameY = y + s * (enemy.boss ? 0.84 : 0.62) + 14;
    text(ctx, enemy.name, x, nameY, 18, PAPER, 'center', '800');
    hpBar(ctx, x - 85, nameY + 14, 170, enemy.hp, enemy.maxHp, enemy.block);
    const chips = [];
    if (enemy.strength) chips.push([`STR +${enemy.strength}`, '#b9770e']);
    if (enemy.weak) chips.push([`Weak ${enemy.weak}`, '#616a6b']);
    if (enemy.vuln) chips.push([`Vuln ${enemy.vuln}`, '#922b21']);
    if (enemy.brine) chips.push([`Brine ${enemy.brine}`, '#1a7a6d']);
    if (nameY + 64 > 512) statusChips(ctx, x + 96, nameY + 12, chips);
    else statusChips(ctx, x - chips.length * 42, nameY + 40, chips);
    region(ui, x - s * 0.55, y - s * 0.6, s * 1.1, s * 1.25, 'enemy', i);
  });

  // combat log
  ctx.fillStyle = 'rgba(6,22,34,0.55)';
  rr(ctx, 24, 516, 272, 70, 10); ctx.fill();
  run.log.slice(-3).forEach((line, i) => {
    text(ctx, line, 36, 534 + i * 20, 13.5, i === 2 ? PAPER : MUTED, 'left', '500');
  });

  // energy orb
  ctx.beginPath(); ctx.arc(74, 650, 46, 0, 7);
  const egrad = ctx.createRadialGradient(60, 634, 6, 74, 650, 48);
  egrad.addColorStop(0, '#f9e79f'); egrad.addColorStop(1, '#b9770e');
  ctx.fillStyle = egrad; ctx.fill();
  ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, `${c.energy}/${c.maxEnergy + c.powers.energyPerTurn}`, 74, 644, 27, '#4a2f04', 'center', '800');
  text(ctx, 'ENERGY', 74, 670, 12, '#4a2f04', 'center', '800');

  // draw / discard piles
  pile(ctx, ui, 140, 596, c.drawPile.length, 'DECK', '#1a5276');
  pile(ctx, ui, 1128, 596, c.discard.length, 'DISCARD', '#5d4037');
  if (c.exhaust.length) text(ctx, `Exhausted ${c.exhaust.length}`, 1180, 584, 13, MUTED, 'center', '600');

  button(ctx, ui, 1096, 486, 160, 54, 'End Turn  (E)', 'endTurn', null, { size: 19 });

  // hand of cards, fanned along the bottom
  const hand = c.hand;
  const cardW = 150, cardH = 210;
  const spread = Math.min(130, hand.length > 1 ? 800 / (hand.length - 1) : 0);
  const startX = W / 2 - ((hand.length - 1) * spread) / 2 - cardW / 2;
  ui.handRects = [];
  hand.forEach((card, i) => {
    const hovered = ui.hoverCard === i;
    const selected = c.selected === i;
    const x = startX + i * spread;
    const y = H - cardH - 6 - (hovered || selected ? 40 : 0) + Math.abs(i - (hand.length - 1) / 2) * 4;
    const angle = (i - (hand.length - 1) / 2) * 0.028;
    ui.handRects[i] = { x, y, w: cardW, h: cardH };
    drawCard(ctx, card, x, y, cardW, cardH, {
      angle, lift: hovered || selected, selected,
      dim: !canPlay(run, i), costOverride: cardCost(run, card),
    });
    text(ctx, String(i + 1), x + cardW / 2, y + cardH - 12, 12, 'rgba(90,60,20,0.65)', 'center', '700');
  });
  if (c.selected >= 0) {
    text(ctx, 'Choose a target — click an enemy (Esc to cancel)', W / 2, 108, 19, AMBER, 'center', '800');
  } else if (hand.length) {
    text(ctx, 'Click a card to play it · keys 1–9 · E ends the turn', W / 2, 108, 15, 'rgba(159,197,201,0.85)', 'center', '600');
  }
}

function pile(ctx, ui, x, y, count, label, color) {
  for (let i = 2; i >= 0; i--) {
    rr(ctx, x + i * 3, y - i * 3, 72, 96, 9);
    ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1.5; ctx.stroke();
  }
  drawIcon(ctx, 'wave', x + 42, y + 38, 44, 'rgba(255,255,255,0.75)');
  text(ctx, String(count), x + 42, y + 72, 22, '#fff', 'center', '800');
  text(ctx, label, x + 42, y + 108, 12.5, PAPER, 'center', '800');
}

// ---- map --------------------------------------------------------------------
const NODE_STYLE = {
  battle: ['Fight', '#c0392b', 'harpoon'], elite: ['ELITE', '#922b21', 'heart'],
  rest: ['Rest', '#1e8449', 'lantern'], shop: ['Shop', '#b9770e', 'coin'],
  event: ['Event', '#6c3483', 'page'], boss: ['BOSS', '#641e16', 'aura'],
};
function nodePos(run, node) {
  const row = run.map[node.floor];
  const x = node.type === 'boss' ? 660 : 380 + (row.length === 1 ? 280 : (node.col / (row.length - 1)) * 560);
  const y = 634 - node.floor * 54;
  return { x, y };
}
function drawMap(ctx, ui, run) {
  backdrop(ctx, ui, 0.25);
  topBar(ctx, ui, run);
  text(ctx, 'The Drowned Archive', 660, 92, 30, PAPER, 'center', '800', 'Georgia, serif');
  const available = new Set(availableNodes(run).map((n) => n.id));
  const visited = new Set(run.visited);
  // edges
  for (const row of run.map) for (const node of row) {
    const from = nodePos(run, node);
    for (const nextId of node.next) {
      const to = nodePos(run, nodeById(run, nextId));
      const onPath = visited.has(node.id) && visited.has(nextId);
      const open = node.id === run.nodeId && available.has(nextId);
      ctx.strokeStyle = onPath ? AMBER : open ? 'rgba(242,181,68,0.75)' : 'rgba(159,197,201,0.3)';
      ctx.lineWidth = onPath || open ? 3.5 : 2;
      ctx.setLineDash(onPath || open ? [] : [5, 6]);
      ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  for (const row of run.map) for (const node of row) {
    const { x, y } = nodePos(run, node);
    const [label, color, icon] = NODE_STYLE[node.type];
    const isAvailable = available.has(node.id);
    const isVisited = visited.has(node.id);
    const r = node.type === 'boss' ? 30 : 21;
    if (isAvailable) {
      const pulse = 1 + Math.sin(ui.time * 4) * 0.1;
      ctx.beginPath(); ctx.arc(x, y, r * 1.35 * pulse, 0, 7);
      ctx.strokeStyle = AMBER; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7);
    ctx.fillStyle = isVisited ? '#5d6d7e' : color; ctx.fill();
    ctx.strokeStyle = isAvailable ? '#fff3d6' : 'rgba(255,255,255,0.45)';
    ctx.lineWidth = isAvailable ? 3 : 1.5; ctx.stroke();
    drawIcon(ctx, icon, x, y, r * 1.15, '#fff8e7');
    text(ctx, label, x, y + r + 11, 12.5, isAvailable ? AMBER : MUTED, 'center', '800');
    if (node.id === run.nodeId) text(ctx, 'YOU ▸', x - r - 8, y, 13, TEAL, 'right', '800');
    if (isAvailable) region(ui, x - r - 8, y - r - 8, (r + 8) * 2, (r + 8) * 2 + 18, 'node', node.id);
  }
  // legend
  const legend = [['Fight', 'battle'], ['ELITE — relic reward', 'elite'], ['Rest — heal or upgrade', 'rest'],
    ['Shop — cards & relics', 'shop'], ['Event — a strange room', 'event'], ['BOSS — end the run', 'boss']];
  rr(ctx, 36, 168, 218, 196, 12); ctx.fillStyle = 'rgba(8,30,44,0.85)'; ctx.fill();
  ctx.strokeStyle = 'rgba(159,197,201,0.35)'; ctx.stroke();
  text(ctx, 'Rooms', 56, 192, 17, PAPER, 'left', '800');
  legend.forEach(([label, type], i) => {
    const [, color, icon] = NODE_STYLE[type];
    ctx.beginPath(); ctx.arc(66, 222 + i * 24, 10, 0, 7); ctx.fillStyle = color; ctx.fill();
    drawIcon(ctx, icon, 66, 222 + i * 24, 13, '#fff8e7');
    text(ctx, label, 86, 223 + i * 24, 14.5, PAPER, 'left', '600');
  });
  text(ctx, `Deck: ${run.deck.length} cards · Relics: ${run.relics.length} · Choose a glowing room`, 660, 696, 15, MUTED, 'center', '600');
}

// ---- reward / shop / rest / event / picker ----------------------------------
function panel(ctx, x, y, w, h) {
  rr(ctx, x, y, w, h, 18);
  ctx.fillStyle = 'rgba(10,34,50,0.94)'; ctx.fill();
  ctx.strokeStyle = 'rgba(242,181,68,0.55)'; ctx.lineWidth = 2; ctx.stroke();
}
function drawReward(ctx, ui, run) {
  backdrop(ctx, ui, 0.3);
  topBar(ctx, ui, run);
  const reward = run.reward;
  panel(ctx, 190, 96, 900, 540);
  text(ctx, 'Victory!', 640, 146, 40, AMBER, 'center', '800', 'Georgia, serif');
  const extras = [`+${reward.gold} gold`];
  if (reward.relic) extras.push(`Relic: ${RELICS[reward.relic].name}`);
  if (reward.potion) extras.push(`Potion: ${POTIONS[reward.potion].name}`);
  text(ctx, extras.join('   ·   '), 640, 188, 19, PAPER, 'center', '700');
  if (reward.relic) text(ctx, RELICS[reward.relic].text, 640, 214, 15, MUTED, 'center', '500');
  text(ctx, 'Add one card to your deck:', 640, 250, 19, PAPER, 'center', '700');
  reward.cards.forEach((id, i) => {
    const x = 300 + i * 240, y = 282;
    const hover = ui.mouse.x >= x && ui.mouse.x <= x + 190 && ui.mouse.y >= y && ui.mouse.y <= y + 266;
    drawCard(ctx, { id, upgraded: false }, x, y - (hover ? 12 : 0), 190, 266, { lift: hover });
    region(ui, x, y - 12, 190, 278, 'rewardCard', id);
  });
  button(ctx, ui, 560, 570, 160, 48, 'Skip card', 'rewardCard', null, { color: '#33505e' });
}
function drawShop(ctx, ui, run) {
  backdrop(ctx, ui, 0.3);
  topBar(ctx, ui, run);
  const shop = run.shop;
  text(ctx, "The Salvage Stall", 640, 104, 36, PAPER, 'center', '800', 'Georgia, serif');
  text(ctx, `You have ${run.gold} gold. Click to buy.`, 640, 138, 17, MUTED, 'center', '600');
  shop.cards.forEach((item, i) => {
    const x = 92 + i * 228, y = 168;
    drawCard(ctx, { id: item.id, upgraded: false }, x, y, 176, 246, { dim: item.sold || run.gold < item.price });
    if (item.sold) text(ctx, 'SOLD', x + 88, y + 123, 26, AMBER, 'center', '800');
    else {
      drawIcon(ctx, 'coin', x + 62, y + 272, 26, AMBER);
      text(ctx, String(item.price), x + 84, y + 273, 21, run.gold >= item.price ? '#ffd678' : RED, 'left', '800');
      region(ui, x, y, 176, 290, 'buyCard', i);
    }
  });
  const tiles = [];
  if (shop.relic) tiles.push({ kind: 'relic', name: RELICS[shop.relic.id].name, desc: RELICS[shop.relic.id].text, icon: RELICS[shop.relic.id].icon, price: shop.relic.price, sold: shop.relic.sold });
  tiles.push({ kind: 'potion', name: POTIONS[shop.potion.id].name, desc: POTIONS[shop.potion.id].text, icon: POTIONS[shop.potion.id].icon, price: shop.potion.price, sold: shop.potion.sold || run.potions.length >= 3 });
  tiles.push({ kind: 'remove', name: 'Thin the Deck', desc: 'Remove a card from your deck', icon: 'page', price: shop.removePrice, sold: shop.removed });
  tiles.forEach((tile, i) => {
    const x = 180 + i * 320, y = 492, w = 290, h = 118;
    rr(ctx, x, y, w, h, 14);
    ctx.fillStyle = tile.sold ? 'rgba(40,60,72,0.9)' : 'rgba(16,52,72,0.95)'; ctx.fill();
    ctx.strokeStyle = 'rgba(242,181,68,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
    drawIcon(ctx, tile.icon, x + 44, y + 44, 52, tile.sold ? MUTED : AMBER);
    text(ctx, tile.name, x + 82, y + 34, 19, PAPER, 'left', '800');
    wrap(ctx, tile.desc, x + 82, y + 60, w - 96, 19, 14.5, MUTED);
    if (tile.sold) text(ctx, tile.kind === 'potion' && run.potions.length >= 3 && !shop.potion.sold ? 'POTIONS FULL' : 'SOLD', x + w / 2, y + 98, 15, AMBER, 'center', '800');
    else {
      drawIcon(ctx, 'coin', x + 96, y + 98, 24, AMBER);
      text(ctx, String(tile.price), x + 116, y + 99, 19, run.gold >= tile.price ? '#ffd678' : RED, 'left', '800');
      region(ui, x, y, w, h, 'buyTile', tile.kind);
    }
  });
  button(ctx, ui, 1086, 636, 160, 50, 'Leave shop', 'leaveRoom', null);
}
function drawRest(ctx, ui, run) {
  backdrop(ctx, ui, 0.2);
  topBar(ctx, ui, run);
  text(ctx, 'A Dry Reading Nook', 640, 150, 38, PAPER, 'center', '800', 'Georgia, serif');
  text(ctx, 'One shelf above the waterline, a candle still burning. Rest, or sharpen a card.', 640, 192, 17.5, MUTED, 'center', '600');
  const heal = Math.round(run.maxHp * 0.3) + (run.relics.includes('gullfeather') ? 12 : 0);
  const choices = [
    { action: 'restHeal', icon: 'heart', title: 'Rest', desc: `Heal ${heal} HP (${run.hp} → ${Math.min(run.maxHp, run.hp + heal)})` },
    { action: 'restUpgrade', icon: 'page', title: 'Study', desc: 'Upgrade a card in your deck' },
  ];
  choices.forEach((choice, i) => {
    const x = 300 + i * 360, y = 270, w = 320, h = 220;
    const hover = ui.mouse.x >= x && ui.mouse.x <= x + w && ui.mouse.y >= y && ui.mouse.y <= y + h;
    rr(ctx, x, y, w, h, 18);
    ctx.fillStyle = hover ? 'rgba(24,74,100,0.97)' : 'rgba(14,46,66,0.95)'; ctx.fill();
    ctx.strokeStyle = AMBER; ctx.lineWidth = hover ? 3 : 1.5; ctx.stroke();
    drawIcon(ctx, choice.icon, x + w / 2, y + 66, 84, AMBER);
    text(ctx, choice.title, x + w / 2, y + 138, 28, PAPER, 'center', '800');
    text(ctx, choice.desc, x + w / 2, y + 176, 16.5, MUTED, 'center', '600');
    region(ui, x, y, w, h, choice.action, null);
  });
}
function drawEvent(ctx, ui, run) {
  backdrop(ctx, ui, 0.3);
  topBar(ctx, ui, run);
  const event = run.event;
  panel(ctx, 290, 110, 700, 500);
  drawIcon(ctx, 'page', 640, 176, 64, AMBER);
  text(ctx, event.title, 640, 232, 32, PAPER, 'center', '800', 'Georgia, serif');
  wrap(ctx, event.body, 640, 276, 600, 25, 17.5, MUTED, 'center');
  if (event.resolved) {
    wrap(ctx, event.resolved, 640, 392, 600, 25, 19, TEAL, 'center');
    button(ctx, ui, 550, 500, 180, 52, 'Continue', 'leaveRoom', null);
  } else {
    event.choices.forEach((choice, i) => {
      const y = 372 + i * 74;
      button(ctx, ui, 390, y, 500, 58, `${choice.label} — ${choice.detail}`, 'eventChoice', i, { size: 16.5, color: '#1a5276' });
    });
    if (run.message) text(ctx, run.message, 640, 606, 16, RED, 'center', '700');
  }
}
function drawPicker(ctx, ui, run) {
  backdrop(ctx, ui, 0.35);
  topBar(ctx, ui, run);
  const upgrading = run.screen === 'upgrade';
  text(ctx, upgrading ? 'Choose a card to upgrade' : 'Choose a card to remove', 640, 104, 30, PAPER, 'center', '800', 'Georgia, serif');
  const cards = run.deck;
  const perRow = 7, cw = 150, ch = 210;
  const rows = Math.ceil(cards.length / perRow);
  const startY = rows > 2 ? 128 : 150;
  const scale = rows > 2 ? 0.82 : 1;
  cards.forEach((card, i) => {
    const col = i % perRow, row = Math.floor(i / perRow);
    const x = 640 - (perRow * (cw * scale + 14)) / 2 + col * (cw * scale + 14);
    const y = startY + row * (ch * scale + 16);
    const disabled = upgrading && card.upgraded;
    drawCard(ctx, card, x, y, cw * scale, ch * scale, { dim: disabled });
    if (!disabled) region(ui, x, y, cw * scale, ch * scale, upgrading ? 'upgradePick' : 'removePick', card.uid);
  });
  button(ctx, ui, 1086, 636, 160, 50, 'Back', 'pickerBack', null, { color: '#33505e' });
}

// ---- title / end --------------------------------------------------------------
function drawTitle(ctx, ui, run) {
  backdrop(ctx, ui);
  drawPlayer(ctx, 300, 380, 230, ui.time);
  drawCreature(ctx, { art: 'crab', tint: '#e2703a', slot: 1 }, 990, 360, 210, ui.time);
  drawCreature(ctx, { art: 'jelly', tint: '#c39bd3', slot: 2 }, 1130, 250, 130, ui.time);
  text(ctx, 'SALT & CINDER', 640, 150, 76, '#fff3d6', 'center', '800', 'Georgia, serif');
  text(ctx, 'A roguelike deckbuilder in the Drowned Archive', 640, 204, 22, TEAL, 'center', '700');
  const lines = [
    'Chart a route through 10 floors of flooded stacks.',
    'Build your deck card by card — attacks, skills and powers that combine.',
    'Read each enemy\'s intent before it lands. Spend energy wisely.',
    'Rest, shop, brave elites for relics, and face the Archivist Below.',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 268 + i * 30, 18.5, PAPER, 'center', '600'));
  button(ctx, ui, 520, 420, 240, 62, 'Begin the dive', 'start', null, { size: 23 });
  text(ctx, 'Mouse or keys 1–9 to play cards · E ends turn · D views deck · M mutes', 640, 528, 15.5, MUTED, 'center', '600');
  text(ctx, `Seed ${run.seed} — every run charts a different archive`, 640, 556, 14, 'rgba(159,197,201,0.7)', 'center', '500');
}
function drawEnd(ctx, ui, run) {
  backdrop(ctx, ui, run.screen === 'win' ? 0.1 : 0.45);
  topBar(ctx, ui, run);
  const won = run.screen === 'win';
  if (won) drawPlayer(ctx, 640, 300, 210, ui.time);
  text(ctx, won ? 'The Archive Breathes Again' : 'The Flood Takes Another Reader', 640, won ? 452 : 240, 42, won ? AMBER : RED, 'center', '800', 'Georgia, serif');
  text(ctx, won
    ? 'The Archivist Below closes its ledger. Dawn light reaches the stacks.'
    : `You reached floor ${Math.max(1, run.floor + 1)}. The cards drift down without you.`,
    640, won ? 492 : 284, 18, PAPER, 'center', '600');
  const stats = [
    ['Battles won', run.stats.battles], ['Cards played', run.stats.cardsPlayed],
    ['Damage dealt', run.stats.damageDealt], ['Gold earned', run.stats.goldEarned],
    ['Deck size', run.deck.length], ['Relics', run.relics.length], ['SCORE', score(run)],
  ];
  stats.forEach(([label, value], i) => {
    const y = (won ? 528 : 330) + i * 0; // single row of chips instead
    void y;
    const x = 190 + i * 132;
    rr(ctx, x, won ? 522 : 322, 122, 64, 10);
    ctx.fillStyle = 'rgba(10,34,50,0.9)'; ctx.fill();
    ctx.strokeStyle = 'rgba(159,197,201,0.35)'; ctx.stroke();
    text(ctx, String(value), x + 61, (won ? 522 : 322) + 24, 22, label === 'SCORE' ? AMBER : PAPER, 'center', '800');
    text(ctx, label, x + 61, (won ? 522 : 322) + 48, 12.5, MUTED, 'center', '600');
  });
  button(ctx, ui, 520, won ? 616 : 430, 240, 56, 'Dive again', 'restart', null, { size: 21 });
}

// ---- overlays -----------------------------------------------------------------
function drawDeckOverlay(ctx, ui, run) {
  ctx.fillStyle = 'rgba(4,14,22,0.82)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, `Your deck — ${run.deck.length} cards`, 640, 56, 28, PAPER, 'center', '800', 'Georgia, serif');
  const sorted = [...run.deck].sort((a, b) =>
    CARD_DEFS[a.id].type.localeCompare(CARD_DEFS[b.id].type) || CARD_DEFS[a.id].name.localeCompare(CARD_DEFS[b.id].name));
  const perRow = 8, cw = 138, ch = 193;
  sorted.forEach((card, i) => {
    const col = i % perRow, row = Math.floor(i / perRow);
    if (row > 2) return;
    const x = 640 - (perRow * (cw + 12)) / 2 + col * (cw + 12);
    drawCard(ctx, card, x, 92 + row * (ch + 14), cw, ch);
  });
  if (sorted.length > perRow * 3) text(ctx, `…and ${sorted.length - perRow * 3} more`, 640, 92 + 3 * (ch + 14), 16, MUTED, 'center', '600');
  button(ctx, ui, 560, 656, 160, 48, 'Close (D)', 'toggleDeck', null, { color: '#33505e' });
}
function drawTooltip(ctx, ui, run) {
  if (!ui.tooltip) return;
  const { title, body } = ui.tooltip;
  ctx.font = '600 15px system-ui, sans-serif';
  const w = Math.max(ctx.measureText(title).width, ctx.measureText(body).width) + 28;
  const x = Math.min(ui.mouse.x + 16, W - w - 10), y = Math.min(ui.mouse.y + 18, H - 84);
  rr(ctx, x, y, w, 66, 10);
  ctx.fillStyle = 'rgba(6,22,34,0.96)'; ctx.fill();
  ctx.strokeStyle = AMBER; ctx.lineWidth = 1.5; ctx.stroke();
  text(ctx, title, x + 14, y + 22, 16, AMBER, 'left', '800');
  text(ctx, body, x + 14, y + 46, 15, PAPER, 'left', '500');
}

// ---- entry point ---------------------------------------------------------------
export function draw(ctx, ui, run) {
  ui.regions = [];
  ctx.clearRect(0, 0, W, H);
  switch (run.screen) {
    case 'title': drawTitle(ctx, ui, run); break;
    case 'map': drawMap(ctx, ui, run); break;
    case 'combat': drawCombat(ctx, ui, run); break;
    case 'reward': drawReward(ctx, ui, run); break;
    case 'shop': drawShop(ctx, ui, run); break;
    case 'rest': drawRest(ctx, ui, run); break;
    case 'event': drawEvent(ctx, ui, run); break;
    case 'upgrade': case 'remove': drawPicker(ctx, ui, run); break;
    case 'win': case 'lose': drawEnd(ctx, ui, run); break;
    default: drawMap(ctx, ui, run);
  }
  // floating combat text
  for (const floater of ui.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - floater.t / 1.1);
    text(ctx, floater.text, floater.x, floater.y - floater.t * 56, floater.size || 30, floater.color, 'center', '800');
  }
  ctx.globalAlpha = 1;
  if (ui.showDeck && run.screen !== 'title') drawDeckOverlay(ctx, ui, run);
  drawTooltip(ctx, ui, run);
}
