// Starlight Survey — rendering: everything the player sees, drawn from the game state
// each frame. The star map fills the left of the canvas; the right panel carries the
// resource figures, the nav target and the discovery log the whole game is judged by.

import { MISSION, TIER, VIEW } from './config.js';

const INK = '#dfeaff';
const FAINT = '#8fa3c8';
const ACCENT = '#7fe7ff';
const GOLD = '#ffd76a';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawWorld(ctx, state) {
  drawBackdrop(ctx, state);
  drawNavLine(ctx, state);
  drawStation(ctx, state);
  for (const sys of state.sector.systems) drawSystem(ctx, state, sys);
  drawShip(ctx, state);
  if (state.scan) drawScan(ctx, state);
  drawPanel(ctx, state);
  if (state.banner) drawBanner(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state);
  if (state.screen === 'end') drawEnd(ctx, state);
  if (state.help) drawHelp(ctx, state);
}

function drawBackdrop(ctx, state) {
  const { sector, elapsed } = state;
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, '#060a1c');
  g.addColorStop(0.55, '#081026');
  g.addColorStop(1, '#04060f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.spaceWidth, VIEW.height);
  for (const neb of sector.nebulae) {
    const rg = ctx.createRadialGradient(neb.x, neb.y, 0, neb.x, neb.y, neb.r);
    rg.addColorStop(0, `rgba(${neb.hue}, ${neb.a})`);
    rg.addColorStop(1, `rgba(${neb.hue}, 0)`);
    ctx.fillStyle = rg;
    ctx.fillRect(neb.x - neb.r, neb.y - neb.r, neb.r * 2, neb.r * 2);
  }
  ctx.fillStyle = '#ffffff';
  for (const star of sector.stars) {
    ctx.globalAlpha = star.tw * (0.65 + 0.35 * Math.sin(elapsed * 1.7 + star.x));
    ctx.fillRect(star.x, star.y, star.r, star.r);
  }
  ctx.globalAlpha = 1;
}

function drawStation(ctx, state) {
  const st = state.sector.station;
  const docked = state.docked;
  ctx.save();
  ctx.translate(st.x, st.y);
  ctx.strokeStyle = docked ? GOLD : ACCENT;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2 + state.elapsed * 0.25;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 17, Math.sin(a) * 17);
    ctx.lineTo(Math.cos(a) * 24, Math.sin(a) * 24);
    ctx.stroke();
  }
  ctx.fillStyle = docked ? GOLD : ACCENT;
  ctx.beginPath();
  ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = FAINT;
  ctx.fillText('KESTREL STATION', st.x, st.y + 40);
  ctx.font = '10px system-ui, sans-serif';
  ctx.fillText(docked ? 'docked — refuelling' : 'dock to refuel', st.x, st.y + 53);
}

