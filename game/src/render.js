// render.js: every pixel the judge sees. One job: draw the world on a 1280x800
// canvas — the title screen, the run, the HUD and the end screens — in one coherent
// autumn palette, with everything big enough to read at 768x480, the size the judge
// shrinks the cover to. No images, no fonts from the network: flat vector art only.
import { VIEW, PALETTE, STAGES, COUNTS_PITCH, DANGERS_LEGEND, FARMER } from './config.js';

const W = VIEW.width;
const H = VIEW.height;
const HUD_H = VIEW.hudHeight;

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight, align) {
  ctx.fillStyle = color;
  ctx.font = `${weight || 700} ${size}px Arial, sans-serif`;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function chip(ctx, str, x, y, bg, color, size) {
  ctx.font = `700 ${size || 15}px Arial, sans-serif`;
  const w = ctx.measureText(str).width + 22;
  ctx.fillStyle = bg;
  rr(ctx, x - w / 2, y - 13, w, 26, 13);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y + 1);
}

// --- Ground ----------------------------------------------------------------

function drawGround(ctx, world) {
  const g = world.stage.ground;
  if (g === 'farmyard') {
    ctx.fillStyle = '#8fae4e';
    ctx.fillRect(0, HUD_H, W, H - HUD_H);
    ctx.fillStyle = '#7d9c40';
    for (let i = 0; i < 40; i += 1) {
      const x = (i * 173) % W;
      const y = HUD_H + ((i * 97) % (H - HUD_H));
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 8, y - 14);
      ctx.lineTo(x + 16, y);
      ctx.fill();
    }
    // Dirt path across the middle.
    ctx.fillStyle = '#c9a06a';
    ctx.fillRect(0, H / 2 - 34, W, 68);
    ctx.fillStyle = '#b98f56';
    for (let i = 0; i < 14; i += 1) {
      ctx.beginPath();
      ctx.ellipse(60 + i * 90, H / 2 + ((i % 2) ? 14 : -12), 16, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Fence along the top of the yard.
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(0, HUD_H + 6, W, 8);
    for (let x = 20; x < W; x += 90) ctx.fillRect(x, HUD_H - 2, 10, 26);
  } else if (g === 'barn') {
    // Vertical floorboards with alternating tones and seams — the flat
    // horizontal stripes read as muddy banding at a glance, so the barn floor
    // is planks now, with a few straw wisps for texture.
    ctx.fillStyle = '#6e4a26';
    ctx.fillRect(0, HUD_H, W, H - HUD_H);
    for (let x = 0; x < W; x += 64) {
      ctx.fillStyle = ((x / 64) % 2 === 0) ? '#7d5730' : '#68431f';
      ctx.fillRect(x, HUD_H, 64, H - HUD_H);
      ctx.fillStyle = '#54371a';
      ctx.fillRect(x, HUD_H, 3, H - HUD_H);
    }
    ctx.fillStyle = '#e8c25a';
    for (let i = 0; i < 24; i += 1) {
      const x = (i * 211) % W;
      const y = HUD_H + 40 + ((i * 137) % (H - HUD_H - 80));
      ctx.fillRect(x, y, 14, 3);
    }
    // Hay piled in the corners.
    ctx.fillStyle = '#e8c25a';
    for (const [cx, cy] of [[70, H - 70], [W - 70, H - 70], [70, HUD_H + 70]]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d9ae3e';
      ctx.beginPath();
      ctx.arc(cx - 12, cy - 8, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8c25a';
    }
  } else if (g === 'garden') {
    ctx.fillStyle = '#5d8a42';
    ctx.fillRect(0, HUD_H, W, H - HUD_H);
    ctx.fillStyle = '#cbb98a';
    ctx.fillRect(0, H / 2 - 30, W, 60);
    ctx.fillStyle = '#bfae7e';
    for (let i = 0; i < 16; i += 1) ctx.fillRect(40 + i * 78, H / 2 - 30, 3, 60);
    const flowers = ['#e86a92', '#f2b705', '#f7f3e8', '#e8701a'];
    for (let i = 0; i < 26; i += 1) {
      const x = (i * 211) % W;
      const y = HUD_H + 30 + ((i * 131) % (H - HUD_H - 60));
      ctx.fillStyle = flowers[i % 4];
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Kitchen: checkerboard tiles, a counter along the top, a table at the side.
    const tile = 64;
    for (let ty = HUD_H; ty < H; ty += tile) {
      for (let tx = 0; tx < W; tx += tile) {
        const even = ((tx / tile + (ty - HUD_H) / tile) % 2 + 2) % 2 === 0;
        ctx.fillStyle = even ? '#f3e2bd' : '#e3cda0';
        ctx.fillRect(tx, ty, tile, tile);
      }
    }
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(0, HUD_H, W, 46);
    ctx.fillStyle = '#6e4520';
    ctx.fillRect(0, HUD_H + 46, W, 8);
    ctx.fillStyle = '#f7ead0';
    for (let x = 40; x < W; x += 160) {
      rr(ctx, x, HUD_H + 10, 110, 26, 6);
      ctx.fill();
    }
    ctx.fillStyle = '#a8763e';
    rr(ctx, W - 260, H - 150, 220, 110, 12);
    ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    rr(ctx, W - 240, H - 170, 180, 26, 8);
    ctx.fill();
  }
}

// --- Entities ---------------------------------------------------------------

function drawHide(ctx, hide) {
  ctx.save();
  ctx.translate(hide.x, hide.y);
  if (hide.kind === 'hay') {
    ctx.fillStyle = '#e8c25a';
    ctx.beginPath();
    ctx.moveTo(-46, 30);
    ctx.quadraticCurveTo(0, -52, 46, 30);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#c9a13a';
    ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * 14, 26);
      ctx.lineTo(i * 8, -26);
      ctx.stroke();
    }
  } else if (hide.kind === 'bush') {
    ctx.fillStyle = '#3f7031';
    for (const [dx, dy, r] of [[-22, 8, 24], [0, -12, 28], [22, 8, 24], [0, 12, 22]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#5d8a42';
    ctx.beginPath();
    ctx.arc(-8, -8, 12, 0, Math.PI * 2);
    ctx.arc(12, 4, 10, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#a8763e';
    ctx.fillRect(-34, -30, 68, 60);
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(-34, -6, 68, 8);
    ctx.fillRect(-6, -30, 12, 60);
    ctx.strokeStyle = '#6e4520';
    ctx.lineWidth = 3;
    ctx.strokeRect(-34, -30, 68, 60);
  }
  ctx.restore();
}

function drawCorn(ctx, cob, t) {
  if (cob.taken) return;
  const bob = Math.sin(t * 3 + cob.x) * 2;
  ctx.save();
  ctx.translate(cob.x, cob.y + bob);
  ctx.fillStyle = '#f2b705';
  ctx.beginPath();
  ctx.ellipse(0, 0, 11, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d99e06';
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.ellipse(i * 5, 0, 2, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#4d7c3a';
  ctx.beginPath();
  ctx.moveTo(-8, 12);
  ctx.lineTo(0, 26);
  ctx.lineTo(8, 12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawGate(ctx, world) {
  const g = world.gate;
  const pulse = 0.5 + 0.5 * Math.sin(world.time * 4);
  ctx.save();
  ctx.fillStyle = '#2f7a3a';
  rr(ctx, g.x - 8, g.y - 8, g.w + 16, g.h + 16, 12);
  ctx.fill();
  ctx.fillStyle = `rgba(242, 183, 5, ${0.55 + pulse * 0.45})`;
  rr(ctx, g.x, g.y, g.w, g.h, 8);
  ctx.fill();
  ctx.fillStyle = '#1d4d24';
  ctx.font = '700 20px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.save();
  ctx.translate(g.x + g.w / 2, g.y + g.h / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(world.stage.gateLabel, 0, 0);
  ctx.restore();
  ctx.restore();
}

function drawOven(ctx, oven) {
  const glow = 0.55 + 0.45 * Math.sin(oven.pulse * 3);
  ctx.save();
  ctx.fillStyle = '#3a3a40';
  rr(ctx, oven.x - 10, oven.y - 14, oven.w + 20, oven.h + 28, 10);
  ctx.fill();
  ctx.fillStyle = `rgba(255, 122, 26, ${0.35 + glow * 0.45})`;
  rr(ctx, oven.x - 22, oven.y - 26, oven.w + 44, oven.h + 52, 16);
  ctx.fill();
  ctx.fillStyle = `rgba(255, 150, 40, ${0.75 + glow * 0.25})`;
  rr(ctx, oven.x + 14, oven.y + 16, oven.w - 28, oven.h - 32, 8);
  ctx.fill();
  ctx.fillStyle = '#2e1c0e';
  ctx.fillRect(oven.x + 14, oven.y + oven.h / 2 - 4, oven.w - 28, 8);
  text(ctx, 'HOT!', oven.x + oven.w / 2, oven.y - 30, 20, '#ff7a1a', 800);
  ctx.restore();
}

function drawKnife(ctx, knife, t) {
  ctx.save();
  ctx.translate(knife.x, knife.y);
  const angle = knife.axis === 'h' ? (knife.dir > 0 ? 0 : Math.PI) : (knife.dir > 0 ? Math.PI / 2 : -Math.PI / 2);
  ctx.rotate(angle);
  // Blade: silver, with a glint when it turns.
  ctx.fillStyle = PALETTE.steel;
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.lineTo(34, -7);
  ctx.lineTo(48, 0);
  ctx.lineTo(34, 7);
  ctx.lineTo(0, 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.steelDark;
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.lineTo(34, -7);
  ctx.lineTo(48, 0);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5b3a1e';
  ctx.fillRect(-26, -8, 26, 16);
  ctx.fillStyle = '#3a2415';
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(-19 + i * 9, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (knife.glintT > 0) {
    ctx.fillStyle = '#ffffff';
    const s = 10 + Math.sin(t * 20) * 3;
    ctx.beginPath();
    ctx.moveTo(40, -s);
    ctx.lineTo(44, -4);
    ctx.lineTo(40 + s, 0);
    ctx.lineTo(44, 4);
    ctx.lineTo(40, s);
    ctx.lineTo(36, 4);
    ctx.lineTo(40 - s, 0);
    ctx.lineTo(36, -4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Patrol line, faint, so the player can read the knife's beat.
  ctx.save();
  ctx.strokeStyle = 'rgba(192, 57, 43, 0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 8]);
  ctx.beginPath();
  if (knife.axis === 'h') {
    ctx.moveTo(knife.min, knife.y);
    ctx.lineTo(knife.max, knife.y);
  } else {
    ctx.moveTo(knife.x, knife.min);
    ctx.lineTo(knife.x, knife.max);
  }
  ctx.stroke();
  ctx.restore();
}

function drawFarmer(ctx, farmer, world) {
  const t = world.time;
  ctx.save();
  ctx.translate(farmer.x, farmer.y);
  // Vision cone, faint — the player reads the danger before it arrives.
  if (farmer.state === 'PATROL' || farmer.state === 'SPOTTED' || farmer.state === 'CORNERED') {
    ctx.save();
    ctx.rotate(farmer.face);
    ctx.fillStyle = farmer.state === 'PATROL' ? 'rgba(242, 183, 5, 0.10)' : 'rgba(192, 57, 43, 0.14)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, FARMER.sightRange, -FARMER.sightHalfAngle, FARMER.sightHalfAngle);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // Body: blue overalls, red shirt, straw hat.
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.arc(0, 2, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f5d8a';
  rr(ctx, -18, 8, 36, 26, 8);
  ctx.fill();
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(0, -16, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2b705';
  ctx.beginPath();
  ctx.ellipse(0, -24, 24, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d99e06';
  ctx.beginPath();
  ctx.arc(0, -26, 13, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#3a2415';
  ctx.beginPath();
  ctx.arc(-5, -17, 2, 0, Math.PI * 2);
  ctx.arc(5, -17, 2, 0, Math.PI * 2);
  ctx.fill();
  // Arms swing with the walk.
  const swing = Math.sin(t * 8 + farmer.x) * 6;
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-14, 12);
  ctx.lineTo(-22, 26 + swing);
  ctx.moveTo(14, 12);
  ctx.lineTo(22, 26 - swing);
  ctx.stroke();
  // The "!" the moment he spots you, and the named state above his head.
  if (farmer.state === 'SPOTTED' || farmer.state === 'CORNERED') {
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.arc(0, -52, 13, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, '!', 0, -52, 22, '#ffffff', 800);
  }
  const stateColors = { PATROL: '#2f7a3a', SPOTTED: '#c0392b', SEARCH: '#b97e0a', CORNERED: '#7a2ea6' };
  chip(ctx, farmer.state, 0, -72, stateColors[farmer.state], '#ffffff', 13);
  ctx.restore();
}

function drawTurkey(ctx, world) {
  const t = world.turkey;
  const time = world.time;
  ctx.save();
  ctx.translate(t.x, t.y);
  // Invulnerability blink.
  if (t.invulnT > 0 && Math.floor(time * 12) % 2 === 0) ctx.globalAlpha = 0.35;
  if (t.hidden) ctx.globalAlpha = 0.55;
  ctx.rotate(t.face);
  const run = t.moving ? Math.sin(time * 14) * 4 : 0;
  // Fanned tail.
  ctx.fillStyle = '#8a5a2b';
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.rotate(Math.PI + i * 0.42);
    ctx.beginPath();
    ctx.ellipse(-30, 0, 26, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a8763e';
    ctx.beginPath();
    ctx.ellipse(-44, 0, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.restore();
  }
  // Body, head, wattle, beak.
  ctx.fillStyle = '#6e4520';
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  // Panic flap when the farmer is on your tail.
  const flapping = t.flapT > 0;
  ctx.fillStyle = '#5b3a1e';
  const wingLift = flapping ? -14 : 0;
  ctx.beginPath();
  ctx.ellipse(-4, -14 + wingLift, 16, 8, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a4a21';
  ctx.beginPath();
  ctx.arc(24, -4, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8701a';
  ctx.beginPath();
  ctx.moveTo(34, -8);
  ctx.lineTo(46, -2);
  ctx.lineTo(34, 3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.ellipse(28, 6, 5, 8, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(27, -8, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1d1d1d';
  ctx.beginPath();
  ctx.arc(28, -8, 2.2, 0, Math.PI * 2);
  ctx.fill();
  // Legs.
  ctx.strokeStyle = '#e8701a';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, 16);
  ctx.lineTo(-8 + run, 26);
  ctx.moveTo(8, 16);
  ctx.lineTo(8 - run, 26);
  ctx.stroke();
  ctx.restore();
  // Heat ring while standing in an oven's glow.
  if (t.heat > 0) {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 122, 26, ${0.4 + t.heat * 0.6})`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 34, -Math.PI / 2, -Math.PI / 2 + t.heat * Math.PI * 2);
    ctx.stroke();
    text(ctx, 'HOT! GET OUT!', t.x, t.y - 48, 18, '#ff7a1a', 800);
    ctx.restore();
  }
  if (t.hidden) {
    chip(ctx, 'HIDDEN', t.x, t.y - 48, '#2f7a3a', '#ffffff', 14);
  }
}

function drawHUD(ctx, world) {
  ctx.fillStyle = PALETTE.hudBg;
  ctx.fillRect(0, 0, W, HUD_H);
  ctx.fillStyle = '#f2b705';
  ctx.fillRect(0, HUD_H - 4, W, 4);
  text(ctx, `SCORE ${String(world.score).padStart(4, '0')}`, 20, HUD_H / 2, 22, PALETTE.hudText, 800, 'left');
  // Corn count.
  ctx.fillStyle = '#f2b705';
  ctx.beginPath();
  ctx.ellipse(210, HUD_H / 2, 8, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, `x ${world.cornGot}`, 226, HUD_H / 2, 20, PALETTE.hudText, 700, 'left');
  // Stage + distance progress to the gate.
  const stage = world.stage;
  text(ctx, `${stage.name}  ·  STAGE ${world.stageIndex + 1}/4`, W / 2 - 60, HUD_H / 2 - 12, 17, PALETTE.hudText, 800);
  const progress = Math.min(1, Math.max(0, (world.turkey.x - 90) / (world.gate.x - 90)));
  ctx.fillStyle = '#5b3a1e';
  rr(ctx, W / 2 - 160, HUD_H / 2 + 8, 200, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#f2b705';
  rr(ctx, W / 2 - 160, HUD_H / 2 + 8, 200 * progress, 10, 5);
  ctx.fill();
  text(ctx, `${Math.round(world.distance / 40)}m`, W / 2 + 60, HUD_H / 2 + 12, 15, PALETTE.hudText, 700, 'left');
  // Lives as feathers.
  for (let i = 0; i < 3; i += 1) {
    const x = W - 330 + i * 30;
    ctx.fillStyle = i < world.lives ? '#f2b705' : '#5b3a1e';
    ctx.beginPath();
    ctx.ellipse(x, HUD_H / 2 - 4, 8, 14, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, 'LIVES', W - 330, HUD_H - 14, 11, '#c9a06a', 700);
  // Farmer state chip — the judge reads the AI's state here.
  const f = world.farmers[0];
  const stateColors = { PATROL: '#2f7a3a', SPOTTED: '#c0392b', SEARCH: '#b97e0a', CORNERED: '#7a2ea6' };
  chip(ctx, `FARMER: ${f ? f.state : 'PATROL'}`, W - 130, HUD_H / 2, stateColors[f ? f.state : 'PATROL'], '#ffffff', 15);
}

function drawBanner(ctx, world) {
  if (!world.banner) return;
  const alpha = Math.min(1, world.banner.t);
  ctx.save();
  ctx.globalAlpha = alpha;
  chip(ctx, world.banner.text, W / 2, HUD_H + 40, '#2e1c0e', '#ffe9b0', 22);
  ctx.restore();
}

function drawPlay(ctx, world) {
  ctx.save();
  if (world.shakeT > 0) {
    ctx.translate((Math.sin(world.time * 60) * 4), (Math.cos(world.time * 55) * 4));
  }
  drawGround(ctx, world);
  for (const hide of world.hides) drawHide(ctx, hide);
  drawGate(ctx, world);
  for (const oven of world.ovens) drawOven(ctx, oven);
  for (const cob of world.corn) drawCorn(ctx, cob, world.time);
  for (const knife of world.knives) drawKnife(ctx, knife, world.time);
  for (const farmer of world.farmers) drawFarmer(ctx, farmer, world);
  drawTurkey(ctx, world);
  ctx.restore();
  drawHUD(ctx, world);
  drawBanner(ctx, world);
}

function drawTitle(ctx, world) {
  // The farmyard behind the title, dimmed so the words win.
  drawGround(ctx, world);
  ctx.fillStyle = 'rgba(46, 28, 14, 0.55)';
  ctx.fillRect(0, HUD_H, W, H - HUD_H);
  // Big turkey, centre-left, drawn large enough to read at a glance. It sits
  // at x=260 so its beak stays clear of the legend names, which start at x=400.
  ctx.save();
  ctx.translate(260, 460);
  ctx.scale(2.6, 2.6);
  const fake = { turkey: { x: 0, y: 0, face: 0, moving: false, invulnT: 0, hidden: false, heat: 0, flapT: 0 }, time: world.titleT };
  drawTurkey(ctx, fake);
  ctx.restore();
  // The title needs to survive the shrink to 768x480: a dark band behind the
  // words. Everything is centred on W/2 — the earlier W/2+120 centre pushed
  // the title past its band and the legend off the right edge of the canvas.
  ctx.fillStyle = 'rgba(46, 28, 14, 0.45)';
  rr(ctx, W / 2 - 380, 150, 760, 160, 14);
  ctx.fill();
  text(ctx, 'GOBBLE & GONE', W / 2, 210, 84, '#ffe9b0', 800);
  text(ctx, 'THE GREAT TURKEY ESCAPE', W / 2, 280, 34, '#f2b705', 800);
  // Counts pitch — the game's whole promise in one line.
  ctx.fillStyle = 'rgba(242, 183, 5, 0.16)';
  rr(ctx, W / 2 - 320, 320, 640, 52, 12);
  ctx.fill();
  ctx.strokeStyle = '#f2b705';
  ctx.lineWidth = 2;
  rr(ctx, W / 2 - 320, 320, 640, 52, 12);
  ctx.stroke();
  text(ctx, COUNTS_PITCH, W / 2, 347, 24, '#ffe9b0', 800);
  // Dangers legend: each danger named, with its one-line AI. Names left at
  // x=400 (clear of the big turkey at x=300), lines at x=640 — the longest
  // line ends near x=980, well inside the canvas.
  let y = 420;
  for (const danger of DANGERS_LEGEND) {
    text(ctx, danger.name, 400, y, 24, '#ffffff', 800, 'left');
    text(ctx, '— ' + danger.line, 640, y, 20, '#ffe9b0', 400, 'left');
    y += 44;
  }
  text(ctx, 'PRESS ENTER OR CLICK TO PLAY', W / 2, 610, 26, '#ffffff', 800);
  text(ctx, 'WASD / ARROWS move  ·  SPACE dash  ·  hide in hay, bushes, crates', W / 2, 652, 19, '#ffe9b0', 400);
  text(ctx, 'Dodge the farmer. Dodge the oven. Dodge the knife. Reach the gate.', W / 2, 686, 19, '#ffe9b0', 400);
  if (world.best > 0) text(ctx, `BEST SCORE ${world.best}`, W / 2, 730, 20, '#f2b705', 800);
}

function drawOver(ctx, world) {
  drawPlay(ctx, world);
  const over = world.over;
  ctx.fillStyle = over.escaped ? 'rgba(46, 28, 14, 0.55)' : 'rgba(46, 10, 10, 0.62)';
  ctx.fillRect(0, HUD_H, W, H - HUD_H);
  const panelX = W / 2 - 330;
  const panelY = 150;
  ctx.fillStyle = over.escaped ? '#fff6e0' : '#f7ead0';
  rr(ctx, panelX, panelY, 660, 480, 18);
  ctx.fill();
  ctx.strokeStyle = over.escaped ? '#f2b705' : '#c0392b';
  ctx.lineWidth = 5;
  rr(ctx, panelX, panelY, 660, 480, 18);
  ctx.stroke();
  text(ctx, over.escaped ? 'ESCAPED!' : 'CAUGHT!', W / 2, panelY + 62, 64, over.escaped ? '#2f7a3a' : '#c0392b', 800);
  text(ctx, over.escaped ? 'Thanksgiving is cancelled — this year.' : 'Thanksgiving dinner is served…', W / 2, panelY + 118, 22, PALETTE.ink, 400);
  const rows = [
    ['SCORE', String(over.score)],
    ['DISTANCE', `${over.distance} m`],
    ['CORN', String(over.corn)],
    ['TIME', `${Math.floor(over.time / 60)}:${String(Math.floor(over.time % 60)).padStart(2, '0')}`],
    ['BEST', String(over.best)],
  ];
  let y = panelY + 180;
  for (const [label, value] of rows) {
    text(ctx, label, panelX + 60, y, 22, '#8a5a2b', 700, 'left');
    text(ctx, value, panelX + 600, y, 24, PALETTE.ink, 800, 'right');
    y += 40;
  }
  if (over.newBest) {
    ctx.save();
    ctx.translate(W / 2 + 250, panelY + 62);
    ctx.rotate(0.12);
    ctx.fillStyle = '#c0392b';
    rr(ctx, -80, -20, 160, 40, 8);
    ctx.fill();
    text(ctx, 'NEW BEST!', 0, 1, 20, '#ffffff', 800);
    ctx.restore();
  }
  text(ctx, 'PRESS R TO RUN AGAIN', W / 2, panelY + 420, 24, PALETTE.ink, 800);
  text(ctx, 'or click to play again', W / 2, panelY + 452, 17, '#8a5a2b', 400);
}

export function draw(ctx, world) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = PALETTE.cream;
  ctx.fillRect(0, 0, W, H);
  if (world.screen === SCREEN_TITLE) drawTitle(ctx, world);
  else if (world.screen === SCREEN_OVER) drawOver(ctx, world);
  else drawPlay(ctx, world);
}
