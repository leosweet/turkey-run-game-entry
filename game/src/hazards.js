// Hazards: the roaring oven (heat zone that burns on a tick) and carving
// knives — thrown by the farmer and, in the kitchen, one sweeping on a hook.
import { CFG } from './config.js';

export function createOven(x, y, w, h) {
  return { x, y, w, h, tick: 0, phase: Math.random() * Math.PI * 2 };
}

export function createThrownKnife(x, y, tx, ty, speed) {
  const dx = tx - x, dy = ty - y;
  const d = Math.hypot(dx, dy) || 1;
  return {
    kind: 'thrown', x, y, vx: (dx / d) * speed, vy: (dy / d) * speed,
    angle: Math.atan2(dy, dx), spin: 9, life: 2.2, r: 14,
    minDist: Infinity, nearMissed: false,
  };
}

export function createSweeper(cx, cy, len) {
  return { kind: 'sweeper', cx, cy, len, angle: -0.9, dir: 1, r: 16 };
}

function knifeTip(k) {
  return { x: k.x + Math.cos(k.angle) * 26, y: k.y + Math.sin(k.angle) * 26 };
}

// Ovens: standing on the hot oven body or in the heat zone in front of the
// door burns the turkey once per tick. Returns true when a burn lands.
export function updateOvens(ovens, turkey, dt, sounds) {
  let burned = false;
  for (const oven of ovens) {
    oven.tick -= dt;
    // Body of the oven plus the glowing strip in front of its door — but
    // not the floor behind/above it, where the old zone wrongly burned.
    const zone = { x: oven.x - 10, y: oven.y, w: oven.w + 20, h: oven.h + 44 };
    const inside = turkey.x > zone.x && turkey.x < zone.x + zone.w
      && turkey.y > zone.y && turkey.y < zone.y + zone.h;
    if (inside && turkey.invulnerable <= 0 && oven.tick <= 0) {
      oven.tick = CFG.OVEN_TICK;
      burned = true;
      sounds.sizzle();
    }
  }
  return burned;
}

export function updateKnives(knives, turkey, stage, dt, sounds) {
  let hit = false;
  for (let i = knives.length - 1; i >= 0; i--) {
    const k = knives[i];
    if (k.kind === 'thrown') {
      k.x += k.vx * dt;
      k.y += k.vy * dt;
      k.angle += k.spin * dt;
      k.life -= dt;
      if (k.life <= 0 || k.x < 0 || k.x > CFG.W || k.y < 0 || k.y > CFG.H) {
        knives.splice(i, 1);
        continue;
      }
      const tip = knifeTip(k);
      // A dashing turkey slips straight through a blade: dash i-frames.
      if (turkey.dashTime <= 0 && turkey.invulnerable <= 0 && Math.hypot(tip.x - turkey.x, tip.y - turkey.y) < turkey.r + 6) {
        knives.splice(i, 1);
        hit = true;
        sounds.whoosh();
      }
    } else {
      // Sweeper: a knife swinging on a hook above the kitchen counter.
      k.angle += k.dir * 1.5 * dt;
      if (k.angle > 0.9 || k.angle < -0.9) k.dir *= -1;
      k.x = k.cx + Math.sin(k.angle) * k.len;
      k.y = k.cy + Math.cos(k.angle) * k.len;
      if (turkey.dashTime <= 0 && turkey.invulnerable <= 0 && Math.hypot(k.x - turkey.x, k.y - turkey.y) < turkey.r + 10) {
        hit = true;
        sounds.whoosh();
      }
    }
  }
  return hit;
}

export function drawOven(ctx, oven, time) {
  const glow = 0.55 + Math.sin(time * 5 + oven.phase) * 0.2;
  // Heat zone on the floor in front of the door.
  ctx.fillStyle = `rgba(255, 110, 20, ${0.14 + glow * 0.1})`;
  ctx.beginPath();
  ctx.ellipse(oven.x + oven.w / 2, oven.y + oven.h + 18, oven.w / 2 + 26, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body.
  ctx.fillStyle = '#3a3f46';
  ctx.fillRect(oven.x, oven.y, oven.w, oven.h);
  ctx.fillStyle = '#22252a';
  ctx.fillRect(oven.x + 6, oven.y + 6, oven.w - 12, oven.h - 12);
  // Glowing door window.
  ctx.fillStyle = `rgba(255, ${Math.floor(120 + glow * 80)}, 30, ${glow})`;
  ctx.fillRect(oven.x + 16, oven.y + 22, oven.w - 32, oven.h - 44);
  ctx.strokeStyle = '#c9ced6';
  ctx.lineWidth = 3;
  ctx.strokeRect(oven.x + 16, oven.y + 22, oven.w - 32, oven.h - 44);
  // Knobs + heat waves.
  ctx.fillStyle = '#c9ced6';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.arc(oven.x + 24 + i * 26, oven.y + 12, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = `rgba(255, 140, 40, ${0.5 + glow * 0.3})`;
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const wx = oven.x + 20 + i * 28;
    const wy = oven.y + oven.h + 34 + Math.sin(time * 6 + i * 2) * 4;
    ctx.beginPath();
    ctx.moveTo(wx, wy + 8);
    ctx.quadraticCurveTo(wx + 6, wy, wx, wy - 8);
    ctx.stroke();
  }
}

export function drawKnife(ctx, k, time) {
  ctx.save();
  ctx.translate(k.x, k.y);
  ctx.rotate(k.kind === 'sweeper' ? k.angle + Math.PI / 2 : k.angle);
  // Blade.
  ctx.fillStyle = '#d7dde6';
  ctx.beginPath();
  ctx.moveTo(14, -4); ctx.lineTo(30, 0); ctx.lineTo(14, 4);
  ctx.lineTo(-8, 4); ctx.lineTo(-8, -4);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#8b939e';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(26, 0); ctx.stroke();
  // Handle.
  ctx.fillStyle = '#4a2c14';
  ctx.fillRect(-22, -5, 14, 10);
  ctx.restore();
}
