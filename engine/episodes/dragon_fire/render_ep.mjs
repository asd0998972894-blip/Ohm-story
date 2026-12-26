#!/usr/bin/env node
// Faster renderer for this episode. Same page (engine/index.html) and same shot API as engine/render.mjs, but the frames
// go straight from the canvas to FFmpeg, and one call can render a time range or a contact sheet of chosen moments.
//   node render_ep.mjs s1.js out.mp4 [--from 0 --to 4.1] [--fps 30] [--w 1080 --h 1920]
//   node render_ep.mjs s1.js sheet.jpg --at 0.5,1.2,3 [--cols 4] [--w 540 --h 960]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
import { spawn, spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..');
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const shot = path.relative(ROOT, path.resolve(HERE, args[0])).split(path.sep).join('/'), out = path.resolve(args[1]);
const fps = +opt('fps', 30), W = +opt('w', 1080), H = +opt('h', 1920), at = opt('at', null);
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
const run = (times, q) => page.evaluate(async ({ times, q }) => {
  const c = document.getElementById('c'), wait = []; let ms = 0;
  window.__renderAt(times[0]);                                                 // warm-up: things that follow the camera of the previous frame settle before the first real frame
  for (let i = 0; i < times.length; i++) {
    const t0 = performance.now(); window.__renderAt(times[i]);
    const blob = new Promise((r) => c.toBlob(r, 'image/jpeg', q)); ms += performance.now() - t0;
    wait.push(blob.then((b) => fetch('/frame?i=' + i, { method: 'POST', body: b })));
    if (wait.length > 2) await wait.shift();
    else await blob;
  }
  await Promise.all(wait); return ms / times.length;
}, { times, q });
const setupMs = Date.now() - t00;
if (at !== null) {
  const times = at === 'auto' ? Array.from({ length: +opt('n', 8) }, (_, i) => duration * (i + 0.5) / +opt('n', 8)) : at.split(',').map(Number);
  const tmp = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'ep-'));
  sink = async (i, b) => fs.writeFileSync(path.join(tmp, `f${String(i).padStart(3, '0')}.jpg`), b);
  const t0 = Date.now(); const per = await run(times, 0.95);
  const cols = Math.min(times.length, +opt('cols', 4)), rows = Math.ceil(times.length / cols);
  spawnSync('ffmpeg', ['-y', '-v', 'error', '-framerate', '1', '-i', path.join(tmp, 'f%03d.jpg'), '-vf', `tile=${cols}x${rows}:padding=4`, '-frames:v', '1', '-q:v', '2', out], { stdio: 'inherit' });
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`${path.basename(shot)}: ${times.length} moments -> ${out}  (setup ${(setupMs / 1000).toFixed(1)}s, ${Math.round((Date.now() - t0) / times.length)} ms each)`);
} else {
  const t0 = +opt('from', 0), t1 = Math.min(+opt('to', duration), duration), n = Math.round((t1 - t0) * fps);
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=in_range=pc:out_range=tv', '-c:v', 'libx264', '-preset', opt('preset', 'fast'), '-crf', opt('crf', '15'), '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-threads', '2', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const hold = new Map(); let next = 0; const start = Date.now();
  sink = async (i, b) => { hold.set(i, b); while (hold.has(next)) { const x = hold.get(next); hold.delete(next); next++; if (!ff.stdin.write(x)) await new Promise((r) => ff.stdin.once('drain', r)); if (next % (fps * 2) === 0) console.log(`${path.basename(shot)} ${next}/${n} frames, ${((Date.now() - start) / next / 1000).toFixed(2)} s/frame`); } };
  await run(Array.from({ length: n }, (_, f) => t0 + f / fps), 0.96);
  ff.stdin.end(); const code = await new Promise((r) => ff.on('close', r));
  console.log(`${path.basename(shot)}: ${next}/${n} frames -> ${out} in ${((Date.now() - start) / 1000).toFixed(0)}s, ffmpeg exit ${code}`);
  if (next !== n || code) failed = failed || 'incomplete';
}
await browser.close(); server.close();
process.exit(failed ? 1 : 0);
