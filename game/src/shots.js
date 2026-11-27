// shots.js: the screenshot scenes behind ?shot=start|play|kitchen|end, and the
// autopilot that plays them. Each scene plays the real rules forward from a fresh
// world for a fixed number of steps, steered by the same autopilot a player would
// use, so the frame is what a short game really looks like and the same seed always
// gives the same frame. The autopilot is also the playtest driver (?auto=1).
//
// The autopilot is a lookahead, not a steering vector: every tenth of a second it
// tries nine ways to move, plays each one forward in a cloned world, and picks the
// one that stays alive and makes progress. A greedy vector controller kept getting
// cornered by two farmers at once; the lookahead sees the corner coming and does
// not go there. Same seeded stream, same rules — it is the game playing itself.
import { VIEW, STEP } from './config.js';
import { startRun, step, loadStage, cloneWorld } from './world.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 20;
const END_LIMIT_SECONDS = 600;

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

const ACTIONS = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
  { x: Math.SQRT1_2, y: Math.SQRT1_2 },
  { x: -Math.SQRT1_2, y: Math.SQRT1_2 },
  { x: Math.SQRT1_2, y: -Math.SQRT1_2 },
  { x: -Math.SQRT1_2, y: -Math.SQRT1_2 },
];

// The autopilot's memory: one decision every tenth of a second, held between calls.
const autoCache = new WeakMap();

function gateDist(world) {
  const g = world.gate;
  return dist(world.turkey.x, world.turkey.y, g.x + g.w / 2, g.y + g.h / 2);
}

function nearestFarmerDist(world) {
  let best = Infinity;
  for (const farmer of world.farmers) {
    best = Math.min(best, dist(world.turkey.x, world.turkey.y, farmer.x, farmer.y));
  }
  return best;
}

// Score a lookahead clone: staying alive dwarfs everything, then the score the
// clone earned (corn and stage clears), then progress toward the gate, then
// keeping a safe distance. Hiding scores a little — it is a safe place to wait
// out a patrol — but never as much as moving toward the gate.
function scoreClone(world, clone) {
  let score = 0;
  if (clone.lives < world.lives) score -= 1000 * (world.lives - clone.lives);
  if (clone.screen === 'over' && clone.over && !clone.over.escaped) score -= 500;
  if (clone.over && clone.over.escaped) score += 500;
  score += (clone.score - world.score) * 1.0;
  // Progress toward the gate is the dominant term after survival — but a clone
  // that CLEARED the stage has a new gate far away, so measuring its distance
  // to that new gate would punish the very thing we want. A cleared stage is
  // the biggest progress there is and scores on its own; only same-stage
  // clones are measured by gate distance.
  if (clone.stageIndex > world.stageIndex) {
    score += 500;
  } else {
    score += (gateDist(world) - gateDist(clone)) * 1.5;
  }
  const d = nearestFarmerDist(clone);
  if (d < 120) score -= (120 - d) * 0.8;
  // A farmer closing in is worse than one standing still: penalise the clone
  // for letting the nearest farmer get nearer over the horizon, so the pilot
  // breaks contact instead of drifting along in front of a chaser.
  const d0 = nearestFarmerDist(world);
  if (clone.stageIndex === world.stageIndex && d < d0 - 20) score -= 30;
  if (clone.turkey.hidden) score += 2;
  score -= clone.turkey.heat * 50;
  // Loitering scores nothing while visible: standing still is only worth it
  // when hiding waits out a patrol, and the -1000 above already covers the
  // cases where waiting is what keeps you alive.
  if (dist(clone.turkey.x, clone.turkey.y, world.turkey.x, world.turkey.y) < 4 && !clone.turkey.hidden) score -= 5;
  return score;
}

function chooseAction(world, horizon) {
  const steps = Math.max(1, Math.floor(horizon / STEP));
  let bestAction = ACTIONS[0];
  let bestScore = -Infinity;
  for (const action of ACTIONS) {
    const clone = cloneWorld(world);
    for (let i = 0; i < steps; i += 1) {
      if (clone.screen !== 'play') break;
      step(clone, STEP, action);
    }
    const score = scoreClone(world, clone);
    if (score > bestScore) {
      bestScore = score;
      bestAction = action;
    }
  }
  return bestAction;
}

