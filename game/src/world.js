// World building: roads, rivers, towns, landmarks, villagers, wildlife and
// collectibles — all grown deterministically from one seed.
import { WORLD, ZONES, zoneAt } from './config.js';
import { makeRng, range, pick } from './random.js';

export const ROADS = [
  [[760, 3050], [1180, 2650], [1750, 2550], [2350, 2500], [3000, 2620], [3650, 2680], [4300, 2400]],
  [[1180, 2650], [1250, 2050], [1300, 1500], [1250, 1050], [1500, 700]],
  [[2350, 2500], [2500, 2000], [2600, 1750], [3050, 1400], [3550, 1250], [3750, 760]],
  [[1180, 2650], [1650, 3050], [2250, 3350], [2650, 3350], [3350, 3300]],
  [[2600, 1750], [1850, 1750], [1300, 1500]],
  [[3650, 2680], [3900, 2000], [4050, 1500], [4600, 1500]],
  [[2350, 2500], [2650, 3000], [2650, 3350]],
];
export const RIVER = [[1500, 420], [1750, 950], [1950, 1500], [2100, 2050], [1950, 2600], [2250, 3150], [2450, 3650]];
export const LAKE = { x: 2050, y: 1850, rx: 430, ry: 300 };
export const SEA_Y = 3560;

export const LANDMARKS = [
  { id: 'dock',      name: 'Ember Dock',        x: 760,  y: 3050, icon: '⚓', kind: 'dock' },
  { id: 'mill',      name: 'Sunpetal Mill',     x: 2350, y: 2250, icon: '✿', kind: 'mill' },
  { id: 'shrine',    name: 'Mistwood Shrine',   x: 1250, y: 1050, icon: '⛩', kind: 'shrine' },
  { id: 'bell',      name: 'Frostspire Bell',   x: 3750, y: 760,  icon: '🔔', kind: 'bell' },
  { id: 'ruins',     name: 'Glass Ruins',       x: 4300, y: 2350, icon: '♜', kind: 'ruins' },
  { id: 'lighthouse',name: 'Coral Lighthouse',  x: 2250, y: 3520, icon: '🗼', kind: 'lighthouse' },
  { id: 'crown',     name: 'Crown Stone',       x: 2600, y: 1750, icon: '👑', kind: 'crown' },
  { id: 'sunken',    name: 'Sunken Shrine',     x: 1850, y: 1750, icon: '🪷', kind: 'shrine' },
  { id: 'watch',     name: 'Coast Watchtower',  x: 3350, y: 3300, icon: '♟', kind: 'tower' },
  { id: 'overlook',  name: 'East Overlook',     x: 4600, y: 1500, icon: '🌄', kind: 'overlook' },
  { id: 'market',    name: 'Ember Fish Market', x: 950,  y: 3200, icon: '🐟', kind: 'market' },
  { id: 'hollow',    name: 'Crystal Hollow',    x: 4050, y: 2900, icon: '◆', kind: 'hollow' },
  { id: 'green',     name: 'Festival Green',    x: 2450, y: 2650, icon: '🎪', kind: 'green' },
  { id: 'cross',     name: 'Vale Crossroads',   x: 2600, y: 1900, icon: '✦', kind: 'cross' },
];

const VILLAGERS = [
  ['Mira', 1120, 2580, '#e4572e', 'The lanterns keep the whole port brave.'],
  ['Tomas', 2280, 2420, '#2e86ab', 'Best wheat in six zones, ask anyone.'],
  ['Sella', 1240, 2520, '#7b5ea7', 'I write letters the wind delivers.'],
  ['Bram', 2080, 2780, '#588157', 'Slimes love my orchard. I do not love slimes.'],
  ['Ines', 1320, 2720, '#c9184a', 'Glass crystal catches light like bottled dawn.'],
  ['Pavel', 3620, 1180, '#4361ee', 'Soup first. Questions after soup.'],
  ['Nia', 2580, 3280, '#f77f00', 'Tide pools hide breakfast and treasure.'],
  ['Old Ren', 2620, 1960, '#6a4c93', 'Stars fall here more than anywhere. Pick them up.'],
  ['Yara', 4180, 2520, '#bc6c25', 'The Glass King ruled kindly, mostly.'],
  ['Fen', 1420, 1420, '#386641', 'Mistwood paths change. My boots remember.'],
  ['Kito', 3220, 3220, '#118ab2', 'Coast road at full gallop — nothing like it.'],
  ['Alba', 1050, 2820, '#ef476f', 'Fresh bread! Still warm from the ember oven.'],
  ['Rune', 3780, 980, '#5e60ce', 'The bell rings itself on clear nights.'],
  ['Tova', 2400, 2380, '#90be6d', 'Festival flags up by Friday, rain or shine.'],
  ['Sef', 3950, 2780, '#f9c74f', 'Dunes move. Ruins stay. Trust ruins.'],
  ['Luma', 1180, 1180, '#43aa8b', 'Herbs glow faintly where the fog is kind.'],
  ['Ivo', 2900, 2560, '#577590', 'I count carts. Today: many.'],
  ['Pia', 2720, 3420, '#f3722c', 'Coral fish bite best when you hum.'],
];

