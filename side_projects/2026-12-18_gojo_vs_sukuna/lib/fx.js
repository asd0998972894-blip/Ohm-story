// Manga-style effects. All are pure functions of time (deterministic).
import { rng, clamp, win, EASE } from './core.js';

// expanding ring (world space)
export function shockwave(ctx, x, y, t, t0, opt = {}) {
  const u = (t - t0) / (opt.dur || 0.6); if (u < 0 || u > 1) return;
  const r = (opt.r || 500) * EASE.out(u);
  ctx.save(); ctx.globalAlpha = (1 - u) * (opt.alpha ?? 1);
  ctx.strokeStyle = opt.col || '#ffffff'; ctx.lineWidth = (opt.w || 30) * (1 - u) + 2;
  ctx.shadowColor = opt.glow || opt.col || '#fff'; ctx.shadowBlur = 30;
  ctx.beginPath(); ctx.ellipse(x, y, r, r * (opt.flat || 1), 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
}

// spiky impact burst star (world space)
export function burst(ctx, x, y, t, t0, opt = {}) {
  const u = (t - t0) / (opt.dur || 0.25); if (u < 0 || u > 1) return;
  const R = rng(opt.seed || 3), n = opt.n || 16, size = (opt.r || 220) * (0.6 + 0.6 * EASE.out(u));
  ctx.save(); ctx.globalAlpha = 1 - u * u;
  for (const [col, k] of [[opt.col || '#ffd8f0', 1], ['#ffffff', 0.55]]) {
    ctx.fillStyle = col; ctx.beginPath();
    for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2, rr = i % 2 ? size * k * (0.8 + R() * 0.6) : size * k * 0.28; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// screen flash
export function flash(ctx, W, H, t, t0, dur = 0.2, col = '255,255,255') {
  const u = (t - t0) / dur; if (u < 0 || u > 1) return;
  ctx.fillStyle = `rgba(${col},${(1 - u) * 0.9})`; ctx.fillRect(0, 0, W, H);
}

// manga impact frame: whole frame desaturated + inverted for a couple of frames
export function impactFrame(ctx, W, H, t, t0, dur = 0.07) {
  if (t < t0 || t > t0 + dur) return;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'difference'; ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  ctx.restore();
}

// radial speed lines around a screen point (manga focus lines)
export function speedLines(ctx, W, H, cx, cy, t, k = 1, col = '255,255,255') {
  if (k <= 0) return;
  const f = Math.floor(t * 30), R = rng(1000 + f);
  ctx.save();
  for (let i = 0; i < 70; i++) {
    const a = R() * Math.PI * 2, r0 = 260 + R() * 320, r1 = 1500, w = 2 + R() * 10;
    ctx.fillStyle = `rgba(${col},${(0.15 + R() * 0.45) * k})`;
    const ca = Math.cos(a), sa = Math.sin(a), px = -sa * w, py = ca * w;
    ctx.beginPath(); ctx.moveTo(cx + ca * r0, cy + sa * r0); ctx.lineTo(cx + ca * r1 + px, cy + sa * r1 + py); ctx.lineTo(cx + ca * r1 - px, cy + sa * r1 - py); ctx.fill();
  }
  ctx.restore();
}

// horizontal action lines (screen) for dashes
export function dashLines(ctx, W, H, t, k = 1, dir = 1) {
  if (k <= 0) return;
  const f = Math.floor(t * 30), R = rng(500 + f);
  ctx.save();
  for (let i = 0; i < 40; i++) { const y = R() * H, x = R() * W, L = 200 + R() * 600; ctx.fillStyle = `rgba(255,255,255,${(0.1 + R() * 0.35) * k})`; ctx.fillRect(dir > 0 ? x - L : x, y, L, 2 + R() * 4); }
  ctx.restore();
}

// debris chunks thrown from (x,y) at t0, with gravity; floor stops them
export function debris(ctx, x, y, t, t0, opt = {}) {
  const dt = t - t0; if (dt < 0 || dt > (opt.life || 2.5)) return;
  const R = rng(opt.seed || 7), n = opt.n || 24, g = 2600, floor = opt.floor ?? 1e9;
  ctx.save();
  for (let i = 0; i < n; i++) {
    const a = (opt.dir ?? -Math.PI / 2) + (R() - 0.5) * (opt.spread ?? 2.4), sp = (opt.speed || 900) * (0.4 + R() * 0.8);
    const size = (opt.size || 18) * (0.4 + R());
    let px = x + Math.cos(a) * sp * dt, py = y + Math.sin(a) * sp * dt + 0.5 * g * dt * dt;
    if (py > floor) py = floor;
    const rot = dt * (R() - 0.5) * 20;
    ctx.save(); ctx.translate(px, py); ctx.rotate(rot); ctx.globalAlpha = clamp(1 - (dt - (opt.life || 2.5) + 0.5) / 0.5);
    ctx.fillStyle = opt.col || (R() < 0.5 ? '#3b3858' : '#26243c');
    ctx.beginPath(); ctx.moveTo(-size, -size * 0.6); ctx.lineTo(size * 0.8, -size); ctx.lineTo(size, size * 0.5); ctx.lineTo(-size * 0.4, size); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

// glass shards: small bright triangles, faster and lighter than debris
export function shards(ctx, x, y, t, t0, opt = {}) {
  debris(ctx, x, y, t, t0, { n: 40, size: 7, speed: 700, spread: 6.2, life: 1.8, col: 'rgba(190,225,255,0.85)', ...opt });
}

// dust cloud puffs
export function dust(ctx, x, y, t, t0, opt = {}) {
  const dt = t - t0, life = opt.life || 2.2; if (dt < 0 || dt > life) return;
  const R = rng(opt.seed || 9), n = opt.n || 14;
  ctx.save();
  for (let i = 0; i < n; i++) {
    const a = Math.PI + R() * Math.PI, sp = (opt.speed || 300) * (0.3 + R());
    const px = x + Math.cos(a) * sp * EASE.out(clamp(dt / life)) * 1.6, py = y + Math.sin(a) * sp * 0.4 * EASE.out(clamp(dt / life)) - dt * 30;
    const r = (opt.r || 70) * (0.5 + R()) * (0.4 + dt / life * 1.4);
    ctx.globalAlpha = (1 - dt / life) * 0.55; ctx.fillStyle = opt.col || '#5a5577';
    ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// crackling energy sparks between two colours at a point
export function sparks(ctx, x, y, t, k = 1, cols = ['#43c6ff', '#ff2a48'], size = 120) {
  if (k <= 0) return;
  const f = Math.floor(t * 30), R = rng(77 + f);
  ctx.save(); ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const col = cols[i % cols.length]; ctx.strokeStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 20;
    ctx.lineWidth = 2 + R() * 4; ctx.globalAlpha = k;
    let px = x, py = y, a = R() * Math.PI * 2; ctx.beginPath(); ctx.moveTo(px, py);
    for (let s = 0; s < 5; s++) { a += (R() - 0.5) * 1.6; const L = size * (0.1 + R() * 0.25); px += Math.cos(a) * L; py += Math.sin(a) * L; ctx.lineTo(px, py); }
    ctx.stroke();
  }
  const g = ctx.createRadialGradient(x, y, 0, x, y, size * 0.8);
  g.addColorStop(0, `rgba(255,255,255,${0.9 * k})`); g.addColorStop(0.3, `rgba(220,160,255,${0.5 * k})`); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 1; ctx.shadowBlur = 0; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, size * 0.8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// big manga title text with stroke, slams in with scale (screen space)
export function slamText(ctx, text, x, y, t, t0, opt = {}) {
  const u = t - t0; if (u < 0 || (opt.until !== undefined && t > opt.until)) return;
  const s = u < 0.12 ? 2.6 - 1.6 * EASE.out(u / 0.12) : 1 + 0.03 * Math.sin(u * 8);
  const alpha = opt.until !== undefined ? clamp((opt.until - t) / 0.12) : 1;
  ctx.save(); ctx.translate(x, y); ctx.rotate(opt.rot || 0); ctx.scale(s, s); ctx.globalAlpha = alpha;
  ctx.font = `900 ${opt.size || 150}px "Impact","Arial Black",sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = (opt.size || 150) * 0.16; ctx.strokeStyle = opt.stroke || '#000';
  ctx.strokeText(text, 0, 0);
  ctx.shadowColor = opt.glow || opt.col || '#fff'; ctx.shadowBlur = 30; ctx.fillStyle = opt.col || '#fff'; ctx.fillText(text, 0, 0);
  ctx.restore();
}

// Gojo's Infinity: the hit stops in mid-air with blue ripples
export function infinityRipple(ctx, x, y, t, t0, opt = {}) {
  const u = (t - t0) / (opt.dur || 0.45); if (u < 0 || u > 1) return;
  ctx.save(); ctx.strokeStyle = '#8fe6ff'; ctx.shadowColor = '#43c6ff'; ctx.shadowBlur = 25;
  for (let i = 0; i < 3; i++) {
    const v = clamp(u * 1.4 - i * 0.18); if (v <= 0) continue;
    ctx.globalAlpha = (1 - v) * 0.9; ctx.lineWidth = 6 * (1 - v) + 1;
    const r = (opt.r || 60) * (0.3 + v);
    ctx.beginPath(); ctx.ellipse(x, y, r * 0.45, r, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1 - u; ctx.fillStyle = 'rgba(200,245,255,0.9)';
  ctx.beginPath(); ctx.arc(x, y, 10 * (1 - u) + 2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
