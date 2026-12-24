/* FLAT STYLE — effects. Small and short: a contact lives 2-7 drawings, then the picture is calm again.
 *
 *   s.fx(d, 'spark', { at, pow, dir })          a blow that was blocked: yellow-white star, a few splinters
 *   s.fx(d, 'thud',  { at, pow, dir, col })     a blow that landed: grey swirl, pale disc, lines in the colour of the attacker, broken ring, dark splinters
 *   s.fx(d, 'ring',  { at, r, flat, col })      thin ring (flat: lying on the floor)
 *   s.fx(d, 'dust',  { at: [x, 0], pow, dir })  white puffs along the floor                     steps, slides and landings make their own dust
 *   s.fx(d, 'flecks',{ at, dir, pow })          dark flecks where somebody shot away from
 *   s.fx(d, 'shaft', { dir, pow })              wide pale bands of light across the picture (heavy blows only)
 *   s.fx(d, 'smoke', { at, pow })               faint clouds behind a heavy blow
 *   s.fx(d, 'flame', { at: 'BLUE.hR', n, pow, col, col2 })   power on a hand, follows it for n drawings
 *   s.fx(d, 'neg',   {})                        one negative drawing (the heaviest blow only)
 *   s.fx(d, 'crack', { at, r })                 cracks that stay
 * dir: degrees, 0 = to the right, -90 = up. */