export function buildWorld(seed = 20261224) {
  const rng = makeRng(seed);
  const buildings = [];
  const townAt = (cx, cy, n, palette, spread = 330) => {
    for (let i = 0; i < n; i++) {
      const a = rng() * Math.PI * 2, r = 70 + rng() * spread;
      buildings.push({
        x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * 0.72,
        w: range(rng, 74, 118), h: range(rng, 62, 96),
        wall: pick(rng, palette.walls), roof: pick(rng, palette.roofs),
        shop: false, name: '',
      });
    }
  };
  townAt(1180, 2650, 16, { walls: ['#f3e5cf', '#eed9b7', '#f7ead2'], roofs: ['#c1502e', '#a63d2a', '#d97742'] });
  townAt(2350, 2500, 12, { walls: ['#fdf6e3', '#f6e7c8'], roofs: ['#7f9c46', '#b5651d', '#c1502e'] });
  townAt(1300, 1300, 8,  { walls: ['#e8dcc3', '#d9c7a7'], roofs: ['#386641', '#2d5a3d'] }, 260);
  townAt(3700, 1100, 10, { walls: ['#eef4f8', '#dcebf2'], roofs: ['#4361ee', '#5e60ce', '#3a506b'] }, 280);
  townAt(3950, 2650, 8,  { walls: ['#f2dfba', '#ecd3a3'], roofs: ['#bc6c25', '#9c6644'] }, 260);
  townAt(2650, 3300, 9,  { walls: ['#fff3e2', '#ffe3c2'], roofs: ['#ef7d6b', '#e4572e', '#118ab2'] }, 280);
  // Three shops the player can trade at.
  const shops = [
    { x: 1060, y: 2760, name: 'Alba\u2019s Bakery', keeper: 'Alba' },
    { x: 2460, y: 2560, name: 'Tova\u2019s Festival Stall', keeper: 'Tova' },
    { x: 3840, y: 2720, name: 'Sef\u2019s Dune Trading Post', keeper: 'Sef' },
  ];
  for (const s of shops) buildings.push({ x: s.x, y: s.y, w: 132, h: 104, wall: '#fff7e6', roof: '#c1502e', shop: true, name: s.name, keeper: s.keeper });

  const props = [];
  for (let i = 0; i < 1500; i++) {
    const x = range(rng, 60, WORLD.width - 60), y = range(rng, 60, SEA_Y - 40);
    const zone = zoneAt(x, y).id;
    const roll = rng();
    let kind = 'flower';
    if (zone === 'forest') kind = roll < 0.72 ? 'pine' : roll < 0.85 ? 'mushroom' : 'rock';
    else if (zone === 'peaks') kind = roll < 0.45 ? 'snowpine' : roll < 0.8 ? 'rock' : 'crystalrock';
    else if (zone === 'desert') kind = roll < 0.4 ? 'cactus' : roll < 0.7 ? 'rock' : 'bones';
    else if (zone === 'fields') kind = roll < 0.5 ? 'wheat' : roll < 0.68 ? 'tree' : 'flower';
    else if (zone === 'coast') kind = roll < 0.45 ? 'palm' : roll < 0.7 ? 'shell' : 'flower';
    else kind = roll < 0.45 ? 'tree' : roll < 0.7 ? 'lamp' : 'flower';
    props.push({ x, y, kind, s: range(rng, 0.75, 1.35), hue: rng() });
  }
  const npcs = VILLAGERS.map(([name, x, y, color, line], i) => ({
    name, homeX: x, homeY: y, x, y, color, line, phase: i * 1.7, dir: 1, moving: 0,
  }));
  const animals = [];
  const kinds = ['deer', 'fox', 'rabbit', 'goat', 'crab', 'sheep'];
  for (let i = 0; i < 42; i++) {
    animals.push({
      kind: pick(rng, kinds), x: range(rng, 200, WORLD.width - 200), y: range(rng, 200, SEA_Y - 120),
      phase: rng() * 9, dir: rng() < 0.5 ? -1 : 1, speed: range(rng, 14, 34),
    });
  }
  const slimes = [];
  const slimeFields = [[2050, 2850], [1500, 1500], [2750, 2100], [3900, 2300], [3400, 1500], [900, 1900]];
  for (const [cx, cy] of slimeFields) {
    for (let i = 0; i < 5; i++) {
      slimes.push({
        x: cx + range(rng, -260, 260), y: cy + range(rng, -200, 200),
        hp: 3, phase: rng() * 9, color: pick(rng, ['#7bc950', '#4cc9f0', '#f72585', '#ffb703']),
        homeX: cx, homeY: cy, hurt: 0,
      });
    }
  }
  const shards = [];
  for (let i = 0; i < 60; i++) {
    shards.push({ x: range(rng, 140, WORLD.width - 140), y: range(rng, 140, SEA_Y - 80), taken: false, phase: rng() * 9 });
  }
  const nodes = [];
  for (let i = 0; i < 90; i++) {
    const zone = pick(rng, ZONES);
    const item = zone.id === 'desert' || zone.id === 'peaks' ? 'crystal' : zone.id === 'coast' ? 'fish' : 'herb';
    nodes.push({
      x: zone.x + range(rng, -zone.r * 0.8, zone.r * 0.8),
      y: Math.min(SEA_Y - 60, zone.y + range(rng, -zone.r * 0.6, zone.r * 0.6)),
      item, ready: true, timer: 0, phase: rng() * 9,
    });
  }
  const boats = [
    { x: 620, y: 3300, phase: 0 }, { x: 1500, y: 3620, phase: 2 }, { x: 3100, y: 3660, phase: 4 }, { x: 4300, y: 3600, phase: 1 },
  ];
  return { buildings, props, npcs, animals, slimes, shards, nodes, boats, shops };
}

export function inWater(x, y) {
  if (y > SEA_Y + 24) return true;
  const dx = (x - LAKE.x) / LAKE.rx, dy = (y - LAKE.y) / LAKE.ry;
  return dx * dx + dy * dy < 1;
}
export function nearWater(x, y) {
  return inWater(x + 46, y) || inWater(x - 46, y) || inWater(x, y + 46) || inWater(x, y - 46) || y > SEA_Y - 70;
}
