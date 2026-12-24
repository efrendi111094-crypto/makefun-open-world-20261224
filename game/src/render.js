// Rendering: a pre-painted terrain canvas (zones, roads, river, sea), then
// every living thing drawn in y-order so the Vale has real depth.
import { WORLD, ZONES, clamp } from './config.js';
import { ROADS, RIVER, LAKE, SEA_Y, LANDMARKS } from './world.js';
import { hash2 } from './random.js';

const TERRAIN_SCALE = 0.5;
let terrain = null;

function paintTerrain() {
  const c = document.createElement('canvas');
  c.width = WORLD.width * TERRAIN_SCALE; c.height = WORLD.height * TERRAIN_SCALE;
  const g = c.getContext('2d');
  g.scale(TERRAIN_SCALE, TERRAIN_SCALE);
  g.fillStyle = '#6f9e52'; g.fillRect(0, 0, WORLD.width, WORLD.height);
  for (const z of ZONES) {
    const grad = g.createRadialGradient(z.x, z.y, 80, z.x, z.y, z.r);
    grad.addColorStop(0, z.ground); grad.addColorStop(1, 'rgba(111,158,82,0)');
    g.fillStyle = grad;
    g.beginPath(); g.arc(z.x, z.y, z.r, 0, Math.PI * 2); g.fill();
  }
  // Ground texture patches.
  for (let ty = 0; ty < WORLD.height / 90; ty++) {
    for (let tx = 0; tx < WORLD.width / 90; tx++) {
      const h = hash2(tx, ty);
      if (h < 0.45) continue;
      g.fillStyle = h > 0.8 ? 'rgba(255,255,220,0.10)' : 'rgba(30,60,30,0.10)';
      g.beginPath();
      g.ellipse(tx * 90 + h * 60, ty * 90 + h * 40, 34 + h * 42, 20 + h * 26, h * 3, 0, Math.PI * 2);
      g.fill();
    }
  }
  // Sunpetal crop stripes.
  g.save();
  g.translate(2350, 2500); g.rotate(-0.32);
  for (let i = -9; i < 10; i++) {
    g.fillStyle = i % 2 ? 'rgba(244,211,94,0.35)' : 'rgba(127,156,70,0.30)';
    g.fillRect(-820, i * 74, 1640, 38);
  }
  g.restore();
  // Desert dune curves.
  g.strokeStyle = 'rgba(188,108,37,0.35)'; g.lineWidth = 7;
  for (let i = 0; i < 16; i++) {
    g.beginPath();
    const y = 1950 + i * 92;
    g.moveTo(3050, y);
    g.bezierCurveTo(3600, y - 90, 4200, y + 90, 5050, y - 40);
    g.stroke();
  }
  // Snow sparkle field.
  g.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 260; i++) {
    const x = 2750 + hash2(i, 7) * 2200, y = 120 + hash2(i, 13) * 1750;
    g.fillRect(x, y, 5, 5);
  }
  // Sea and lake and river.
  const sea = g.createLinearGradient(0, SEA_Y, 0, WORLD.height);
  sea.addColorStop(0, '#4fb3bf'); sea.addColorStop(1, '#1d6f8e');
  g.fillStyle = sea; g.fillRect(0, SEA_Y, WORLD.width, WORLD.height - SEA_Y);
  g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 5;
  for (let i = 0; i < 40; i++) {
    const y = SEA_Y + 34 + hash2(i, 3) * 190, x = hash2(i, 5) * WORLD.width;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 46, y - 12, x + 96, y); g.stroke();
  }
  g.fillStyle = '#e8d49a'; g.fillRect(0, SEA_Y - 34, WORLD.width, 40);
  const lakeGrad = g.createRadialGradient(LAKE.x, LAKE.y, 40, LAKE.x, LAKE.y, LAKE.rx);
  lakeGrad.addColorStop(0, '#63c7d6'); lakeGrad.addColorStop(1, '#2b84a8');
  g.fillStyle = lakeGrad;
  g.beginPath(); g.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#e8d49a'; g.lineWidth = 16; g.stroke();
  const strokePath = (pts, style, width) => {
    g.strokeStyle = style; g.lineWidth = width; g.lineJoin = 'round'; g.lineCap = 'round';
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
      g.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
    }
    g.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); g.stroke();
  };
  strokePath(RIVER, '#2b84a8', 74);
  strokePath(RIVER, '#63c7d6', 52);
  strokePath(RIVER, 'rgba(255,255,255,0.35)', 10);
  // Roads: pale casing, warm fill, centre dashes.
  for (const road of ROADS) strokePath(road, 'rgba(120,90,55,0.55)', 58);
  for (const road of ROADS) strokePath(road, '#dec493', 46);
  g.setLineDash([26, 30]);
  for (const road of ROADS) strokePath(road, 'rgba(255,248,220,0.8)', 5);
  g.setLineDash([]);
  return c;
}

function shadow(g, x, y, rx) {
  g.fillStyle = 'rgba(20,35,25,0.28)';
  g.beginPath(); g.ellipse(x, y, rx, rx * 0.36, 0, 0, Math.PI * 2); g.fill();
}
function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

