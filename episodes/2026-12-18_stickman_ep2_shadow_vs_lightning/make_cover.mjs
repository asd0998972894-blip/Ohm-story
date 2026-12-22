// Cover / thumbnail for EP2 (1080x1920): the beam-clash frame + big Thai title. Does not reveal the winner.
//   node episodes/2026-12-18_stickman_ep2_shadow_vs_lightning/make_cover.mjs        (2D -> cover.png)
//   node episodes/2026-12-18_stickman_ep2_shadow_vs_lightning/make_cover.mjs --3d   (3D -> cover3d.png)
//   add --en for the English cover (-> cover_en.png / cover3d_en.png)
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const { chromium } = createRequire(import.meta.url)('playwright'); // pre-installed globally (NODE_PATH)
const dir = path.dirname(fileURLToPath(import.meta.url));
const T = 75.0; // frame of battle.html used as the picture (shadow titan vs lightning beam clash)
const D3 = process.argv.includes('--3d'), EN = process.argv.includes('--en');
const browser = await chromium.launch(D3 ? { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] } : {});
try {
  const p = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', (e) => console.error('PAGE ERROR:', e.message));
  await p.goto(pathToFileURL(path.join(dir, D3 ? 'battle3d.html' : 'battle.html')).href);
  await p.waitForFunction(() => typeof window.renderFrame === 'function' && document.fonts.status === 'loaded');
  const data = await p.evaluate(([T, EN]) => {
    window.renderFrame(T);
    const c = document.getElementById('c'), x = c.getContext('2d');
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    // darken top and bottom so the text reads on a phone
    for (const [y0, y1, a] of [[0, 640, 0.75], [1920, 1380, 0.8]]) {
      const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(0, Math.min(y0, y1), 1080, Math.abs(y1 - y0));
    }
    const txt = (s, cx, cy, size, fill, glow, font, rot = 0) => {
      x.save(); x.translate(cx, cy); x.rotate(rot); x.font = font || `bold ${size}px "Loma", sans-serif`;
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
      x.strokeStyle = '#000'; x.lineWidth = size * 0.2; x.strokeText(s, 0, 0);
      x.shadowColor = glow; x.shadowBlur = 50; x.fillStyle = fill; x.fillText(s, 0, 0); x.fillText(s, 0, 0);
      x.restore();
    };
    const IF = (n) => `italic 900 ${n}px "Inter Display", sans-serif`;
    if (EN) {
      txt('SHADOW', 430, 240, 150, '#D08BFF', '#A020F0', IF(150), -0.06);
      txt('VS', 560, 360, 110, '#FFFFFF', '#FFFFFF', IF(110));
      txt('LIGHTNING', 580, 480, 135, '#7FF4FF', '#00E5FF', IF(135), -0.06);
      txt('MAX POWER. WHO WINS?', 540, 1640, 70, '#FFFFFF', '#C266FF', IF(70));
    } else {
      txt('เงา', 300, 250, 230, '#D08BFF', '#A020F0', null, -0.06);
      txt('VS', 560, 300, 130, '#FFFFFF', '#FFFFFF', IF(130));
      txt('สายฟ้า', 760, 400, 175, '#7FF4FF', '#00E5FF', null, -0.06);
      txt('สกิลใหญ่สุด ๆ ใครจะชนะ?', 540, 1640, 80, '#FFFFFF', '#C266FF');
    }
    txt('STICKMAN BATTLE', 540, 1780, 64, '#FFFFFF', '#00E5FF', 'italic 900 64px "Inter Display", sans-serif');
    return c.toDataURL('image/png');
  }, [T, EN]);
  const out = path.join(dir, (D3 ? 'cover3d' : 'cover') + (EN ? '_en' : '') + '.png');
  fs.writeFileSync(out, Buffer.from(data.split(',')[1], 'base64'));
  console.log('cover:', out);
} finally { await browser.close(); }
