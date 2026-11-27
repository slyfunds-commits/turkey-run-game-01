// main.js: the game's front door. One job: boot the world, run the loop, and wire
// input and sound to it. Three modes, picked by the URL:
//   ?shot=start|play|kitchen|end&seed=N — one deterministic frame, then stop.
//   ?auto=1 — the autopilot plays the live game (the playtest driver).
//   (no query) — a human plays with keyboard and mouse.
// Shot mode never starts the animation loop and never reads the clock, so the frame
// is the same every time it is taken.
import { VIEW, STEP } from './config.js';
import { createWorld, step, startRun } from './world.js';
import { draw } from './render.js';
import { Input } from './input.js';
import { Audio } from './audio.js';
import { stageShot, autopilot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seed = parseInt(params.get('seed') || '1', 10) || 1;
const shot = params.get('shot');
const auto = params.get('auto') === '1';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const world = createWorld(seed);
const input = new Input(window);
const audio = new Audio();
let muted = false;
let paused = false;
let stepSoundT = 0;

// The playtest driver and the screenshot taker read the live state through here.
window.__turkey = { world, input, version: 1 };

// Drain the world's event queue into sound, once per frame.
function playEvents() {
  for (const event of world.events) {
    if (event === 'gobble') audio.gobble();
    else if (event === 'corn') audio.corn();
    else if (event === 'alarm') audio.alarm();
    else if (event === 'cornered') audio.cornered();
    else if (event === 'hit') audio.hit();
    else if (event === 'stage') audio.stageClear();
    else if (event === 'escape') audio.escape();
    else if (event === 'caught') audio.caught();
    else if (event === 'dash') audio.step();
  }
  world.events.length = 0;
}

function frame(dt) {
  if (world.screen === 'title') {
    // ?auto=1 starts the run by itself — the playtest driver has no hands to
    // press Enter, and without this the autopilot waits on the title forever.
    if (auto || input.wasPressed('Enter') || input.mouse.clicked) {
      audio.ensure();
      audio.click();
      startRun(world);
    }
  } else if (world.screen === 'over') {
    if (input.wasPressed('KeyR') || input.mouse.clicked) {
      audio.click();
      startRun(world);
    }
  } else if (world.screen === 'play') {
    if (input.wasPressed('KeyM')) {
      muted = !muted;
      audio.muted = muted;
    }
    if (input.wasPressed('KeyP')) paused = !paused;
    if (!paused) {
      const vec = auto ? autopilot(world, true) : input.vector();
      step(world, dt, vec);
      if (world.turkey.moving) {
        stepSoundT += dt;
        if (stepSoundT > 0.28) {
          stepSoundT = 0;
          audio.step();
        }
      }
    }
  }
  playEvents();
  draw(ctx, world);
  input.endFrame();
}

if (shot) {
  // One deterministic frame: stage it, draw it, stop. No clock, no loop.
  stageShot(shot, world);
  playEvents();
  draw(ctx, world);
  window.__shotReady = true;
  document.title = 'shot-ready';
} else {
  let last = performance.now();
  let acc = 0;
  function loop(now) {
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    acc += elapsed;
    let guard = 0;
    while (acc >= STEP && guard < 5) {
      frame(STEP);
      acc -= STEP;
      guard += 1;
    }
    if (guard === 5) acc = 0;
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
