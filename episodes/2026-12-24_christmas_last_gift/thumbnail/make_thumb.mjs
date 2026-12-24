// Screenshot thumb.html -> cover.jpg (1080x1920). Run from this folder: node make_thumb.mjs
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
await page.goto('file://' + path.join(here, 'thumb.html'));
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: path.join(here, 'cover.jpg'), type: 'jpeg', quality: 93 });
await browser.close();
console.log('OK cover.jpg');
