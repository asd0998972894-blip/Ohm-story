/* EP.2 THE AWAKENING — helpers shared by all scenes: poses, black motes, the awakened aura, helping each other up, light set-ups. */
(function (G) {
  'use strict';
  const X = G.Series, F = X.fx, P = X.pw, U = X.wu, R = G.StickRig, S = G.Stickman, { W, H, TAU, clamp, lerp, noise1, rgba, mixc, h, hs, pr, E, env, key } = X, EP = (G.EP = {});
  EP.TEN = X.HEROES; EP.colOf = (id) => (id === 'WHITE' ? '#FFD75E' : id === 'VOID' ? '#8a3ff0' : X.CAST[id].color);

  // ---------------------------------------------------------------- where the ten lie at the end of EP.1 (x, pose, facing) and what is left of the ground
  EP.LIE = { YELLOW: [-2050, 'deadBack', 1], RED: [-1520, 'deadFace', 1], BLUE: [-1010, 'deadBack', 1], GREEN: [-560, 'deadSide', 1], MAGENTA: [-130, 'deadBack', -1], WHITE: [640, 'deadFace', -1], ORANGE: [1060, 'deadBack', -1], PURPLE: [1500, 'deadSide', -1], CYAN: [1960, 'deadBack', -1], VOID: [2450, 'deadFace', -1] };
  EP.ORD = Object.keys(EP.LIE); EP.VX = 240;
  EP.lying = (ids, o = {}) => Object.fromEntries(ids.map((id) => { const d = EP.LIE[id], i = EP.ORD.indexOf(id); return [id, Object.assign({ f: d[2], aura: 0.13, eye: 0, idle: 0, lane: i % 2 ? 30 : -18, keys: [[0, d[1], d[0]], [60, d[1], d[0]]] }, o)]; }));
  EP.wreck = (o = {}) => Object.assign({ dmg: 1, burn: 1, motes: 0, wind: 0.6, craters: [[EP.VX, 620, 1, 1]] }, o);
  // light set-ups of the old training ground
  EP.LIGHT = {
    red: { mul: [[0, '#ffffff'], [0.6, '#ffffff'], [1, '#ffffff']] }, grey: { mul: [[0, '#76839b'], [0.42, '#b9c3d2'], [0.62, '#cdd4df'], [1, '#7c869a']], smoke: ['#aab3c2', 0.7] },
    gold: { mul: [[0, '#d69a55'], [0.42, '#ffdc98'], [0.66, '#fff0c9'], [1, '#bf8c5e']], smoke: ['#f5ddb6', 0.8] }, dusk: { mul: [[0, '#171d49'], [0.4, '#41428c'], [0.6, '#a674ad'], [0.7, '#54549a'], [1, '#1a1f48']], smoke: ['#4a5096', 0.6] },
  };
  EP.light = (a, b, u) => { const A = EP.LIGHT[a], B = EP.LIGHT[b], q = clamp(u, 0, 1), pos = [0, 0.41, 0.63, 0.7, 1], at = (L, p) => { for (let i = 0; i < L.length - 1; i++) if (p <= L[i + 1][0]) return mixc(L[i][1], L[i + 1][1], (p - L[i][0]) / (L[i + 1][0] - L[i][0])); return mixc(L[L.length - 1][1], L[L.length - 1][1], 0); }; const o = { mul: pos.map((p) => [p, mixc(at(A.mul, p), at(B.mul, p), q)]) }; const sa = A.smoke || [B.smoke[0], 0], sb = B.smoke || [A.smoke[0], 0]; o.smoke = [mixc(sa[0], sb[0], q), lerp(sa[1], sb[1], q)]; return o; };

  // ---------------------------------------------------------------- poses
  const Q = (lean, armR, armL, legR, legL, hands, curl) => ({ lean, armR, armL, legR, legL, hands: hands || { R: 'fist', L: 'fist' }, curl: curl || 0 }), OP = { R: 'open', L: 'open' };
  Object.assign(S.POSES, {
    weary: Q(15, [14, 24], [-10, 0], [15, 1], [-17, -11], OP, 16), wearyUp: Q(6, [10, 20], [-8, 6], [15, 3], [-16, -7], OP, 5), tall: Q(-3, [14, 24], [-14, -4], [17, 6], [-17, -7], null, -3), sit: Q(-14, [34, 66], [-44, -30], [98, 70], [84, 84], OP, 16),
    kneelReach: Q(44, [78, 70], [-22, 14], [88, 2], [-6, -92], OP, 12), pullUp: Q(-12, [80, 84], [-30, 20], [44, 6], [-22, -20], OP, -8), bow: Q(58, [36, 20], [-8, -2], [22, 2], [-20, -10], OP, 26), lookHand: Q(2, [62, 152], [-10, 4], [15, 4], [-16, -7], OP, 6), headHold: Q(26, [118, 176], [96, 168], [36, 8], [-26, -26], OP, 24), headHoldUp: Q(-14, [140, 188], [118, 182], [32, 10], [-32, -16], OP, -14),
    clench: Q(0, [58, 150], [-24, -6], [19, 6], [-19, -8], null, 2), armShake: Q(24, [66, 72], [58, 60], [30, 4], [-30, -22], null, 14), pray: Q(4, [44, 128], [40, 126], [15, 4], [-15, -6], OP, 6), conduct: Q(-4, [112, 86], [-46, 20], [26, 8], [-28, -12], OP, -4), limbo: Q(-62, [-20, 30], [-70, -40], [62, -28], [8, -40], OP, -22), duck: Q(44, [60, 140], [10, 130], [92, -36], [-26, -96], null, 20), slip: Q(-24, [66, 150], [28, 160], [30, 14], [-34, -26], null, -12), wallRun: Q(20, [70, 120], [-60, -20], [70, -10], [-30, -80], null, 6), hover: Q(-4, [40, 28], [-40, -28], [16, -14], [-10, -34], OP, -6), hoverOpen: Q(-12, [104, 122], [-104, -122], [18, -8], [-16, -34], OP, -14), slamDown: Q(50, [96, 40], [-60, -100], [70, 10], [-60, -40], null, 18), upSwing: Q(-20, [165, 178], [-40, 20], [34, 8], [-34, -26], null, -14),
    punchDown: Q(58, [26, 8], [-96, -70], [90, 4], [-24, -84], null, 22), pulled: Q(4, [72, 40], [-72, -40], [40, 14], [-40, -20], null, -6), brace: Q(30, [112, 150], [84, 150], [66, 4], [-52, -40], OP, 10), pushOn: Q(24, [92, 88], [96, 158], [44, 6], [-50, -36], OP, 4),
    palmUp: Q(-6, [150, 168], [140, 165], [26, 8], [-28, -12], OP, -8), shieldUp: Q(8, [92, 118], [70, 122], [48, 8], [-46, -26], OP, 4), pushBoth: Q(26, [88, 90], [76, 86], [58, 10], [-54, -36], OP, 8), stopSign: Q(10, [96, 104], [-40, 40], [40, 10], [-36, -22], OP, 6), hug: Q(16, [70, 110], [60, 104], [30, 6], [-30, -16], OP, 10), floatLimp: Q(-20, [24, 8], [-36, -20], [22, 4], [-4, -28], OP, -12), lookUp: Q(-12, [16, 26], [-18, -6], [17, 6], [-17, -9], OP, -12), lookDown: Q(12, [16, 28], [-12, 2], [15, 3], [-16, -8], OP, 18),
  });

  // ---------------------------------------------------------------- small helpers
  EP.A = (keys, o = {}) => Object.assign({ keys }, o);
  EP.tilt = (x, r, dy = 0) => ({ x: x - x * Math.cos(r), y: -x * Math.sin(r) + dy, r });                                          // lean the whole body around the feet at x
  EP.limp = (xOf, amp = 1) => (t) => { const x = xOf(t), q = x / 84 * Math.PI; return EP.tilt(x, 0.045 * amp * Math.sin(q), 9 * amp * Math.max(0, Math.sin(q))); };
  EP.steps = (x0, x1, t0, t1, s = 1) => { const L = Math.abs(x1 - x0), v = L / (t1 - t0), st = clamp(v / s / 1.8, 70, 130) * s, d = Math.sign(x1 - x0), o = []; for (let q = st; q < L - st * 0.4; q += st) o.push([t0 + q / v, x0 + d * (q + st * 0.6)]); return o; };      // footfalls of a 'walk' key pair
  EP.flick = (list, w = 0.12) => (t) => { let a = 0; for (const q of list) if (t > q && t < q + w * 2.4) a = Math.max(a, Math.abs(Math.sin((t - q) / w * Math.PI)) * (1 - (t - q) / (w * 2.4))); return a; };
  EP.fade = (D, a, col = '#000000') => { if (!D.G) F.flash(D, a, col); };
  EP.hero = (id) => X.CAST[id];

  // ---------------------------------------------------------------- the black motes: what is left of the villain's power. They link scenes 1, 3, 6 and 7
  EP.mote = (D, x, y, r, a = 1) => { if (r < 0.6 || a <= 0) return; const c = D.c; if (D.G) { c.fillStyle = rgba('#E0102E', 0.55 * a); c.beginPath(); c.arc(x, y, r * 2.3, 0, TAU); c.fill(); return; } c.globalAlpha = a; c.fillStyle = '#E0102E'; c.beginPath(); c.arc(x, y, r * 1.28, 0, TAU); c.fill(); c.fillStyle = '#080004'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.globalAlpha = 1; };
  /* a living swarm around (x, y). pull: [px, py, k] gathers it to a point; size of the cloud rx, ry */
  EP.swarm = (D, x, y, n, rx, ry, t, o = {}) => { const k = o.pull ? o.pull[2] : 0; for (let i = 0; i < n; i++) { const w = 0.35 + 0.5 * h(i, 3), a = i * 2.4 + t * w * (i % 2 ? 1 : -1), d = 0.35 + 0.75 * h(i, 4); let px = x + Math.cos(a) * rx * d + 24 * noise1(t * 0.9 + i, 2), py = y + Math.sin(a * 1.3 + i) * ry * d + 20 * noise1(t * 0.8 + i, 5); if (k > 0) { const u = clamp(k * (1.5 + 0.9 * h(i, 6)) - 0.8 * h(i, 7), 0, 1), e = E.sm(u), sw = (1 - e) * 60 * u, q = t * 5 + i; px = lerp(px, o.pull[0] + Math.cos(q) * (sw + (o.r || 14) * 0.7 * h(i, 8)), e); py = lerp(py, o.pull[1] + Math.sin(q) * (sw + (o.r || 14) * 0.7 * h(i, 9)), e); } EP.mote(D, px, py, (4 + 9 * Math.pow(h(i, 5), 2)) * (o.size || 1) * (0.85 + 0.15 * Math.sin(t * 3 + i)), o.a === undefined ? 1 : o.a); } };
  // the small orb the motes make: black, red edge, a white spark that wants out
  EP.darkOrb = (D, x, y, r, t, white = 0) => { if (r < 1) return; const c = D.c; if (D.G) { c.fillStyle = rgba('#ff1744', 0.9); c.beginPath(); c.arc(x, y, r * 2.6, 0, TAU); c.fill(); if (white > 0) { c.fillStyle = `rgba(255,255,255,${0.7 * white})`; c.beginPath(); c.arc(x, y, r * 1.4, 0, TAU); c.fill(); } return; } for (let i = 0; i < 5; i++) { const Pp = []; for (let k = 0; k <= 10; k++) { const a = t * (3 + i * 0.6) * (i % 2 ? 1 : -1) + i * 1.3 + k * 0.17; Pp.push([x + Math.cos(a) * r * (1.35 + 0.2 * i), y + Math.sin(a) * r * (0.5 + 0.22 * i)]); } Pp.reverse(); X.ribbon(c, Pp, r * 0.19, '#E0102E'); X.ribbon(c, Pp, r * 0.12, '#070003'); } F.star(c, x, y, r * 1.34, 10, Math.floor(t * 16), t * 2, 0.72); F.cel(c, '#0a0004', '#E0102E', 4 + r * 0.05); c.beginPath(); c.arc(x, y, r * 0.55, 0, TAU); c.fillStyle = '#ff1744'; c.fill(); c.beginPath(); c.arc(x, y, r * lerp(0.26, 0.5, white), 0, TAU); c.fillStyle = '#ffffff'; c.fill(); };

  // ---------------------------------------------------------------- RED's awakened aura. Red stays his colour. White core = he holds it, black streaks = it holds him.
  /* f(t) → { k: 0..2 strength, c: 0..1 control }. Use: Object.assign(actor, EP.awk(f)) */
  X.CAST.REDHOT = { color: '#FF1744', edge: '#6E0016', halo: [255, 60, 92], hot: '#ffd0d8' };
  EP.awk = (f) => {
    const J = ['aR', 'aL', 'kR', 'kL', 'P', 'C', 'S', 'eR', 'eL', 'hR', 'hL', 'H'];
    // energy that winds around the body. front: only thin pieces below the shoulders, so the face and the pose always stay readable
    const wind = (D, w, t, k, ctl, front) => {
      const c = D.c, bot = Math.max(w.aR[1], w.aL[1]) - 6, top = w.H[1] - 120 * Math.min(1.4, k), n = 2 + Math.round(1.4 * Math.min(1.6, k));
      for (let i = 0; i < n; i++) {
        const blk = h(i, 41) > 0.12 + 0.9 * ctl, sp = blk ? -3.1 : 3.8, u0 = (t * (0.34 + 0.09 * i) + i / n) % 1, L = [];
        for (let q = 0; q <= 26; q++) { const u = u0 - q * 0.0125; if (u < 0) break; const a = t * sp + i * 2.1 - q * 0.17, rr = (118 + 30 * (i % 3)) * (0.85 + 0.35 * u) * (0.82 + 0.22 * k); L.push([w.C[0] + Math.cos(a) * rr + 8 * noise1(t * 7 + q * 0.4, i), lerp(bot, top, u) + Math.sin(a) * 26, Math.sin(a) > 0, u]); }
        let run = []; const out = () => { if (run.length > 3) { const wd = (front ? 5.5 : 9) + 3.5 * k; if (D.G) X.ribbon(c, run, wd * 2.4, rgba('#ff1744', 0.5)); else { X.ribbon(c, run, wd + 3.5, '#ff1744'); X.ribbon(c, run, wd, blk ? '#080004' : '#ffffff'); } } run = []; };
        for (const p of L) { if (p[2] === front && (!front || p[1] > w.S[1] + 30)) run.push(p); else out(); } out();
      }
    };
    return {
      under: (D, w, st, t) => {
        const { k, c: ctl } = f(t); if (k <= 0.02) return; const c = D.c;
        if (D.G) { R.silhouette(c, w, null, st.pose, rgba('#ff1744', Math.min(0.95, 0.75 * k)), 44 + 34 * k); if (ctl > 0.02) R.silhouette(c, w, null, st.pose, rgba('#ffffff', Math.min(0.9, 0.8 * k * ctl)), 16 + 12 * k); return; }
        const n = Math.round(8 + 10 * k); for (let i = 0; i < n; i++) { const life = 0.46, q = t / life + h(i, 3), u = q % 1, sd = Math.floor(q), p = w[J[Math.floor(h(i, sd) * 12)]], blk = h(i, sd + 4) > 0.18 + 0.85 * ctl; F.flame(D, p[0] + 46 * hs(i, sd + 2), p[1] + 34 - 120 * u, (120 + 190 * h(i, 9)) * Math.min(1.8, k) * Math.sin(Math.PI * Math.min(1, u * 1.15)), 40 + 20 * k, blk ? 'VBLACK' : 'REDHOT', i, { ang: 0.12 * hs(i, sd) }); }
        wind(D, w, t, k, ctl, false); R.silhouette(c, w, null, st.pose, rgba('#ff1744', Math.min(1, k * 1.4)), 13 + 5 * k); if (ctl > 0.02) R.silhouette(c, w, null, st.pose, rgba('#ffffff', Math.min(1, ctl * 1.3 * Math.min(1, k * 1.3))), 6 + 4 * k); },
      overlay: (D, w, st, t) => {
        const { k, c: ctl } = f(t); if (k <= 0.02) return; wind(D, w, t, k, ctl, true); if (D.G) return; const fr = Math.floor(t * 15), LJ = ['aR', 'aL', 'kR', 'kL', 'eR', 'eL', 'hR', 'hL'];
        for (let i = 0; i < 2.4 * k; i++) { if (h(fr, i) < 0.4) continue; const a = w[LJ[Math.floor(h(fr, i + 5) * 8)]], sd = a[0] > w.C[0] ? 1 : -1, an = 0.9 * hs(fr, i + 8), l = (80 + 120 * h(fr, i + 9)) * Math.min(1.5, k); F.bolt(D, a[0], a[1], a[0] + sd * Math.cos(an) * l, a[1] + Math.sin(an) * l - 30, 4.5, h(fr, i + 3) > ctl ? 'VBLACK' : 'RED', { seed: i, n: 5, jit: 0.24, br: 0 }); }
        for (let i = 0; i < 11 * Math.min(1.6, k) * (1.15 - ctl); i++) { const a = t * (1.3 + h(i, 2)) + i * 0.7, d = 190 + 130 * h(i, 1); EP.mote(D, w.C[0] + Math.cos(a) * d, w.C[1] - 20 + Math.sin(a * 1.2) * d * 0.95, 4 + 7 * h(i, 3)); } },
    };
  };
  // black energy running up one arm (0..1 along hand → shoulder → chest)
  EP.armVein = (D, w, side, k, t) => { if (k <= 0) return; const c = D.c, a = [w['h' + side], w['e' + side], w.S, w.C], at = (u) => { const q = clamp(u, 0, 0.999) * 3, i = Math.floor(q); return [lerp(a[i][0], a[i + 1][0], q - i), lerp(a[i][1], a[i + 1][1], q - i)]; }; for (let s = 0; s < 4; s++) { const L = []; for (let i = 0; i <= 18; i++) { const u = i / 18 * k, p = at(u); L.push([p[0] + 22 * Math.sin(u * 14 - t * 12 + s * 1.6), p[1] + 18 * Math.cos(u * 12 - t * 11 + s * 1.6)]); } L.reverse(); if (D.G) X.ribbon(c, L, 34, 'rgba(255,23,68,0.6)'); else { X.ribbon(c, L, 13, '#ff1744'); X.ribbon(c, L, 8.5, s === 1 ? '#ffffff' : '#080004'); } } };

  // ---------------------------------------------------------------- the broken floor slab that pins WHITE down
  EP.SLAB = [800, -86, 0.13];
  EP.slab = (D, x = EP.SLAB[0], y = EP.SLAB[1], r = EP.SLAB[2], o = {}) => { const c = D.c; c.save(); c.translate(x, y); c.rotate(r); const p = [[-215, -40], [-120, -56], [96, -50], [208, -30], [224, 26], [120, 46], [-150, 42], [-228, 14]]; if (D.G) { if (o.glow) { F.poly(c, p); c.lineWidth = 50; c.strokeStyle = o.glow; c.stroke(); } c.restore(); return; } F.poly(c, p); F.cel(c, o.dark || '#8d8f9b', '#4a4d5a', 5); c.fillStyle = o.lit || '#c9ccd6'; F.poly(c, [p[0], p[1], p[2], p[3], [190, -14], [-196, -18]]); c.fill(); F.crack(c, 30, 8, 120, 9, 1, 4, '#4a4d5a', 0.4, 6); c.restore(); };

  // ---------------------------------------------------------------- one hero pulls another to the feet. Returns { helper, fallen } actor parts.
  /* H helper stands at x + f*240 on the side the fallen one faces. t = moment the helper reaches down, d = length (about 2.2 s) */
  EP.helpUp = (x, f, pose, t, d = 2.2, o = {}) => {
    const k = d / 2.2, T = (q) => t + q * k, hx = x + f * (o.d || 240), M = (q) => { const u = (q - t) / k; return [x + f * lerp(24, 118, pr(u, 0.55, 1.9, 'sm')), key(u, [[0.4, -130], [1.05, -250], [1.9, -385]]) + 8 * Math.sin(q * 3)]; }, grip = (q) => pr(q, T(0.22), T(0.5), 'sm') * (1 - pr(q, T(2.25), T(2.6), 'sm'));
    return {
      M, contact: T(0.5), hx,
      helper: { f: -f, reach: [['R', M, grip]], keys: [[Math.min(t - 0.7, o.from || t - 0.7), o.pose0 || 'weary', o.hx0 === undefined ? hx : o.hx0], [T(-0.25), 'weary', hx], [T(0.2), 'kneelReach', hx], [T(0.6), 'kneelReach', hx], [T(1.05), 'pullUp', hx + f * 14], [T(1.7), 'pullUp', hx + f * 30], [T(2.2), 'wearyUp', hx + f * 30], [T(3), 'wearyUp', hx + f * 30]] },
      fallen: { f, reach: [['R', M, (q) => pr(q, T(0.1), T(0.5), 'sm') * (1 - pr(q, T(2.25), T(2.6), 'sm'))]], eye: (q) => pr(q, T(-0.1), T(0.12)) * (0.75 + 0.25 * noise1(q * 18, x)), keys: [[t - 0.8, pose, x], [T(0.55), pose, x], [T(0.98), o.mid || 'sit', x], [T(1.3), o.mid || 'sit', x], [T(1.72), 'oneKnee', x - f * 6], [T(2.15), 'weary', x - f * 24], [T(3), 'weary', x - f * 24]] },
    };
  };
  /* ids stand on a ring. o: { x: (t) → world x of the middle (= camera x), z: depth of the middle, r: radius (dz: depth / width of the ring), pan: (t) → angle, hy: horizon, face: (id, t) → extra turn, a: (i) → angle }
     → { actors, order(t), at(id, t) → [x, y, scale] }. keys / aura of each hero come from o.keys(id, i) and o.act(id, i). */
  EP.ring = (ids, o) => {
    const n = ids.length, ang = (i, t) => (o.a ? o.a(i) : (i + 0.5) / n * TAU) + (o.pan ? o.pan(t) : 0), pos = (i, t) => { const a = ang(i, t), r = typeof o.r === 'function' ? o.r(t, ids[i]) : o.r, Z = o.z + r * (o.dz || 1) * Math.sin(a), s = 1 / (1 + Z / 2600), hy = o.hy; return [o.x(t) + r * Math.cos(a) * s, hy * (1 - s), s, Z, a]; }, actors = {};
    ids.forEach((id, i) => { actors[id] = Object.assign({ f: 1, keys: o.keys(id, i), yaw: (t) => Math.PI - ang(i, t) + (o.face ? o.face(id, t, i) : 0), xf: (t) => { const p = pos(i, t); return { x: p[0], y: p[1], s: p[2] }; } }, o.act ? o.act(id, i) : {}); });
    return { actors, order: (t) => ids.map((id, i) => [id, pos(i, t)[3]]).sort((a, b) => b[1] - a[1]).map((q) => q[0]), at: (id, t) => pos(ids.indexOf(id), t) };
  };
  // aura that comes back on, unsteady at first
  EP.wake = (t0, lvl = 0.55, base = 0.12, seed = 1) => (t) => base + (t > t0 ? (lvl - base) * pr(t, t0, t0 + 0.9, 'out') * clamp(0.62 + 0.5 * noise1((t - t0) * 7, seed) + 0.5 * pr(t, t0 + 0.8, t0 + 2.2), 0.25, 1) : 0);

  // ---------------------------------------------------------------- fights
  /* two fighters trade blows around cx between start and T (same rules as in EP.1: one attacks, the other answers) */
  const MOVES = [['jab', 'parry', 'hR', 1], ['cross', 'headSnap', 'hL', 2], ['sideKick', 'blockHigh', 'aR', 1], ['spinKick', 'duck', 'aR', 0], ['hook', 'recoil', 'hR', 1], ['kneeUp', 'hurtBend', 'kR', 2], ['uppercut', 'recoil', 'hR', 1], ['elbow', 'slip', 'eR', 0]];
  EP.spar = (a, b, cx, seed, T, o = {}) => {
    const dt = o.dt || 0.36, g = o.gap || 185, t0 = o.start || 0.02, KA = [[t0 - 0.02, 'fightIdle', cx - g]], KB = [[t0 - 0.02, 'fightIdle', cx + g]], hits = []; let c = cx, i = 0;
    for (let t = t0; t < T - 0.3; t += dt * (0.9 + 0.25 * h(seed, i)), i++) {
      const m = MOVES[Math.floor(h(seed, i + 3) * MOVES.length)], first = h(seed, i + 60) > 0.5, [K1, K2, s, id1] = first ? [KA, KB, 1, a] : [KB, KA, -1, b], push = m[3] === 2 ? 60 : 20; c += s * push * 0.6 * (Math.abs(c - cx) > 110 && Math.sign(c - cx) === s ? -0.4 : 1);
      K1.push([t + 0.07, i % 2 ? 'windUp' : 'windupR', c - s * g], [t + 0.15, m[0], c - s * (g - 45), 0, null, 'quick'], [t + 0.22, m[0], c - s * (g - 50)], [t + dt * 0.94, 'fightIdle', c - s * g]);
      K2.push([t + 0.1, 'fightIdle', c + s * (g - 10)], [t + 0.165, m[1], c + s * (g + push * 0.4), 0, null, 'quick'], [t + 0.24, m[1], c + s * (g + push)], [t + dt * 0.96, 'fightIdle', c + s * g]);
      if (m[3]) hits.push([t + 0.15, 1, `${id1}.${m[2]}`, 0, id1, Object.assign({ dx: s * 24, nostop: true, shake: 0.3, mute: 1 }, o.hit)]);
    }
    return { KA, KB, hits };
  };
  // after-images: the same body, a moment ago
  EP.ghosts = (D, id, t, list, col, a = 0.6) => { if (D.G) return; const A = D.sc.actors[id]; list.forEach((dt, i) => { const J = X.joints(A, D.sc.warp(Math.max(0, t - dt))); D.c.save(); D.c.translate(0, A.lane || 0); R.silhouette(D.c, J.loc, null, J.st.pose, rgba(Array.isArray(col) ? col[i % col.length] : col, a * (1 - i / list.length)), 2); D.c.restore(); }); };
  /* something winds around a limb and holds it: from the floor point x0 to joint a, then in coils up to joint b. id = colour of the owner */
  EP.bind = (D, w, a, b, x0, k, id, t, o = {}) => { if (k <= 0) return; const c = D.c, q = F.col(id), A = w[a], Bb = w[b], n = 34, L = [], dx = Bb[0] - A[0], dy = Bb[1] - A[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, y0 = o.y0 === undefined ? 10 : o.y0; for (let i = 0; i <= n; i++) { const u = i / n * k; if (u < 0.5) { const v = u / 0.5; L.push([lerp(x0, A[0], v) + Math.sin(v * Math.PI) * 60 * (o.bow || 1) * Math.sin(t * 3 + x0), lerp(y0, A[1], v) - Math.sin(v * Math.PI) * 70]); } else { const v = (u - 0.5) / 0.5, g = 30 * Math.sin(v * TAU * 2.4 + 0.6); L.push([A[0] + dx * v + nx * g, A[1] + dy * v + ny * g]); } } L.reverse(); const W0 = o.w || 17; if (D.G) { X.ribbon(c, L, W0 * 2.4, rgba(q.halo, 0.8)); return; } const rib = (wd, cl) => { c.beginPath(); L.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); c.lineWidth = wd; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = cl; c.stroke(); }; rib(W0 + 9, q.color); rib(W0, id === 'PURPLE' ? '#12001f' : q.edge); if (id !== 'PURPLE') rib(W0 * 0.42, q.hot || '#ffffff'); if (id === 'GREEN') for (let i = 3; i < n; i += 4) { const p = L[i], g = i % 8 ? 1 : -1; F.poly(c, [[p[0] - 9, p[1]], [p[0] + 9, p[1]], [p[0] + 6 * g, p[1] - 26 * g]]); c.fillStyle = q.color; c.fill(); } };

  // ---------------------------------------------------------------- the villain's energy screen
  /* EP.holo draws a picture the way the energy screen shows it: k 0..1 how strong the look is. o: { flip, frame, a, jump } */
  EP.holo = (D, img, x, y, w, hh, t, k = 1, o = {}) => {
    const c = D.c, s = w / 1920, fr = Math.floor(t * 12), jump = o.jump || 0; c.save(); c.globalAlpha *= o.a === undefined ? 1 : o.a; c.save(); c.beginPath(); c.rect(x, y, w, hh); c.clip(); const put = (dx, sy, sh) => { if (o.flip) { c.save(); c.translate(2 * x + w, 0); c.scale(-1, 1); c.drawImage(img, 0, sy * img.height, img.width, sh * img.height, x - dx, y + sy * hh, w, sh * hh); c.restore(); } else c.drawImage(img, 0, sy * img.height, img.width, sh * img.height, x + dx, y + sy * hh, w, sh * hh); };
    put(0, 0, 1); if (k > 0) {
      if (h(fr, 1) < 0.16 * k + jump) for (let i = 0; i < 4; i++) { const sy = h(fr, i + 3) * 0.92, sh = 0.014 + 0.05 * h(fr, i + 9); put((22 + 60 * jump) * hs(fr, i + 15) * s * k, sy, Math.min(sh, 1 - sy)); }
      c.globalCompositeOperation = 'multiply'; const g = c.createLinearGradient(0, y, 0, y + hh), m = (a) => rgba(mixc('#ffffff', a, k), 1); g.addColorStop(0, m('#8a4a62')); g.addColorStop(0.45, m('#d596a4')); g.addColorStop(1, m('#a05068')); c.fillStyle = g; c.fillRect(x, y, w, hh);
      c.globalCompositeOperation = 'source-over'; c.fillStyle = rgba('#1a0008', 0.3 * k); const st = Math.max(3, 6 * s), sc = (t * 26 * s) % st; for (let q = y - st + sc; q < y + hh; q += st) c.fillRect(x, q, w, st * 0.42);
      c.globalCompositeOperation = 'screen'; const by = y + ((t * 0.21) % 1.3 - 0.15) * hh; const b = c.createLinearGradient(0, by - 90 * s, 0, by + 30 * s); b.addColorStop(0, 'rgba(255,90,110,0)'); b.addColorStop(0.85, rgba('#ff6a80', 0.28 * k)); b.addColorStop(1, 'rgba(255,90,110,0)'); c.fillStyle = b; c.fillRect(x, by - 90 * s, w, 120 * s); c.globalCompositeOperation = 'source-over';
      const e = U.tex('holoEdge', 480, 270, (q) => { const r = q.createRadialGradient(240, 135, 100, 240, 135, 285); r.addColorStop(0, 'rgba(90,0,18,0)'); r.addColorStop(0.6, 'rgba(110,0,24,0.2)'); r.addColorStop(1, 'rgba(60,0,12,0.95)'); q.fillStyle = r; q.fillRect(0, 0, 480, 270); }); c.globalAlpha *= k; c.drawImage(e, x, y, w, hh);
    } c.restore();
    if (o.frame) { // burning border: jumps a little all the time
      const run = (off, amp, lw, cl) => { const P0 = [], n = 26, m = 15, N = (i, q) => amp * s * noise1(t * 9 + i * 1.7, q); for (let i = 0; i < n; i++) P0.push([x + w * i / n, y - off * s + N(i, 1)]); for (let i = 0; i < m; i++) P0.push([x + w + off * s + N(i, 2), y + hh * i / m]); for (let i = n; i > 0; i--) P0.push([x + w * i / n, y + hh + off * s + N(i, 3)]); for (let i = m; i > 0; i--) P0.push([x - off * s + N(i, 4), y + hh * i / m]); F.poly(c, P0); c.lineJoin = 'round'; c.lineWidth = lw * s; c.strokeStyle = cl; c.stroke(); };
      run(9, 5, 34, 'rgba(255,30,60,0.32)'); run(9, 9, 15, '#ff2c4a'); run(9, 9, 5.5, '#ffe0e4'); run(34, 22, 4, 'rgba(255,60,90,0.75)');
      for (const [ax, ay] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const px = x + ax * w + (ax ? 40 : -40) * s, py = y + ay * hh + (ay ? 40 : -40) * s, u = ax ? -1 : 1, v = ay ? -1 : 1; F.poly(c, [[px, py], [px + u * 210 * s, py], [px + u * 185 * s, py + v * 22 * s], [px + u * 24 * s, py + v * 22 * s], [px + u * 24 * s, py + v * 150 * s], [px, py + v * 175 * s]]); c.lineWidth = 9 * s; c.strokeStyle = '#ff2c4a'; c.stroke(); c.fillStyle = '#14020a'; c.fill(); }
      c.fillStyle = '#ff4a62'; for (let i = 0; i < 16; i++) { const l = (24 + 90 * Math.abs(noise1(t * 3 + i, 7))) * s; c.fillRect(x + w + 62 * s, y + hh * (0.2 + 0.6 * i / 16), l, 7 * s); c.fillRect(x - 62 * s - l, y + hh * (0.2 + 0.6 * ((i * 7) % 16) / 16), l, 7 * s); }
    } c.restore(); };
  // the same look on the whole finished picture: it turns into the picture on the screen
  EP.scan = (D, k, t) => { if (D.G || k <= 0) return; const v = (EP.scanTmp = EP.scanTmp || Object.assign(document.createElement('canvas'), { width: W, height: H })), g = v.getContext('2d'); g.drawImage(D.c.canvas, 0, 0); X.screen(D, () => EP.holo(D, v, 0, 0, W, H, t, k, { jump: 0.5 * Math.sin(Math.PI * k) })); };

  // ---------------------------------------------------------------- screen dressing
  EP.streakUp = (D, a, dir = -1, col = 'rgba(255,255,255,1)') => F.streaks(D, a, 1, col, dir * Math.PI / 2);
  // big dark shapes right in front of the lens, out of focus
  EP.lens = (D, col, seed = 1, n = 5, yy = 0) => { if (D.G) return; const c = D.c, z = D.cam.z, zl = z * 1.5; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.translate(W / 2, H + 10 + yy); c.scale(zl, zl); c.translate(-D.cam.x * 1.5, 0); const xa = D.cam.x * 1.5 - 1100 / zl, xb = D.cam.x * 1.5 + 1100 / zl; U.each(xa - 400, xb + 400, 5200 / n, (i, x) => { if (h(i, seed) < 0.3) return; const k = U.tex('lens' + col + (i & 3), 360, 260, (g) => { g.filter = 'blur(9px)'; F.rock(g, 180, 170, 105, (i & 3) + 5, i & 3, col, col); F.rock(g, 95, 215, 50, (i & 3) + 9, 1, col, col); g.filter = 'none'; }), s = 0.9 + 1.1 * h(i, seed + 2); c.drawImage(k, x + 300 * hs(i, seed + 1), -140 * s, 360 * s, 260 * s); }); c.restore(); };
  // drawn smoke: one body of cloud that grows, climbs and gets thin (three tones, no see-through balls)
  EP.smoke = (D, x, y, age, R, seed, o = {}) => { const dur = o.dur || 2.2; if (D.G || age <= 0 || age >= dur) return; const q = age / dur, tn = o.tones || ['#171636', '#2c2a5c', '#474488'], n = o.n || 15, P0 = []; for (let i = 0; i < n; i++) { const a = h(seed + i, 1) * TAU, d = R * (0.25 + 0.75 * h(seed + i, 2)) * E.out(Math.min(1, age * 1.7)), r = R * (0.2 + 0.24 * h(seed + i, 3)) * Math.min(1, age * 5) * (1 - pr(q, 0.3 + 0.35 * h(seed + i, 4), 0.75 + 0.25 * h(seed + i, 5), 'in')); if (r > 3) P0.push([x + Math.cos(a) * d * 1.15 + 40 * Math.sin(age * 1.3 + i), y + Math.sin(a) * d * 0.62 - (o.rise === undefined ? 0.75 : o.rise) * R * q * (0.6 + 0.8 * h(seed + i, 6)), r]); } if (P0.length) F.cloud(D.c, P0, [[1.08, tn[0], 0, 0.05], [1, tn[1], 0, 0], [0.8, tn[2], -0.1, -0.18]], o.a || 1); };
  // the one big word of the episode, in the way EP.1 wrote its skill names: hits in, burns, leaves
  EP.skillBig = (D, str, t, a, b) => { if (EP.BARE) return; if (D.G || t < a || t > b) return; const c = D.c, i = pr(t, a, a + 0.14, 'out5'), q = pr(t, b - 0.2, b, 'in2'), y = 250; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1 - q; const w = 1500 * i; c.save(); c.translate(W / 2, y + 6); c.transform(1, 0, -0.32, 1, 0, 0); c.fillStyle = 'rgba(8,0,6,0.86)'; c.fillRect(-w / 2, -96, w, 192); c.fillStyle = '#FF1744'; c.fillRect(-w / 2 - 30 * i, -112, w * (0.66 + 0.1 * i), 10); c.fillRect(w / 2 + 30 * i - w * 0.72, 102, w * 0.72, 10); c.restore(); EP.title(c, str, W / 2 + 10 * noise1(t * 26) * (1 - pr(t, a, a + 0.6)), y + 8, 178, 26, pr(t, a + 0.02, a + 0.36), { col: '#ffffff', back: '#FF1744', pop: 1.6, spread: 0.7 }); c.restore(); };
  EP.title = (c, str, x, y, sz, sp, k, o = {}) => { c.font = `italic 900 ${sz}px "Inter Display", "Inter", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; let tw = 0; const L = [...str].map((q) => { const w = c.measureText(q).width + sp, r = [q, tw + w / 2]; tw += w; return r; }); L.forEach(([q, px], i) => { const u = clamp(k * (1 + (o.spread || 0.6)) - (o.spread || 0.6) * i / L.length, 0, 1); if (u <= 0) return; const s = 1 + (o.pop === undefined ? 1.2 : o.pop) * Math.pow(1 - u, 3); c.save(); c.translate(x + px - tw / 2, y); c.scale(s, s); c.globalAlpha *= u; if (o.back) { c.fillStyle = o.back; c.fillText(q, sz * 0.045, sz * 0.05); } c.fillStyle = o.col || '#fff'; c.fillText(q, 0, 0); c.restore(); }); return tw; };
})(window);
