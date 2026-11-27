// world.js: the simulation. One job: own the world state and step it forward —
// the turkey, the corn, the hiding spots, the gate, the score, the lives and the
// stage flow. Farmer brains live in farmer.js, oven and knife danger in dangers.js,
// drawing in render.js. Nothing here touches the DOM or the clock: every step takes
// a fixed dt, so the same seed always plays the same game.
import {
  VIEW, PLAYER, LIVES_START, CORN_SCORE, STAGE_CLEAR_SCORE, ESCAPE_BONUS,
  STAGES, FARMER, OVEN, STEP,
} from './config.js';
import { mulberry32, range } from './random.js';
import { createFarmer, updateFarmer } from './farmer.js';
import { createDangers, updateDangers, turkeyInOven, knifeHit } from './dangers.js';

const PLAY_TOP = VIEW.hudHeight + 10;
const PLAY_BOTTOM = VIEW.height - 10;
const PLAY_LEFT = 10;
const PLAY_RIGHT = VIEW.width - 10;

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value));
}

export function createWorld(seed) {
  const world = {
    seed,
    rng: mulberry32(seed),
    screen: 'title',
    stageIndex: 0,
    stage: STAGES[0],
    turkey: null,
    farmers: [],
    knives: [],
    ovens: [],
    corn: [],
    hides: [],
    gate: null,
    score: 0,
    cornGot: 0,
    distance: 0,
    lives: LIVES_START,
    time: 0,
    best: 0,
    newBest: false,
    banner: null,
    over: null,
    events: [],
    shakeT: 0,
    titleT: 0,
  };
  loadStage(world, 0);
  return world;
}

function scatter(rng, count, place, avoid, minGap) {
  const placed = [];
  let tries = 0;
  while (placed.length < count && tries < 400) {
    tries += 1;
    const x = range(rng, PLAY_LEFT + 90, PLAY_RIGHT - 90);
    const y = range(rng, PLAY_TOP + 60, PLAY_BOTTOM - 60);
    if (avoid.some((a) => dist(x, y, a.x, a.y) < a.r)) continue;
    if (placed.some((p) => dist(x, y, p.x, p.y) < minGap)) continue;
    const spot = { x, y };
    placed.push(spot);
    place(spot);
  }
  return placed;
}

export function loadStage(world, index) {
  const stage = STAGES[index];
  const rng = world.rng;
  world.stageIndex = index;
  world.stage = stage;
  world.turkey = {
    x: 90, y: VIEW.height / 2, vx: 0, vy: 0, face: 0,
    dashT: 0, dashCd: 0, invulnT: 0, hidden: false, heat: 0, flapT: 0, moving: false,
  };
  world.gate = { x: VIEW.width - 66, y: VIEW.height / 2 - 70, w: 56, h: 140 };
  const avoid = [
    { x: world.turkey.x, y: world.turkey.y, r: 170 },
    { x: world.gate.x + 28, y: world.gate.y + 70, r: 150 },
  ];
  const dangers = createDangers(index, rng);
  world.knives = dangers.knives;
  world.ovens = dangers.ovens;
  for (const oven of world.ovens) {
    avoid.push({ x: oven.x + oven.w / 2, y: oven.y + oven.h / 2, r: Math.max(oven.w, oven.h) });
  }
  world.corn = [];
  scatter(rng, stage.corn, (spot) => {
    world.corn.push({ x: spot.x, y: spot.y, taken: false });
  }, avoid, 90);
  world.hides = [];
  const hideKinds = ['hay', 'bush', 'crate', 'hay', 'bush'];
  scatter(rng, stage.hides, (spot) => {
    world.hides.push({ x: spot.x, y: spot.y, r: 48, kind: hideKinds[world.hides.length % hideKinds.length] });
  }, avoid, 190);
  // Farmer patrol loop: four waypoints around the middle, jittered by the seeded stream.
  const wps = [
    { x: VIEW.width * 0.36, y: VIEW.height * 0.32 },
    { x: VIEW.width * 0.64, y: VIEW.height * 0.28 },
    { x: VIEW.width * 0.62, y: VIEW.height * 0.68 },
    { x: VIEW.width * 0.34, y: VIEW.height * 0.64 },
  ].map((p) => ({ x: p.x + range(rng, -60, 60), y: p.y + range(rng, -50, 50) }));
  world.farmers = [];
  for (let i = 0; i < stage.farmers; i += 1) {
    const start = wps[(i * 2) % wps.length];
    world.farmers.push(createFarmer(start.x, start.y, wps, index, i));
  }
  world.banner = null;
}

