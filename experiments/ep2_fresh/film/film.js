// "The Fifth Element" — a fresh, self-contained vertical short (1080x1920).
// Shadow-theatre look: ink silhouettes, coloured only by light. White = the fifth element (Ohm). Red = the enemy's eyes.
// Violet-rimmed black = the black fire. Every frame is a pure function of t (seek), so renders are deterministic.
const W = 1080, H = 1920;
const cv = document.getElementById('c'); const ctx = cv.getContext('2d');

// ---------- utils ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const E = {
  lin: (x) => x, out: (x) => 1 - Math.pow(1 - x, 3), in: (x) => x * x * x,
  io: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  out5: (x) => 1 - Math.pow(1 - x, 5),
  back: (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
};
const P = (t, a, b, e = E.io) => e(clamp((t - a) / (b - a)));
function rng(s) { return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let q = Math.imul(s ^ (s >>> 15), 1 | s); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; }; }
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const noise = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i), hash(i + 1), u); };
function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${clamp(a)})`; }

// palette (one job per colour)
const INK = '#08050e', BG0 = '#0d0a22', BG1 = '#1c1340', MOON = '#7d92ff', VIOLET = '#8a4dff', RED = '#ff2b2b', WHITE = '#f2f6ff';
const ELEM = { fire: '#ff6a2a', water: '#3ab4ff', wind: '#7dffb0', earth: '#ffbf3a' };

function glow(x, y, r, col, a = 1) {
  if (a <= 0.003 || r <= 0.5) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(col, a)); g.addColorStop(0.3, rgba(col, a * 0.38)); g.addColorStop(1, rgba(col, 0));
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.restore();
}
function softDark(x, y, r, a = 1) { if (r < 0.5) return; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(3,1,8,${a})`); g.addColorStop(0.6, `rgba(3,1,8,${a * 0.85})`); g.addColorStop(1, 'rgba(3,1,8,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); }
function circle(x, y, r) { ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, Math.PI * 2); ctx.fill(); }

// ---------- camera ----------
let CAM = { x: 0, y: 0, z: 1, sx: 0, sy: 0, rot: 0 };
function cam(par = 1) {
  const z = 1 + (CAM.z - 1) * par;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.translate(W / 2 + CAM.sx, H / 2 + CAM.sy); ctx.rotate(CAM.rot * par); ctx.scale(z, z); ctx.translate(-CAM.x * par, -CAM.y * par);
}
function screen() { ctx.setTransform(1, 0, 0, 1, 0, 0); }
function shake(t, amt) { return [ (noise(t * 31) - 0.5) * amt, (noise(t * 29 + 7) - 0.5) * amt ]; }

// ---------- figures (silhouette rigs) ----------
const POSE0 = { lean: 0, crouch: 0, head: 0, hipF: 0.04, kneeF: 0.02, hipB: -0.04, kneeB: 0.02, shF: 0.08, elF: 0.12, shB: -0.08, elB: 0.12 };
const KINDS = {
  ohm: { leg: 0.86, thigh: 0.45, shin: 0.43, torso: 0.56, hipW: 0.26, shW: 0.34, head: 0.34, ua: 0.31, fa: 0.3, limb: 0.115 },
  soldier: { leg: 0.9, thigh: 0.47, shin: 0.45, torso: 0.6, hipW: 0.3, shW: 0.44, head: 0.3, ua: 0.33, fa: 0.31, limb: 0.14 },
  cmd: { leg: 0.92, thigh: 0.48, shin: 0.46, torso: 0.66, hipW: 0.36, shW: 0.62, head: 0.32, ua: 0.36, fa: 0.34, limb: 0.17 },
};
const mix = (a, b, k) => { const o = {}; for (const key in POSE0) o[key] = lerp(a[key] ?? POSE0[key], b[key] ?? POSE0[key], k); return o; };
function walk(t, amt = 1, speed = 1) {
  const ph = t * Math.PI * 2 * speed;
  return { hipF: Math.sin(ph) * 0.42 * amt, kneeF: Math.max(0, -Math.cos(ph)) * 0.65 * amt, hipB: -Math.sin(ph) * 0.42 * amt, kneeB: Math.max(0, Math.cos(ph)) * 0.65 * amt,
    shF: -Math.sin(ph) * 0.32 * amt, elF: 0.3, shB: Math.sin(ph) * 0.32 * amt, elB: 0.3, crouch: Math.abs(Math.sin(ph)) * 0.025 * amt, lean: 0.06 * amt };
}
const rot = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const dirA = (a, l) => [Math.sin(a) * l, Math.cos(a) * l];

function rig(o) {
  const K = KINDS[o.kind], p = { ...POSE0, ...o.pose };
  const hip = [0, -K.leg + p.crouch];
  const sh = add(hip, rot([0, -K.torso], p.lean));
  const neck = add(sh, rot([0, -0.04], p.lean));
  const headA = p.lean + p.head;
  const headC = add(neck, rot([0, -K.head * 0.55], headA));
  const arm = (s, e) => { const el = add(sh, dirA(p.lean + s, K.ua)); return [el, add(el, dirA(p.lean + s + e, K.fa))]; };
  const leg = (h, k) => { const kn = add(hip, dirA(h, K.thigh)); return [kn, add(kn, dirA(h - k, K.shin))]; };
  const [elF, handF] = arm(p.shF, p.elF), [elB, handB] = arm(p.shB, p.elB);
  const [knF, ftF] = leg(p.hipF, p.kneeF), [knB, ftB] = leg(p.hipB, p.kneeB);
  const Wp = (v) => [o.x + v[0] * o.s * o.face, o.y + v[1] * o.s];
  const Hp = (x, y) => Wp(add(headC, rot([x * K.head, y * K.head], headA)));
  return { K, p, hip, sh, neck, headC, headA, elF, handF, elB, handB, knF, ftF, knB, ftB, Wp, Hp };
}

function poly(pts) { ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); ctx.fill(); }
function limb(pts, w) { ctx.lineWidth = w; ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke(); }

