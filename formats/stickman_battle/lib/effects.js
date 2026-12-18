/* Stickman Battle — reusable power effects (pure functions of t), drawn in world coordinates.
 * Ground is y = 0. Needs stickman.js first. Every function: fn(ctx, t, o) and draws nothing outside its time window.
 */
(function (G) {
  'use strict';
  const S = G.Stickman, { rgba, rng, lerp, clamp, ease, noise1 } = S;
  const TAU = Math.PI * 2;
  const win = (t, a, b) => t >= a && t <= b;
  const ICE = [150, 225, 255], ICE_C = '#00BFFF', FIRE_C = '#FF6D00';

  function add(ctx) { ctx.globalCompositeOperation = 'lighter'; }

  // ---------------------------------------------------------------- particles
  function sparks(ctx, t, o) { // {t0, x, y, n, speed, life, color, seed, g, size, up}
    ctx.save(); add(ctx);
    S.burst(ctx, t, { t0: o.t0, n: o.n || 40, life: o.life || 0.8, seed: o.seed || 1,
      spawn: (r) => { const a = (o.up ? -Math.PI / 2 + (r() - 0.5) * (o.spread || 2.4) : r() * TAU), v = (o.speed || 900) * (0.3 + r() * 0.9);
        return { x: o.x, y: o.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: o.g === undefined ? 900 : o.g, drag: 2.2, s: (o.size || 4) * (0.5 + r()), life: (o.life || 0.8) * (0.5 + r() * 0.5) }; },
      draw: (c, p, age, u) => { c.strokeStyle = rgba(o.color, 1 - u); c.lineWidth = p.s * (1 - u * 0.6); c.lineCap = 'round';
        c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.02 * Math.exp(-2.2 * age), p.y - p.vy * 0.02 * Math.exp(-2.2 * age)); c.stroke(); } });
    ctx.restore();
  }
  function shardBurst(ctx, t, o) { // ice pieces flying out {t0,x,y,n,speed,seed,life,dir(-1/1/0)}
    ctx.save(); add(ctx);
    S.burst(ctx, t, { t0: o.t0, n: o.n || 30, life: o.life || 1.1, seed: o.seed || 3,
      spawn: (r) => { let a = r() * TAU; if (o.dir) a = (o.dir > 0 ? 0 : Math.PI) + (r() - 0.5) * 1.6;
        const v = (o.speed || 1100) * (0.3 + r() * 0.8);
        return { x: o.x + (r() - 0.5) * (o.w || 40), y: o.y + (r() - 0.5) * (o.h || 40), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 200, g: 1400, drag: 1.4, L: 14 + r() * 34, rot: r() * 6, spin: (r() - 0.5) * 20 }; },
      draw: (c, p, age, u) => S.iceShard(c, p.x, p.y, p.L, p.rot + p.spin * age, 1 - u * u) });
    ctx.restore();
  }
  function dust(ctx, t, o) { // ground dust puff {t0, x, n, w, color}
    ctx.save();
    S.burst(ctx, t, { t0: o.t0, n: o.n || 16, life: 1.2, seed: o.seed || 9,
      spawn: (r) => ({ x: o.x + (r() - 0.5) * (o.w || 120), y: -10, vx: (r() - 0.5) * 500, vy: -60 - r() * 160, drag: 2.5, s: 30 + r() * 50 }),
      draw: (c, p, age, u) => { const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.s * (1 + u));
        g.addColorStop(0, rgba(o.color || [120, 110, 120], 0.35 * (1 - u))); g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, p.s * (1 + u), 0, TAU); c.fill(); } });
    ctx.restore();
  }
  function flashOrb(ctx, t, o) { // bright flash light at a point {t0, dur, x, y, r, color}
    const u = (t - o.t0) / (o.dur || 0.5); if (u < 0 || u > 1) return;
    S.glowOrb(ctx, o.x, o.y, o.r * (0.6 + 0.6 * ease.out(u)), o.color, (1 - u) * (o.a || 1));
  }
  function explosion(ctx, t, o) { // {t0, x, y, r, kind:'fire'|'ice'|'steam'|'mix', seed, zoom}
    if (t < o.t0 || t > o.t0 + 2.5) return;
    const r = o.r || 200, k = o.kind || 'fire';
    const col = k === 'ice' ? ICE_C : k === 'steam' ? '#DDEFFF' : FIRE_C;
    flashOrb(ctx, t, { t0: o.t0, dur: 0.55, x: o.x, y: o.y, r: r * 1.6, color: col });
    S.shockwave(ctx, t, { t0: o.t0, dur: 0.5, x: o.x, y: o.y, r: r * 2.2, color: col, width: 30, zoom: o.zoom });
    if (k === 'fire' || k === 'mix') {
      sparks(ctx, t, { t0: o.t0, x: o.x, y: o.y, n: 50, speed: r * 6, color: [255, 190, 60], seed: o.seed });
      fireBall(ctx, t, o);
    }
    if (k === 'ice' || k === 'mix') shardBurst(ctx, t, { t0: o.t0, x: o.x, y: o.y, n: 26, speed: r * 6, seed: (o.seed || 1) + 4 });
    if (k === 'steam' || k === 'mix') steam(ctx, t, { t0: o.t0, x: o.x, y: o.y, r: r * 1.3, dur: 2.2, seed: (o.seed || 1) + 8 });
  }
  function fireBall(ctx, t, o) { // expanding fiery cloud
    const u = (t - o.t0) / 0.9; if (u < 0 || u > 1) return;
    ctx.save(); add(ctx);
    const rr = rng(o.seed || 5);
    for (let i = 0; i < 14; i++) {
      const a = rr() * TAU, d = (o.r || 200) * (0.2 + rr() * 0.8) * ease.out(u), s = (o.r || 200) * (0.35 + rr() * 0.4) * (1 - u * 0.4);
      const x = o.x + Math.cos(a) * d, y = o.y + Math.sin(a) * d * 0.8 - u * 60;
      const g = ctx.createRadialGradient(x, y, 0, x, y, s);
      g.addColorStop(0, `rgba(255,230,140,${0.8 * (1 - u)})`); g.addColorStop(0.4, `rgba(255,110,0,${0.6 * (1 - u)})`); g.addColorStop(1, 'rgba(120,10,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, s, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  function steam(ctx, t, o) { // {t0, dur, x, y, r, seed}
    const u = (t - o.t0) / o.dur; if (u < 0 || u > 1) return;
    ctx.save();
    const rr = rng(o.seed || 7);
    for (let i = 0; i < 22; i++) {
      const a = rr() * TAU, d = o.r * (0.1 + rr() * 0.9) * ease.out(Math.min(1, u * 1.6)), s = o.r * (0.35 + rr() * 0.35) * (0.7 + u * 0.8);
      const x = o.x + Math.cos(a) * d + noise1(t + i, 3) * 20, y = o.y + Math.sin(a) * d * 0.6 - u * 80 * rr();
      const al = 0.32 * Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.05));
      const g = ctx.createRadialGradient(x, y, 0, x, y, s);
      g.addColorStop(0, `rgba(235,245,255,${al})`); g.addColorStop(1, 'rgba(200,220,240,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, s, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------- fire
  function fireballShot(ctx, t, o) { // {t0, dur, from, to, r, seed}
    const u = (t - o.t0) / o.dur; if (u < 0 || u > 1) return;
    const x = lerp(o.from[0], o.to[0], u), y = lerp(o.from[1], o.to[1], u), r = o.r || 46;
    const dx = Math.sign(o.to[0] - o.from[0]);
    ctx.save(); add(ctx);
    for (let i = 1; i <= 10; i++) { // trail
      const tx = x - dx * i * 22, ty = y + noise1(t * 9 + i, o.seed || 1) * 6;
      S.glowOrb(ctx, tx, ty, r * (1 - i / 12) * 1.3, FIRE_C, 0.35 * (1 - i / 11));
    }
    for (let j = 0; j < 5; j++) {
      const a = t * 14 + j * 1.26;
      S.fireTongue(ctx, x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3 + r * 0.4, r * 1.3, r * 0.9, -dx * r * 0.8, 0.8);
    }
    S.glowOrb(ctx, x, y, r * 1.8, FIRE_C, 1);
    ctx.restore();
  }
  function firePillar(ctx, t, o) { // {x, t0, dur, h, w, seed}
    const u = (t - o.t0) / o.dur; if (u < 0 || u > 1) return;
    const grow = ease.out(Math.min(1, u * 4)), fadeOut = Math.min(1, (1 - u) * 3);
    const h = o.h * grow, w = o.w || 160;
    ctx.save(); add(ctx);
    for (let k = 0; k < 8; k++) { // soft glowing column (no hard edges)
      const f = k / 7, yy = -h * f * 0.9, rr = w * (0.9 - 0.4 * f);
      const g = ctx.createRadialGradient(o.x, yy, 0, o.x, yy, rr);
      g.addColorStop(0, `rgba(255,170,60,${0.32 * fadeOut * (1 - f * 0.6)})`); g.addColorStop(1, 'rgba(255,50,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(o.x, yy, rr, 0, TAU); ctx.fill();
    }
    for (let i = 0; i < 26; i++) {
      const ph = (t * 2.2 + i * 0.137) % 1, xx = o.x + (noise1(i * 1.7, o.seed || 2)) * w * 0.55;
      S.fireTongue(ctx, xx, -ph * h * 0.85, (90 + 120 * (1 - ph)) * grow, w * 0.45 * (1 - ph * 0.5), noise1(t * 5 + i, 4) * 30, fadeOut * Math.sin(Math.PI * Math.min(1, ph * 1.2 + 0.05)));
    }
    ctx.restore();
  }
  function tornado(ctx, t, o) { // spinning fire funnel {x0, x1, t0, dur, h, seed}
    const u = (t - o.t0) / o.dur; if (u < 0 || u > 1) return;
    const x = lerp(o.x0, o.x1, ease.in(u)), a = Math.min(1, u * 6) * Math.min(1, (1 - u) * 8 + 0.3), h = o.h || 700;
    ctx.save(); add(ctx);
    const g = ctx.createRadialGradient(x, -h * 0.45, 20, x, -h * 0.45, h * 0.6);
    g.addColorStop(0, `rgba(255,120,0,${0.4 * a})`); g.addColorStop(1, 'rgba(255,50,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, -h * 0.45, h * 0.6, 0, TAU); ctx.fill();
    ctx.lineCap = 'round';
    for (let i = 0; i < 16; i++) { // swirling bands, wider at the top
      const f = i / 15, yy = -f * h, R = 40 + f * f * 260 + f * 40, cx = x + Math.sin(f * 5 + t * 4) * 25 * f;
      const ph = t * 12 + i * 0.9;
      for (const [s0, al, lw] of [[0, 0.35, 26], [Math.PI, 0.9, 16]]) { // back half dim, front half bright
        ctx.strokeStyle = s0 ? `rgba(255,${150 + 60 * f | 0},60,${al * a})` : `rgba(255,70,0,${al * a})`; ctx.lineWidth = lw * (0.6 + f);
        ctx.beginPath(); ctx.ellipse(cx, yy, R, R * 0.22, 0, s0 + ph % 1 * 0.6 + (s0 ? -Math.PI : 0) * 0, s0 + Math.PI * 0.85 + (ph % 1) * 0.6); ctx.stroke();
      }
    }
    for (let i = 0; i < 18; i++) { // flames riding the funnel
      const f = ((t * 1.3 + i * 0.137) % 1), ang = t * 9 + i * 2.1, R = 40 + f * f * 260;
      if (Math.sin(ang) < 0) continue;
      S.fireTongue(ctx, x + Math.cos(ang) * R, -f * h + Math.sin(ang) * R * 0.22, 60 + 70 * f, 34 + 26 * f, -Math.cos(ang) * 40, a * 0.85);
    }
    ctx.restore();
  }
  function scorch(ctx, t, o) { // ground burn mark {t0, x, r, until}
    if (t < o.t0 || (o.until && t > o.until)) return;
    const age = t - o.t0;
    ctx.save(); ctx.translate(o.x, 0); ctx.scale(1, 0.16);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, o.r);
    g.addColorStop(0, 'rgba(0,0,0,0.85)'); g.addColorStop(0.7, 'rgba(10,5,5,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, o.r, 0, TAU); ctx.fill();
    add(ctx);
    const e = Math.exp(-age * 0.5);
    const g2 = ctx.createRadialGradient(0, 0, 0, 0, 0, o.r * 0.7);
    g2.addColorStop(0, `rgba(255,90,0,${0.6 * e})`); g2.addColorStop(1, 'rgba(255,40,0,0)');
    ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(0, 0, o.r * 0.7, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function groundCracks(ctx, t, o) { // {t0, x, n, len, color, seed, until}
    if (t < o.t0 || (o.until && t > o.until)) return;
    const age = t - o.t0, grow = ease.out(Math.min(1, age / 0.25)), r = rng(o.seed || 4);
    ctx.save(); ctx.translate(o.x, 0); ctx.scale(1, 0.2);
    for (let i = 0; i < (o.n || 10); i++) {
      const a = (i / (o.n || 10)) * TAU + r() * 0.5, L = (o.len || 300) * (0.5 + r() * 0.5) * grow;
      const pts = S.jagged(r, [0, 0], [Math.cos(a) * L, Math.sin(a) * L], 30, 4);
      S.polyline(ctx, pts); ctx.strokeStyle = 'rgba(0,0,0,0.9)'; ctx.lineWidth = 9; ctx.stroke();
      ctx.save(); add(ctx); ctx.strokeStyle = rgba(o.color || FIRE_C, 0.9 * Math.exp(-age * 0.7) + 0.15); ctx.lineWidth = 3.5; ctx.stroke(); ctx.restore();
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------- ice
  function crystalCluster(ctx, x, h, w, a, seed, front = true) {
    const r = rng(seed);
    for (let i = 0; i < 7; i++) {
      const xx = x + (r() - 0.5) * w, hh = h * (0.45 + r() * 0.55), lean = (r() - 0.5) * 0.5, ww = w * (0.22 + r() * 0.2);
      ctx.beginPath(); ctx.moveTo(xx - ww / 2, 0); ctx.lineTo(xx + Math.sin(lean) * hh - ww * 0.1, -hh * 0.82);
      ctx.lineTo(xx + Math.sin(lean) * hh, -hh); ctx.lineTo(xx + Math.sin(lean) * hh + ww * 0.12, -hh * 0.8); ctx.lineTo(xx + ww / 2, 0); ctx.closePath();
      const g = ctx.createLinearGradient(xx, 0, xx, -hh);
      g.addColorStop(0, `rgba(40,140,230,${0.55 * a})`); g.addColorStop(1, `rgba(200,240,255,${0.8 * a})`);
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = `rgba(255,255,255,${0.85 * a})`; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(xx, -2); ctx.lineTo(xx + Math.sin(lean) * hh, -hh); ctx.strokeStyle = `rgba(255,255,255,${0.4 * a})`; ctx.lineWidth = 1.5; ctx.stroke();
    }
  }
  function iceWall(ctx, t, o) { // {x, t0, t1, h, w, seed}
    if (!win(t, o.t0, o.t1)) return;
    const grow = ease.snap(clamp((t - o.t0) / 0.18, 0, 1));
    ctx.save();
    ctx.shadowColor = ICE_C; ctx.shadowBlur = 30 * (o.zoom || 1);
    crystalCluster(ctx, o.x, o.h * grow, o.w || 120, 1, o.seed || 3);
    ctx.restore();
  }
  function iceSpikes(ctx, t, o) { // {x0, x1, t0, dur, hold, h, seed, n}
    const n = o.n || 9, end = o.t0 + o.dur + (o.hold || 0.8);
    if (t < o.t0 || t > end + 0.3) return;
    ctx.save(); ctx.shadowColor = ICE_C; ctx.shadowBlur = 24 * (o.zoom || 1);
    for (let i = 0; i < n; i++) {
      const ti = o.t0 + o.dur * i / (n - 1), age = t - ti; if (age < 0) continue;
      const x = lerp(o.x0, o.x1, i / (n - 1));
      let k = ease.snap(Math.min(1, age / 0.12));
      if (t > end) k *= 1 - (t - end) / 0.3;
      const h = (o.h || 260) * (0.6 + 0.4 * ((i * 37) % 10) / 10) * (0.7 + 0.3 * i / n);
      crystalCluster(ctx, x, h * k, 90, Math.max(0, k), (o.seed || 1) * 50 + i);
    }
    ctx.restore();
  }
  function shardVolley(ctx, t, o) { // ice spears flying {t0, from:[x,y], toX, n, dur, seed, spread}
    ctx.save(); add(ctx);
    const r = rng(o.seed || 6);
    for (let i = 0; i < (o.n || 12); i++) {
      const delay = r() * 0.25, y0 = o.from[1] + (r() - 0.5) * (o.spread || 300), y1 = y0 + (r() - 0.5) * 120;
      const u = (t - o.t0 - delay) / (o.dur || 0.5); if (u < 0 || u > 1) { r(); continue; }
      const x = lerp(o.from[0], o.toX, u), y = lerp(y0, y1, u), ang = Math.atan2(y1 - y0, o.toX - o.from[0]);
      const L = 50 + r() * 40;
      ctx.strokeStyle = `rgba(150,225,255,${0.5 * (1 - u)})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.cos(ang) * 160, y - Math.sin(ang) * 160); ctx.stroke();
      S.iceShard(ctx, x, y, L, ang, 1);
    }
    ctx.restore();
  }
  function iceDome(ctx, t, o) { // {x, t0, t1, r}
    if (!win(t, o.t0, o.t1)) return;
    const k = ease.snap(clamp((t - o.t0) / 0.3, 0, 1)), R = o.r * k;
    ctx.save();
    const g = ctx.createRadialGradient(o.x, -R * 0.3, R * 0.2, o.x, 0, R);
    g.addColorStop(0, 'rgba(180,235,255,0.12)'); g.addColorStop(1, 'rgba(80,190,255,0.45)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(o.x, 0, R, Math.PI, TAU); ctx.closePath(); ctx.fill();
    ctx.shadowColor = ICE_C; ctx.shadowBlur = 25 * (o.zoom || 1);
    ctx.strokeStyle = 'rgba(220,250,255,0.9)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(o.x, 0, R, Math.PI, TAU); ctx.stroke();
    ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(200,240,255,0.55)';
    for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.ellipse(o.x, 0, R, R * i / 6, 0, Math.PI, TAU); ctx.stroke(); }
    for (let i = 1; i < 8; i++) { const a = Math.PI + i * Math.PI / 8; ctx.beginPath(); ctx.moveTo(o.x, -R); ctx.quadraticCurveTo(o.x + Math.cos(a) * R * 0.7, Math.sin(a) * R * 0.95, o.x + Math.cos(a) * R, 0); ctx.stroke(); }
    if (o.crack && t > o.crack) { // cracks before it shatters
      const r = rng(17), c = clamp((t - o.crack) / 0.2, 0, 1);
      ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 3;
      for (let i = 0; i < 6; i++) { const a = Math.PI + r() * Math.PI, p0 = [o.x + Math.cos(a) * R, Math.sin(a) * R];
        S.polyline(ctx, S.jagged(r, p0, [lerp(p0[0], o.x, 0.6 * c), lerp(p0[1], -R * 0.4, 0.6 * c)], 30, 4)); ctx.stroke(); }
    }
    ctx.restore();
  }
  function frostGround(ctx, t, o) { // spreading frost on the ground {x0, x1, t0, dur, until, seed}
    if (t < o.t0 || (o.until && t > o.until)) return;
    const u = ease.out(clamp((t - o.t0) / o.dur, 0, 1)), xf = lerp(o.x0, o.x1, u), fade = o.until ? clamp((o.until - t) / 0.6, 0, 1) : 1;
    const a = Math.min(o.x0, xf), b = Math.max(o.x0, xf);
    ctx.save();
    const g = ctx.createLinearGradient(0, -20, 0, 120);
    g.addColorStop(0, `rgba(190,240,255,${0.55 * fade})`); g.addColorStop(1, 'rgba(60,160,255,0)');
    ctx.fillStyle = g; ctx.fillRect(a, -4, b - a, 130);
    ctx.shadowColor = ICE_C; ctx.shadowBlur = 16 * (o.zoom || 1);
    const r = rng(o.seed || 12);
    for (let x = a; x < b; x += 26) { // small crystals poking up
      const hh = 10 + r() * 34, ww = 8 + r() * 10;
      ctx.fillStyle = `rgba(200,245,255,${0.75 * fade})`;
      ctx.beginPath(); ctx.moveTo(x - ww / 2, 0); ctx.lineTo(x + (r() - 0.5) * 10, -hh); ctx.lineTo(x + ww / 2, 0); ctx.fill();
    }
    ctx.restore();
  }
  function iceBlock(ctx, t, o) { // {box:[x0,y0,x1,y1], t0, t1, cracks:[t...], seed}
    if (!win(t, o.t0, o.t1)) return;
    const [x0, y0, x1, y1] = o.box, k = ease.out(clamp((t - o.t0) / 0.35, 0, 1)), top = lerp(y1, y0, k);
    ctx.save();
    const r = rng(o.seed || 21), pts = [];
    const n = 9; for (let i = 0; i <= n; i++) { const f = i / n; pts.push([lerp(x0, x1, f), top - (i % 2 ? 30 : 0) * k - r() * 20 * k]); }
    ctx.beginPath(); ctx.moveTo(x0 - 20, y1); pts.forEach((p, i) => ctx.lineTo(p[0] + (i === 0 ? -20 : i === n ? 20 : 0), p[1])); ctx.lineTo(x1 + 20, y1); ctx.closePath();
    const g = ctx.createLinearGradient(x0, top, x1, y1);
    g.addColorStop(0, 'rgba(210,245,255,0.55)'); g.addColorStop(0.5, 'rgba(90,190,255,0.35)'); g.addColorStop(1, 'rgba(40,120,220,0.6)');
    ctx.fillStyle = g; ctx.fill();
    ctx.shadowColor = ICE_C; ctx.shadowBlur = 30 * (o.zoom || 1); ctx.strokeStyle = 'rgba(235,252,255,0.95)'; ctx.lineWidth = 4; ctx.stroke();
    ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) { const xx = lerp(x0, x1, r()); ctx.beginPath(); ctx.moveTo(xx, y1); ctx.lineTo(xx + (r() - 0.5) * 120, top + 40); ctx.stroke(); }
    (o.cracks || []).forEach((tc, j) => { // glowing orange cracks: fire inside wants out
      if (t < tc) return;
      const rc = rng(100 + j), c = ease.snap(clamp((t - tc) / 0.12, 0, 1));
      const cx = lerp(x0, x1, 0.3 + rc() * 0.4), cy = lerp(top, y1, 0.25 + rc() * 0.4);
      ctx.save(); add(ctx); ctx.shadowColor = FIRE_C; ctx.shadowBlur = 20 * (o.zoom || 1);
      ctx.strokeStyle = `rgba(255,${170 + j * 20},60,0.95)`; ctx.lineWidth = 3 + j;
      for (let q = 0; q < 4 + j * 2; q++) { const a = rc() * TAU, L = (80 + rc() * 120) * c * (1 + j * 0.4);
        S.polyline(ctx, S.jagged(rc, [cx, cy], [cx + Math.cos(a) * L, cy + Math.sin(a) * L], 25, 4)); ctx.stroke(); }
      ctx.restore();
    });
    ctx.restore();
  }
  function magicCircle(ctx, t, o) { // snowflake magic circle {x, t0, t1, r, color, y, flat}
    if (!win(t, o.t0, o.t1)) return;
    const a = Math.min(1, (t - o.t0) / 0.5) * Math.min(1, (o.t1 - t) / 0.4), R = o.r * ease.out(Math.min(1, (t - o.t0) / 0.6));
    ctx.save(); add(ctx); ctx.translate(o.x, o.y || 0); if (o.flat) ctx.scale(1, 0.24); ctx.rotate(t * (o.spin || 0.6));
    ctx.shadowColor = rgba(o.color, 1); ctx.shadowBlur = 20 * (o.zoom || 1);
    ctx.strokeStyle = rgba(o.color, 0.9 * a); ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke();
    ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, R * 0.88, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, R * 0.42, 0, TAU); ctx.stroke();
    for (let i = 0; i < 6; i++) { // snowflake arms
      ctx.save(); ctx.rotate(i * TAU / 6);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(R * 0.86, 0);
      for (const f of [0.45, 0.65]) { ctx.moveTo(R * f, 0); ctx.lineTo(R * (f + 0.12), -R * 0.1); ctx.moveTo(R * f, 0); ctx.lineTo(R * (f + 0.12), R * 0.1); }
      ctx.stroke(); ctx.restore();
    }
    for (let i = 0; i < 36; i++) { ctx.save(); ctx.rotate(i * TAU / 36); ctx.fillStyle = rgba(o.color, 0.8 * a); ctx.fillRect(R * 0.9, -3, 14, 6); ctx.restore(); }
    ctx.restore();
  }

  // ---------------------------------------------------------------- beams
  function beam(ctx, t, o) { // {from:[x,y], to:[x,y], width, kind:'fire'|'ice', seed, a}
    const [x0, y0] = o.from, [x1, y1] = o.to, w = o.width || 70, a = o.a === undefined ? 1 : o.a;
    const ang = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0);
    const col = o.kind === 'fire' ? FIRE_C : ICE_C;
    ctx.save(); add(ctx); ctx.translate(x0, y0); ctx.rotate(ang);
    const wob = (k) => w * (1 + 0.12 * Math.sin(t * 40 + k) + 0.08 * noise1(t * 20 + k, o.seed || 1));
    for (const [mul, al, c] of [[2.4, 0.18, col], [1.5, 0.35, col], [1, 0.7, o.kind === 'fire' ? '#FFB040' : '#90E8FF'], [0.45, 1, '#FFFFFF']]) {
      const ww = wob(mul) * mul;
      const g = ctx.createLinearGradient(0, -ww / 2, 0, ww / 2);
      g.addColorStop(0, rgba(c, 0)); g.addColorStop(0.5, rgba(c, al * a)); g.addColorStop(1, rgba(c, 0));
      ctx.fillStyle = g; ctx.fillRect(0, -ww / 2, L, ww);
    }
    const r = rng((o.seed || 1) * 77 + Math.floor(t * 30)); // per-frame flicker detail
    if (o.kind === 'fire') {
      for (let i = 0; i < 18; i++) { const xx = r() * L, s = r() < 0.5 ? -1 : 1;
        ctx.save(); ctx.translate(xx, s * w * 0.35); ctx.rotate(s < 0 ? -Math.PI / 2 - 0.4 : Math.PI / 2 + 0.4 + Math.PI); ctx.rotate(Math.PI);
        S.fireTongue(ctx, 0, 0, w * (0.5 + r() * 0.7), w * 0.4, (r() - 0.5) * 20, 0.6 * a); ctx.restore(); }
    } else {
      for (let i = 0; i < 16; i++) { const xx = r() * L, yy = (r() - 0.5) * w * 1.4; S.iceShard(ctx, xx, yy, 16 + r() * 26, r() * 0.6 - 0.3, 0.8 * a); }
      ctx.strokeStyle = `rgba(255,255,255,${0.6 * a})`; ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) { S.polyline(ctx, S.jagged(r, [0, (r() - 0.5) * w], [L, (r() - 0.5) * w], w * 0.4, 5)); ctx.stroke(); }
    }
    ctx.restore();
    S.glowOrb(ctx, x0, y0, w * 1.4, col, a);
  }
  function clashPoint(ctx, t, o) { // where two beams meet {x, y, r, seed, t0}
    const r = o.r || 120, p = 1 + 0.15 * Math.sin(t * 50) + 0.1 * noise1(t * 25, 3);
    ctx.save(); add(ctx);
    S.glowOrb(ctx, o.x, o.y, r * 2.6 * p, '#FFB060', 0.6);
    S.glowOrb(ctx, o.x, o.y, r * 2.2 * p, '#7FDBFF', 0.45);
    S.glowOrb(ctx, o.x, o.y, r * 1.1 * p, '#FFFFFF', 1);
    const rr = rng(Math.floor(t * 30) * 13 + (o.seed || 1));
    for (let i = 0; i < 9; i++) { // energy arcs
      const a = rr() * TAU, L = r * (1.2 + rr() * 2.4);
      ctx.strokeStyle = rr() < 0.5 ? 'rgba(255,200,120,0.9)' : 'rgba(180,240,255,0.9)'; ctx.lineWidth = 2.5;
      S.polyline(ctx, S.jagged(rr, [o.x, o.y], [o.x + Math.cos(a) * L, o.y + Math.sin(a) * L], L * 0.25, 4)); ctx.stroke();
    }
    ctx.restore();
    S.emitter(ctx, t, { t0: o.t0, t1: o.t1, rate: 90, life: 0.7, seed: o.seed || 5,
      spawn: (q) => { const a = q() * TAU, v = 500 + q() * 1100, fire = q() < 0.5;
        return { x: o.x, y: o.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, g: 600, fire, s: 3 + q() * 4 }; },
      draw: (c, pp, age, u) => { c.save(); add(c); if (pp.fire) { c.fillStyle = `rgba(255,${200 - 100 * u | 0},60,${1 - u})`; c.beginPath(); c.arc(pp.x, pp.y, pp.s, 0, TAU); c.fill(); }
        else S.iceShard(c, pp.x, pp.y, pp.s * 5, age * 8, 1 - u); c.restore(); } });
  }

  // ---------------------------------------------------------------- screen-space
  function speedLines(ctx, t, o, Wd, Hd) { // {t0, t1, x, y (screen), color, n, radial|horizontal}
    if (!win(t, o.t0, o.t1)) return;
    const a = Math.min(1, (t - o.t0) / 0.06) * Math.min(1, (o.t1 - t) / 0.1);
    const r = rng(Math.floor(t * 24) * 31 + (o.seed || 1));
    ctx.save(); ctx.strokeStyle = rgba(o.color || [255, 255, 255], 0.55 * a); ctx.lineCap = 'round';
    for (let i = 0; i < (o.n || 60); i++) {
      if (o.horizontal) { const y = r() * Hd, x = r() * Wd, L = 150 + r() * 500; ctx.lineWidth = 1 + r() * 4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + L, y); ctx.stroke(); }
      else { const ang = r() * TAU, r0 = 300 + r() * 400, r1 = r0 + 400 + r() * 900;
        ctx.lineWidth = 2 + r() * 6; ctx.beginPath(); ctx.moveTo(o.x + Math.cos(ang) * r0, o.y + Math.sin(ang) * r0); ctx.lineTo(o.x + Math.cos(ang) * r1, o.y + Math.sin(ang) * r1); ctx.stroke(); }
    }
    ctx.restore();
  }

  G.FX = { sparks, shardBurst, dust, flashOrb, explosion, fireBall, steam, fireballShot, firePillar, tornado, scorch, groundCracks,
    crystalCluster, iceWall, iceSpikes, shardVolley, iceDome, frostGround, iceBlock, magicCircle, beam, clashPoint, speedLines };
})(typeof window !== 'undefined' ? window : globalThis);

/* ---- added for EP2 (time + gravity). Appended only: nothing above is changed, so EP1 renders the same. ---- */
(function (G) {
  'use strict';
  const S = G.Stickman, FX = G.FX, { rgba, rng, lerp, clamp, ease, noise1 } = S;
  const TAU = Math.PI * 2, GOLD = '#FFD700', MAG = '#FF00FF';
  const win = (t, a, b) => t >= a && t <= b;
  const ROMAN = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

  /* clock magic circle {x, y, r, t0, t1, color, flat, spin, handSpeed, zoom} */
  function clockCircle(ctx, t, o) {
    if (!win(t, o.t0, o.t1)) return;
    const a = Math.min(1, (t - o.t0) / 0.4) * Math.min(1, (o.t1 - t) / 0.4), R = o.r * ease.out(Math.min(1, (t - o.t0) / 0.5));
    const col = o.color || GOLD, age = t - o.t0;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(o.x, o.y || 0); if (o.flat) ctx.scale(1, 0.24);
    ctx.shadowColor = rgba(col, 1); ctx.shadowBlur = 22 * (o.zoom || 1);
    ctx.strokeStyle = rgba(col, 0.9 * a); ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke();
    ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, R * 0.9, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, R * 0.62, 0, TAU); ctx.stroke();
    ctx.rotate((o.spin || 0.3) * age);
    for (let i = 0; i < 60; i++) { const an = i / 60 * TAU, L = i % 5 === 0 ? R * 0.1 : R * 0.04;
      ctx.lineWidth = i % 5 === 0 ? 5 : 2; ctx.beginPath(); ctx.moveTo(Math.cos(an) * R * 0.9, Math.sin(an) * R * 0.9);
      ctx.lineTo(Math.cos(an) * (R * 0.9 - L), Math.sin(an) * (R * 0.9 - L)); ctx.stroke(); }
    ctx.fillStyle = rgba(col, 0.95 * a); ctx.font = `bold ${Math.max(10, R * 0.11) | 0}px "Inter Display", serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let i = 0; i < 12; i++) { const an = i / 12 * TAU - Math.PI / 2; ctx.save(); ctx.translate(Math.cos(an) * R * 0.74, Math.sin(an) * R * 0.74); ctx.rotate(an + Math.PI / 2); ctx.fillText(ROMAN[i], 0, 0); ctx.restore(); }
    const hs = o.handSpeed === undefined ? 1 : o.handSpeed;
    ctx.lineCap = 'round';
    for (const [len, w, sp] of [[0.42, 10, 0.4], [0.58, 6, 4.8]]) {
      const an = -Math.PI / 2 + age * sp * hs; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(an) * R * len, Math.sin(an) * R * len); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(0, 0, 12, 0, TAU); ctx.fill();
    ctx.restore();
  }

  /* rocks lifting off the ground and hovering. {x0, x1, t0, t1, n, hMin, hMax, seed, sink:[x,y], sinkAt, size} */
  function floatingDebris(ctx, t, o) {
    if (t < o.t0 || t > o.t1) return;
    const r = rng(o.seed || 3), fade = Math.min(1, (o.t1 - t) / 0.3);
    for (let i = 0; i < (o.n || 10); i++) {
      const x0 = lerp(o.x0, o.x1, r()), h = lerp(o.hMin || 120, o.hMax || 500, r()), delay = r() * 0.5, s = (o.size || 22) * (0.6 + r() * 0.8), spin = (r() - 0.5) * 2;
      const u = ease.out(clamp((t - o.t0 - delay) / 0.8, 0, 1)); if (u <= 0) continue;
      let x = x0 + Math.sin(t * 1.3 + i) * 12, y = -s - h * u + Math.sin(t * 2 + i * 1.7) * 14;
      if (o.sink && t > o.sinkAt + r() * 0.4) { const k = ease.in(clamp((t - o.sinkAt) / 1.1, 0, 1));
        const an = k * 3 + i; x = lerp(x, o.sink[0] + Math.cos(an) * 80 * (1 - k), k); y = lerp(y, o.sink[1] + Math.sin(an) * 40 * (1 - k), k); if (k >= 1) continue; }
      S.rockShape(ctx, x, y, s, t * spin + i, fade, (o.seed || 3) * 50 + i);
    }
  }
  /* rock fragments burst {t0, x, y, n, speed, seed, life} */
  function rockBurst(ctx, t, o) {
    S.burst(ctx, t, { t0: o.t0, n: o.n || 18, life: o.life || 1.1, seed: o.seed || 5,
      spawn: (r) => { const a = r() * TAU, v = (o.speed || 900) * (0.3 + r() * 0.8);
        return { x: o.x, y: o.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 250, g: 1800, drag: 1.2, s: 6 + r() * 12, rot: r() * 6, sp: (r() - 0.5) * 16 }; },
      draw: (c, p, age, u) => S.rockShape(c, p.x, p.y, p.s, p.rot + p.sp * age, 1 - u * u, 77 + (p.s | 0)) });
  }
  /* thrown rock {t0, dur, from, to, s, seed, stop, crumble} stop = time it freezes (time bubble), crumble = breaks apart */
  function rockThrow(ctx, t, o) {
    if (t < o.t0) return;
    if (o.crumble && t >= o.crumble) { const p = rockPos(o, o.crumble); rockBurst(ctx, t, { t0: o.crumble, x: p[0], y: p[1], n: 14, speed: 500, seed: o.seed }); return; }
    const u = (Math.min(t, o.stop || 1e9) - o.t0) / o.dur; if (u > 1) return;
    const p = rockPos(o, t), moving = !(o.stop && t >= o.stop);
    if (moving) { ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let k = 1; k <= 8; k++) { const q = rockPos(o, t - k * 0.02); S.glowOrb(ctx, q[0], q[1], (o.s || 40) * (1.2 - k / 9), MAG, 0.25 * (1 - k / 9)); }
      ctx.restore(); }
    S.rockShape(ctx, p[0], p[1], o.s || 40, (moving ? t : o.stop) * 7, 1, o.seed || 1);
  }
  function rockPos(o, t) { const u = clamp((Math.min(t, o.stop || 1e9) - o.t0) / o.dur, 0, 1);
    return [lerp(o.from[0], o.to[0], u), lerp(o.from[1], o.to[1], u) - Math.sin(Math.PI * u) * (o.arc || 80)]; }

  /* golden time bubble that holds something still {x, y, r, t0, t1, zoom} */
  function timeBubble(ctx, t, o) {
    if (!win(t, o.t0, o.t1 + 0.3)) return;
    if (t > o.t1) { FX.flashOrb(ctx, t, { t0: o.t1, dur: 0.3, x: o.x, y: o.y, r: o.r * 1.6, color: GOLD }); return; }
    const k = ease.snap(clamp((t - o.t0) / 0.15, 0, 1)), R = o.r * k;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(o.x, o.y, R * 0.3, o.x, o.y, R);
    g.addColorStop(0, 'rgba(255,215,0,0.05)'); g.addColorStop(0.85, 'rgba(255,200,40,0.22)'); g.addColorStop(1, 'rgba(255,240,150,0.5)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(o.x, o.y, R, 0, TAU); ctx.fill();
    ctx.restore();
    clockCircle(ctx, t, { x: o.x, y: o.y, r: R * 0.95, t0: o.t0, t1: o.t1 + 0.4, handSpeed: 0.3, spin: 0.2, zoom: o.zoom });
  }

  /* spinning golden clock-hand blade {t0, dur, from, to, seed, swallow} swallow: shrinks into the end point */
  function clockBlade(ctx, t, o) {
    const u = (t - o.t0) / o.dur; if (u < 0 || u > 1) return;
    const e = o.swallow ? ease.in(u) : u;
    const x = lerp(o.from[0], o.to[0], e), y = lerp(o.from[1], o.to[1], e) + Math.sin(u * Math.PI) * (o.arc || -60), sc = o.swallow ? 1 - Math.max(0, (u - 0.75) / 0.25) : 1;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, y); ctx.rotate(t * 22); ctx.scale(sc, sc);
    ctx.shadowColor = GOLD; ctx.shadowBlur = 25;
    ctx.fillStyle = 'rgba(255,225,90,0.95)';
    ctx.beginPath(); ctx.moveTo(-70, 0); ctx.lineTo(0, -10); ctx.lineTo(80, 0); ctx.lineTo(0, 10); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-8, -45); ctx.lineTo(6, 0); ctx.lineTo(-8, 45); ctx.lineTo(-14, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 9, 0, TAU); ctx.fill();
    ctx.restore();
    S.glowOrb(ctx, x, y, 70 * sc, GOLD, 0.5);
  }

  /* black hole {x, y, r, t0, t1, zoom} grows in 0.6 s, collapses in the last 0.25 s */
  function blackHole(ctx, t, o) {
    if (!win(t, o.t0, o.t1)) return;
    const k = ease.out(clamp((t - o.t0) / 0.6, 0, 1)) * (t > o.t1 - 0.25 ? (o.t1 - t) / 0.25 : 1), R = o.r * k;
    if (R <= 1) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(o.x, o.y, R * 0.8, o.x, o.y, R * 3.2);
    g.addColorStop(0, 'rgba(255,60,255,0.55)'); g.addColorStop(0.4, 'rgba(160,0,220,0.25)'); g.addColorStop(1, 'rgba(60,0,120,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(o.x, o.y, R * 3.2, 0, TAU); ctx.fill();
    for (const [half, al] of [[0, 0.35], [1, 0.95]]) { // accretion disk: back half dim, front half bright
      ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(-0.25); ctx.scale(1, 0.28);
      for (let j = 0; j < 4; j++) { ctx.strokeStyle = `rgba(255,${120 + 40 * j},255,${al * (1 - j * 0.2)})`; ctx.lineWidth = R * (0.22 - j * 0.04);
        const off = t * (3 + j) % TAU; ctx.beginPath(); ctx.arc(0, 0, R * (1.5 + j * 0.25), half * Math.PI + off * 0, half * Math.PI + Math.PI); ctx.stroke(); }
      ctx.restore();
      if (!half) { ctx.restore(); ctx.save(); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(o.x, o.y, R, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(255,200,255,0.9)'; ctx.lineWidth = 3; ctx.shadowColor = MAG; ctx.shadowBlur = 30 * (o.zoom || 1); ctx.stroke();
        ctx.restore(); ctx.save(); ctx.globalCompositeOperation = 'lighter'; }
    }
    ctx.restore();
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    S.emitter(ctx, t, { t0: o.t0, t1: o.t1, rate: 70, life: 0.8, seed: o.seed || 9,
      spawn: (r) => ({ a: r() * TAU, d: o.r * (2.5 + r() * 2.5), s: 2 + r() * 3 }),
      draw: (c, p, age, u) => { const d = Math.max(R, p.d * k * (1 - u)), an = p.a + u * 2.5;
        const x = o.x + Math.cos(an) * d, y = o.y + Math.sin(an) * d * 0.6;
        c.strokeStyle = `rgba(255,${120 + 100 * u | 0},255,${u})`; c.lineWidth = p.s;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(an) * 30, y + Math.sin(an) * 18); c.stroke(); } });
    ctx.restore();
  }

  /* gravity press: a column pushing straight down {x, w, t0, t1, h, zoom} */
  function gravityPress(ctx, t, o) {
    if (!win(t, o.t0, o.t1)) return;
    const a = Math.min(1, (t - o.t0) / 0.12) * Math.min(1, (o.t1 - t) / 0.2), w = o.w || 300, h = o.h || 1400;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(o.x - w / 2, 0, o.x + w / 2, 0);
    g.addColorStop(0, 'rgba(255,0,255,0)'); g.addColorStop(0.5, `rgba(255,60,255,${0.28 * a})`); g.addColorStop(1, 'rgba(255,0,255,0)');
    ctx.fillStyle = g; ctx.fillRect(o.x - w / 2, -h, w, h);
    ctx.strokeStyle = `rgba(255,150,255,${0.7 * a})`; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) { const y = -h + ((t * 1600 + i * h / 6) % h); // chevrons moving down
      ctx.beginPath(); ctx.moveTo(o.x - w * 0.32, y - 40); ctx.lineTo(o.x, y); ctx.lineTo(o.x + w * 0.32, y - 40); ctx.stroke(); }
    const r = rng(Math.floor(t * 30) + (o.seed || 1));
    ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) { const x = o.x + (r() - 0.5) * w, y = -r() * h; ctx.strokeStyle = `rgba(255,200,255,${0.5 * a})`; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 120 + r() * 160); ctx.stroke(); }
    for (let k = 0; k < 3; k++) { const ph = (t * 2 + k / 3) % 1; // ground rings pushed outward
      ctx.save(); ctx.translate(o.x, 0); ctx.scale(1, 0.2); ctx.strokeStyle = `rgba(255,100,255,${(1 - ph) * a})`; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(0, 0, w * 0.4 + ph * w, 0, TAU); ctx.stroke(); ctx.restore(); }
    ctx.restore();
  }

  /* crater: dark pit with a coloured rim {t0, x, r, until, color} */
  function crater(ctx, t, o) {
    if (t < o.t0 || (o.until && t > o.until)) return;
    const k = ease.snap(clamp((t - o.t0) / 0.15, 0, 1)), R = o.r * k;
    ctx.save(); ctx.translate(o.x, 0); ctx.scale(1, 0.2);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
    g.addColorStop(0, 'rgba(0,0,0,0.95)'); g.addColorStop(0.75, 'rgba(8,4,12,0.7)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill();
    ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = rgba(o.color || MAG, 0.25 + 0.5 * Math.exp(-(t - o.t0) * 0.6)); ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(0, 0, R * 0.8, 0, TAU); ctx.stroke();
    ctx.restore();
  }

  /* hit mark frozen in stopped time: gold starburst that hangs, then bursts at `release` {t0, release, x, y, size, seed} */
  function timeMark(ctx, t, o) {
    if (t < o.t0) return;
    const s = o.size || 90;
    if (t >= o.release) {
      FX.flashOrb(ctx, t, { t0: o.release, dur: 0.5, x: o.x, y: o.y, r: s * 3, color: GOLD });
      FX.sparks(ctx, t, { t0: o.release, x: o.x, y: o.y, n: 26, speed: 1400, color: [255, 220, 90], seed: o.seed || 1 });
      return;
    }
    const k = ease.snap(clamp((t - o.t0) / 0.08, 0, 1)), r = rng(o.seed || 1);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(o.x, o.y);
    ctx.shadowColor = GOLD; ctx.shadowBlur = 25;
    ctx.fillStyle = 'rgba(255,225,100,0.9)';
    for (let i = 0; i < 9; i++) { const an = i / 9 * TAU + r() * 0.4, L = s * k * (0.6 + r() * 0.8);
      ctx.beginPath(); ctx.moveTo(Math.cos(an - 0.12) * s * 0.15, Math.sin(an - 0.12) * s * 0.15); ctx.lineTo(Math.cos(an) * L, Math.sin(an) * L);
      ctx.lineTo(Math.cos(an + 0.12) * s * 0.15, Math.sin(an + 0.12) * s * 0.15); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, s * 0.18 * k, 0, TAU); ctx.fill();
    ctx.restore();
  }

  /* energy beam in any colour {from, to, width, color, inner, kind:'time'|'gravity', seed, a} */
  function powerBeam(ctx, t, o) {
    const [x0, y0] = o.from, [x1, y1] = o.to, w = o.width || 70, a = o.a === undefined ? 1 : o.a;
    const ang = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0), col = o.color || GOLD;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x0, y0); ctx.rotate(ang);
    const wob = (k) => w * (1 + 0.12 * Math.sin(t * 40 + k) + 0.08 * noise1(t * 20 + k, o.seed || 1));
    for (const [mul, al, c] of [[2.4, 0.18, col], [1.5, 0.35, col], [1, 0.7, o.inner || '#FFF2A0'], [0.45, 1, '#FFFFFF']]) {
      const ww = wob(mul) * mul, g = ctx.createLinearGradient(0, -ww / 2, 0, ww / 2);
      g.addColorStop(0, rgba(c, 0)); g.addColorStop(0.5, rgba(c, al * a)); g.addColorStop(1, rgba(c, 0));
      ctx.fillStyle = g; ctx.fillRect(0, -ww / 2, L, ww);
    }
    ctx.strokeStyle = rgba(col, 0.85 * a); ctx.lineWidth = 4;
    if (o.kind === 'time') { // clock rings sliding along the beam
      for (let i = 0; i < 6; i++) { const xx = ((t * 900 + i * L / 6) % Math.max(1, L));
        ctx.save(); ctx.translate(xx, 0); ctx.scale(0.3, 1); ctx.beginPath(); ctx.arc(0, 0, w * 0.95, 0, TAU); ctx.stroke(); ctx.restore(); }
    } else { // gravity: spiral twisting along the beam
      ctx.beginPath();
      for (let xx = 0; xx <= L; xx += 12) { const yy = Math.sin(xx * 0.03 - t * 25) * w * 0.7; xx ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); }
      ctx.stroke(); ctx.beginPath();
      for (let xx = 0; xx <= L; xx += 12) { const yy = -Math.sin(xx * 0.03 - t * 25) * w * 0.7; xx ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); }
      ctx.stroke();
    }
    ctx.restore();
    S.glowOrb(ctx, x0, y0, w * 1.4, col, a);
  }
  /* where two coloured beams meet {x, y, r, colors:[c1,c2], seed, t0, t1} */
  function clashPoint2(ctx, t, o) {
    const r = o.r || 120, p = 1 + 0.15 * Math.sin(t * 50) + 0.1 * noise1(t * 25, 3), [c1, c2] = o.colors;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    S.glowOrb(ctx, o.x, o.y, r * 2.6 * p, c1, 0.55); S.glowOrb(ctx, o.x, o.y, r * 2.2 * p, c2, 0.45); S.glowOrb(ctx, o.x, o.y, r * 1.1 * p, '#FFFFFF', 1);
    const rr = rng(Math.floor(t * 30) * 13 + (o.seed || 1));
    for (let i = 0; i < 9; i++) { const an = rr() * TAU, L = r * (1.2 + rr() * 2.4);
      ctx.strokeStyle = rgba(rr() < 0.5 ? c1 : c2, 0.9); ctx.lineWidth = 2.5;
      S.polyline(ctx, S.jagged(rr, [o.x, o.y], [o.x + Math.cos(an) * L, o.y + Math.sin(an) * L], L * 0.25, 4)); ctx.stroke(); }
    ctx.restore();
    S.emitter(ctx, t, { t0: o.t0, t1: o.t1, rate: 90, life: 0.7, seed: o.seed || 5,
      spawn: (q) => { const an = q() * TAU, v = 500 + q() * 1100; return { x: o.x, y: o.y, vx: Math.cos(an) * v, vy: Math.sin(an) * v * 0.7, g: 600, c: q() < 0.5 ? c1 : c2, s: 3 + q() * 4 }; },
      draw: (c, pp, age, u) => { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = rgba(pp.c, 1 - u); c.beginPath(); c.arc(pp.x, pp.y, pp.s, 0, TAU); c.fill(); c.restore(); } });
  }
  /* coloured explosion {t0, x, y, r, color, spark:[r,g,b], rocks, seed, zoom} */
  function colorBlast(ctx, t, o) {
    if (t < o.t0 || t > o.t0 + 2.5) return;
    const r = o.r || 200;
    FX.flashOrb(ctx, t, { t0: o.t0, dur: 0.55, x: o.x, y: o.y, r: r * 1.6, color: o.color });
    S.shockwave(ctx, t, { t0: o.t0, dur: 0.5, x: o.x, y: o.y, r: r * 2.2, color: o.color, width: 30, zoom: o.zoom });
    FX.sparks(ctx, t, { t0: o.t0, x: o.x, y: o.y, n: 50, speed: r * 6, color: o.spark || S.hexRgb(o.color), seed: o.seed });
    if (o.rocks) rockBurst(ctx, t, { t0: o.t0, x: o.x, y: o.y, n: o.rocks, speed: r * 5, seed: (o.seed || 1) + 3 });
  }

  /* screen-space: remove colour from what is already drawn (time stop). a 0..1 */
  function desaturate(ctx, a, Wd, Hd) {
    if (a <= 0) return;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = `rgba(128,128,128,${a})`; ctx.fillRect(0, 0, Wd, Hd);
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgba(${255 - 60 * a | 0},${255 - 55 * a | 0},${255 - 40 * a | 0},1)`; ctx.fillRect(0, 0, Wd, Hd);
    ctx.restore();
  }

  Object.assign(FX, { clockCircle, floatingDebris, rockBurst, rockThrow, rockPos, timeBubble, clockBlade, blackHole, gravityPress, crater,
    timeMark, powerBeam, clashPoint2, colorBlast, desaturate });
})(typeof window !== 'undefined' ? window : globalThis);
