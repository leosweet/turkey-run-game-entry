// Turkey Run — game orchestration: the state machine (title → play → pause →
// stage-clear → end), scoring, lives, the farmer's knife throws, powerups,
// dynamic difficulty, the onboarding guide, the Thanksgiving-table finale,
// and the glue between input, turkey, farmers, hazards, stages and rendering.
// makefun anchor d241c7884e055f1e6e5d6e5915b2fd7f72db5a95 round 34315314
import { CFG, STAGE_NAMES } from './config.js';
import { createInput } from './input.js';
import { createSoundBank } from './audio.js';
import { createTurkey, updateTurkey, tryPeck } from './turkey.js';
import { createFarmer, updateFarmer } from './farmer.js';
import { createThrownKnife, updateOvens, updateKnives } from './hazards.js';
import { buildStage, turkeyInExit, turkeyHidden } from './stages.js';
import { drawScene } from './render.js';
import { drawHUD, drawTitle, drawPause, drawStageClear, drawEnd } from './hud.js';
import { applyShot } from './shots.js';
import { updatePowerups, consumeShield, POWERUP_DEFS } from './powerups.js';
import {
  createDifficulty, difficultyLabel, applyDifficulty, noteHit, noteCleanClear,
} from './difficulty.js';
import { createGuide, updateGuide, drawGuide } from './guide.js';