function drawFigShape(o, R, col, dx, dy, t) {
  const { K, p, Wp, Hp } = R, s = o.s, f = o.face;
  const T = (v) => { const q = Wp(v); return [q[0] + dx, q[1] + dy]; };
  const TH = (x, y) => { const q = Hp(x, y); return [q[0] + dx, q[1] + dy]; };
  ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const lw = K.limb * s;
  // cape (commander) — behind everything
  if (o.kind === 'cmd') {
    const wv = (i) => Math.sin(t * 2.2 + i * 1.3) * 0.05;
    poly([T(add(R.sh, [0.12, -0.02])), T(add(R.sh, [-0.2, -0.04])), T([-0.55 + wv(0), -0.08]), T([-0.3 + wv(1), 0.0]), T([-0.05 + wv(2), -0.06]), T([0.12, -0.1])]);
  }
  // scarf (Ohm) — trails behind
  if (o.kind === 'ohm' && o.scarf !== false) {
    const wind = o.wind ?? 1, pts = [], pts2 = [];
    for (let i = 0; i <= 9; i++) {
      const u = i / 9, x = -0.04 - u * 0.95 * wind, y = 0.03 + u * 0.28 * (1.3 - wind * 0.6) + Math.sin(t * 6 - i * 0.8) * 0.045 * u * wind;
      const th = lerp(0.085, 0.02, u);
      pts.push(T(add(R.neck, rot([x, y - th], 0)))); pts2.unshift(T(add(R.neck, rot([x, y + th], 0))));
    }
    poly(pts.concat(pts2));
  }
  limb([T(R.hip), T(R.knB), T(R.ftB)], lw); limb([T(R.sh), T(R.elB), T(R.handB)], lw * 0.92);
  // torso
  const hl = rot([-K.hipW / 2, 0], p.lean), hr = rot([K.hipW / 2, 0], p.lean), sl = rot([-K.shW / 2, 0], p.lean), sr = rot([K.shW / 2, 0], p.lean);
  poly([T(add(R.hip, hl)), T(add(R.hip, hr)), T(add(R.sh, sr)), T(add(R.sh, sl))]);
  limb([T(add(R.hip, hl)), T(add(R.sh, sl))], lw * 0.5); limb([T(add(R.hip, hr)), T(add(R.sh, sr))], lw * 0.5);
  limb([T(R.hip), T(R.knF), T(R.ftF)], lw); limb([T(R.sh), T(R.elF), T(R.handF)], lw * 0.92);
  // feet
  for (const ft of [R.ftF, R.ftB]) poly([T(add(ft, [-0.04, -0.04])), T(add(ft, [0.13, -0.03])), T(add(ft, [0.14, 0.03])), T(add(ft, [-0.05, 0.03]))]);
  // neck + head
  limb([T(R.sh), T(R.neck)], lw * 0.9);
  if (o.kind === 'ohm') {
    poly([TH(-0.5, -0.45), TH(0.46, -0.48), TH(0.52, 0.42), TH(-0.48, 0.48)]);
    // spiky hair
    poly([TH(-0.62, 0.1), TH(-0.78, -0.1), TH(-0.6, -0.35), TH(-0.85, -0.62), TH(-0.45, -0.6), TH(-0.42, -0.98), TH(-0.12, -0.7), TH(0.05, -1.05), TH(0.2, -0.68),
      TH(0.48, -0.9), TH(0.48, -0.55), TH(0.66, -0.52), TH(0.5, -0.28), TH(0.2, -0.36), TH(-0.3, -0.25), TH(-0.5, 0.1)]);
  } else if (o.kind === 'soldier') {
    poly([TH(-0.5, -0.4), TH(0.45, -0.45), TH(0.5, 0.45), TH(-0.48, 0.5)]);
    poly([TH(-0.6, -0.3), TH(0.55, -0.42), TH(0.4, -0.7), TH(0.05, -1.3), TH(-0.2, -0.7), TH(-0.55, -0.6)]);
    if (o.spear) { const hd = R.handF, tip = add(hd, [0.25, -1.55]), butt = add(hd, [-0.08, 0.5]); limb([T(butt), T(tip)], s * 0.035); poly([T(add(tip, [-0.05, 0.05])), T(add(tip, [0.06, -0.28])), T(add(tip, [0.08, 0.06]))]); }
  } else if (o.kind === 'cmd') {
    poly([TH(-0.55, -0.45), TH(0.5, -0.5), TH(0.56, 0.5), TH(-0.52, 0.55)]);
    // horns
    poly([TH(-0.35, -0.45), TH(-0.75, -0.9), TH(-0.95, -1.6), TH(-0.55, -1.05), TH(-0.1, -0.5)]);
    poly([TH(0.15, -0.5), TH(0.55, -1.0), TH(0.95, -1.55), TH(0.75, -0.9), TH(0.45, -0.45)]);
    // pauldron spikes
    for (const sp of [-1, 1]) { const b = add(R.sh, rot([sp * K.shW * 0.42, 0], p.lean)); poly([T(add(b, [-0.13, 0.05])), T(add(b, [sp * 0.05, -0.28])), T(add(b, [0.13, 0.05]))]); }
  }
}

