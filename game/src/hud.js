// HUD and screens: the top bar (score, distance, lives, stage, alert meter,
// dash stamina), and the title / pause / stage-clear / end screens.
import { CFG, STAGE_NAMES, STAGE_SUBTITLES } from './config.js';
import { drawTurkey } from './turkey.js';

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -3, -5, -10, 0, -5);
  ctx.bezierCurveTo(5, -10, 9, -3, 0, 5);
  ctx.closePath();
  ctx.fillStyle = filled ? '#e23b2e' : '#4a3430';
  ctx.fill();
  ctx.restore();
}

function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(28, 16, 8, ${alpha})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 182, 76, 0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function drawHUD(ctx, game) {
  const { turkey, farmer } = game;
  ctx.save();
  panel(ctx, 12, 10, 560, 56, 0.72);
  ctx.fillStyle = '#f5d98a';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`SCORE ${game.score}`, 28, 30);
  ctx.fillText(`CORN ${game.corn}`, 200, 30);
  ctx.fillText(`DIST ${Math.floor(game.distance)}m`, 310, 30);
  ctx.fillText(`STAGE ${game.stageIndex + 1}/${STAGE_NAMES.length}`, 452, 30);

  // Lives as drawn hearts.
  for (let i = 0; i < CFG.LIVES; i++) drawHeart(ctx, 600 + i * 26, 38, 20, i < game.lives);

  // Dinner-bell timer on the finale stage: big, red when it runs low.
  if (game.stageIndex === 3) {
    const t = Math.max(0, Math.ceil(game.finaleTime));
    const urgent = t <= 15;
    ctx.fillStyle = urgent && Math.sin(game.time * 8) > 0 ? '#e23b2e' : '#ffd76a';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`🔔 DINNER BELL ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`, CFG.W / 2, 108);
    if (game.bellRung) {
      ctx.fillStyle = '#e23b2e';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('THE BELL RANG — THEY ARE ALL FASTER NOW!', CFG.W / 2, 132);
    }
  }

  // Active powerup effects, with seconds left, under the stamina bar.
  const chips = [];
  if (turkey.effects.chili > 0) chips.push(`🌶 CHILI ${Math.ceil(turkey.effects.chili)}s`);
  if (turkey.effects.shield > 0) chips.push('🎃 SHIELD');
  if (turkey.effects.hat > 0) chips.push(`🎩 HIDDEN ${Math.ceil(turkey.effects.hat)}s`);
  if (chips.length > 0) {
    ctx.fillStyle = 'rgba(28,16,8,0.72)';
    ctx.beginPath();
    ctx.roundRect(12, 96, 20 + chips.join('   ').length * 8.4, 24, 8);
    ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(chips.join('   '), 24, 108);
  }
  // Dynamic difficulty label, so the retuning is visible, never hidden.
  // Bottom-right: the top-right corner belongs to the exit gate.
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`DIFFICULTY: ${game.difficultyLabel}`, CFG.W - 14, CFG.H - 30);

  // Alert meter: how close the farmer is to spotting you.
  const ax = CFG.W - 322, ay = 16;
  panel(ctx, ax, ay, 310, 44, 0.72);
  ctx.fillStyle = '#f5d98a';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(farmer.state === 'chase' ? 'SPOTTED!' : 'ALERT', ax + 12, ay + 22);
  const alertW = 190 * Math.min(1, game.alert / 100);
  ctx.fillStyle = farmer.state === 'chase' ? '#e23b2e' : '#e8b64c';
  ctx.fillRect(ax + 86, ay + 13, alertW, 18);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.strokeRect(ax + 86, ay + 13, 190, 18);

  // Dash stamina bar under the top-left panel.
  ctx.fillStyle = 'rgba(28,16,8,0.72)';
  ctx.beginPath();
  ctx.roundRect(12, 74, 220, 16, 8);
  ctx.fill();
  const lowStamina = turkey.stamina <= 30 && Math.sin(game.time * 10) > 0;
  ctx.fillStyle = lowStamina ? '#e23b2e' : (turkey.stamina > 30 ? '#7fc94f' : '#e8b64c');
  ctx.beginPath();
  ctx.roundRect(14, 76, 216 * (turkey.stamina / CFG.STAMINA_MAX), 12, 6);
  ctx.fill();
  ctx.fillStyle = '#f5d98a';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('DASH  [SPACE]', 240, 82);
  if (game.combo > 1) {
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(`COMBO x${Math.min(game.combo, 3)}`, 380, 82);
  }
  if (turkey.hidden) {
    ctx.fillStyle = '#a8e063';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HIDDEN IN THE HAY — the farmer lost you!', CFG.W / 2, 210);
  }
  // Stage intro banner for the first seconds of a stage.
  if (game.stageIntro > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, game.stageIntro);
    panel(ctx, CFG.W / 2 - 300, 116, 600, 84, 0.85);
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`STAGE ${game.stageIndex + 1} — ${STAGE_NAMES[game.stageIndex].toUpperCase()}`, CFG.W / 2, 148);
    ctx.fillStyle = '#ffe9b0';
    ctx.font = '18px sans-serif';
    ctx.fillText(STAGE_SUBTITLES[game.stageIndex], CFG.W / 2, 180);
    ctx.restore();
  }
  ctx.restore();
}

