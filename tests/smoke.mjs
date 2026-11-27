// Headless smoke test for Turkey Run. Serves game/ on localhost, drives it
// in Playwright Chromium, and checks the whole loop: movement, dash, corn,
// farmer chase, hiding, oven/knife damage, stage clear, caught x3 end screen
// with restart, the escaped end screen, no page errors and no external
// requests. Run: node tests/smoke.mjs (from the repo root; serve.ts runs on
// port 8091 while the test runs).
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';

const PORT = 8095;
const BASE = `http://127.0.0.1:${PORT}`;

let pass = 0, fail = 0;
function check(name, ok, extra = '') {
  if (ok) { pass++; console.log(`PASS ${name}`); }
  else { fail++; console.log(`FAIL ${name} ${extra}`); }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const server = spawn(process.execPath, ['serve.ts', '--port', String(PORT)], {
  cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore',
});
await sleep(1200);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
const external = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('request', (req) => {
  const u = req.url();
  if (!u.startsWith(BASE) && !u.startsWith('data:')) external.push(u);
});

const state = () => page.evaluate(() => {
  const g = window.__turkeyRun;
  return g ? {
    state: g.state, score: g.score, corn: g.corn, lives: g.lives,
    stageIndex: g.stageIndex, distance: g.distance,
    turkey: { x: g.turkey.x, y: g.turkey.y, stamina: g.turkey.stamina, hidden: g.turkey.hidden },
    farmer: { x: g.farmer.x, y: g.farmer.y, state: g.farmer.state },
    knives: g.knives.length, endKind: g.endKind,
    combo: g.combo, windup: g.farmer.windup, pendingThrow: g.pendingThrow,
    goldenTaken: g.stage.golden ? g.stage.golden.taken : null,
    sweepers: g.stage.sweepers.length,
  } : null;
});
const setTurkey = (x, y) => page.evaluate(([x, y]) => {
  const g = window.__turkeyRun;
  g.turkey.x = x; g.turkey.y = y; g.turkey.invulnerable = 0;
}, [x, y]);

await page.goto(`${BASE}/index.html`, { waitUntil: 'load' });
await sleep(800);
let s = await state();
check('game boots to title screen', s && s.state === 'title', JSON.stringify(s));

// Start the run.
await page.keyboard.press('Enter');
await sleep(400);
s = await state();
check('Enter starts play', s && s.state === 'play', JSON.stringify(s));

// Movement: hold D, the turkey must move right and distance must grow.
const x0 = s.turkey.x;
await page.keyboard.down('KeyD');
await sleep(500);
await page.keyboard.up('KeyD');
s = await state();
check('WASD moves turkey + distance grows', s.turkey.x > x0 + 30 && s.distance > 0,
  `x ${x0} -> ${s.turkey.x}, dist ${s.distance}`);

// Dash: stamina must drop when dashing.
const st0 = s.turkey.stamina;
await page.keyboard.down('KeyD');
await page.keyboard.press('Space');
await sleep(120);
await page.keyboard.up('KeyD');
s = await state();
check('Space dash spends stamina', s.turkey.stamina < st0, `stamina ${st0} -> ${s.turkey.stamina}`);

// Corn: stand on a corn cob, it is pecked and scores.
await page.evaluate(() => {
  const g = window.__turkeyRun;
  const c = g.stage.corn.find((k) => !k.taken);
  g.turkey.x = c.x; g.turkey.y = c.y;
});
await sleep(600);
s = await state();
check('corn pickup scores', s.corn >= 1 && s.score >= 25, JSON.stringify(s));

// Farmer chase: step into his sight (250px: inside sight range, outside an
// instant catch) and he must switch to chase.
await page.evaluate(() => {
  const g = window.__turkeyRun;
  g.turkey.x = g.farmer.x + 250; g.turkey.y = g.farmer.y;
  g.turkey.hidden = false;
});
await sleep(300);
s = await state();
check('farmer chases on sight', s.farmer.state === 'chase', JSON.stringify(s.farmer));

// Hiding: duck into a haystack, the chase must break to search/patrol.
await page.evaluate(() => {
  const g = window.__turkeyRun;
  const h = g.stage.hides[0];
  g.turkey.x = h.x; g.turkey.y = h.y;
});
await sleep(1000);
s = await state();
check('turkey is hidden in the haystack', s.turkey.hidden === true, JSON.stringify(s.turkey));
await sleep(3500);
s = await state();
check('hiding breaks the chase', s.farmer.state !== 'chase',
  JSON.stringify({ farmer: s.farmer.state, hidden: s.turkey.hidden }));

// Oven burn: kitchen stage, stand in the heat zone, a life must go.
await page.evaluate(() => {
  const g = window.__turkeyRun;
  g.debug.loadStage(2);
  g.state = 'play';
  g.lives = 3;
  const o = g.stage.ovens[0];
  g.turkey.x = o.x + o.w / 2; g.turkey.y = o.y + o.h + 10;
  g.turkey.invulnerable = 0;
});
await sleep(1200);
s = await state();
check('oven heat costs a life', s.lives === 2, JSON.stringify(s));
check('kitchen sweeper exists and is live', s.sweepers === 1, JSON.stringify(s));

// Stage clear: walk into the exit gate, stage 2 must load.
await page.evaluate(() => {
  const g = window.__turkeyRun;
  g.debug.loadStage(0);
  g.state = 'play';
  g.lives = 3;
  const e = g.stage.exit;
  g.turkey.x = e.x + e.w / 2; g.turkey.y = e.y + e.h / 2;
});
await sleep(400);
s = await state();
check('exit gate clears stage 1', s.state === 'stageclear', JSON.stringify(s));
await page.keyboard.press('Enter');
await sleep(300);
s = await state();
check('stage 2 loads after clear', s.state === 'play' && s.stageIndex === 1, JSON.stringify(s));

// Golden corn: standing on it scores +100 and marks it taken.
const gScore = s.score;
await page.evaluate(() => {
  const g = window.__turkeyRun;
  g.turkey.invulnerable = 999;
  g.throwTimer = 99;
  g.turkey.x = g.stage.golden.x;
  g.turkey.y = g.stage.golden.y;
});
await sleep(600);
s = await state();
check('golden corn scores +100', s.goldenTaken === true && s.score >= gScore + 100,
  `score ${gScore} -> ${s.score}, goldenTaken ${s.goldenTaken}`);

// Combo: two quick pecks score 25 then 50 (x2 multiplier).
const cScore = s.score;
await page.evaluate(() => {
  const g = window.__turkeyRun;
  const c = g.stage.corn.find((k) => !k.taken);
  g.turkey.x = c.x; g.turkey.y = c.y;
});
await sleep(600);
await page.evaluate(() => {
  const g = window.__turkeyRun;
  const c = g.stage.corn.find((k) => !k.taken);
  g.turkey.x = c.x; g.turkey.y = c.y;
});
await sleep(600);
s = await state();
check('corn combo chains x2', s.combo === 2 && s.score >= cScore + 75,
  `score ${cScore} -> ${s.score}, combo ${s.combo}`);

// Knife windup: with the throw timer expired and the turkey in sight, the
// farmer must telegraph (windup) before any knife appears.
await page.evaluate(() => {
  const g = window.__turkeyRun;
  g.farmer.x = 400; g.farmer.y = 200;
  g.turkey.x = 600; g.turkey.y = 200;
  g.turkey.hidden = false;
  g.turkey.invulnerable = 999;
  g.throwTimer = 0;
  g.pendingThrow = false;
  g.farmer.windup = 0;
  g.knives.length = 0;
});
await sleep(250);
s = await state();
check('knife throw telegraphs with a windup', s.pendingThrow === true && s.windup > 0,
  JSON.stringify({ pendingThrow: s.pendingThrow, windup: s.windup }));
await sleep(700);
s = await state();
check('knife fires after the windup', s.knives >= 1, JSON.stringify(s));

// Dash i-frames: a knife whose tip overlaps the turkey mid-dash must not
// cost a life once the blade has flown past.
await page.evaluate(() => {
  const g = window.__turkeyRun;
  g.throwTimer = 99;
  g.farmer.x = 100; g.farmer.y = 100;
  g.turkey.x = 400; g.turkey.y = 200;
  g.turkey.invulnerable = 0;
  g.turkey.dashTime = 0.3;
  g.lives = 3;
  g.knives.length = 0;
  g.knives.push({
    kind: 'thrown', x: g.turkey.x - 30, y: g.turkey.y, vx: -430, vy: 0,
    angle: 0, spin: 9, life: 2, r: 14, minDist: Infinity, nearMissed: false,
  });
});
await sleep(500);
s = await state();
check('dash i-frames dodge a knife', s.lives === 3, JSON.stringify(s));

// Caught three times: last life lost shows the caught end screen.
await page.evaluate(() => {
  const g = window.__turkeyRun;
  g.lives = 1;
  g.turkey.invulnerable = 0;
  g.turkey.x = g.farmer.x; g.turkey.y = g.farmer.y;
});
await sleep(400);
s = await state();
check('caught with 0 lives shows end screen', s.state === 'end' && s.endKind === 'caught',
  JSON.stringify(s));
// Restart from the end screen returns to the title.
await page.keyboard.press('KeyR');
await sleep(300);
s = await state();
check('R on end screen restarts to title', s.state === 'title', JSON.stringify(s));

// Escaped end screen renders from its shot.
await page.goto(`${BASE}/index.html?shot=end&seed=1`, { waitUntil: 'load' });
await sleep(800);
s = await state();
check('escaped end screen renders', s && s.state === 'end' && s.endKind === 'escaped',
  JSON.stringify(s));

// Title + kitchen shots render without errors too.
for (const shot of ['title', 'kitchen', 'action']) {
  await page.goto(`${BASE}/index.html?shot=${shot}&seed=1`, { waitUntil: 'load' });
  await sleep(600);
  const ok = await page.evaluate(() => !!window.__turkeyRun);
  check(`?shot=${shot} renders`, ok);
}

check('no page errors', errors.length === 0, errors.join(' | ').slice(0, 300));
check('no external requests', external.length === 0, external.join(', ').slice(0, 300));

await browser.close();
server.kill();
console.log(`\nSMOKE ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
