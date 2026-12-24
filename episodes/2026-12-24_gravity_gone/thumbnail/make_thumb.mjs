// Screenshot thumb.html -> cover.jpg (1080x1920). Run from this folder: node make_thumb.mjs [plate.jpg] [out.jpg]
import { createRequire } from 'module';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const plate = path.resolve(here, process.argv[2] || 'plate.jpg'), out = path.resolve(here, process.argv[3] || 'cover.jpg');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(path.join(here, 'thumb.html')) + '?plate=' + encodeURIComponent(pathToFileURL(plate).href));
await page.evaluate(() => document.fonts.ready);
await page.waitForFunction(() => { const i = document.querySelector('img'); return i.complete && i.naturalWidth > 0; });
await page.screenshot({ path: out, type: 'jpeg', quality: 93 });
console.log('OK', out, JSON.stringify(await page.evaluate(() => window.box())));
await browser.close();
