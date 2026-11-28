// The farmer: patrol → chase on sight → search the last seen spot → patrol.
// He corners the turkey against walls, throws carving knives, and loses the
// trail when the turkey hides in hay or breaks line of sight.
import { CFG } from './config.js';
import { resolveObstacles } from './turkey.js';

export function createFarmer(x, y, patrol, speed, kind = 'farmer') {
  return {
    x, y, r: 26, baseSpeed: speed, baseHunterSpeed: speed, kind,
    state: 'patrol', // patrol | chase | search | scan
    patrol, patrolIndex: 0,
    lastSeen: { x, y }, searchTime: 0, scanTime: 0,
    throwCooldown: 1.6, stepPhase: 0, facing: 1, dir: { x: 1, y: 0 },
    enraged: 0, windup: 0, chaseTime: 0, winded: 0,
  };
}

function segmentBlocked(x0, y0, x1, y1, obstacles) {
  for (let i = 1; i <= 12; i++) {
    const px = x0 + (x1 - x0) * (i / 12);
    const py = y0 + (y1 - y0) * (i / 12);
    for (const o of obstacles) {
      if (px > o.x && px < o.x + o.w && py > o.y && py < o.y + o.h) return true;
    }
  }
  return false;
}

export function farmerSeesTurkey(f, turkey, stage) {
  if (turkey.hidden) return false;
  // The straw hat makes the turkey unseen, full stop.
  if (turkey.effects && turkey.effects.hat > 0) return false;
  const d = Math.hypot(turkey.x - f.x, turkey.y - f.y);
  const range = (turkey.sneaking ? CFG.SIGHT_RANGE_SNEAK : CFG.SIGHT_RANGE)
    * (stage.sightMult || 1);
  if (d > range) return false;
  if (f.state === 'patrol' && d < 70) return true; // Bumped into him!
  if (segmentBlocked(f.x, f.y, turkey.x, turkey.y, stage.obstacles)) return false;
  return true;
}

function moveToward(f, tx, ty, speed, stage, dt) {
  const dx = tx - f.x, dy = ty - f.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) return true;
  f.facing = dx !== 0 ? Math.sign(dx) : f.facing;
  f.dir = { x: dx / d, y: dy / d };
  // Move one axis at a time so the farmer slides along crates and stalls
  // instead of getting wedged on their corners.
  const step = speed * dt;
  f.x += f.dir.x * step;
  resolveObstacles(f, stage);
  f.y += f.dir.y * step;
  resolveObstacles(f, stage);
  f.x = Math.max(28, Math.min(CFG.W - 28, f.x));
  f.y = Math.max(28, Math.min(CFG.H - 28, f.y));
  f.stepPhase += dt * 9;
  return false;
}

// Returns 'spotted' the frame the farmer first sees the turkey, 'lost' the
// frame a chase breaks off into a search.
export function updateFarmer(f, turkey, stage, dt, sounds) {
  const sees = farmerSeesTurkey(f, turkey, stage);
  let event = null;
  if (sees) {
    f.lastSeen = { x: turkey.x, y: turkey.y };
    if (f.state !== 'chase') { f.state = 'chase'; f.chaseTime = 0; event = 'spotted'; sounds.alarm(); }
    f.searchTime = 0;
  } else if (f.state === 'chase') {
    f.state = 'search';
    f.searchTime = CFG.SEARCH_TIME;
    f.chaseTime = 0;
    // Losing the turkey makes him furious: his next chase is faster.
    f.enraged = 3.5;
    event = 'lost';
    sounds.lost();
  }

  // Winding up a knife throw: he plants his feet and aims, he does not move.
  // (Bug fix: enraged/winded timers used to freeze during the windup, so a
  // long windup could bank a full enrage window. They tick down here too.)
  if (f.windup > 0) {
    f.windup -= dt;
    f.throwCooldown -= dt;
    f.enraged = Math.max(0, f.enraged - dt);
    f.winded = Math.max(0, f.winded - dt);
    return event;
  }

  const cornered = turkey.x < 90 || turkey.x > CFG.W - 90 || turkey.y < 90 || turkey.y > CFG.H - 90;
  let speed = f.baseSpeed;
  if (f.state === 'chase') {
    speed *= cornered ? 1.22 : 1.0;
    // A long chase winds him: after 6s he slows down for 2s, a window to escape.
    f.chaseTime += dt;
    if (f.chaseTime > 6) { f.winded = 2; f.chaseTime = 0; }
  }
  if (f.enraged > 0) { f.enraged -= dt; speed *= 1.18; }
  if (f.winded > 0) { f.winded -= dt; speed *= 0.7; }

  if (f.state === 'patrol') {
    const target = f.patrol[f.patrolIndex];
    // Stage 1 patrols at half speed: a new player's first minute is a
    // lesson, not a sprint — the farmer still chases at full speed.
    const patrolFactor = stage.index === 0 ? 0.5 : 0.62;
    if (moveToward(f, target.x, target.y, f.baseSpeed * patrolFactor, stage, dt)) {
      f.patrolIndex = (f.patrolIndex + 1) % f.patrol.length;
    }
  } else if (f.state === 'chase') {
    moveToward(f, turkey.x, turkey.y, speed, stage, dt);
  } else if (f.state === 'search') {
    f.searchTime -= dt;
    const arrived = moveToward(f, f.lastSeen.x, f.lastSeen.y, f.baseSpeed * 0.8, stage, dt);
    if (arrived || f.searchTime <= 0) {
      // He got to the last seen spot: stop and look around before giving up.
      f.state = 'scan';
      f.scanTime = 0.9;
    }
  } else if (f.state === 'scan') {
    // Scanning: he turns on the spot, then resumes his patrol.
    f.scanTime -= dt;
    f.facing = Math.sin(f.scanTime * 6) >= 0 ? 1 : -1;
    f.dir = { x: f.facing, y: 0 };
    if (f.scanTime <= 0) {
      f.state = 'patrol';
      // Resume patrol from the nearest waypoint.
      let best = 0, bestD = Infinity;
      f.patrol.forEach((p, i) => {
        const d = Math.hypot(p.x - f.x, p.y - f.y);
        if (d < bestD) { bestD = d; best = i; }
      });
      f.patrolIndex = best;
    }
  }

  f.throwCooldown -= dt;
  return event;
}

