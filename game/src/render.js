// Scene drawing: ground, walls, obstacles, hiding spots, corn, the exit gate,
// particles and floating score popups. Entity drawing lives with each entity.
import { CFG, PALETTES } from './config.js';
import { drawOven, drawKnife } from './hazards.js';
import { drawTurkey } from './turkey.js';
import { drawFarmer } from './farmer.js';
import { drawPowerup } from './powerups.js';

function drawGround(ctx, stage, time) {
  const pal = PALETTES[stage.index];
  ctx.fillStyle = pal.ground;
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  // Mottle the ground so it is not a flat slab.
  ctx.fillStyle = pal.groundDark;
  for (let i = 0; i < 90; i++) {
    const x = (i * 173) % CFG.W;
    const y = (i * 97) % CFG.H;
    ctx.globalAlpha = 0.16;
    ctx.beginPath();
    ctx.ellipse(x, y, 26 + (i % 5) * 8, 10 + (i % 3) * 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Autumn leaves drifting across the farmyard.
  if (stage.index === 0) {
    ctx.fillStyle = '#d96a1e';
    for (let i = 0; i < 8; i++) {
      const lx = ((i * 211 + time * 22) % (CFG.W + 40)) - 20;
      const ly = 60 + ((i * 137) % 560) + Math.sin(time * 2 + i) * 8;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(time + i);
      ctx.fillRect(-4, -2, 8, 4);
      ctx.restore();
    }
  }
  // Kitchen tiles.
  if (stage.index === 2) {
    ctx.strokeStyle = 'rgba(90, 60, 40, 0.25)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= CFG.W; x += 80) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, CFG.H); ctx.stroke();
    }
    for (let y = 0; y <= CFG.H; y += 80) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(CFG.W, y); ctx.stroke();
    }
  }
  // Dining-room carpet runner down the middle of the table stage.
  if (stage.index === 3) {
    ctx.fillStyle = '#a83226';
    ctx.fillRect(0, 330, CFG.W, 90);
    ctx.fillStyle = '#d9a441';
    ctx.fillRect(0, 330, CFG.W, 6);
    ctx.fillRect(0, 414, CFG.W, 6);
    // Candle glow above the table.
    ctx.fillStyle = 'rgba(255, 215, 106, 0.16)';
    ctx.beginPath();
    ctx.ellipse(640, 345, 260, 70, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Border walls.
  ctx.fillStyle = pal.wall;
  ctx.fillRect(0, 0, CFG.W, 14);
  ctx.fillRect(0, CFG.H - 14, CFG.W, 14);
  ctx.fillRect(0, 0, 14, CFG.H);
  ctx.fillRect(CFG.W - 14, 0, 14, CFG.H);
}

function drawObstacle(ctx, o) {
  if (o.kind === 'crate') {
    ctx.fillStyle = '#a9763c';
    ctx.fillRect(o.x, o.y, o.w, o.h);
    ctx.strokeStyle = '#6e4a22';
    ctx.lineWidth = 3;
    ctx.strokeRect(o.x + 2, o.y + 2, o.w - 4, o.h - 4);
    ctx.beginPath();
    ctx.moveTo(o.x, o.y); ctx.lineTo(o.x + o.w, o.y + o.h);
    ctx.moveTo(o.x + o.w, o.y); ctx.lineTo(o.x, o.y + o.h);
    ctx.stroke();
  } else if (o.kind === 'bale') {
    ctx.fillStyle = '#d9b64a';
    ctx.beginPath(); ctx.roundRect(o.x, o.y, o.w, o.h, 18); ctx.fill();
    ctx.strokeStyle = '#a8892a';
    ctx.lineWidth = 2;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(o.x + 8, o.y + (o.h / 4) * i);
      ctx.lineTo(o.x + o.w - 8, o.y + (o.h / 4) * i);
      ctx.stroke();
    }
  } else if (o.kind === 'fence') {
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(o.x, o.y, o.w, o.h);
    ctx.fillStyle = '#6e4a22';
    for (let y = o.y + 8; y < o.y + o.h; y += 26) ctx.fillRect(o.x, y, o.w, 6);
  } else if (o.kind === 'stall' || o.kind === 'counter') {
    ctx.fillStyle = o.kind === 'stall' ? '#7a4a21' : '#8c6a4a';
    ctx.fillRect(o.x, o.y, o.w, o.h);
    ctx.fillStyle = o.kind === 'stall' ? '#5d3a1c' : '#6e4f33';
    ctx.fillRect(o.x, o.y, o.w, 12);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(o.x + 2, o.y + 2, o.w - 4, o.h - 4);
  } else if (o.kind === 'table') {
    ctx.fillStyle = '#9c6b34';
    ctx.beginPath(); ctx.roundRect(o.x, o.y, o.w, o.h, 10); ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath(); ctx.ellipse(o.x + o.w / 2, o.y + o.h / 2, 22, 12, 0, 0, Math.PI * 2); ctx.fill();
  } else if (o.kind === 'diningtable') {
    // The Thanksgiving table: white cloth, the roast platter waiting.
    ctx.fillStyle = '#6e3b2a';
    ctx.fillRect(o.x, o.y, o.w, o.h);
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath(); ctx.roundRect(o.x + 6, o.y + 6, o.w - 12, o.h - 12, 8); ctx.fill();
    ctx.fillStyle = '#c9a227';
    ctx.beginPath(); ctx.ellipse(o.x + o.w / 2, o.y + o.h / 2, 52, 26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath(); ctx.ellipse(o.x + o.w / 2, o.y + o.h / 2 - 4, 34, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8b64c';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('THE ROAST WAITS…', o.x + o.w / 2, o.y + o.h - 12);
  }
}

function drawHide(ctx, h, time) {
  if (h.kind === 'hay') {
    ctx.fillStyle = '#e0bd4e';
    ctx.beginPath();
    ctx.moveTo(h.x - h.r, h.y + h.r * 0.6);
    ctx.quadraticCurveTo(h.x, h.y - h.r * 1.2, h.x + h.r, h.y + h.r * 0.6);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#b08a2a';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(h.x + i * 14, h.y + h.r * 0.5);
      ctx.quadraticCurveTo(h.x + i * 14 + 4, h.y - h.r * 0.4, h.x + i * 14, h.y - h.r * 0.9);
      ctx.stroke();
    }
  } else if (h.kind === 'bush') {
    ctx.fillStyle = '#4d8a3a';
    for (const [dx, dy, r] of [[-18, 6, 22], [0, -10, 26], [18, 6, 22]]) {
      ctx.beginPath(); ctx.arc(h.x + dx, h.y + dy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#6aa84f';
    ctx.beginPath(); ctx.arc(h.x - 8, h.y - 14, 12, 0, Math.PI * 2); ctx.fill();
  } else {
    // Pantry crate stack to duck behind.
    ctx.fillStyle = '#a9763c';
    ctx.fillRect(h.x - 34, h.y - 20, 68, 40);
    ctx.fillStyle = '#c08a4a';
    ctx.fillRect(h.x - 26, h.y - 44, 52, 26);
    ctx.strokeStyle = '#6e4a22';
    ctx.lineWidth = 2;
    ctx.strokeRect(h.x - 34, h.y - 20, 68, 40);
    ctx.strokeRect(h.x - 26, h.y - 44, 52, 26);
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HIDE', h.x, h.y + h.r + 12);
}

function drawCorn(ctx, corn, time) {
  if (corn.taken) return;
  const bobY = Math.sin(time * 3 + corn.x) * 3;
  // Pulsing pickup ring so corn reads as a collectible at a glance.
  ctx.save();
  ctx.strokeStyle = corn.golden ? 'rgba(255, 215, 106, 0.8)' : 'rgba(247, 201, 72, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(corn.x, corn.y + bobY, (corn.golden ? 20 : 15) + Math.sin(time * 4 + corn.x) * 2, 0, Math.PI * 2);
  ctx.stroke();
  if (corn.golden) {
    ctx.fillStyle = 'rgba(255, 215, 106, 0.25)';
    ctx.beginPath();
    ctx.arc(corn.x, corn.y + bobY, 24, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.save();
  ctx.translate(corn.x, corn.y + bobY);
  ctx.fillStyle = corn.golden ? '#ffd76a' : '#f7c948';
  ctx.beginPath(); ctx.ellipse(0, 0, 9, 15, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d9a41e';
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath(); ctx.arc(i * 4, -4 + Math.abs(i) * 4, 1.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(i * 4, 4 - Math.abs(i) * 2, 1.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#4d8a3a';
  ctx.beginPath(); ctx.ellipse(-7, 10, 5, 9, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(7, 10, 5, 9, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawExit(ctx, stage, time) {
  const e = stage.exit;
  const glow = 0.5 + Math.sin(time * 4) * 0.15;
  ctx.fillStyle = `rgba(168, 224, 99, ${glow * 0.35})`;
  ctx.fillRect(e.x - 10, e.y - 10, e.w + 20, e.h + 20);
  // Light beam above the gate so the exit reads from anywhere in the arena.
  const beam = ctx.createLinearGradient(0, e.y - 70, 0, e.y);
  beam.addColorStop(0, 'rgba(168, 224, 99, 0)');
  beam.addColorStop(1, `rgba(168, 224, 99, ${glow * 0.4})`);
  ctx.fillStyle = beam;
  ctx.fillRect(e.x + 8, e.y - 70, e.w - 16, 70);
  ctx.fillStyle = '#6e4a22';
  ctx.fillRect(e.x, e.y, 10, e.h);
  ctx.fillRect(e.x + e.w - 10, e.y, 10, e.h);
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(e.x, e.y, e.w, 12);
  ctx.fillStyle = '#a8e063';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EXIT ➜', e.x + e.w / 2, e.y + e.h / 2 - 4);
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('FREEDOM', e.x + e.w / 2, e.y + e.h / 2 + 18);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('GATE ▼', e.x + e.w / 2, e.y + e.h + 24);
}

function drawVisionCone(ctx, game, f) {
  const range = f.state === 'chase' ? 380 : CFG.SIGHT_RANGE * (game.stage.sightMult || 1);
  const angle = Math.atan2(f.dir.y, f.dir.x);
  const spread = 0.5;
  ctx.save();
  ctx.fillStyle = f.state === 'chase' ? 'rgba(226, 59, 46, 0.10)' : 'rgba(232, 182, 76, 0.07)';
  ctx.beginPath();
  ctx.moveTo(f.x, f.y);
  ctx.arc(f.x, f.y, range, angle - spread, angle + spread);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawAimLine(ctx, game) {
  const f = game.farmer;
  // Windup aim line: dashed red from farmer to turkey while he aims a throw.
  if (f.windup > 0) {
    ctx.save();
    ctx.strokeStyle = `rgba(226, 59, 46, ${0.5 + Math.sin(game.time * 20) * 0.3})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(f.x, f.y);
    ctx.lineTo(game.turkey.x, game.turkey.y);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawScene(ctx, game, time) {
  const { stage } = game;
  drawGround(ctx, stage, time);
  drawExit(ctx, stage, time);
  for (const h of stage.hides) drawHide(ctx, h, time);
  for (const o of stage.obstacles) drawObstacle(ctx, o);
  for (const oven of stage.ovens) drawOven(ctx, oven, time);
  for (const corn of stage.corn) drawCorn(ctx, corn, time);
  if (stage.golden) drawCorn(ctx, stage.golden, time);
  for (const p of stage.powerups) drawPowerup(ctx, p, time);
  for (const k of game.knives) drawKnife(ctx, k, time);
  for (const k of stage.sweepers) drawKnife(ctx, k, time);
  drawVisionCone(ctx, game, game.farmer);
  for (const f of game.extraFarmers || []) drawVisionCone(ctx, game, f);
  drawAimLine(ctx, game);
  drawTurkey(ctx, game.turkey, time);
  drawFarmer(ctx, game.farmer, time);
  for (const f of game.extraFarmers || []) drawFarmer(ctx, f, time);
  drawParticles(ctx, game);
  drawPopups(ctx, game);
  // Soft vignette for depth.
  const vg = ctx.createRadialGradient(CFG.W / 2, CFG.H / 2, CFG.H * 0.45, CFG.W / 2, CFG.H / 2, CFG.W * 0.62);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(20,10,4,0.22)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, CFG.W, CFG.H);
}

function drawParticles(ctx, game) {
  for (const p of game.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.size, p.size * 0.6, p.rot, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawPopups(ctx, game) {
  ctx.save();
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  for (const p of game.popups) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.restore();
}
