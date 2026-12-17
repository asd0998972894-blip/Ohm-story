#!/usr/bin/env node
// Render a shot module to MP4 with headless Chromium + FFmpeg. Every frame is rendered from its time t,
// so output is deterministic.
//   node render.mjs shots/test_turnaround.js out.mp4 [--fps 30] [--w 1080 --h 1920] [--from 0 --to 4] [--still 1.5] [--sheet 6] [--check-world 12]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.dirname(fileURLToPath(import.meta.url));

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : def; };
const shotArg = args[0], out = args[1];
if (!shotArg || !out) { console.error('usage: node render.mjs <shot.js> <out.mp4|png> [--fps 30] [--w 1080] [--h 1920] [--from s] [--to s] [--still t]'); process.exit(2); }
const fps = +opt('fps', 30), W = +opt('w', 1080), H = +opt('h', 1920);
const shotRel = path.relative(ROOT, path.resolve(shotArg)).split(path.sep).join('/');
if (shotRel.startsWith('..')) { console.error('shot file must be inside the engine folder (or a subfolder like episodes/...)'); process.exit(2); }

const MIME = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
page.on('pageerror', async (e) => { console.error('PAGE ERROR:', e.message); await browser.close(); server.close(); process.exit(1); });
page.on('console', (m) => { if (m.type() === 'error') console.error('console:', m.text()); });
await page.goto(`http://127.0.0.1:${port}/index.html?shot=${encodeURIComponent(shotRel)}&w=${W}&h=${H}`);
await page.waitForFunction('window.__ready === true', null, { timeout: 120000 });
const duration = await page.evaluate('window.__duration');
const canvas = await page.$('#c');

const still = opt('still', null);
const sheet = opt('sheet', null);
const check = opt('check-world', null);
if (check !== null) {
  // world check: N evenly spaced frames; magenta = camera sees past the edge of the world (missing ground/sky).
  // Writes a sheet of the check frames to <out> (magenta shows where) and exits 1 if anything is missing.
  const n = +check || 12, tmp = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'ohmcheck-'));
  let worst = 0, noSky = false;
  for (let i = 0; i < n; i++) {
    const t = (duration * (i + 0.5)) / n;
    const r = await page.evaluate((tt) => window.__worldCheck(tt), t);
    await canvas.screenshot({ path: path.join(tmp, `f${String(i).padStart(3, '0')}.png`) });
    worst = Math.max(worst, r.void); if (!r.hasSky) noSky = true;
    console.log(`t=${t.toFixed(2)}s  missing world: ${(r.void * 100).toFixed(3)}%${r.void > 0.0001 ? '  <-- FAIL  looking toward ' + JSON.stringify(r.dir) : ''}`);
  }
  const cols = Math.min(n, 6), rows = Math.ceil(n / cols);
  await new Promise((r) => spawn('ffmpeg', ['-y', '-v', 'error', '-framerate', '1', '-i', path.join(tmp, 'f%03d.png'),
    '-vf', `scale=${Math.round(W / 4)}:-1,tile=${cols}x${rows}`, '-frames:v', '1', out], { stdio: 'inherit' }).on('close', r));
  fs.rmSync(tmp, { recursive: true, force: true });
  if (noSky) console.log('NOTE: no sky dome (N.sky) in this shot: fine for an interior, not for an outdoor shot');
  const pass = worst <= 0.0001;
  console.log(pass ? `PASS world check (${n} frames) -> ${out}` : `FAIL world check: up to ${(worst * 100).toFixed(2)}% of the frame shows past the edge of the world -> ${out}`);
  await browser.close(); server.close(); process.exit(pass ? 0 : 1);
} else if (sheet !== null) {
  // quick preview: N evenly spaced frames tiled into one image (for checking framing/light fast)
  const n = +sheet, tmp = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'ohmsheet-'));
  for (let i = 0; i < n; i++) {
    const t = (duration * (i + 0.5)) / n;
    await page.evaluate((tt) => window.__renderAt(tt), t);
    await canvas.screenshot({ path: path.join(tmp, `f${String(i).padStart(3, '0')}.png`) });
  }
  const cols = Math.min(n, 6), rows = Math.ceil(n / cols);
  await new Promise((r) => spawn('ffmpeg', ['-y', '-v', 'error', '-framerate', '1', '-i', path.join(tmp, 'f%03d.png'),
    '-vf', `scale=${Math.round(W / 3)}:-1,tile=${cols}x${rows}`, '-frames:v', '1', out], { stdio: 'inherit' }).on('close', r));
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`OK sheet of ${n} frames -> ${out}`);
} else if (still !== null) {
  await page.evaluate((t) => window.__renderAt(t), +still);
  await canvas.screenshot({ path: out });
  console.log(`OK still t=${still}s -> ${out}`);
} else {
  const t0 = +opt('from', 0), t1 = +opt('to', duration);
  const frames = Math.round((t1 - t0) * fps);
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const start = Date.now();
  for (let f = 0; f < frames; f++) {
    await page.evaluate((t) => window.__renderAt(t), t0 + f / fps);
    const buf = await canvas.screenshot({ type: 'jpeg', quality: 95 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (f % Math.max(1, Math.round(fps * 2)) === 0) process.stdout.write(`\rframe ${f + 1}/${frames}  (${((Date.now() - start) / 1000).toFixed(0)}s)`);
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  console.log(`\nOK ${out}  ${frames} frames @ ${fps}fps in ${((Date.now() - start) / 1000).toFixed(0)}s`);
}
await browser.close();
server.close();