function centered(ctx, text, y, font, color) {
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, CFG.W / 2, y);
}

export function drawTitle(ctx, game, time) {
  ctx.save();
  ctx.fillStyle = 'rgba(30, 14, 4, 0.55)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  const bounce = Math.sin(time * 3) * 6;
  ctx.save();
  ctx.translate(CFG.W / 2, 138 + bounce);
  ctx.scale(2.4, 2.4);
  drawTurkey(ctx, { x: 0, y: 0, facing: 1, moving: false, walkPhase: 0, invulnerable: 0, peckAnim: 0 }, time);
  ctx.restore();
  centered(ctx, 'TURKEY RUN', 260, 'bold 84px sans-serif', '#ffd76a');
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 2;
  centered(ctx, 'The Great Thanksgiving Escape', 322, 'italic bold 30px sans-serif', '#ffe9b0');
  centered(ctx, 'Thanksgiving is tomorrow. The farmer has the oven on and the carving', 392, '20px sans-serif', '#fff');
  centered(ctx, 'knife out. Run the farmyard, the barn and the kitchen — then past the chef at the Thanksgiving table!', 420, '20px sans-serif', '#fff');
  centered(ctx, 'NEW IN v3: 4 stages, powerups, and a dinner bell — escape before it rings!', 446, 'bold 19px sans-serif', '#a8e063');
  panel(ctx, CFG.W / 2 - 430, 460, 860, 148, 0.85);
  centered(ctx, 'WASD / ARROWS — run      SPACE — dash      SHIFT — sneak', 492, 'bold 19px sans-serif', '#ffe9b0');
  centered(ctx, 'CLICK corn to peck it — chain pecks for a x2/x3 combo, golden corn is worth 100', 520, '19px sans-serif', '#fff');
  centered(ctx, '🌶 chili = speed   🎃 pumpkin = shield   🎩 straw hat = invisible — just walk over them', 546, '19px sans-serif', '#fff');
  centered(ctx, 'Dash through a flying knife to dodge it — hide in hay to break the chase', 572, '19px sans-serif', '#fff');
  centered(ctx, 'P — pause      R — restart      M — mute', 596, '19px sans-serif', '#fff');
  centered(ctx, '▶  Press ENTER or CLICK to start running', 640, 'bold 24px sans-serif', '#ffd76a');
  if (game.best > 0) centered(ctx, `Best escape score: ${game.best}`, 678, '20px sans-serif', '#ffe9b0');
  ctx.restore();
}

export function drawPause(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 10, 4, 0.6)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  centered(ctx, 'PAUSED', CFG.H / 2 - 40, 'bold 64px sans-serif', '#ffd76a');
  centered(ctx, 'P to resume  •  R to restart  •  M to mute', CFG.H / 2 + 30, '22px sans-serif', '#fff');
  ctx.restore();
}

export function drawStageClear(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 10, 4, 0.55)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  centered(ctx, `${STAGE_NAMES[game.stageIndex]} CLEARED!`, 300, 'bold 56px sans-serif', '#a8e063');
  centered(ctx, `+${CFG.STAGE_CLEAR_POINTS} points — the farmer is fuming.`, 370, '24px sans-serif', '#fff');
  centered(ctx, `Next: ${STAGE_NAMES[game.stageIndex + 1]} — ${STAGE_SUBTITLES[game.stageIndex + 1]}`, 420, '20px sans-serif', '#ffe9b0');
  centered(ctx, 'Press ENTER to keep running', 500, 'bold 24px sans-serif', '#ffd76a');
  ctx.restore();
}

export function drawEnd(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 10, 4, 0.68)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  if (game.endKind === 'escaped') {
    centered(ctx, 'ESCAPED!', 210, 'bold 72px sans-serif', '#a8e063');
    centered(ctx, 'Out the back gate, feathers intact — no Thanksgiving dinner today!', 290, '24px sans-serif', '#fff');
  } else {
    centered(ctx, 'CAUGHT!', 210, 'bold 72px sans-serif', '#e23b2e');
    centered(ctx, 'The farmer got you… but every great escape deserves a second try.', 290, '24px sans-serif', '#fff');
  }
  panel(ctx, CFG.W / 2 - 260, 340, 520, 190, 0.88);
  centered(ctx, `FINAL SCORE   ${game.score}`, 380, 'bold 30px sans-serif', '#ffd76a');
  centered(ctx, `Distance run: ${Math.floor(game.distance)}m      Corn pecked: ${game.corn}`, 430, '22px sans-serif', '#fff');
  centered(ctx, `Stages cleared: ${game.stagesCleared} / ${STAGE_NAMES.length}      Best: ${Math.max(game.best, game.score)}`, 470, '22px sans-serif', '#fff');
  centered(ctx, '▶  Press R or CLICK to run again', 590, 'bold 26px sans-serif', '#ffd76a');
  ctx.restore();
}
