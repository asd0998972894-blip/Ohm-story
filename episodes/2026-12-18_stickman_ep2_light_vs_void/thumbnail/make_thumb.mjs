// Cover for Stickman EP2. Run from this folder: node make_thumb.mjs
// 1) grabs the background plate from ../battle.html at t = PLATE_T (beam clash: both fighters face each other, no winner shown)
// 2) screenshots thumb.html -> cover.png (1080x1920), then cover.jpg
import { createRequire } from 'module';
import { fileURLToPath, pathToFileURL } from 'url';
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const PLATE_T = 105.0;
const browser = await chromium.launch();
const vp = { viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 };
const p = await browser.newPage(vp);
await p.goto(pathToFileURL(path.join(here, '..', 'battle.html')).href);
await p.waitForFunction(() => typeof window.renderFrame === 'function' && document.fonts.status === 'loaded');
const url = await p.evaluate((t) => { window.renderFrame(t); return document.getElementById('c').toDataURL('image/png'); }, PLATE_T);
fs.writeFileSync(path.join(here, 'plate.png'), Buffer.from(url.split(',')[1], 'base64'));
const q = await browser.newPage(vp);
await q.goto(pathToFileURL(path.join(here, 'thumb.html')).href);
await q.evaluate(() => document.fonts.ready);
await q.screenshot({ path: path.join(here, 'cover.png') });
await browser.close();
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(here, 'cover.png'), '-q:v', '2', path.join(here, 'cover.jpg')]);
console.log('OK cover.png / cover.jpg');
