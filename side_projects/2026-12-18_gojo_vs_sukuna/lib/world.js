// Shinjuku at night: sky, moon, parallax skyline, climbable foreground buildings (windows that shatter,
// wall holes), street with craters and cracks, falling snow.
import { rng, clamp, win } from './core.js';

export const GROUND = 1650;

export function sky(ctx, W, H, cam) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  const k = clamp((cam.y + 400) / 2000); // lower camera = more city glow
  g.addColorStop(0, '#050817'); g.addColorStop(0.55, `rgb(${18 + 30 * k},${16 + 10 * k},${48 + 20 * k})`); g.addColorStop(1, `rgb(${60 + 40 * k},${30 + 10 * k},${70})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

function layer(ctx, cam, k, fn) { ctx.save(); ctx.translate(cam.x * (1 - k), cam.y * (1 - k)); fn(); ctx.restore(); }

export function moon(ctx, cam) {
  layer(ctx, cam, 0.12, () => {
    const x = 225, y = -391;
    ctx.save(); ctx.shadowColor = '#cfe0ff'; ctx.shadowBlur = 80; ctx.fillStyle = '#e9efff';
    ctx.beginPath(); ctx.arc(x, y, 95, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.fillStyle = 'rgba(160,175,210,0.35)';
    for (const [dx, dy, r] of [[-30, -20, 18], [25, 30, 12], [10, -45, 9], [-10, 40, 14]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2); ctx.fill(); }
  });
}

const skylines = {};
function makeSkyline(seed, n, minH, maxH, wMin, wMax) {
  const r = rng(seed), out = []; let x = -1600;
  while (x < 2800) { const w = wMin + r() * (wMax - wMin); out.push({ x, w, h: minH + r() * (maxH - minH), s: r() * 1e6 | 0, ant: r() < 0.25 }); x += w + r() * 20; }
  return out;
}
export function skyline(ctx, cam, t) {
  const L = [
    { k: 0.25, seed: 11, base: 1350, col: '#1a1838', win: 'rgba(255,200,120,0.28)', min: 400, max: 1100 },
    { k: 0.5, seed: 23, base: 1500, col: '#121127', win: 'rgba(255,210,130,0.45)', min: 300, max: 900 },
  ];
  for (const l of L) {
    const sl = skylines[l.seed] ||= makeSkyline(l.seed, 0, l.min, l.max, 90, 220);
    layer(ctx, cam, l.k, () => {
      for (const b of sl) {
        const top = l.base - b.h;
        ctx.fillStyle = l.col; ctx.fillRect(b.x, top, b.w, b.h + 2000);
        if (b.ant) { ctx.fillRect(b.x + b.w / 2 - 3, top - 70, 6, 70); ctx.fillStyle = Math.sin(t * 3 + b.s) > 0 ? '#ff3344' : '#551118'; ctx.fillRect(b.x + b.w / 2 - 5, top - 76, 10, 10); }
        const r = rng(b.s); ctx.fillStyle = l.win;
        for (let y = top + 20; y < l.base; y += 34) for (let x = b.x + 12; x < b.x + b.w - 14; x += 26) if (r() < 0.38) ctx.fillRect(x, y, 12, 16);
      }
    });
  }
}

// Foreground building: {x, w, top, seed, col}. dmg: [{t, x, y, r}] shatter windows within r after t; holes: [{t,x,y,r}]
export function building(ctx, b, t, dmg = [], holes = []) {
  const r = rng(b.seed);
  ctx.fillStyle = b.col || '#1d1b33'; ctx.fillRect(b.x, b.top, b.w, GROUND - b.top);
  // edge highlight (moonlight)
  ctx.fillStyle = 'rgba(150,170,255,0.10)'; ctx.fillRect(b.x, b.top, 6, GROUND - b.top);
  // roof ledge + water tank / rail
  ctx.fillStyle = '#2b2848'; ctx.fillRect(b.x - 10, b.top - 14, b.w + 20, 18);
  ctx.strokeStyle = '#2b2848'; ctx.lineWidth = 4;
  for (let x = b.x; x <= b.x + b.w; x += 30) { ctx.beginPath(); ctx.moveTo(x, b.top - 14); ctx.lineTo(x, b.top - 46); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(b.x - 6, b.top - 46); ctx.lineTo(b.x + b.w + 6, b.top - 46); ctx.stroke();
  // windows
  for (let y = b.top + 40; y < GROUND - 60; y += 70) {
    for (let x = b.x + 22; x < b.x + b.w - 40; x += 52) {
      const lit = r() < 0.55, cx = x + 15, cy = y + 20;
      let broken = false;
      for (const d of dmg) if (t >= d.t && Math.hypot(cx - d.x, cy - d.y) < d.r * Math.min(1, (t - d.t) * 6 + 0.2)) broken = true;
      if (broken) {
        ctx.fillStyle = '#05050c'; ctx.fillRect(x, y, 30, 40);
        ctx.fillStyle = 'rgba(170,210,255,0.5)';
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 12, y); ctx.lineTo(x, y + 14); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x + 30, y + 40); ctx.lineTo(x + 18, y + 40); ctx.lineTo(x + 30, y + 26); ctx.fill();
      } else {
        ctx.fillStyle = lit ? (r() < 0.5 ? '#ffd27a' : '#ffbf5e') : '#2a2d4f';
        ctx.fillRect(x, y, 30, 40);
        if (lit) { ctx.fillStyle = 'rgba(255,220,140,0.12)'; ctx.fillRect(x - 6, y - 6, 42, 52); }
      }
    }
  }
  for (const h of holes) if (t >= h.t) wallHole(ctx, h.x, h.y, h.r * Math.min(1, (t - h.t) * 10), h.seed || 5);
}

export function wallHole(ctx, x, y, r, seed) {
  const R = rng(seed); ctx.fillStyle = '#04040a'; ctx.beginPath();
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, rr = r * (0.6 + R() * 0.5); i ? ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#3a3658'; ctx.lineWidth = 5; ctx.stroke();
}

export function street(ctx, t) {
  // solid ground in cross-section: sidewalk curb, asphalt road, then concrete/earth below
  const g = ctx.createLinearGradient(0, GROUND, 0, GROUND + 1400);
  g.addColorStop(0, '#2a2638'); g.addColorStop(0.12, '#221e2e'); g.addColorStop(1, '#120f18');
  ctx.fillStyle = g; ctx.fillRect(-3000, GROUND, 7000, 4000);
  ctx.fillStyle = '#4a4560'; ctx.fillRect(-3000, GROUND, 7000, 16);          // curb top edge
  ctx.fillStyle = '#34304a'; ctx.fillRect(-3000, GROUND + 16, 7000, 90);     // asphalt
  ctx.fillStyle = '#1b1826'; ctx.fillRect(-3000, GROUND + 106, 7000, 10);    // road base line
  // concrete / soil texture: stones and strata
  const R = rng(321);
  for (let i = 0; i < 700; i++) {
    const x = -3000 + R() * 7000, y = GROUND + 125 + R() * 1300, w = 8 + R() * 34, h = 4 + R() * 12;
    ctx.fillStyle = R() < 0.5 ? 'rgba(80,72,100,0.45)' : 'rgba(10,8,14,0.5)'; ctx.fillRect(x, y, w, h);
  }
  ctx.strokeStyle = 'rgba(70,62,90,0.5)'; ctx.lineWidth = 4;
  for (const dy of [260, 520, 860]) { ctx.beginPath(); for (let x = -3000; x <= 4000; x += 120) ctx.lineTo(x, GROUND + dy + Math.sin(x * 0.01 + dy) * 14); ctx.stroke(); }
  ctx.fillStyle = '#d9c46a';
  for (let x = -3000; x < 4000; x += 160) ctx.fillRect(x, GROUND + 56, 80, 8);
  // street lamps
  for (let x = -1200; x < 2400; x += 520) {
    ctx.fillStyle = '#2d2b45'; ctx.fillRect(x, GROUND - 220, 8, 220); ctx.fillRect(x, GROUND - 220, 50, 7);
    ctx.save(); ctx.shadowColor = '#ffd890'; ctx.shadowBlur = 40; ctx.fillStyle = '#ffe6b0'; ctx.fillRect(x + 36, GROUND - 214, 20, 8); ctx.restore();
    const g = ctx.createRadialGradient(x + 46, GROUND, 0, x + 46, GROUND, 160);
    g.addColorStop(0, 'rgba(255,210,140,0.22)'); g.addColorStop(1, 'rgba(255,210,140,0)'); ctx.fillStyle = g; ctx.fillRect(x - 120, GROUND - 40, 330, 80);
  }
}

// branching crack lines from (x,y). dir: base angle, spread. progress 0..1
const crackCache = {};
export function cracks(ctx, x, y, seed, size, progress, opt = {}) {
  const key = seed + ':' + size + ':' + (opt.dir ?? 'all');
  const lines = crackCache[key] ||= (() => {
    const R = rng(seed), out = [];
    const n = opt.n || 9;
    for (let i = 0; i < n; i++) {
      const base = opt.dir !== undefined ? opt.dir + (R() - 0.5) * (opt.spread ?? 1.2) : (i / n) * Math.PI * 2 + R() * 0.4;
      const pts = [[0, 0]]; let a = base, px = 0, py = 0; const L = size * (0.5 + R() * 0.6), steps = 7;
      for (let s = 1; s <= steps; s++) { a += (R() - 0.5) * 0.9; px += Math.cos(a) * L / steps; py += Math.sin(a) * L / steps * (opt.flat ?? 1); pts.push([px, py]); }
      out.push(pts);
      if (R() < 0.6) { const j = 2 + (R() * 3 | 0); const b = [pts[j]]; let bx = pts[j][0], by = pts[j][1], ba = a + (R() < 0.5 ? 0.8 : -0.8);
        for (let s = 0; s < 3; s++) { bx += Math.cos(ba) * L / 8; by += Math.sin(ba) * L / 8 * (opt.flat ?? 1); b.push([bx, by]); } out.push(b); }
    }
    return out;
  })();
  const p = clamp(progress);
  ctx.save(); ctx.translate(x, y); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const pass of [[opt.glow || 'rgba(255,60,80,0.5)', 9], ['#05040a', 4]]) {
    ctx.strokeStyle = pass[0]; ctx.lineWidth = pass[1];
    for (const pts of lines) {
      const m = Math.max(1, Math.floor(p * (pts.length - 1)) + 1);
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i <= Math.min(m, pts.length - 1); i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke();
    }
  }
  ctx.restore();
}

export function crater(ctx, x, y, r, seed, t, t0) {
  if (t < t0) return;
  const k = Math.min(1, (t - t0) * 8), R = rng(seed);
  ctx.save(); ctx.fillStyle = '#060510'; ctx.beginPath(); ctx.moveTo(x - r * k * 1.4, y);
  for (let i = 1; i < 20; i++) { const a = (i / 20) * Math.PI; const rr = r * k * (0.75 + R() * 0.3); ctx.lineTo(x - Math.cos(a) * rr * 1.4, y + Math.sin(a) * rr * 0.6); }
  ctx.lineTo(x + r * k * 1.4, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2f2c4a';
  for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI, cx = x - Math.cos(a) * r * k * 1.45, w = 18 + R() * 26, h = 14 + R() * 30;
    ctx.beginPath(); ctx.moveTo(cx - w / 2, y + 4); ctx.lineTo(cx - w * 0.1, y - h * k); ctx.lineTo(cx + w / 2, y + 2); ctx.fill(); }
  ctx.restore();
}

// screen-space snow
export function snow(ctx, W, H, t, amt = 1, maxY = H) {
  const R = rng(99);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, Math.max(0, maxY)); ctx.clip();
  for (let i = 0; i < 160 * amt; i++) {
    const sx = R() * W, sy = R() * H, sp = 40 + R() * 90, sz = 1.5 + R() * 3.5, ph = R() * 6;
    const x = ((sx + Math.sin(t * 0.8 + ph) * 30 + t * 18) % W + W) % W, y = (sy + t * sp) % H;
    ctx.fillStyle = `rgba(235,240,255,${0.35 + sz / 10})`; ctx.beginPath(); ctx.arc(x, y, sz, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function vignette(ctx, W, H, k = 0.6) {
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${k})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
