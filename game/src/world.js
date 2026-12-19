// The archipelago: terrain heights, runways, villages, trees, clouds,
// and the ring/satchel layout threaded along each mail route.

import { ISLES, ROUTES, SATCHELS_PER_ROUTE } from './config.js';

export function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash2(x, z) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// Each isle gets a runway on its south shore, heading east-west,
// flattened into the terrain so landings read cleanly.
export const RUNWAYS = ISLES.map((isle, i) => ({
  isle: i,
  x: isle.x,
  z: isle.z - isle.r * 0.52,
  heading: 90, // degrees, pointing east
  length: 620,
  width: 46,
  elev: 14,
}));

function ridge(x, z) {
  return Math.sin(x * 0.0041 + z * 0.0027) * 0.5
       + Math.sin(x * 0.0017 - z * 0.0039 + 1.7) * 0.35
       + Math.sin((x + z) * 0.009) * 0.15;
}

export function terrainHeight(x, z) {
  let h = -26; // sea floor
  for (const isle of ISLES) {
    const dx = x - isle.x, dz = z - isle.z;
    const d2 = dx * dx + dz * dz;
    const rr = isle.r * 1.25;
    if (d2 > rr * rr) continue;
    const d = Math.sqrt(d2) / isle.r;
    const dome = Math.max(0, 1 - d * d);
    const local = dome * dome * isle.peak * (0.78 + 0.34 * ridge(x, z)) - 8;
    if (local > h) h = local;
  }
  // Flatten a shelf for every runway strip.
  for (const rw of RUNWAYS) {
    const dx = Math.abs(x - rw.x), dz = Math.abs(z - rw.z);
    if (dx < rw.length * 1.05 && dz < 240) {
      const tx = Math.max(0, 1 - dx / (rw.length * 1.05));
      const tz = Math.max(0, 1 - dz / 240);
      const t = Math.min(1, tx * tz * 2.4);
      h = h * (1 - t) + rw.elev * t;
    }
  }
  return h;
}

export function lighthousePos(isle) {
  // On the high ground, offset from the summit so it silhouettes.
  const x = isle.x + isle.r * 0.28;
  const z = isle.z + isle.r * 0.18;
  return { x, z, y: Math.max(6, terrainHeight(x, z)) };
}

// Seeded village houses + trees, placed once for the whole archipelago.
export const HOUSES = [];
export const TREES = [];
{
  const rng = mulberry(20261219);
  const roofColors = ['#b5522f', '#8a4a2b', '#c96f3b', '#6e4a3a', '#a03d2d'];
  const wallColors = ['#f2e6cf', '#e8d9b8', '#f7efe0', '#e3cfa5'];
  ISLES.forEach((isle, ii) => {
    let placed = 0, guard = 0;
    while (placed < isle.houses && guard++ < 400) {
      const ang = rng() * Math.PI * 2;
      const rad = isle.r * (0.34 + rng() * 0.42);
      const x = isle.x + Math.cos(ang) * rad;
      const z = isle.z + Math.sin(ang) * rad;
      const y = terrainHeight(x, z);
      if (y < 4 || y > 95) continue;
      HOUSES.push({
        x, y, z, isle: ii,
        w: 16 + rng() * 14, d: 14 + rng() * 12, h: 10 + rng() * 9,
        rot: Math.floor(rng() * 4) * Math.PI / 2 + (rng() - 0.5) * 0.3,
        roof: roofColors[Math.floor(rng() * roofColors.length)],
        wall: wallColors[Math.floor(rng() * wallColors.length)],
      });
      placed++;
    }
    let trees = 0; guard = 0;
    while (trees < 130 && guard++ < 700) {
      const ang = rng() * Math.PI * 2;
      const rad = isle.r * Math.sqrt(rng()) * 0.92;
      const x = isle.x + Math.cos(ang) * rad;
      const z = isle.z + Math.sin(ang) * rad;
      const y = terrainHeight(x, z);
      if (y < 3 || y > isle.peak * 0.72) continue;
      TREES.push({ x, y, z, s: 0.75 + rng() * 0.9, hue: rng() });
      trees++;
    }
  });
}

export const CLOUDS = [];
{
  const rng = mulberry(777);
  for (let i = 0; i < 90; i++) {
    CLOUDS.push({
      x: (rng() - 0.5) * 15000,
      z: (rng() - 0.5) * 15000,
      y: 520 + rng() * 480,
      s: 160 + rng() * 340,
      puffs: 4 + Math.floor(rng() * 4),
      seed: rng() * 100,
    });
  }
}

export const BIRDS = [];
{
  const rng = mulberry(4242);
  for (let i = 0; i < 26; i++) {
    BIRDS.push({
      cx: (rng() - 0.5) * 9000, cz: (rng() - 0.5) * 9000,
      cy: 180 + rng() * 260, rad: 90 + rng() * 220,
      speed: 0.05 + rng() * 0.06, phase: rng() * Math.PI * 2,
    });
  }
}

// Thread a route: a curved path from the departure isle's shore to the
// destination runway approach, rings along it at weaving altitudes,
// golden letter satchels offset to reward leaving the racing line.
export function buildRoute(routeIdx) {
  const route = ROUTES[routeIdx];
  const a = ISLES[route.from], b = ISLES[route.to];
  const rwB = RUNWAYS[route.to];
  const rng = mulberry(1000 + routeIdx * 131);
  const start = { x: a.x, z: a.z, y: a.peak + 190 };
  const end = { x: rwB.x - 1500, z: rwB.z, y: rwB.elev + 150 };
  const midX = (start.x + end.x) / 2 + (rng() - 0.5) * 1600;
  const midZ = (start.z + end.z) / 2 + (rng() - 0.5) * 1600;
  const path = [];
  const STEPS = 240;
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS;
    const u = 1 - t;
    path.push({
      x: u * u * start.x + 2 * u * t * midX + t * t * end.x,
      z: u * u * start.z + 2 * u * t * midZ + t * t * end.z,
      y: start.y + (end.y - start.y) * t + Math.sin(t * Math.PI * 3.1) * 85,
    });
  }
  const rings = [];
  for (let i = 0; i < route.rings; i++) {
    const t = 0.10 + (i / Math.max(1, route.rings - 1)) * 0.78;
    const p = path[Math.floor(t * STEPS)];
    const q = path[Math.min(STEPS, Math.floor(t * STEPS) + 4)];
    rings.push({
      x: p.x, y: Math.max(terrainHeight(p.x, p.z) + 95, p.y), z: p.z,
      heading: Math.atan2(q.x - p.x, q.z - p.z),
      r: 34, passed: false, missed: false,
    });
  }
  const satchels = [];
  for (let i = 0; i < SATCHELS_PER_ROUTE; i++) {
    const t = 0.16 + i * 0.17;
    const p = path[Math.floor(t * STEPS)];
    const side = i % 2 === 0 ? 1 : -1;
    satchels.push({
      x: p.x + side * (130 + rng() * 90),
      y: Math.max(terrainHeight(p.x, p.z) + 70, p.y + (rng() - 0.5) * 90),
      z: p.z + (rng() - 0.5) * 160,
      got: false,
    });
  }
  return { route, path, rings, satchels, start, runway: rwB };
}

export function nearestIsle(x, z) {
  let best = null, bd = 1e12;
  for (const isle of ISLES) {
    const d = (x - isle.x) ** 2 + (z - isle.z) ** 2;
    if (d < bd) { bd = d; best = isle; }
  }
  return best;
}
