#!/usr/bin/env node
// Render a 2D scene module to MP4 (headless Chromium canvas -> FFmpeg). Deterministic: every frame from time t.
//   node render.mjs scenes/scene01.js renders/scene01.mp4 [--fps 30] [--from s --to s] [--still t] [--sheet N]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const [sceneArg, out] = args;
const fps = +opt('fps', 30), W = +opt('w', 1080), H = +opt('h', 1920);
const rel = path.relative(ROOT, path.resolve(sceneArg)).split(path.sep).join('/');
const MIME = { '.js': 'text/javascript', '.html': 'text/html' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H } });
page.on('pageerror', async (e) => { console.error('PAGE ERROR:', e.message); process.exit(1); });
page.on('console', (m) => { if (m.type() === 'error') console.error('console:', m.text()); });
await page.goto(`http://127.0.0.1:${server.address().port}/index.html?scene=${encodeURIComponent(rel)}&w=${W}&h=${H}`);
await page.waitForFunction('window.__ready === true', null, { timeout: 60000 });
const duration = await page.evaluate('window.__duration');
const grab = async (t) => Buffer.from(await page.evaluate((tt) => window.__frame(tt), t), 'base64');
const still = opt('still', null), sheet = opt('sheet', null);
if (sheet !== null) {
  const n = +sheet, tmp = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'sheet-'));
  const t0 = +opt('from', 0), t1 = +opt('to', duration);
  for (let i = 0; i < n; i++) fs.writeFileSync(path.join(tmp, `f${String(i).padStart(3, '0')}.jpg`), await grab(t0 + ((t1 - t0) * (i + 0.5)) / n));
  const cols = Math.min(n, 6), rows = Math.ceil(n / cols);
  await new Promise((r) => spawn('ffmpeg', ['-y', '-v', 'error', '-framerate', '1', '-i', path.join(tmp, 'f%03d.jpg'),
    '-vf', `scale=${Math.round(W / 4)}:-1,tile=${cols}x${rows}:padding=6`, '-frames:v', '1', out], { stdio: 'inherit' }).on('close', r));
  console.log(`OK sheet ${n} -> ${out}`);
} else if (still !== null) {
  fs.writeFileSync(out, await grab(+still)); console.log(`OK still -> ${out}`);
} else {
  const t0 = +opt('from', 0), t1 = +opt('to', duration), frames = Math.round((t1 - t0) * fps);
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const st = Date.now();
  for (let f = 0; f < frames; f++) {
    const buf = await grab(t0 + f / fps);
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (f % 60 === 0) process.stdout.write(`\rframe ${f + 1}/${frames} (${((Date.now() - st) / 1000).toFixed(0)}s)`);
  }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r));
  console.log(`\nOK ${out} ${frames} frames in ${((Date.now() - st) / 1000).toFixed(0)}s`);
}
await browser.close(); server.close();
