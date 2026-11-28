// Onboarding: the first run's first stage teaches while the player plays.
// A hint bar rides along the bottom for the opening 10 seconds, rotating
// one short instruction every 2.5s; it steps aside for urgent advice —
// dash when the farmer is chasing, hide when a haystack is near, and a
// reminder to keep moving once the player has stood still too long.
// makefun anchor d241c7884e055f1e6e5d6e5915b2fd7f72db5a95 round 34315314
import { CFG } from './config.js';

const TIPS = [
  'WASD / ARROWS — run for the green EXIT gate!',
  'SPACE — dash! A dash slips straight through a flying knife.',
  'SHIFT — sneak: slower, but the farmer spots you much later.',
  'Hide in the hay — the farmer loses your trail.',
  'Walk over corn to peck it — chain pecks for a x2 / x3 combo.',
  'Chili = speed! Pumpkin = shield! Straw hat = invisible!',
];

export function createGuide() {
  return { active: false, tipIndex: 0, tipTimer: 0, idleTime: 0 };
}

export function updateGuide(guide, game, dt) {
  const firstRun = game.runs <= 1 && game.stageIndex === 0 && game.state === 'play';
  guide.active = firstRun && game.playTime < CFG.GUIDE_TIME;
  if (!guide.active) return;
  guide.tipTimer += dt;
  if (guide.tipTimer >= CFG.GUIDE_ROTATE) {
    guide.tipTimer = 0;
    guide.tipIndex = (guide.tipIndex + 1) % TIPS.length;
  }
  if (game.turkey && game.turkey.moving) guide.idleTime = 0;
  else guide.idleTime += dt;
}

export function guideText(guide, game) {
  if (!guide.active) return null;
  if (game.farmer && game.farmer.state === 'chase') return 'HE SEES YOU — dash away! [SPACE]';
  if (game.turkey && game.turkey.hidden) return 'Hidden! Wait for him to wander off…';
  if (guide.idleTime > 3) return 'Keep moving — the EXIT gate is top right!';
  return TIPS[guide.tipIndex];
}

export function drawGuide(ctx, guide, game) {
  const text = guideText(guide, game);
  if (!text) return;
  ctx.save();
  ctx.fillStyle = 'rgba(28, 16, 8, 0.78)';
  ctx.beginPath();
  ctx.roundRect(CFG.W / 2 - 320, CFG.H - 52, 640, 36, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 182, 76, 0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★ ' + text, CFG.W / 2, CFG.H - 33);
  ctx.restore();
}
