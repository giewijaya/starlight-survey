// Starlight Survey — the screenshot scenes behind ?shot=title|flight|discovery|end.
// Each scene arranges the real game state (the same sector, the same discovery rules)
// into a moment worth judging, then main.js paints it. Nothing here is drawn that the
// game itself could not produce in play.

import { RANK_LADDER } from './config.js';
import { placePlanets } from './sector.js';

function unscannedPlanets(state) {
  const all = [];
  for (const sys of state.sector.systems) {
    for (const planet of sys.planets) if (!planet.scanned) all.push(planet);
  }
  return all;
}

function byDiscoveryId(state, id) {
  return unscannedPlanets(state).find((p) => p.discovery.id === id) ?? null;
}

function farthestUnscanned(state) {
  const all = unscannedPlanets(state);
  all.sort((a, b) => Math.hypot(b.x - state.ship.x, b.y - state.ship.y) - Math.hypot(a.x - state.ship.x, a.y - state.ship.y));
  return all[0] ?? null;
}

function seedTrail(state, count) {
  const ship = state.ship;
  const back = ship.angle + Math.PI;
  for (let i = 0; i < count; i += 1) {
    const spread = (i % 5) - 2;
    ship.trail.push({
      x: ship.x + Math.cos(back) * (14 + i * 4.2) + Math.cos(back + Math.PI / 2) * spread * 1.6,
      y: ship.y + Math.sin(back) * (14 + i * 4.2) + Math.sin(back + Math.PI / 2) * spread * 1.6,
      vx: 0,
      vy: 0,
      life: 0.55 - i * 0.02,
      maxLife: 0.55,
    });
  }
}

/**
 * Arrange `state` into the named scene. `helpers.applyDiscovery` is the game's own
 * scan resolution, so the log, the data and the crown count are exactly what play
 * would have produced.
 */
export function stageShot(name, state, helpers) {
  const { applyDiscovery } = helpers;
  if (name === 'flight') {
    state.screen = 'play';
    state.elapsed = 46;
    placePlanets(state.sector, state.elapsed);
    const near = unscannedPlanets(state).slice(0, 2);
    for (const planet of near) applyDiscovery(state, planet);
    state.banner = null;
    const target = farthestUnscanned(state);
    state.target = target;
    state.ship.x = 430;
    state.ship.y = 318;
    state.ship.angle = Math.atan2(target.y - state.ship.y, target.x - state.ship.x);
    state.ship.thrusting = true;
    seedTrail(state, 16);
    state.fuel = 63;
    state.timeLeft = 207;
    return;
  }
  if (name === 'discovery') {
    state.screen = 'play';
    state.elapsed = 118;
    placePlanets(state.sector, state.elapsed);
    const cache = byDiscoveryId(state, 'cache');
    const ruins = byDiscoveryId(state, 'ruins') ?? byDiscoveryId(state, 'life');
    const first = unscannedPlanets(state)[0];
    const beacon = byDiscoveryId(state, 'beacon');
    for (const planet of [first, cache, ruins, beacon]) {
      if (planet) applyDiscovery(state, planet);
    }
    const subject = unscannedPlanets(state).find((p) => p.discovery.tier === 'rare') ?? unscannedPlanets(state)[0];
    state.target = subject;
    state.ship.x = subject.x - 44;
    state.ship.y = subject.y + 26;
    state.ship.angle = Math.atan2(subject.y - state.ship.y, subject.x - state.ship.x);
    state.scan = { planet: subject, progress: 0.68 };
    state.fuel = 47;
    state.timeLeft = 141;
    return;
  }
  if (name === 'end') {
    state.screen = 'play';
    state.elapsed = 296;
    placePlanets(state.sector, state.elapsed);
    const crowns = unscannedPlanets(state).filter((p) => p.discovery.crown);
    const others = unscannedPlanets(state).filter((p) => !p.discovery.crown);
    for (const planet of others.slice(0, 7)) applyDiscovery(state, planet);
    for (const planet of crowns.slice(0, 2)) applyDiscovery(state, planet);
    state.banner = null;
    state.fuel = 16;
    state.timeLeft = 0;
    state.screen = 'end';
    state.endReason = 'The charter clock ran out in deep range — two of the three Crown Jewels aboard.';
    state.rank = RANK_LADDER.find((r) => state.data >= r.min).title;
    state.best = Math.max(state.best, state.data);
    return;
  }
  // title (and anything unrecognised)
  state.screen = 'title';
  state.elapsed = 8;
  placePlanets(state.sector, state.elapsed);
}
