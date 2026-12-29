#!/usr/bin/env node
// Checks that nobody stands inside or walks through anybody: node check_crowd.mjs s3.js [step]   (also prints how many players of each team are on the pitch)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
import { spawn, spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..');
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const shot = path.relative(ROOT, path.resolve(HERE, args[0])).split(path.sep).join('/'), out = null;
const fps = 30, W = 72, H = 128;
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };
let sink = null;
const server = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x');
  if (q.method === 'POST') { const b = []; q.on('data', (c) => b.push(c)); q.on('end', async () => { await sink(+u.searchParams.get('i'), Buffer.concat(b)); r.end('ok'); }); return; }
  const p = path.join(ROOT, decodeURIComponent(u.pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 320, height: 320 } });
let failed = null;
page.on('pageerror', (e) => { failed = e.message; console.error('PAGE ERROR:', e.message, (e.stack || '').split('\n').slice(0, 4).join('\n')); });
page.on('console', (m) => { if (m.type() === 'error' || m.text().startsWith('[ep]')) console.error('page:', m.text().slice(0, 1500)); });
const t00 = Date.now();
await page.goto(`http://127.0.0.1:${server.address().port}/index.html?shot=${encodeURIComponent(shot)}&w=${W}&h=${H}`);
await page.addStyleTag({ content: 'canvas{display:none!important}' });          // no on-screen compositing: only the frame itself is drawn
await Promise.race([page.waitForFunction('window.__ready === true', null, { timeout: 180000 }), new Promise((_, rej) => { const i = setInterval(() => { if (failed) { clearInterval(i); rej(new Error(failed)); } }, 200); i.unref(); })])
  .catch(async (e) => { console.error('setup failed:', e.message); await browser.close(); process.exit(1); });
const duration = await page.evaluate('window.__duration');

const rows = await page.evaluate(async ({ D, step }) => { const M = window.__match, out = []; const P = [['โอม', M.O.root, 1], ...M.team.map((p, i) => ['mate' + i, p.root, 1]), ...M.foes.map((p, i) => ['foe' + i, p.root, p.size]), ['ref', M.R.root, 1], ...(M.U ? [['uncle', M.U.root, 1]] : []), ...(M.boss ? [['boss', M.boss.root, 1]] : [])];
  for (let t = 0; t < D; t += step) { window.__renderAt(t); const v = P.filter(([, r]) => r.visible && Math.abs(r.rotation.x) < 0.5 && Math.abs(r.rotation.z) < 0.5); for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) { const a = v[i][1].position, b = v[j][1].position, d = Math.hypot(a.x - b.x, a.z - b.z), lim = 0.95 * (v[i][2] + v[j][2]); if (d < lim && Math.abs(a.y - b.y) < 3) out.push([+t.toFixed(2), v[i][0], v[j][0], +d.toFixed(2)]); } if (Math.floor(t * 2) !== Math.floor((t - step) * 2)) await new Promise((r) => setTimeout(r, 0)); }
  return out; }, { D: duration, step: +(args[1] ?? 0.1) });
const G = {}; for (const [t, a, b, d] of rows) { const k = a + ' + ' + b; const g = G[k] ??= { from: t, to: t, min: d, n: 0 }; if (t - g.to > 0.35) { console.log(path.basename(shot), k, g.from + '-' + g.to, 'closest', g.min); G[k] = { from: t, to: t, min: d, n: 1 }; } else { g.to = t; g.min = Math.min(g.min, d); g.n++; } }
for (const [k, g] of Object.entries(G)) console.log(path.basename(shot), k, g.from + '-' + g.to, 'closest', g.min); console.log(path.basename(shot), rows.length ? 'pairs too close: ' + Object.keys(G).length : 'nobody too close');
await browser.close(); server.close(); process.exit(failed ? 1 : 0);
