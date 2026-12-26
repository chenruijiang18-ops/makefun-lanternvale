// Lanternvale world generation: biomes, roads, town, landmarks, NPCs, shards.
export const WORLD_W = 3840;
export const WORLD_H = 2880;
export const TILE = 48;
const COLS = WORLD_W / TILE;
const ROWS = WORLD_H / TILE;

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash2 = (x, y) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export const riverX = (y) => 2100 + 220 * Math.sin(y / 520);

function baseTile(x, y) {
  const lake = ((x - 3050) / 520) ** 2 + ((y - 2350) / 340) ** 2 < 1;
  if (lake || Math.abs(x - riverX(y)) < 78) return 2;
  if (y < 480) return 4;
  if (x > 2850) return 3;
  if (x < 1150 && hash2(Math.floor(x / 160), Math.floor(y / 160)) < 0.62) return 1;
  return 0;
}
const nearRoad = (x, y) => {
  if (Math.abs(y - 1470) < 38 && x > 280 && x < 3420) return true;
  if (Math.abs(x - 900) < 38 && y > 480 && y < 2420) return true;
  if (Math.abs(x - 3050) < 38 && y > 1470 && y < 2120) return true;
  const t = Math.min(1, Math.max(0, (x - 900) / 1150));
  if (x > 860 && x < 2100 && Math.abs(y - (900 - 460 * t)) < 36) return true;
  if (Math.abs(y - 1050) < 30 && x > 240 && x < 920) return true;
  const t2 = Math.min(1, Math.max(0, (x - 900) / 620));
  if (x > 860 && x < 1560 && Math.abs(y - (1900 + 330 * t2)) < 30) return true;
  return false;
};

