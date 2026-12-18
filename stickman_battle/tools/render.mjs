#!/usr/bin/env node
/* =========================================================================
 * render.mjs : เรนเดอร์การต่อสู้เป็นไฟล์วิดีโอ MP4 (1080x1920, 9:16)
 *
 * ใช้: node tools/render.mjs --left gojo --right jinwoo --stage ruins --duration 90
 *        [--seed 7] [--winner random|L|R] [--fps 60] [--workers 4]
 *        [--no-music] [--music-file เพลง.mp3] [--music-vol 0.8] [--hud] [--titles]
 *        [--out renders/battle.mp4] [--sheet]
 *   --music-file : ใช้ไฟล์เพลงของตัวเองแทนเพลงที่สังเคราะห์ (ต้องมีสิทธิ์ใช้เพลงนั้น)
 *
 * ขั้นตอน: เปิด index.html ในเบราว์เซอร์แบบไม่มีหน้าจอ (Chromium headless)
 *   → จำลองการต่อสู้ทีละเฟรม (ผลเหมือนเดิมทุกครั้งด้วย seed)
 *   → ส่งภาพแต่ละเฟรมให้ ffmpeg → สังเคราะห์เสียง SFX ทั้งคลิป → รวมภาพ+เสียง
 *   แบ่งงานหลาย worker พร้อมกันเพื่อให้เร็วขึ้น
 * ========================================================================= */
import { createRequire } from 'module';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// ---------- อ่านค่าที่สั่ง ----------
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : d; };
const flag = (k) => args.includes('--' + k);
const cfg = {
  left: opt('left', 'gojo'), right: opt('right', 'jinwoo'), stage: opt('stage', 'ruins'),
  duration: parseFloat(opt('duration', '90')), seed: parseInt(opt('seed', '7'), 10), winner: opt('winner', 'random'),
  fps: parseInt(opt('fps', '60'), 10), hud: flag('hud'), titles: flag('titles'), music: !flag('no-music'), debug: flag('debug'),
};
const musicFile = opt('music-file', null);
const musicVol = parseFloat(opt('music-vol', '0.8'));
if (musicFile) cfg.music = false;   // ใช้เพลงจากไฟล์แทน
const workers = parseInt(opt('workers', '4'), 10);
const out = path.resolve(ROOT, opt('out', `renders/${cfg.left}_vs_${cfg.right}_${cfg.stage}_s${cfg.seed}.mp4`));
const tmp = path.join(path.dirname(out), '.tmp_' + path.basename(out, '.mp4'));
fs.mkdirSync(tmp, { recursive: true });
const total = Math.round(cfg.duration * cfg.fps);
const url = pathToFileURL(path.join(ROOT, 'index.html')).href + '?render=1';

function run(cmd, a, input) {
  return new Promise((res, rej) => {
    const p = spawn(cmd, a, { stdio: [input ? 'pipe' : 'ignore', 'ignore', 'pipe'] });
    let err = '';
    p.stderr.on('data', (d) => { err += d; if (err.length > 20000) err = err.slice(-10000); });
    p.on('close', (c) => (c === 0 ? res() : rej(new Error(cmd + ' failed: ' + err.slice(-2000)))));
    if (input) input(p);
  });
}

// ---------- โหมด --sheet: ภาพตัวอย่างหลายเฟรมในภาพเดียว (ตรวจเร็ว) ----------
async function sheet(browser) {
  const page = await browser.newPage();
  page.on('console', (m) => { if (cfg.debug || m.type() === 'error') console.log('[page]', m.text()); });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(url);
  await page.evaluate((c) => SB.RenderAPI.init(c), cfg);
  const n = parseInt(opt('frames', '24'), 10);
  const dir = path.join(tmp, 'sheet'); fs.mkdirSync(dir, { recursive: true });
  for (let i = 0; i < n; i++) {
    const f = Math.floor(((i + 0.5) / n) * total);
    await page.evaluate((k) => SB.RenderAPI.skipTo(k - 1), f);
    const data = await page.evaluate(() => SB.RenderAPI.next(0.8));
    fs.writeFileSync(path.join(dir, `s${String(i).padStart(3, '0')}.jpg`), Buffer.from(data.split(',')[1], 'base64'));
  }
  const sheetOut = out.replace(/\.mp4$/, '_sheet.jpg');
  const cols = 6;
  await run('ffmpeg', ['-y', '-i', path.join(dir, 's%03d.jpg'), '-vf', `scale=270:480,tile=${cols}x${Math.ceil(n / cols)}`, '-frames:v', '1', '-q:v', '3', sheetOut]);
  console.log('sheet:', sheetOut);
}

