// Starlight Survey — the survey ship: thrust-and-drift flight. The ship keeps its
// velocity (that is the drift), thrust spends fuel, and a short trail of engine motes
// is left behind so a screenshot can see the ship move.

import { SHIP, VIEW } from './config.js';

export function createShip(x, y) {
  return { x, y, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false, boosting: false, trail: [] };
}

/**
 * Fly the ship for `dt` seconds. `drive` is {x, y, boost} with x/y in -1..1.
 * Fuel is spent here and reported through `tanks.fuel`; the ship cannot thrust on an
 * empty tank. Returns nothing; read ship.thrusting for the flame.
 */
export function stepShip(ship, drive, dt, tanks) {
  const wantX = drive.x;
  const wantY = drive.y;
  const hasDrive = wantX !== 0 || wantY !== 0;
  ship.boosting = hasDrive && drive.boost && tanks.fuel > 0;
  ship.thrusting = hasDrive && tanks.fuel > 0;
  if (ship.thrusting) {
    const power = SHIP.accel * (ship.boosting ? SHIP.boostMultiplier : 1);
    const len = Math.hypot(wantX, wantY) || 1;
    ship.vx += (wantX / len) * power * dt;
    ship.vy += (wantY / len) * power * dt;
    tanks.fuel = Math.max(0, tanks.fuel - (ship.boosting ? SHIP.boostBurnRate : SHIP.burnRate) * dt);
    ship.angle = Math.atan2(wantY, wantX);
    spawnTrail(ship);
  } else if (Math.hypot(ship.vx, ship.vy) > 4) {
    ship.angle = Math.atan2(ship.vy, ship.vx);
  }
  const keep = Math.exp(-SHIP.damping * dt);
  ship.vx *= keep;
  ship.vy *= keep;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  const m = SHIP.radius + 4;
  ship.x = Math.min(VIEW.spaceWidth - m, Math.max(m, ship.x));
  ship.y = Math.min(VIEW.height - m, Math.max(m, ship.y));
  for (const mote of ship.trail) {
    mote.life -= dt;
    mote.x += mote.vx * dt;
    mote.y += mote.vy * dt;
  }
  ship.trail = ship.trail.filter((mote) => mote.life > 0);
}

function spawnTrail(ship) {
  const back = ship.angle + Math.PI;
  for (let i = 0; i < 2; i += 1) {
    ship.trail.push({
      x: ship.x + Math.cos(back) * 12,
      y: ship.y + Math.sin(back) * 12,
      vx: Math.cos(back) * 40 + (Math.random() - 0.5) * 14,
      vy: Math.sin(back) * 40 + (Math.random() - 0.5) * 14,
      life: SHIP.trailLife,
      maxLife: SHIP.trailLife,
    });
  }
  if (ship.trail.length > 130) ship.trail.splice(0, ship.trail.length - 130);
}
