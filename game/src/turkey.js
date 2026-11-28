// The turkey: movement, dash, sneak, pecking corn, and its drawn body.
// All drawing is code — a brown body, fanned tail, red wattle — no borrowed art.
import { CFG } from './config.js';

export function createTurkey(x, y) {
  return {
    x, y, r: CFG.TURKEY_RADIUS,
    vx: 0, vy: 0,
    facing: 1, walkPhase: 0, moving: false,
    sneaking: false, hidden: false,
    stamina: CFG.STAMINA_MAX,
    dashTime: 0, dashCooldown: 0, dashDir: { x: 1, y: 0 },
    invulnerable: 0, peckAnim: 0, peckCooldown: 0,
    // v3 powerup effects, in seconds (shield counts charges, not time).
    effects: { chili: 0, shield: 0, hat: 0 },
  };
}

function clampToArena(t, stage) {
  t.x = Math.max(28, Math.min(CFG.W - 28, t.x));
  t.y = Math.max(28, Math.min(CFG.H - 28, t.y));
}

// Push a circle out of every solid rectangle it overlaps. Returns true on hit.
export function resolveObstacles(t, stage) {
  let hit = false;
  for (const o of stage.obstacles) {
    const cx = Math.max(o.x, Math.min(t.x, o.x + o.w));
    const cy = Math.max(o.y, Math.min(t.y, o.y + o.h));
    const dx = t.x - cx, dy = t.y - cy;
    const d2 = dx * dx + dy * dy;
    if (d2 < t.r * t.r) {
      hit = true;
      const d = Math.sqrt(d2) || 0.001;
      const push = t.r - d;
      if (d2 === 0) { t.y -= push; } else { t.x += (dx / d) * push; t.y += (dy / d) * push; }
    }
  }
  return hit;
}

export function updateTurkey(t, input, stage, dt, sounds) {
  const mv = input.moveVector();
  t.moving = mv.x !== 0 || mv.y !== 0;
  t.sneaking = input.keys.has('sneak') && t.moving;
  if (t.moving) t.facing = mv.x !== 0 ? Math.sign(mv.x) : t.facing;
  t.invulnerable = Math.max(0, t.invulnerable - dt);
  t.peckCooldown = Math.max(0, t.peckCooldown - dt);
  t.peckAnim = Math.max(0, t.peckAnim - dt * 3);
  t.dashCooldown = Math.max(0, t.dashCooldown - dt);
  // Powerup timers tick down; chili also refills stamina faster.
  t.effects.chili = Math.max(0, t.effects.chili - dt);
  t.effects.hat = Math.max(0, t.effects.hat - dt);
  const regen = CFG.STAMINA_REGEN * (t.effects.chili > 0 ? 1.8 : 1);
  t.stamina = Math.min(CFG.STAMINA_MAX, t.stamina + regen * dt);

  if (input.consume('dash') && t.dashCooldown <= 0 && t.stamina >= CFG.DASH_COST && t.moving) {
    t.dashTime = CFG.DASH_TIME;
    t.dashCooldown = CFG.DASH_COOLDOWN;
    t.dashDir = { x: mv.x, y: mv.y };
    t.stamina -= CFG.DASH_COST;
    sounds.dash();
  }

  let speed = CFG.TURKEY_SPEED * (t.sneaking ? CFG.SNEAK_FACTOR : 1);
  if (t.effects.chili > 0) speed *= CFG.CHILI_SPEED;
  let dir = mv;
  if (t.dashTime > 0) {
    t.dashTime -= dt;
    speed = CFG.DASH_SPEED;
    dir = t.dashDir;
  }
  const ox = t.x, oy = t.y;
  t.x += dir.x * speed * dt;
  t.y += dir.y * speed * dt;
  resolveObstacles(t, stage);
  clampToArena(t, stage);
  const moved = Math.hypot(t.x - ox, t.y - oy);
  if (t.moving) {
    const prevPhase = t.walkPhase;
    t.walkPhase += dt * (t.dashTime > 0 ? 26 : 11);
    if (Math.floor(t.walkPhase / Math.PI) !== Math.floor(prevPhase / Math.PI)) sounds.step();
  }
  return moved;
}

