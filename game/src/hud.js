// HUD: quest tracker, compass, minimap, bars, hotbar, dialogue, shop,
// inventory, help, title and the full-screen map of the Vale.
import { WORLD, ZONES, ITEMS, clamp } from './config.js';
import { ROADS, RIVER, LAKE, SEA_Y, LANDMARKS } from './world.js';

function panel(g, x, y, w, h, alpha = 0.78) {
  g.fillStyle = `rgba(18,30,24,${alpha})`;
  g.beginPath(); g.roundRect(x, y, w, h, 16); g.fill();
  g.strokeStyle = 'rgba(255,216,150,0.55)'; g.lineWidth = 2; g.stroke();
}
function text(g, s, x, y, size = 16, color = '#fff8e7', bold = false, align = 'left') {
  g.font = `${bold ? 'bold ' : ''}${size}px system-ui, sans-serif`;
  g.textAlign = align; g.fillStyle = color; g.fillText(s, x, y);
}
function bar(g, x, y, w, h, frac, color, label) {
  g.fillStyle = 'rgba(0,0,0,0.55)'; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill();
  g.fillStyle = color; g.beginPath(); g.roundRect(x + 2, y + 2, Math.max(0, (w - 4) * clamp(frac, 0, 1)), h - 4, h / 2); g.fill();
  text(g, label, x + w / 2, y + h - 4, 12.5, '#ffffff', true, 'center');
}
export function clockLabel(dayT) {
  const mins = Math.floor(dayT * 24 * 60);
  const hh = String(Math.floor(mins / 60)).padStart(2, '0');
  const mm = String(mins % 60).padStart(2, '0');
  const icon = dayT > 0.27 && dayT < 0.78 ? '☀' : '🌙';
  return `${icon} ${hh}:${mm}`;
}
const WEATHER_LABEL = { clear: '☀ Clear', rain: '🌧 Rain', snow: '❄ Snow', petals: '🌸 Petal drift', sand: '🌪 Sand wind' };

