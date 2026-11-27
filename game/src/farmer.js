// farmer.js: the farmer's brain. One job: the four named states the HUD and the
// screenshots quote — PATROL, SPOTTED, SEARCH, CORNERED — and the moves between them.
// The farmer never touches the DOM; it reads the world and moves itself.
import { VIEW, FARMER } from './config.js';

const PLAY_TOP = VIEW.hudHeight + 10;
const PLAY_BOTTOM = VIEW.height - 10;

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function angleTo(ax, ay, bx, by) {
  return Math.atan2(by - ay, bx - ax);
}

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function createFarmer(x, y, waypoints, stageIndex, offset) {
  return {
    x, y,
    waypoints,
    wpIndex: offset % waypoints.length,
    stageIndex,
    state: 'PATROL',
    stateT: 0,
    face: Math.PI / 2,
    speed: FARMER.patrol[stageIndex],
    lastSeen: { x, y },
    lostT: 0,
    searchT: 0,
    justSpotted: false,
  };
}

// Can this farmer see the turkey right now? Range, vision cone, and never through
// a hiding spot — a hidden turkey is invisible even at arm's length.
export function farmerSeesTurkey(world, farmer) {
  const t = world.turkey;
  if (t.hidden) return false;
  const d = dist(farmer.x, farmer.y, t.x, t.y);
  if (d > FARMER.sightRange) return false;
  const toTurkey = angleTo(farmer.x, farmer.y, t.x, t.y);
  return Math.abs(angleDiff(toTurkey, farmer.face)) < FARMER.sightHalfAngle;
}

// Is the turkey pinned in a corner with the farmer closing in? That is CORNERED:
// the farmer runs faster and the turkey has to dash out or be caught. A corner
// means BOTH edges — the gate side alone is not a corner, or every run to the
// gate would be a trap.
function turkeyCornered(world, farmer) {
  const t = world.turkey;
  const nearEdgeX = t.x < FARMER.cornerTurkeyEdge || t.x > VIEW.width - FARMER.cornerTurkeyEdge;
  const nearEdgeY = t.y < PLAY_TOP + FARMER.cornerTurkeyEdge || t.y > PLAY_BOTTOM - FARMER.cornerTurkeyEdge;
  if (!nearEdgeX || !nearEdgeY) return false;
  return dist(farmer.x, farmer.y, t.x, t.y) < FARMER.cornerFarmerRange;
}

function moveToward(farmer, tx, ty, speed, dt) {
  const d = Math.max(0.001, dist(farmer.x, farmer.y, tx, ty));
  const vx = ((tx - farmer.x) / d) * speed * dt;
  const vy = ((ty - farmer.y) / d) * speed * dt;
  farmer.x += vx;
  farmer.y += vy;
  farmer.face = Math.atan2(vy, vx);
  return d;
}

export function updateFarmer(world, farmer, dt) {
  const t = world.turkey;
  const sees = farmerSeesTurkey(world, farmer);
  farmer.justSpotted = false;

  if (farmer.state === 'PATROL') {
    if (sees) {
      farmer.state = 'SPOTTED';
      farmer.stateT = 0;
      farmer.justSpotted = true;
      farmer.lastSeen = { x: t.x, y: t.y };
      world.events.push('alarm');
      return;
    }
    const wp = farmer.waypoints[farmer.wpIndex];
    const d = moveToward(farmer, wp.x, wp.y, FARMER.patrol[farmer.stageIndex], dt);
    if (d < 12) farmer.wpIndex = (farmer.wpIndex + 1) % farmer.waypoints.length;
    return;
  }

  if (farmer.state === 'SPOTTED') {
    if (sees) {
      farmer.lastSeen = { x: t.x, y: t.y };
      farmer.lostT = 0;
    } else {
      farmer.lostT += dt;
      if (farmer.lostT > FARMER.spotMemorySeconds) {
        farmer.state = 'SEARCH';
        farmer.stateT = 0;
        farmer.searchT = 0;
        return;
      }
    }
    if (turkeyCornered(world, farmer)) {
      farmer.state = 'CORNERED';
      farmer.stateT = 0;
      world.events.push('cornered');
      return;
    }
    moveToward(farmer, farmer.lastSeen.x, farmer.lastSeen.y, FARMER.chase[farmer.stageIndex], dt);
    return;
  }

  if (farmer.state === 'CORNERED') {
    if (sees) {
      farmer.lastSeen = { x: t.x, y: t.y };
      farmer.lostT = 0;
    } else {
      farmer.lostT += dt;
      if (farmer.lostT > FARMER.spotMemorySeconds) {
        farmer.state = 'SEARCH';
        farmer.stateT = 0;
        farmer.searchT = 0;
        return;
      }
    }
    // CORNERED is a burst, not a life sentence: the moment the turkey is out of
    // the corner, the farmer drops back to a normal chase — otherwise a farmer
    // who once cornered you would sprint forever and no escape would be possible.
    if (!turkeyCornered(world, farmer)) {
      farmer.state = 'SPOTTED';
      farmer.stateT = 0;
      return;
    }
    moveToward(farmer, farmer.lastSeen.x, farmer.lastSeen.y, FARMER.cornered[farmer.stageIndex], dt);
    return;
  }

  // SEARCH: march to where the turkey was last seen, sweep the area, then give up.
  farmer.searchT += dt;
  const d = moveToward(farmer, farmer.lastSeen.x, farmer.lastSeen.y, FARMER.search[farmer.stageIndex], dt);
  if (d < 20) {
    // Sweep: slow orbit around the last-seen spot.
    const a = farmer.searchT * 1.4;
    farmer.x += Math.cos(a) * 40 * dt;
    farmer.y += Math.sin(a) * 40 * dt;
    farmer.face = a;
  }
  if (sees) {
    farmer.state = 'SPOTTED';
    farmer.stateT = 0;
    farmer.justSpotted = true;
    farmer.lastSeen = { x: t.x, y: t.y };
    world.events.push('alarm');
    return;
  }
  if (farmer.searchT > FARMER.searchSeconds) {
    farmer.state = 'PATROL';
    farmer.stateT = 0;
  }
}