// draws the figure with an optional rim light and eyes; returns screen-space anchors (pre-camera world coords)
function figure(o, t = 0) {
  const R = rig(o);
  if (o.rim && o.rimA > 0.01) {
    ctx.save(); ctx.globalAlpha = clamp(o.rimA); ctx.filter = `blur(${o.rimBlur ?? 3}px)`; drawFigShape(o, R, o.rim, o.rimDx || 0, o.rimDy || 0, t); ctx.filter = 'none'; ctx.restore();
  }
  drawFigShape(o, R, o.body || INK, 0, 0, t);
  if (o.eyes && o.eyeA > 0.01) {
    const open = o.eyeOpen ?? 1;
    const ex = o.kind === 'cmd' ? [[0.12, 0.0], [0.38, 0.0]] : [[0.16, -0.02], [0.38, -0.02]];
    for (const [x, y] of ex) {
      const q = R.Hp(x, y), r = o.s * KINDS[o.kind].head;
      ctx.save(); ctx.fillStyle = rgba(o.eyes, o.eyeA);
      ctx.beginPath(); ctx.ellipse(q[0], q[1], r * (o.kind === 'cmd' ? 0.12 : 0.07), Math.max(0.5, r * (o.kind === 'cmd' ? 0.04 : 0.085) * open), R.headA * o.face, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      glow(q[0], q[1], r * (o.kind === 'cmd' ? 0.6 : 0.35) * (o.eyeGlow ?? 1), o.eyes, 0.55 * o.eyeA);
    }
  }
  return { handF: R.Wp(R.handF), handB: R.Wp(R.handB), head: R.Wp(R.headC), sh: R.Wp(R.sh), R };
}

// ---------- effects ----------
function flame(x, y, s, t, { dark = true, n = 28, h = 1.0, spread = 0.36, seed = 1, k = 1, col = VIOLET } = {}) {
  if (k <= 0.01) return;
  const r = rng(seed), parts = [];
  for (let i = 0; i < n; i++) {
    const ph = r(), sp = 0.8 + r() * 0.7, ox = (r() - 0.5) * spread, wob = r() * 6.28, sz = 0.6 + r() * 0.6;
    const u = (t * 1.15 * sp + ph) % 1;
    parts.push([x + (ox * (1 - u * 0.7) + Math.sin(t * 5 + wob + u * 4) * 0.07) * s, y - u * h * s * k, s * 0.17 * Math.pow(1 - u, 0.8) * sz * k, u]);
  }
  for (const [px, py, rad, u] of parts) glow(px, py, rad * 2.6, col, 0.22 * (1 - u) * k);
  if (dark) for (const [px, py, rad] of parts) softDark(px, py, rad * 1.25, 0.95);
  else { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const [px, py, rad, u] of parts) { ctx.fillStyle = rgba(col, 0.5 * (1 - u)); circle(px, py, rad * 0.8); } ctx.restore(); }
}
function fireball(x, y, rad, t, dir = 1, k = 1, seed = 3) {
  if (k <= 0.01) return;
  glow(x, y, rad * 4.5, VIOLET, 0.45 * k);
  const r = rng(seed);
  for (let i = 0; i < 46; i++) { // flames streaming back from the direction of travel
    const ph = r(), u = (t * 2.4 + ph) % 1, a = (r() - 0.5) * 1.9;
    const px = x - dir * u * rad * 3.4 + Math.cos(a) * rad * 0.35 * u, py = y + Math.sin(a) * rad * 1.1 * u + Math.sin(t * 9 + i) * rad * 0.1;
    const rr = rad * 0.75 * (1 - u) + 2;
    glow(px, py, rr * 2.2, VIOLET, 0.22 * (1 - u) * k);
    softDark(px, py, rr, 0.9 * k);
  }
  // corona tongues licking outward
  for (let i = 0; i < 18; i++) { const a = i / 18 * 6.28 + t * 1.7, u = (t * 1.8 + hash(i)) % 1, l = rad * (0.85 + u * 0.6);
    glow(x + Math.cos(a) * l, y + Math.sin(a) * l, rad * 0.5 * (1 - u), VIOLET, 0.35 * (1 - u) * k); softDark(x + Math.cos(a) * l, y + Math.sin(a) * l, rad * 0.32 * (1 - u) + 1, 0.8 * k); }
  const g = ctx.createRadialGradient(x, y, 0, x, y, rad * 1.12);
  g.addColorStop(0, `rgba(2,0,6,${k})`); g.addColorStop(0.72, `rgba(4,1,12,${k})`); g.addColorStop(0.88, rgba('#b48cff', 0.9 * k)); g.addColorStop(1, rgba(VIOLET, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad * 1.12, 0, Math.PI * 2); ctx.fill();
}
function burst(x, y, s, t, k, fade = 0) { // the fifth element: shield of white light
  const a = k * (1 - fade);
  if (a <= 0.01) return;
  glow(x, y, s * 6 * (0.5 + k * 0.5), WHITE, 0.55 * a);
  glow(x, y, s * 2.2, WHITE, 0.9 * a);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  // rays
  const r = rng(11);
  for (let i = 0; i < 16; i++) {
    const ang = r() * 6.28 + t * 0.15, len = s * (3 + r() * 5) * k, wdt = 0.03 + r() * 0.05;
    const g = ctx.createLinearGradient(x, y, x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    g.addColorStop(0, rgba(WHITE, 0.35 * a)); g.addColorStop(1, rgba(WHITE, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang - wdt) * len, y + Math.sin(ang - wdt) * len); ctx.lineTo(x + Math.cos(ang + wdt) * len, y + Math.sin(ang + wdt) * len); ctx.closePath(); ctx.fill();
  }
  // rings
  for (let i = 0; i < 3; i++) {
    const rr = s * (0.9 + i * 0.45) * (0.3 + k * 0.7);
    ctx.strokeStyle = rgba(WHITE, (0.85 - i * 0.22) * a); ctx.lineWidth = s * (0.06 - i * 0.015);
    ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.stroke();
  }
  // rune ticks on the outer ring
  ctx.strokeStyle = rgba(WHITE, 0.6 * a); ctx.lineWidth = s * 0.02;
  for (let i = 0; i < 24; i++) { const ang = i / 24 * 6.28 + t * 0.8, r1 = s * 1.35 * (0.3 + k * 0.7), r2 = r1 + s * (i % 3 ? 0.06 : 0.14);
    ctx.beginPath(); ctx.moveTo(x + Math.cos(ang) * r1, y + Math.sin(ang) * r1); ctx.lineTo(x + Math.cos(ang) * r2, y + Math.sin(ang) * r2); ctx.stroke(); }
  ctx.restore();
}
function sparks(x, y, s, t0, t, { n = 60, col = WHITE, seed = 5, speed = 1, life = 1.6, grav = 0.25 } = {}) {
  const dt = t - t0; if (dt < 0) return;
  const r = rng(seed);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const ang = r() * 6.28, v = (0.6 + r() * 1.6) * s * speed, l = life * (0.5 + r() * 0.8), u = dt / l;
    if (u >= 1) continue;
    const d = v * (1 - Math.pow(1 - Math.min(1, dt / l), 2)) ;
    const px = x + Math.cos(ang) * d, py = y + Math.sin(ang) * d + grav * s * dt * dt;
    ctx.fillStyle = rgba(col, (1 - u) * 0.9); circle(px, py, s * 0.018 * (1 - u) + 1.2);
  }
  ctx.restore();
}
function motes(t, { n = 70, col = MOON, a = 0.35, seed = 9, area = [W, H], sz = 2.2 } = {}) {
  const r = rng(seed);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const x0 = r() * area[0], y0 = r() * area[1], sp = 8 + r() * 20, ph = r() * 6.28;
    const x = (x0 + Math.sin(t * 0.4 + ph) * 30 + t * sp * 0.3) % area[0], y = ((y0 - t * sp) % area[1] + area[1]) % area[1];
    ctx.fillStyle = rgba(col, a * (0.4 + 0.6 * noise(t * 0.7 + i))); circle(x - area[0] / 2, y - area[1] / 2, sz * (0.5 + r()));
  }
  ctx.restore();
}

// ---------- sets ----------
function sky(top = BG0, bot = BG1) { screen(); const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, top); g.addColorStop(1, bot); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
// temple interior: back arch with moon, rows of columns, floor, light shafts. floorY in world px.
function temple(t, { floorY = 520, moonA = 1, tint = null, tintA = 0, shafts = 1, altar = true, altarX = 360 } = {}) {
  sky('#0b0920', '#1a1236');
  // far wall + moon window (parallax 0.35)
  cam(0.35);
  glow(0, -420, 900, MOON, 0.16 * moonA);
  ctx.fillStyle = '#0e0b24';
  ctx.beginPath(); ctx.rect(-1400, -1600, 2800, 3600); ctx.moveTo(-190, 200); ctx.lineTo(-190, -520); ctx.arc(0, -520, 190, Math.PI, 0); ctx.lineTo(190, 200); ctx.closePath(); ctx.fill('evenodd');
  glow(0, -560, 260, MOON, 0.35 * moonA);
  // mid columns (parallax 0.6)
  cam(0.6);
  ctx.fillStyle = '#0a0819';
  for (const cx of [-760, -460, 460, 760]) { ctx.fillRect(cx - 55, -1400, 110, 2400); ctx.fillRect(cx - 80, -820, 160, 40); ctx.fillRect(cx - 80, floorY * 0.6 - 30, 160, 40); }
  // floor (parallax 1)
  cam(1);
  const fg = ctx.createLinearGradient(0, floorY, 0, floorY + 900); fg.addColorStop(0, '#15102c'); fg.addColorStop(1, '#07050f');
  ctx.fillStyle = fg; ctx.fillRect(-3000, floorY, 6000, 1600);
  ctx.strokeStyle = rgba(MOON, 0.12 * moonA); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-3000, floorY); ctx.lineTo(3000, floorY); ctx.stroke();
  // light shafts from the window
  if (shafts > 0) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const x0 = -120 + i * 110, sw = 60 + i * 25, a = (0.05 + 0.03 * noise(t * 0.5 + i)) * shafts * moonA;
      const g = ctx.createLinearGradient(0, -900, 0, floorY); g.addColorStop(0, rgba(MOON, a)); g.addColorStop(1, rgba(MOON, a * 0.3));
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x0, -900); ctx.lineTo(x0 + sw, -900); ctx.lineTo(x0 + sw + 420, floorY); ctx.lineTo(x0 + 300, floorY); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  if (altar) { ctx.fillStyle = '#0a0716'; ctx.fillRect(altarX, floorY - 300, 360, 300); ctx.fillRect(altarX - 30, floorY - 330, 420, 40); ctx.fillRect(altarX - 50, floorY - 40, 460, 40); }
  if (tint && tintA > 0) { screen(); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rgba(tint, tintA); ctx.fillRect(0, 0, W, H); ctx.restore(); cam(1); }
}

