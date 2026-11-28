// Powerups: three pickups scattered through every stage. Walk over one to
// grab it — no click needed, so a fleeing turkey can snatch one mid-chase.
//   chili  — hot pepper: +45% run speed for 5s, stamina refills faster.
//   shield — pumpkin shield: blocks the next hit outright, then shatters.
//   hat    — straw hat: the farmer cannot see you at all for 6s.
// makefun anchor d241c7884e055f1e6e5d6e5915b2fd7f72db5a95 round 34315314
import { CFG } from './config.js';

export const POWERUP_DEFS = {
  chili: { label: 'CHILI RUSH!', color: '#ff5a2e', seconds: CFG.CHILI_TIME },
  shield: { label: 'PUMPKIN SHIELD!', color: '#ff9f1c', seconds: 0 },
  hat: { label: 'STRAW HAT — INVISIBLE!', color: '#e8c95c', seconds: CFG.HAT_TIME },
};

// Walk-over pickup. Returns the powerup taken, or null.
export function updatePowerups(turkey, stage, dt, sounds, onPickup) {
  for (const p of stage.powerups) {
    if (p.taken) continue;
    const d = Math.hypot(p.x - turkey.x, p.y - turkey.y);
    if (d < turkey.r + 24) {
      p.taken = true;
      if (p.kind === 'chili') turkey.effects.chili = CFG.CHILI_TIME;
      if (p.kind === 'shield') turkey.effects.shield = 1;
      if (p.kind === 'hat') turkey.effects.hat = CFG.HAT_TIME;
      sounds.powerup();
      if (onPickup) onPickup(p);
      return p;
    }
  }
  return null;
}

// The shield eats one hit instead of a life. Returns true when it saved you.
export function consumeShield(turkey, sounds) {
  if (turkey.effects.shield > 0) {
    turkey.effects.shield = 0;
    turkey.invulnerable = CFG.INVULNERABLE_TIME;
    sounds.shieldBreak();
    return true;
  }
  return false;
}

export function drawPowerup(ctx, p, time) {
  if (p.taken) return;
  const bobY = Math.sin(time * 3 + p.x) * 3;
  ctx.save();
  ctx.translate(p.x, p.y + bobY);
  // Pulsing ring so the pickup reads as a collectible at a glance.
  ctx.strokeStyle = p.kind === 'chili' ? 'rgba(255, 90, 46, 0.7)'
    : p.kind === 'shield' ? 'rgba(255, 159, 28, 0.7)' : 'rgba(232, 201, 92, 0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 20 + Math.sin(time * 4 + p.x) * 2, 0, Math.PI * 2);
  ctx.stroke();
  if (p.kind === 'chili') {
    // Red chili pepper, curved with a green stem.
    ctx.fillStyle = '#e23b2e';
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.quadraticCurveTo(2, -14, 12, 2);
    ctx.quadraticCurveTo(4, 12, -8, 10);
    ctx.quadraticCurveTo(-14, 4, -10, -4);
    ctx.fill();
    ctx.strokeStyle = '#4d8a3a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(10, -2);
    ctx.quadraticCurveTo(16, -10, 12, -14);
    ctx.stroke();
  } else if (p.kind === 'shield') {
    // Little pumpkin with a face: the shield pickup.
    ctx.fillStyle = '#ff9f1c';
    ctx.beginPath(); ctx.ellipse(0, 0, 13, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d96a1e';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 0, 6, 11, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#2b1a08';
    ctx.beginPath(); ctx.arc(-4, -2, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(4, -2, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 4, 3, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.strokeStyle = '#4d8a3a';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(2, -16); ctx.stroke();
  } else {
    // Straw hat: brim + dome, the invisibility pickup.
    ctx.fillStyle = '#e8c95c';
    ctx.beginPath(); ctx.ellipse(0, 2, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -3, 9, 7, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#8a6d1f';
    ctx.fillRect(-9, -4, 18, 3);
  }
  ctx.restore();
}