// The autopilot: a lookahead decision every 0.1s, held between calls. `careful`
// looks further ahead (the end scene's pilot plays scared); the play scene's
// pilot is bolder and faster.
export function autopilot(world, careful) {
  if (world.screen !== 'play') return { x: 0, y: 0, dash: false };
  const cached = autoCache.get(world);
  if (cached && world.time < cached.until) return cached.action;
  // A short horizon cannot see a farmer intercepting you: the chase closes the
  // gap in about two seconds, so the careful pilot looks two seconds ahead
  // (the bold one one second). The invulnerability after a hit lasts 1.5s, so a
  // two-second horizon also sees the death that waits once it expires.
  const horizon = careful ? 2.0 : 1.0;
  const action = chooseAction(world, horizon);
  // Dash when a farmer is close and the chosen way is away from him.
  let dash = false;
  const t = world.turkey;
  if (t.dashCd <= 0) {
    for (const farmer of world.farmers) {
      const d = dist(t.x, t.y, farmer.x, farmer.y);
      if (d < 140) {
        const awayX = (t.x - farmer.x) / Math.max(1, d);
        const awayY = (t.y - farmer.y) / Math.max(1, d);
        if (action.x * awayX + action.y * awayY > 0.3) dash = true;
      }
    }
  }
  const chosen = { x: action.x, y: action.y, dash };
  autoCache.set(world, { action: chosen, until: world.time + 0.1 });
  return chosen;
}

function runAutopilot(world, seconds, careful) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.screen !== 'play') break;
    step(world, STEP, autopilot(world, careful));
  }
}

// Pose a mid-chase frame for the cover when the sim ends calm: put the nearest
// farmer 160px behind the turkey, SPOTTED, last seen on the turkey. A legal pose
// of real entities, after a real sim — never a composed picture.
function poseChase(world) {
  const t = world.turkey;
  const farmer = world.farmers[0];
  if (!farmer || farmer.state === 'SPOTTED') return;
  const behind = t.face + Math.PI;
  farmer.x = Math.min(VIEW.width - 60, Math.max(60, t.x + Math.cos(behind) * 160));
  farmer.y = Math.min(VIEW.height - 60, Math.max(VIEW.hudHeight + 60, t.y + Math.sin(behind) * 160));
  farmer.state = 'SPOTTED';
  farmer.face = Math.atan2(t.y - farmer.y, t.x - farmer.x);
  farmer.lastSeen = { x: t.x, y: t.y };
  farmer.lostT = 0;
  t.flapT = 0.5;
}

// Set `world` to the named scene and return the screen to draw over it.
export function stageShot(name, world) {
  if (name === 'play') {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      startRun(world);
      runAutopilot(world, PLAY_SECONDS, attempt > 0);
      if (world.screen === 'play') {
        poseChase(world);
        return { screen: SCREEN_PLAY, best: world.best };
      }
    }
    startRun(world);
    runAutopilot(world, PLAY_SECONDS, true);
    poseChase(world);
    // Report the real screen: if every attempt was caught, the frame is the
    // caught screen and the caller must see that, not a staged play frame.
    return { screen: world.screen === 'over' ? SCREEN_OVER : SCREEN_PLAY, best: world.best };
  }
  if (name === 'kitchen') {
    // Straight to the kitchen: turkey tucked in a hiding spot, knife on patrol,
    // oven glowing, farmer on his rounds. Three seconds of stillness, then the frame.
    startRun(world);
    world.best = 0;
    loadStage(world, 3);
    const hide = world.hides[0];
    world.turkey.x = hide.x;
    world.turkey.y = hide.y;
    world.turkey.hidden = true;
    for (let i = 0; i < Math.floor(3 / STEP); i += 1) {
      step(world, STEP, { x: 0, y: 0, dash: false });
    }
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'end') {
    // The full escape, played scared: if the pilot is caught, it tries again
    // more carefully. Any escape here is a new best by construction.
    for (let attempt = 0; attempt < 3; attempt += 1) {
      startRun(world);
      world.best = 0;
      runAutopilot(world, END_LIMIT_SECONDS, true);
      if (world.screen === 'over' && world.over && world.over.escaped) {
        return { screen: SCREEN_OVER, best: world.best };
      }
    }
    startRun(world);
    world.best = 0;
    runAutopilot(world, END_LIMIT_SECONDS, true);
    return { screen: world.screen === 'over' ? SCREEN_OVER : SCREEN_PLAY, best: world.best };
  }
  // Default: the title screen, five seconds of idle farmyard behind it.
  world.screen = 'title';
  for (let i = 0; i < Math.floor(START_SECONDS / STEP); i += 1) {
    step(world, STEP, { x: 0, y: 0, dash: false });
  }
  return { screen: SCREEN_TITLE, best: world.best };
}
