// Gobble Run — tuning and stage definitions.
// One place for every number the game balances on, so a tweak never
// means hunting through the physics, the spawner and the renderer.

export const VIEW_W = 960;
export const VIEW_H = 540;
export const GROUND_Y = 452;

export const PLAYER_X = 190; // the turkey's home on screen; the world scrolls past it

export const PHYSICS = {
  gravity: 2600,
  jumpVelocity: -820,
  flapVelocity: -640, // second jump while airborne: a wing flap, weaker than the jump
  maxFall: 1100,
  baseSpeed: 265, // px per second at the start of a run
  speedPerMetre: 0.16, // the run gets faster as the turkey gets further
  maxSpeed: 520,
  dashSpeed: 700, // holding the dash key, briefly
  dashTime: 0.45,
  dashCooldown: 1.6,
  slideTime: 0.55,
  invulnerableTime: 1.6,
};

export const RUN = {
  totalDistance: 1000, // metres to the Freedom Field gate: reach it and the turkey is free
  startLives: 3,
  cornScore: 100,
  featherScore: 250,
  stageBonus: 500,
  hidePushback: 150, // px the farmer loses when the turkey hides in a haystack
  featherPushback: 110, // px the farmer loses when the turkey grabs a golden feather
  hitPushback: -70, // px the farmer GAINS when the turkey is hit (negative = closer)
  farmerStartGap: 230, // px behind the turkey when the run begins
  farmerCatchGap: 26, // gap at or below this means the farmer has the turkey
  farmerMaxGap: 420, // the farmer never falls further behind than this
  farmerBaseGain: 26, // px/s the farmer closes in when the turkey dawdles
  farmerBaseLoss: 10, // px/s the farmer falls back while the turkey runs clean
};

// The escape crosses three places, each harder than the last.
export const STAGES = [
  {
    id: 'farmyard',
    name: 'THE FARMYARD',
    from: 0,
    to: 300,
    skyTop: '#ffd98a',
    skyBottom: '#fff3cf',
    sun: '#ffdf6b',
    hillFar: '#c9a35a',
    hillNear: '#a9803e',
    ground: '#b5772f',
    groundTop: '#d99a45',
    accent: '#7a4a1f',
    hazards: ['pumpkin'],
    spawnGap: [520, 820],
    knifeEvery: null, // no falling knives out in the open yard
    netEvery: null, // the farmer keeps his nets pocketed until the barn
  },
  {
    id: 'barn',
    name: 'THE BARN',
    from: 300,
    to: 650,
    skyTop: '#e8873f',
    skyBottom: '#f7c489',
    sun: '#ff9e4d',
    hillFar: '#8a5a34',
    hillNear: '#6b4426',
    ground: '#7d4f24',
    groundTop: '#a06a33',
    accent: '#4a2c14',
    hazards: ['pumpkin', 'knife'],
    spawnGap: [470, 760],
    knifeEvery: 2.6, // seconds between falling carving knives
    netEvery: 6.5, // the farmer starts throwing his net
  },
  {
    id: 'kitchen',
    name: 'THE KITCHEN',
    from: 650,
    to: 1000,
    skyTop: '#5a3a52',
    skyBottom: '#c96f4a',
    sun: '#ffb347',
    hillFar: '#4a2c40',
    hillNear: '#38222f',
    ground: '#5c3325',
    groundTop: '#7d4a32',
    accent: '#2c1a14',
    hazards: ['pumpkin', 'knife', 'oven'],
    spawnGap: [430, 700],
    knifeEvery: 1.9,
    netEvery: 4.8,
  },
];

export function stageFor(distance) {
  for (const s of STAGES) if (distance < s.to) return s;
  return STAGES[STAGES.length - 1];
}

// Colours shared by the turkey, the farmer and the HUD.
export const PALETTE = {
  turkeyBody: '#8a5a2b',
  turkeyDark: '#6b4420',
  turkeyLight: '#b5772f',
  turkeyHead: '#e8b48a',
  wattle: '#d9382b',
  beak: '#f2a541',
  feather: '#7a4a1f',
  featherTip: '#e8a33d',
  farmerShirt: '#3f6fb5',
  farmerOveralls: '#2e4a7a',
  farmerSkin: '#e8b48a',
  farmerHat: '#c9a227',
  hudPanel: 'rgba(43, 26, 12, 0.72)',
  hudText: '#ffe9b8',
  danger: '#ff4d3d',
  gold: '#ffc93d',
};
