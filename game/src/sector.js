// Starlight Survey — sector generation: the star map itself. From one seed it grows the
// home station, thirteen systems with orbiting planets, the starfield and nebulae behind
// them, and hides a discovery on every planet — the deeper the system, the rarer the find,
// with the three Crown Jewels waiting in the three farthest systems.

import { VIEW } from './config.js';

const STAR_CLASSES = [
  { core: '#fff3c4', glow: 'rgba(255, 214, 120,' },
  { core: '#cfe6ff', glow: 'rgba(140, 190, 255,' },
  { core: '#ffd9c9', glow: 'rgba(255, 150, 110,' },
  { core: '#e8ffe9', glow: 'rgba(150, 255, 190,' },
];

const NAME_HEAD = ['Vey', 'Osta', 'Kel', 'Mir', 'Tha', 'Zor', 'Ael', 'Nun', 'Cor', 'Is', 'Rhe', 'Vos'];
const NAME_TAIL = ['ara', 'ion', 'essa', 'uk', 'aris', 'ome', 'ira', 'ath', 'une', 'os', 'eya', 'im'];
const ROMAN = ['I', 'II', 'III'];

const PLANET_KINDS = ['gas', 'rock', 'ice', 'ocean', 'lava', 'crystal'];

// What a scan can find. fuel/time are immediate gains; 'ping' reveals the tier of every
// other discovery in the same system, so one find redraws the route.
export const DISCOVERIES = [
  { id: 'shards', name: 'Ice Crystal Field', tier: 'common', data: 20, flavor: 'Comet ice, clear as glass, older than the station.' },
  { id: 'ore', name: 'Mineral Vein', tier: 'common', data: 30, flavor: 'Dense ore close under the crust. The drills will sing.' },
  { id: 'cache', name: 'Fuel Cache', tier: 'common', data: 5, fuel: 30, flavor: 'A sealed depot from the first survey. Still full.' },
  { id: 'ruins', name: 'Sunken Ruins', tier: 'rare', data: 60, flavor: 'Streets under black water, lit by nothing. Someone lived well here.' },
  { id: 'life', name: 'Xenofauna Bloom', tier: 'rare', data: 75, flavor: 'A meadow that breathes. Samples taken with care — it noticed.' },
  { id: 'derelict', name: 'Derelict Freighter', tier: 'rare', data: 55, fuel: 20, flavor: 'Her log ends mid-sentence. Her tanks did not.' },
  { id: 'beacon', name: 'Ancient Beacon', tier: 'rare', data: 40, ping: true, flavor: 'It wakes, listens, and kindly marks its neighbours for you.' },
  { id: 'timecrystal', name: 'Time Crystal', tier: 'rare', data: 45, time: 25, flavor: 'It ticks a little slower than the ship. The clock agrees to wait.' },
];

export const CROWNS = [
  { id: 'signal', name: 'The First Signal', tier: 'legendary', data: 150, crown: true, flavor: 'A voice counting down from a number too large to be an accident.' },
  { id: 'garden', name: 'Garden of Glass', tier: 'legendary', data: 150, crown: true, flavor: 'Trees of clear crystal, still growing toward a sun that left.' },
  { id: 'choir', name: 'Choir of the Void', tier: 'legendary', data: 150, crown: true, flavor: 'Every instrument on the ship hums one note, together, unasked.' },
];

const byId = (list, id) => list.find((d) => d.id === id);

function pickDiscovery(rng, band) {
  const roll = rng.next();
  if (band === 'deep') {
    if (roll < 0.42) return rng.pick(DISCOVERIES.filter((d) => d.tier === 'rare'));
    if (roll < 0.62) return byId(DISCOVERIES, 'cache');
    return rng.pick(DISCOVERIES.filter((d) => d.tier === 'common'));
  }
  if (band === 'mid') {
    if (roll < 0.26) return rng.pick(DISCOVERIES.filter((d) => d.tier === 'rare'));
    if (roll < 0.42) return byId(DISCOVERIES, 'cache');
    return rng.pick(DISCOVERIES.filter((d) => d.tier === 'common'));
  }
  if (roll < 0.2) return byId(DISCOVERIES, 'cache');
  return rng.pick(DISCOVERIES.filter((d) => d.tier === 'common'));
}

