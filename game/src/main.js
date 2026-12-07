// Starlight Survey — the game itself: state, the mission loop, scanning, docking and
// the charter clock. Rendering lives in render.js; this file owns what is true.

import { MISSION, RANK_LADDER, SEED_DEFAULT, VIEW } from './config.js';
import { makeRng, seedFromText } from './random.js';
import { generateSector, placePlanets } from './sector.js';
import { createShip, stepShip } from './ship.js';
import { createInput } from './input.js';
import { sfx, toggleMute, unlockAudio } from './audio.js';
import { drawWorld } from './render.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
const params = new URLSearchParams(location.search);
const seed = seedFromText(params.get('seed'), SEED_DEFAULT);
const shotName = params.get('shot');

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);

function bestScore() {
  try {
    return Number(localStorage.getItem('starlight-survey-best') ?? 0) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    localStorage.setItem('starlight-survey-best', String(value));
  } catch {
    // A private window may refuse storage; the flight still counts.
  }
}

export function createState() {
  const sector = generateSector(makeRng(seed));
  const state = {
    screen: 'title',
    sector,
    ship: createShip(sector.station.x + 34, sector.station.y - 6),
    fuel: MISSION.fuelStart,
    data: 0,
    timeLeft: MISSION.timeStart,
    elapsed: 0,
    scannedCount: 0,
    crowns: 0,
    log: [],
    target: null,
    scan: null,
    banner: null,
    bannerUntil: 0,
    docked: false,
    help: false,
    muted: false,
    warnedLowFuel: false,
    refuelBuffer: 0,
    seedLabel: params.get('seed') ?? String(SEED_DEFAULT),
    endReason: '',
    rank: RANK_LADDER[RANK_LADDER.length - 1].title,
    best: bestScore(),
  };
  placePlanets(sector, 0);
  return state;
}

let state = createState();

function showBanner(state, title, sub, color) {
  state.banner = { title, sub, color };
  state.bannerUntil = state.elapsed + 3.8;
}

/** Apply a planet's discovery: bank it, log it, and let it change the next move. */
export function applyDiscovery(state, planet) {
  const d = planet.discovery;
  planet.scanned = true;
  state.scannedCount += 1;
  state.data += d.data;
  let gain = `+${d.data} ◈`;
  if (d.fuel) {
    state.fuel = Math.min(MISSION.fuelMax, state.fuel + d.fuel);
    gain += ` · +${d.fuel} fuel`;
  }
  if (d.time) {
    state.timeLeft += d.time;
    gain += ` · +${d.time}s on the clock`;
  }
  if (d.ping) {
    for (const sys of state.sector.systems) {
      for (const other of sys.planets) if (!other.scanned) other.hinted = true;
    }
    gain += ' · all signatures revealed';
  }
  if (d.crown) {
    state.crowns += 1;
    gain += ` · Crown Jewel ${state.crowns} of 3`;
    if (state.crowns >= 3) {
      state.data += MISSION.crownBonus;
      gain += ` · set bonus +${MISSION.crownBonus} ◈`;
    }
  }
  state.log.push({ name: d.name, tier: d.tier, data: d.data, place: planet.name });
  showBanner(state, d.name.toUpperCase(), `${d.flavor}  ${gain}`, d.tier === 'legendary' ? '#ffd76a' : d.tier === 'rare' ? '#c39bff' : '#8fd8ff');
  if (state.target === planet) state.target = nearestUnscanned(state, planet);
  return d;
}

function nearestUnscanned(state, from) {
  let best = null;
  let bestDist = Infinity;
  for (const sys of state.sector.systems) {
    for (const planet of sys.planets) {
      if (planet.scanned || planet === from) continue;
      const dist = Math.hypot(planet.x - state.ship.x, planet.y - state.ship.y);
      if (dist < bestDist) {
        bestDist = dist;
        best = planet;
      }
    }
  }
  return best;
}

function planetNear(state, x, y, maxDist) {
  let best = null;
  let bestDist = maxDist;
  for (const sys of state.sector.systems) {
    for (const planet of sys.planets) {
      const dist = Math.hypot(planet.x - x, planet.y - y);
      if (dist < bestDist) {
        bestDist = dist;
        best = planet;
      }
    }
  }
  return best;
}

