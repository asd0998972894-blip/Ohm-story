/* FLAT STYLE — how the fighters are drawn: plain colours, no glow, no outline light. Same characters as the approved designs (awakened forms, RAVEN):
 * black body, hair / horns / scarf / gauntlets / blades of each hero, only drawn flat. Colour appears on those pieces only.
 * Each entry: { s, body, eye, ropes: [...], behind(c, A, J, d), over(c, A, J, d), far(c, A, J, d), near(c, A, J, d), trace } */
(function (G) {
  'use strict';
  const Q = G.Flat, { B, RAD, TAU, clamp, lerp, h, hs, noise1, CAST } = Q;

  // ================================================================ tools
  const poly = (c, P) => { c.beginPath(); P.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); c.closePath(); };
  const line = (c, P, w, col) => { c.beginPath(); P.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = col; c.stroke(); };
  const fill = (c, P, col) => { poly(c, P); c.fillStyle = col; c.fill(); };
  // frame of a bone p → q: +x along it, +y towards the front of the fighter when the bone hangs down
  const bone = (c, p, q, f, s, fn) => { c.save(); c.translate(p[0], p[1]); c.rotate(Math.atan2(q[1] - p[1], q[0] - p[0])); c.scale(s, -s * f); fn(c, Math.hypot(q[0] - p[0], q[1] - p[1]) / s); c.restore(); };
  const headF = (c, J, fn) => { c.save(); c.translate(J.H[0], J.H[1]); c.rotate((J.a3 + J.rot) * RAD); c.scale(J.f * J.s, J.s); fn(c); c.restore(); };           // +x = forward, -y = top of the head
  const chestF = (c, J, fn) => { c.save(); c.translate(J.S[0], J.S[1]); c.rotate(Math.atan2(J.S[1] - J.C[1], J.S[0] - J.C[0]) + Math.PI / 2); c.scale(J.f * J.s, J.s); fn(c); c.restore(); };   // origin = base of the neck, +x forward, -y up
  const chest = (J, x, y) => { const a = Math.atan2(J.S[1] - J.C[1], J.S[0] - J.C[0]) + Math.PI / 2, co = Math.cos(a), si = Math.sin(a), u = x * J.f * J.s, v = y * J.s; return [J.S[0] + u * co - v * si, J.S[1] + u * si + v * co]; };
  // a blade / a lock of hair: base (x, y), direction a, length l, width w, tip bends by b
  const spike = (c, x, y, a, l, w, b = 0) => { const co = Math.cos(a), si = Math.sin(a), at = (u, v) => [x + co * u - si * v, y + si * u + co * v], p = at(0, -w / 2), q = at(l * 0.5, -w * 0.42 + b * 0.2), t = at(l, b), r = at(l * 0.46, w * 0.36 + b * 0.26), z = at(0, w / 2); c.moveTo(p[0], p[1]); c.quadraticCurveTo(q[0], q[1], t[0], t[1]); c.quadraticCurveTo(r[0], r[1], z[0], z[1]); c.closePath(); };
  const spikes = (c, L, col) => { c.beginPath(); for (const b of L) spike(c, ...b); c.fillStyle = col; c.fill(); };
  // locks around the head: [degrees from the top towards the back, length, width, bend, radius, lean]. They swing late (A.sway)
  const locks = (A, d, L, k = 1) => { const f = A.F[d].f, sw = A.sway[d] || [0, 0]; return L.map(([th, l, w, b, r = 46, ln = 0], i) => { const a = th * RAD, dir = -Math.PI / 2 - a - ln * RAD, tx = Math.cos(dir) * l + sw[0] * f * l * 0.5, ty = Math.sin(dir) * l + sw[1] * l * 0.4; let dv = Math.atan2(ty, tx) - dir; dv = Math.atan2(Math.sin(dv), Math.cos(dv)); return [-Math.sin(a) * r, -Math.cos(a) * r, dir + 0.62 * Math.tanh(dv / 0.85) + 0.03 * noise1(d / 9, i), l * k, w, -(b || 0) * l]; }); };      // never more than ~35 degrees: the shape of the hair stays
  const slim = (L, m, n) => L.map((b) => [b[0], b[1], b[2], b[3] * m, b[4] * n, b[5] * m]);
  // cloth along a rope. shape(u) = half width
  // the rope is rounded first (corners of the rope never show in the cloth); the torn end points where the last third of the cloth points, so it can not fold over
  const soft = (R) => { const N = R.length - 1, P = R.map((p, i) => (i && i < N ? [(R[i - 1][0] + 2 * p[0] + R[i + 1][0]) / 4, (R[i - 1][1] + 2 * p[1] + R[i + 1][1]) / 4] : p)), O = []; for (let i = 0; i < N; i++) { const a = P[Math.max(0, i - 1)], b = P[i], e = P[i + 1], f = P[Math.min(N, i + 2)]; for (let j = 0; j < 3; j++) { const t = j / 3, g = (k) => 0.5 * (2 * b[k] + (e[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * e[k] - f[k]) * t * t + (3 * b[k] - a[k] - 3 * e[k] + f[k]) * t * t * t); O.push([g(0), g(1)]); } } O.push(P[N]); return O; };
  const strip = (c, R, wf, col, o = {}) => { const P = soft(R), n = P.length - 1, A = [], Z = [], e = P[n], q = P[Math.max(0, n - 7)], el = Math.hypot(e[0] - q[0], e[1] - q[1]) || 1, ux = (e[0] - q[0]) / el, uy = (e[1] - q[1]) / el;
    for (let i = 0; i <= n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = clamp((i - n + 5) / 4, 0, 1), dx = lerp((b[0] - a[0]) / l, ux, k), dy = lerp((b[1] - a[1]) / l, uy, k), m = Math.hypot(dx, dy) || 1, w = wf(i / n); A.push([P[i][0] - dy / m * w, P[i][1] + dx / m * w]); Z.push([P[i][0] + dy / m * w, P[i][1] - dx / m * w]); }
    if (o.torn) { let sl = 0; for (let i = 1; i < R.length; i++) sl += Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]); sl = sl / (R.length - 1) * 0.9; const dx = ux * sl, dy = uy * sl, m = (a, b, u) => [lerp(a[0], b[0], u) - dx * 0.9, lerp(a[1], b[1], u) - dy * 0.9], X = [[A[n][0] + dx, A[n][1] + dy], m(A[n], Z[n], 0.3), [e[0] + dx * 0.7, e[1] + dy * 0.7], m(A[n], Z[n], 0.72), [Z[n][0] + dx * 1.2, Z[n][1] + dy * 1.2]]; poly(c, A.concat(X, Z.reverse())); } else poly(c, A.concat(Z.reverse())); c.fillStyle = col; c.fill(); };
  Q.draw = { poly, line, fill, bone, headF, chestF, chest, spike, spikes, locks, slim, strip, bands: (...a) => bands(...a) };

  // ================================================================ the body
  const limb = (c, a, m, b, w, col) => line(c, [a, m, b], w, col);
  const leg = (c, J, q, col) => { const s = J.s, a = J['a' + q], o = J['o' + q]; limb(c, J.P, J['k' + q], a, B.LW * s, col); line(c, [[a[0] - o[0] * 4 * s, a[1] - o[1] * 4 * s], [a[0] + o[0] * 24 * s, a[1] + o[1] * 24 * s]], B.AH * 2 * s, col); };
  const arm = (c, J, q, col) => limb(c, J.A, J['e' + q], J['h' + q], B.LW * 0.94 * J.s, col);
  const torso = (c, J, col) => { c.beginPath(); c.moveTo(J.P[0], J.P[1]); const x = 2 * J.C[0] - (J.P[0] + J.S[0]) / 2, y = 2 * J.C[1] - (J.P[1] + J.S[1]) / 2; c.quadraticCurveTo(x, y, J.S[0], J.S[1]); c.lineWidth = B.TW * J.s; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = col; c.stroke(); line(c, [J.S, J.H], B.LW * 0.8 * J.s, col); };
  const headC = (c, J, col) => { c.beginPath(); c.arc(J.H[0], J.H[1], B.HR * J.s, 0, TAU); c.fillStyle = col; c.fill(); };
  const eyes = (c, J, col, o = {}) => headF(c, J, () => { c.translate(o.x === undefined ? 20 : o.x, o.y === undefined ? 0 : o.y); const k = o.k || 1; c.fillStyle = col; for (const g of [-1, 1]) { const ex = g * 19; c.beginPath(); c.moveTo(ex + g * 15 * k, -12 * k); c.lineTo(ex - g * 11 * k, -1 * k); c.lineTo(ex - g * 8 * k, 6 * k); c.lineTo(ex + g * 13 * k, 3 * k); c.closePath(); c.fill(); } });
  Q.body = { leg, arm, torso, headC, eyes };

  // one complete figure at joints J. d = drawing (hair and cloth), sh = shift of the cloth (motion blur)
  // before the change of form (A.turn): the plain stick figure with bands in his own colour
  const bands = (c, p, q, L, w, col) => { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; c.lineCap = 'butt'; c.strokeStyle = col; for (const [a, b] of L) { c.beginPath(); c.moveTo(p[0] + dx * a, p[1] + dy * a); c.lineTo(p[0] + dx * b, p[1] + dy * b); c.lineWidth = w; c.stroke(); } };
  Q.plain = (c, A, J) => { const ch = A.ch, s = J.s, col = ch.body; for (const q of ['L', 'R']) { if (q === 'R') { torso(c, J, col); { const a = J.P, b = J.C; bands(c, a, b, [[0.38, 0.54]], (B.TW + 4) * s, ch.col); } headC(c, J, col); eyes(c, J, A.o.eye || ch.eye || '#fff', ch.eyeO); } if (q === 'L') arm(c, J, 'L', col); leg(c, J, q, col); bands(c, J['k' + q], J['a' + q], [[0.66, 0.8]], (B.LW + 4) * s, ch.col); if (q === 'R') arm(c, J, 'R', col); bands(c, J['e' + q], J['h' + q], [[0.5, 0.64], [0.72, 0.8]], (B.LW * 0.94 + 4) * s, ch.col); } };
  Q.figure = (c, A, J, d, sh) => { if (d < A.turn) return Q.plain(c, A, J); const ch = A.ch, col = ch.body, g = sh || [0, 0], R = A.ropes.map((r) => (sh ? r[d].map((p) => [p[0] + g[0], p[1] + g[1]]) : r[d])), I = { A, J, d, R, s: J.s, f: J.f };
    if (ch.behind) ch.behind(c, I); arm(c, J, 'L', ch.farBody || col); if (ch.arm) ch.arm(c, I, 'L'); leg(c, J, 'L', ch.farBody || col); if (ch.leg) ch.leg(c, I, 'L');
    torso(c, J, col); if (ch.hairBack) ch.hairBack(c, I); headC(c, J, col); if (ch.head) ch.head(c, I); if (ch.eye) eyes(c, J, A.o.eye || ch.eye, ch.eyeO); leg(c, J, 'R', col); if (ch.leg) ch.leg(c, I, 'R'); if (ch.chest) ch.chest(c, I); arm(c, J, 'R', col); if (ch.arm) ch.arm(c, I, 'R'); if (ch.front) ch.front(c, I); };

  // ---------------------------------------------------------------- smears: a fast hand or foot leaves a solid crescent in its own colours
  function smear(c, A, t0, t1, q, thin) {
    const N = 9, P = [], M = [], s = A.s, hand = q[0] === 'h', r = hand ? 'e' + q[1] : 'k' + q[1]; for (let i = 0; i <= N; i++) { const J = A.at(lerp(t0, t1, i / N)); P.push(J[q]); M.push(J[r]); }
    let L = 0; for (let i = 1; i <= N; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); const lim = (hand ? 120 : 130) * s; if (L < lim) return 0; const k = clamp((L - lim) / (180 * s), 0.35, 1);
    const band = (w, u0, col, e = 0.8) => { const X = [], Y = []; for (let i = 0; i <= N; i++) { const u = i / N, v = lerp(0, u0, u), cx = lerp(P[i][0], M[i][0], v), cy = lerp(P[i][1], M[i][1], v), a = P[Math.max(0, i - 1)], b = P[Math.min(N, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, g = w * s * Math.pow(u, e); X.push([cx - dy / l * g, cy + dx / l * g]); Y.push([cx + dy / l * g, cy - dx / l * g]); } fill(c, X.concat(Y.reverse()), col); };
    const m = thin ? 0.26 : 1; band(27 * m * k, thin ? 0.02 : 0.16, A.ch.body, thin ? 1 : 0.75); if (!thin) band(22 * k, 0.42, A.ch.body, 1); const tr = A.ch.trace && A.ch.trace[q[0]]; if (tr && !thin) band(10 * k, 0.5, tr, 1.1); return L;
  }

  const S0 = {};
  Q.drawActor = (D, A) => {
    const { c, d, sc } = D, J = A.F[d], p = A.F[d - 1], t1 = sc.warp[d], t0 = d ? sc.warp[d - 1] : t1, jump = !p || A.keys.some((k) => k.e === 'cut' && k.d > t0 && k.d <= t1);
    const v = jump ? 0 : Math.hypot(J.C[0] - p.C[0], J.C[1] - p.C[1]), al = A.o.alpha ? A.o.alpha(t1) : 1; if (al <= 0.01) return; c.save(); c.globalAlpha *= al;
    const blow = (k) => k.e === 'x' || k.e === 'xk' || k.o.smear, bNow = blow(A.seg(t1)), bWas = d > 1 && blow(A.seg(t0));
    if (!jump && v > (bNow ? 300 : 225)) { // whole body blurred along its way: many thin copies added up, close enough together that no single copy shows
      let far = v; for (const q of ['H', 'hR', 'hL', 'aR', 'aL']) far = Math.max(far, Math.hypot(J[q][0] - p[q][0], J[q][1] - p[q][1]));
      const G = clamp(Math.ceil(far * 0.75 / 42), 3, 16), K = 6, N = G * K, L = D.layer, M = D.mid, S = D.acc, z = D.cam; S.setTransform(1, 0, 0, 1, 0, 0); M.setTransform(1, 0, 0, 1, 0, 0); const a = Q.toScreen(z, Math.min(J.C[0], p.C[0]) - 560, Math.min(J.C[1], p.C[1]) - 560), b = Q.toScreen(z, Math.max(J.C[0], p.C[0]) + 560, Math.max(J.C[1], p.C[1]) + 560), x = clamp(Math.floor(a[0]), 0, Q.W), y = clamp(Math.floor(a[1]), 0, Q.H), w = clamp(Math.ceil(b[0]), 0, Q.W) - x, hh = clamp(Math.ceil(b[1]), 0, Q.H) - y; if (w > 0 && hh > 0) {
        // copies are added up in groups of six and then the groups: one step of a hundred copies would lose the colours to rounding
        const add = (T, from, k) => { T.globalCompositeOperation = 'lighter'; T.globalAlpha = k; T.drawImage(from.canvas, x, y, w, hh, x, y, w, hh); T.globalAlpha = 1; T.globalCompositeOperation = 'source-over'; };
        S.clearRect(0, 0, Q.W, Q.H); for (let g = 0; g < G; g++) { M.clearRect(x, y, w, hh); for (let i = 0; i < K; i++) { const q = A.at(lerp(t0 + (t1 - t0) * 0.25, t1, (g * K + i) / (N - 1))); L.setTransform(1, 0, 0, 1, 0, 0); L.clearRect(x, y, w, hh); Q.setCam(L, z); Q.figure(L, A, q, d, [q.C[0] - J.C[0], q.C[1] - J.C[1]]); add(M, L, 1 / K); } add(S, M, 1 / G); }
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.filter = 'blur(2.5px)'; c.drawImage(S.canvas, x, y, w, hh, x, y, w, hh); c.restore(); }
      c.restore(); return; }
    if (!jump && (bNow || bWas)) { const o = A.F[d - 2]; for (const q of ['hL', 'hR', 'aL', 'aR']) { const now = bNow && smear(c, A, t0, t1, q); if (!now && bWas && o && d > 1) { const tp = sc.warp[d - 2]; if (Math.hypot(p[q][0] - o[q][0], p[q][1] - o[q][1]) > 190 * A.s) smear(c, A, lerp(tp, t0, 0.35), t0, q, true); } } if (A.ch.swish && bNow) A.ch.swish(c, A, t0, t1, d); }
    Q.figure(c, A, J, d); c.restore();
  };

  // ================================================================ BLUE — the leader: spikes, scarf, short cape, gauntlets
  const cuff = (c, I, q, m) => { const { J } = I; bone(c, J['e' + q], J['h' + q], J.f, J.s, (c, L) => { const z = m.z || 1; if (m.fin) { c.beginPath(); for (const [u, l, w, a] of m.fin) spike(c, L * u, 18 * z, a === undefined ? Math.PI - 0.55 : a, l, w, -8); c.fillStyle = m.lit; c.fill(); }
    c.beginPath(); c.moveTo(L * (m.from || 0.22), -33 * z); c.lineTo(L * 0.9, -30 * z); c.quadraticCurveTo(L * 0.97, 0, L * 0.9, 30 * z); c.lineTo(L * (m.from || 0.22), 33 * z); c.quadraticCurveTo(L * ((m.from || 0.22) + 0.07), 0, L * (m.from || 0.22), -33 * z); c.closePath(); c.fillStyle = m.col; c.fill();
    c.beginPath(); c.moveTo(L * 0.7, -31 * z); c.lineTo(L * 0.8, -31 * z); c.quadraticCurveTo(L * 0.86, 0, L * 0.8, 31 * z); c.lineTo(L * 0.7, 31 * z); c.quadraticCurveTo(L * 0.76, 0, L * 0.7, -31 * z); c.closePath(); c.fillStyle = m.lit; c.fill();
    c.beginPath(); c.moveTo(L * 0.3, 14 * z); c.lineTo(L * 0.66, 12 * z); c.lineTo(L * 0.68, 30 * z); c.lineTo(L * 0.3, 32 * z); c.closePath(); c.fillStyle = m.dark; c.fill(); }); };
  const scarf = (c, J, col, dark) => chestF(c, J, () => { c.beginPath(); c.moveTo(-34, 8); c.quadraticCurveTo(-42, -22, -26, -34); c.quadraticCurveTo(8, -24, 40, -34); c.quadraticCurveTo(50, -6, 34, 12); c.quadraticCurveTo(2, 24, -34, 8); c.closePath(); c.fillStyle = col; c.fill(); c.beginPath(); c.moveTo(-30, 2); c.quadraticCurveTo(6, 10, 42, -12); c.lineTo(35, 10); c.quadraticCurveTo(2, 22, -34, 8); c.closePath(); c.fillStyle = dark; c.fill(); });
  const back = (x, y) => (J) => chest(J, x, y), away = (deg) => (J) => (J.f > 0 ? 180 - deg : deg);
  const wide = (w, k = 1) => (u) => w * (0.4 + 0.75 * Math.sin(Math.PI * (0.08 + 0.62 * u))) * k;
  const tail = (w) => (u) => w * (0.7 + 0.5 * Math.sin(Math.PI * u)) * (1 - 0.75 * u * u);
  const BL = { col: '#2f7df0', lit: '#a9d4ff', dark: '#1b4fa8' };
  CAST.BLUE = { body: '#0b0c11', eye: '#e4f2ff', col: BL.col, lit: BL.lit, dark: BL.dark, trace: { h: BL.col },
    ropes: [{ n: 9, len: 232, at: back(-22, 2), dir: away(62), stiff: 0.25, g: 1.2, wave: 1.5, seed: 1, back: 24 }, { n: 9, len: 268, at: back(-28, 0), dir: away(42), stiff: 0.25, g: 1.0, wave: 1.7, seed: 4, back: 34 }, { n: 9, len: 222, at: back(-26, -6), dir: away(20), stiff: 0.3, g: 0.75, wave: 1.9, seed: 7, back: 46 }],
    behind: (c, I) => { strip(c, I.R[0], wide(34 * I.s), BL.dark, { torn: 1 }); strip(c, I.R[1], wide(38 * I.s), BL.col, { torn: 1 }); strip(c, I.R[2], wide(24 * I.s), '#5c9ffb', { torn: 1 }); },
    hairBack: (c, I) => headF(c, I.J, () => { const L = locks(I.A, I.d, [[-36, 112, 40, 0.1, 46, -6], [-7, 150, 48, 0.12, 46, 0], [22, 166, 50, 0.16, 46, 8], [50, 152, 48, 0.18, 46, 12], [78, 122, 42, 0.16, 46, 12]]); spikes(c, L, BL.col); spikes(c, slim(L, 0.84, 0.42), BL.lit); }),
    head: (c, I) => { headF(c, I.J, () => spikes(c, locks(I.A, I.d, [[-46, 50, 34, 0.12, 48, -8], [-20, 78, 42, 0.14, 48, -4], [6, 98, 46, 0.16, 48, 2], [32, 104, 46, 0.18, 48, 8], [58, 92, 42, 0.18, 48, 12], [84, 74, 38, 0.16, 48, 10], [110, 52, 32, 0.12, 48, 4]]), '#0b0c11')); scarf(c, I.J, BL.col, BL.dark); },
    arm: (c, I, q) => cuff(c, I, q, { col: BL.col, lit: BL.lit, dark: BL.dark, fin: [[0.62, 52, 24], [0.34, 40, 22]] }) };

  // ================================================================ GREEN — two curved blades from the forearms
  const GR = { col: '#27b84a', lit: '#b4f5c0', dark: '#11702a' };
  const sabre = (c, I, q) => { const { J } = I; bone(c, J['e' + q], J['h' + q], J.f, J.s, (c, L) => { c.beginPath(); c.moveTo(L * 0.3, 14); c.quadraticCurveTo(L + 90, 58, L + 236, -34); c.quadraticCurveTo(L + 84, 18, L * 0.42, -12); c.closePath(); c.fillStyle = GR.col; c.fill(); c.beginPath(); c.moveTo(L * 0.62, 13); c.quadraticCurveTo(L + 92, 42, L + 226, -30); c.quadraticCurveTo(L + 84, 20, L * 0.7, -2); c.closePath(); c.fillStyle = '#eafff0'; c.fill(); }); };
  const tipOf = (J, q, u = 1) => { const e = J['e' + q], w = J['h' + q], a = Math.atan2(w[1] - e[1], w[0] - e[0]), x = (B.FA + 236 * u) * J.s, y = lerp(20, -34, u) * -J.s * J.f; return [e[0] + Math.cos(a) * x - Math.sin(a) * y, e[1] + Math.sin(a) * x + Math.cos(a) * y]; };
  CAST.GREEN = { body: '#0b0d0c', eye: '#dfffe6', col: GR.col, lit: GR.lit, dark: GR.dark, trace: { h: GR.col }, tipOf,
    ropes: [{ n: 8, len: 196, at: (J) => [J.P[0] - J.f * 16 * J.s, J.P[1] - 10 * J.s], dir: away(44), stiff: 0.25, g: 1.0, wave: 1.6, seed: 2, back: 22 }, { n: 8, len: 160, at: (J) => [J.P[0] - J.f * 14 * J.s, J.P[1] - 4 * J.s], dir: away(70), stiff: 0.25, g: 1.15, wave: 1.4, seed: 5, back: 16 }],
    behind: (c, I) => { sabre(c, I, 'L'); strip(c, I.R[0], tail(17 * I.s), GR.col, {}); strip(c, I.R[1], tail(16 * I.s), GR.dark, {}); },
    hairBack: (c, I) => headF(c, I.J, () => { const L = locks(I.A, I.d, [[8, 118, 34, 0.2, 48, 14], [34, 140, 36, 0.24, 48, 22], [62, 132, 34, 0.22, 48, 22], [90, 98, 28, 0.18, 48, 14]]); spikes(c, L, GR.col); spikes(c, slim(L, 0.82, 0.4), GR.lit); }),
    head: (c, I) => headF(c, I.J, () => spikes(c, locks(I.A, I.d, [[-26, 46, 34, 0.12, 48, -2], [0, 74, 42, 0.2, 48, 8], [26, 94, 44, 0.24, 48, 18], [52, 98, 42, 0.24, 48, 22], [80, 84, 38, 0.22, 48, 20], [106, 60, 30, 0.16, 48, 10]]), '#0b0d0c')),
    chest: (c, I) => { chestF(c, I.J, () => spikes(c, [[-22, 6, -2.5, 66, 26, -8], [-26, 22, -2.95, 58, 24, -8], [24, 4, -0.62, 50, 24, 8]], GR.col)); const J = I.J, s = I.s; const a = Math.atan2(J.C[1] - J.P[1], J.C[0] - J.P[0]), ux = Math.cos(a), uy = Math.sin(a), bx = J.P[0] + ux * 14 * s, by = J.P[1] + uy * 14 * s; line(c, [[bx - uy * 24 * s, by + ux * 24 * s], [bx + uy * 24 * s, by - ux * 24 * s]], 16 * s, GR.col); },
    arm: (c, I, q) => { if (q === 'R') sabre(c, I, q); cuff(c, I, q, { col: GR.col, lit: GR.lit, dark: GR.dark, from: 0.3 }); },
    swish: (c, A, t0, t1) => { for (const q of ['R', 'L']) { const N = 12, X = [], Y = [], Z = []; let L = 0; for (let i = 0; i <= N; i++) { const u = i / N, J = A.at(lerp(t0 - 0.3 * (t1 - t0), t1, u)), a = tipOf(J, q, 1.02); if (i) L += Math.hypot(a[0] - X[i - 1][0], a[1] - X[i - 1][1]); X.push(a); Y.push(tipOf(J, q, lerp(1.02, 0.42, Math.pow(u, 1.2)))); Z.push(tipOf(J, q, lerp(1.02, 0.84, u))); } if (L < 190 * A.s) continue;
      for (const [E, a0, a1] of [[Y, 0, 0.42], [Z, 0.25, 0.95]]) { const g = c.createLinearGradient(X[0][0], X[0][1], X[N][0], X[N][1]); g.addColorStop(0, `rgba(238,255,243,${a0})`); g.addColorStop(1, `rgba(250,255,252,${a1})`); poly(c, X.concat(E.slice().reverse())); c.fillStyle = g; c.fill(); } } } };

  // ================================================================ RAVEN — taller, charcoal, red-black blades on head, shoulders and forearms, core, floating chains
  const RV = { body: '#30282c', col: '#c3202e', lit: '#ff6b5c', dark: '#5d0f18', ink: '#17090d' };
  const plate = (c, L, edge = 7) => { c.lineJoin = 'round'; c.beginPath(); for (const b of L) (Array.isArray(b) ? spike(c, ...b) : b(c)); c.lineWidth = edge; c.strokeStyle = RV.col; c.stroke(); c.fillStyle = RV.ink; c.fill(); };
  const chain = (c, P, w, col, dark, tip, off = 0) => { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const T = L[L.length - 1], at = (g) => { let i = 1; while (i < L.length - 1 && L[i] < g) i++; const u = clamp((g - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]), 0, 1), a = P[i - 1], b = P[i]; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), Math.atan2(b[1] - a[1], b[0] - a[0])]; }; c.lineCap = 'round';
    const st = w * 1.6, n = Math.floor(T / st - off); for (const ps of [0, 1]) for (let i = 0; i < n; i++) { if (i % 2 !== ps) continue; const p = at((i + 0.5 + off) * st); c.save(); c.translate(p[0], p[1]); c.rotate(p[2]); c.beginPath(); if (ps) { c.moveTo(-w * 0.75, 0); c.lineTo(w * 0.75, 0); c.lineWidth = w * 0.6; c.strokeStyle = dark; } else { c.ellipse(0, 0, w, w * 0.6, 0, 0, TAU); c.lineWidth = w * 0.52; c.strokeStyle = col; } c.stroke(); c.restore(); }
    if (tip !== 0) { const p = at(T), q = w * 1.05; c.save(); c.translate(p[0], p[1]); c.rotate(p[2]); poly(c, [[-q, 0], [-q * 0.4, -q * 1.4], [q * 0.3, -q * 0.9], [q * 4.6, 0], [q * 0.3, q * 0.9], [-q * 0.4, q * 1.4]]); c.fillStyle = dark; c.fill(); c.lineWidth = w * 0.4; c.strokeStyle = col; c.stroke(); c.restore(); } };
  Object.assign(Q.draw, { chain, cuff, scarf, back, away, wide, tail, plate });
  const homeOf = Q.draw.homeOf = (ang, len, bend, sd) => (J, i, u, t) => { const a = (ang + bend * u + 9 * Math.sin(t * 1.5 - u * 2.6 + sd)) * RAD, s = J.s; return [J.S[0] - J.f * (18 + Math.cos(a) * len * u) * s, J.S[1] + 26 * s - Math.sin(a) * len * u * s]; };
  // option out: (t) => 0..1 = the red light in him goes out (spikes and armour stay)
  const RV1 = Object.assign({ two: '#a3202b', eye: '#ff3038', dot: '#ffd6cc' }, RV), OUT = { col: '#4b363b', lit: '#5a444a', dark: '#241a1d', two: '#40302f', eye: '#1c1417', dot: '#241a1d' }, hx = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), k)).toString(16).padStart(2, '0')).join(''); Object.assign(RV, { two: RV1.two, dot: RV1.dot });
  const dim = (I) => { const o = I && I.A.o.out, k = o ? clamp(o(I.A.sc.warp[I.d]), 0, 1) : 0; for (const q of ['col', 'lit', 'dark', 'two', 'dot']) RV[q] = k ? hx(RV1[q], OUT[q], k) : RV1[q]; if (o) I.A.o.eye = hx(RV1.eye, OUT.eye, k); };
  CAST.RAVEN = { s: 1.13, body: RV.body, eye: '#ff3038', eyeO: { k: 1.12, x: 20 }, col: RV.col, lit: RV.lit, dark: RV.dark, trace: { h: RV.col },
    ropes: [[74, 330, -34, 1], [40, 350, -30, 2.2], [8, 340, 18, 3.4], [-22, 300, 26, 4.6]].map(([a, l, b, sd]) => ({ n: 10, len: l, at: back(-20, 24), dir: (J) => (J.f > 0 ? 180 + a : -a), stiff: 0.15, g: 0.35, drag: 0.9, wave: 1.1, seed: sd * 3, home: homeOf(a, l, b, sd), pull: 0.022 })),
    behind: (c, I) => { dim(I); I.R.forEach((r, i) => chain(c, r, 9.5 * I.s, i % 2 ? RV.two : RV.col, RV.dark, 1)); }, front: () => dim(),
    hairBack: () => {},
    head: (c, I) => headF(c, I.J, () => plate(c, locks(I.A, I.d, [[-20, 46, 26, 0.18, 52, 6], [6, 74, 30, 0.2, 52, 14], [32, 104, 34, 0.2, 52, 20], [58, 98, 32, 0.2, 52, 20], [84, 72, 28, 0.2, 52, 18], [110, 46, 22, 0.18, 52, 14]]), 6)),
    chest: (c, I) => { chestF(c, I.J, () => { const w = I.A.sway[I.d][1] * 0.12; plate(c, [[-28, 6, -2.62 + w, 92, 34, -14], [-36, 26, -3.0 + w, 74, 32, -12], [30, 2, -0.66 - w, 74, 32, 12], [34, 20, -0.24 - w, 58, 28, 8], (g) => { g.moveTo(-40, -8); g.quadraticCurveTo(0, -24, 42, -10); g.quadraticCurveTo(50, 18, 30, 34); g.quadraticCurveTo(0, 22, -32, 36); g.quadraticCurveTo(-52, 16, -40, -8); g.closePath(); }], 6); });
      const J = I.J, s = I.s, x = lerp(J.S[0], J.C[0], 0.62), y = lerp(J.S[1], J.C[1], 0.62); c.beginPath(); c.arc(x, y, 15 * s, 0, TAU); c.fillStyle = RV.col; c.fill(); c.beginPath(); c.arc(x, y, 7 * s, 0, TAU); c.fillStyle = RV.dot; c.fill(); },
    arm: (c, I, q) => bone(c, I.J['e' + q], I.J['h' + q], I.f, I.s, (c, L) => { plate(c, [[L * 0.66, 20, Math.PI - 0.6, 52, 24, -6], [L * 0.36, 22, Math.PI - 0.55, 66, 28, -8], [L * 0.5, -20, Math.PI + 0.55, 44, 22, 6], (g) => { g.moveTo(-2, -26); g.quadraticCurveTo(L * 0.4, -40, L * 0.86, -30); g.lineTo(L * 0.94, 0); g.lineTo(L * 0.86, 30); g.quadraticCurveTo(L * 0.4, 40, -2, 26); g.closePath(); }], 6); c.beginPath(); c.moveTo(L * 0.14, 0); c.lineTo(L * 0.42, -8); c.lineTo(L * 0.54, 7); c.lineTo(L * 0.8, 0); c.lineWidth = 6; c.lineCap = 'round'; c.strokeStyle = RV.lit; c.stroke(); }) };
  // plain figure for tests
  CAST.PLAIN = { body: '#0b0c11', ropes: [] };
})(typeof window !== 'undefined' ? window : globalThis);
