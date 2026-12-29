// Screenshot thumb.html -> cover.jpg (1080x1920). Run from this folder: node make_thumb.mjs [out.jpg]
import { createRequire } from 'module'; import { fileURLToPath, pathToFileURL } from 'url'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright'), here = path.dirname(fileURLToPath(import.meta.url)), out = path.resolve(here, process.argv[2] || 'cover.jpg');
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(path.join(here, 'thumb.html')).href); await page.evaluate(() => document.fonts.ready);
await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
await page.screenshot({ path: out, type: 'jpeg', quality: 93 }); console.log('OK', out, JSON.stringify(await page.evaluate(() => window.box()))); await browser.close();
