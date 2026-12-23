/* STICKMAN ANIME BATTLE SERIES — big skills (EP.3 onwards). Load after action.js. Made to fill the whole 16:9 picture.
 *
 *   X.ult.column(D, x, w, id, { style: 'bolt' | 'fire', k, seed })   pillar from the sky: white core, colour, dark edge; new shape every 2 frames
 *   X.ult.inside(D, [IDs])                                           black silhouettes of whoever is caught in it (call right after column)
 *   X.ult.strike(D, x, age, w, id, seed)                             one huge lightning strike with its ground burst
 *   X.ult.fist(D, x, y, deg, size, id)                               colossal burning fist, knuckles towards deg
 *   X.ult.claws(D, x, y, deg, L, k)                                  the villain's RIFT CLAW across the whole screen
 *   X.ult.blitz(D, x, y, deg, age, { L, w })                         one pass of a body too fast to see, then a thin cut that stays
 *   X.ult.tear(D, deg, n, amp)                                       the picture itself is cut into strips (screen space, use in over)
 *   X.ult.blast(D, x, y, age, r, id, seed)                           explosion: light → fire → long shards that rise and fall → smoke
 *   X.ult.bank(D, x, w, h, t, k, cols)                               rolling bank of smoke or dust
 *   X.ult.wave(D, x, age, R, id, { dust })                           flat shock wave with dust running along the ground both ways
 */
