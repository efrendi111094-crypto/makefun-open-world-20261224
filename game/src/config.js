// Sundara Vale — shared constants: world size, speeds, palette and the six zones.
export const WORLD = { width: 5200, height: 3800 };
export const VIEW = { width: 1280, height: 720 };
export const PLAYER_SPEED = 255;
export const SPRINT_SPEED = 385;
export const MOUNT_SPEED = 560;
export const DAY_SECONDS = 300;
export const SAVE_KEY = 'sundara-vale-save-v1';

export const ZONES = [
  { id: 'port',    name: 'Ember Port',      x: 1180, y: 2650, r: 980,  ground: '#79a85b', accent: '#e8b04b', blurb: 'Lantern docks and the Vale market' },
  { id: 'fields',  name: 'Sunpetal Fields', x: 2350, y: 2500, r: 1050, ground: '#8fbc5a', accent: '#f4d35e', blurb: 'Wheat, windmills and festival flags' },
  { id: 'forest',  name: 'Mistwood',        x: 1350, y: 1150, r: 1150, ground: '#4e7d4a', accent: '#9fd8c9', blurb: 'Old pines, shrines and soft fog' },
  { id: 'desert',  name: 'Glass Desert',    x: 3850, y: 2700, r: 1100, ground: '#e3c07a', accent: '#d97b4f', blurb: 'Dunes, ruins and glass cacti' },
  { id: 'peaks',   name: 'Frostspire Peaks',x: 3700, y: 1050, r: 1150, ground: '#b9cdd6', accent: '#ffffff', blurb: 'Snow villages under a pale crown' },
  { id: 'coast',   name: 'Coral Coast',     x: 2650, y: 3450, r: 900,  ground: '#e8d49a', accent: '#ef7d6b', blurb: 'Tide pools, boats and a striped lighthouse' },
];

export const ITEMS = [
  { id: 'herb',    name: 'Mist Herb',    icon: '🌿', price: 6 },
  { id: 'crystal', name: 'Glass Crystal',icon: '◆',  price: 18 },
  { id: 'fish',    name: 'Coral Fish',   icon: '🐟', price: 12 },
  { id: 'bread',   name: 'Ember Bread',  icon: '🍞', price: 8 },
  { id: 'potion',  name: 'Sun Potion',   icon: '🧪', price: 25 },
  { id: 'shard',   name: 'Star Shard',   icon: '★',  price: 0 },
];

export function zoneAt(x, y) {
  let best = ZONES[0]; let bestD = Infinity;
  for (const z of ZONES) {
    const d = Math.hypot(x - z.x, y - z.y) - z.r * 0.35;
    if (d < bestD) { bestD = d; best = z; }
  }
  return best;
}
export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
export function lerp(a, b, t) { return a + (b - a) * t; }
