// Gobble & Gone — the great turkey escape.
// config.js: every number the game runs on. One place, one job: tuning lives here,
// so a balance change never has to touch the simulation or the drawing.
export const VIEW = { width: 1280, height: 800, hudHeight: 64 };

export const PALETTE = {
  cream: '#f7ead0',
  paper: '#fff6e0',
  ink: '#3a2415',
  brown: '#5b3a1e',
  darkBrown: '#2e1c0e',
  orange: '#e8701a',
  gold: '#f2b705',
  red: '#c0392b',
  green: '#4d7c3a',
  lightGreen: '#7fb069',
  blue: '#2f5d8a',
  steel: '#c8ccd2',
  steelDark: '#8a929c',
  ovenGlow: '#ff7a1a',
  hudBg: '#2e1c0e',
  hudText: '#ffe9b0',
};

export const PLAYER = {
  radius: 26,
  speed: 262,
  dashSpeed: 540,
  dashTime: 0.18,
  dashCooldown: 0.9,
};

export const LIVES_START = 3;
export const CORN_SCORE = 10;
export const STAGE_CLEAR_SCORE = 100;
export const ESCAPE_BONUS = 250;

// Farmer speeds grow per stage; chase is always a little slower than a dashing turkey.
export const FARMER = {
  patrol: [142, 152, 166, 182],
  chase: [228, 238, 250, 262],
  search: [172, 178, 186, 196],
  cornered: [272, 278, 286, 296],
  sightRange: 285,
  sightHalfAngle: 0.72, // radians either side of facing
  catchRadius: 36,
  spotMemorySeconds: 2.0,
  searchSeconds: 4.0,
  // CORNERED triggers when the turkey is pinned near a corner and the farmer closes in.
  cornerTurkeyEdge: 130,
  cornerFarmerRange: 230,
};

export const KNIFE = {
  patrolSpeed: [0, 0, 150, 185],
  hitRadius: 30,
  glintSeconds: 0.6,
};

export const OVEN = {
  heatSeconds: 1.2, // standing in a heat zone this long costs one life
  zonesPerStage: [0, 0, 0, 2],
};

// Four stages, farmyard to kitchen. The counts pitch on the title screen is built
// from these numbers, so it can never lie: 3 dangers, 4 stages, 5 hiding spots, 1 turkey.
export const STAGES = [
  {
    name: 'FARMYARD',
    sub: 'Stage 1 of 4 — the fence is open, the farmer is out',
    ground: 'farmyard',
    farmers: 1,
    knives: 0,
    corn: 6,
    hides: 5,
    gateLabel: 'EXIT GATE',
  },
  {
    name: 'BARN',
    sub: 'Stage 2 of 4 — hay bales, low light, faster boots',
    ground: 'barn',
    farmers: 1,
    knives: 0,
    corn: 7,
    hides: 5,
    gateLabel: 'BARN DOOR',
  },
  {
    name: 'GARDEN PATH',
    sub: 'Stage 3 of 4 — two farmers now, and a knife on patrol',
    ground: 'garden',
    farmers: 2,
    knives: 1,
    corn: 7,
    hides: 5,
    gateLabel: 'GARDEN GATE',
  },
  {
    name: 'KITCHEN',
    sub: 'Stage 4 of 4 — ovens hot, knives out, back door in sight',
    ground: 'kitchen',
    farmers: 1,
    knives: 2,
    corn: 8,
    hides: 5,
    gateLabel: 'BACK DOOR',
  },
];

export const COUNTS_PITCH = '3 DANGERS · 4 STAGES · 5 HIDING SPOTS · 1 TURKEY';

export const DANGERS_LEGEND = [
  { name: 'FARMER', line: 'Chases, searches, corners you' },
  { name: 'OVEN', line: 'Hot zones — get out fast' },
  { name: 'CARVING KNIFE', line: 'Patrols the kitchen, glints first' },
];

export const STEP = 1 / 60;