function drawSystem(ctx, state, sys) {
  // Orbits first, so planets sit on their rings.
  ctx.strokeStyle = 'rgba(140, 170, 255, 0.14)';
  ctx.lineWidth = 1;
  for (const planet of sys.planets) {
    ctx.beginPath();
    ctx.ellipse(sys.x, sys.y, planet.orbitR, planet.orbitR * 0.82, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  const glow = ctx.createRadialGradient(sys.x, sys.y, 0, sys.x, sys.y, 30);
  glow.addColorStop(0, sys.star.glow + '0.55)');
  glow.addColorStop(1, sys.star.glow + '0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sys.x - 30, sys.y - 30, 60, 60);
  ctx.fillStyle = sys.star.core;
  ctx.beginPath();
  ctx.arc(sys.x, sys.y, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(200, 218, 255, 0.85)';
  ctx.fillText(sys.name.toUpperCase(), sys.x, sys.y - 34);
  for (const planet of sys.planets) drawPlanet(ctx, state, planet);
}

function drawPlanet(ctx, state, planet) {
  const { x, y, size } = planet;
  ctx.save();
  ctx.translate(x, y);
  if (planet.ring) {
    ctx.strokeStyle = 'rgba(210, 225, 255, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 1.7, size * 0.55, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  const d = planet.decor;
  if (planet.kind === 'gas') {
    const hues = ['#d9a05b', '#b4763b', '#e8c07a'];
    ctx.fillStyle = hues[Math.floor(d[0] * 3)];
    ctx.beginPath(); ctx.arc(0, 0, size, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 0, size, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = hues[(Math.floor(d[0] * 3) + 1) % 3];
    ctx.fillRect(-size, -size * 0.45, size * 2, size * 0.34);
    ctx.fillRect(-size, size * 0.18, size * 2, size * 0.26);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(-size, -size * 0.08, size * 2, size * 0.1);
    ctx.restore();
  } else if (planet.kind === 'ice') {
    ctx.fillStyle = '#cfeaff';
    ctx.beginPath(); ctx.arc(0, 0, size, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9fd0f5';
    ctx.beginPath(); ctx.arc(-size * d[1] * 0.5, size * 0.3, size * 0.45, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-size * 0.4, -size * 0.5, 2, 2);
    ctx.fillRect(size * 0.3, size * 0.1, 2, 2);
    ctx.fillRect(size * 0.05, -size * 0.2, 1.6, 1.6);
  } else if (planet.kind === 'lava') {
    ctx.fillStyle = '#2b2320';
    ctx.beginPath(); ctx.arc(0, 0, size, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ff7a2a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-size * 0.7, -size * d[1]);
    ctx.lineTo(-size * 0.1, size * 0.1);
    ctx.lineTo(size * 0.5, -size * d[2] * 0.4);
    ctx.moveTo(-size * 0.4, size * 0.7);
    ctx.lineTo(size * 0.2, size * 0.3);
    ctx.stroke();
    ctx.fillStyle = '#ffb03a';
    ctx.beginPath(); ctx.arc(size * d[3] * 0.5, size * 0.45, 1.8, 0, Math.PI * 2); ctx.fill();
  } else if (planet.kind === 'ocean') {
    ctx.fillStyle = '#2a6fd4';
    ctx.beginPath(); ctx.arc(0, 0, size, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(-size * 0.2, -size * 0.25, size * 0.5, 0.4, 2.2); ctx.stroke();
    ctx.beginPath(); ctx.arc(size * 0.25, size * 0.3, size * 0.42, 3.4, 5.1); ctx.stroke();
    ctx.fillStyle = '#57b06a';
    ctx.beginPath(); ctx.arc(size * 0.35, -size * 0.4, size * 0.22, 0, Math.PI * 2); ctx.fill();
  } else if (planet.kind === 'crystal') {
    ctx.fillStyle = '#7a5fd0';
    ctx.beginPath();
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2 + d[0];
      const r = size * (0.75 + d[i % 6] * 0.35);
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(230, 220, 255, 0.7)';
    ctx.lineWidth = 1;
    ctx.stroke();
  } else { // rock
    ctx.fillStyle = '#9a8d7d';
    ctx.beginPath(); ctx.arc(0, 0, size, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(70, 60, 48, 0.65)';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc((d[i * 2] - 0.5) * size * 1.1, (d[i * 2 + 1] - 0.5) * size * 1.1, size * (0.16 + d[i] * 0.14), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Survey marks: a ring on the nav target, a check on a scanned world, a hint glyph
  // on a world whose signature a beacon revealed.
  if (state.target === planet) {
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(x, y, size + 8 + Math.sin(state.elapsed * 4) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  if (planet.scanned) {
    ctx.fillStyle = TIER[planet.discovery.tier].color;
    ctx.fillText('◆', x, y - size - 7);
  } else if (planet.hinted) {
    ctx.fillStyle = TIER[planet.discovery.tier].color;
    ctx.fillText('?', x, y - size - 7);
  }
  ctx.font = '10px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(190, 205, 240, 0.75)';
  ctx.fillText(planet.name, x, y + size + 13);
}

function drawNavLine(ctx, state) {
  const target = state.target;
  if (!target || state.screen !== 'play') return;
  ctx.strokeStyle = 'rgba(255, 215, 106, 0.4)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.moveTo(state.ship.x, state.ship.y);
  ctx.lineTo(target.x, target.y);
  ctx.stroke();
  ctx.setLineDash([]);
  const midX = (state.ship.x + target.x) / 2;
  const midY = (state.ship.y + target.y) / 2;
  const dist = Math.round(Math.hypot(target.x - state.ship.x, target.y - state.ship.y));
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.fillText(`${dist} km`, midX, midY - 6);
}

function drawShip(ctx, state) {
  const ship = state.ship;
  for (const mote of ship.trail) {
    ctx.globalAlpha = Math.max(0, (mote.life / mote.maxLife)) * 0.55;
    ctx.fillStyle = '#ffb03a';
    ctx.beginPath();
    ctx.arc(mote.x, mote.y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flame = 13 + Math.sin(state.elapsed * 42) * 3.5;
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath();
    ctx.moveTo(-11, -4.5);
    ctx.lineTo(-11 - flame, 0);
    ctx.lineTo(-11, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.moveTo(-11, -2.4);
    ctx.lineTo(-11 - flame * 0.55, 0);
    ctx.lineTo(-11, 2.4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e8eefc';
  ctx.beginPath();
  ctx.moveTo(15, 0);
  ctx.lineTo(-7, -7.5);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-10, 0);
  ctx.lineTo(-12, 11);
  ctx.lineTo(-7, 7.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3f8cff';
  ctx.beginPath();
  ctx.arc(4, 0, 3.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawScan(ctx, state) {
  const planet = state.scan.planet;
  const p = state.scan.progress;
  ctx.strokeStyle = 'rgba(127, 231, 255, 0.25)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(planet.x, planet.y, planet.size + 13, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = ACCENT;
  ctx.beginPath();
  ctx.arc(planet.x, planet.y, planet.size + 13, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2);
  ctx.stroke();
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = ACCENT;
  ctx.fillText(`SCANNING ${Math.floor(p * 100)}%`, planet.x, planet.y - planet.size - 24);
}

function drawBanner(ctx, state) {
  const b = state.banner;
  const w = 520;
  const x = (VIEW.spaceWidth - w) / 2;
  const y = 22;
  ctx.fillStyle = 'rgba(8, 14, 34, 0.88)';
  roundRect(ctx, x, y, w, 64, 10);
  ctx.fill();
  ctx.strokeStyle = b.color;
  ctx.lineWidth = 1.4;
  roundRect(ctx, x, y, w, 64, 10);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = b.color;
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText(b.title, VIEW.spaceWidth / 2, y + 26);
  ctx.fillStyle = INK;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(b.sub, VIEW.spaceWidth / 2, y + 47);
}

function bar(ctx, x, y, w, frac, color) {
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  roundRect(ctx, x, y, w, 10, 5);
  ctx.fill();
  ctx.fillStyle = color;
  roundRect(ctx, x, y, Math.max(6, w * Math.min(1, frac)), 10, 5);
  ctx.fill();
}

function drawPanel(ctx, state) {
  const x = VIEW.panelX;
  ctx.fillStyle = '#0a1122';
  ctx.fillRect(x, 0, VIEW.panelWidth, VIEW.height);
  ctx.fillStyle = 'rgba(127, 231, 255, 0.25)';
  ctx.fillRect(x, 0, 1.5, VIEW.height);
  const px = x + 22;
  const pw = VIEW.panelWidth - 44;
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = '800 21px system-ui, sans-serif';
  ctx.fillText('STARLIGHT SURVEY', px, 38);
  ctx.fillStyle = FAINT;
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('Kestrel deep-range charter · one ship, one clock', px, 57);

  // Resources — the figures the mission turns on.
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillStyle = state.fuel < 22 ? '#ff8a7a' : ACCENT;
  ctx.fillText(`FUEL  ${Math.round(state.fuel)} / ${MISSION.fuelMax}`, px, 88);
  bar(ctx, px, 96, pw, state.fuel / MISSION.fuelMax, state.fuel < 22 ? '#ff8a7a' : '#57c8ff');
  const mm = String(Math.floor(Math.max(0, state.timeLeft) / 60));
  const ss = String(Math.floor(Math.max(0, state.timeLeft) % 60)).padStart(2, '0');
  ctx.fillStyle = state.timeLeft < 45 ? '#ff8a7a' : ACCENT;
  ctx.fillText(`MISSION CLOCK  ${mm}:${ss}`, px, 128);
  bar(ctx, px, 136, pw, state.timeLeft / MISSION.timeStart, '#ffd76a');
  ctx.fillStyle = INK;
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText(`◈ ${state.data}`, px, 176);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = FAINT;
  ctx.fillText('survey data banked', px + 118, 176);
  ctx.font = '600 12.5px system-ui, sans-serif';
  ctx.fillStyle = INK;
  ctx.fillText(`Worlds surveyed  ${state.scannedCount} / ${state.sector.totalPlanets}`, px, 202);
  ctx.fillText(`Crown Jewels  ${'◆'.repeat(state.crowns)}${'◇'.repeat(3 - state.crowns)}`, px, 222);

  // Nav target.
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  roundRect(ctx, px, 240, pw, 74, 8);
  ctx.fill();
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.fillStyle = GOLD;
  ctx.fillText('NAV TARGET', px + 12, 260);
  ctx.font = '600 13.5px system-ui, sans-serif';
  ctx.fillStyle = INK;
  if (state.target) {
    const t = state.target;
    const dist = Math.round(Math.hypot(t.x - state.ship.x, t.y - state.ship.y));
    ctx.fillText(`${t.name} — ${dist} km`, px + 12, 282);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = FAINT;
    const sig = t.scanned ? 'surveyed — nothing left to find' : t.hinted ? `signature reads ${TIER[t.discovery.tier].label}` : 'signature unknown — fly in and scan';
    ctx.fillText(sig, px + 12, 300);
  } else {
    ctx.fillText('none — click any world', px + 12, 282);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = FAINT;
    ctx.fillText('the far systems hide the Crown Jewels', px + 12, 300);
  }

  // The discovery log.
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.fillStyle = ACCENT;
  ctx.fillText('DISCOVERY LOG', px, 344);
  ctx.strokeStyle = 'rgba(127,231,255,0.25)';
  ctx.beginPath();
  ctx.moveTo(px, 352);
  ctx.lineTo(px + pw, 352);
  ctx.stroke();
  const entries = state.log.slice(-9);
  ctx.font = '12px system-ui, sans-serif';
  if (entries.length === 0) {
    ctx.fillStyle = FAINT;
    ctx.fillText('Nothing yet. The sector is unwritten.', px, 376);
  }
  entries.forEach((entry, i) => {
    const y = 376 + i * 27;
    ctx.fillStyle = TIER[entry.tier].color;
    ctx.fillText('◆', px, y);
    ctx.fillStyle = INK;
    ctx.fillText(entry.name, px + 18, y);
    ctx.fillStyle = FAINT;
    ctx.textAlign = 'right';
    ctx.fillText(`+${entry.data} ◈`, px + pw, y);
    ctx.textAlign = 'left';
    ctx.font = '10px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(143, 163, 200, 0.8)';
    ctx.fillText(entry.place, px + 18, y + 12);
    ctx.font = '12px system-ui, sans-serif';
  });

  ctx.font = '10.5px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(143, 163, 200, 0.85)';
  ctx.fillText('WASD / arrows — fly · SHIFT — boost', px, 664);
  ctx.fillText('E / SPACE — scan · click — set nav target', px, 680);
  ctx.fillText('H — help · M — sound · dock at Kestrel to refuel', px, 696);
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(3, 6, 16, 0.55)';
  ctx.fillRect(0, 0, VIEW.spaceWidth, VIEW.height);
  const cx = VIEW.spaceWidth / 2;
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '800 54px system-ui, sans-serif';
  ctx.fillText('STARLIGHT SURVEY', cx, 218);
  ctx.fillStyle = INK;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Chart a seeded sector of thirteen systems before the clock runs out.', cx, 256);
  ctx.fillText('Burn fuel to reach the far worlds — the Crown Jewels wait there —', cx, 280);
  ctx.fillText('and dock at Kestrel Station to buy your tank back with survey data.', cx, 304);
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillStyle = ACCENT;
  ctx.fillText('WASD / ARROWS fly · SHIFT boost · E scan · CLICK sets your nav target', cx, 348);
  ctx.fillStyle = GOLD;
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', cx, 404);
  ctx.fillStyle = FAINT;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(`seed ${state.seedLabel} · every world hides one discovery · three are legendary`, cx, 438);
}

function drawEnd(ctx, state) {
  ctx.fillStyle = 'rgba(3, 6, 16, 0.62)';
  ctx.fillRect(0, 0, VIEW.spaceWidth, VIEW.height);
  const w = 480;
  const h = 356;
  const x = (VIEW.spaceWidth - w) / 2;
  const y = (VIEW.height - h) / 2;
  ctx.fillStyle = 'rgba(9, 15, 34, 0.95)';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 14);
  ctx.stroke();
  const cx = VIEW.spaceWidth / 2;
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '800 27px system-ui, sans-serif';
  ctx.fillText(state.crowns >= 3 ? 'SURVEY COMPLETE' : 'MISSION ENDED', cx, y + 52);
  ctx.fillStyle = FAINT;
  ctx.font = '12.5px system-ui, sans-serif';
  ctx.fillText(state.endReason, cx, y + 76);
  const rows = [
    ['Survey data banked', `◈ ${state.data}`],
    ['Worlds surveyed', `${state.scannedCount} of ${state.sector.totalPlanets}`],
    ['Crown Jewels', `${state.crowns} of 3${state.crowns >= 3 ? '  (+250 ◈ set bonus)' : ''}`],
    ['Charter rank', state.rank],
    ['Best flight', `◈ ${state.best}`],
  ];
  ctx.font = '600 15px system-ui, sans-serif';
  rows.forEach((row, i) => {
    const ry = y + 122 + i * 34;
    ctx.textAlign = 'left';
    ctx.fillStyle = FAINT;
    ctx.fillText(row[0], x + 44, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = INK;
    ctx.fillText(row[1], x + w - 44, ry);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = ACCENT;
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText('Press R to fly the sector again', cx, y + h - 30);
}

function drawHelp(ctx, state) {
  ctx.fillStyle = 'rgba(3, 6, 16, 0.72)';
  ctx.fillRect(0, 0, VIEW.spaceWidth, VIEW.height);
  const lines = [
    'THE CHARTER',
    '',
    'Survey as many worlds as you can before the mission clock ends.',
    'Fly into a world\'s ring and hold E (or SPACE) to scan it.',
    'Scans bank survey data ◈ and fill the discovery log.',
    'Thrust burns fuel. An empty tank means drifting — plan the trip home.',
    'Dock at Kestrel Station (bottom left) to trade data for fuel.',
    'The three farthest systems hide the Crown Jewels: find all three',
    'for the set bonus and the Survey Complete commendation.',
    'Some finds help at once: fuel caches, time crystals, and beacons',
    'that reveal the signature of every world in their system.',
    '',
    'WASD / arrows fly · SHIFT boost · E / SPACE scan · H closes this',
  ];
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  lines.forEach((line, i) => {
    ctx.font = i === 0 ? '800 20px system-ui, sans-serif' : '13.5px system-ui, sans-serif';
    ctx.fillStyle = i === 0 ? GOLD : INK;
    ctx.fillText(line, VIEW.spaceWidth / 2, 168 + i * 27);
  });
}