function endMission(state, reason) {
  state.screen = 'end';
  state.endReason = reason;
  state.rank = RANK_LADDER.find((r) => state.data >= r.min).title;
  if (state.data > state.best) {
    state.best = state.data;
    saveBest(state.best);
  }
  if (state.crowns >= 3) sfx.fanfare();
}

function stepPlay(state, dt) {
  state.elapsed += dt;
  state.timeLeft -= dt;
  placePlanets(state.sector, state.elapsed);

  for (const click of input.takeClicks()) {
    if (click.x < VIEW.spaceWidth) {
      const planet = planetNear(state, click.x, click.y, 48);
      if (planet && !planet.scanned) {
        state.target = planet;
        sfx.click();
      } else if (planet && planet.scanned) {
        state.target = null;
      }
    }
  }

  const wasDocked = state.docked;
  const st = state.sector.station;
  state.docked = Math.hypot(state.ship.x - st.x, state.ship.y - st.y) < MISSION.dockRange;
  if (state.docked && !wasDocked) sfx.dock();
  if (state.docked) {
    state.refuelBuffer += MISSION.refuelRate * dt;
    while (state.refuelBuffer >= MISSION.refuelCost && state.fuel < MISSION.fuelMax && state.data >= 1) {
      const buy = Math.min(MISSION.refuelCost, MISSION.fuelMax - state.fuel);
      state.fuel += buy;
      state.refuelBuffer -= buy;
      if (buy >= MISSION.refuelCost) state.data -= 1;
    }
  }

  stepShip(state.ship, input.drive(), dt, state);
  if (state.fuel < 22 && !state.warnedLowFuel) {
    state.warnedLowFuel = true;
    sfx.warn();
  }
  if (state.fuel > 30) state.warnedLowFuel = false;

  // Scanning: hold the key inside the ring and the survey completes.
  const candidate = planetNear(state, state.ship.x, state.ship.y, MISSION.scanRange);
  const wantScan = (input.down('KeyE') || input.down('Space')) && candidate && !candidate.scanned;
  if (wantScan) {
    if (!state.scan || state.scan.planet !== candidate) {
      state.scan = { planet: candidate, progress: 0 };
      sfx.scanStart();
    }
    state.scan.progress += dt / MISSION.scanSeconds;
    if (state.scan.progress >= 1) {
      const found = applyDiscovery(state, candidate);
      sfx.discovery(found.tier);
      state.scan = null;
    }
  } else {
    state.scan = null;
  }

  if (state.banner && state.elapsed > state.bannerUntil) state.banner = null;

  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    endMission(state, state.fuel <= 0
      ? 'The charter clock ran out with the tanks dry. The data aboard still counts.'
      : 'The charter clock ran out. Kestrel tallies what the log brought home.');
  }
}

function step(state, dt) {
  if (state.screen === 'play' && !state.help) {
    stepPlay(state, dt);
    return;
  }
  state.elapsed += dt;
  placePlanets(state.sector, state.elapsed);
  if (state.banner && state.elapsed > state.bannerUntil) state.banner = null;
}

function handleKeys(event) {
  unlockAudio();
  if (event.code === 'Enter' && state.screen === 'title') {
    state.screen = 'play';
    sfx.click();
  }
  if (event.code === 'KeyR' && state.screen === 'end') {
    state = createState();
    state.screen = 'play';
  }
  if (event.code === 'KeyH' && state.screen === 'play') state.help = !state.help;
  if (event.code === 'KeyM') state.muted = toggleMute();
}
window.addEventListener('keydown', handleKeys);
canvas.addEventListener('click', () => {
  unlockAudio();
  if (state.screen === 'title') {
    state.screen = 'play';
    input.takeClicks(); // the launch click is not a nav order
    sfx.click();
  }
});

// ---- Screenshot staging: a ?shot= page paints the staged scene twice and stops. ----
if (shotName !== null) {
  stageShot(shotName, state, { applyDiscovery });
  placePlanets(state.sector, state.elapsed);
  drawWorld(ctx, state);
  requestAnimationFrame(() => {
    drawWorld(ctx, state);
    window.__shotReady = true;
  });
} else {
  let last = performance.now();
  let acc = 0;
  const frame = (now) => {
    acc += Math.min(0.1, (now - last) / 1000);
    last = now;
    while (acc >= STEP) {
      step(state, STEP);
      acc -= STEP;
    }
    drawWorld(ctx, state);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
