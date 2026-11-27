// dangers.js: the two dangers that are not the farmer — the oven's heat zones and
// the patrolling carving knife. One job: place them per stage, move the knives, and
// answer "is the turkey in danger right now?" The oven never blocks movement; it
// punishes standing still in the glow. The knife glints a beat before it turns.
import { VIEW, KNIFE, OVEN } from './config.js';
import { range } from './random.js';

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function createDangers(stageIndex, rng) {
  const knives = [];
  const ovens = [];
  // Stage 2 gets one patrolling knife; the kitchen (stage 3) gets two.
  if (stageIndex === 2) {
    knives.push({
      axis: 'h', y: VIEW.height * 0.52, min: 320, max: 960,
      x: range(rng, 400, 900), speed: KNIFE.patrolSpeed[2], dir: 1, glintT: 0,
    });
  }
  if (stageIndex === 3) {
    knives.push({
      axis: 'h', y: 300, min: 300, max: 980,
      x: range(rng, 400, 900), speed: KNIFE.patrolSpeed[3], dir: 1, glintT: 0,
    });
    knives.push({
      axis: 'v', x: 760, min: 200, max: 660,
      y: range(rng, 300, 600), speed: KNIFE.patrolSpeed[3] * 0.9, dir: -1, glintT: 0,
    });
  }
  const ovenCount = OVEN.zonesPerStage[stageIndex];
  if (ovenCount >= 1) ovens.push({ x: 470, y: 150, w: 160, h: 96, pulse: 0 });
  if (ovenCount >= 2) ovens.push({ x: 830, y: 560, w: 160, h: 96, pulse: 1.7 });
  return { knives, ovens };
}

// Ping-pong each knife along its patrol line; it glints for a beat at each turn.
export function updateDangers(world, dt) {
  for (const knife of world.knives) {
    if (knife.glintT > 0) knife.glintT -= dt;
    if (knife.axis === 'h') {
      knife.x += knife.dir * knife.speed * dt;
      if (knife.x >= knife.max) { knife.x = knife.max; knife.dir = -1; knife.glintT = KNIFE.glintSeconds; }
      if (knife.x <= knife.min) { knife.x = knife.min; knife.dir = 1; knife.glintT = KNIFE.glintSeconds; }
    } else {
      knife.y += knife.dir * knife.speed * dt;
      if (knife.y >= knife.max) { knife.y = knife.max; knife.dir = -1; knife.glintT = KNIFE.glintSeconds; }
      if (knife.y <= knife.min) { knife.y = knife.min; knife.dir = 1; knife.glintT = KNIFE.glintSeconds; }
    }
  }
  for (const oven of world.ovens) oven.pulse += dt;
}

// The oven the turkey is standing in right now, or null.
export function turkeyInOven(world) {
  const t = world.turkey;
  for (const oven of world.ovens) {
    if (t.x > oven.x - 6 && t.x < oven.x + oven.w + 6
      && t.y > oven.y - 6 && t.y < oven.y + oven.h + 6) {
      return oven;
    }
  }
  return null;
}

// The knife touching the turkey right now, or null.
export function knifeHit(world) {
  const t = world.turkey;
  for (const knife of world.knives) {
    if (dist(t.x, t.y, knife.x, knife.y) < KNIFE.hitRadius) return knife;
  }
  return null;
}
