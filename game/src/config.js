// Starlight Survey — shared constants: the stage, the ship and the mission clock.
// Everything the other files need to agree on lives here and nowhere else.

export const VIEW = {
  width: 1280,
  height: 720,
  spaceWidth: 928, // the star map; the panel takes the rest
  panelX: 928,
  panelWidth: 352,
};

export const SEED_DEFAULT = 1407;

export const SHIP = {
  radius: 10,
  accel: 165, // px per second^2 under thrust
  boostMultiplier: 1.9,
  maxSpeed: 285,
  damping: 0.55, // velocity kept per second is exp(-damping * dt)
  burnRate: 2.3, // fuel per second of thrust
  boostBurnRate: 5.6,
  trailLife: 0.55, // seconds a thrust mote lives
};

export const MISSION = {
  fuelMax: 100,
  fuelStart: 100,
  timeStart: 300, // seconds on the mission clock
  scanRange: 74, // px from a planet's centre to hold a scan
  scanSeconds: 1.6,
  dockRange: 52, // px from the station to dock
  refuelRate: 16, // fuel per second while docked
  refuelCost: 3, // fuel bought per 1 survey data
  crownBonus: 250, // data for completing the crown set
};

export const TIER = {
  common: { label: 'COMMON', color: '#8fd8ff' },
  rare: { label: 'RARE', color: '#c39bff' },
  legendary: { label: 'LEGENDARY', color: '#ffd76a' },
};

export const RANK_LADDER = [
  { min: 900, title: 'Admiral of the Survey' },
  { min: 650, title: 'Sector Cartographer' },
  { min: 450, title: 'Deep-Space Surveyor' },
  { min: 280, title: 'Licensed Pathfinder' },
  { min: 120, title: 'Junior Starhand' },
  { min: 0, title: 'Dockyard Rookie' },
];