function drawProp(g, p, t) {
  const { x, y, s } = p;
  if (p.kind === 'pine' || p.kind === 'snowpine') {
    shadow(g, x, y + 4, 26 * s);
    g.fillStyle = '#6b4a2f'; g.fillRect(x - 4 * s, y - 16 * s, 8 * s, 18 * s);
    const greens = p.kind === 'pine' ? ['#2d5a3d', '#386641', '#43aa8b'] : ['#3a6b5c', '#4e8577', '#eef7fa'];
    for (let i = 0; i < 3; i++) {
      g.fillStyle = greens[i];
      const w = (44 - i * 11) * s, top = y - (34 + i * 30) * s;
      g.beginPath(); g.moveTo(x - w / 2, top + 34 * s); g.lineTo(x, top); g.lineTo(x + w / 2, top + 34 * s); g.closePath(); g.fill();
    }
  } else if (p.kind === 'tree' || p.kind === 'palm') {
    shadow(g, x, y + 4, 30 * s);
    g.strokeStyle = '#7a5230'; g.lineWidth = 8 * s;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 6 * s, y - 30 * s, x + (p.kind === 'palm' ? 16 : 0) * s, y - 52 * s); g.stroke();
    if (p.kind === 'palm') {
      g.strokeStyle = '#3f9d63'; g.lineWidth = 6 * s;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + p.hue;
        g.beginPath(); g.moveTo(x + 16 * s, y - 52 * s);
        g.quadraticCurveTo(x + 16 * s + Math.cos(a) * 34 * s, y - 66 * s, x + 16 * s + Math.cos(a) * 52 * s, y - 44 * s); g.stroke();
      }
    } else {
      const cols = ['#4e7d3a', '#5f9e46', '#79b657'];
      for (let i = 0; i < 3; i++) {
        g.fillStyle = cols[i];
        g.beginPath(); g.arc(x + (i - 1) * 20 * s, y - (58 + (i === 1 ? 14 : 0)) * s, (30 - i * 3) * s, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = '#e4572e';
      for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x + Math.sin(p.hue * 9 + i * 2.4) * 30 * s, y - 58 * s + Math.cos(i * 2.1) * 20 * s, 4.5 * s, 0, Math.PI * 2); g.fill(); }
    }
  } else if (p.kind === 'cactus') {
    shadow(g, x, y + 3, 20 * s);
    g.fillStyle = '#3f8f5f';
    roundRect(g, x - 9 * s, y - 58 * s, 18 * s, 60 * s, 9 * s); g.fill();
    roundRect(g, x - 26 * s, y - 40 * s, 12 * s, 26 * s, 6 * s); g.fill();
    roundRect(g, x + 14 * s, y - 48 * s, 12 * s, 30 * s, 6 * s); g.fill();
    g.fillStyle = '#ef7d6b'; g.beginPath(); g.arc(x, y - 62 * s, 6 * s, 0, Math.PI * 2); g.fill();
  } else if (p.kind === 'rock' || p.kind === 'crystalrock' || p.kind === 'bones') {
    shadow(g, x, y + 3, 24 * s);
    if (p.kind === 'bones') {
      g.strokeStyle = '#f5efe0'; g.lineWidth = 6 * s;
      for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x, y, (16 + i * 10) * s, Math.PI, Math.PI * 2); g.stroke(); }
    } else {
      g.fillStyle = '#8d99ae';
      g.beginPath(); g.moveTo(x - 26 * s, y); g.lineTo(x - 12 * s, y - 30 * s); g.lineTo(x + 10 * s, y - 38 * s); g.lineTo(x + 27 * s, y); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.35)';
      g.beginPath(); g.moveTo(x - 12 * s, y - 30 * s); g.lineTo(x + 10 * s, y - 38 * s); g.lineTo(x + 4 * s, y); g.lineTo(x - 16 * s, y); g.closePath(); g.fill();
      if (p.kind === 'crystalrock') {
        g.fillStyle = '#7be0d3';
        g.beginPath(); g.moveTo(x, y - 58 * s); g.lineTo(x + 11 * s, y - 26 * s); g.lineTo(x - 11 * s, y - 26 * s); g.closePath(); g.fill();
      }
    }
  } else if (p.kind === 'lamp') {
    g.fillStyle = '#3a3a3a'; g.fillRect(x - 3, y - 52 * s, 6, 54 * s);
    g.fillStyle = '#ffd166'; g.beginPath(); g.arc(x, y - 58 * s, 9 * s, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#3a3a3a'; g.lineWidth = 3; g.stroke();
  } else if (p.kind === 'wheat') {
    g.strokeStyle = '#e9c46a'; g.lineWidth = 3.4;
    for (let i = -2; i <= 2; i++) {
      const sway = Math.sin(t * 1.6 + p.hue * 8 + i) * 4;
      g.beginPath(); g.moveTo(x + i * 7 * s, y); g.quadraticCurveTo(x + i * 7 * s + sway, y - 22 * s, x + i * 8 * s + sway * 1.6, y - 38 * s); g.stroke();
      g.fillStyle = '#f4d35e'; g.beginPath(); g.ellipse(x + i * 8 * s + sway * 1.6, y - 40 * s, 4.5 * s, 8 * s, 0.3, 0, Math.PI * 2); g.fill();
    }
  } else if (p.kind === 'mushroom') {
    g.fillStyle = '#f5efe0'; g.fillRect(x - 4 * s, y - 14 * s, 8 * s, 14 * s);
    g.fillStyle = '#c9184a'; g.beginPath(); g.arc(x, y - 14 * s, 15 * s, Math.PI, 0); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 6 * s, y - 20 * s, 3 * s, 0, Math.PI * 2); g.arc(x + 6 * s, y - 17 * s, 2.4 * s, 0, Math.PI * 2); g.fill();
  } else {
    const cols = ['#ef7d6b', '#f4d35e', '#c77dff', '#ffffff', '#ff9fb2'];
    g.strokeStyle = '#4e7d3a'; g.lineWidth = 2.6;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 14 * s); g.stroke();
    g.fillStyle = cols[Math.floor(p.hue * cols.length) % cols.length];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      g.beginPath(); g.arc(x + Math.cos(a) * 6 * s, y - 16 * s + Math.sin(a) * 6 * s, 4.6 * s, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = '#ffb703'; g.beginPath(); g.arc(x, y - 16 * s, 3.6 * s, 0, Math.PI * 2); g.fill();
  }
}

