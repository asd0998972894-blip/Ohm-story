// Dump the sound cues from battle.html (window.SFX, window.B, window.DURATION) to events.json,
// so build_audio.py uses exactly the same times as the picture.
//   node episodes/2026-12-18_stickman_ep2_light_vs_void/audio/dump_events.mjs
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage();
page.on('pageerror', (e) => { console.error('PAGE ERROR:', e.message); process.exitCode = 1; });
await page.goto(pathToFileURL(path.join(here, '..', 'battle.html')).href);
await page.waitForFunction(() => typeof window.renderFrame === 'function');
const data = await page.evaluate(() => ({ duration: window.DURATION, B: window.B, sfx: window.SFX }));
await browser.close();
fs.writeFileSync(path.join(here, 'events.json'), JSON.stringify(data, null, 1));
console.log(`events.json: ${data.sfx.length} sound cues, ${data.duration} s`);
