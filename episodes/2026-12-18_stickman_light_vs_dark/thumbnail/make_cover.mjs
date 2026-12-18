// ปกคลิป: เฟรมจากแอนิเมชัน (stickfight.js) + ข้อความ  ->  cover.jpg (1080x1920)
//   node make_cover.mjs [เวลาเฟรม วินาที, ค่าเริ่มต้น 46]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const js = fs.readFileSync(path.join(here, '../../../engine/episodes/stickman_light_vs_dark/stickfight.js'), 'utf8');
const T = +(process.argv[2] || 46);
const html = `<html><body style="margin:0;width:1080px;height:1920px;position:relative;overflow:hidden;background:#000">
<canvas id="c" width="1080" height="1920" style="position:absolute;left:0;top:0"></canvas>
<style>
 .t{position:absolute;width:100%;text-align:center;font-family:'Inter Display','Inter',sans-serif;font-weight:900;letter-spacing:2px}
 .light{top:150px;font-size:210px;color:#fff3c4;text-shadow:0 0 30px #ffcf4a,0 0 70px #ffb300,0 8px 0 #000}
 .vs{top:390px;font-size:110px;color:#fff;text-shadow:0 0 20px #fff,0 6px 0 #000;font-style:italic}
 .dark{top:500px;font-size:210px;color:#1a0628;-webkit-text-stroke:6px #c27bff;text-shadow:0 0 30px #9b3cff,0 0 70px #7a1fff}
 .who{top:1520px;font-size:96px;color:#fff;text-shadow:0 0 24px #000,0 6px 0 #000}
</style>
<div class="t light">LIGHT</div><div class="t vs">VS</div><div class="t dark">DARK</div><div class="t who">WHO WINS?</div>
</body></html>`;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
await page.setContent(html);
await page.addScriptTag({ content: js });
await page.evaluate((t) => window.STICK.render(document.getElementById('c').getContext('2d'), t), T);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: path.join(here, 'cover.jpg'), type: 'jpeg', quality: 92 });
await browser.close();
console.log('OK cover.jpg  frame t=' + T);