// Mouse click (or auto-peck when close) grabs corn. Returns the corn eaten.
// The stage's golden corn is pecked the same way, worth far more.
export function tryPeck(t, input, stage, sounds) {
  let eaten = null;
  const clicked = input.consumeClick();
  const tryOne = (corn) => {
    if (corn.taken) return false;
    const d = Math.hypot(corn.x - t.x, corn.y - t.y);
    const inReach = d < t.r + 26;
    const clickedIt = clicked && Math.hypot(corn.x - input.mouse.clickX, corn.y - input.mouse.clickY) < 46;
    if (inReach && (clickedIt || (d < t.r + 12 && t.peckCooldown <= 0))) {
      corn.taken = true;
      t.peckAnim = 1;
      t.peckCooldown = 0.35;
      if (corn.golden) sounds.golden(); else sounds.pickup();
      eaten = corn;
      return true;
    }
    return false;
  };
  for (const corn of stage.corn) {
    if (tryOne(corn)) break;
  }
  if (!eaten && stage.golden) tryOne(stage.golden);
  return eaten;
}

export function drawTurkey(ctx, t, time) {
  ctx.save();
  ctx.translate(t.x, t.y);
  if (t.invulnerable > 0 && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.45;
  // The title screen draws a fake turkey with no effects object, so read
  // through a fallback instead of assuming the field exists.
  const fx = t.effects || { chili: 0, shield: 0, hat: 0 };
  if (fx.hat > 0) ctx.globalAlpha = Math.min(ctx.globalAlpha, 0.55);
  // Pumpkin shield ring, chili flames and the straw hat on the turkey.
  if (fx.shield > 0) {
    ctx.strokeStyle = 'rgba(255, 159, 28, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 32 + Math.sin(time * 5) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (fx.chili > 0) {
    ctx.fillStyle = 'rgba(255, 90, 46, 0.8)';
    ctx.beginPath();
    ctx.ellipse(-t.facing * 20, 4, 5, 8 + Math.sin(time * 12) * 3, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (fx.hat > 0) {
    ctx.fillStyle = '#e8c95c';
    ctx.beginPath(); ctx.ellipse(0, -24, 15, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -27, 8, 6, 0, 0, Math.PI); ctx.fill();
  }
  const bob = t.moving ? Math.sin(t.walkPhase) * 2 : Math.sin(time * 2) * 1;
  const legSwing = t.moving ? Math.sin(t.walkPhase) * 7 : 0;

  // Fanned tail feathers, spread behind the body.
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.translate(-t.facing * 14, -4);
    ctx.rotate(i * 0.38);
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.ellipse(0, -14, 6, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5d3a1c';
    ctx.beginPath();
    ctx.ellipse(0, -24, 3.5, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Legs.
  ctx.strokeStyle = '#e8862e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-5, 12); ctx.lineTo(-5 + legSwing, 24);
  ctx.moveTo(5, 12); ctx.lineTo(5 - legSwing, 24);
  ctx.stroke();
  // Body.
  ctx.fillStyle = '#7c4a21';
  ctx.beginPath();
  ctx.ellipse(0, bob * 0.4, 22, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#96602e';
  ctx.beginPath();
  ctx.ellipse(-t.facing * 4, 2 + bob * 0.4, 13, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing.
  ctx.fillStyle = '#5d3a1c';
  ctx.beginPath();
  ctx.ellipse(-t.facing * 2, 0, 11, 7, -0.3 * t.facing, 0, Math.PI * 2);
  ctx.fill();
  // Head, beak, wattle, eye.
  const hx = t.facing * 16, hy = -16 + bob * 0.4 - t.peckAnim * 8;
  ctx.fillStyle = '#a8642f';
  ctx.beginPath(); ctx.arc(hx, hy, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.moveTo(hx + t.facing * 8, hy - 1);
  ctx.lineTo(hx + t.facing * 17, hy + 3);
  ctx.lineTo(hx + t.facing * 8, hy + 5);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d92b2b';
  ctx.beginPath(); ctx.ellipse(hx + t.facing * 4, hy + 8, 3, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1c1210';
  ctx.beginPath(); ctx.arc(hx + t.facing * 3, hy - 3, 2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
