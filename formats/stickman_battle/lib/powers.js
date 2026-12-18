/* Stickman Battle — shadow + lightning powers (first used in EP2 SHADOW vs LIGHTNING). Load after stickman.js.
 * All pure functions of t. World units like stickman.js (ground y = 0, up = negative y).
 *
 *   shadowAura, lightningAura        — body auras
 *   bolt                              — lightning strike from the sky (or between two points)
 *   shadowPool                        — flat shadow portal on the ground
 *   tendrils                          — giant shadow tentacles bursting from the ground
 *   stormClouds                       — swirling storm in the sky, lit by flashes
 *   dragon                            — huge lightning dragon following a path
 *   thunderPillar                     — gigantic column of lightning onto one point
 *   energyBeam                        — beam with style 'lightning' | 'shadow'
 *   clash                             — two-colour clash point
 *   drawGiant                         — any fighter drawn huge, rising out of the ground (shadow titan)
 *   electricBall, darkSmoke           — small helpers
 */
(function (G) {
  'use strict';
  const S = G.Stickman;
  const { rgba, rng, noise1, clamp, lerp, ease, jagged, polyline, glowOrb, emitter, burst } = S;
  const TAU = Math.PI * 2;
  const add = (c) => { c.globalCompositeOperation = 'lighter'; };
  const frameRng = (t, seed, fps = 30) => rng(Math.floor(t * fps) * 7919 + (seed || 1) * 104729);

  // ---------------------------------------------------------------- auras
  /* dark smoke wisps rising off the body + purple rim glow. level 0..3 */
  function shadowAura(ctx, W, t, level, zoom, seed = 4) {
    if (level <= 0) return;
    const pts = [W.H, W.N, W.P, W.eL, W.eR, W.hL, W.hR, W.kL, W.kR, W.aL, W.aR];
    ctx.save();
    emitter(ctx, t, { t0: -10, t1: 1e9, rate: 26 * level, life: 1.5, seed,
      spawn: (r) => { const p = pts[Math.floor(r() * pts.length)]; return { x: p[0] + (r() - 0.5) * 40, y: p[1], vx: (r() - 0.5) * 70, vy: -90 - r() * 130, s: 18 + r() * 30, w: r() * 6 }; },
      draw: (c, p, age, u) => {
        const x = p.x + Math.sin(age * 3 + p.w) * 22 * u, s = p.s * (0.6 + u * 1.2);
        c.fillStyle = `rgba(14,0,26,${0.55 * (1 - u)})`; c.beginPath(); c.arc(x, p.y, s, 0, TAU); c.fill();
      } });
    add(ctx);
    emitter(ctx, t, { t0: -10, t1: 1e9, rate: 16 * level, life: 1.2, seed: seed + 3,
      spawn: (r) => { const p = pts[Math.floor(r() * pts.length)]; return { x: p[0] + (r() - 0.5) * 60, y: p[1], vx: (r() - 0.5) * 50, vy: -120 - r() * 160, s: 2 + r() * 4 }; },
      draw: (c, p, age, u) => { c.fillStyle = `rgba(190,90,255,${0.9 * (1 - u)})`; c.beginPath(); c.arc(p.x, p.y, p.s, 0, TAU); c.fill(); } });
    // creeping shadow flames along the limbs
    const r = frameRng(t, seed, 15);
    ctx.strokeStyle = `rgba(160,32,240,${0.35 * Math.min(1, level)})`; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (let i = 0; i < 6 * level; i++) {
      const p = pts[Math.floor(r() * pts.length)], L = 40 + r() * 90 * level;
      ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.quadraticCurveTo(p[0] + (r() - 0.5) * 60, p[1] - L * 0.5, p[0] + (r() - 0.5) * 50, p[1] - L); ctx.stroke();
    }
    ctx.restore();
  }
  /* crackling arcs jumping off the body + sparks. level 0..3 */
  function lightningAura(ctx, W, t, level, zoom, seed = 5) {
    if (level <= 0) return;
    const pts = [W.H, W.N, W.P, W.eL, W.eR, W.hL, W.hR, W.kL, W.kR, W.aL, W.aR];
    const r = frameRng(t, seed, 24);
    ctx.save(); add(ctx); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const n = Math.round(5 * level);
    for (let i = 0; i < n; i++) {
      const a = pts[Math.floor(r() * pts.length)], ang = r() * TAU, L = (60 + r() * 140) * (0.6 + 0.4 * level);
      const b = r() < 0.4 ? pts[Math.floor(r() * pts.length)] : [a[0] + Math.cos(ang) * L, a[1] + Math.sin(ang) * L];
      const path = jagged(r, a, b, 28, 4);
      ctx.strokeStyle = 'rgba(0,229,255,0.35)'; ctx.lineWidth = 10; polyline(ctx, path); ctx.stroke();
      ctx.strokeStyle = 'rgba(220,255,255,0.95)'; ctx.lineWidth = 3; polyline(ctx, path); ctx.stroke();
    }
    emitter(ctx, t, { t0: -10, t1: 1e9, rate: 24 * level, life: 0.45, seed: seed + 9,
      spawn: (q) => { const p = pts[Math.floor(q() * pts.length)], a = q() * TAU, v = 200 + q() * 500; return { x: p[0], y: p[1], vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 900 }; },
      draw: (c, p, age, u) => { c.strokeStyle = `rgba(180,250,255,${1 - u})`; c.lineWidth = 3; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.02, p.y - p.vy * 0.02); c.stroke(); } });
    ctx.restore();
  }

  // ---------------------------------------------------------------- lightning bolt
  /* {t0, dur, from:[x,y], to:[x,y], width, seed, branches, color} — flickers, strongest at the start */
  function bolt(ctx, t, o) {
    const age = t - o.t0; if (age < 0 || age > o.dur) return;
    const u = age / o.dur, a = (1 - u) * (0.65 + 0.35 * Math.sin(age * 90));
    const r = frameRng(t, o.seed, 30), w = o.width || 18, col = o.color || [0, 229, 255];
    const L = Math.hypot(o.to[0] - o.from[0], o.to[1] - o.from[1]);
    const main = jagged(r, o.from, o.to, L * 0.12, 7);
    ctx.save(); add(ctx); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const stroke = (pts, ww) => {
      ctx.strokeStyle = rgba(col, 0.18 * a); ctx.lineWidth = ww * 5; polyline(ctx, pts); ctx.stroke();
      ctx.strokeStyle = rgba(col, 0.6 * a); ctx.lineWidth = ww * 2; polyline(ctx, pts); ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = ww * 0.7; polyline(ctx, pts); ctx.stroke();
    };
    stroke(main, w);
    for (let i = 0; i < (o.branches === undefined ? 6 : o.branches); i++) {
      const k = 2 + Math.floor(r() * (main.length - 4)), p = main[k], ang = Math.atan2(o.to[1] - o.from[1], o.to[0] - o.from[0]) + (r() - 0.5) * 1.6;
      const bl = L * (0.1 + r() * 0.25);
      stroke(jagged(r, p, [p[0] + Math.cos(ang) * bl, p[1] + Math.sin(ang) * bl], bl * 0.2, 5), w * 0.45);
    }
    glowOrb(ctx, o.to[0], o.to[1], w * 14 * (1 - u * 0.5), col, a);
    ctx.restore();
  }

  // ---------------------------------------------------------------- shadow portal / pool
  /* {x, t0, t1, r, y} grows in 0.3 s, shrinks over the last 0.3 s */
  function shadowPool(ctx, t, o) {
    if (t < o.t0 || t > o.t1) return;
    const k = Math.min(ease.out(clamp((t - o.t0) / 0.3, 0, 1)), ease.out(clamp((o.t1 - t) / 0.3, 0, 1)));
    const R = (o.r || 260) * k, y = o.y || 0;
    ctx.save(); ctx.translate(o.x, y); ctx.scale(1, 0.22);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 1.15);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.75, 'rgba(10,0,20,0.95)'); g.addColorStop(1, 'rgba(10,0,20,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * 1.15, 0, TAU); ctx.fill();
    add(ctx);
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = `rgba(170,60,255,${0.5 - i * 0.12})`; ctx.lineWidth = 10 - i * 3;
      ctx.beginPath(); ctx.arc(0, 0, R * (0.95 - i * 0.18), t * (1.5 + i) , t * (1.5 + i) + 4.6); ctx.stroke();
    }
    ctx.restore();
    // purple glow rising from the rim
    ctx.save(); add(ctx);
    const gg = ctx.createLinearGradient(0, y - 260 * k, 0, y);
    gg.addColorStop(0, 'rgba(160,32,240,0)'); gg.addColorStop(1, `rgba(160,32,240,${0.35 * k})`);
    ctx.fillStyle = gg; ctx.fillRect(o.x - R, y - 260 * k, R * 2, 260 * k);
    ctx.restore();
  }

  // ---------------------------------------------------------------- giant tendrils
  /* {t0, t1, roots:[x...], len, width, seed, target:[x,y], whip} tentacles grow (0.35 s), whip around, then shrink */
  function tendrils(ctx, t, o) {
    if (t < o.t0 || t > o.t1 + 0.5) return;
    const grow = ease.out(clamp((t - o.t0) / 0.35, 0, 1)), die = 1 - clamp((t - o.t1) / 0.5, 0, 1);
    o.roots.forEach((rx, i) => {
      const r = rng((o.seed || 1) * 91 + i * 17), L = (o.len || 1200) * (0.7 + r() * 0.5) * grow, ph = r() * TAU;
      const delay = r() * 0.25, g2 = ease.out(clamp((t - o.t0 - delay) / 0.35, 0, 1)) * die;
      if (g2 <= 0) return;
      const n = 26, pts = [];
      const lean = o.target ? Math.atan2(o.target[0] - rx, -(o.target[1] || -400) + 0) : 0;
      let ang = -Math.PI / 2 + lean * 0.4, x = rx, y = 0;
      for (let k = 0; k <= n; k++) {
        pts.push([x, y]);
        const s = k / n, wav = Math.sin(t * (3 + r() * 2) * (o.whip || 1) + ph + s * 5) * (0.12 + 0.5 * s);
        ang += wav * 0.25 + (o.target ? Math.sin(lean) * 0.04 : 0);
        x += Math.cos(ang) * L * g2 / n; y += Math.sin(ang) * L * g2 / n;
      }
      const w0 = (o.width || 90) * (0.7 + r() * 0.5);
      const outline = (mul) => {
        const Lp = [], Rp = [];
        for (let k = 0; k <= n; k++) {
          const p = pts[k], q = pts[Math.min(k + 1, n)], pr = pts[Math.max(k - 1, 0)];
          const dx = q[0] - pr[0], dy = q[1] - pr[1], l = Math.hypot(dx, dy) || 1, w = w0 * mul * Math.pow(1 - k / n, 0.8) / 2 + 2;
          Lp.push([p[0] - dy / l * w, p[1] + dx / l * w]); Rp.push([p[0] + dy / l * w, p[1] - dx / l * w]);
        }
        ctx.beginPath(); ctx.moveTo(Lp[0][0], Lp[0][1]); Lp.forEach((p) => ctx.lineTo(p[0], p[1]));
        for (let k = n; k >= 0; k--) ctx.lineTo(Rp[k][0], Rp[k][1]); ctx.closePath();
      };
      ctx.save(); add(ctx); ctx.shadowColor = '#A020F0'; ctx.shadowBlur = 40;
      ctx.fillStyle = 'rgba(160,32,240,0.55)'; outline(1.35); ctx.fill(); ctx.restore();
      ctx.save(); ctx.fillStyle = '#050008'; outline(1); ctx.fill();
      // glowing veins
      add(ctx); ctx.strokeStyle = 'rgba(200,120,255,0.55)'; ctx.lineWidth = 3;
      ctx.beginPath(); pts.forEach((p, k) => (k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
      ctx.restore();
    });
  }

  // ---------------------------------------------------------------- storm
  /* {t0, t1, x, y, r, flashes:[t...]} */
  function stormClouds(ctx, t, o) {
    if (t < o.t0 || t > o.t1) return;
    const a = Math.min(clamp((t - o.t0) / 1.2, 0, 1), clamp((o.t1 - t) / 1.5, 0, 1));
    let fl = 0; for (const tf of o.flashes || []) if (t >= tf && t < tf + 0.35) fl = Math.max(fl, 1 - (t - tf) / 0.35);
    const R = o.r || 2600;
    ctx.save();
    for (let i = 0; i < 70; i++) {
      const r = rng(i * 31 + 7), rr = R * Math.sqrt(r()), ang = r() * TAU + t * (0.25 + 0.6 * (1 - rr / R)) * (o.spin || 1);
      const x = o.x + Math.cos(ang) * rr, y = o.y + Math.sin(ang) * rr * 0.28, s = 260 + r() * 420;
      const g = ctx.createRadialGradient(x, y, 0, x, y, s);
      const base = 18 + r() * 14, lit = fl * 120 * (1 - rr / R * 0.5);
      g.addColorStop(0, `rgba(${base + lit * 0.4 | 0},${base + 4 + lit | 0},${base + 18 + lit | 0},${0.75 * a})`);
      g.addColorStop(1, `rgba(${base},${base + 4},${base + 18},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, s, 0, TAU); ctx.fill();
    }
    // eye of the storm glow
    add(ctx); glowOrb(ctx, o.x, o.y, R * 0.35, '#00E5FF', (0.25 + 0.75 * fl) * a);
    ctx.restore();
  }

  // ---------------------------------------------------------------- lightning dragon
  /* path(t) → [x,y] head position at time t. {t0, t1, path, width, seed, len (s of trail), a} */
  function dragon(ctx, t, o) {
    if (t < o.t0 || t > o.t1) return;
    const dt = 0.02, len = o.len || 1.8, n = Math.floor(len / dt), W = o.width || 170, a = o.a === undefined ? 1 : o.a;
    const pts = [];
    for (let k = 0; k <= n; k++) { const tk = t - k * dt; if (tk < o.t0) break; pts.push(o.path(tk)); }
    if (pts.length < 3) return;
    const N = pts.length - 1, r = frameRng(t, o.seed || 3, 24);
    const width = (k) => W * (k < 4 ? 0.8 + k * 0.05 : Math.pow(1 - k / (n + 1), 0.7));
    ctx.save(); add(ctx); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const [mul, col, al] of [[2.6, '#00E5FF', 0.12], [1.5, '#00E5FF', 0.35], [0.9, '#7FF6FF', 0.7], [0.35, '#FFFFFF', 1]]) {
      for (let k = 0; k < N; k++) {
        ctx.strokeStyle = rgba(col, al * a); ctx.lineWidth = width(k) * mul;
        ctx.beginPath(); ctx.moveTo(pts[k][0], pts[k][1]); ctx.lineTo(pts[k + 1][0], pts[k + 1][1]); ctx.stroke();
      }
    }
    // scales / spikes and crackling arcs along the body
    for (let k = 3; k < N; k += 3) {
      const p = pts[k], q = pts[k + 1], ang = Math.atan2(q[1] - p[1], q[0] - p[0]) + Math.PI / 2, w = width(k);
      for (const sg of [-1, 1]) {
        const tip = [p[0] + Math.cos(ang) * w * 0.9 * sg + (q[0] - p[0]) * 2, p[1] + Math.sin(ang) * w * 0.9 * sg + (q[1] - p[1]) * 2];
        ctx.strokeStyle = rgba('#B8FBFF', 0.7 * a); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(p[0] + Math.cos(ang) * w * 0.4 * sg, p[1] + Math.sin(ang) * w * 0.4 * sg); ctx.lineTo(tip[0], tip[1]); ctx.stroke();
      }
    }
    for (let i = 0; i < 10; i++) {
      const k = Math.floor(r() * N), p = pts[k], ang = r() * TAU, L = width(k) * (1 + r() * 2);
      const path = jagged(r, p, [p[0] + Math.cos(ang) * L, p[1] + Math.sin(ang) * L], L * 0.3, 4);
      ctx.strokeStyle = rgba('#E8FFFF', 0.9 * a); ctx.lineWidth = 3; polyline(ctx, path); ctx.stroke();
    }
    // head: open jaws, horns, glowing eyes
    const h = pts[0], h2 = pts[Math.min(3, N)], dir = Math.atan2(h[1] - h2[1], h[0] - h2[0]), HS = W * 1.6;
    ctx.translate(h[0], h[1]); ctx.rotate(dir);
    const jaw = 0.35 + 0.15 * Math.sin(t * 14);
    const head = () => {
      ctx.beginPath(); ctx.moveTo(-HS * 0.5, -HS * 0.45); ctx.lineTo(HS * 0.55, -HS * 0.25); ctx.lineTo(HS * 1.15, -HS * jaw * 0.6);
      ctx.lineTo(HS * 0.35, -HS * 0.02); ctx.lineTo(HS * 1.05, HS * jaw * 0.7); ctx.lineTo(HS * 0.5, HS * 0.3); ctx.lineTo(-HS * 0.5, HS * 0.4); ctx.closePath();
    };
    ctx.shadowColor = '#00E5FF'; ctx.shadowBlur = 50;
    ctx.fillStyle = rgba('#00E5FF', 0.55 * a); ctx.save(); ctx.scale(1.25, 1.25); head(); ctx.fill(); ctx.restore();
    ctx.fillStyle = rgba('#AFFAFF', 0.9 * a); head(); ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.save(); ctx.scale(0.55, 0.55); head(); ctx.fill(); ctx.restore();
    ctx.strokeStyle = rgba('#E8FFFF', a); ctx.lineWidth = 10;
    for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-HS * 0.2, sg * HS * 0.35); ctx.quadraticCurveTo(-HS * 0.7, sg * HS * 0.9, -HS * 1.3, sg * HS * 0.75); ctx.stroke(); }
    ctx.shadowBlur = 30; ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.ellipse(HS * 0.45, -HS * 0.2, HS * 0.12, HS * 0.05, -0.2, 0, TAU); ctx.fill();
    ctx.restore();
  }

  // ---------------------------------------------------------------- thunder pillar
  /* {x, t0, dur, w, top} */
  function thunderPillar(ctx, t, o) {
    const age = t - o.t0; if (age < 0 || age > o.dur) return;
    const u = age / o.dur, k = Math.min(ease.out(clamp(age / 0.12, 0, 1)), clamp((o.dur - age) / 0.6, 0, 1));
    const w = (o.w || 420) * k * (1 + 0.08 * Math.sin(age * 60)), top = o.top || -6000, x = o.x;
    ctx.save(); add(ctx);
    for (const [mul, col, al] of [[3, '#00E5FF', 0.18], [1.6, '#00E5FF', 0.45], [1, '#9FF7FF', 0.8], [0.45, '#FFFFFF', 1]]) {
      const ww = w * mul, g = ctx.createLinearGradient(x - ww / 2, 0, x + ww / 2, 0);
      g.addColorStop(0, rgba(col, 0)); g.addColorStop(0.5, rgba(col, al)); g.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = g; ctx.fillRect(x - ww / 2, top, ww, -top);
    }
    const r = frameRng(t, o.seed || 7, 30);
    ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const xx = x + (r() - 0.5) * w * 1.2, path = jagged(r, [xx, top], [x + (r() - 0.5) * w * 0.3, 0], w * 0.5, 7);
      ctx.strokeStyle = 'rgba(230,255,255,0.9)'; ctx.lineWidth = 4 + r() * 6; polyline(ctx, path); ctx.stroke();
    }
    glowOrb(ctx, x, 0, w * 2.4, '#00E5FF', k);
    ctx.restore();
  }

  // ---------------------------------------------------------------- beams
  /* {from, to, width, style:'lightning'|'shadow', seed, a} */
  function energyBeam(ctx, t, o) {
    const [x0, y0] = o.from, [x1, y1] = o.to, w = o.width || 90, a = o.a === undefined ? 1 : o.a;
    const ang = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0), r = frameRng(t, o.seed || 1, 30);
    const wob = (k) => w * (1 + 0.1 * Math.sin(t * 45 + k) + 0.08 * noise1(t * 22 + k, o.seed || 1));
    ctx.save(); ctx.translate(x0, y0); ctx.rotate(ang);
    if (o.style === 'shadow') {
      add(ctx);
      for (const [mul, c, al] of [[2.6, '#A020F0', 0.2], [1.6, '#A020F0', 0.5], [1.15, '#D9A6FF', 0.6]]) {
        const ww = wob(mul) * mul, g = ctx.createLinearGradient(0, -ww / 2, 0, ww / 2);
        g.addColorStop(0, rgba(c, 0)); g.addColorStop(0.5, rgba(c, al * a)); g.addColorStop(1, rgba(c, 0));
        ctx.fillStyle = g; ctx.fillRect(0, -ww / 2, L, ww);
      }
      ctx.globalCompositeOperation = 'source-over';
      const core = wob(0.7) * 0.75; ctx.fillStyle = `rgba(6,0,12,${0.95 * a})`;
      ctx.beginPath(); ctx.moveTo(0, -core / 2);
      for (let i = 0; i <= 24; i++) ctx.lineTo(L * i / 24, -core / 2 + Math.sin(t * 30 + i) * core * 0.08);
      for (let i = 24; i >= 0; i--) ctx.lineTo(L * i / 24, core / 2 + Math.sin(t * 27 + i * 1.3) * core * 0.08);
      ctx.closePath(); ctx.fill();
      add(ctx); ctx.strokeStyle = rgba('#E6C2FF', 0.8 * a); ctx.lineWidth = 3;
      for (let i = 0; i < 5; i++) { const yy = (r() - 0.5) * core, xx = r() * L; ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx + 120 + r() * 200, yy); ctx.stroke(); }
    } else {
      add(ctx);
      for (const [mul, c, al] of [[2.5, '#00E5FF', 0.18], [1.5, '#00E5FF', 0.4], [1, '#9FF7FF', 0.7], [0.4, '#FFFFFF', 1]]) {
        const ww = wob(mul) * mul, g = ctx.createLinearGradient(0, -ww / 2, 0, ww / 2);
        g.addColorStop(0, rgba(c, 0)); g.addColorStop(0.5, rgba(c, al * a)); g.addColorStop(1, rgba(c, 0));
        ctx.fillStyle = g; ctx.fillRect(0, -ww / 2, L, ww);
      }
      ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        ctx.strokeStyle = `rgba(230,255,255,${0.85 * a})`; ctx.lineWidth = 3 + r() * 3;
        polyline(ctx, jagged(r, [0, (r() - 0.5) * w], [L, (r() - 0.5) * w], w * 0.5, 6)); ctx.stroke();
      }
    }
    ctx.restore();
    glowOrb(ctx, x0, y0, w * 1.5, o.style === 'shadow' ? '#A020F0' : '#00E5FF', a);
  }
  /* {x, y, r, t0, t1, seed} purple vs cyan */
  function clash(ctx, t, o) {
    const r = o.r || 140, p = 1 + 0.15 * Math.sin(t * 50) + 0.1 * noise1(t * 25, 3);
    ctx.save(); add(ctx);
    glowOrb(ctx, o.x, o.y, r * 2.8 * p, '#A020F0', 0.6); glowOrb(ctx, o.x, o.y, r * 2.3 * p, '#00E5FF', 0.5);
    glowOrb(ctx, o.x, o.y, r * 1.1 * p, '#FFFFFF', 1);
    const rr = frameRng(t, o.seed || 2, 30);
    for (let i = 0; i < 12; i++) {
      const a = rr() * TAU, L = r * (1.4 + rr() * 2.8);
      ctx.strokeStyle = rr() < 0.5 ? 'rgba(210,150,255,0.9)' : 'rgba(190,250,255,0.95)'; ctx.lineWidth = 3;
      polyline(ctx, jagged(rr, [o.x, o.y], [o.x + Math.cos(a) * L, o.y + Math.sin(a) * L], L * 0.25, 4)); ctx.stroke();
    }
    ctx.restore();
    emitter(ctx, t, { t0: o.t0, t1: o.t1, rate: 110, life: 0.7, seed: o.seed || 5,
      spawn: (q) => { const a = q() * TAU, v = 600 + q() * 1300; return { x: o.x, y: o.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, g: 500, c: q() < 0.5 }; },
      draw: (c, pp, age, u) => { c.save(); add(c); c.fillStyle = pp.c ? `rgba(200,120,255,${1 - u})` : `rgba(160,250,255,${1 - u})`; c.beginPath(); c.arc(pp.x, pp.y, 5, 0, TAU); c.fill(); c.restore(); } });
  }

  // ---------------------------------------------------------------- giant (shadow titan)
  /* draws fighter `ch` at state `st` (x ignored) scaled `scale`, standing at world x `x`, with its pelvis at
     ground level and the legs hidden under the ground. rise 0..1 lifts it out of the ground.
     Returns world joints (for aiming effects).  opt: {aura, alpha, zoom, eyeGlow} */
  function drawGiant(ctx, ch, st, x, scale, rise, opt = {}) {
    const st0 = Object.assign({}, st, { x: 0, air: 0 });
    const J = S.worldJoints(st0), hp = -J.P[1];                    // pelvis height in local units
    const yoff = hp * scale + (1 - rise) * (B_H + hp) * scale;    // pelvis at ground when rise = 1
    const Wd = {};
    for (const k in J) if (Array.isArray(J[k])) Wd[k] = [x + J[k][0] * scale, J[k][1] * scale + yoff];
    Wd.sx = J.sx; Wd.facing = J.facing;
    if (rise <= 0) return Wd;
    ctx.save();
    ctx.beginPath(); ctx.rect(-1e5, -1e5, 2e5, 1e5); ctx.clip();    // only above the ground
    ctx.globalAlpha = opt.alpha === undefined ? 1 : opt.alpha;
    ctx.translate(x, yoff); ctx.scale(scale, scale);
    S.drawFighter(ctx, ch, st0, { zoom: (opt.zoom || 1) * scale * 0.5, aura: opt.aura === undefined ? 1.6 : opt.aura, eyeGlow: opt.eyeGlow || 2 });
    ctx.restore();
    return Wd;
  }
  const B_H = 620; // full fighter height (local units) used for the rise offset

  // ---------------------------------------------------------------- small helpers
  function electricBall(ctx, t, x, y, R, a = 1, seed = 1) {
    glowOrb(ctx, x, y, R * 2.2, '#00E5FF', a);
    const r = frameRng(t, seed, 30);
    ctx.save(); add(ctx); ctx.strokeStyle = `rgba(230,255,255,${a})`; ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) { const a0 = r() * TAU; polyline(ctx, jagged(r, [x, y], [x + Math.cos(a0) * R * 1.6, y + Math.sin(a0) * R * 1.6], R * 0.4, 3)); ctx.stroke(); }
    ctx.restore();
  }
  function darkBall(ctx, t, x, y, R, a = 1) {
    glowOrb(ctx, x, y, R * 2.3, '#A020F0', a);
    ctx.save(); ctx.fillStyle = `rgba(5,0,10,${a})`; ctx.beginPath(); ctx.arc(x, y, R * (0.7 + 0.05 * Math.sin(t * 30)), 0, TAU); ctx.fill();
    add(ctx); ctx.strokeStyle = `rgba(210,150,255,${0.9 * a})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, R * 0.75, t * 6, t * 6 + 4.5); ctx.stroke(); ctx.restore();
  }
  /* {t0, dur, x, y, r, seed} dark smoke cloud (impact of shadow powers) */
  function darkSmoke(ctx, t, o) {
    const age = t - o.t0; if (age < 0 || age > o.dur) return;
    burst(ctx, t, { t0: o.t0, n: 26, life: o.dur, seed: o.seed || 3,
      spawn: (r) => { const a = r() * TAU, v = 200 + r() * 500; return { x: o.x, y: o.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - 80, drag: 2.5, s: (0.3 + r() * 0.5) * o.r }; },
      draw: (c, p, ag, u) => { c.fillStyle = `rgba(16,0,28,${0.75 * (1 - u)})`; c.beginPath(); c.arc(p.x, p.y, p.s * (0.6 + u), 0, TAU); c.fill(); } });
  }

  G.POW = { shadowAura, lightningAura, bolt, shadowPool, tendrils, stormClouds, dragon, thunderPillar, energyBeam, clash, drawGiant,
    electricBall, darkBall, darkSmoke };
})(typeof window !== 'undefined' ? window : globalThis);