function drawMinimap(g, state, x, y, r) {
  g.save();
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.clip();
  g.fillStyle = '#5d8a48'; g.fillRect(x - r, y - r, r * 2, r * 2);
  const sx = (wx) => x - r + (wx / WORLD.width) * r * 2;
  const sy = (wy) => y - r + (wy / WORLD.height) * r * 2;
  for (const z of ZONES) {
    g.fillStyle = z.ground; g.globalAlpha = 0.9;
    g.beginPath(); g.arc(sx(z.x), sy(z.y), (z.r / WORLD.width) * r * 2, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
  g.fillStyle = '#2b84a8'; g.fillRect(x - r, sy(SEA_Y), r * 2, y + r - sy(SEA_Y));
  g.beginPath(); g.ellipse(sx(LAKE.x), sy(LAKE.y), (LAKE.rx / WORLD.width) * r * 2, (LAKE.ry / WORLD.height) * r * 2, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#63c7d6'; g.lineWidth = 3;
  g.beginPath(); RIVER.forEach(([px, py], i) => i ? g.lineTo(sx(px), sy(py)) : g.moveTo(sx(px), sy(py))); g.stroke();
  g.strokeStyle = '#dec493'; g.lineWidth = 2.6;
  for (const road of ROADS) { g.beginPath(); road.forEach(([px, py], i) => i ? g.lineTo(sx(px), sy(py)) : g.moveTo(sx(px), sy(py))); g.stroke(); }
  for (const lm of LANDMARKS) {
    g.fillStyle = state.discovered.has(lm.id) ? '#ffd166' : 'rgba(255,255,255,0.75)';
    g.beginPath(); g.arc(sx(lm.x), sy(lm.y), 3.4, 0, Math.PI * 2); g.fill();
  }
  if (state.routeTarget) {
    g.fillStyle = '#ffd166'; g.font = 'bold 17px system-ui, sans-serif'; g.textAlign = 'center';
    g.fillText('★', sx(state.routeTarget.x), sy(state.routeTarget.y) + 6);
  }
  // Player arrow.
  const px = sx(state.player.x), py = sy(state.player.y);
  g.save(); g.translate(px, py); g.rotate(Math.atan2(state.player.faceY, state.player.faceX));
  g.fillStyle = '#ffffff'; g.strokeStyle = '#c1502e'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(10, 0); g.lineTo(-7, -6); g.lineTo(-7, 6); g.closePath(); g.fill(); g.stroke();
  g.restore();
  g.restore();
  g.strokeStyle = 'rgba(255,216,150,0.9)'; g.lineWidth = 3.5;
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
  text(g, 'N', x, y - r - 7, 15, '#ffd166', true, 'center');
}

function drawFullMap(g, state, W, H) {
  g.fillStyle = 'rgba(10,20,16,0.72)'; g.fillRect(0, 0, W, H);
  const mw = 1000, mh = 548, x = (W - mw) / 2, y = (H - mh) / 2 + 18;
  panel(g, x - 18, y - 58, mw + 36, mh + 96, 0.94);
  text(g, '🗺  SUNDARA VALE — six zones, 14 landmarks, one good deer', W / 2, y - 22, 25, '#ffd166', true, 'center');
  const sx = (wx) => x + (wx / WORLD.width) * mw;
  const sy = (wy) => y + (wy / WORLD.height) * mh;
  g.save(); g.beginPath(); g.roundRect(x, y, mw, mh, 14); g.clip();
  g.fillStyle = '#6f9e52'; g.fillRect(x, y, mw, mh);
  for (const z of ZONES) {
    g.fillStyle = z.ground; g.globalAlpha = 0.95;
    g.beginPath(); g.arc(sx(z.x), sy(z.y), (z.r / WORLD.width) * mw * 0.84, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
  g.fillStyle = '#2b84a8'; g.fillRect(x, sy(SEA_Y), mw, y + mh - sy(SEA_Y));
  g.beginPath(); g.ellipse(sx(LAKE.x), sy(LAKE.y), (LAKE.rx / WORLD.width) * mw, (LAKE.ry / WORLD.height) * mh, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#63c7d6'; g.lineWidth = 6;
  g.beginPath(); RIVER.forEach(([px, py], i) => i ? g.lineTo(sx(px), sy(py)) : g.moveTo(sx(px), sy(py))); g.stroke();
  g.strokeStyle = '#dec493'; g.lineWidth = 5;
  for (const road of ROADS) { g.beginPath(); road.forEach(([px, py], i) => i ? g.lineTo(sx(px), sy(py)) : g.moveTo(sx(px), sy(py))); g.stroke(); }
  for (const z of ZONES) {
    text(g, z.name.toUpperCase(), sx(z.x), sy(z.y) - 54, 17, 'rgba(24,42,28,0.92)', true, 'center');
    text(g, z.blurb, sx(z.x), sy(z.y) - 34, 12.5, 'rgba(24,42,28,0.75)', false, 'center');
  }
  for (const lm of LANDMARKS) {
    const found = state.discovered.has(lm.id);
    g.font = '19px system-ui, sans-serif'; g.textAlign = 'center';
    g.globalAlpha = found ? 1 : 0.55; g.fillText(lm.icon, sx(lm.x), sy(lm.y) + 6); g.globalAlpha = 1;
    text(g, lm.name, sx(lm.x), sy(lm.y) + 24, 12, found ? '#20301f' : 'rgba(32,48,31,0.62)', found, 'center');
  }
  for (const npc of state.world.npcs) {
    g.fillStyle = npc.color; g.beginPath(); g.arc(sx(npc.x), sy(npc.y), 4, 0, Math.PI * 2); g.fill();
  }
  if (state.routeTarget) {
    g.strokeStyle = '#e4572e'; g.lineWidth = 3.5; g.setLineDash([8, 8]);
    g.beginPath(); g.moveTo(sx(state.player.x), sy(state.player.y)); g.lineTo(sx(state.routeTarget.x), sy(state.routeTarget.y)); g.stroke();
    g.setLineDash([]);
    text(g, '★ QUEST', sx(state.routeTarget.x) + 92, sy(state.routeTarget.y) + 4, 16, '#c1502e', true, 'center');
  }
  g.fillStyle = '#ffffff'; g.strokeStyle = '#c1502e'; g.lineWidth = 3;
  g.beginPath(); g.arc(sx(state.player.x), sy(state.player.y), 9, 0, Math.PI * 2); g.fill(); g.stroke();
  text(g, 'YOU', sx(state.player.x), sy(state.player.y) - 16, 14, '#c1502e', true, 'center');
  g.restore();
  text(g, `Explored ${state.completion()}%  ·  Quests ${state.doneCount}/24  ·  Landmarks ${state.discovered.size}/14  ·  Star Shards ${state.inv.shard}/60  ·  M / Esc close`, W / 2, y + mh + 30, 16, '#fff8e7', true, 'center');
}

export function drawHud(g, state, W, H, t) {
  // Quest tracker, top-left.
  panel(g, 18, 18, 372, state.activeQuest ? 118 : 82);
  text(g, '✦ SUNDARA VALE', 36, 48, 21, '#ffd166', true);
  text(g, `${state.zone.name} · ${clockLabel(state.dayT)} · ${WEATHER_LABEL[state.weather]}`, 36, 72, 14.5, '#cfe8d8');
  if (state.activeQuest) {
    const q = state.activeQuest;
    text(g, `★ ${q.title}`, 36, 98, 16.5, '#ffffff', true);
    text(g, state.questProgressText(), 36, 120, 14, '#ffe9b8');
  } else {
    text(g, 'Find a villager with ! to take a quest', 36, 92, 14.5, '#ffe9b8');
  }
  // Compass strip, top-centre.
  panel(g, W / 2 - 190, 18, 380, 40, 0.62);
  const dirs = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
  const heading = Math.atan2(state.player.faceY, state.player.faceX);
  for (let i = -3; i <= 3; i++) {
    const idx = ((Math.round(heading / (Math.PI / 4)) + i) % 8 + 8) % 8;
    const label = dirs[idx];
    text(g, label, W / 2 + i * 52, 45, i === 0 ? 19 : 14, i === 0 ? '#ffd166' : '#cfe8d8', i === 0, 'center');
  }
  text(g, '▼', W / 2, 66, 13, '#ffd166', true, 'center');
  // Coins / level, top-right beside minimap.
  drawMinimap(g, state, W - 108, 118, 88);
  panel(g, W - 330, 18, 132, 64);
  text(g, `🪙 ${state.coins}`, W - 314, 46, 20, '#ffd166', true);
  text(g, `Level ${state.level} · ${state.doneCount}/24 quests`, W - 314, 68, 13, '#cfe8d8');
  // Bars + hotbar, bottom-left.
  panel(g, 18, H - 118, 330, 100);
  bar(g, 34, H - 102, 298, 19, state.hp / state.maxHp, '#e63946', `❤ ${Math.ceil(state.hp)} / ${state.maxHp}`);
  bar(g, 34, H - 77, 298, 16, state.stamina / 100, '#43aa8b', state.player.mounted ? '🦌 Riding Biscuit — F dismount' : '⚡ Stamina — Shift sprint');
  bar(g, 34, H - 55, 298, 16, state.xp / state.xpNext, '#f4d35e', `XP ${state.xp} / ${state.xpNext}`);
  const slotW = 86;
  ITEMS.forEach((item, i) => {
    const x = W / 2 - (ITEMS.length * slotW) / 2 + i * slotW;
    panel(g, x, H - 86, slotW - 8, 68, 0.72);
    text(g, item.icon, x + (slotW - 8) / 2, H - 50, 24, '#fff', false, 'center');
    text(g, `${item.name.split(' ')[1] || item.name} ×${state.inv[item.id] || 0}`, x + (slotW - 8) / 2, H - 28, 12, '#ffe9b8', true, 'center');
  });
  panel(g, W - 468, H - 124, 450, 30, 0.62);
  text(g, 'WASD move · E talk/gather · F ride · Space sword · M map · H help', W - 30, H - 103, 13.5, 'rgba(255,248,231,0.95)', true, 'right');
  // Context prompt.
  if (state.prompt && !state.dialogue && !state.shopOpen) {
    const w = g.measureText(state.prompt).width;
    panel(g, W / 2 - Math.max(150, w / 2 + 70), H - 168, Math.max(300, w + 140), 46, 0.88);
    text(g, state.prompt, W / 2, H - 139, 18, '#ffd166', true, 'center');
  }
  // Zone banner.
  if (state.banner > 0) {
    g.globalAlpha = clamp(state.banner, 0, 1);
    text(g, state.zone.name.toUpperCase(), W / 2, 128, 44, '#fff8e7', true, 'center');
    text(g, state.zone.blurb, W / 2, 156, 18, '#ffe9b8', false, 'center');
    g.globalAlpha = 1;
  }
  // Toast.
  if (state.toast && state.toast.life > 0) {
    g.globalAlpha = clamp(state.toast.life, 0, 1);
    panel(g, W / 2 - 320, 176, 640, 52, 0.9);
    text(g, state.toast.text, W / 2, 209, 19, '#ffd166', true, 'center');
    g.globalAlpha = 1;
  }
  if (state.dialogue) drawDialogue(g, state, W, H);
  if (state.shopOpen) drawShop(g, state, W, H);
  if (state.invOpen) drawInventory(g, state, W, H);
  if (state.helpOpen) drawHelp(g, W, H);
  if (state.mapOpen) drawFullMap(g, state, W, H);
  if (state.titleOpen) drawTitle(g, state, W, H, t);
  if (state.paused && !state.titleOpen) {
    g.fillStyle = 'rgba(10,20,16,0.55)'; g.fillRect(0, 0, W, H);
    text(g, '⏸ PAUSED — P to resume', W / 2, H / 2, 36, '#fff8e7', true, 'center');
  }
}

function wrap(g, s, x, y, maxW, lh, size, color) {
  g.font = `${size}px system-ui, sans-serif`; g.fillStyle = color; g.textAlign = 'left';
  const words = s.split(' '); let line = ''; let yy = y;
  for (const word of words) {
    if (g.measureText(line + word).width > maxW && line) { g.fillText(line, x, yy); yy += lh; line = ''; }
    line += word + ' ';
  }
  if (line) g.fillText(line, x, yy);
  return yy + lh;
}
function drawDialogue(g, state, W, H) {
  const d = state.dialogue;
  panel(g, W / 2 - 430, H - 262, 860, 158, 0.94);
  g.fillStyle = d.color; g.beginPath(); g.arc(W / 2 - 372, H - 196, 34, 0, Math.PI * 2); g.fill();
  text(g, '🙂', W / 2 - 372, H - 184, 34, '#fff', false, 'center');
  text(g, d.name, W / 2 - 318, H - 222, 23, '#ffd166', true);
  wrap(g, d.text, W / 2 - 318, H - 192, 690, 25, 18, '#fff8e7');
  text(g, d.hint || 'E / Esc — close', W / 2 + 398, H - 122, 14, '#cfe8d8', true, 'right');
}
function drawShop(g, state, W, H) {
  panel(g, W / 2 - 330, 120, 660, 430, 0.95);
  text(g, `🪙 ${state.shopName}`, W / 2, 168, 27, '#ffd166', true, 'center');
  text(g, `Your coins: ${state.coins}   ·   1-5 buy · Shift+1-5 sell · Esc close`, W / 2, 198, 16, '#cfe8d8', false, 'center');
  ITEMS.filter((i) => i.price > 0).forEach((item, i) => {
    const y = 248 + i * 56;
    panel(g, W / 2 - 290, y - 34, 580, 48, 0.55);
    text(g, `${i + 1}. ${item.icon} ${item.name}`, W / 2 - 266, y, 19, '#fff8e7', true);
    text(g, `buy ${item.price}🪙 · sell ${Math.max(1, Math.floor(item.price / 2))}🪙 · you have ×${state.inv[item.id] || 0}`, W / 2 + 266, y, 16, '#ffe9b8', false, 'right');
  });
  text(g, 'Bread & potion heal you (Q eat · R drink). Herbs, crystals and fish sell well.', W / 2, 528, 15, '#cfe8d8', false, 'center');
}
function drawInventory(g, state, W, H) {
  panel(g, W / 2 - 300, 130, 600, 400, 0.95);
  text(g, '🎒 YOUR PACK', W / 2, 182, 28, '#ffd166', true, 'center');
  ITEMS.forEach((item, i) => {
    const y = 236 + i * 42;
    text(g, `${item.icon} ${item.name}`, W / 2 - 240, y, 19, '#fff8e7', true);
    text(g, `× ${state.inv[item.id] || 0}${item.price ? `   (${item.price}🪙 each)` : '   (priceless)'}`, W / 2 + 240, y, 17, '#ffe9b8', false, 'right');
  });
  text(g, `Quests done ${state.doneCount}/24 · Landmarks ${state.discovered.size}/14 · Zones visited ${state.zonesVisited.size}/6 · Explored ${state.completion()}%`, W / 2, 500, 16, '#cfe8d8', true, 'center');
}
function drawHelp(g, W, H) {
  panel(g, W / 2 - 380, 92, 760, 520, 0.96);
  text(g, 'HOW TO WANDER THE VALE', W / 2, 142, 29, '#ffd166', true, 'center');
  const lines = [
    'WASD / Arrows — walk        Shift — sprint (stamina)',
    'F — ride / dismount Biscuit the deer (fast travel on legs)',
    'E — talk, accept & hand in quests, gather, fish, discover',
    'Space / J — sword swing (slimes drop coins & XP)',
    'M — full map with quest route    I — pack    H — this help',
    'Q — eat Ember Bread (+30❤)    R — drink Sun Potion (+70❤)',
    'Click — set a ⚑ waypoint        P — pause    N — mute',
    '',
    'Follow the golden dotted route to your quest. Villagers with',
    '! have work; ? means your quest is ready to hand in.',
    'Gather herbs, crystals and fish, sell them at the 3 shops,',
    'collect 60 Star Shards, discover 14 landmarks, visit all',
    '6 zones and finish 24 quests to claim the Crown of the Vale.',
    'Day turns to night, weather rolls in by zone — lanterns',
    'light the port after dark. Progress saves automatically.',
  ];
  lines.forEach((s, i) => text(g, s, W / 2 - 330, 190 + i * 27, 17.5, '#fff8e7'));
}
function drawTitle(g, state, W, H, t) {
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, 'rgba(18,38,52,0.34)'); grad.addColorStop(1, 'rgba(18,30,24,0.78)');
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  text(g, '✦ SUNDARA VALE ✦', W / 2, 168, 76, '#ffd166', true, 'center');
  text(g, 'An open world of six zones, 24 quests, 18 villagers, 14 landmarks — and one very patient deer.', W / 2, 210, 21, '#fff8e7', true, 'center');
  const chips = ['🗺 6 zones', '★ 24 quests', '🦌 ride Biscuit', '🌦 day · night · weather', '🪙 shops & trade', '⚔ slime fields', '🌟 60 star shards'];
  let cx = W / 2 - 575;
  for (const chip of chips) {
    g.font = 'bold 15px system-ui, sans-serif';
    const w = g.measureText(chip).width + 24;
    panel(g, cx, 238, w, 40, 0.8);
    text(g, chip, cx + w / 2, 264, 15, '#ffe9b8', true, 'center');
    cx += w + 8;
  }
  const pulse = 1 + Math.sin(t * 3.4) * 0.03;
  g.save(); g.translate(W / 2, 560); g.scale(pulse, pulse);
  panel(g, -230, -36, 460, 72, 0.92);
  text(g, state.hasSave ? '▶  PRESS ENTER TO CONTINUE' : '▶  PRESS ENTER TO EXPLORE', 0, 10, 25, '#ffd166', true, 'center');
  g.restore();
  text(g, 'WASD move · E talk · F ride · Space sword · M map · H help', W / 2, 632, 17, '#cfe8d8', true, 'center');
}