export function resetToTitle(world) {
  const best = world.best;
  const seed = world.seed;
  const fresh = createWorld(seed);
  fresh.best = best;
  Object.assign(world, fresh);
  world.screen = 'title';
}

// Begin a fresh run from the title screen: same seed, same best, everything else new.
export function startRun(world) {
  const best = world.best;
  const seed = world.seed;
  const fresh = createWorld(seed);
  fresh.best = best;
  Object.assign(world, fresh);
  world.screen = 'play';
  world.events.push('gobble');
}

// A deep copy of the world for the autopilot's lookahead: plain data only, with a
// fresh seeded RNG derived from the real one, so a lookahead that crosses a stage
// boundary can scatter its own stage without ever touching the real run's stream.
export function cloneWorld(world) {
  const clone = {
    ...world,
    rng: mulberry32((world.seed * 100003 + world.stageIndex * 101 + Math.floor(world.time * 60)) >>> 0),
    turkey: { ...world.turkey },
    farmers: world.farmers.map((f) => ({ ...f, waypoints: f.waypoints, lastSeen: { ...f.lastSeen } })),
    knives: world.knives.map((k) => ({ ...k })),
    ovens: world.ovens.map((o) => ({ ...o })),
    corn: world.corn.map((c) => ({ ...c })),
    hides: world.hides.map((h) => ({ ...h })),
    gate: { ...world.gate },
    events: [],
    banner: world.banner ? { ...world.banner } : null,
    over: world.over ? { ...world.over } : null,
  };
  return clone;
}

function loseLife(world, cause) {
  const t = world.turkey;
  if (t.invulnT > 0 || world.screen !== 'play') return;
  world.lives -= 1;
  t.invulnT = 1.5;
  t.heat = 0;
  world.shakeT = 0.3;
  world.events.push('hit');
  // Knock the turkey away from what hurt it, so one hit never chains into two.
  if (cause === 'oven') {
    const oven = turkeyInOven(world);
    if (oven) {
      const cx = oven.x + oven.w / 2;
      const cy = oven.y + oven.h / 2;
      const d = Math.max(1, dist(t.x, t.y, cx, cy));
      t.x = clamp(t.x + ((t.x - cx) / d) * 90, PLAY_LEFT + 30, PLAY_RIGHT - 30);
      t.y = clamp(t.y + ((t.y - cy) / d) * 90, PLAY_TOP + 30, PLAY_BOTTOM - 30);
    }
  } else if (cause && cause.x !== undefined) {
    const d = Math.max(1, dist(t.x, t.y, cause.x, cause.y));
    t.x = clamp(t.x + ((t.x - cause.x) / d) * 80, PLAY_LEFT + 30, PLAY_RIGHT - 30);
    t.y = clamp(t.y + ((t.y - cause.y) / d) * 80, PLAY_TOP + 30, PLAY_BOTTOM - 30);
    // The farmer who caught you loses the scent for a moment: he drops back to
    // SEARCH at the spot where you were, so one hit never chains into two.
    if (cause.state) {
      cause.state = 'SEARCH';
      cause.stateT = 0;
      cause.searchT = 0;
      cause.lastSeen = { x: t.x, y: t.y };
    }
  }
  if (world.lives <= 0) {
    endRun(world, false);
  }
}

function endRun(world, escaped) {
  const score = world.score + (escaped ? ESCAPE_BONUS : 0);
  world.score = score;
  world.newBest = score > world.best;
  if (world.newBest) world.best = score;
  world.over = {
    escaped,
    score,
    distance: Math.round(world.distance / 40),
    corn: world.cornGot,
    time: world.time,
    best: world.best,
    newBest: world.newBest,
    stage: world.stageIndex + 1,
  };
  world.screen = 'over';
  world.events.push(escaped ? 'escape' : 'caught');
}