// ---------- text ----------
function text(str, x, y, { size = 96, col = WHITE, a = 1, stroke = '#05030a', sw = 16, glowCol = null, align = 'center' } = {}) {
  if (a <= 0.01) return;
  screen(); ctx.save(); ctx.globalAlpha = clamp(a); ctx.font = `bold ${size}px Loma`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = sw; ctx.strokeStyle = stroke; ctx.strokeText(str, x, y);
  if (glowCol) { ctx.shadowColor = glowCol; ctx.shadowBlur = 30; }
  ctx.fillStyle = col; ctx.fillText(str, x, y); ctx.restore();
}

// ---------- shots (local time u, global time T) ----------
// Narration word times (s): see ../timeline.json
const S = {};

// S1 HOOK 0–3.75: a black fireball roars at a boy backed against the altar. Question on screen from frame 0.
S.hook = (u, T) => {
  const k = P(u, 0, 3.7, E.in);
  const [sx, sy] = shake(u, 6 + k * 18);
  CAM = { x: lerp(40, 140, P(u, 0, 3.75)), y: lerp(-60, -20, P(u, 0, 3.75)), z: lerp(1.0, 1.22, P(u, 0, 3.75)), sx, sy, rot: 0 };
  temple(u, { moonA: 0.55, altarX: 330 });
  const fx = lerp(-420, 20, k), fr = lerp(70, 175, k), fy = lerp(-60, 0, k);
  glow(fx, fy, 900, VIOLET, 0.18 + 0.25 * k);
  const pose = { lean: -0.18 - 0.08 * k, crouch: 0.06, head: -0.12, hipF: 0.35, kneeF: 0.5, hipB: -0.25, kneeB: 0.15, shF: 2.35, elF: 1.0, shB: -0.45, elB: 0.6 };
  figure({ kind: 'ohm', x: 250, y: 520, s: 420, face: -1, pose, rim: VIOLET, rimA: 0.7 + 0.3 * k, rimDx: -(5 + 7 * k), rimDy: -2, eyes: WHITE, eyeA: 1, eyeOpen: 1.3, wind: 0.6 + k }, u);
  fireball(fx, fy, fr, u, 1, 1, 3);
  text('เด็กที่ไม่มีพลัง…', W / 2, 300, { size: 104, col: WHITE });
  text('จะรอดจากไฟดำไหม?', W / 2, 430, { size: 104, col: '#c7a8ff', glowCol: VIOLET });
};

// S2 LAST NIGHT 3.75–8.9: a crystal shatters over Ohm's palm and leaves a white spark in it; tilt up to his face.
S.spark = (u, T) => {
  // local cues: crystal word 1.37, spark 2.73-3.6, palm 3.93, "โอม" 4.49
  const ohm = { kind: 'ohm', x: -80, y: 980, s: 640, face: 1, scarf: true, wind: 0.35,
    pose: { lean: 0.04, head: 0.18 - 0.2 * P(u, 3.9, 4.7), shF: 1.05 + Math.sin(u * 1.3) * 0.02, elF: 0.55, shB: -0.1, elB: 0.2 }, eyes: WHITE, eyeA: 1, eyeOpen: 1 - (u > 1.25 && u < 1.4 ? 0.85 : 0) };
  const R = rig(ohm), hand = R.Wp(R.handF), head = R.Wp(R.headC);
  const cx = lerp(hand[0] - 140, hand[0] + 40, P(u, 0, 3.9)), cy = lerp(hand[1] - 160, hand[1] - 40, P(u, 0, 3.9));
  const toFace = P(u, 4.0, 5.0);
  CAM = { x: lerp(cx, head[0] + 40, toFace), y: lerp(cy, head[1] + 80, toFace), z: lerp(lerp(1.08, 1.45, P(u, 2.6, 4.0)), 1.3, toFace), sx: 0, sy: 0, rot: 0 };
  temple(u, { moonA: 1, altar: false });
  const spark = P(u, 2.7, 3.5, E.out);
  // under-light from the spark
  ohm.rim = WHITE; ohm.rimA = 0.25 + spark * 0.6; ohm.rimDx = 3; ohm.rimDy = -6 - spark * 6;
  figure(ohm, u);
  // the crystal
  const crack = P(u, 1.3, 1.5), cryA = 1 - P(u, 1.45, 1.6);
  const cpos = [hand[0] + 10, hand[1] - 190 + Math.sin(u * 2) * 10];
  if (cryA > 0.01) {
    glow(cpos[0], cpos[1], 320, MOON, 0.5 * cryA); glow(cpos[0], cpos[1], 120, WHITE, 0.5 * cryA);
    ctx.save(); ctx.translate(cpos[0], cpos[1]); ctx.rotate(Math.sin(u * 1.5) * 0.15); ctx.globalAlpha = cryA;
    const g = ctx.createLinearGradient(-50, -90, 50, 90); g.addColorStop(0, '#e8f0ff'); g.addColorStop(0.5, '#8ea4ff'); g.addColorStop(1, '#3a3f9a');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -95); ctx.lineTo(48, -10); ctx.lineTo(0, 95); ctx.lineTo(-48, -10); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -95); ctx.lineTo(10, -8); ctx.lineTo(0, 95); ctx.moveTo(-48, -10); ctx.lineTo(10, -8); ctx.lineTo(48, -10); ctx.stroke();
    if (crack > 0) { ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-20, -60); ctx.lineTo(8, -10); ctx.lineTo(-12, 30); ctx.lineTo(14, 70); ctx.stroke(); }
    ctx.restore();
  }
  // shatter: shards fly out, then the light streams into the palm
  if (u > 1.45) {
    const r = rng(21);
    for (let i = 0; i < 26; i++) {
      const ang = r() * 6.28, dist = 80 + r() * 260, back = P(u, 2.4 + r() * 0.5, 3.4 + r() * 0.3, E.in);
      const out = P(u, 1.45, 2.2, E.out);
      const px = lerp(cpos[0] + Math.cos(ang) * dist * out, hand[0], back), py = lerp(cpos[1] + Math.sin(ang) * dist * out, hand[1], back);
      const a = 1 - P(u, 3.3, 3.6);
      glow(px, py, 36, WHITE, 0.6 * a); ctx.fillStyle = rgba(WHITE, a); circle(px, py, 4);
    }
    if (u < 1.8) glow(cpos[0], cpos[1], 600, WHITE, 0.6 * (1 - P(u, 1.45, 1.8)));
  }
  // the spark in the palm
  if (spark > 0) { const pul = 0.85 + 0.15 * Math.sin(u * 7); glow(hand[0], hand[1], 260 * spark, WHITE, 0.55 * spark * pul); glow(hand[0], hand[1], 60 * spark, WHITE, 1 * spark); ctx.fillStyle = WHITE; circle(hand[0], hand[1], 9 * spark); }
  cam(1); motes(u, { n: 50, a: 0.3 });
};

