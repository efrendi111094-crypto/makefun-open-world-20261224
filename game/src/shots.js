// Screenshot scenes (?shot=cover|map|quest|night): real game states staged
// at the Vale's best viewpoints, so every frame is the game itself.
import { questById } from './quests.js';

export function stageShot(name, state) {
  state.titleOpen = false;
  state.hasSave = false;
  state.coins = 148; state.level = 4; state.xp = 180; state.xpNext = 260;
  state.hp = 86; state.inv = { herb: 4, crystal: 2, fish: 3, bread: 2, potion: 1, shard: 11 };
  state.doneCount = 5;
  state.discovered = new Set(['dock', 'mill', 'green', 'cross', 'market', 'lighthouse']);
  state.zonesVisited = new Set(['port', 'fields', 'forest', 'coast']);
  const place = (x, y, mounted) => {
    state.player.x = x; state.player.y = y;
    state.player.dir = 1; state.player.faceX = 1; state.player.faceY = 0.12;
    state.player.mounted = mounted;
    state.mount.x = x; state.mount.y = y; state.mount.dir = 1;
    state.cam.x = x - 640; state.cam.y = y - 390;
  };
  const moveNpc = (npcName, x, y) => {
    const npc = state.world.npcs.find((n) => n.name === npcName);
    if (npc) { npc.x = x; npc.y = y; npc.homeX = x; npc.homeY = y; }
  };
  if (name === 'map') {
    place(2600, 1900, true);
    state.dayT = 0.42; state.weather = 'clear';
    state.activeQuest = questById('q06');
    state.mapOpen = true;
  } else if (name === 'quest') {
    place(1420, 2610, false);
    state.mount.x = 1325; state.mount.y = 2690;
    state.dayT = 0.38; state.weather = 'clear';
    state.activeQuest = questById('q01');
    moveNpc('Mira', 1530, 2565); moveNpc('Alba', 1270, 2730); moveNpc('Ines', 1600, 2690);
    state.dialogue = {
      name: 'Mira · Ember Port', color: '#e4572e',
      text: 'You came! The dock lanterns are dark and the boats are due at dusk. Follow the golden route west to Ember Dock — and take Biscuit, the road is quicker on four legs. Reward: 30 coins.',
      hint: 'Quest accepted ★  ·  E — close',
    };
  } else if (name === 'night') {
    place(2750, 3340, true);
    state.dayT = 0.93; state.weather = 'rain';
    state.activeQuest = questById('q13');
    state.toast = { text: '🌧 Night rain on the Coral Coast — lighthouse beam ahead', life: 4 };
  } else {
    // Cover: riding the Vale road at golden morning, quest route ahead,
    // villagers, wildlife and the festival green in frame.
    place(1700, 2525, true);
    state.dayT = 0.345; state.weather = 'petals';
    state.activeQuest = questById('q09');
    state.banner = 2.4;
    moveNpc('Tomas', 1880, 2420); moveNpc('Tova', 1990, 2640); moveNpc('Bram', 1560, 2700);
    state.world.animals.slice(0, 5).forEach((a, i) => { a.x = 1520 + i * 140; a.y = 2340 + (i % 2) * 300; });
    state.world.shards.slice(0, 3).forEach((s, i) => { s.x = 1860 + i * 180; s.y = 2430 + i * 100; s.taken = false; });
  }
  state.refreshZone(true);
  if (name === 'night') state.weather = 'rain';
  if (!name || name === 'cover') state.weather = 'petals';
  state.updateRoute();
}