export function createWorld(seed = 7) {
  const rng = mulberry32(seed * 7919 + 13);
  const tiles = new Uint8Array(COLS * ROWS);
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const x = c * TILE + 24, y = r * TILE + 24;
      let t = baseTile(x, y);
      if (nearRoad(x, y)) t = t === 2 ? 6 : 5;
      if (x > 748 && x < 1052 && y > 1348 && y < 1652) t = 7;
      tiles[r * COLS + c] = t;
    }
  }
  const tileAt = (x, y) => tiles[Math.floor(y / TILE) * COLS + Math.floor(x / TILE)];
  const buildings = [
    { x: 600, y: 1240, w: 150, h: 110, name: 'Lantern Inn', color: '#e8d9b8', roof: '#a84a3a' },
    { x: 1080, y: 1240, w: 140, h: 104, name: 'Bakery', color: '#f0e2c4', roof: '#c47a3a' },
    { x: 600, y: 1690, w: 140, h: 104, name: 'Map House', color: '#d9e2d0', roof: '#5a7a52' },
    { x: 1090, y: 1690, w: 130, h: 100, name: 'Tea Stall', color: '#f2e6ce', roof: '#7a9a5a' },
    { x: 780, y: 1150, w: 150, h: 104, name: 'Workshop', color: '#e2d2b4', roof: '#6a5a8a' },
    { x: 980, y: 1800, w: 160, h: 110, name: 'Library', color: '#e8e0cc', roof: '#4a6a8a' },
    { x: 1960, y: 300, w: 180, h: 90, name: 'Shrine Gate', color: '#e6e2d8', roof: '#8a4a5a' },
    { x: 1130, y: 1480, w: 130, h: 96, name: 'Cart Barn', color: '#dcc8a4', roof: '#96683a' },
  ];
  const inBuilding = (x, y, pad = 0) =>
    buildings.some((b) => x > b.x - pad && x < b.x + b.w + pad && y > b.y - pad && y < b.y + b.h + pad);
  const free = (x, y) => {
    const t = tileAt(x, y);
    return t !== 2 && t !== 5 && t !== 6 && t !== 7 && !inBuilding(x, y, 26);
  };
  const scatter = (n, make, accept) => {
    const out = [];
    let guard = n * 40;
    while (out.length < n && guard-- > 0) {
      const x = 60 + rng() * (WORLD_W - 120);
      const y = 60 + rng() * (WORLD_H - 120);
      if (accept(x, y)) out.push(make(x, y));
    }
    return out;
  };
  const trees = [];
  {
    let guard = 20000;
    while (trees.length < 300 && guard-- > 0) {
      const x = rng() < 0.62 ? 60 + rng() * 1150 : 60 + rng() * (WORLD_W - 120);
      const y = 60 + rng() * (WORLD_H - 120);
      if (!free(x, y) || tileAt(x, y) === 3) continue;
      if (Math.hypot(x - 900, y - 1500) < 300) continue;
      trees.push({ x, y, r: 22 + rng() * 16, type: y < 560 || rng() < 0.55 ? 'pine' : 'oak' });
    }
  }
  const rocks = scatter(80, (x, y) => ({ x, y, r: 10 + rng() * 16 }), free);
  const flowerColors = ['#f2d06b', '#e88ab0', '#f6f1e4', '#b48ae0', '#f29a5a'];
  const flowers = scatter(260,
    (x, y) => ({ x, y, color: flowerColors[Math.floor(rng() * flowerColors.length)] }),
    (x, y) => free(x, y) && tileAt(x, y) !== 4);
  const landmarks = [
    { x: 900, y: 1500, name: 'Lantern Town' },
    { x: 480, y: 1050, name: 'Old Pine Forest' },
    { x: 2100, y: 1470, name: 'Riverbend Bridge' },
    { x: 3250, y: 900, name: 'Sunspire Desert' },
    { x: 2050, y: 420, name: 'Frostcap Shrine' },
    { x: 3050, y: 2350, name: 'Lake Miren' },
    { x: 1500, y: 2250, name: 'Windmill Hill' },
  ];
  const npcs = [
    { x: 930, y: 1480, name: 'Elder Mira', color: '#e8b34b', role: 'Elder', lines: [
      'The vale lanterns went dark, child. Their shards scattered to every corner.',
      'Gather five lantern shards, then carry them to Sora at the Frostcap Shrine.',
      'Follow the amber marker, and mind the river — cross at Riverbend Bridge.'] },
    { x: 2620, y: 2280, name: 'Fisher Bram', color: '#4b8fe8', role: 'Fisher', lines: [
      'Lake Miren glitters at dawn. I have seen a lantern shard by the reeds.',
      'Take the cart on long roads, your feet will thank you.',
      'Fish bite best where the river slows. So do shards, come to think of it.'] },
    { x: 2050, y: 500, name: 'Shrine Keeper Sora', color: '#e8e4f5', role: 'Keeper', lines: [
      'You carried the shards through the snow. The shrine lantern stirs.',
      'Eight more shards and the vale can glow again. Search desert, lake and pinewood.',
      'When you hold thirteen, return to Elder Mira in Lantern Town.'] },
    { x: 2820, y: 1100, name: 'Cartographer June', color: '#e87a4b', role: 'Cartographer', lines: [
      'I map every road in the vale. Press M and my map is yours.',
      'A lantern shard glints in the Sunspire Desert, east of here.',
      'Windmill Hill, south-west, hides another. Mind the heat at noon.'] },
  ];
  const shardSpots = [
    [420, 760], [300, 1320], [640, 2050], [1180, 980], [1450, 620], [1750, 1150],
    [1980, 760], [2250, 420], [2500, 900], [3150, 700], [3450, 1150], [3300, 1600],
    [2850, 1850], [2580, 2420], [3350, 2620], [2150, 2050], [1500, 2350], [1050, 2450],
    [520, 2550], [1250, 1650], [2380, 1500], [1780, 2620], [760, 420], [3620, 420],
  ];
  const collectibles = shardSpots.map(([x, y]) => {
    let px = x + (rng() - 0.5) * 50, py = y + (rng() - 0.5) * 50;
    if (tileAt(px, py) === 2 || inBuilding(px, py, 10)) { px = x; py = y; }
    return { x: px, y: py, taken: false };
  });
  return {
    seed, cols: COLS, rows: ROWS, tiles, buildings, trees, rocks, flowers,
    landmarks, npcs, collectibles,
    vehicle: { x: 1010, y: 1600, angle: 0, speed: 0 },
    spawn: { x: 900, y: 1560 },
  };
}

export function isBlocked(world, x, y, r) {
  if (x < r || y < r || x > WORLD_W - r || y > WORLD_H - r) return true;
  const tileAt = (px, py) =>
    world.tiles[Math.floor(py / TILE) * world.cols + Math.floor(px / TILE)];
  const s = r * 0.7;
  if ([[x, y], [x - s, y], [x + s, y], [x, y - s], [x, y + s]].some(([px, py]) => tileAt(px, py) === 2))
    return true;
  for (const b of world.buildings) {
    const pad = r * 0.6;
    if (x > b.x - pad && x < b.x + b.w + pad && y > b.y - pad && y < b.y + b.h + pad) return true;
  }
  for (const t of world.trees) {
    const dx = x - t.x, dy = y - t.y, rr = t.r * 0.45 + r * 0.6;
    if (dx * dx + dy * dy < rr * rr) return true;
  }
  return false;
}
