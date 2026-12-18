// Stickman Battle — render an episode page (canvas, window.renderFrame(t)) to video with headless Chromium.
//
//   node formats/stickman_battle/lib/render.mjs <episode>/battle.html --out <episode>/renders/edit.mp4
//   node formats/stickman_battle/lib/render.mjs <page> --sheet out.jpg --times 1,5,9   (preview stills)
//   node formats/stickman_battle/lib/render.mjs <page> --cover cover.jpg [--t 0]   (one full-size still)
//   options: --workers 4  --fps 30  --from 0 --to <sec>
//
// The page must define window.DURATION (seconds) and window.renderFrame(t) drawing into <canvas id="c">.
// Frames are pure functions of t, so the clip is split into contiguous ranges rendered by parallel pages,
// each piped into its own ffmpeg, then joined without re-encoding.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'); // pre-installed globally (NODE_PATH)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const page = path.resolve(args[0]);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const fps = +opt('fps', 30), workers = +opt('workers', 4);

async function openPage(browser) {
  const p = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', (e) => console.error('PAGE ERROR:', e.message));
  await p.goto(pathToFileURL(page).href);
  await p.waitForFunction(() => typeof window.renderFrame === 'function' && document.fonts.status === 'loaded');
  return p;
}
const grab = (p, t, q = 0.93) => p.evaluate(([t, q]) => { window.renderFrame(t); return document.getElementById('c').toDataURL('image/jpeg', q); }, [t, q]);

function ffmpeg(args) {
  const f = spawn('ffmpeg', args, { stdio: ['pipe', 'ignore', 'inherit'] });
  const done = new Promise((res, rej) => f.on('close', (c) => (c ? rej(new Error('ffmpeg ' + c)) : res())));
  return { f, done };
}

const browser = await chromium.launch();
try {
  if (opt('cover')) { // one full-size 1080x1920 still (cover image): --cover out.jpg [--t seconds]
    const p = await openPage(browser);
    fs.writeFileSync(opt('cover'), Buffer.from((await grab(p, +opt('t', 0), 0.95)).split(',')[1], 'base64'));
    console.log('cover:', opt('cover'));
  } else if (opt('sheet')) {
    const times = opt('times').split(',').map(Number), p = await openPage(browser);
    const dir = fs.mkdtempSync('/tmp/stk_');
    for (let i = 0; i < times.length; i++) {
      fs.writeFileSync(path.join(dir, `${String(i).padStart(3, '0')}.jpg`), Buffer.from((await grab(p, times[i])).split(',')[1], 'base64'));
    }
    const cols = Math.min(5, times.length), rows = Math.ceil(times.length / cols);
    const { done } = ffmpeg(['-v', 'error', '-y', '-i', path.join(dir, '%03d.jpg'), '-vf', `scale=360:640,tile=${cols}x${rows}`, '-frames:v', '1', opt('sheet')]);
    await done; fs.rmSync(dir, { recursive: true });
    console.log('sheet:', opt('sheet'));
  } else {
    const out = path.resolve(opt('out'));
    fs.mkdirSync(path.dirname(out), { recursive: true });
    const probe = await openPage(browser);
    const dur = +opt('to', await probe.evaluate(() => window.DURATION));
    await probe.close();
    const f0 = Math.round(+opt('from', 0) * fps), f1 = Math.round(dur * fps), per = Math.ceil((f1 - f0) / workers);
    const segs = [], t0 = Date.now();
    let doneFrames = 0;
    await Promise.all(Array.from({ length: workers }, async (_, w) => {
      const a = f0 + w * per, b = Math.min(f1, a + per); if (a >= b) return;
      const seg = out.replace(/\.mp4$/, `.part${w}.mp4`); segs[w] = seg;
      const p = await openPage(browser);
      const { f, done } = ffmpeg(['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
        '-c:v', 'libx264', '-preset', 'medium', '-crf', '15', '-pix_fmt', 'yuv420p', '-r', String(fps), seg]);
      for (let k = a; k < b; k++) {
        const buf = Buffer.from((await grab(p, k / fps)).split(',')[1], 'base64');
        if (!f.stdin.write(buf)) await new Promise((r) => f.stdin.once('drain', r));
        if (++doneFrames % 60 === 0) console.log(`${doneFrames}/${f1 - f0} frames  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
      }
      f.stdin.end(); await done; await p.close();
    }));
    const list = out.replace(/\.mp4$/, '.txt');
    fs.writeFileSync(list, segs.filter(Boolean).map((s) => `file '${s}'`).join('\n'));
    const { done } = ffmpeg(['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', out]);
    await done;
    segs.filter(Boolean).forEach((s) => fs.rmSync(s)); fs.rmSync(list);
    console.log(`video: ${out}  (${f1 - f0} frames in ${((Date.now() - t0) / 1000).toFixed(0)}s)`);
  }
} finally { await browser.close(); }
