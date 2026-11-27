import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
const shots = JSON.parse(readFileSync('/home/hatch/workspace/makefun/turkey-run-game-entry/shots.json', 'utf8'));
const server = spawn(process.execPath, ['serve.ts', '--port', '8097'], { cwd: '/home/hatch/workspace/makefun/turkey-run-game-entry', stdio: 'ignore' });
await new Promise(r => setTimeout(r, 1200));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', e => console.log('PAGEERROR:', String(e)));
for (const s of shots) {
  await page.goto(`http://127.0.0.1:8097/index.html${s.query}`, { waitUntil: 'load' });
  await new Promise(r => setTimeout(r, 900));
  const out = `/home/hatch/workspace/makefun/turkey-run-game-entry/screenshots/${s.name}`;
  await page.screenshot({ path: out, type: 'jpeg', quality: 82 });
  console.log('shot', s.name);
}
await browser.close(); server.kill(); process.exit(0);
