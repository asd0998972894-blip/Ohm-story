// Draw the 5 Spin Battle wheels (v3; add 2 for the old ones) with their odds into one 1080x1920 picture.
//   node preview_wheels_v2.mjs <out.png> [rules=3]
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(process.argv[2] || 'wheels_v2.png');
const page = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
body{margin:0;width:1080px;height:1920px;background:radial-gradient(circle at 50% 30%,#2a1648,#0d0818);font-family:"Loma","Noto Color Emoji",sans-serif;color:#fff;font-weight:bold}
h1{margin:0;padding:34px 0 6px;text-align:center;font-size:64px;color:#ffe14a;-webkit-text-stroke:8px #2a0f00;paint-order:stroke fill}
.sub{text-align:center;font-size:30px;color:#cfc6ff;margin-bottom:10px}
.row{display:flex;align-items:center;height:345px;padding:0 30px;gap:24px}
.wheel{position:relative;width:320px;height:320px;flex:none}
.wheel canvas{width:320px;height:320px}
.ptr{position:absolute;left:146px;top:-8px;width:0;height:0;border-left:14px solid transparent;border-right:14px solid transparent;border-top:30px solid #ff3a3a;filter:drop-shadow(0 2px 2px #000)}
table{border-collapse:collapse;font-size:21px;flex:1;line-height:30px}
td{padding:0 6px}
.t{border-radius:8px;padding:0 8px;font-size:17px}
.pc{text-align:right;color:#ffe9a0}
.legend{text-align:center;font-size:26px;color:#d8d0ff;padding-top:4px}
</style></head><body><h1>วงล้อ 10 ช่อง · มีเปอร์เซ็นต์จริง</h1>
<div class="sub">ช่องกว้าง = โอกาสออกจริง · วงสุดท้ายการันตีของแรร์ ถ้ายังไม่ได้เลย</div><div id="rows"></div>
<script type="module">
import { wheelsFor, TIERS } from './lib/gacha.js';
import { drawWeightedFace, TIER_STYLE } from './lib/wheel_face.js';
await document.fonts.load('40px Loma');
const rows = document.getElementById('rows');
for (const w of wheelsFor(${+(process.argv[3] || 3)})) {
  const row = document.createElement('div'); row.className = 'row';
  const wd = document.createElement('div'); wd.className = 'wheel'; const c = document.createElement('canvas'); c.width = c.height = 960; wd.appendChild(c);
  const p = document.createElement('div'); p.className = 'ptr'; wd.appendChild(p); row.appendChild(wd);
  drawWeightedFace(c, w.slots, { title: w.title });
  const tb = document.createElement('table');
  tb.innerHTML = w.slots.map(s => '<tr><td>' + s.icon + ' ' + s.label + (s.isNew ? ' <span style="background:#ff3a3a;border-radius:8px;padding:0 7px;font-size:16px">ใหม่</span>' : '') + '</td><td><span class="t" style="background:' + TIER_STYLE[s.tier].b + ';color:' + TIER_STYLE[s.tier].text + '">' + TIER_STYLE[s.tier].label + '</span></td><td class="pc">' + s.weight + '%</td></tr>').join('');
  row.appendChild(tb); rows.appendChild(row);
}
window.DONE = true;
</script></body></html>`;
const srv = http.createServer((req, res) => {
  if (req.url === '/' ) { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end(page); }
  const f = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
}).listen(0);
const port = srv.address().port;
const browser = await chromium.launch();
const pg = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
pg.on('pageerror', (e) => console.error('page error:', e.message));
await pg.goto(`http://127.0.0.1:${port}/`);
await pg.waitForFunction(() => window.DONE === true, null, { timeout: 30000 });
await pg.screenshot({ path: out });
await browser.close(); srv.close();
console.log('OK', out);
