#!/usr/bin/env node
// Render several shots of one episode with several browsers at once, in short pieces, then join them into one MP4.
// Every frame depends only on its time, so the pieces fit together exactly. A piece that already exists is kept:
// after changing a shot delete its pieces (or use --redo shot:from-to, in seconds) and run the same command again.
//   node render_parallel.mjs --out ../episodes/<ep>/renders [--jobs 4] [--chunk 60] [--name edit.mp4] [--redo s2_wheels:3.0-5.5] shotA.js shotB.js ...
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2), shots = [], o = { jobs: 4, chunk: 60, fps: 30, w: 1080, h: 1920, name: 'edit.mp4' }, redo = [];
for (let i = 0; i < args.length; i++) { if (args[i] === '--redo') redo.push(args[++i]); else if (args[i].startsWith('--')) o[args[i].slice(2)] = args[++i]; else shots.push(path.relative(ROOT, path.resolve(args[i])).split(path.sep).join('/')); }
if (!o.out || !shots.length) { console.error('usage: node render_parallel.mjs --out <folder> [--jobs 4] shot1.js shot2.js ...'); process.exit(2); }
const fps = +o.fps, W = +o.w, H = +o.h, CH = +o.chunk, dir = path.resolve(o.out, 'parts'); fs.mkdirSync(dir, { recursive: true });

const MIME = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' }, sinks = {};
const server = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x');
  if (q.method === 'POST') { const b = []; q.on('data', (d) => b.push(d)); q.on('end', () => { sinks[u.searchParams.get('w')](Buffer.concat(b)).then(() => r.end('ok')); }); return; }
  const p = path.join(ROOT, decodeURIComponent(u.pathname)); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`, open = () => chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

// how long is every shot? (loaded once in a tiny window)
const b0 = await open(), pieces = [], N = {};
for (const s of shots) { const p = await b0.newPage({ viewport: { width: 90, height: 160 } }); await p.goto(`${base}/index.html?shot=${s}&w=90&h=160`); await p.waitForFunction('window.__ready === true', null, { timeout: 120000 }); N[s] = Math.round((await p.evaluate('window.__duration')) * fps); await p.close(); }
await b0.close();
for (const s of shots) for (let f = 0; f < N[s]; f += CH) { const key = path.basename(s, '.js'), n = Math.min(CH, N[s] - f), file = path.join(dir, `${key}_${String(f).padStart(5, '0')}.mp4`); if (redo.some((x) => { const [k, r] = x.split(':'); if (k !== key) return false; if (!r) return true; const [a, b] = r.split('-').map(Number); return f / fps <= b && (f + n) / fps >= a; })) fs.rmSync(file, { force: true }); pieces.push({ s, f, n, file }); }
const todo = pieces.filter((p) => !fs.existsSync(p.file)), total = todo.reduce((a, p) => a + p.n, 0), t0 = Date.now(); let done = 0, failed = null;
console.log(`${pieces.length} pieces, ${todo.length} to render (${total} frames), ${o.jobs} browsers`);

async function worker(id) {
  let b = null, page = null, cur = null;
  while (!failed) {
    let i = todo.findIndex((p) => p.s === cur); if (i < 0) i = 0; const p = todo.splice(i, 1)[0]; if (!p) break;
    if (p.s !== cur) { await b?.close(); b = await open(); page = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 }); page.on('pageerror', (e) => { failed = `${p.s}: ${e.message}`; }); page.on('console', (m) => { if (m.type() === 'error') console.error('console:', m.text().slice(0, 300)); }); await page.goto(`${base}/index.html?shot=${p.s}&w=${W}&h=${H}`); await page.waitForFunction('window.__ready === true', null, { timeout: 120000 }); cur = p.s; }
    const tmp = p.file + '.part', ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '13', '-pix_fmt', 'yuv420p', '-video_track_timescale', '15360', '-f', 'mp4', tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
    sinks[id] = (buf) => new Promise((r) => { if (ff.stdin.write(buf)) r(); else ff.stdin.once('drain', r); });
    for (let k = 0; k < p.n && !failed; k++) { await page.evaluate(async ([t, w]) => { window.__renderAt(t); const blob = await new Promise((r) => document.getElementById('c').toBlob(r, 'image/jpeg', 0.96)); await fetch(`/frame?w=${w}`, { method: 'POST', body: blob }); }, [(p.f + k) / fps, id]); done++; }
    ff.stdin.end(); const code = await new Promise((r) => ff.on('close', r)); if (code || failed) { fs.rmSync(tmp, { force: true }); failed ||= `ffmpeg failed on ${p.file}`; break; } fs.renameSync(tmp, p.file);
    const s = (Date.now() - t0) / 1000; console.log(`${path.basename(p.file)}  ${done}/${total} frames  ${s.toFixed(0)}s  about ${((s / done) * (total - done)).toFixed(0)}s left`);
  }
  await b?.close();
}
await Promise.all(Array.from({ length: +o.jobs }, (_, i) => worker(i).catch((e) => { failed ||= e.message; }))); server.close();
if (failed) { console.error('FAILED', failed); process.exit(1); }
const list = path.join(dir, 'list.txt'), out = path.resolve(o.out, o.name); fs.writeFileSync(list, pieces.map((p) => `file '${p.file}'`).join('\n') + '\n');
execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', out]);
console.log(`OK ${out}  ${pieces.reduce((a, p) => a + p.n, 0)} frames in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