function drawBuilding(g, b, t) {
  const x = b.x - b.w / 2, y = b.y - b.h;
  shadow(g, b.x, b.y + 6, b.w * 0.62);
  g.fillStyle = b.wall; g.fillRect(x, y, b.w, b.h);
  g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(x + b.w - 14, y, 14, b.h);
  g.fillStyle = b.roof;
  g.beginPath(); g.moveTo(x - 12, y + 6); g.lineTo(b.x, y - b.h * 0.52); g.lineTo(x + b.w + 12, y + 6); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.22)';
  g.beginPath(); g.moveTo(x - 12, y + 6); g.lineTo(b.x, y - b.h * 0.52); g.lineTo(b.x, y + 6); g.closePath(); g.fill();
  g.fillStyle = '#6b4a2f'; roundRect(g, b.x - 11, b.y - 38, 22, 38, 8); g.fill();
  g.fillStyle = '#ffd166';
  for (const wx of [x + 16, x + b.w - 34]) { g.fillRect(wx, y + 22, 18, 20); g.strokeStyle = '#6b4a2f'; g.lineWidth = 3; g.strokeRect(wx, y + 22, 18, 20); }
  if (b.shop) {
    g.fillStyle = '#e4572e';
    for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#fff3e2' : '#e4572e'; g.fillRect(x - 6 + i * ((b.w + 12) / 6), b.y - 52, (b.w + 12) / 6, 14); }
    g.fillStyle = '#fff8e7'; roundRect(g, b.x - 62, y - b.h * 0.52 - 34, 124, 26, 8); g.fill();
    g.strokeStyle = '#6b4a2f'; g.lineWidth = 2.5; g.stroke();
    g.fillStyle = '#5b3a1e'; g.font = 'bold 14px system-ui, sans-serif'; g.textAlign = 'center';
    g.fillText(b.name, b.x, y - b.h * 0.52 - 16);
    g.font = '17px system-ui, sans-serif'; g.fillText('🪙 SHOP · E', b.x, b.y + 26);
  }
  void t;
}

export function drawPerson(g, x, y, opt) {
  const { color, dir = 1, moving = 0, phase = 0, name = '', marker = '', hat = '#f4d35e', scale = 1 } = opt;
  const bob = moving ? Math.abs(Math.sin(phase)) * 5 : Math.sin(phase * 0.6) * 1.6;
  shadow(g, x, y + 4, 20 * scale);
  g.save(); g.translate(x, y - bob); g.scale(dir * scale, scale);
  const legSwing = moving ? Math.sin(phase) * 11 : 0;
  g.strokeStyle = '#3d405b'; g.lineWidth = 8; g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, -20); g.lineTo(legSwing, 0); g.moveTo(0, -20); g.lineTo(-legSwing, 0); g.stroke();
  g.fillStyle = color; roundRect(g, -13, -52, 26, 36, 10); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(-13, -30, 26, 6);
  g.strokeStyle = color; g.lineWidth = 8;
  const armSwing = moving ? Math.sin(phase) * 9 : 3;
  g.beginPath(); g.moveTo(-11, -46); g.lineTo(-16, -26 + armSwing * 0.5); g.moveTo(11, -46); g.lineTo(16, -26 - armSwing * 0.5); g.stroke();
  g.fillStyle = '#f2c29b'; g.beginPath(); g.arc(0, -64, 13, 0, Math.PI * 2); g.fill();
  g.fillStyle = hat; g.beginPath(); g.ellipse(0, -74, 19, 6, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(0, -74, 11, Math.PI, 0); g.fill();
  g.fillStyle = '#2b2b2b'; g.beginPath(); g.arc(5, -64, 2, 0, Math.PI * 2); g.fill();
  g.restore();
  if (name) {
    g.font = 'bold 14px system-ui, sans-serif'; g.textAlign = 'center';
    const w = g.measureText(name).width + 16;
    g.fillStyle = 'rgba(20,32,24,0.72)'; roundRect(g, x - w / 2, y - 108 * scale, w, 21, 10); g.fill();
    g.fillStyle = '#fff8e7'; g.fillText(name, x, y - 108 * scale + 15);
  }
  if (marker) {
    const bounce = Math.sin(phase * 2.2) * 4;
    g.font = 'bold 30px system-ui, sans-serif'; g.textAlign = 'center';
    g.lineWidth = 5; g.strokeStyle = 'rgba(60,35,5,0.85)';
    g.strokeText(marker, x, y - 118 * scale + bounce);
    g.fillStyle = marker === '!' ? '#ffd166' : '#7be0d3';
    g.fillText(marker, x, y - 118 * scale + bounce);
  }
}