export function stageClear(world) {
  world.score += STAGE_CLEAR_SCORE;
  world.events.push('stage');
  if (world.stageIndex >= STAGES.length - 1) {
    endRun(world, true);
    return;
  }
  world.banner = { text: `STAGE CLEAR — ${world.stage.name} DONE!`, t: 1.6 };
  loadStage(world, world.stageIndex + 1);
}

// One fixed step of the game. Input is {x, y, dash} already normalised.
export function step(world, dt, input) {
  if (world.screen !== 'play') {
    world.titleT += dt;
    return;
  }
  const t = world.turkey;
  world.time += dt;
  if (world.banner) {
    world.banner.t -= dt;
    if (world.banner.t <= 0) world.banner = null;
  }
  if (world.shakeT > 0) world.shakeT -= dt;
  if (t.invulnT > 0) t.invulnT -= dt;
  if (t.dashCd > 0) t.dashCd -= dt;
  if (t.flapT > 0) t.flapT -= dt;

  // --- Turkey movement: dash is a short burst, faster than any farmer's chase.
  let speed = PLAYER.speed;
  if (input.dash && t.dashCd <= 0 && t.dashT <= 0 && (input.x !== 0 || input.y !== 0)) {
    t.dashT = PLAYER.dashTime;
    t.dashCd = PLAYER.dashCooldown;
    world.events.push('dash');
  }
  if (t.dashT > 0) {
    t.dashT -= dt;
    speed = PLAYER.dashSpeed;
  }
  const mx = input.x * speed * dt;
  const my = input.y * speed * dt;
  t.x = clamp(t.x + mx, PLAY_LEFT + PLAYER.radius, PLAY_RIGHT - PLAYER.radius);
  t.y = clamp(t.y + my, PLAY_TOP + PLAYER.radius, PLAY_BOTTOM - PLAYER.radius);
  t.moving = mx !== 0 || my !== 0;
  if (t.moving) {
    t.face = Math.atan2(my, mx);
    world.distance += Math.hypot(mx, my);
  }

  // --- Hiding: still and tucked inside a haystack, bush or crate, the farmer cannot see you.
  t.hidden = false;
  for (const hide of world.hides) {
    if (dist(t.x, t.y, hide.x, hide.y) < hide.r - 6) {
      t.hidden = true;
      break;
    }
  }

  // --- Oven heat: standing in a glowing zone builds heat; a full meter costs a life.
  const oven = turkeyInOven(world);
  if (oven) {
    t.heat += dt / OVEN.heatSeconds;
    if (t.heat >= 1) loseLife(world, 'oven');
  } else if (t.heat > 0) {
    t.heat = Math.max(0, t.heat - dt * 1.5);
  }
  if (world.screen !== 'play') return;

  // --- Farmers and knives.
  for (const farmer of world.farmers) updateFarmer(world, farmer, dt);
  updateDangers(world, dt);
  for (const farmer of world.farmers) {
    // A farmer catches you on contact — unless you are hidden and he is not
    // actively chasing: a patrolling or searching farmer walks straight past a
    // haystack without looking in it. That is what hiding is for.
    const canCatch = !t.hidden || farmer.state === 'SPOTTED' || farmer.state === 'CORNERED';
    if (canCatch && t.invulnT <= 0 && dist(t.x, t.y, farmer.x, farmer.y) < FARMER.catchRadius) {
      if (farmer.state === 'SPOTTED' || farmer.state === 'CORNERED') t.flapT = 0.5;
      loseLife(world, farmer);
      break;
    }
  }
  if (world.screen !== 'play') return;
  const knife = knifeHit(world);
  if (knife && t.invulnT <= 0) loseLife(world, knife);
  if (world.screen !== 'play') return;

  // --- Corn and the gate.
  for (const cob of world.corn) {
    if (!cob.taken && dist(t.x, t.y, cob.x, cob.y) < 36) {
      cob.taken = true;
      world.cornGot += 1;
      world.score += CORN_SCORE;
      world.events.push('corn');
    }
  }
  const g = world.gate;
  if (t.x + PLAYER.radius > g.x && t.x - PLAYER.radius < g.x + g.w
    && t.y + PLAYER.radius > g.y && t.y - PLAYER.radius < g.y + g.h) {
    stageClear(world);
  }
}

export { STEP };