export function drawFarmer(ctx, f, time) {
  ctx.save();
  ctx.translate(f.x, f.y);
  const swing = Math.sin(f.stepPhase) * 6;
  const chasing = f.state === 'chase';
  // Legs (blue overalls).
  ctx.strokeStyle = '#2b4a8f';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-7, 8); ctx.lineTo(-7 + swing, 26);
  ctx.moveTo(7, 8); ctx.lineTo(7 - swing, 26);
  ctx.stroke();
  // Body: red plaid shirt + overalls.
  ctx.fillStyle = '#b3372e';
  ctx.beginPath(); ctx.ellipse(0, -2, 20, 18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7c1d16';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-18, -8); ctx.lineTo(18, -8);
  ctx.moveTo(-18, 2); ctx.lineTo(18, 2);
  ctx.moveTo(-6, -18); ctx.lineTo(-6, 14);
  ctx.moveTo(6, -18); ctx.lineTo(6, 14);
  ctx.stroke();
  ctx.fillStyle = '#2b4a8f';
  ctx.fillRect(-14, 2, 28, 12);
  // Arms reaching toward the turkey when chasing.
  ctx.strokeStyle = '#b3372e';
  ctx.lineWidth = 6;
  const reach = chasing ? 14 : 8;
  ctx.beginPath();
  ctx.moveTo(-16, -6); ctx.lineTo(-16 - reach * 0.4 + f.facing * 6, 6);
  ctx.moveTo(16, -6); ctx.lineTo(16 + reach * 0.4 + f.facing * 6, 6);
  ctx.stroke();
  // Head + hat: straw hat for the farmer, a tall white toque for the chef
  // boss, a green cap for the farmhand.
  ctx.fillStyle = '#e8b88a';
  ctx.beginPath(); ctx.arc(0, -26, 12, 0, Math.PI * 2); ctx.fill();
  if (f.kind === 'chef') {
    ctx.fillStyle = '#f5f2ea';
    ctx.beginPath(); ctx.ellipse(0, -34, 13, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-7, -38, 7, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(7, -38, 7, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d8d2c2';
    ctx.fillRect(-12, -34, 24, 4);
  } else if (f.kind === 'farmhand') {
    ctx.fillStyle = '#3d7a34';
    ctx.beginPath(); ctx.ellipse(0, -32, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -35, 10, 6, 0, 0, Math.PI); ctx.fill();
  } else {
    ctx.fillStyle = '#e8c95c';
    ctx.beginPath(); ctx.ellipse(0, -32, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -36, 11, 8, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#8a6d1f';
    ctx.fillRect(-11, -36, 22, 3);
  }
  // Eyes + brows (angry when chasing), moustache.
  ctx.fillStyle = '#1c1210';
  ctx.beginPath(); ctx.arc(-4 + f.facing * 1, -27, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(4 + f.facing * 1, -27, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#1c1210';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-7, chasing ? -33 : -31); ctx.lineTo(-1, -30);
  ctx.moveTo(7, chasing ? -33 : -31); ctx.lineTo(1, -30);
  ctx.stroke();
  ctx.fillStyle = '#6b4a2a';
  ctx.beginPath(); ctx.ellipse(0, -20, 7, 2.5, 0, 0, Math.PI * 2); ctx.fill();
  // Chase "!" alert, "?" while searching, "..." while winded.
  if (chasing) {
    ctx.fillStyle = '#ffdd33';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', 22, -44 + Math.sin(time * 8) * 3);
  } else if (f.state === 'search' || f.state === 'scan') {
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', 22, -44 + Math.sin(time * 5) * 2);
  } else if (f.winded > 0) {
    ctx.fillStyle = '#c9ced6';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('...', 22, -44);
  }
  ctx.restore();
}