export function bandOf(distance) {
  if (distance < 360) return 'near';
  if (distance < 620) return 'mid';
  return 'deep';
}

/**
 * Build the whole sector from `rng`. Returns the station, the systems (planets carry a
 * hidden discovery and a `scanned` flag), the backdrop stars and nebulae, and the totals
 * the panel reports against.
 */
export function generateSector(rng) {
  const W = VIEW.spaceWidth;
  const H = VIEW.height;
  const station = { x: 96, y: H - 104, name: 'Kestrel Station' };

  const stars = [];
  for (let i = 0; i < 210; i += 1) {
    stars.push({ x: rng.range(0, W), y: rng.range(0, H), r: rng.range(0.5, 1.7), tw: rng.range(0.35, 1) });
  }
  const nebulae = [];
  const nebulaHues = ['124, 92, 255', '32, 178, 196', '255, 138, 92', '64, 120, 255', '196, 64, 160'];
  for (let i = 0; i < 6; i += 1) {
    nebulae.push({ x: rng.range(60, W - 60), y: rng.range(60, H - 60), r: rng.range(130, 260), hue: nebulaHues[i % nebulaHues.length], a: rng.range(0.05, 0.1) });
  }

  // Thirteen systems on a loose ring-and-scatter, kept apart from each other and the edges.
  const points = [];
  let guard = 0;
  while (points.length < 13 && guard < 4000) {
    guard += 1;
    const p = { x: rng.range(90, W - 70), y: rng.range(84, H - 90) };
    const fromHome = Math.hypot(p.x - station.x, p.y - station.y);
    if (fromHome < 170) continue;
    if (points.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 148)) continue;
    points.push(p);
  }
  points.sort((a, b) => Math.hypot(a.x - station.x, a.y - station.y) - Math.hypot(b.x - station.x, b.y - station.y));

  const usedNames = new Set();
  const systems = points.map((p, index) => {
    const dist = Math.hypot(p.x - station.x, p.y - station.y);
    const band = bandOf(dist);
    let name = rng.pick(NAME_HEAD) + rng.pick(NAME_TAIL);
    for (let tries = 0; usedNames.has(name) && tries < 60; tries += 1) {
      name = rng.pick(NAME_HEAD) + rng.pick(NAME_TAIL);
    }
    usedNames.add(name);
    const planetCount = rng.int(1, 3);
    const planets = [];
    for (let j = 0; j < planetCount; j += 1) {
      const decor = [];
      for (let k = 0; k < 6; k += 1) decor.push(rng.next());
      planets.push({
        id: `${index}-${j}`,
        name: `${name} ${ROMAN[j]}`,
        orbitR: 30 + j * 17 + rng.range(0, 6),
        orbitA: rng.range(0, Math.PI * 2),
        orbitSpeed: rng.range(0.02, 0.07) * (rng.chance(0.5) ? 1 : -1),
        size: rng.range(9, 15),
        kind: rng.pick(PLANET_KINDS),
        ring: rng.chance(0.22),
        decor,
        discovery: pickDiscovery(rng, band),
        scanned: false,
        hinted: false,
        x: 0,
        y: 0,
      });
    }
    return { id: index, name, x: p.x, y: p.y, dist, band, star: STAR_CLASSES[index % STAR_CLASSES.length], planets };
  });

  // The Crown Jewels: one on a planet of each of the three farthest systems.
  const farthest = [...systems].sort((a, b) => b.dist - a.dist).slice(0, 3);
  farthest.forEach((sys, i) => {
    const planet = sys.planets[0];
    planet.discovery = CROWNS[i];
  });

  const totalPlanets = systems.reduce((sum, s) => sum + s.planets.length, 0);
  return { station, systems, stars, nebulae, totalPlanets, crownTotal: CROWNS.length };
}

/** Advance every planet along its orbit to mission time `t` (seconds). */
export function placePlanets(sector, t) {
  for (const sys of sector.systems) {
    for (const planet of sys.planets) {
      const a = planet.orbitA + planet.orbitSpeed * t;
      planet.x = sys.x + Math.cos(a) * planet.orbitR;
      planet.y = sys.y + Math.sin(a) * planet.orbitR * 0.82;
    }
  }
}