// S3 LEGEND 8.9–18.6: four element orbs light word by word around a ring; the white fifth binds them, then vanishes.
const ORBS = [['ไฟ', 'fire', -230, -300, 11.68], ['น้ำ', 'water', 230, -300, 12.4], ['ลม', 'wind', 230, 160, 13.04], ['ดิน', 'earth', -230, 160, 13.6]];
S.legend = (u, T) => {
  CAM = { x: 0, y: -80, z: lerp(1.0, 1.1, P(u, 0, 9.7)), sx: 0, sy: 0, rot: lerp(-0.03, 0.03, P(u, 0, 9.7)) };
  sky('#07061a', '#120b2c'); cam(1);
  motes(T, { n: 120, col: '#aab8ff', a: 0.4, seed: 3, sz: 1.6 });
  const cy = -70;
  { const q = new DOMPoint(0, -560).matrixTransform(ctx.getTransform()); text('ตำนานห้าธาตุ', q.x, q.y, { size: 76, col: '#c9d2ff', a: P(u, 0.3, 0.9) * (1 - P(T, 11.5, 12.0)), glowCol: '#6a78ff' }); cam(1); }
  // ring
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const ringA = P(u, 0.6, 2.2) * (1 - 0.6 * P(T, 16.9, 17.6));
  ctx.strokeStyle = rgba('#9aa8ff', 0.35 * ringA); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, cy, 330, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 2; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.28 + u * 0.1, r1 = 345, r2 = r1 + (i % 5 ? 10 : 26); ctx.beginPath(); ctx.moveTo(Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.lineTo(Math.cos(a) * r2, cy + Math.sin(a) * r2); ctx.stroke(); }
  ctx.restore();
  // the white centre: dim callback of the palm spark at first, flares on "ธาตุที่ห้า" (14.32), dies on "หายไป" (16.96)
  const five = P(T, 14.25, 14.8, E.back), gone = P(T, 16.96, 17.5);
  const cA = Math.max(0.35 * (1 - P(u, 0.2, 1.2)), five) * (1 - gone);
  if (cA > 0.01) { glow(0, cy, 420 * cA, WHITE, 0.5 * cA); glow(0, cy, 90, WHITE, 0.9 * cA); ctx.fillStyle = rgba(WHITE, cA); circle(0, cy, 34 * Math.max(0.4, five)); }
  if (gone > 0 && gone < 1) sparks(0, cy, 300, 16.96, T, { n: 50, seed: 8, life: 1.2, grav: 0.1 });
  // binding beams on "สมดุล" (16.08)
  const bind = P(T, 16.0, 16.6, E.out) * (1 - gone);
  const drift = P(T, 17.5, 18.6, E.io);
  ORBS.forEach(([name, key, x, y, tw], i) => {
    const on = P(T, tw - 0.08, tw + 0.3, E.back), col = ELEM[key];
    const px = x * (1 + drift * 0.35), py = y + (y > 0 ? 1 : -1) * drift * 60;
    const bob = Math.sin(u * 1.4 + i) * 8;
    if (bind > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = rgba(WHITE, 0.7 * bind); ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(lerp(0, px, bind), lerp(cy, py + bob, bind)); ctx.stroke(); ctx.restore(); }
    const a = (0.25 + 0.75 * on) * (1 - 0.55 * drift);
    glow(px, py + bob, 220 * on, col, 0.55 * a); ctx.fillStyle = rgba(col, a); circle(px, py + bob, 54 * Math.max(0.5, on));
    ctx.fillStyle = rgba('#ffffff', 0.5 * a); circle(px - 16, py + bob - 18, 12 * Math.max(0.5, on));
    if (on > 0.02) { screen(); const m = ctx.getTransform(); cam(1); const q = new DOMPoint(px, py + bob + 110).matrixTransform(ctx.getTransform()); text(name, q.x, q.y, { size: 72, col, a: on * (1 - drift), glowCol: col, sw: 12 }); cam(1); }
  });
  if (five > 0.02) { const q = new DOMPoint(0, cy + 125).matrixTransform(ctx.getTransform()); text('ธาตุที่ห้า', q.x, q.y, { size: 84, col: WHITE, a: five * (1 - gone), glowCol: '#bcd0ff' }); cam(1); }
};

// S4 THE ARMY 18.6–22.2: red eyes light up in a wave across marching ranks; the temple waits on the hill.
S.army = (u, T) => {
  CAM = { x: lerp(-120, 120, P(u, 0, 3.6, E.lin)), y: -40, z: 1.0, sx: 0, sy: 0, rot: 0 };
  sky('#090718', '#1f1238');
  cam(0.3); glow(260, -620, 700, MOON, 0.18); ctx.fillStyle = rgba(MOON, 0.5); circle(260, -620, 70);
  // hill + temple silhouette
  cam(0.45); ctx.fillStyle = '#0c0a1d';
  ctx.beginPath(); ctx.moveTo(-1400, 300); ctx.quadraticCurveTo(-200, 80, 400, -40); ctx.quadraticCurveTo(900, -120, 1500, 120); ctx.lineTo(1500, 1600); ctx.lineTo(-1400, 1600); ctx.closePath(); ctx.fill();
  ctx.fillRect(360, -360, 360, 330); ctx.beginPath(); ctx.moveTo(320, -360); ctx.lineTo(540, -520); ctx.lineTo(760, -360); ctx.closePath(); ctx.fill();
  const door = P(T, 21.4, 21.9);
  ctx.fillStyle = rgba('#ffd7a8', 0.12 + 0.25 * door); ctx.fillRect(505, -150, 70, 120); glow(540, -90, 260, '#ffb070', 0.15 + 0.25 * door);
  // ranks (3 depths)
  const wave = (x) => P(T, 19.9 + (x + 900) / 1800 * 0.6, 20.1 + (x + 900) / 1800 * 0.6);
  [[0.7, 330, 230, 0.8], [0.85, 420, 290, 0.95], [1.0, 540, 360, 1.15]].forEach(([par, fy, sc, spd], row) => {
    cam(par);
    for (let i = -6; i <= 6; i++) {
      const x0 = i * sc * 0.9 + (row % 2) * sc * 0.45 + u * 120 * spd - 300, ph = hash(i * 7 + row) * 2;
      const e = wave(x0);
      figure({ kind: 'soldier', x: x0, y: fy, s: sc, face: 1, pose: walk(u * spd + ph, 0.8, 0.9), spear: i % 2 === 0, eyes: RED, eyeA: e, eyeGlow: 1.4 }, u);
    }
  });
  cam(1); const fog = ctx.createLinearGradient(0, 300, 0, 900); fog.addColorStop(0, 'rgba(20,12,40,0)'); fog.addColorStop(1, 'rgba(8,5,16,0.85)'); ctx.fillStyle = fog; ctx.fillRect(-2000, 300, 4000, 1200);
};