function drawMount(g, m, t, rider) {
  const moving = m.moving || 0;
  const bob = moving ? Math.abs(Math.sin(m.phase)) * 6 : Math.sin(t * 1.4) * 1.5;
  shadow(g, m.x, m.y + 6, 44);
  g.save(); g.translate(m.x, m.y - bob); g.scale(m.dir, 1);
  g.strokeStyle = '#8a5a33'; g.lineWidth = 8; g.lineCap = 'round';
  const ls = moving ? Math.sin(m.phase) * 16 : 0;
  g.beginPath();
  g.moveTo(-24, -34); g.lineTo(-26 + ls, 0); g.moveTo(-16, -34); g.lineTo(-14 - ls, 0);
  g.moveTo(24, -34); g.lineTo(26 - ls, 0); g.moveTo(32, -34); g.lineTo(34 + ls, 0);
  g.stroke();
  g.fillStyle = '#b07a45';
  g.beginPath(); g.ellipse(0, -46, 46, 25, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#c98f57'; g.beginPath(); g.ellipse(-4, -52, 38, 19, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff3e2';
  for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(-28 + i * 12, -52 + (i % 2) * 12, 4, 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = '#b07a45'; g.lineWidth = 17;
  g.beginPath(); g.moveTo(36, -56); g.quadraticCurveTo(54, -78, 60, -92); g.stroke();
  g.fillStyle = '#c98f57'; g.beginPath(); g.ellipse(66, -94, 17, 12, 0.35, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#5b3a1e'; g.beginPath(); g.arc(80, -90, 4.5, 0, Math.PI * 2); g.arc(64, -98, 3, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#e8dcc3'; g.lineWidth = 5;
  for (const s of [-1, 1]) {
    g.beginPath(); g.moveTo(56, -104); g.quadraticCurveTo(48 + s * 8, -132, 34 + s * 14, -140);
    g.moveTo(50 + s * 4, -122); g.lineTo(40 + s * 16, -128); g.stroke();
  }
  g.fillStyle = '#c1502e'; roundRect(g, -22, -78, 44, 17, 7); g.fill();
  g.fillStyle = '#f4d35e'; g.fillRect(-22, -66, 44, 5);
  g.restore();
  if (!rider) {
    g.font = 'bold 14px system-ui, sans-serif'; g.textAlign = 'center';
    g.fillStyle = 'rgba(20,32,24,0.75)'; roundRect(g, m.x - 52, m.y - 168, 104, 22, 11); g.fill();
    g.fillStyle = '#fff8e7'; g.fillText('🦌 Biscuit · F ride', m.x, m.y - 153);
  }
}

function drawAnimal(g, a, t) {
  const hop = a.kind === 'rabbit' || a.kind === 'crab' ? Math.abs(Math.sin(t * 5 + a.phase)) * 7 : 0;
  shadow(g, a.x, a.y + 3, 20);
  g.save(); g.translate(a.x, a.y - hop); g.scale(a.dir, 1);
  if (a.kind === 'crab') {
    g.fillStyle = '#ef7d6b'; g.beginPath(); g.ellipse(0, -12, 19, 12, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(-22, -20, 8, 0, Math.PI * 2); g.arc(22, -20, 8, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#222'; g.beginPath(); g.arc(-6, -24, 2.6, 0, Math.PI * 2); g.arc(6, -24, 2.6, 0, Math.PI * 2); g.fill();
  } else if (a.kind === 'rabbit') {
    g.fillStyle = '#f5f0e6'; g.beginPath(); g.ellipse(0, -13, 18, 12, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(15, -20, 9, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(11, -38, 4, 13, -0.25, 0, Math.PI * 2); g.ellipse(19, -38, 4, 13, 0.25, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ff9fb2'; g.beginPath(); g.ellipse(11, -38, 2, 9, -0.25, 0, Math.PI * 2); g.ellipse(19, -38, 2, 9, 0.25, 0, Math.PI * 2); g.fill();
  } else {
    const cols = { deer: '#b07a45', fox: '#e07a3f', goat: '#e8e3d8', sheep: '#f7f3ea' };
    g.fillStyle = cols[a.kind] || '#b07a45';
    g.beginPath(); g.ellipse(0, -24, a.kind === 'sheep' ? 27 : 26, a.kind === 'sheep' ? 20 : 15, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(27, -36, 11, 0, Math.PI * 2); g.fill();
    g.strokeStyle = cols[a.kind] || '#b07a45'; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-16, -14); g.lineTo(-16, 0); g.moveTo(16, -14); g.lineTo(16, 0); g.stroke();
    if (a.kind === 'fox') { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-24, -28); g.lineTo(-46, -18); g.lineTo(-24, -12); g.closePath(); g.fill(); }
    if (a.kind === 'goat') { g.strokeStyle = '#cbbfa5'; g.lineWidth = 4; g.beginPath(); g.arc(24, -48, 8, Math.PI * 0.8, Math.PI * 1.9); g.stroke(); }
    g.fillStyle = '#222'; g.beginPath(); g.arc(31, -38, 2.2, 0, Math.PI * 2); g.fill();
  }
  g.restore();
}

function drawSlime(g, s, t) {
  const squash = 1 + Math.sin(t * 6 + s.phase) * 0.14;
  shadow(g, s.x, s.y + 3, 26);
  g.save(); g.translate(s.x, s.y); g.scale(squash, 2 - squash > 1.2 ? 0.85 : 1 / squash);
  g.fillStyle = s.hurt > 0 ? '#ffffff' : s.color;
  g.globalAlpha = 0.92;
  g.beginPath(); g.arc(0, -18, 27, Math.PI, 0); g.quadraticCurveTo(27, 0, 0, 0); g.quadraticCurveTo(-27, 0, -27, -18); g.fill();
  g.globalAlpha = 1;
  g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.ellipse(-10, -34, 8, 5, -0.5, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#20301f';
  g.beginPath(); g.arc(-9, -20, 3.4, 0, Math.PI * 2); g.arc(9, -20, 3.4, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#20301f'; g.lineWidth = 2.6;
  g.beginPath(); g.arc(0, -12, 6, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
  g.restore();
  if (s.hp < 3) {
    g.fillStyle = 'rgba(0,0,0,0.45)'; roundRect(g, s.x - 24, s.y - 62, 48, 8, 4); g.fill();
    g.fillStyle = '#7bc950'; roundRect(g, s.x - 22, s.y - 60, 44 * (s.hp / 3), 4, 2); g.fill();
  }
}

function drawLandmark(g, lm, t, discovered) {
  const { x, y } = lm;
  shadow(g, x, y + 6, 52);
  if (lm.kind === 'lighthouse') {
    for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#fff8e7' : '#e4572e'; g.fillRect(x - 24 + i * 2, y - 42 - i * 38, 48 - i * 4, 38); }
    g.fillStyle = '#3a3a3a'; g.fillRect(x - 20, y - 262, 40, 30);
    g.fillStyle = '#ffd166'; g.beginPath(); g.arc(x, y - 247, 13, 0, Math.PI * 2); g.fill();
    const beam = 0.5 + Math.sin(t * 0.7) * 0.5;
    g.fillStyle = `rgba(255,209,102,${0.10 + beam * 0.10})`;
    g.beginPath(); g.moveTo(x, y - 247); g.lineTo(x + 330, y - 320); g.lineTo(x + 330, y - 175); g.closePath(); g.fill();
  } else if (lm.kind === 'mill') {
    g.fillStyle = '#f6e7c8'; g.beginPath(); g.moveTo(x - 42, y); g.lineTo(x - 26, y - 150); g.lineTo(x + 26, y - 150); g.lineTo(x + 42, y); g.closePath(); g.fill();
    g.fillStyle = '#b5651d'; g.beginPath(); g.moveTo(x - 36, y - 148); g.lineTo(x, y - 196); g.lineTo(x + 36, y - 148); g.closePath(); g.fill();
    g.save(); g.translate(x, y - 158); g.rotate(t * 0.55);
    g.fillStyle = '#fff8e7';
    for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2); g.fillRect(-7, -104, 20, 96); g.restore(); }
    g.restore();
    g.fillStyle = '#6b4a2f'; g.beginPath(); g.arc(x, y - 158, 10, 0, Math.PI * 2); g.fill();
  } else if (lm.kind === 'shrine') {
    g.fillStyle = '#c1502e';
    g.fillRect(x - 58, y - 118, 15, 118); g.fillRect(x + 43, y - 118, 15, 118);
    roundRect(g, x - 78, y - 142, 156, 17, 8); g.fill();
    roundRect(g, x - 62, y - 104, 124, 12, 6); g.fill();
    g.fillStyle = '#ffd166'; g.beginPath(); g.arc(x, y - 66, 15 + Math.sin(t * 2.4) * 2, 0, Math.PI * 2); g.fill();
  } else if (lm.kind === 'bell') {
    g.fillStyle = '#dcebf2'; g.fillRect(x - 34, y - 168, 68, 168);
    g.fillStyle = '#4361ee'; g.beginPath(); g.moveTo(x - 48, y - 166); g.lineTo(x, y - 232); g.lineTo(x + 48, y - 166); g.closePath(); g.fill();
    g.fillStyle = '#f4d35e'; g.beginPath(); g.arc(x, y - 128, 25, Math.PI, 0); g.fillRect(x - 25, y - 128, 50, 16); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y - 236, 9, 0, Math.PI * 2); g.fill();
  } else if (lm.kind === 'ruins' || lm.kind === 'hollow') {
    for (let i = -2; i <= 2; i++) {
      const h = 92 - Math.abs(i) * 18;
      g.fillStyle = lm.kind === 'ruins' ? '#e9d8a6' : '#bde0fe';
      g.fillRect(x + i * 44 - 13, y - h, 26, h);
      g.fillRect(x + i * 44 - 18, y - h - 10, 36, 12);
    }
    if (lm.kind === 'hollow') {
      g.fillStyle = '#7be0d3';
      g.beginPath(); g.moveTo(x, y - 168); g.lineTo(x + 26, y - 92); g.lineTo(x - 26, y - 92); g.closePath(); g.fill();
    }
  } else if (lm.kind === 'crown') {
    g.fillStyle = '#8d99ae'; g.beginPath(); g.moveTo(x - 46, y); g.lineTo(x - 20, y - 74); g.lineTo(x + 24, y - 84); g.lineTo(x + 48, y); g.closePath(); g.fill();
    g.fillStyle = '#ffd166';
    g.beginPath();
    g.moveTo(x - 34, y - 92); g.lineTo(x - 34, y - 126); g.lineTo(x - 14, y - 104); g.lineTo(x, y - 136);
    g.lineTo(x + 15, y - 104); g.lineTo(x + 34, y - 126); g.lineTo(x + 34, y - 92); g.closePath(); g.fill();
    g.fillStyle = '#e4572e'; g.beginPath(); g.arc(x, y - 104, 6, 0, Math.PI * 2); g.fill();
  } else if (lm.kind === 'tower' || lm.kind === 'overlook') {
    g.fillStyle = '#a98467'; g.fillRect(x - 30, y - 150, 60, 150);
    g.fillStyle = '#7f5539'; g.fillRect(x - 40, y - 176, 80, 30);
    g.fillStyle = '#c1502e'; g.beginPath(); g.moveTo(x - 46, y - 174); g.lineTo(x, y - 224); g.lineTo(x + 46, y - 174); g.closePath(); g.fill();
    g.strokeStyle = '#5b3a1e'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y - 224); g.lineTo(x, y - 262); g.stroke();
    g.fillStyle = '#ef7d6b';
    g.beginPath(); g.moveTo(x, y - 262); g.quadraticCurveTo(x + 30, y - 254 + Math.sin(t * 4) * 4, x + 46, y - 246); g.lineTo(x, y - 238); g.closePath(); g.fill();
  } else if (lm.kind === 'dock' || lm.kind === 'market') {
    g.fillStyle = '#a98467';
    for (let i = 0; i < 6; i++) g.fillRect(x - 90 + i * 4, y + 8 + i * 17, 180, 13);
    for (const bx of [-70, 34]) {
      g.fillStyle = bx < 0 ? '#118ab2' : '#e4572e';
      g.beginPath(); g.moveTo(x + bx, y + 66); g.lineTo(x + bx + 86, y + 66); g.lineTo(x + bx + 68, y + 92); g.lineTo(x + bx + 16, y + 92); g.closePath(); g.fill();
      g.strokeStyle = '#6b4a2f'; g.lineWidth = 5; g.beginPath(); g.moveTo(x + bx + 42, y + 66); g.lineTo(x + bx + 42, y - 6); g.stroke();
      g.fillStyle = '#fff8e7'; g.beginPath(); g.moveTo(x + bx + 46, y); g.lineTo(x + bx + 46, y + 58); g.lineTo(x + bx + 80, y + 58); g.closePath(); g.fill();
    }
  } else if (lm.kind === 'green') {
    for (let i = -1; i <= 1; i++) {
      g.fillStyle = i === 0 ? '#ef7d6b' : '#fff3e2';
      g.beginPath(); g.moveTo(x + i * 92 - 44, y); g.lineTo(x + i * 92, y - 86); g.lineTo(x + i * 92 + 44, y); g.closePath(); g.fill();
    }
    g.strokeStyle = 'rgba(90,60,30,0.8)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(x - 150, y - 108); g.quadraticCurveTo(x, y - 72, x + 150, y - 108); g.stroke();
    const cols = ['#e4572e', '#f4d35e', '#43aa8b', '#4361ee', '#c77dff'];
    for (let i = 0; i < 11; i++) {
      const fx = x - 140 + i * 28, fy = y - 104 + Math.sin(i / 10 * Math.PI) * 26;
      g.fillStyle = cols[i % cols.length];
      g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx + 18, fy); g.lineTo(fx + 9, fy + 20); g.closePath(); g.fill();
    }
  } else {
    g.fillStyle = '#6b4a2f'; g.fillRect(x - 6, y - 104, 12, 104);
    const signs = [['Ember Port', -1, '#e4572e'], ['Frostspire', 1, '#4361ee'], ['Glass Desert', 1, '#bc6c25'], ['Mistwood', -1, '#386641']];
    signs.forEach(([label, dir, col], i) => {
      const sy = y - 96 + i * 24;
      g.fillStyle = col; roundRect(g, dir > 0 ? x : x - 118, sy, 118, 20, 6); g.fill();
      g.fillStyle = '#fff'; g.font = 'bold 13px system-ui, sans-serif'; g.textAlign = 'center';
      g.fillText(label, x + dir * 59, sy + 15);
    });
  }
  // Name plate.
  g.font = 'bold 16px system-ui, sans-serif'; g.textAlign = 'center';
  const label = `${lm.icon} ${lm.name}${discovered ? ' ✓' : ''}`;
  const w = g.measureText(label).width + 24;
  g.fillStyle = discovered ? 'rgba(38,84,52,0.85)' : 'rgba(20,32,24,0.78)';
  roundRect(g, x - w / 2, y + 16, w, 26, 13); g.fill();
  g.fillStyle = '#fff8e7'; g.fillText(label, x, y + 34);
}

function drawNode(g, n, t) {
  if (!n.ready) return;
  const bob = Math.sin(t * 2.6 + n.phase) * 4;
  shadow(g, n.x, n.y + 3, 18);
  if (n.item === 'herb') {
    g.strokeStyle = '#43aa8b'; g.lineWidth = 5; g.lineCap = 'round';
    for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(n.x, n.y); g.quadraticCurveTo(n.x + i * 9, n.y - 20, n.x + i * 13, n.y - 34 + bob); g.stroke(); }
    g.fillStyle = '#9ff5d2'; g.beginPath(); g.arc(n.x, n.y - 40 + bob, 7, 0, Math.PI * 2); g.fill();
  } else if (n.item === 'crystal') {
    g.fillStyle = '#7be0d3';
    g.beginPath(); g.moveTo(n.x, n.y - 52 + bob); g.lineTo(n.x + 16, n.y - 8); g.lineTo(n.x - 16, n.y - 8); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.6)';
    g.beginPath(); g.moveTo(n.x, n.y - 52 + bob); g.lineTo(n.x + 7, n.y - 10); g.lineTo(n.x - 4, n.y - 10); g.closePath(); g.fill();
  } else {
    g.fillStyle = '#4cc9f0'; g.beginPath(); g.ellipse(n.x, n.y - 10 + bob, 22, 10, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(n.x - 20, n.y - 10 + bob); g.lineTo(n.x - 34, n.y - 22 + bob); g.lineTo(n.x - 34, n.y + 2 + bob); g.closePath(); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(n.x + 12, n.y - 13 + bob, 3, 0, Math.PI * 2); g.fill();
  }
}

function drawShard(g, s, t) {
  if (s.taken) return;
  const bob = Math.sin(t * 2.2 + s.phase) * 6;
  const glow = g.createRadialGradient(s.x, s.y - 30 + bob, 2, s.x, s.y - 30 + bob, 42);
  glow.addColorStop(0, 'rgba(255,209,102,0.75)'); glow.addColorStop(1, 'rgba(255,209,102,0)');
  g.fillStyle = glow; g.beginPath(); g.arc(s.x, s.y - 30 + bob, 42, 0, Math.PI * 2); g.fill();
  g.save(); g.translate(s.x, s.y - 30 + bob); g.rotate(Math.sin(t * 1.8 + s.phase) * 0.35);
  g.fillStyle = '#ffd166'; g.strokeStyle = '#b5651d'; g.lineWidth = 2.5;
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 9 : 21, a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const px = Math.cos(a) * r, py = Math.sin(a) * r;
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.closePath(); g.fill(); g.stroke(); g.restore();
}

// The golden dotted route to the active objective, drawn over the world.
function drawQuestRoute(g, state, t) {
  const target = state.routeTarget;
  if (!target) return;
  g.save();
  g.lineCap = 'round';
  g.strokeStyle = 'rgba(90,55,10,0.85)'; g.lineWidth = 16;
  g.setLineDash([1, 38]); g.lineDashOffset = -t * 110;
  g.beginPath(); g.moveTo(state.player.x, state.player.y - 10); g.lineTo(target.x, target.y - 10); g.stroke();
  g.strokeStyle = '#ffd166'; g.lineWidth = 11;
  g.beginPath(); g.moveTo(state.player.x, state.player.y - 10); g.lineTo(target.x, target.y - 10); g.stroke();
  g.setLineDash([]);
  const pulse = 26 + Math.sin(t * 4) * 7;
  g.strokeStyle = '#ffd166'; g.lineWidth = 5;
  g.beginPath(); g.arc(target.x, target.y - 14, pulse, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#ffd166'; g.font = 'bold 34px system-ui, sans-serif'; g.textAlign = 'center';
  g.fillText('▼', target.x, target.y - 52 - Math.abs(Math.sin(t * 3)) * 10);
  g.restore();
}

export function drawScene(g, state, W, H, t) {
  if (!terrain) terrain = paintTerrain();
  const cam = state.cam;
  g.fillStyle = '#2b84a8'; g.fillRect(0, 0, W, H);
  g.drawImage(terrain, cam.x * TERRAIN_SCALE, cam.y * TERRAIN_SCALE, W * TERRAIN_SCALE, H * TERRAIN_SCALE, 0, 0, W, H);
  g.save(); g.translate(-cam.x, -cam.y);
  // Boats bobbing on the sea.
  for (const b of state.world.boats) {
    const bob = Math.sin(t * 1.5 + b.phase) * 5;
    shadow(g, b.x, b.y + 16, 46);
    g.fillStyle = '#a63d2a';
    g.beginPath(); g.moveTo(b.x - 52, b.y + bob); g.lineTo(b.x + 52, b.y + bob); g.lineTo(b.x + 34, b.y + 24 + bob); g.lineTo(b.x - 34, b.y + 24 + bob); g.closePath(); g.fill();
    g.strokeStyle = '#6b4a2f'; g.lineWidth = 5; g.beginPath(); g.moveTo(b.x, b.y + bob); g.lineTo(b.x, b.y - 66 + bob); g.stroke();
    g.fillStyle = '#fff8e7'; g.beginPath(); g.moveTo(b.x + 4, b.y - 62 + bob); g.lineTo(b.x + 4, b.y - 4 + bob); g.lineTo(b.x + 44, b.y - 4 + bob); g.closePath(); g.fill();
  }
  if (state.waypoint) {
    g.fillStyle = '#7be0d3'; g.font = 'bold 30px system-ui, sans-serif'; g.textAlign = 'center';
    g.fillText('⚑', state.waypoint.x, state.waypoint.y - 18);
  }
  // Everything with a y, painter-sorted.
  const view = { x0: cam.x - 220, y0: cam.y - 320, x1: cam.x + W + 220, y1: cam.y + H + 160 };
  const items = [];
  const add = (y, fn) => items.push({ y, fn });
  for (const p of state.world.props) if (p.x > view.x0 && p.x < view.x1 && p.y > view.y0 && p.y < view.y1) add(p.y, () => drawProp(g, p, t));
  for (const b of state.world.buildings) if (b.x > view.x0 && b.x < view.x1 && b.y > view.y0 && b.y < view.y1) add(b.y, () => drawBuilding(g, b, t));
  for (const lm of LANDMARKS) if (lm.x > view.x0 - 200 && lm.x < view.x1 + 200 && lm.y > view.y0 - 200 && lm.y < view.y1 + 200) {
    add(lm.y, () => drawLandmark(g, lm, t, state.discovered.has(lm.id)));
  }
  for (const n of state.world.nodes) if (n.x > view.x0 && n.x < view.x1 && n.y > view.y0 && n.y < view.y1) add(n.y, () => drawNode(g, n, t));
  for (const s of state.world.shards) if (!s.taken && s.x > view.x0 && s.x < view.x1 && s.y > view.y0 && s.y < view.y1) add(s.y, () => drawShard(g, s, t));
  for (const a of state.world.animals) if (a.x > view.x0 && a.x < view.x1 && a.y > view.y0 && a.y < view.y1) add(a.y, () => drawAnimal(g, a, t));
  for (const s of state.world.slimes) if (s.hp > 0 && s.x > view.x0 && s.x < view.x1 && s.y > view.y0 && s.y < view.y1) add(s.y, () => drawSlime(g, s, t));
  for (const npc of state.world.npcs) {
    if (npc.x < view.x0 || npc.x > view.x1 || npc.y < view.y0 || npc.y > view.y1) continue;
    const marker = state.npcMarker(npc.name);
    add(npc.y, () => drawPerson(g, npc.x, npc.y, {
      color: npc.color, dir: npc.dir, moving: npc.moving, phase: npc.phase, name: npc.name, marker, hat: '#e8dcc3',
    }));
  }
  add(state.mount.y, () => drawMount(g, state.mount, t, state.player.mounted));
  add(state.player.y + 1, () => {
    const p = state.player;
    const py = p.mounted ? p.y - 64 : p.y;
    if (p.swing > 0) {
      g.save(); g.translate(p.x, py - 44); g.scale(p.dir, 1); g.rotate(-0.9 + (0.22 - p.swing) * 7);
      g.fillStyle = '#dfe7ef'; g.fillRect(10, -4, 52, 8);
      g.fillStyle = '#6b4a2f'; g.fillRect(0, -3, 14, 6);
      g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 5;
      g.beginPath(); g.arc(8, 0, 58, -0.7, 0.5); g.stroke();
      g.restore();
    }
    drawPerson(g, p.x, py, {
      color: '#e4572e', dir: p.dir, moving: p.mounted ? 0 : p.moving, phase: p.phase,
      name: 'You · Lv ' + state.level, hat: '#2e86ab', scale: 1.12,
    });
    if (p.hurt > 0) {
      g.strokeStyle = 'rgba(230,57,70,0.8)'; g.lineWidth = 5;
      g.beginPath(); g.arc(p.x, py - 44, 40, 0, Math.PI * 2); g.stroke();
    }
  });
  items.sort((a, b) => a.y - b.y);
  for (const it of items) it.fn();
  drawQuestRoute(g, state, t);
  // Floating pickup text.
  g.font = 'bold 19px system-ui, sans-serif'; g.textAlign = 'center';
  for (const f of state.floaters) {
    g.globalAlpha = clamp(f.life, 0, 1);
    g.lineWidth = 4; g.strokeStyle = 'rgba(30,45,30,0.8)';
    g.strokeText(f.text, f.x, f.y); g.fillStyle = f.color; g.fillText(f.text, f.x, f.y);
  }
  g.globalAlpha = 1;
  g.restore();
  drawSkyAndWeather(g, state, W, H, t);
}

function drawSkyAndWeather(g, state, W, H, t) {
  // Day-night tint: dayT 0 = midnight, 0.5 = noon.
  const sun = Math.sin(state.dayT * Math.PI * 2 - Math.PI / 2) * 0.5 + 0.5;
  const night = clamp(1 - sun * 1.55, 0, 0.62);
  if (night > 0.02) {
    g.fillStyle = `rgba(16,22,64,${night})`; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 70; i++) {
      const x = hash2(i, 31) * W, y = hash2(i, 47) * H * 0.55;
      g.globalAlpha = night * (0.4 + hash2(i, 53) * 0.6);
      g.fillRect(x, y, 2.4, 2.4);
    }
    g.globalAlpha = 1;
    // Warm lantern glow around the player at night.
    const px = state.player.x - state.cam.x, py = state.player.y - state.cam.y - 50;
    const glow = g.createRadialGradient(px, py, 30, px, py, 330);
    glow.addColorStop(0, 'rgba(255,190,90,0.30)'); glow.addColorStop(1, 'rgba(255,190,90,0)');
    g.fillStyle = glow; g.fillRect(0, 0, W, H);
  }
  const sunset = clamp(1 - Math.abs(sun - 0.32) * 4.2, 0, 1);
  if (sunset > 0.05) { g.fillStyle = `rgba(255,127,80,${sunset * 0.16})`; g.fillRect(0, 0, W, H); }
  // Weather particles.
  const w = state.weather;
  if (w === 'rain') {
    g.strokeStyle = 'rgba(174,216,255,0.75)'; g.lineWidth = 2.4;
    for (let i = 0; i < 130; i++) {
      const x = (hash2(i, 61) * (W + 200) + t * 260) % (W + 200) - 100;
      const y = (hash2(i, 67) * H + t * 780) % H;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x - 7, y + 22); g.stroke();
    }
  } else if (w === 'snow' || w === 'petals' || w === 'sand') {
    const cols = { snow: '#ffffff', petals: '#ffb7c9', sand: '#e9c46a' };
    g.fillStyle = cols[w];
    for (let i = 0; i < 110; i++) {
      const drift = w === 'sand' ? t * 420 : t * 46;
      const x = (hash2(i, 71) * (W + 160) + drift + Math.sin(t * 2 + i) * 26) % (W + 160) - 80;
      const y = (hash2(i, 73) * H + t * (w === 'sand' ? 60 : 74)) % H;
      g.globalAlpha = 0.55 + hash2(i, 79) * 0.45;
      g.beginPath(); g.arc(x, y, w === 'sand' ? 2.2 : 3.6, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
  }
  if (state.zone.id === 'forest') {
    g.fillStyle = 'rgba(220,240,232,0.13)';
    for (let i = 0; i < 5; i++) {
      const y = ((i * 190 + t * 22) % (H + 240)) - 120;
      g.beginPath(); g.ellipse(W / 2 + Math.sin(t * 0.3 + i * 2) * 180, y, W * 0.62, 58, 0, 0, Math.PI * 2); g.fill();
    }
  }
  // Soft vignette.
  const vg = g.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,20,16,0.30)');
  g.fillStyle = vg; g.fillRect(0, 0, W, H);
}
