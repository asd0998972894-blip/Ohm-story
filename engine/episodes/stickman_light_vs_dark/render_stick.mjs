#!/usr/bin/env node
// เรนเดอร์สติกแมน 2D (stickfight.js) เป็นภาพ JPEG ทีละเฟรม ด้วย Chromium
//   node render_stick.mjs --out <dir> [--from 0 --to 60 --fps 30] [--worker i --workers n]
//   node render_stick.mjs --sheet out.jpg --times 1,3,5,...      (ภาพตัวอย่างรวม)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
page.on('pageerror', (e) => { console.error('PAGE ERROR', e.message); process.exit(1); });
await page.setContent('<html><body style="margin:0"><canvas id="c" width="1080" height="1920"></canvas></body></html>');
await page.addScriptTag({ content: fs.readFileSync(path.join(HERE, 'stickfight.js'), 'utf8') });
const frame = (t, q) => page.evaluate(([t, q]) => {
  const c = document.getElementById('c'); window.STICK.render(c.getContext('2d'), t); return c.toDataURL('image/jpeg', q);
}, [t, q]);
const save = (file, url) => fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));

if (opt('sheet')) {
  const times = opt('times').split(',').map(Number);
  const tmp = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'stk-'));
  for (let i = 0; i < times.length; i++) save(path.join(tmp, `f${String(i).padStart(3, '0')}.jpg`), await frame(times[i], 0.9));
  const cols = Math.min(times.length, +opt('cols', 6)), rows = Math.ceil(times.length / cols);
  spawnSync('ffmpeg', ['-y', '-v', 'error', '-framerate', '1', '-i', path.join(tmp, 'f%03d.jpg'), '-vf',
    `scale=${opt('w', 270)}:-1,tile=${cols}x${rows}:padding=4`, '-frames:v', '1', opt('sheet')], { stdio: 'inherit' });
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('sheet ->', opt('sheet'));
} else {
  const out = opt('out'), fps = +opt('fps', 30), t0 = +opt('from', 0), t1 = +opt('to', 60);
  const wi = +opt('worker', 0), wn = +opt('workers', 1);
  fs.mkdirSync(out, { recursive: true });
  const n = Math.round((t1 - t0) * fps), st = Date.now();
  for (let f = wi; f < n; f += wn) {
    save(path.join(out, `f${String(f).padStart(5, '0')}.jpg`), await frame(t0 + f / fps, 0.93));
    if (f % (wn * 60) === wi) console.log(`w${wi} ${f}/${n} ${((Date.now() - st) / 1000).toFixed(0)}s`);
  }
}
await browser.close();