(function (G) {
  'use strict';
  const Q = G.Flat, { W, H, TAU, RAD, B, clamp, lerp, h, hs, noise1, pw, setCam } = Q;
  const dirv = (a, l) => [Math.cos(a * RAD) * l, Math.sin(a * RAD) * l];
  const ray = (c, x, y, a, r0, r1, w) => { const [ux, uy] = dirv(a, 1); c.moveTo(x + ux * r0 - uy * w, y + uy * r0 + ux * w); c.lineTo(x + ux * r1, y + uy * r1); c.lineTo(x + ux * r0 + uy * w, y + uy * r0 - ux * w); c.closePath(); };
  const dash = (c, x, y, a, l, w) => { const [ux, uy] = dirv(a, l / 2); c.moveTo(x - ux, y - uy); c.lineTo(x - uy / l * w * 2, y + ux / l * w * 2); c.lineTo(x + ux, y + uy); c.lineTo(x + uy / l * w * 2, y - ux / l * w * 2); c.closePath(); };
  const glow = (c, x, y, r, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.45, `rgba(${col},${a * 0.38})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const T = {};

  T.spark = { n: 7, over(c, e, a) {
    const [x, y] = e.p, k = e.pow || 1, sd = e.r * 1.7 + (e.i || 0), dr = e.dir === undefined ? -90 : e.dir;
    if (a < 3) { const g = [0.72, 1, 0.8][a]; glow(c, x, y, 150 * k * g, '236,255,70', [0.75, 0.62, 0.34][a]); c.beginPath(); const n = 11; for (let i = 0; i < n; i++) { const an = i / n * 360 + 24 * hs(i, sd), l = (0.55 + 0.75 * h(i, sd + 1)) * 92 * k * g; ray(c, x, y, an, a === 2 ? 26 * k : 0, l, (a === 2 ? 3 : 6.5) * k); } for (const s of [0, 180]) ray(c, x, y, dr + 90 + s + 8 * hs(3, sd), 0, 128 * k * g, 5 * k); c.fillStyle = a === 2 ? '#fdffc4' : '#ffffff'; c.fill(); if (a < 2) { c.beginPath(); c.arc(x, y, 23 * k * g, 0, TAU); c.fillStyle = '#ffffff'; c.fill(); } }
    if (a > 0) { c.beginPath(); for (let i = 0; i < 9; i++) { const an = dr + 95 * hs(i, sd + 5), v = (60 + 120 * h(i, sd + 6)) * k, r = v * pw(a / 7, 2) * 1.5 + 28 * k, p = dirv(an, r); dash(c, x + p[0], y + p[1] + a * a * 1.5, an, (26 - a * 2.6) * (0.6 + h(i, sd + 7)) * k, 1.7 * k * (1 - a / 8)); } c.fillStyle = a < 4 ? '#f6ff8a' : '#fbffd9'; c.fill(); }
  } };

  T.thud = { n: 9, under(c, e, a) {
    const [x, y] = e.p, k = e.pow || 1; if (a > 4) return; const r = [150, 235, 300, 345, 375][a] * k, al = [0.3, 0.24, 0.15, 0.08, 0.03][a], g = c.createRadialGradient(x, y, r * 0.2, x, y, r); g.addColorStop(0, `rgba(240,243,250,${al * 0.7})`); g.addColorStop(0.7, `rgba(240,243,250,${al * 0.9})`); g.addColorStop(0.9, `rgba(250,252,255,${al})`); g.addColorStop(1, 'rgba(250,252,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }, over(c, e, a) {
    const [x, y] = e.p, k = e.pow || 1, sd = e.r * 2.3 + (e.i || 0), dr = e.dir || 0, col = e.col || '#c9ccd6';
    if (a < 3) { // swirl: three arms, dark with a light edge
      const r = [62, 98, 112][a] * k, al = [0.95, 0.8, 0.4][a], sg = Math.cos(dr * RAD) < 0 ? -1 : 1; for (const [w, cl] of [[22, `rgba(226,230,240,${al})`], [12, `rgba(44,46,54,${al})`]]) { c.lineWidth = w * k * [1, 0.8, 0.45][a]; c.lineCap = 'round'; c.strokeStyle = cl; for (let j = 0; j < 3; j++) { c.beginPath(); for (let i = 0; i <= 12; i++) { const u = i / 12, an = j * 120 + dr + sg * (a * 46 + 185 * u), p = dirv(an, r * (0.12 + 0.88 * u)); c[i ? 'lineTo' : 'moveTo'](x + p[0], y + p[1]); } c.stroke(); } }
      glow(c, x, y, 58 * k, '255,255,255', [0.95, 0.5, 0.14][a]);
      c.beginPath(); for (let i = 0; i < 6; i++) { const an = dr + 30 * hs(i, sd), r0 = [6, 46, 110][a] * k, r1 = [150, 250, 285][a] * k * (0.55 + 0.45 * h(i, sd + 1)); if (r1 > r0) ray(c, x, y, an, r0, r1, [6, 4, 2][a] * k); } c.fillStyle = col; c.fill(); }
    if (a > 1) { const u = (a - 2) / 6, r = lerp(112, 196, pw(u, 2)) * k; c.lineWidth = 5.5 * k * (1 - u); c.lineCap = 'butt'; c.strokeStyle = `rgba(232,236,245,${0.75 * (1 - u)})`; for (let i = 0; i < 7; i++) { const s = i / 7 * TAU + a * 0.05 + hs(i, sd + 3) * 0.2, l = 0.24 + 0.5 * h(i, sd + 4); c.beginPath(); c.arc(x, y, r * (1 + 0.05 * hs(i, sd + 5)), s, s + l); c.stroke(); } }
    if (a > 0) { c.beginPath(); for (let i = 0; i < 8; i++) { const an = dr + 75 * hs(i, sd + 8), v = (12 + 20 * h(i, sd + 9)) * k, p = dirv(an, v * a * (1 - a * 0.035) + 30 * k); dash(c, x + p[0], y + p[1] + 1.1 * a * a, an + a * 47 * hs(i, sd + 2), (10 + 12 * h(i, sd + 10)) * k, 2.2 * k); } c.fillStyle = `rgba(40,42,50,${0.9 * (1 - a / 9)})`; c.fill(); }
  } };

  T.ring = { n: 8, draw(c, e, a) { const [x, y] = e.p, u = pw((a + 0.6) / 8, 2.2), r = (e.r1 || 330) * (e.pow || 1) * u; c.save(); c.translate(x, y); if (e.flat) c.scale(1, 0.16); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.restore(); c.lineWidth = 9 * (1 - a / 8) + 1; c.strokeStyle = e.col || `rgba(244,247,255,${0.85 * (1 - a / 8)})`; c.globalAlpha = 1 - a / 9; c.stroke(); c.globalAlpha = 1; } };
  T.ring.over = (c, e, a) => { if (!e.back) T.ring.draw(c, e, a); }; T.ring.under = (c, e, a) => { if (e.back) T.ring.draw(c, e, a); };

  const puff = (c, x, y, r, al) => { if (al <= 0.01) return; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = `rgba(240,242,248,${al})`; c.fill(); };
  T.dust = { n: 16, over(c, e, a) { const k = e.pow || 1, n = Math.round(9 * Math.sqrt(k)) + 3, sd = e.r + (e.i || 0) * 3, dr = e.dir; for (let i = 0; i < n; i++) { const u = a / 16, sg = dr === undefined ? (i % 2 ? 1 : -1) : dr, v = (30 + 190 * h(i, sd)) * k * sg, x = e.p[0] + v * pw(u, 2.4) + 22 * hs(i, sd + 1), r = (14 + 26 * h(i, sd + 2)) * Math.sqrt(k) * (0.55 + 0.9 * pw(u, 2)); puff(c, x, -r * 0.55 - 34 * k * u * h(i, sd + 3), r, 0.42 * (1 - u) * (1 - u)); } } };
  T.smoke = { n: 14, under(c, e, a) { const k = e.pow || 1, sd = e.r, u = a / 14; for (let i = 0; i < 12; i++) { const an = i / 12 * 360 + 22 * hs(i, sd), r = lerp(250, 560, pw(u, 2.2)) * k * (0.8 + 0.4 * h(i, sd + 1)), p = dirv(an, r), y = Math.min(-30, e.p[1] + p[1]); glow(c, e.p[0] + p[0] * 1.2, y, (150 + 130 * h(i, sd + 2)) * k * (0.6 + 0.6 * u), '226,230,240', 0.2 * (1 - u)); } } };
  T.flecks = { n: 5, over(c, e, a) { const k = e.pow || 1, sd = e.r, dr = e.dir || 0; c.beginPath(); for (let i = 0; i < 12; i++) { const y = e.p[1] + 150 * hs(i, sd) * k, x = e.p[0] + (a * 46 + 120 * hs(i, sd + 1)) * Math.cos(dr * RAD) * k; dash(c, x, Math.min(-8, y), dr, (90 + 90 * h(i, sd + 2)) * (1 - a / 6) * k, 3.4 * (1 - a / 5)); } c.fillStyle = e.col || 'rgba(24,25,31,0.85)'; c.fill(); } };
  T.flame = { follow: 1, over(c, e, a, D) { // sits on the fist, the tongues lean away from the movement
    const n = e.n || 24, j = e.at.split('.'), F = D.sc.actors[j[0]].F, k = (e.pow || 1) * clamp((a + 1) / 5, 0, 1) * clamp((n - a) / 4, 0, 1), col = e.col || '64,150,255', p = F[D.d][j[1]], o = F[Math.max(0, D.d - 1)][j[1]]; if (k <= 0.02) return;
    const wx = -(p[0] - o[0]) * 0.9, wy = -(p[1] - o[1]) * 0.9 - 46, long = 1 + clamp((Math.hypot(wx, wy) - 46) / 150, 0, 1.5), dr = Math.atan2(wy, wx); glow(c, p[0], p[1], 176 * k, col, 0.62);
    for (const [q, w, cl] of [[1, 1, `rgba(${col},0.92)`], [0.7, 0.74, e.col2 || '#8fd0ff'], [0.4, 0.5, '#ffffff']]) { c.fillStyle = cl;
      for (let i = 0; i < 7; i++) { const s = D.d * 11 + i, v = i / 6 - 0.5, an = dr + v * 1.7 + 0.24 * hs(s, 1), l = (74 + 84 * h(s, 2)) * (1 - Math.abs(v)) * k * q * long, r = 21 * k * w, bx = p[0] - Math.sin(dr) * v * 46 * k * w, by = p[1] + Math.cos(dr) * v * 46 * k * w, ux = Math.cos(an), uy = Math.sin(an), b = hs(s, 4) * 20 * k * q; c.beginPath(); c.moveTo(bx - uy * r, by + ux * r); c.quadraticCurveTo(bx + ux * l * 0.5 - uy * (r * 0.8 + b), by + uy * l * 0.5 + ux * (r * 0.8 + b), bx + ux * l, by + uy * l); c.quadraticCurveTo(bx + ux * l * 0.5 + uy * (r * 0.8 - b), by + uy * l * 0.5 - ux * (r * 0.8 - b), bx + uy * r, by - ux * r); c.closePath(); c.fill(); }
      c.beginPath(); c.arc(p[0], p[1], 31 * k * w, 0, TAU); c.fill(); }
    c.fillStyle = e.col2 || '#8fd0ff'; for (let i = 0; i < 5; i++) { const u = ((D.d + i * 3) % 10) / 10, s = Math.floor((D.d + i * 3) / 10) * 5 + i, f = F[Math.max(0, D.d - Math.round(u * 6))][j[1]], r = 7 * k * (1 - u); c.beginPath(); c.arc(f[0] + 60 * hs(s, 7) * k, f[1] - 150 * u * k - 20, r, 0, TAU); c.fill(); }
  } };
  T.crack = { n: 1e9, under(c, e, a) { const [x, y] = e.p, r = (e.r1 || 130) * clamp((a + 1) / 2, 0, 1), sd = e.r; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = 'rgba(28,30,38,0.75)'; for (let i = 0; i < 7; i++) { let an = i / 7 * 360 + 25 * hs(i, sd), px = x, py = y; c.beginPath(); c.moveTo(px, py); for (let j = 0; j < 4; j++) { an += 34 * hs(i, j + sd); const p = dirv(an, r / 4 * (0.6 + 0.8 * h(i, j + sd + 9))); px += p[0]; py += p[1] * (e.flat ? 0.18 : 1); c.lineTo(px, py); } c.lineWidth = 3.4 - i * 0.2; c.stroke(); } } };
  T.shaft = { n: 4, screen(c, e, a, D) { const m = D.cam, p = e.p ? Q.toScreen(m, e.p[0], e.p[1]) : [W / 2, H / 2], dr = e.dir === undefined ? -52 : e.dir, al = [0.18, 0.3, 0.24, 0.1][a], w = [60, 210, 330, 420][a] * (e.pow || 1); c.save(); c.translate(p[0], p[1]); c.rotate(dr * RAD); for (const [o, q, s] of [[0, w, 1], [w * 1.5, w * 0.42, 0.7], [-w * 1.15, w * 0.2, 0.55]]) { const g = c.createLinearGradient(0, o - q / 2, 0, o + q / 2); g.addColorStop(0, 'rgba(236,240,250,0)'); g.addColorStop(0.08, `rgba(236,240,250,${al * s})`); g.addColorStop(0.92, `rgba(236,240,250,${al * s * 0.8})`); g.addColorStop(1, 'rgba(236,240,250,0)'); c.fillStyle = g; c.fillRect(-2400, o - q / 2, 4800, q); } c.restore(); } };
  T.neg = { n: 2, screen(c, e, a) { if (a === 0) { c.save(); c.globalCompositeOperation = 'difference'; c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'multiply'; c.fillStyle = e.col || '#ff5a5a'; c.fillRect(0, 0, W, H); c.restore(); } } };
  for (const k of ['shake', 'sound']) T[k] = { n: 0 };
  Q.FXT = T;

  // ---------------------------------------------------------------- feet: dust and step sounds come from the movement itself
  Q.fxPrep = (sc) => {
    sc.puffs = []; sc.auto = []; const n = sc.len;
    for (const id in sc.actors) { const A = sc.actors[id], F = A.F, s = A.s; let sl = 0, ev = null; for (let d = 1; d < n; d++) { const t = sc.warp[d]; if (t < A.show[0] || t >= A.show[1] || sc.warp[d] - sc.warp[d - 1] < 0.5) continue; let drag = 0;
        for (const q of ['aR', 'aL']) { const a = F[d][q], b = F[d - 1][q], g = a[1] > -B.AH * s - 9, was = b[1] > -B.AH * s - 9, v = a[0] - b[0]; if (g && was && Math.abs(v) > 20) { drag = Math.max(drag, Math.abs(v)); for (let i = 0; i < 2; i++) sc.puffs.push({ r: d, x: a[0] - v * h(i, d), v: v * 0.22, s: clamp(Math.abs(v) / 46, 0.5, 1.5), k: d * 7 + i }); } if (g && !was) { const fall = a[1] - b[1]; if (fall > 9) { sc.auto.push({ d, type: 'step', p: clamp(fall / 60, 0.25, 1), id, x: a[0] }); if (fall > 26) for (let i = 0; i < 5; i++) sc.puffs.push({ r: d, x: a[0] + 34 * hs(i, d), v: 15 * hs(i, d + 4), s: Math.min(0.9, 0.4 + fall / 260), k: d * 5 + i }); } } }
        if (drag > 24) { if (sl === 0) sc.auto.push((ev = { d, type: 'slide', p: 0, n: 0, id, x: F[d].C[0] })); ev.n = d - ev.d + 1; ev.p = Math.max(ev.p, clamp(drag / 80, 0.3, 1.2)); sl = 4; } else if (sl > 0) sl--; } }
  };
  const puffs = (D) => { const { c, d, sc } = D; for (const p of sc.puffs) { const a = d - p.r; if (a < 0 || a > 13) continue; const u = a / 13, r = (13 + 17 * h(p.k, 1)) * p.s * (0.6 + 1.1 * pw(u, 2)); puff(c, p.x + p.v * 5 * pw(u, 2) + 10 * hs(p.k, 2), -r * 0.6 - 30 * u * h(p.k, 3), r, 0.4 * (1 - u) * (1 - u)); } };
  const run = (D, part) => { const { c, d, sc } = D; sc.events.forEach((e, i) => { const t = T[e.type]; if (!t || !t[part]) return; const a = d - e.r; if (a < 0 || a >= (e.n || t.n)) return; e.i = i; c.save(); let K = D; if (e.q && part !== 'screen') { K = Object.assign({}, D, { cam: Q.deep(D.cam, e.q), base: D.cam, q: e.q }); setCam(c, K.cam); } t[part](c, e, a, K); c.restore(); }); };
  Q.fx = {
    under(D) { if (!D.sc.puffs) Q.fxPrep(D.sc); setCam(D.c, D.cam); run(D, 'under'); },
    over(D) { puffs(D); run(D, 'over'); },
    screen(D) { D.c.setTransform(1, 0, 0, 1, 0, 0); run(D, 'screen'); },
  };
})(typeof window !== 'undefined' ? window : globalThis);
