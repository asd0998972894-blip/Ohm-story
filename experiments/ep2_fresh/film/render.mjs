// Render the film page frame by frame (deterministic seek(t)) into JPEG stills, a contact sheet, or an MP4.
//   node render.mjs still 12.3 out.png        one frame (full size)
//   node render.mjs sheet out.jpg 1,2,3.5     tiles of frames at 270 px wide
//   node render.mjs video out.mp4 [from to]   frames from..to (s) → H.264 (no audio)
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');   // the machine's pre-installed Playwright
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const dir = path.dirname(new URL(import.meta.url).pathname);
const server = http.createServer((req, res) => {
  const f = path.join(dir, decodeURIComponent(req.url.split('?')[0]) === '/' ? 'index.html' : decodeURIComponent(req.url.split('?')[0]));
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ args: ['--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 540, height: 960 } });
page.on('console', (m) => { if (m.type() === 'error') console.error('page:', m.text()); });
page.on('pageerror', (e) => console.error('pageerror:', e.message));
await page.goto(url); await page.evaluate(() => window.READY);
const grab = (t, q = 0.92) => page.evaluate(([t, q]) => { window.seek(t); return document.getElementById('c').toDataURL('image/jpeg', q); }, [t, q]);
const b64 = (d) => Buffer.from(d.split(',')[1], 'base64');

const [mode, out, a3, a4] = process.argv.slice(2);
if (mode === 'still') {
  const d = await page.evaluate((t) => { window.seek(t); return document.getElementById('c').toDataURL('image/png'); }, +a3 || 0);
  fs.writeFileSync(out, b64(d)); console.log('OK', out);
} else if (mode === 'sheet') {
  const ts = (out && a3 ? a3 : '0').split(',').map(Number);
  const tiles = [];
  for (const t of ts) tiles.push(await page.evaluate((t) => { window.seek(t); const s = document.createElement('canvas'); s.width = 270; s.height = 480; const c = s.getContext('2d'); c.drawImage(document.getElementById('c'), 0, 0, 270, 480); c.fillStyle = '#000'; c.fillRect(0, 0, 70, 22); c.fillStyle = '#fff'; c.font = '16px monospace'; c.fillText(t.toFixed(2), 4, 16); return s.toDataURL('image/jpeg', 0.9); }, t));
  const cols = Math.min(8, ts.length), rows = Math.ceil(ts.length / cols);
  const html = `<body style="margin:0;background:#222"><div style="display:grid;grid-template-columns:repeat(${cols},270px);gap:2px">${tiles.map((d) => `<img src="${d}">`).join('')}</div></body>`;
  const p2 = await browser.newPage({ viewport: { width: cols * 272, height: rows * 482 } }); await p2.setContent(html); await p2.screenshot({ path: out, type: 'jpeg', quality: 88, fullPage: true });
  console.log('OK', out);
} else if (mode === 'video') {
  const fps = 30, dur = await page.evaluate(() => window.DUR);
  const from = a3 !== undefined ? +a3 : 0, to = a4 !== undefined ? +a4 : dur;
  const f0 = Math.round(from * fps), f1 = Math.round(to * fps);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-r', String(fps), out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let f = f0; f < f1; f++) {
    const buf = b64(await grab(f / fps, 0.95));
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if ((f - f0) % 60 === 0) process.stdout.write(`frame ${f - f0}/${f1 - f0} (${((Date.now() - t0) / 1000).toFixed(0)}s)\r`);
  }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r));
  console.log(`\nOK ${out} ${f1 - f0} frames in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
await browser.close(); server.close();
