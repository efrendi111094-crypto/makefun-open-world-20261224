// Sundara Vale — game state and rules: movement on foot and on Biscuit the
// deer, quests, gathering, trade, slime combat, weather and the day cycle.
import { WORLD, VIEW, PLAYER_SPEED, SPRINT_SPEED, MOUNT_SPEED, DAY_SECONDS, SAVE_KEY, ITEMS, zoneAt, clamp, dist } from './config.js';
import { buildWorld, LANDMARKS, inWater, nearWater } from './world.js';
import { QUESTS, questById } from './quests.js';
import { drawScene } from './render.js';
import { drawHud } from './hud.js';
import { createInput, moveVector } from './input.js';
import { sfx, startMusic, toggleMute, unlockAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width; canvas.height = VIEW.height;
const g = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const state = {
  world: buildWorld(),
  player: { x: 1180, y: 2580, dir: 1, faceX: 1, faceY: 0, moving: 0, phase: 0, mounted: false, swing: 0, hurt: 0 },
  mount: { x: 1090, y: 2640, dir: 1, moving: 0, phase: 0 },
  cam: { x: 540, y: 2190 },
  hp: 100, maxHp: 100, stamina: 100, coins: 40, level: 1, xp: 0, xpNext: 100,
  inv: { herb: 0, crystal: 0, fish: 0, bread: 1, potion: 0, shard: 0 },
  activeQuest: null, questReady: false, doneQuests: new Set(), doneCount: 0,
  discovered: new Set(), zonesVisited: new Set(['port']),
  zone: zoneAt(1180, 2580), dayT: 0.34, weather: 'clear', weatherTimer: 0,
  routeTarget: null, waypoint: null, prompt: '',
  dialogue: null, shopOpen: false, shopName: '', mapOpen: false, invOpen: false,
  helpOpen: false, titleOpen: !shot, paused: false, hasSave: false,
  banner: 0, toast: null, floaters: [], time: 0, stepTimer: 0, saveTimer: 0,
  slimeKills: 0, questBaseline: 0,
};
state.completion = () => Math.round(
  (state.doneCount / 24) * 40 + (state.discovered.size / 14) * 25 +
  (state.inv.shard / 60) * 20 + (state.zonesVisited.size / 6) * 15,
);
state.npcMarker = (name) => {
  if (state.activeQuest && state.activeQuest.giver === name && state.questReady) return '?';
  if (!state.activeQuest && QUESTS.some((q) => q.giver === name && !state.doneQuests.has(q.id))) return '!';
  return '';
};
state.refreshZone = (silent = false) => {
  const z = zoneAt(state.player.x, state.player.y);
  if (z.id !== state.zone.id || silent) {
    if (!silent && z.id !== state.zone.id) { state.banner = 3.2; toast(`✦ ${z.name} — ${z.blurb}`); }
    state.zone = z;
    if (!state.zonesVisited.has(z.id)) {
      state.zonesVisited.add(z.id);
      if (!silent) { gainXp(25); floater(state.player.x, state.player.y - 90, `New zone! ${state.zonesVisited.size}/6`, '#7be0d3'); }
    }
    pickWeather();
  }
};
state.questProgressText = () => {
  const q = state.activeQuest;
  if (!q) return '';
  const p = questProgress(q);
  if (state.questReady) return `✓ Done — return to ${q.giver} (?)`;
  if (q.kind === 'visit' || q.kind === 'deliver') {
    const d = Math.round(dist(state.player.x, state.player.y, q.tx, q.ty) / 10);
    return `→ ${q.place} · ${d}m ${state.player.mounted ? '🦌' : '🚶'}`;
  }
  return `${p.now}/${p.need} · ${q.place} · reward ${q.reward}🪙`;
};
state.updateRoute = () => {
  const q = state.activeQuest;
  if (!q) { state.routeTarget = state.waypoint; return; }
  if (state.questReady) {
    const npc = state.world.npcs.find((n) => n.name === q.giver);
    state.routeTarget = npc ? { x: npc.x, y: npc.y } : { x: q.tx, y: q.ty };
  } else state.routeTarget = { x: q.tx, y: q.ty };
};

function toast(text) { state.toast = { text, life: 4.2 }; }
function floater(x, y, text, color = '#ffd166') {
  state.floaters.push({ x, y, text, color, life: 1.6 });
}
function gainXp(n) {
  state.xp += n;
  while (state.xp >= state.xpNext) {
    state.xp -= state.xpNext; state.level++; state.xpNext = Math.round(state.xpNext * 1.45);
    state.maxHp += 12; state.hp = state.maxHp;
    toast(`⭐ Level ${state.level}! Max health up, fully healed`);
    sfx.quest();
  }
}
function questProgress(q) {
  switch (q.kind) {
    case 'gather': return { now: Math.min(q.need, state.inv[q.item] || 0), need: q.need };
    case 'slay': return { now: Math.min(q.need, state.slimeKills - state.questBaseline), need: q.need };
    case 'shards': return { now: Math.min(q.need, state.inv.shard), need: q.need };
    case 'zones': return { now: state.zonesVisited.size, need: q.need };
    case 'landmarks': return { now: state.discovered.size, need: q.need };
    case 'quests': return { now: state.doneCount, need: q.need };
    default: return { now: 0, need: 1 };
  }
}
function completeQuest(q) {
  state.doneQuests.add(q.id); state.doneCount++;
  state.coins += q.reward; gainXp(q.xp);
  if (q.kind === 'gather') state.inv[q.item] = Math.max(0, state.inv[q.item] - q.need);
  state.activeQuest = null; state.questReady = false;
  toast(`★ Quest complete: ${q.title}  +${q.reward}🪙  +${q.xp} XP  (${state.doneCount}/24)`);
  floater(state.player.x, state.player.y - 110, `+${q.reward}🪙`, '#ffd166');
  sfx.quest(); state.updateRoute(); save();
}
function checkQuest() {
  const q = state.activeQuest;
  if (!q || state.questReady) return;
  if (q.kind === 'visit' || q.kind === 'deliver') {
    if (dist(state.player.x, state.player.y, q.tx, q.ty) < 120) {
      if (q.kind === 'visit') completeQuest(q);
      else { state.questReady = true; toast(`✓ Delivered at ${q.place} — return to ${q.giver}`); sfx.discover(); state.updateRoute(); }
    }
    return;
  }
  const p = questProgress(q);
  if (p.now >= p.need) {
    state.questReady = true;
    toast(`✓ ${q.title} ready — return to ${q.giver} (?)`);
    sfx.discover(); state.updateRoute();
  }
}
function pickWeather() {
  const table = {
    port: ['clear', 'clear', 'petals', 'rain'], fields: ['clear', 'petals', 'petals', 'rain'],
    forest: ['rain', 'clear', 'rain', 'petals'], desert: ['clear', 'sand', 'clear', 'sand'],
    peaks: ['snow', 'snow', 'clear'], coast: ['clear', 'clear', 'rain', 'petals'],
  };
  const list = table[state.zone.id] || ['clear'];
  state.weather = list[Math.floor(state.time / 50 + state.zone.x) % list.length];
}

function nearestInteract() {
  const p = state.player;
  let best = null;
  const consider = (d, prompt, act) => { if (d < 105 && (!best || d < best.d)) best = { d, prompt, act }; };
  for (const npc of state.world.npcs) {
    consider(dist(p.x, p.y, npc.x, npc.y), `E — Talk to ${npc.name}${state.npcMarker(npc.name) ? ' ' + state.npcMarker(npc.name) : ''}`, () => talkTo(npc));
  }
  for (const shop of state.world.shops) {
    consider(dist(p.x, p.y, shop.x, shop.y + 30), `E — Trade at ${shop.name}`, () => {
      state.shopOpen = true; state.shopName = shop.name; sfx.coin();
    });
  }
  for (const lm of LANDMARKS) {
    if (!state.discovered.has(lm.id)) {
      consider(dist(p.x, p.y, lm.x, lm.y), `E — Discover ${lm.name}`, () => {
        state.discovered.add(lm.id); gainXp(35); state.coins += 10;
        toast(`${lm.icon} Landmark discovered: ${lm.name} (${state.discovered.size}/14) +10🪙`);
        sfx.discover(); save();
      });
    }
  }
  for (const node of state.world.nodes) {
    if (!node.ready) continue;
    const item = ITEMS.find((i) => i.id === node.item);
    consider(dist(p.x, p.y, node.x, node.y), `E — Gather ${item.name}`, () => {
      node.ready = false; node.timer = 40;
      state.inv[node.item]++; floater(node.x, node.y - 60, `+1 ${item.icon} ${item.name}`, '#9ff5d2');
      sfx.pickup(); checkQuest();
    });
  }
  if (nearWater(p.x, p.y)) {
    consider(60, 'E — Fish the shallows', () => {
      if (Math.random() < 0.72) {
        state.inv.fish++; floater(p.x, p.y - 80, '+1 🐟 Coral Fish', '#7be0d3'); sfx.pickup(); checkQuest();
      } else { floater(p.x, p.y - 80, 'It slipped away…', '#cfe8d8'); sfx.step(); }
    });
  }
  return best;
}
function talkTo(npc) {
  const q = state.activeQuest;
  if (q && q.giver === npc.name && state.questReady) {
    state.dialogue = { name: npc.name, color: npc.color, text: `You did it! ${q.title} — the whole Vale thanks you. Here is your reward, traveller.`, hint: `+${q.reward}🪙 · E — close` };
    completeQuest(q);
    return;
  }
  if (!q) {
    const next = QUESTS.find((cand) => cand.giver === npc.name && !state.doneQuests.has(cand.id));
    if (next) {
      state.activeQuest = next; state.questReady = false;
      state.questBaseline = state.slimeKills;
      state.dialogue = {
        name: `${npc.name} · ${state.zone.name}`, color: npc.color,
        text: `${next.text} Follow the golden route to ${next.place}. Reward: ${next.reward} coins and ${next.xp} XP.`,
        hint: `★ Quest accepted: ${next.title} · E — close`,
      };
      sfx.quest(); state.updateRoute(); checkQuest();
      return;
    }
  }
  const lines = [
    npc.line,
    `You have finished ${state.doneCount} of 24 quests. The Crown Stone waits at the crossroads.`,
    'Biscuit the deer is faster than any road. Press F near him — or anywhere, he trots to you.',
    `Star Shards found: ${state.inv.shard} of 60. They glow gold, even in rain.`,
  ];
  state.dialogue = { name: npc.name, color: npc.color, text: lines[Math.floor(state.time / 7) % lines.length], hint: 'E — close' };
  sfx.pickup();
}

function swingSword() {
  const p = state.player;
  if (p.swing > 0) return;
  p.swing = 0.22; sfx.swing();
  for (const s of state.world.slimes) {
    if (s.hp <= 0) continue;
    if (dist(p.x, p.y, s.x, s.y) < 118) {
      s.hp--; s.hurt = 0.25;
      s.x += p.faceX * 46; s.y += p.faceY * 46;
      sfx.hit();
      if (s.hp <= 0) {
        state.slimeKills++;
        const coins = 6 + Math.floor(Math.random() * 9);
        state.coins += coins; gainXp(16);
        floater(s.x, s.y - 70, `Slime splatted! +${coins}🪙`, '#7bc950');
        setTimeout(() => { s.hp = 3; s.x = s.homeX; s.y = s.homeY; }, 45000);
        checkQuest();
      }
    }
  }
}
function toggleMount() {
  const p = state.player;
  if (p.mounted) {
    p.mounted = false;
    state.mount.x = p.x - p.faceX * 70; state.mount.y = p.y + 24;
    toast('🦌 Dismounted — Biscuit will wait here (F to ride)');
    sfx.step();
  } else if (dist(p.x, p.y, state.mount.x, state.mount.y) < 190) {
    p.mounted = true; toast('🦌 Riding Biscuit — Shift to gallop, F to dismount'); sfx.gallop();
  } else {
    state.mount.coming = true;
    toast('🦌 You whistle — Biscuit is trotting to you…'); sfx.discover();
  }
}
function trade(index, sell) {
  const item = ITEMS.filter((i) => i.price > 0)[index];
  if (!item) return;
  if (sell) {
    if ((state.inv[item.id] || 0) > 0) {
      state.inv[item.id]--; state.coins += Math.max(1, Math.floor(item.price / 2)); sfx.coin();
    } else toast(`No ${item.name} to sell`);
  } else if (state.coins >= item.price) {
    state.coins -= item.price; state.inv[item.id]++; sfx.coin();
  } else toast('Not enough coins — gather, quest or splat slimes');
}

const input = createInput(canvas, (key, e) => {
  unlockAudio();
  if (state.titleOpen) {
    if (key === 'enter' || key === ' ') { state.titleOpen = false; toast('✦ Welcome to Sundara Vale — find Mira (!) in Ember Port'); }
    return;
  }
  if (key === 'escape') {
    state.dialogue = null; state.shopOpen = false; state.mapOpen = false;
    state.invOpen = false; state.helpOpen = false; state.paused = false; return;
  }
  if (state.shopOpen && ['1', '2', '3', '4', '5'].includes(key)) { trade(Number(key) - 1, e.shiftKey); return; }
  switch (key) {
    case 'e': {
      if (state.dialogue) { state.dialogue = null; break; }
      const it = nearestInteract(); if (it) it.act();
      break;
    }
    case 'f': toggleMount(); break;
    case ' ': case 'j': swingSword(); break;
    case 'm': state.mapOpen = !state.mapOpen; break;
    case 'i': case 'tab': state.invOpen = !state.invOpen; break;
    case 'h': state.helpOpen = !state.helpOpen; break;
    case 'p': state.paused = !state.paused; break;
    case 'n': toast(toggleMute() ? '🔇 Sound off' : '🔊 Sound on'); break;
    case 'q':
      if (state.inv.bread > 0 && state.hp < state.maxHp) { state.inv.bread--; state.hp = Math.min(state.maxHp, state.hp + 30); floater(state.player.x, state.player.y - 90, '+30❤ Ember Bread', '#ffb703'); sfx.pickup(); }
      break;
    case 'r':
      if (state.inv.potion > 0 && state.hp < state.maxHp) { state.inv.potion--; state.hp = Math.min(state.maxHp, state.hp + 70); floater(state.player.x, state.player.y - 90, '+70❤ Sun Potion', '#ff9fb2'); sfx.pickup(); }
      break;
    default: break;
  }
}, (mx, my) => {
  unlockAudio();
  if (state.titleOpen) { state.titleOpen = false; return; }
  const rect = canvas.getBoundingClientRect();
  const wx = state.cam.x + ((mx - rect.left) / rect.width) * VIEW.width;
  const wy = state.cam.y + ((my - rect.top) / rect.height) * VIEW.height;
  state.waypoint = { x: clamp(wx, 40, WORLD.width - 40), y: clamp(wy, 40, WORLD.height - 40) };
  toast('⚑ Waypoint set — golden route updated');
  if (!state.activeQuest) state.updateRoute();
});

function collide(x, y) {
  if (inWater(x, y)) return true;
  for (const b of state.world.buildings) {
    if (Math.abs(x - b.x) < b.w / 2 + 14 && y > b.y - b.h - 6 && y < b.y + 16) return true;
  }
  return false;
}
function update(dt) {
  state.time += dt;
  if (state.banner > 0) state.banner -= dt;
  if (state.toast) state.toast.life -= dt;
  for (const f of state.floaters) { f.y -= dt * 42; f.life -= dt; }
  state.floaters = state.floaters.filter((f) => f.life > 0);
  if (state.titleOpen || state.paused || state.mapOpen || state.shopOpen || state.helpOpen || state.invOpen) return;
  state.dayT = (state.dayT + dt / DAY_SECONDS) % 1;
  state.weatherTimer += dt;
  if (state.weatherTimer > 50) { state.weatherTimer = 0; pickWeather(); }
  const p = state.player;
  const mv = moveVector(input.keys);
  const sprinting = input.keys.has('shift') && state.stamina > 1 && mv.active;
  let speed = p.mounted ? MOUNT_SPEED : sprinting ? SPRINT_SPEED : PLAYER_SPEED;
  if (p.mounted && sprinting) speed = MOUNT_SPEED * 1.35;
  if (state.weather === 'rain' && !p.mounted) speed *= 0.92;
  p.moving = mv.active ? 1 : 0;
  if (mv.active) {
    p.faceX = mv.x; p.faceY = mv.y;
    if (mv.x !== 0) p.dir = mv.x > 0 ? 1 : -1;
    const nx = clamp(p.x + mv.x * speed * dt, 36, WORLD.width - 36);
    const ny = clamp(p.y + mv.y * speed * dt, 60, WORLD.height - 30);
    if (!collide(nx, p.y)) p.x = nx;
    if (!collide(p.x, ny)) p.y = ny;
    p.phase += dt * (p.mounted ? 13 : sprinting ? 15 : 11);
    state.stepTimer -= dt;
    if (state.stepTimer <= 0) { state.stepTimer = p.mounted ? 0.34 : 0.3; if (p.mounted) sfx.gallop(); else sfx.step(); }
  }
  state.stamina = clamp(state.stamina + (sprinting ? -26 : 17) * dt, 0, 100);
  if (p.swing > 0) p.swing -= dt;
  if (p.hurt > 0) p.hurt -= dt;
  // Mount follows the rider, or trots to a whistle.
  const m = state.mount;
  if (p.mounted) { m.x = p.x; m.y = p.y; m.dir = p.dir; m.moving = p.moving; m.phase = p.phase; }
  else if (m.coming) {
    const d = dist(m.x, m.y, p.x, p.y);
    if (d < 90) { m.coming = false; m.moving = 0; toast('🦌 Biscuit is here — press F to ride'); }
    else {
      m.dir = p.x > m.x ? 1 : -1; m.moving = 1; m.phase += dt * 13;
      m.x += ((p.x - m.x) / d) * 620 * dt; m.y += ((p.y - m.y) / d) * 620 * dt;
    }
  } else m.moving = 0;
  // Villagers wander around home; wildlife drifts; slimes hop and chase.
  for (const npc of state.world.npcs) {
    npc.phase += dt * 7;
    const tx = npc.homeX + Math.sin(state.time * 0.14 + npc.phase * 0.2) * 95;
    const ty = npc.homeY + Math.cos(state.time * 0.11 + npc.phase * 0.17) * 60;
    const d = dist(npc.x, npc.y, tx, ty);
    npc.moving = d > 12 ? 1 : 0;
    if (npc.moving) { npc.dir = tx > npc.x ? 1 : -1; npc.x += ((tx - npc.x) / d) * 52 * dt; npc.y += ((ty - npc.y) / d) * 52 * dt; }
  }
  for (const a of state.world.animals) {
    a.x += Math.sin(state.time * 0.23 + a.phase) * a.speed * dt;
    a.y += Math.cos(state.time * 0.19 + a.phase * 1.3) * a.speed * 0.7 * dt;
    a.dir = Math.sin(state.time * 0.23 + a.phase) > 0 ? 1 : -1;
    a.x = clamp(a.x, 60, WORLD.width - 60); a.y = clamp(a.y, 60, 3520);
  }
  for (const s of state.world.slimes) {
    if (s.hp <= 0) continue;
    if (s.hurt > 0) s.hurt -= dt;
    const d = dist(s.x, s.y, p.x, p.y);
    const hop = Math.max(0, Math.sin(state.time * 5 + s.phase));
    if (d < 330 && d > 54) {
      s.x += ((p.x - s.x) / d) * 96 * hop * dt * 2.2;
      s.y += ((p.y - s.y) / d) * 96 * hop * dt * 2.2;
    } else if (d <= 54 && p.hurt <= 0 && !p.mounted) {
      p.hurt = 0.9; state.hp -= 7; sfx.hurt();
      floater(p.x, p.y - 92, '-7❤ slime bump!', '#ff8fa3');
      if (state.hp <= 0) {
        state.hp = state.maxHp; state.coins = Math.max(0, state.coins - 15);
        p.x = 1180; p.y = 2580; p.mounted = false;
        toast('💫 You wake at Ember Port — the Vale is kind (-15🪙)');
      }
    }
  }
  for (const node of state.world.nodes) {
    if (!node.ready) { node.timer -= dt; if (node.timer <= 0) node.ready = true; }
  }
  for (const shard of state.world.shards) {
    if (!shard.taken && dist(p.x, p.y, shard.x, shard.y) < 58) {
      shard.taken = true; state.inv.shard++; gainXp(12);
      floater(shard.x, shard.y - 70, `★ Star Shard ${state.inv.shard}/60`, '#ffd166');
      sfx.shard(); checkQuest(); save();
    }
  }
  state.refreshZone();
  checkQuest();
  const it = state.dialogue ? null : nearestInteract();
  state.prompt = it ? it.prompt : (p.mounted ? '' : dist(p.x, p.y, m.x, m.y) < 190 ? 'F — Ride Biscuit 🦌' : '');
  state.cam.x = clamp(p.x - VIEW.width / 2 + p.faceX * 70, 0, WORLD.width - VIEW.width);
  state.cam.y = clamp(p.y - VIEW.height / 2 - 30 + p.faceY * 46, 0, WORLD.height - VIEW.height);
  state.saveTimer += dt;
  if (state.saveTimer > 6) { state.saveTimer = 0; save(); }
}

function save() {
  if (shot) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      coins: state.coins, level: state.level, xp: state.xp, xpNext: state.xpNext,
      hp: state.hp, maxHp: state.maxHp, inv: state.inv,
      done: [...state.doneQuests], discovered: [...state.discovered],
      zones: [...state.zonesVisited], x: state.player.x, y: state.player.y, dayT: state.dayT,
      shards: state.world.shards.map((s) => s.taken ? 1 : 0).join(''),
    }));
  } catch { /* private mode: play on without saving */ }
}
function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const s = JSON.parse(raw);
    state.hasSave = true;
    Object.assign(state, { coins: s.coins, level: s.level, xp: s.xp, xpNext: s.xpNext, hp: s.hp, maxHp: s.maxHp, inv: s.inv, dayT: s.dayT });
    state.doneQuests = new Set(s.done); state.doneCount = s.done.length;
    state.discovered = new Set(s.discovered); state.zonesVisited = new Set(s.zones);
    state.player.x = s.x; state.player.y = s.y;
    state.mount.x = s.x - 90; state.mount.y = s.y + 40;
    if (s.shards) state.world.shards.forEach((sh, i) => { sh.taken = s.shards[i] === '1'; });
    state.refreshZone(true);
  } catch { /* corrupted save: start fresh */ }
}

if (shot) stageShot(shot, state);
else load();
state.cam.x = clamp(state.player.x - VIEW.width / 2, 0, WORLD.width - VIEW.width);
state.cam.y = clamp(state.player.y - VIEW.height / 2 - 30, 0, WORLD.height - VIEW.height);
if (shot) { // keep the staged camera framing
  state.cam.x = clamp(state.player.x - 640, 0, WORLD.width - VIEW.width);
  state.cam.y = clamp(state.player.y - 390, 0, WORLD.height - VIEW.height);
}
startMusic(state);
document.getElementById('status').textContent =
  'Sundara Vale loaded. Press Enter, then WASD to move, E to talk, F to ride, M for the map.';
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  drawScene(g, state, VIEW.width, VIEW.height, state.time + now / 1000);
  drawHud(g, state, VIEW.width, VIEW.height, now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
export { state, questById };