// S5 THE COMMANDER 22.2–25.7: low angle, backlit in the doorway; black flame blooms in his hand; he holds it out.
S.cmd = (u, T) => {
  CAM = { x: 40, y: lerp(-260, -320, P(u, 0, 3.5)), z: lerp(1.05, 1.22, P(u, 0, 3.5)), sx: 0, sy: 0, rot: 0.02 };
  sky('#0a0820', '#150e2e');
  cam(0.5); // doorway behind, moonlit
  ctx.fillStyle = '#100c26'; ctx.fillRect(-1500, -2000, 3000, 4000);
  const dg = ctx.createLinearGradient(0, -900, 0, 400); dg.addColorStop(0, rgba(MOON, 0.55)); dg.addColorStop(1, rgba(MOON, 0.15));
  ctx.fillStyle = dg; ctx.beginPath(); ctx.moveTo(-260, 400); ctx.lineTo(-260, -620); ctx.arc(0, -620, 260, Math.PI, 0); ctx.lineTo(260, 400); ctx.closePath(); ctx.fill();
  glow(0, -500, 700, MOON, 0.25);
  cam(1);
  ctx.fillStyle = '#0b0818'; ctx.fillRect(-2000, 420, 4000, 1600);
  const lit = P(u, 0.2, 0.9, E.out), reach = P(u, 2.1, 2.9);
  const pose = { lean: 0.02, head: 0.05, shF: lerp(1.0, 1.45, reach), elF: lerp(1.2, 0.25, reach), shB: -0.15, elB: 0.3, hipF: 0.12, hipB: -0.12 };
  const o = { kind: 'cmd', x: -30, y: 440, s: 560, face: 1, pose, rim: MOON, rimA: 0.75, rimDx: -6, rimDy: -6, eyes: RED, eyeA: P(u, 0.35, 0.6), eyeGlow: 1.6 };
  const R = rig(o), hand = R.Wp(R.handF);
  glow(hand[0], hand[1] - 60, 520, VIOLET, 0.35 * lit);
  figure(o, u);
  flame(hand[0], hand[1] - 10, 260, u, { k: lit, n: 30, seed: 4 });
};

// S6 CORNERED 25.7–28.45: wide. Ohm backs to the altar; the commander winds up and hurls the fireball.
S.corner = (u, T) => {
  const throwT = 1.7, fly = P(u, throwT, 2.75, E.in);
  const [sx, sy] = shake(u, fly * 10);
  CAM = { x: lerp(-40, 80, P(u, 0, 2.75)), y: -40, z: lerp(0.92, 1.0, P(u, 0, 2.75)), sx, sy, rot: 0 };
  temple(u, { moonA: 0.8, altarX: 380 });
  const back = P(u, 0.1, 1.1, E.out);
  figure({ kind: 'ohm', x: lerp(150, 300, back), y: 520, s: 300, face: -1, pose: mix(walk(u * 1.4, 0.6), { lean: -0.2, crouch: 0.05, shF: 0.9, elF: 0.7, shB: 0.6, elB: 0.6, head: -0.1 }, P(u, 0.9, 1.3)),
    rim: VIOLET, rimA: 0.3 + 0.6 * fly, rimDx: -6, eyes: WHITE, eyeA: 1, eyeOpen: 1.25, wind: 0.5 }, u);
  const wind = P(u, 0.8, throwT, E.io), thr = P(u, throwT, throwT + 0.25, E.out);
  const pose = { lean: lerp(0, -0.2, wind) + thr * 0.35, shF: lerp(0.4, -1.9, wind) + thr * 3.6, elF: lerp(0.3, 0.9, wind) - thr * 0.8, shB: 0.3, elB: 0.4, hipF: 0.3 * thr, kneeF: 0.2, hipB: -0.3 * thr };
  const c = { kind: 'cmd', x: -360, y: 520, s: 330, face: 1, pose, rim: MOON, rimA: 0.4, rimDx: 5, rimDy: -4, eyes: RED, eyeA: 1 };
  const R = rig(c), hand = R.Wp(R.handF);
  figure(c, u);
  if (u < throwT + 0.05) flame(hand[0], hand[1], 150, u, { k: 0.6 + wind * 0.6, seed: 6 });
  else { const fx = lerp(hand[0] + 40, 230, fly), fy = lerp(hand[1], 120, fly); fireball(fx, fy, lerp(40, 80, fly), u, 1, 1, 7); }
};

// S7 THE BURST 28.45–32.45: slow motion. Ohm throws up his hand; the spark swells; white light explodes from the palm (31.04).
S.burst = (u, T) => {
  const BT = 31.04 - 28.45; // 2.59
  const raise = P(u, 0.15, 0.75, E.out), b = P(u, BT, BT + 0.25, E.out5);
  const [sx, sy] = shake(u, b * 40 * (1 - P(u, BT + 0.2, BT + 1.2)));
  CAM = { x: lerp(-80, 10, P(u, 0, BT)), y: -250, z: lerp(1.2, 1.42, P(u, 0, BT, E.in)) - b * 0.3, sx, sy, rot: 0 };
  temple(u, { moonA: 0.5, altarX: 330, shafts: 0.5 });
  const fx = lerp(-700, -260, P(u, 0, BT, (x) => 1 - Math.pow(1 - x, 1.4))) - b * 900;
  glow(fx, -270, 900, VIOLET, 0.3 * (1 - b));
  const pose = { lean: lerp(-0.08, -0.22, raise), crouch: 0.05 * raise, head: lerp(0, -0.25, raise) + b * 0.15, shF: lerp(0.2, 1.55, raise), elF: lerp(0.4, 0.05, raise),
    shB: lerp(-0.1, 0.9, raise), elB: lerp(0.3, 1.3, raise), hipF: 0.3, kneeF: 0.35, hipB: -0.25, kneeB: 0.1 };
  const o = { kind: 'ohm', x: 160, y: 520, s: 440, face: -1, pose, rim: b > 0 ? WHITE : VIOLET, rimA: b > 0 ? 1 : 0.4 + 0.5 * P(u, 0, BT), rimDx: b > 0 ? -12 : -8, rimDy: -3,
    eyes: WHITE, eyeA: 1, eyeOpen: u > 1.3 && u < BT ? 0.15 : 1.25, wind: 0.6 + b };
  const R = rig(o), hand = R.Wp(R.handF);
  const swell = P(u, 1.55, BT, E.in);
  if (b < 1) fireball(fx, -270, 150 * (1 - b * 0.5), u * 0.4, 1, 1 - b, 9);
  figure(o, u);
  glow(hand[0], hand[1], 80 + 260 * swell, WHITE, 0.4 + 0.5 * swell); ctx.fillStyle = WHITE; circle(hand[0], hand[1], 8 + 10 * swell);
  burst(hand[0] - 150, hand[1], 240, u, b, P(u, BT + 1.0, BT + 2.4) * 0.55);
  sparks(hand[0] - 150, hand[1], 700, BT, u, { n: 90, seed: 12, life: 1.6 });
  // the flash: brief, so the silhouette survives
  const fl = Math.max(0, b - P(u, BT + 0.06, BT + 0.4));
  if (fl > 0) { screen(); ctx.fillStyle = rgba(WHITE, 0.75 * fl); ctx.fillRect(0, 0, W, H); }
};

