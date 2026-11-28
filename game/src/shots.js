// Screenshot scenes: ?shot=title|action|kitchen|table|end (with ?seed= for a
// fixed layout) poses the real game in a deterministic state so each
// screenshot is a genuine render of the game itself, never a composite.
// makefun anchor d241c7884e055f1e6e5d6e5915b2fd7f72db5a95 round 34315314
import { CFG } from './config.js';

export function applyShot(game, hooks) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot') || params.get('scene');
  if (!shot) return;
  const seed = Number(params.get('seed') || '1');
  let s = seed * 2654435761 % 4294967296;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };

  if (shot === 'title') {
    game.state = 'title';
    game.best = 1250;
    return;
  }
  if (shot === 'action' || shot === 'play') {
    hooks.startRun();
    const g = game;
    g.turkey.x = 430; g.turkey.y = 430;
    g.turkey.stamina = 62;
    // Posed 300px from the farmer with a 0.9s shot window: the chase closes
    // in but cannot reach the turkey before the screenshot lands, so the pose
    // holds without any special-casing.
    g.farmer.x = 720; g.farmer.y = 330;
    g.farmer.state = 'chase';
    g.farmer.lastSeen = { x: g.turkey.x, y: g.turkey.y };
    g.score = 480; g.corn = 6; g.distance = 214;
    g.alert = 86;
    g.stageIntro = 0;
    // v3 cover: the chili powerup is grabbed mid-chase and the onboarding
    // hint bar is showing, so the new systems read in the first screenshot.
    g.turkey.effects.chili = 4.2;
    g.playTime = 3;
    g.guide.tipIndex = 1;
    // A couple of corn already pecked, one knife mid-flight for drama.
    g.stage.corn[0].taken = true;
    g.stage.corn[1].taken = true;
    g.knives.push({
      kind: 'thrown', x: 660, y: 330, vx: -260, vy: 40,
      angle: 2.6, spin: 9, life: 2, r: 14,
    });
    return;
  }
  if (shot === 'kitchen') {
    hooks.loadStage(2);
    game.state = 'play';
    game.turkey.x = 420; game.turkey.y = 520;
    game.turkey.stamina = 45;
    game.turkey.effects.shield = 1;
    game.farmer.x = 700; game.farmer.y = 380;
    game.farmer.state = 'chase';
    game.farmer.lastSeen = { x: game.turkey.x, y: game.turkey.y };
    game.score = 1130; game.corn = 14; game.distance = 486;
    game.alert = 100;
    game.stageIntro = 0;
    game.lives = 2;
    game.stage.corn[0].taken = true;
    game.stage.corn[1].taken = true;
    game.stage.corn[2].taken = true;
    game.knives.push({
      kind: 'thrown', x: 620, y: 400, vx: -280, vy: 30,
      angle: 2.7, spin: 9, life: 2, r: 14,
    });
    return;
  }
  if (shot === 'table') {
    // The stage-4 finale: chef boss and farmhand closing in on the turkey
    // at the Thanksgiving table, dinner-bell timer ticking, shield up.
    hooks.loadStage(3);
    game.state = 'play';
    game.turkey.x = 300; game.turkey.y = 560;
    game.turkey.stamina = 55;
    game.turkey.effects.shield = 1;
    game.farmer.x = 560; game.farmer.y = 500;
    game.farmer.state = 'chase';
    game.farmer.lastSeen = { x: game.turkey.x, y: game.turkey.y };
    game.extraFarmers[0].x = 480; game.extraFarmers[0].y = 240;
    game.extraFarmers[0].state = 'chase';
    game.extraFarmers[0].lastSeen = { x: game.turkey.x, y: game.turkey.y };
    game.extraFarmers[1].x = 900; game.extraFarmers[1].y = 620;
    game.extraFarmers[1].state = 'chase';
    game.extraFarmers[1].lastSeen = { x: game.turkey.x, y: game.turkey.y };
    game.score = 1640; game.corn = 17; game.distance = 690;
    game.alert = 100;
    game.stageIntro = 0;
    game.lives = 2;
    game.finaleTime = 42;
    game.stage.corn[0].taken = true;
    game.stage.corn[1].taken = true;
    game.knives.push({
      kind: 'thrown', x: 520, y: 480, vx: -260, vy: 40,
      angle: 2.6, spin: 9, life: 2, r: 14,
    });
    return;
  }
  if (shot === 'end' || shot === 'escaped') {
    // (Bug fix: the old end shot set stageIndex 2 while stage 0 was loaded,
    // so the end screen's stage data and its index disagreed. The finale
    // stage is loaded for real now.)
    hooks.loadStage(3);
    game.stagesCleared = 4;
    game.score = 2340;
    game.corn = 22;
    game.distance = 918;
    game.endKind = 'escaped';
    game.state = 'end';
    game.best = Math.max(game.best, 2340);
    return;
  }
  if (shot === 'caught') {
    hooks.startRun();
    game.score = 640;
    game.corn = 9;
    game.distance = 388;
    game.lives = 0;
    game.endKind = 'caught';
    game.state = 'end';
    return;
  }
  void rnd;
  void CFG;
}
