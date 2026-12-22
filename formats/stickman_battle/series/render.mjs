// STICKMAN SERIES — render an episode page to video (1920x1080, 60 fps) with headless Chromium, or preview stills.
//   node formats/stickman_battle/series/render.mjs <episode>/episode.html --out <episode>/renders/edit.mp4 [--from 0 --to 150] [--workers 4]
//   node formats/stickman_battle/series/render.mjs <page> --sheet out.jpg --times 1,5,9      (or --range 20,24,0.25)
//   node formats/stickman_battle/series/render.mjs <page> --events events.json               (hit / sound list for the audio builder)
// The page exposes window.renderFrame(t), window.DURATION. Frames are pure functions of t, so work is cut in small ranges shared by the workers.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2), page = path.resolve(args[0]);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const fps = +opt('fps', 60), workers = +opt('workers', 4);
let failed = false;
async function openPage(b) {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on('pageerror', (e) => { console.error('PAGE ERROR:', e.stack || e.message); failed = true; });
  p.on('console', (m) => { if (m.type() === 'error') console.error('CONSOLE:', m.text()); });
  await p.goto(pathToFileURL(page).href);
  await p.waitForFunction(() => typeof window.renderFrame === 'function', null, { timeout: 15000 });
  await p.evaluate(() => document.fonts.ready);
  return p;
}
const grab = async (p, t, q = 0.95) => Buffer.from((await p.evaluate(([t, q]) => { window.renderFrame(t); return document.getElementById('c').toDataURL('image/jpeg', q); }, [t, q])).split(',')[1], 'base64');
function ff(a) { const f = spawn('ffmpeg', ['-v', 'error', '-y', ...a], { stdio: ['pipe', 'ignore', 'inherit'] }); return { f, done: new Promise((r, j) => f.on('close', (c) => (c ? j(new Error('ffmpeg ' + c)) : r()))) }; }

const browser = await chromium.launch();
try {
  if (opt('events')) { const p = await openPage(browser); const e = await p.evaluate(() => ({ duration: window.DURATION, events: window.Series.events() })); fs.writeFileSync(opt('events'), JSON.stringify(e, null, 0).replace(/},{/g, '},\n{')); console.log('events:', e.events.length, 'duration', e.duration); }
  else if (opt('sheet')) {
    let times = opt('times') ? opt('times').split(',').map(Number) : null;
    if (opt('range')) { const [a, b, s] = opt('range').split(',').map(Number); times = []; for (let t = a; t < b - 1e-6; t += s) times.push(+t.toFixed(3)); }
    const cols = +opt('cols', Math.min(4, times.length)), w = +opt('w', 480), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stk_')); let i = 0;
    await Promise.all(Array.from({ length: Math.min(workers, times.length) }, async () => { const p = await openPage(browser); while (i < times.length) { const k = i++; fs.writeFileSync(path.join(dir, String(k).padStart(3, '0') + '.jpg'), await grab(p, times[k])); } }));
    await ff(['-i', path.join(dir, '%03d.jpg'), '-vf', `scale=${w}:-2,tile=${cols}x${Math.ceil(times.length / cols)}:padding=4:color=red`, '-frames:v', '1', '-q:v', '3', opt('sheet')]).done;
    fs.rmSync(dir, { recursive: true }); console.log('sheet:', opt('sheet'), times.length, 'frames');
  } else {
    const out = path.resolve(opt('out')), part = out.replace(/\.mp4$/, '_parts'); fs.mkdirSync(part, { recursive: true });
    const pr = await openPage(browser), dur = +opt('to', await pr.evaluate(() => window.DURATION)); await pr.close();
    const f0 = Math.round(+opt('from', 0) * fps), f1 = Math.round(dur * fps), step = +opt('chunk', 150), jobs = []; for (let a = f0; a < f1; a += step) jobs.push([a, Math.min(f1, a + step)]);
    let j = 0, n = 0; const t0 = Date.now();
    await Promise.all(Array.from({ length: workers }, async () => {
      const p = await openPage(browser);
      while (j < jobs.length) {
        const [a, b] = jobs[j++], seg = path.join(part, `p${String(a).padStart(6, '0')}.mp4`);
        const { f, done } = ff(['-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '14', '-pix_fmt', 'yuv420p', '-threads', '1', '-r', String(fps), '-video_track_timescale', '60000', seg]);
        for (let k = a; k < b; k++) { if (!f.stdin.write(await grab(p, k / fps))) await new Promise((r) => f.stdin.once('drain', r)); n++; }
        f.stdin.end(); await done; console.log(`${n}/${f1 - f0} frames  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
      }
    }));
    fs.writeFileSync(path.join(part, 'list.txt'), jobs.map(([a]) => `file 'p${String(a).padStart(6, '0')}.mp4'`).join('\n'));
    await ff(['-f', 'concat', '-safe', '0', '-i', path.join(part, 'list.txt'), '-c', 'copy', out]).done; fs.rmSync(part, { recursive: true });
    console.log(`video: ${out} (${f1 - f0} frames in ${((Date.now() - t0) / 1000).toFixed(0)}s)`);
  }
} finally { await browser.close(); }
if (failed) process.exit(1);