// S8 DISSOLVE 32.45–35.0: wide. The black fire breaks into ash and violet embers in the white light.
S.dissolve = (u, T) => {
  CAM = { x: 0, y: -80, z: lerp(1.08, 1.0, P(u, 0, 2.55)), sx: 0, sy: 0, rot: 0 };
  temple(u, { moonA: 0.6, altarX: 380, tint: '#c8d4ff', tintA: 0.06 * (1 - P(u, 0, 2.5)) });
  const fade = P(u, 0.3, 2.4);
  // Ohm holding his hand up; shield ring slowly fading
  const o = { kind: 'ohm', x: 220, y: 520, s: 300, face: -1, pose: { lean: -0.15, crouch: 0.04, head: -0.1, shF: 1.55, elF: 0.05, shB: 0.8, elB: 1.2, hipF: 0.3, kneeF: 0.35, hipB: -0.25 },
    rim: WHITE, rimA: 1 - fade * 0.4, rimDx: -9, eyes: WHITE, eyeA: 1, eyeOpen: 1.2, wind: 1.2 - fade * 0.6 };
  const R = rig(o), hand = R.Wp(R.handF);
  figure(o, u);
  burst(hand[0] - 20, hand[1], 190, u + 4, 1, 0.45 + fade * 0.5);
  // ash: dark flakes drifting up and away, embers fading
  const r = rng(31);
  for (let i = 0; i < 120; i++) {
    const x0 = -260 + (r() - 0.5) * 380, y0 = -80 + (r() - 0.5) * 300, vx = -40 - r() * 160, vy = -30 - r() * 120, rs = 6 + r() * 16, sp = r() * 6.28;
    const tt = u * (0.7 + r() * 0.6), x = x0 + vx * tt + Math.sin(tt * 2 + sp) * 20, y = y0 + vy * tt;
    const a = clamp(1 - tt / (1.6 + r())) * (1 - P(u, 2.0, 2.55));
    if (a <= 0) continue;
    if (i % 3 === 0) glow(x, y, rs * 3, VIOLET, 0.3 * a);
    ctx.save(); ctx.translate(x, y); ctx.rotate(sp + tt * 3); ctx.fillStyle = rgba('#05020a', a); ctx.fillRect(-rs / 2, -rs / 4, rs, rs / 2); ctx.restore();
  }
  // the commander recoils at the left edge
  figure({ kind: 'cmd', x: -470, y: 520, s: 330, face: 1, pose: { lean: lerp(0, -0.18, P(u, 0, 0.6, E.out)), shF: lerp(2.2, 0.6, P(u, 0, 1.0)), elF: 0.6, shB: 0.5, elB: 0.6, hipF: 0.25, hipB: -0.35, kneeB: 0.2 },
    rim: WHITE, rimA: 0.6, rimDx: 6, eyes: RED, eyeA: 1 }, u);
};

// S9 "IMPOSSIBLE" 35.0–37.32: close on the commander. His black flame gutters out; he steps back.
S.shock = (u, T) => {
  CAM = { x: -60, y: -420, z: lerp(1.5, 1.6, P(u, 0, 2.3)), sx: 0, sy: 0, rot: 0 };
  temple(u, { moonA: 0.4, altar: false, shafts: 0 });
  const back = P(u, 1.1, 1.9, E.io);
  const o = { kind: 'cmd', x: lerp(-60, -140, back), y: 520, s: 520, face: 1,
    pose: { lean: -0.06 - 0.1 * back, head: -0.06 + Math.sin(u * 14) * 0.01 * (1 - back), shF: 1.0, elF: 0.9, shB: -0.1, elB: 0.3, hipF: lerp(0.1, -0.25, back), hipB: lerp(-0.1, 0.25, back) },
    rim: WHITE, rimA: 0.8, rimDx: 4, rimDy: -2, rimBlur: 7, eyes: RED, eyeA: 1, eyeOpen: 1 + 0.6 * P(u, 0.0, 0.3) };
  const R = rig(o), hand = R.Wp(R.handF);
  figure(o, u);
  const out = P(u, 0.15, 0.8, E.in);
  flame(hand[0], hand[1] - 10, 230, u, { k: 1 - out, n: 30, seed: 4 });
  if (out > 0.6) { const r = rng(41); for (let i = 0; i < 10; i++) { const tt = u - 0.7 - r() * 0.3; if (tt < 0) continue; ctx.fillStyle = rgba('#3a3448', clamp(0.6 - tt * 0.4)); circle(hand[0] + (r() - 0.5) * 60 + tt * 20, hand[1] - 40 - tt * 140, 14 + tt * 30); } }
  glow(700, -420, 800, WHITE, 0.12); // light from Ohm, off-screen right
};

// S10 THE RETREAT 37.32–39.6: soldiers file out; at the doorway the commander stops and turns his head back (38.4).
S.retreat = (u, T) => {
  CAM = { x: 0, y: -160, z: lerp(1.0, 1.12, P(u, 0, 2.3)), sx: 0, sy: 0, rot: 0 };
  sky('#0a0820', '#150e2e');
  cam(0.5); ctx.fillStyle = '#100c26'; ctx.fillRect(-1500, -2000, 3000, 4000);
  const dg = ctx.createLinearGradient(0, -900, 0, 400); dg.addColorStop(0, rgba(MOON, 0.55)); dg.addColorStop(1, rgba(MOON, 0.2));
  ctx.fillStyle = dg; ctx.beginPath(); ctx.moveTo(-300, 500); ctx.lineTo(-300, -560); ctx.arc(0, -560, 300, Math.PI, 0); ctx.lineTo(300, 500); ctx.closePath(); ctx.fill();
  cam(1); ctx.fillStyle = '#0b0818'; ctx.fillRect(-2000, 470, 4000, 1600);
  for (let i = 0; i < 4; i++) { // soldiers walking away into the moonlight (shrinking)
    const k = clamp(u * 0.45 + i * 0.22), sc = lerp(260, 120, k);
    figure({ kind: 'soldier', x: lerp(-240 + i * 140, -60 + i * 50, k), y: lerp(560, 300, k), s: sc, face: i % 2 ? 1 : -1, pose: walk(u + i * 0.3, 0.7), spear: true, eyes: RED, eyeA: 0 }, u);
  }
  const turn = P(u, 0.95, 1.4, E.io);
  const o = { kind: 'cmd', x: 60, y: 560, s: 420, face: turn > 0.5 ? 1 : -1, pose: mix(walk(u * 0.8, 0.6 * (1 - P(u, 0.4, 0.9))), { head: 0.25, lean: 0.05 }, turn),
    rim: MOON, rimA: 0.8, rimDx: 0, rimDy: -7, eyes: RED, eyeA: turn, eyeGlow: 1.8 };
  figure(o, u);
};