export function createGame(canvas) {
  const ctx = canvas.getContext('2d');
  const input = createInput(canvas);
  const sounds = createSoundBank();
  let best = 0;
  try { best = Number(window.localStorage.getItem(CFG.BEST_KEY)) || 0; } catch { best = 0; }

  const game = {
    canvas, ctx, input, sounds,
    state: 'title', // title | play | pause | stageclear | end
    endKind: null,
    stageIndex: 0, stage: null, turkey: null, farmer: null,
    extraFarmers: [],
    knives: [], particles: [], popups: [],
    score: 0, corn: 0, distance: 0, distAcc: 0,
    lives: CFG.LIVES, stagesCleared: 0, alert: 0,
    best, time: 0, shake: 0, throwTimer: 0,
    combo: 0, comboTimer: 0, pendingThrow: false, flash: 0, stageIntro: 0,
    // v3: dynamic difficulty, onboarding guide, finale timer.
    difficulty: createDifficulty(),
    difficultyLabel: 'FAIR',
    guide: createGuide(),
    runs: 0, playTime: 0,
    finaleTime: 0, bellRung: false, livesLostThisStage: 0,
  };

  function saveBest() {
    if (game.score > game.best) {
      game.best = game.score;
      try { window.localStorage.setItem(CFG.BEST_KEY, String(game.best)); } catch { /* storage unavailable */ }
    }
  }

  function resetHunter(f, start) {
    f.x = start.x;
    f.y = start.y;
    f.state = 'patrol';
    f.patrolIndex = 0;
    f.lastSeen = { x: start.x, y: start.y };
    f.searchTime = 0;
    f.scanTime = 0;
    f.enraged = 0;
    f.winded = 0;
    f.chaseTime = 0;
    f.windup = 0;
    f.throwCooldown = 1.6;
  }

  function loadStage(index) {
    game.stageIndex = index;
    game.stage = buildStage(index);
    game.turkey = createTurkey(game.stage.playerStart.x, game.stage.playerStart.y);
    game.farmer = createFarmer(
      game.stage.farmerStart.x, game.stage.farmerStart.y,
      game.stage.patrol, game.stage.farmerSpeed,
    );
    // The finale brings extra hunters: the chef boss and a farmhand.
    game.extraFarmers = (game.stage.extraFarmers || []).map((spec) => {
      const f = createFarmer(spec.x, spec.y, spec.patrol, spec.speed, spec.kind);
      f.baseHunterSpeed = spec.speed;
      return f;
    });
    game.knives = [];
    game.alert = 0;
    game.throwTimer = 1.5;
    game.pendingThrow = false;
    game.combo = 0;
    game.comboTimer = 0;
    game.stageIntro = 2.6;
    game.finaleTime = game.stage.finaleTime || 0;
    game.bellRung = false;
    game.livesLostThisStage = 0;
    applyDifficulty(game);
    game.difficultyLabel = difficultyLabel(game.difficulty);
  }

  function startRun() {
    game.score = 0;
    game.corn = 0;
    game.distance = 0;
    game.distAcc = 0;
    game.lives = CFG.LIVES;
    game.stagesCleared = 0;
    game.particles = [];
    game.popups = [];
    game.difficulty = createDifficulty();
    game.difficultyLabel = difficultyLabel(game.difficulty);
    game.guide = createGuide();
    game.runs += 1;
    game.playTime = 0;
    loadStage(0);
    game.state = 'play';
    sounds.ensure();
    sounds.gobble();
  }

  function burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      game.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
        size: 3 + Math.random() * 5, rot: Math.random() * Math.PI,
        color, life: 0.7 + Math.random() * 0.4, maxLife: 1.1,
      });
    }
  }

  function popup(x, y, text, color) {
    game.popups.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
  }

  function loseLife(reason) {
    if (game.turkey.invulnerable > 0 || game.state !== 'play') return;
    // The pumpkin shield eats one hit instead of a life.
    if (consumeShield(game.turkey, sounds)) {
      game.shake = 8;
      burst(game.turkey.x, game.turkey.y, '#ff9f1c', 14, 150);
      popup(game.turkey.x, game.turkey.y - 40, 'SHIELD SAVED YOU!', '#ff9f1c');
      return;
    }
    game.lives -= 1;
    game.livesLostThisStage += 1;
    game.turkey.invulnerable = CFG.INVULNERABLE_TIME;
    game.shake = 14;
    game.flash = 0.4;
    burst(game.turkey.x, game.turkey.y, '#f5d98a', 16, 180);
    burst(game.turkey.x, game.turkey.y, '#8a5a2b', 10, 120);
    sounds.hurt();
    popup(game.turkey.x, game.turkey.y - 40, reason === 'caught' ? 'CAUGHT!' : 'OUCH!', '#e23b2e');
    // A hit makes the game kinder: one difficulty step down, applied live.
    noteHit(game.difficulty);
    applyDifficulty(game);
    game.difficultyLabel = difficultyLabel(game.difficulty);
    if (game.lives <= 0) {
      game.endKind = 'caught';
      game.state = 'end';
      saveBest();
      return;
    }
    // Respawning at the stage start costs the run's momentum, not the stage.
    // (Bug fix: the old respawn left the farmer enraged, winded or mid-windup
    // from the chase that just killed you, so the next life could start with
    // a knife already in the air. Every hunter fully resets now.)
    const s = game.stage.playerStart;
    game.turkey.x = s.x;
    game.turkey.y = s.y;
    game.turkey.stamina = CFG.STAMINA_MAX;
    game.turkey.effects = { chili: 0, shield: 0, hat: 0 };
    resetHunter(game.farmer, game.stage.farmerStart);
    game.extraFarmers.forEach((f, i) => resetHunter(f, game.stage.extraFarmers[i]));
    game.knives = [];
    game.pendingThrow = false;
    game.alert = 0;
  }

  function clearStage() {
    game.score += CFG.STAGE_CLEAR_POINTS;
    game.stagesCleared += 1;
    if (game.stageIndex >= STAGE_NAMES.length - 1) {
      game.score += CFG.ESCAPE_BONUS;
      game.endKind = 'escaped';
      game.state = 'end';
      sounds.fanfare();
      saveBest();
      return;
    }
    // A clean stage (no life lost) makes the game spicier next stage.
    if (game.livesLostThisStage === 0) {
      noteCleanClear(game.difficulty);
      applyDifficulty(game);
      game.difficultyLabel = difficultyLabel(game.difficulty);
    }
    game.state = 'stageclear';
    sounds.stageClear();
  }

  function updatePlay(dt) {
    const { turkey, farmer, stage } = game;
    if (input.consume('pause')) { game.state = 'pause'; return; }
    if (input.consume('restart')) { startRun(); return; }
    if (input.consume('mute')) sounds.toggleMute();
    game.playTime += dt;

    const moved = updateTurkey(turkey, input, stage, dt, sounds);
    game.distance += moved / 50;
    game.distAcc += moved;
    while (game.distAcc >= 50) { game.distAcc -= 50; game.score += 1; }
    game.stageIntro = Math.max(0, game.stageIntro - dt);
    updateGuide(game.guide, game, dt);
    if (game.comboTimer > 0) {
      game.comboTimer -= dt;
      if (game.comboTimer <= 0) game.combo = 0;
    }
    if (turkey.dashTime > 0 && Math.random() < 0.5) {
      game.particles.push({
        x: turkey.x, y: turkey.y + 18, vx: -turkey.dashDir.x * 40, vy: -20,
        size: 4, rot: 0, color: '#d9c9a8', life: 0.4, maxLife: 0.4,
      });
    }

    // Powerups: walk over one to grab it, +50 points and its effect.
    const picked = updatePowerups(turkey, stage, dt, sounds);
    if (picked) {
      game.score += CFG.POWERUP_POINTS;
      popup(turkey.x, turkey.y - 40, `${POWERUP_DEFS[picked.kind].label} +${CFG.POWERUP_POINTS}`, POWERUP_DEFS[picked.kind].color);
      burst(turkey.x, turkey.y, POWERUP_DEFS[picked.kind].color, 10, 110);
    }

    turkey.hidden = turkeyHidden(turkey, stage) || turkey.effects.hat > 0;
    const event = updateFarmer(farmer, turkey, stage, dt, sounds);
    if (event === 'spotted') game.alert = 100;
    for (const f of game.extraFarmers) {
      const ev = updateFarmer(f, turkey, stage, dt, sounds);
      if (ev === 'spotted') game.alert = 100;
    }
    const anyChase = farmer.state === 'chase'
      || game.extraFarmers.some((f) => f.state === 'chase');
    game.alert = anyChase
      ? Math.min(100, game.alert + 40 * dt)
      : Math.max(0, game.alert - 30 * dt);

    // The farmer hurls a carving knife when he is chasing or close — but he
    // telegraphs it first: a 0.45s windup (raised arm, aim line, tick sound)
    // so the throw is dodgeable instead of a cheap hit from off-screen.
    game.throwTimer -= dt;
    const farmerDist = Math.hypot(turkey.x - farmer.x, turkey.y - farmer.y);
    const wantThrow = game.throwTimer <= 0 && (farmer.state === 'chase' || farmerDist < 480);
    if (wantThrow && !game.pendingThrow && farmer.windup <= 0) {
      farmer.windup = 0.45;
      game.pendingThrow = true;
      sounds.telegraph();
    } else if (game.pendingThrow && farmer.windup <= 0) {
      game.pendingThrow = false;
      game.throwTimer = stage.knifeInterval;
      game.knives.push(createThrownKnife(
        farmer.x, farmer.y, turkey.x, turkey.y, 430 + game.stageIndex * 25,
      ));
      sounds.whoosh();
    }

    const eaten = tryPeck(turkey, input, stage, sounds);
    if (eaten) {
      game.corn += 1;
      if (eaten.golden) {
        // Golden corn: big points, restores stamina, breaks the combo chain.
        game.score += CFG.GOLDEN_CORN_POINTS;
        turkey.stamina = Math.min(CFG.STAMINA_MAX, turkey.stamina + 30);
        game.combo = 0;
        game.comboTimer = 0;
        popup(eaten.x, eaten.y - 24, `+${CFG.GOLDEN_CORN_POINTS} GOLDEN!`, '#ffd76a');
        burst(eaten.x, eaten.y, '#ffd76a', 14, 130);
      } else {
        // Corn chain: pecks within 4s of each other build a x2/x3 multiplier.
        game.combo = game.comboTimer > 0 ? game.combo + 1 : 1;
        game.comboTimer = CFG.COMBO_WINDOW;
        const mult = Math.min(game.combo, 3);
        const pts = CFG.CORN_POINTS * mult;
        game.score += pts;
        popup(eaten.x, eaten.y - 24, mult > 1 ? `+${pts} x${mult}` : `+${pts}`, '#ffd76a');
        burst(eaten.x, eaten.y, '#f7c948', 8, 90);
      }
    }

    if (updateOvens(stage.ovens, turkey, dt, sounds)) loseLife('oven');
    if (game.state !== 'play') return;
    if (updateKnives(game.knives, turkey, stage, dt, sounds)) loseLife('knife');
    if (game.state !== 'play') return;
    // The kitchen/barn sweepers finally run: v1 built them but never updated
    // or drew them, so the swinging blade was a decoration. No longer.
    if (updateKnives(stage.sweepers, turkey, stage, dt, sounds)) loseLife('knife');
    if (game.state !== 'play') return;
    // Near miss: a thrown knife that whistles past within 80px and keeps
    // flying earns a small bonus — dodging well should pay.
    for (const k of game.knives) {
      if (k.kind !== 'thrown' || k.nearMissed) continue;
      const d = Math.hypot(k.x - turkey.x, k.y - turkey.y);
      k.minDist = Math.min(k.minDist ?? Infinity, d);
      if (k.minDist < 80 && d > k.minDist + 40) {
        k.nearMissed = true;
        game.score += CFG.NEAR_MISS_POINTS;
        popup(turkey.x, turkey.y - 40, `CLOSE! +${CFG.NEAR_MISS_POINTS}`, '#a8e063');
        sounds.nearMiss();
      }
    }

    // The finale's dinner bell: when the timer runs out every hunter runs
    // faster for the rest of the stage. Escape before it rings.
    if (game.stageIndex === 3 && !game.bellRung) {
      game.finaleTime -= dt;
      if (game.finaleTime <= 0) {
        game.finaleTime = 0;
        game.bellRung = true;
        sounds.bell();
        popup(turkey.x, turkey.y - 60, 'DINNER BELL!', '#e23b2e');
        for (const f of [game.farmer, ...game.extraFarmers]) {
          f.enraged = 999;
          f.baseSpeed *= CFG.FINALE_BELL_SPEED;
        }
      }
    }

    const caught = Math.hypot(turkey.x - farmer.x, turkey.y - farmer.y) < turkey.r + farmer.r - 10
      || game.extraFarmers.some(
        (f) => Math.hypot(turkey.x - f.x, turkey.y - f.y) < turkey.r + f.r - 10,
      );
    if (caught) loseLife('caught');
    if (game.state !== 'play') return;

    if (turkeyInExit(turkey, stage)) clearStage();
  }

  function update(dt) {
    game.time += dt;
    for (const p of game.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      p.life -= dt;
    }
    game.particles = game.particles.filter((p) => p.life > 0);
    for (const p of game.popups) { p.y -= 34 * dt; p.life -= dt; }
    game.popups = game.popups.filter((p) => p.life > 0);
    game.shake = Math.max(0, game.shake - dt * 30);
    game.flash = Math.max(0, game.flash - dt * 1.4);

    if (game.state === 'title') {
      if (input.consume('confirm') || input.consumeClick()) startRun();
      if (input.consume('mute')) sounds.toggleMute();
    } else if (game.state === 'play') {
      updatePlay(dt);
    } else if (game.state === 'pause') {
      if (input.consume('pause') || input.consume('confirm')) game.state = 'play';
      if (input.consume('restart')) startRun();
      if (input.consume('mute')) sounds.toggleMute();
    } else if (game.state === 'stageclear') {
      if (input.consume('confirm') || input.consumeClick()) {
        loadStage(game.stageIndex + 1);
        game.state = 'play';
        sounds.gobble();
      }
      if (input.consume('restart')) startRun();
    } else if (game.state === 'end') {
      if (input.consume('restart') || input.consume('confirm') || input.consumeClick()) {
        game.state = 'title';
        loadStage(0);
      }
    }
    input.endFrame();
  }

  function render() {
    const { ctx } = game;
    ctx.save();
    if (game.shake > 0) {
      ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
    }
    drawScene(ctx, game, game.time);
    if (game.flash > 0) {
      ctx.fillStyle = `rgba(226, 59, 46, ${game.flash * 0.5})`;
      ctx.fillRect(0, 0, CFG.W, CFG.H);
    }
    ctx.restore();
    if (game.state === 'play' || game.state === 'pause') {
      drawHUD(ctx, game);
      drawGuide(ctx, game.guide, game);
    }
    if (game.state === 'title') drawTitle(ctx, game, game.time);
    if (game.state === 'pause') drawPause(ctx);
    if (game.state === 'stageclear') drawStageClear(ctx, game);
    if (game.state === 'end') drawEnd(ctx, game);
    const status = document.getElementById('status');
    if (status) {
      status.textContent = `Turkey Run, ${STAGE_NAMES[game.stageIndex]}, score ${game.score}, `
        + `${game.lives} lives, ${game.state}`;
    }
  }

  let last = 0;
  function frame(ts) {
    const dt = Math.min(0.033, last ? (ts - last) / 1000 : 0.016);
    last = ts;
    update(dt);
    render();
    window.requestAnimationFrame(frame);
  }

  loadStage(0);
  applyShot(game, { loadStage, startRun });
  // Test hooks: smoke tests drive the game through these, never the player.
  game.debug = {
    loadStage, startRun, applyDifficulty, noteHit, noteCleanClear, resetHunter,
  };
  window.__turkeyRun = game;
  window.requestAnimationFrame(frame);
  return game;
}

const canvas = document.getElementById('game');
createGame(canvas);