async function main() {
  const t0 = Date.now();
  const browser = await chromium.launch({ args: ['--disable-gpu-vsync'] });
  if (flag('sheet')) { await sheet(browser); await browser.close(); return; }
  console.log(`render ${cfg.left} vs ${cfg.right} | ${cfg.stage} | ${cfg.duration}s @${cfg.fps}fps | ${total} frames | ${workers} workers`);
  const per = Math.ceil(total / workers);
  let doneFrames = 0, audioB64 = null, winner = null;
  const jobs = [];
  for (let w = 0; w < workers; w++) {
    const a = w * per, b = Math.min(total, a + per);
    if (a >= b) break;
    jobs.push((async () => {
      const page = await browser.newPage();
      page.on('pageerror', (e) => console.log(`[w${w} pageerror]`, e.message));
      page.on('console', (m) => { if (m.type() === 'error' || (cfg.debug && w === workers - 1)) console.log(`[w${w}]`, m.text()); });
      await page.goto(url);
      const info = await page.evaluate((c) => SB.RenderAPI.init(c), cfg);
      winner = info.winner;
      await page.evaluate((k) => SB.RenderAPI.skipTo(k), a);
      const seg = path.join(tmp, `seg${w}.mp4`);
      await run('ffmpeg', ['-y', '-f', 'image2pipe', '-framerate', String(cfg.fps), '-c:v', 'mjpeg', '-i', '-',
        '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', String(cfg.fps), seg], (p) => {
        (async () => {
          for (let f = a; f < b; f++) {
            const data = await page.evaluate(() => SB.RenderAPI.next(0.93));
            const buf = Buffer.from(data.slice(data.indexOf(',') + 1), 'base64');
            if (!p.stdin.write(buf)) await new Promise((r) => p.stdin.once('drain', r));
            doneFrames++;
            if (doneFrames % 300 === 0) console.log(`  ${doneFrames}/${total} frames (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
          }
          p.stdin.end();
        })().catch((e) => { console.error(e); p.stdin.end(); });
      });
      if (b === total) {
        // worker สุดท้ายจำลองครบทั้งคลิป -> ได้รายการเสียงทั้งหมด
        audioB64 = await page.evaluate((m) => SB.RenderAPI.audio(m), cfg.music);
      }
      await page.close();
    })());
  }
  await Promise.all(jobs);
  await browser.close();
  // รวมภาพ
  const list = path.join(tmp, 'list.txt');
  fs.writeFileSync(list, jobs.map((_, w) => `file '${path.join(tmp, `seg${w}.mp4`)}'`).join('\n'));
  const wav = path.join(tmp, 'sfx.wav');
  fs.writeFileSync(wav, Buffer.from(audioB64, 'base64'));
  const D = cfg.duration;
  const audioArgs = musicFile
    ? ['-stream_loop', '-1', '-i', path.resolve(musicFile), '-filter_complex',
      // เพลงวนจนครบคลิป, ค่อย ๆ จางตอนจบ, หลบลงนิดหน่อยตอนมีเสียงหมัด/พลัง (sidechain)
      `[2:a]aresample=48000,volume=${musicVol},afade=t=in:d=0.5,afade=t=out:st=${Math.max(0, D - 2.5)}:d=2.5[m];` +
      `[1:a]aresample=48000,asplit[s1][s2];[m][s1]sidechaincompress=threshold=0.08:ratio=3:attack=5:release=250[md];` +
      `[md][s2]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[a]`, '-map', '0:v', '-map', '[a]']
    : ['-map', '0:v', '-map', '1:a', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11'];
  await run('ffmpeg', ['-y', '-f', 'concat', '-safe', '0', '-i', list, '-i', wav, ...audioArgs,
    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
    '-t', String(D), '-movflags', '+faststart', out]);
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`done: ${out} (winner ${winner}) in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}

main().catch((e) => { console.error(e); process.exit(1); });