(function (G) {
  'use strict';
  const X = G.Series, F = X.fx, P = X.pw, { clamp, lerp, noise1, rgba, mixc, h, hs, pr, E, TAU, W, H } = X, U = (X.ult = {}), DEG = 180 / Math.PI;
  const tone = (k) => (k.color === '#FFFFFF' ? rgba(k.halo, 1) : k.color);
  const pale = (k, u = 0.6) => k.hot && !k.dark ? k.hot : rgba(mixc(k.halo, '#ffffff', u), 1);

  // ---------------------------------------------------------------- pillar of power
  U.column = (D, x, w, id, o = {}) => {
    const kk = o.k === undefined ? 1 : o.k; if (kk <= 0.01) return; const c = D.c, k = F.col(id), fr = Math.floor(D.t * 24) + (o.seed || 0), bolt = o.style === 'bolt', top = -3600, bot = 30, n = bolt ? 34 : 30, ww = w * kk;
    const side = (q, sg, jag) => { const S = []; for (let i = 0; i <= n; i++) { const u = i / n, y = lerp(bot, top, u), base = 1 + 0.55 * Math.exp((y - bot) / 190), j = bolt ? hs(fr * 3 + (sg > 0 ? 7 : 0), i) * jag : (noise1(y * 0.0042 + D.t * 13, sg * 5 + 3) * 0.7 + noise1(y * 0.013 + D.t * 21, sg * 9 + 4) * 0.45) * jag; S.push([x + sg * ww * 0.5 * q * (base + j) + (bolt ? hs(fr, i + 90) * ww * 0.05 : noise1(y * 0.002 + D.t * 6, 8) * ww * 0.08), y]); } return S; };
    const sh = (q, jag) => { F.poly(c, side(q, -1, jag).concat(side(q, 1, jag).reverse())); };
    if (D.G) { sh(1.7, 0.1); c.fillStyle = rgba(k.halo, 0.95); c.fill(); return; }
    if (!bolt) for (let i = 0; i < 26; i++) { const y = lerp(0, -2600, ((h(i, 1) + D.t * (0.9 + h(i, 2))) % 1)), sg = i % 2 ? 1 : -1; F.flame(D, x + sg * ww * (0.44 + 0.1 * h(i, 3)), y, ww * (0.5 + 0.5 * h(i, 4)), ww * 0.3, id, i, { ang: sg * (0.35 + 0.4 * h(i, 5)) }); }
    sh(1.12, 0.3); c.fillStyle = k.edge; c.fill(); sh(1, 0.27); c.fillStyle = tone(k); c.fill(); sh(0.74, 0.24); c.fillStyle = pale(k); c.fill(); sh(0.48, 0.2); c.fillStyle = k.dark ? '#0a0002' : '#ffffff'; c.fill();
    if (bolt) for (let i = 0; i < 7; i++) { const y = -2500 * h(fr, i + 5), sg = h(fr, i) > 0.5 ? 1 : -1, l = ww * (0.7 + 1.3 * h(fr, i + 9)); F.bolt(D, x + sg * ww * 0.4, y, x + sg * (ww * 0.4 + l), y + hs(fr, i + 12) * 500 + 120, 15, id, { seed: i, n: 6, jit: 0.2, br: 0 }); }
    for (let i = 0; i < 4; i++) { const u = (D.t * 2.6 + i / 4) % 1; F.ring(D, x, 16, ww * (0.55 + 1.5 * u), 26 * (1 - u) + 4, i % 2 ? k.edge : tone(k), 1 - u, 0.13); }
  };
  U.inside = (D, ids, color = '#0b0308') => { if (!D.G) X.paste(D.c, X.mask(D, ids, color, { behind: true })); };

  // ---------------------------------------------------------------- one strike from the sky
  U.strike = (D, x, age, w, id, seed = 1) => {
    if (age < 0 || age > 0.9) return; const c = D.c, k = F.col(id);
    if (age < 0.3) { const g = age < 0.17 ? 1 : 1 - (age - 0.17) / 0.13, x0 = x + hs(seed, 3) * 420, fr = Math.floor(D.t * 24) + seed * 7, n = 11, T = []; for (let i = 0; i <= n; i++) { const u = i / n; T.push([lerp(x0, x, u) + (i && i < n ? hs(fr, i) * 170 : 0), lerp(-3000, 14, u)]); }
      const ln = (q, cl) => { const A = [], C = []; T.forEach((p, i) => { const e = w * q * g * (0.62 + 0.5 * h(fr, i + 30)) * (i === n ? 1.5 : 1) / 2; A.push([p[0] - e, p[1]]); C.push([p[0] + e, p[1]]); }); F.poly(c, A.concat(C.reverse())); c.fillStyle = cl; c.fill(); };
      if (D.G) { ln(3.2, rgba(k.halo, 0.95)); } else { for (let i = 2; i < n; i += 2) { const sg = hs(fr, i + 50) > 0 ? 1 : -1; F.bolt(D, T[i][0], T[i][1], T[i][0] + sg * (260 + 420 * h(fr, i + 60)), T[i][1] + 260 + 260 * h(fr, i + 70), w * 0.13, id, { seed: i + seed, n: 6, jit: 0.2, br: 0 }); } ln(1.5, k.edge); ln(1.06, tone(k)); ln(0.7, pale(k)); ln(0.42, '#fff'); } }
    F.burst(D, x, -10, -90, age, w * 1.5, id, seed); U.wave(D, x, age, w * 6, id); F.debris(D, x, 0, age, 14, 1700, seed + 4, { edge: k.edge, fill: D.pal.rock || '#8f96a6', size: 1.2 });
    if (!D.G) F.crack(c, x, 16, w * 2.6, seed + 11, E.out(Math.min(1, age / 0.1)), 15 * (1 - age / 0.9) + 3, tone(k)); };
  U.wave = (D, x, age, R, id, o = {}) => { const L = 0.6; if (age < 0 || age > L) return; const k = F.col(id), u = age / L, r = R * E.out5(u); F.ring(D, x, 14, r, 40 * (1 - u) + 4, tone(k), 1 - u, 0.12); if (D.G) return; F.ring(D, x, 14, r * 0.9, 16 * (1 - u) + 2, '#ffffff', 1 - u, 0.12); if (o.dust === false) return; const L2 = []; for (const sg of [-1, 1]) for (let i = 0; i < 12; i++) { const d = r * (0.5 + 0.52 * h(i, sg + 3)), q = Math.min(74, R * 0.09) * (0.45 + 0.8 * h(i, sg + 8)) * Math.pow(1 - u, 0.6); L2.push([x + sg * d, 6 - q * 0.6 - q * u, q]); } F.cloud(D.c, L2, [[1.1, D.pal.skid ? D.pal.skid[0] : D.dim > 0.4 ? rgba(mixc(k.edge, '#000000', 0.4), 1) : '#9aa1b1', 0, 0], [1, D.pal.skid ? D.pal.skid[1] : D.dim > 0.4 ? rgba(mixc(k.halo, '#30323c', 0.72), 1) : '#e9ecf2', 0, 0]], 0.95 * (1 - u * u)); };

  // ---------------------------------------------------------------- colossal burning fist
  U.fist = (D, x, y, deg, s, id = 'ORANGE', o = {}) => {
    if (s < 8) return; const c = D.c, k = F.col(id), a = deg / DEG, up = Math.cos(a) < 0 ? -1 : 1; if (D.G) { const r = s * 2.7, g = c.createRadialGradient(x, y, s * 0.5, x, y, r); g.addColorStop(0, rgba(k.halo, 0.95)); g.addColorStop(0.35, rgba(k.halo, 0.6)); g.addColorStop(1, rgba(k.halo, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); return; }
    c.save(); c.translate(x, y); c.rotate(a); c.scale(1, up);
    const T = D.t, tail = o.tail === undefined ? 1 : o.tail; for (let i = 0; i < 22; i++) { const v = hs(i, 1), fx = -s * (0.35 + 0.9 * h(i, 2)), fy = v * s * 0.95, l = s * (1.3 + 2.1 * h(i, 3)) * (1 - 0.35 * Math.abs(v)) * tail * (0.85 + 0.25 * noise1(T * 9, i)); F.flame(D, fx, fy, l, s * (0.55 + 0.4 * h(i, 4)), id, i, { ang: -Math.PI / 2 + v * 0.3, speed: 1.6 }); }
    const FN = [0.94, 1.04, 1.01, 0.88], box = (x0, y0, w, hh, r, g) => { c.beginPath(); c.roundRect(x0 * s - g, y0 * s - g, w * s + 2 * g, hh * s + 2 * g, r * s + g); }, bar = (x0, y0, x1, y1, w) => { c.beginPath(); c.moveTo(x0 * s, y0 * s); c.lineTo(x1 * s, y1 * s); c.lineCap = 'round'; c.lineWidth = w; c.stroke(); };
    const all = (g, cl) => { c.fillStyle = c.strokeStyle = cl; box(-1.35, -0.56, 1.0, 1.12, 0.2, g); c.fill(); box(-0.82, -0.86, 1.32, 1.7, 0.36, g); c.fill(); for (let i = 0; i < 4; i++) { box(0.2, -0.93 + i * 0.45, FN[i] - 0.2, 0.46, 0.2, g); c.fill(); } }, hot = pale(k);
    all(s * 0.09, k.edge); all(0, tone(k)); c.fillStyle = hot; box(-0.7, -0.76, 0.84, 0.86, 0.3, 0); c.fill(); for (let i = 0; i < 4; i++) { box(FN[i] - 0.4, -0.87 + i * 0.45, 0.33, 0.28, 0.13, 0); c.fill(); } c.fillStyle = k.dark ? '#ff9aa6' : '#fff'; for (let i = 0; i < 4; i++) { box(FN[i] - 0.22, -0.84 + i * 0.45, 0.13, 0.18, 0.06, 0); c.fill(); }
    c.strokeStyle = k.edge; for (let i = 1; i < 4; i++) bar(0.36, -0.935 + i * 0.45, FN[i] - 0.1, -0.935 + i * 0.45, s * 0.06); c.lineWidth = s * 0.06; c.beginPath(); for (let i = 0; i < 4; i++) { const y0 = (-0.9 + i * 0.45) * s; c.moveTo(s * 0.34, y0 + s * 0.03); c.quadraticCurveTo(s * 0.12, y0 + s * 0.22, s * 0.34, y0 + s * 0.42); } c.stroke();
    bar(-0.4, 0.72, 0.5, 0.36, s * 0.6); c.strokeStyle = tone(k); bar(-0.4, 0.72, 0.5, 0.36, s * 0.43); c.strokeStyle = hot; bar(-0.32, 0.64, 0.5, 0.31, s * 0.18); c.strokeStyle = k.dark ? '#ff9aa6' : '#fff'; bar(0.4, 0.31, 0.52, 0.265, s * 0.09);
    c.lineJoin = 'miter'; for (let i = 0; i < 4; i++) { c.beginPath(); let px = (-0.95 + 0.26 * i) * s, py = (-0.55 + 0.3 * h(i, 21)) * s; c.moveTo(px, py); for (let j = 1; j < 5; j++) { px += s * 0.09 * hs(i, j + 30); py += s * 0.17; c.lineTo(px + (j % 2 ? 1 : -1) * s * 0.06, py); } c.lineWidth = s * 0.06; c.strokeStyle = tone(k); c.stroke(); c.lineWidth = s * 0.028; c.strokeStyle = '#fff'; c.stroke(); }
    for (let i = 0; i < 12; i++) { const u = (T * (1.8 + h(i, 6)) + h(i, 7)) % 1; F.flame(D, lerp(s * 0.9, -s * 1.2, u), (i % 2 ? -0.95 : 0.98) * s, s * 0.62 * Math.sin(Math.PI * u), s * 0.34, id, i + 40, { ang: (i % 2 ? -0.9 : -2.24) }); } c.restore(); };

  // ---------------------------------------------------------------- RIFT CLAW, screen size
  U.claws = (D, x, y, deg, L, k) => { P.clawSlash(D, x, y, L, deg / DEG, k, { w: 1.15 }); if (!D.G && k > 0 && k < 0.9) { const c = D.c, a = deg / DEG; for (let i = 0; i < 26; i++) { const u = h(i, 1), age = k - u * 0.3; if (age < 0) continue; const px = x + Math.cos(a) * (u - 0.5) * L * 0.9 - Math.sin(a) * hs(i, 2) * L * 0.2, py = y + Math.sin(a) * (u - 0.5) * L * 0.9 + Math.cos(a) * hs(i, 2) * L * 0.2; X.shard(c, px + hs(i, 3) * 500 * age, py + hs(i, 4) * 420 * age + 700 * age * age, (26 + 50 * h(i, 5)) * (1 - age * 0.7), i, D.t * 4 * hs(i, 6)); } } };
  U.blitz = (D, x, y, deg, age, o = {}) => { if (age < -0.02 || age > 0.32) return; const c = D.c, L = o.L || 2800, w = o.w || 170, a = deg / DEG;
    if (age < 0.075) { const u = (age + 0.02) / 0.095, hd = lerp(0.05, 1.15, E.out(u)) - 0.5, tl = lerp(-0.3, 0.8, u) - 0.5, md = lerp(tl, hd, 0.72); c.save(); c.translate(x, y); c.rotate(a); const sh = (g) => F.poly(c, [[tl * L - g * 4, 0], [md * L, -w / 2 - g], [hd * L - w * 0.3, -w * 0.32 - g], [hd * L + g, 0], [hd * L - w * 0.3, w * 0.32 + g], [md * L, w / 2 + g]]); if (D.G) { sh(56); c.fillStyle = 'rgba(224,16,46,0.95)'; c.fill(); } else { sh(11); c.fillStyle = '#E0102E'; c.fill(); sh(0); c.fillStyle = '#080002'; c.fill(); c.fillStyle = '#ff2a48'; for (const q of [-1, 1]) { F.poly(c, [[hd * L - w * 0.5, q * w * 0.05], [hd * L - w * 0.95, q * w * 0.2], [hd * L - w * 0.62, q * w * 0.24]]); c.fill(); } } c.restore(); }
    F.cut(D, x, y, deg, L * 0.86, w * 0.17, age - 0.02, 'VILLAIN', 0.28); };
  // bank of smoke or dust that rolls and rises: flat light puffs without an outline. cols = [shade, body, light]
  U.bank = (D, x, w, hh, t, k = 1, cols = ['#8e94a5', '#b3b8c6', '#d0d4de']) => { if (D.G || k <= 0.01) return; const L = []; for (let i = 0; i < 46; i++) { const u = (h(i, 1) + t * (0.12 + 0.1 * h(i, 2))) % 1, r = hh * (0.13 + 0.17 * h(i, 3)) * Math.sin(Math.PI * Math.pow(u, 0.62)) * k; L.push([x + hs(i, 4) * w * 0.5 * (1 - 0.45 * u) + noise1(t * 1.3, i) * 40, 10 - u * hh * (0.55 + 0.45 * h(i, 5)), r]); } F.cloud(D.c, L, [[1.02, cols[0], 0.03, 0.09], [0.97, cols[1], 0, 0], [0.72, cols[2], -0.12, -0.18]], 0.96); };
  U.tear = (D, deg, n, amp) => { if (D.G || amp < 1) return; const c = D.c, a = deg / DEG, dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx, b = X.buf(1); b.drawImage(c.canvas, 0, 0); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#0a0002'; c.fillRect(0, 0, W, H); const R = 2400, st = 1500 / n; for (let i = 0; i < n; i++) { const o0 = (i - n / 2) * st + hs(i, 4) * st * 0.2, o1 = (i + 1 - n / 2) * st + hs(i + 1, 4) * st * 0.2, q = (s, o) => [W / 2 + dx * s * R + nx * o, H / 2 + dy * s * R + ny * o], s = (i % 2 ? 1 : -1) * amp * (0.6 + 0.7 * h(i, 5)); c.save(); F.poly(c, [q(-1, i ? o0 : -R), q(1, i ? o0 : -R), q(1, i === n - 1 ? R : o1), q(-1, i === n - 1 ? R : o1)]); c.clip(); const z = 1 + amp * 0.0024; c.setTransform(z, 0, 0, z, W / 2 * (1 - z) + dx * s, H / 2 * (1 - z) + dy * s); c.drawImage(b.canvas, 0, 0); c.restore(); if (i) { const p = q(-1, o0), r = q(1, o0); c.lineWidth = 5 + amp * 0.1; c.strokeStyle = '#ff1c3c'; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(r[0], r[1]); c.stroke(); c.lineWidth = 2 + amp * 0.04; c.strokeStyle = '#0a0002'; c.stroke(); } } c.restore(); };

  // ---------------------------------------------------------------- explosion with long shards
  U.blast = (D, x, y, age, r, id, seed = 1) => {
    if (age < 0) return; const c = D.c, k = F.col(id); F.explode(D, x, y, age, r, id, seed, { dur: 1.15, smoke: [46, 42, 50] }); for (let i = 0; i < 8; i++) { const sg = i % 2 ? 1 : -1, m = 1 + (i >> 1); F.explode(D, x + sg * r * (0.36 + 0.4 * m + 0.14 * h(seed, i)), 20 - r * (0.1 + 0.12 * h(seed, i + 4)), age - 0.05 * m, r * (0.62 - 0.1 * m) * (0.8 + 0.45 * h(seed, i + 8)), id, seed + i + 1, { dur: 0.8, smoke: [50, 46, 54] }); }
    if (D.G || age > 2) return; for (let i = 0; i < 34; i++) { const a = -Math.PI * (0.16 + 0.68 * h(seed, i)), v = r * (2.2 + 3.4 * h(seed, i + 50)), px = x + Math.cos(a) * v * age * 0.75, py = y + Math.sin(a) * v * age + r * 3.1 * age * age, l = r * (0.1 + 0.26 * h(seed, i + 90)), an = Math.atan2(Math.sin(a) * v + r * 6.2 * age, Math.cos(a) * v * 0.75); if (py > 60) continue; c.save(); c.translate(px, py); c.rotate(an); F.poly(c, [[l, 0], [0, l * 0.13], [-l, 0], [0, -l * 0.13]]); F.cel(c, i % 3 ? tone(k) : pale(k), k.edge, 7); c.restore(); } };
})(typeof window !== 'undefined' ? window : globalThis);
