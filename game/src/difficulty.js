// Dynamic difficulty: the game watches how the run is going and retunes
// the hunters after every stage and every hit, so a struggling player gets
// breathing room and a clean player gets a real chase.
//   hit taken      → one step easier (farmers slower, shorter sight, slower knives)
//   stage cleared without losing a life → one step harder
// Level runs -2..+2; each step is 8% farmer speed, 5% sight range and 6%
// knife pace. The level is shown on the HUD so the tuning never feels hidden.
// makefun anchor d241c7884e055f1e6e5d6e5915b2fd7f72db5a95 round 34315314
import { CFG } from './config.js';

export function createDifficulty() {
  return { level: 0, hits: 0, cleanClears: 0 };
}

export function difficultyMultiplier(d) {
  return 1 + CFG.DIFFICULTY_STEP * d.level;
}

export function difficultyLabel(d) {
  if (d.level <= -2) return 'GENTLE';
  if (d.level < 0) return 'EASIER';
  if (d.level === 0) return 'FAIR';
  if (d.level === 1) return 'SPICY';
  return 'BRUTAL';
}

// Re-apply the current level to the live stage and every hunter in it.
export function applyDifficulty(game) {
  const { stage, difficulty } = game;
  if (!stage) return;
  const mult = difficultyMultiplier(difficulty);
  stage.farmerSpeed = stage.baseFarmerSpeed * mult;
  stage.knifeInterval = Math.max(1.2, stage.baseKnifeInterval * (1 - 0.06 * difficulty.level));
  stage.sightMult = 1 + 0.05 * difficulty.level;
  if (game.farmer) game.farmer.baseSpeed = stage.farmerSpeed;
  for (const f of game.extraFarmers || []) {
    f.baseSpeed = f.baseHunterSpeed * mult;
  }
}

export function noteHit(difficulty) {
  difficulty.hits += 1;
  difficulty.level = Math.max(-CFG.DIFFICULTY_MAX_LEVEL, difficulty.level - 1);
}

export function noteCleanClear(difficulty) {
  difficulty.cleanClears += 1;
  difficulty.level = Math.min(CFG.DIFFICULTY_MAX_LEVEL, difficulty.level + 1);
}