// S11 "MY MASTER HAS BEEN LOOKING FOR YOU" 39.6–43.1: extreme close on the eyes; then black smoke swallows them.
S.eyes = (u, T) => {
  CAM = { x: 0, y: 0, z: lerp(1.0, 1.15, P(u, 0, 3.5)), sx: 0, sy: 0, rot: 0 };
  sky('#07050f', '#0c0818'); cam(1);
  // the helm in near-darkness, horns rimmed red
  const flare = P(u, 0.05, 0.4, E.out) * (1 - P(u, 3.0, 3.45));
  ctx.fillStyle = '#05030a';
  ctx.beginPath(); ctx.moveTo(-420, 700); ctx.lineTo(-380, -160); ctx.quadraticCurveTo(0, -330, 380, -160); ctx.lineTo(420, 700); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = rgba('#ff4a4a', 0.25 * flare); ctx.lineWidth = 5; ctx.stroke();
  for (const sgn of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sgn * 260, -220); ctx.quadraticCurveTo(sgn * 520, -420, sgn * 600, -820); ctx.quadraticCurveTo(sgn * 430, -460, sgn * 120, -300); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  // eyes narrow on "นายท่าน"
  const narrow = 1 - 0.5 * P(u, 0.1, 0.6);
  for (const sgn of [-1, 1]) {
    ctx.fillStyle = rgba(RED, flare); ctx.beginPath(); ctx.ellipse(sgn * 150, 0, 92, 26 * narrow, sgn * -0.12, 0, Math.PI * 2); ctx.fill();
    glow(sgn * 150, 0, 380, RED, 0.5 * flare); glow(sgn * 150, 0, 120, '#ffd0c0', 0.5 * flare);
  }
  // smoke rolling in from 1.7 s ("ตามหาเจ้า")
  const sm = P(u, 1.6, 3.2), r = rng(51);
  for (let i = 0; i < 40; i++) {
    const side = i % 2 ? 1 : -1, x0 = side * (700 + r() * 300), y0 = (r() - 0.5) * 1400, rs = 160 + r() * 220;
    const x = lerp(x0, (r() - 0.5) * 300, sm * (0.7 + r() * 0.5)), y = y0 - u * 40;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rs); g.addColorStop(0, rgba('#020104', 0.9 * sm)); g.addColorStop(1, 'rgba(2,1,4,0)');
    ctx.fillStyle = g; ctx.fillRect(x - rs, y - rs, rs * 2, rs * 2);
  }
};

// S12 WHO IS THE MASTER? 43.1–47.5: in the void a hooded figure on a throne; giant red eyes open on "ใคร" (44.64).
S.master = (u, T) => {
  CAM = { x: 0, y: -120, z: lerp(0.9, 1.15, P(u, 0, 4.4, E.io)), sx: 0, sy: 0, rot: 0 };
  sky('#06040e', '#0e0820'); cam(0.6);
  glow(0, 200, 900, VIOLET, 0.12 + 0.06 * Math.sin(u * 2));
  cam(0.9);
  // tall moonlit window behind the throne so the silhouette reads before the eyes open
  { const g = ctx.createLinearGradient(0, -1000, 0, 700); g.addColorStop(0, rgba(MOON, 0.55)); g.addColorStop(1, rgba(VIOLET, 0.12));
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-500, 1400); ctx.lineTo(-500, -520); ctx.quadraticCurveTo(-500, -1000, 0, -1080); ctx.quadraticCurveTo(500, -1000, 500, -520); ctx.lineTo(500, 1400); ctx.closePath(); ctx.fill(); }
  glow(0, -600, 700, MOON, 0.25 + 0.05 * Math.sin(u * 1.3));
  cam(1);
  ctx.fillStyle = '#030208';
  // throne back + hooded seated figure
  ctx.beginPath(); ctx.moveTo(-360, 560); ctx.lineTo(-330, -560); ctx.lineTo(-180, -760); ctx.lineTo(0, -640); ctx.lineTo(180, -760); ctx.lineTo(330, -560); ctx.lineTo(360, 560); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = rgba(VIOLET, 0.6); ctx.lineWidth = 5; ctx.stroke();
  ctx.fillStyle = '#020106';
  ctx.beginPath(); ctx.moveTo(-250, 560); ctx.quadraticCurveTo(-300, 0, -170, -260); ctx.quadraticCurveTo(-150, -470, 0, -520); ctx.quadraticCurveTo(150, -470, 170, -260); ctx.quadraticCurveTo(300, 0, 250, 560); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = rgba(MOON, 0.55); ctx.lineWidth = 4; ctx.stroke();
  // black flame curling in his hand
  flame(210, 80, 160, u, { k: 0.8, n: 22, seed: 13 });
  // eyes open on "คือใคร" (local 1.54)
  const open = P(u, 1.5, 1.75, E.out5);
  for (const sgn of [-1, 1]) {
    ctx.fillStyle = rgba(RED, open); ctx.beginPath(); ctx.ellipse(sgn * 55, -330, 34, Math.max(0.5, 10 * open), 0, 0, Math.PI * 2); ctx.fill();
    glow(sgn * 55, -330, 230 * open, RED, 0.55 * open);
  }
  text('นายท่านคือใคร?', W / 2, 330, { size: 110, col: WHITE, a: P(u, 1.6, 1.9), glowCol: RED });
  text('ติดตามตอนต่อไป', W / 2, 1480, { size: 64, col: '#d9cfff', a: P(u, 2.4, 2.8) });
  // last 0.4 s: everything sinks back to black (loops into the black fire of frame 0)
  const end = P(u, 4.0, 4.4);
  if (end > 0) { screen(); ctx.fillStyle = rgba('#000000', end * 0.9); ctx.fillRect(0, 0, W, H); }
};

const SHOTS = [
  [0, 3.75, S.hook], [3.75, 8.9, S.spark], [8.9, 18.6, S.legend], [18.6, 22.2, S.army], [22.2, 25.7, S.cmd], [25.7, 28.45, S.corner],
  [28.45, 32.45, S.burst], [32.45, 35.0, S.dissolve], [35.0, 37.32, S.shock], [37.32, 39.6, S.retreat], [39.6, 43.1, S.eyes], [43.1, 47.5, S.master],
];
const DUR = 47.5;

// film grain + vignette
const grain = document.createElement('canvas'); grain.width = 540; grain.height = 960;
{ const g = grain.getContext('2d'), id = g.createImageData(540, 960), r = rng(77); for (let i = 0; i < id.data.length; i += 4) { const v = r() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } g.putImageData(id, 0, 0); }
function post(T) {
  screen();
  const vg = ctx.createRadialGradient(W / 2, H * 0.45, H * 0.25, W / 2, H * 0.5, H * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalAlpha = 0.05; ctx.globalCompositeOperation = 'overlay';
  const f = Math.floor(T * 30), ox = (f * 137) % 540, oy = (f * 251) % 960;
  ctx.translate(-ox, -oy); ctx.scale(2, 2); ctx.drawImage(grain, 0, 0); ctx.drawImage(grain, 270, 0); ctx.drawImage(grain, 0, 480); ctx.drawImage(grain, 270, 480); ctx.restore();
}

function seek(T) {
  T = clamp(T, 0, DUR - 1e-4);
  const sh = SHOTS.find(([a, b]) => T >= a && T < b) || SHOTS[SHOTS.length - 1];
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  sh[2](T - sh[0], T);
  post(T);
}
window.DUR = DUR; window.FPS = 30; window.SHOTS = SHOTS.map(([a, b]) => [a, b]);
window.seek = seek;
window.READY = document.fonts.load('bold 96px Loma').then(() => { seek(0); return true; });
