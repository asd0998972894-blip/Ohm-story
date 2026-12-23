/* STICKMAN ANIME BATTLE SERIES — legs that really step (EP.3 onwards). Guide: ../MOTION_GUIDE.md section 5
 *
 * Load after powers.js and before action.js. X.fight() uses it for every actor by itself; a page without it (EP.1) looks exactly as before.
 *
 * The rule: a body never travels on legs that keep one shape. At any moment each foot is
 *   PLANTED  fixed to one spot of the floor (the hip moves over it, the leg is solved with IK), or
 *   SWINGING on its way to the next spot, or
 *   FREE     in the air, the leg follows the pose.
 *
 * How to steer it: extra.go on the key you travel TO.  [t, pose, x, air, rot, ease, { go: 'walk' }]
 *   go: 'walk'  steps of about 165 units, 0.4 s each       { n: number of steps, far: true = already walking when the scene starts }
 *   go: 'run'   bounds: load → push → both feet off the floor → land. About 800 units, 0.27 s each       { n: number of bounds, hop: extra height }
 *   go: 'step'  one short step per foot
 *   go: 'skid'  both feet drag over the floor (thrown back, braking). The only case in which a foot may slide
 *   go: 'fly'   in the air, legs kick
 * Without `go` it is chosen from the distance and the speed. Hurt poses (h...) stagger: the body is hit first, the feet catch up after it.
 * Distances are in body units (a hero is 640 tall); the villain's scale is handled by the scene system.
 */
(function (G) {
  'use strict';
  const X = G.Series, S = G.Stickman, M = G.StickMotion, R = G.StickRig, B = S.B, { clamp, lerp } = X;
  const RL = ['R', 'L'], other = (s) => (s === 'R' ? 'L' : 'R'), DEG = 180 / Math.PI, FL = B.LIMB_W / 2, REACH = B.THIGH + B.SHIN - 1.5;
  const sm = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, mix = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
  const poseOf = (p) => (typeof p === 'string' ? S.POSES[p] : p), flat = (r) => Math.abs((r || 0) - Math.round((r || 0) / 360) * 360) < 6;
  // smooth line through [t, v] points that never overshoots them
  const curve = (P) => { const n = P.length, T = new Array(n).fill(0); for (let i = 1; i < n - 1; i++) { const h0 = P[i][0] - P[i - 1][0], h1 = P[i + 1][0] - P[i][0]; if (h0 <= 0 || h1 <= 0) continue; const d0 = (P[i][1] - P[i - 1][1]) / h0, d1 = (P[i + 1][1] - P[i][1]) / h1; if (d0 * d1 > 0) { const w0 = 2 * h1 + h0, w1 = h1 + 2 * h0; T[i] = (w0 + w1) / (w0 / d0 + w1 / d1); } }
    return (t) => { if (t <= P[0][0]) return P[0][1]; if (t >= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (P[i + 1][0] <= t) i++; const h = P[i + 1][0] - P[i][0], w = (t - P[i][0]) / h, w2 = w * w, w3 = w2 * w; return (2 * w3 - 3 * w2 + 1) * P[i][1] + (w3 - 2 * w2 + w) * h * T[i] + (3 * w2 - 2 * w3) * P[i + 1][1] + (w3 - w2) * h * T[i + 1]; }; };
  const line = (P) => (t) => { if (t <= P[0][0]) return P[0][1]; for (let i = 0; i < P.length - 1; i++) if (t < P[i + 1][0]) return lerp(P[i][1], P[i + 1][1], (t - P[i][0]) / (P[i + 1][0] - P[i][0])); return P[P.length - 1][1]; };

  // ================================================================ feet that can point and tilt, knees that stay crisp while stepping
  // pose.toes = { R: [forward, down], L: [...] } (default: R forward, L backward, flat)
  const joints0 = R.joints, sil0 = R.silhouette;
  R.joints = (st) => { const W = joints0(st), q = st.pose.toes; if (q) { const a = (st.rot || 0) / DEG, cs = Math.cos(a), sn = Math.sin(a); for (const s of RL) W['t' + s] = [W['a' + s][0] + (q[s][0] * cs - q[s][1] * sn) * W.sx, W['a' + s][1] + q[s][0] * sn + q[s][1] * cs]; } return W; };
  // while walking or running the legs are drawn as two straight bones with a real knee (pose.loco 0..1); everything else keeps the rubbery limbs of rig.js
  R.silhouette = (c, W, Wp, pose, color, grow = 0, dk) => {
    const g = pose.loco || 0; if (!g) return sil0(c, W, Wp, pose, color, grow, dk);
    const drag = (k, amt) => { if (!Wp) return [0, 0]; const dx = W[k][0] - Wp[k][0], dy = W[k][1] - Wp[k][1], L = Math.hypot(dx, dy); return L < 4 ? [0, 0] : [-dx / L * Math.min(1, L / 120) * amt * 38, -dy / L * Math.min(1, L / 120) * amt * 38]; };
    const ctrl = (a, m, b, k) => [m[0] + k * (m[0] - (a[0] + b[0]) / 2), m[1] + k * (m[1] - (a[1] + b[1]) / 2)];
    c.strokeStyle = c.fillStyle = color; c.lineCap = c.lineJoin = 'round'; c.beginPath();
    for (const s of ['L', 'R']) {
      const a = drag('h' + s, lerp(1, 0.35, g)), e = ctrl(W.S, W['e' + s], W['h' + s], 0.42); c.moveTo(W.S[0], W.S[1]); c.quadraticCurveTo(e[0] + a[0], e[1] + a[1], W['h' + s][0], W['h' + s][1]);
      const b = drag('a' + s, 0.7 * (1 - g)), q = ctrl(W.P, W['k' + s], W['a' + s], 0.42), k = mix([q[0] + b[0], q[1] + b[1]], W['k' + s], g), u = 0.66 * g, A = W['a' + s], p = mix(W.P, k, u), r = mix(A, k, u);
      c.moveTo(W.P[0], W.P[1]); c.lineTo(p[0], p[1]); c.quadraticCurveTo(k[0], k[1], r[0], r[1]); c.lineTo(A[0], A[1]); c.lineTo(W['t' + s][0], W['t' + s][1]);
    }
    c.lineWidth = B.LIMB_W + grow * 2; c.stroke();
    const y = [lerp(2 * W.C[0] - (W.P[0] + W.N[0]) / 2, W.C[0], 0.5), lerp(2 * W.C[1] - (W.P[1] + W.N[1]) / 2, W.C[1], 0.5)]; c.beginPath(); c.moveTo(W.P[0], W.P[1]); c.quadraticCurveTo(y[0], y[1], W.N[0], W.N[1]); c.lineTo(W.H[0], W.H[1]); c.lineWidth = B.TORSO_W + grow * 2; c.stroke();
    c.beginPath(); c.arc(W.H[0], W.H[1], B.HEAD_R + grow, 0, Math.PI * 2); c.fill();
    for (const s of ['L', 'R']) { const h = W['h' + s], e = W['e' + s], dx = h[0] - e[0], dy = h[1] - e[1], L = Math.hypot(dx, dy) || 1; c.beginPath(); c.arc(h[0] + dx / L * 5, h[1] + dy / L * 5, ((pose.hands || {})[s] === 'open' ? 14 : B.FIST_R) + grow, 0, Math.PI * 2); c.fill(); }
  };
  const TOE0 = { R: [B.FOOT, 0], L: [-B.FOOT, 0] }, toe = (pitch) => [Math.cos(pitch / DEG) * B.FOOT, Math.sin(pitch / DEG) * B.FOOT]; // pitch: + = toe down
  // a foot in the air may not brush the floor: if this leg would put it lower than h, the knee bends until it does not
  const lift = (v, H, h) => { const a = v[0] / DEG, b = v[1] / DEG, y = B.THIGH * Math.cos(a) + B.SHIN * Math.cos(b); return H - y < h ? M.legIK(B.THIGH * Math.sin(a) + B.SHIN * Math.sin(b), H - h) : v; };
  const lowOf = (pose) => -joints0({ pose, x: 0, air: 0, rot: 0, facing: 1 }).P[1];     // hip height of a pose that stands on the floor

  // ================================================================ tables measured from the reference (section 5 of the guide)
  // WALK, one step, u = 0 (the other foot has just landed) … 1 (this foot lands): way covered, height of the ankle, tilt of the foot
  const WS = curve([[0, 0], [0.12, 0.004], [0.3, 0.04], [0.5, 0.27], [0.7, 0.585], [0.88, 0.9], [1, 1]]), WH = curve([[0, 0.4], [0.14, 0.62], [0.32, 1], [0.5, 0.94], [0.7, 0.42], [0.88, 0.24], [1, 0]]), WT = curve([[0, 30], [0.14, 44], [0.32, 54], [0.52, 40], [0.72, 8], [0.88, -16], [1, -10]]);
  // RUN, one leg, q = 0 foot lands · 0.36 leaves the floor · 1 other foot lands · 1.36 other foot leaves · 2 lands again: thigh and shin (deg)
  const TH = curve([[0.36, 12], [0.48, -24], [0.68, -51], [0.9, -64], [1.02, -65], [1.14, -61], [1.26, -50], [1.36, -30], [1.48, 6], [1.62, 52], [1.78, 82], [1.9, 80], [2, 72]]);
  const SH = curve([[0.36, -57], [0.48, -42], [0.68, -53], [0.9, -73], [1.02, -78], [1.14, -73], [1.26, -78], [1.36, -90], [1.48, -106], [1.62, -88], [1.78, -66], [1.9, -14], [2, -4]]);
  const TT = curve([[0.36, 72], [0.5, 34], [0.68, 18], [1, 22], [1.36, 34], [1.7, 46], [1.88, 82], [2, 94]]);     // foot direction, measured from the shin
  const AU = curve([[0, -72], [0.2, -22], [0.36, 18], [0.5, 46], [0.68, 64], [0.9, 58], [1.1, 38], [1.25, 0], [1.36, -36], [1.5, -80], [1.7, -106], [1.9, -94], [2, -72]]);
  const AF = curve([[0, -40], [0.2, 52], [0.36, 112], [0.5, 142], [0.68, 156], [0.9, 142], [1.1, 110], [1.25, 58], [1.36, 8], [1.5, -52], [1.7, -88], [1.9, -74], [2, -40]]);
  const LEAN = curve([[0, 48], [0.12, 57], [0.25, 62], [0.36, 60], [0.5, 52], [0.7, 46], [0.9, 45], [1, 48]]);
  X.curve = curve; X.LOCO = { TH, SH, AU, AF, LEAN, WS, WH, WT };

  // ================================================================ the planner
  X.legs = (trk, ks, o = {}) => {
    const K = ks.slice().sort((a, b) => a.t - b.t).map((k) => { const P = poseOf(k.pose); return Object.assign({}, k, { P, name: typeof k.pose === 'string' ? k.pose : '', air: k.air || 0, rot: k.rot || 0, W: joints0({ pose: Object.assign({}, P, { curl: (P.curl || 0) + (k.curl || 0) }), x: k.x, air: k.air || 0, rot: k.rot || 0, facing: k.facing }) }); });
    const ground = (k) => k.air <= 1 && flat(k.rot);
    K.forEach((k, i) => { const n = K[i + 1]; if (n && n.t - k.t < 0.002) k.go = k.held = k.snapped = k.n = undefined; });   // the copy in front of a 'cut'
    for (const k of K) { k.ok = ground(k); k.F = {}; for (const s of RL) { const a = k.W['a' + s], on = k.ok && -a[1] < FL + 20; k.F[s] = on ? { x: a[0], h: -a[1] } : { free: true, x: a[0], h: -a[1] }; } k.hurt = k.hurt === undefined ? /^h[A-Z]/.test(k.name) : k.hurt; }
    const TL = { R: [], L: [] }, BD = [], cur = {}, hx = (t) => trk(t).x, STEPS = [], SKID = [];
    const put = (s, q) => { const L = TL[s], p = L[L.length - 1]; if (p && q.t0 < p.t1) q.t0 = p.t1; if (q.t1 < q.t0) q.t1 = q.t0; L.push(q); cur[s] = q.to; };
    for (const s of RL) put(s, { t0: -1e9, t1: -1e9, to: K[0].F[s] });
    // one swing of foot s to world spot F, during [t0, t1]
    const swing = (s, F, t0, t1, q = {}) => { const from = cur[s], len = from.free ? 200 : Math.abs(F.x - from.x); put(s, Object.assign({ t0, t1, from, to: F, lift: clamp(len * 0.24, 16, 84) }, q)); if (!F.free) STEPS.push([s, t0, t1, F.x]); };

    // ---------------------------------------------------------- after a blow: the body has been thrown, now the feet catch up (one by one, never before the blow)
    const settle = (a, end) => {
      if (!a.late) return; const late = (s, t) => a.F[s].x + hx(t) - a.x; let tt = a.t + 0.012;
      const e = RL.filter((s) => !a.F[s].free).map((s) => ({ s, e: Math.abs(late(s, Math.min(end, a.t + 0.12)) - cur[s].x) + (cur[s].free ? 400 : 0) })).filter((q) => q.e > 34).sort((p, q) => q.e - p.e);
      e.forEach((q, i) => { const dur = clamp(0.05 + q.e / 2600, 0.06, 0.12); if (tt + 0.05 > end || (i && end - tt < 0.075)) return; const te = Math.min(end, tt + dur); swing(q.s, { x: late(q.s, te), h: a.F[q.s].h }, tt, te); tt = te - 0.03; });
    };

    // ---------------------------------------------------------- short steps
    const step = (a, b, snap) => {
      const t0 = a.t, t1 = b.t, dx = b.x - a.x, d = Math.sign(dx) || a.facing, span = t1 - t0, need = [];
      if (a.late) { settle(a, t1 - (snap ? 0.02 : 0)); if (b.hurt && snap) { b.late = true; return; } }
      if (b.hurt && snap && !b.F.R.free && !b.F.L.free) { b.late = true; return; }
      const tol = snap ? 24 : 70;
      for (const s of RL) { const F = b.F[s], c = cur[s]; if (F.free) { if (!c.free) put(s, { t0: snap ? t1 - 0.05 : t0 + span * 0.15, t1: snap ? t1 - 0.01 : t1, from: c, to: F }); continue; } const e = c.free ? 1e3 : Math.abs(F.x - c.x), H = -b.W.P[1], far = !c.free && Math.hypot(c.x - b.x, H - c.h) > REACH + 5; if (e > tol || far) need.push({ s, F, l: (F.x - b.x) * d }); }
      if (!need.length) return;
      need.sort((p, q) => p.l - q.l);                                                     // the foot behind goes first (gather), the front foot lands with the blow
      if (need.length === 1) { const w = clamp(span * 0.6, 0.05, snap ? 0.12 : 0.24), te = snap ? t1 : Math.min(t1, t0 + Math.max(w, span * 0.6)); swing(need[0].s, need[0].F, te - w, te); }
      else if (Math.abs(dx) < 60 && snap) for (const q of need) swing(q.s, q.F, t1 - Math.min(span, 0.07), t1);   // same place, new stance: a small hop
      else { const w = snap ? clamp(span * 0.45, 0.05, 0.1) : Math.min(0.24, span * 0.55), T1 = snap ? t1 : Math.min(t1, t0 + Math.max(2 * w, span * 0.7)); swing(need[0].s, need[0].F, Math.max(t0 + 0.01, T1 - 1.75 * w), T1 - 0.6 * w); swing(need[1].s, need[1].F, T1 - w, T1);
        if (snap && Math.abs(dx) > 25) { const g0 = Math.max(t0 + 0.01, T1 - 1.75 * w); BD.push({ t0: g0, t1, f: (t, st, q) => { const u = (t - g0) / (t1 - g0); st.x += (b.x - st.x) * 0.45 * sm(u * 1.6); q.H += Math.min(34, 12 + Math.abs(dx) * 0.2) * Math.sin(Math.PI * clamp(u, 0, 1)); } }); } }
    };

    // ---------------------------------------------------------- walk
    const walk = (a, b) => {
      const t0 = a.t, t1 = b.t, dx = b.x - a.x, d = Math.sign(dx) || 1, D = Math.abs(dx), T = t1 - t0, n = Math.max(2, b.n || clamp(Math.round(T / 0.4), Math.ceil(D / 215 + 0.6), Math.max(2, Math.floor(D / 80 + 0.6)))), L = D / (n - 0.6), back = d * a.facing < 0;
      const w = Array.from({ length: n }, (_, i) => (i === 0 ? (b.far ? 1 : 0.8) : i === n - 1 ? 0.6 : 1)), sum = w.reduce((p, q) => p + q, 0), hp = [a.x], tt = [t0]; for (let i = 0; i < n; i++) { hp.push(hp[i] + dx * w[i] / sum); tt.push(tt[i] + T * (0.86 + 0.14 * (i > 0 && i < n - 1)) / (n * 0.86 + 0.14 * (n - 2))); } hp[n] = b.x; tt[n] = t1;
      const first = (cur.R.x - cur.L.x) * d > 0 ? 'L' : 'R', who = (k) => (k % 2 ? first : other(first)), LL = (k) => Math.abs(hp[k] - hp[k - 1]);
      const P = [{ R: cur.R.free ? a.F.R : cur.R, L: cur.L.free ? a.F.L : cur.L }]; for (let k = 1; k <= n; k++) { const q = Object.assign({}, P[k - 1]), s = who(k); q[s] = k >= n - 1 && !b.F[s].free ? b.F[s] : { x: hp[k] + d * 0.42 * L, h: FL }; P.push(q); STEPS.push([s, tt[k - 1], tt[k], q[s].x]); }
      const hip = curve(tt.map((t, i) => [t, hp[i]])), idx = (t) => { let k = 1; while (k < n && tt[k] <= t) k++; return k; }, ph = (t) => { const k = idx(t), u = clamp((t - tt[k - 1]) / (tt[k] - tt[k - 1]), 0, 1); return [k, u, u - 0.42 * Math.sin(4 * Math.PI * u) / (4 * Math.PI)]; };
      const Ha = -a.W.P[1], Hb = -b.W.P[1], H0 = Math.min(291, Math.sqrt(Math.max(1e4, 297 * 297 - Math.pow(0.42 * L, 2)))) + FL, ends = (t) => [sm((t - t0) / (b.far ? 0.01 : 0.22)), sm((t1 - t) / 0.24)];
      BD.push({ t0, t1, f: (t, st, q) => { const [k, u, v] = ph(t), [i0, i1] = ends(t), g = Math.min(i0, i1), c = who(k) === 'L' ? 1 : -1, sw = -Math.cos(Math.PI * v) * c * (k === 1 && !b.far ? 0.4 + 0.6 * u : 1), p = st.pose, up = 1 - Math.cos(2 * Math.PI * v), am = clamp(L / 165, 0.5, 1.1);
        st.x = hip(t) - d * 0.42 * L * Math.sin(4 * Math.PI * u) / (4 * Math.PI) * Math.min(1, k === 1 || k === n ? 0.5 : 1); q.H = lerp(lerp(Ha, lerp(H0, 296.5 + FL, sm(v / 0.3) * sm((1 - v) / 0.3)), sm((t - t0) / (tt[1] - t0))), Hb, 1 - sm((t1 - t) / (tt[n] - tt[n - 1])));
        const arm = (m) => { const y = m * am; return [(y > 0 ? 17 : 38) * y, (y > 0 ? 24 : 30) * y + 8]; }; p.armR = mix(p.armR, arm(sw), g); p.armL = mix(p.armL, arm(-sw), g); p.lean = lerp(p.lean, back ? 1 : 12 - 3.5 * up, g); p.curl = lerp(p.curl || 0, 8 - 2 * up, g); q.g = Math.max(q.g, g); } });
      for (const s of RL) { let last = 0; for (let k = 1; k <= n; k++) if (who(k) === s) last = k; const lift0 = (k) => clamp(Math.abs(P[k][s].x - P[k - 1][s].x) / 330, 0.45, 1.05);
        put(s, { t0, t1, to: P[n][s], fn: (t, st) => { const [k, , v] = ph(t), i0 = who(1) === s ? 1 : 2, turn = (k < i0 ? 0 : k === i0 ? sm((v - 0.1) / 0.5) : 1) * (k > last ? 0 : k === last ? 1 - sm((v - 0.55) / 0.4) : 1), TO = (pitch) => mix(TOE0[s], toe(pitch), turn);
          if (who(k) === s) { const A = P[k - 1][s], Z = P[k][s], g = lift0(k), pit = WT(v) * g, tp = v < 0.14 ? B.FOOT * (1 - Math.cos(pit / DEG)) : 0; return { x: lerp(A.x, Z.x, WS(v)) + tp * d, h: lerp(A.h, Z.h, v) + WH(v) * 46 * g, toe: TO(pit) }; }
          const Z = P[k][s], next = k < n, r = next ? sm((v - 0.66) / 0.34) : 0, pit = 30 * r * lift0(Math.min(n, k + 1)) - 10 * (k > 1 ? 1 - sm(v / 0.14) : 0); return { x: Z.x + (1 - Math.cos(pit / DEG)) * B.FOOT * d * r, h: Z.h + Math.max(0, Math.sin(pit / DEG)) * B.FOOT * 1.2, toe: TO(pit), on: true }; } }); }
    };

    // ---------------------------------------------------------- run: bounds with both feet off the floor
    const run = (a, b) => {
      const t0 = a.t, t1 = b.t, dx = b.x - a.x, d = Math.sign(dx) || 1, T = t1 - t0, at = (s) => (cur[s].free ? a.F[s].x : cur[s].x), n = Math.max(1, b.n || Math.round(Math.abs(dx) / 820));
      const lead = !b.F.R.free || !b.F.L.free ? (!b.F.R.free && (b.F.L.free || (b.F.R.x - b.F.L.x) * d > 0) ? 'R' : 'L') : (b.P.legR[0] - b.P.legL[0]) > 0 ? 'R' : 'L', push = n % 2 ? other(lead) : lead, who = (k) => (k % 2 ? other(push) : push);
      const u0 = T / (0.8 + 0.55 * (n - 1) + n), X0 = at(push), Xn = b.F[lead].free ? b.x + d * 150 : b.F[lead].x, LB = Math.abs(Xn - X0) / n, k0 = clamp(LB / 600, 0.35, 1), off = 95 * k0, con = 130 * k0, C = [t0], O = [t0 + 0.8 * u0], Q = [X0];
      for (let k = 1; k <= n; k++) { C[k] = O[k - 1] + u0; if (k < n) O[k] = C[k] + 0.55 * u0; Q[k] = lerp(X0, Xn, k / n); } C[n] = t1;
      const lay = clamp(off, (a.x - X0) * d + 26, 268), xs = [[t0, a.x], [O[0], X0 + d * lay]], Ha = -a.W.P[1], Hb = -b.W.P[1], hop = 70 * clamp(u0 / 0.16, 0.3, 1.25) + (b.hop || 0), top0 = Math.min(238, Math.sqrt(Math.max(0, REACH * REACH - lay * lay)) + 34), hs = [[t0, Ha], [lerp(t0, O[0], 0.5), Math.min(Ha, 178, top0)], [O[0], top0]];
      for (let k = 1; k <= n; k++) { hs.push([lerp(O[k - 1], C[k], 0.46), 238 + hop]); if (k < n) { xs.push([C[k], Q[k] - d * con], [O[k], Q[k] + d * off]); hs.push([C[k], 212], [lerp(C[k], O[k], 0.42), 172], [O[k], 240]); STEPS.push([who(k), O[k - 1], C[k], Q[k]]); } } xs.push([t1, b.x]); hs.push([t1, Hb]);
      const hip = curve(xs), hh = curve(hs), PH = {};
      for (const s of RL) { const p = [], beh = (at(s) - a.x) * d < 0; if (s === push) { p.push([t0, 0.1], [O[0], 0.36]); for (let k = 1; k <= n; k++) p.push([C[k], k % 2 ? 1 : 2]), k < n && p.push([C[k] + 1e-6, k % 2 ? 1 : 0], [O[k], k % 2 ? 1.36 : 0.36]); } else { p.push([t0, beh ? 1.1 : 1.46], [O[0], beh ? 1.36 : 1.56]); for (let k = 1; k <= n; k++) p.push([C[k], k % 2 ? 2 : 1]), k < n && p.push([C[k] + 1e-6, k % 2 ? 0 : 1], [O[k], k % 2 ? 0.36 : 1.36]); } PH[s] = line(p); }
      const g = (t) => Math.min(sm((t - t0) / Math.min(0.07, T * 0.3)), sm((t1 - t) / Math.min(0.075, T * 0.3))), beat = (t) => { let k = 0; while (k < n - 1 && C[k + 1] <= t) k++; return t < O[k] ? 0.36 * (t - C[k]) / (O[k] - C[k]) : 0.36 + 0.64 * (t - O[k]) / (C[k + 1] - O[k]); };
      BD.push({ t0, t1, run: true, f: (t, st, q) => { const w = g(t), p = st.pose; st.x = hip(t); st.facing = d; q.H = hh(t); q.own = true; q.g = Math.max(q.g, w); p.lean = lerp(p.lean, LEAN(beat(t)), w); p.curl = lerp(p.curl || 0, 4, w); for (const s of RL) { const v = PH[s](t); p['arm' + s] = mix(p['arm' + s], [AU(v), AF(v)], w); } p.hands = w > 0.5 ? { R: 'fist', L: 'fist' } : p.hands; } });
      for (const s of RL) { // stances of this foot: [from, to, spot]
        const Z = []; if (s === push) Z.push([t0, O[0], X0]); for (let k = 1; k < n; k++) if (who(k) === s) Z.push([C[k], O[k], Q[k]]); const from0 = cur[s], beh = (at(s) - a.x) * d < 0, end = b.F[s];
        put(s, { t0, t1, to: end, fn: (t, st, H, base) => { const f = st.facing, ik = (x, h) => M.legIK((x - st.x) * f, H - h), z = Z.find((q) => t >= q[0] && t <= q[1]);
          if (z) { const r = (z[2] - st.x) * d, pit = 48 * sm((-r + 10) / 90), up = Math.sin(pit / DEG) * B.FOOT; return { a: ik(z[2] + d * (1 - Math.cos(pit / DEG)) * B.FOOT, FL + up), toe: toe(pit), on: true, x: z[2], h: FL }; }
          const q = PH[s](t); let v = [TH(q), SH(q)], tt = (SH(q) + TT(q)) / DEG, ty = [Math.sin(tt) * B.FOOT, Math.cos(tt) * B.FOOT];
          let prev = null, next = null; for (const y of Z) { if (y[1] <= t) prev = y; if (y[0] >= t && !next) next = y; }
          if (prev) v = mix(ik(prev[2], FL + 24), v, sm((t - prev[1]) / Math.min(0.045, 0.3 * u0))); else if (s !== push) { const w = sm((t - t0) / ((beh ? 1.5 : 1.1) * (O[0] - t0))); v = mix(from0.free ? base : ik(from0.x, from0.h), v, w); ty = mix(TOE0[s], ty, w); }
          const te = next ? next[0] : t1, w = sm(1 - (te - t) / Math.min(0.06, 0.42 * u0)); if (w > 0) { v = mix(v, next ? ik(next[2], FL) : end.free ? base : ik(end.x, end.h), w); ty = mix(ty, next ? [B.FOOT, 0] : TOE0[s], w); }
          return { a: lift(v, H, FL + 22 * clamp(Math.min(t - (prev ? prev[1] : t0), te - t) / 0.025, 0, 1)), toe: ty }; } }); }
      STEPS.push([lead, O[n - 1], t1, Xn]);
    };

    // ---------------------------------------------------------- skid: thrown back or braking, feet drag and catch
    const skid = (a, b) => {
      const t0 = a.t, t1 = b.t, T = t1 - t0, d = Math.sign(b.x - a.x) || 1, fr = (b.F.R.x - b.F.L.x) * d < 0 ? 'R' : 'L', land = a.landed || !a.ok || cur.R.free || cur.L.free, vel = (t) => (hx(Math.min(t1, t + 0.012)) - hx(Math.max(t0, t - 0.012))) / 0.024, rel0 = {}; SKID.push([t0, t1]);
      for (const s of RL) rel0[s] = cur[s].free ? a.F[s].x - a.x : cur[s].x - a.x;
      const Pd = 0.13, up = 0.24 * T;                                                      // fr = the leg on the far side of the slide: lifted at first, then slaps down
      BD.push({ t0, t1, f: (t, st, q) => { const u = (t - t0) / T, v = Math.min(1, Math.abs(vel(t)) / 900); q.H += (land ? 58 * Math.sin(Math.PI * clamp(u / 0.5, 0, 1)) : 0) + 9 * v * Math.sin((t - t0) / Pd * 2 * Math.PI); q.g = Math.max(q.g, 0.5 * Math.min(1, u * 8, (1 - u) * 8)); } });
      for (const s of RL) { const F = b.F[s], lag = s === fr ? 0.5 : 0;
        put(s, { t0, t1, to: F, fn: (t, st, H, base) => { const u = (t - t0) / T, v = vel(t), want = F.free ? 0 : F.x - b.x, r0 = land ? want : rel0[s], ph = (((t - t0) / Pd + lag) % 1 + 1) % 1, A = Math.min(62, Math.abs(v) * Pd * 0.46) * clamp((1 - u) * 5, 0, 1) * clamp(u * 6, 0, 1), saw = ph < 0.5 ? ph / 0.5 : 1 - sm((ph - 0.5) / 0.5), x = st.x + lerp(r0, want, sm(u * 1.6)) - d * A * (saw - 0.35), h = FL + (ph >= 0.5 ? 16 * Math.sin(Math.PI * (ph - 0.5) / 0.5) * Math.min(1, A / 30) : 0);
          if (F.free) return { a: base }; let ang = M.legIK((x - st.x) * st.facing, H - h);
          if (land && s === fr) { const w = 1 - sm((t - t0 - up * 0.45) / (up * 0.75)), kn = [96, 8 + 26 * Math.sin((t - t0) * 40)]; if (w > 0) return { a: mix(ang, mix(base, kn, sm((t - t0) / 0.05)), w), skid: true }; }
          return { a: ang, x, h, skid: true }; } }); }
    };

    // ---------------------------------------------------------- in the air
    const air = (a, b, snap) => {
      const t0 = a.t, t1 = b.t, T = t1 - t0;
      for (const s of RL) { if (!cur[s].free) { const q = snap ? { t0: t1 - 0.045, t1: t1 - 0.012 } : { t0: t0 + Math.min(0.03, T * 0.1), t1: t0 + Math.min(0.12, T * 0.5) }; put(s, Object.assign(q, { from: cur[s], to: { free: true } })); } if (b.ok) put(s, { t0: t1, t1, to: b.F[s] }); }
      if (b.ok) b.landed = true;
      const kick = b.go === 'fly' || (b.go === undefined && a.hurt && b.hurt); if (!kick || T < 0.09) return;
      const big = b.kick === undefined ? 1 : b.kick, w0 = 2 * Math.PI * (b.beat || 3.1); BD.push({ t0, t1, f: (t, st) => { const e = Math.min(1, (t - t0) / 0.06, (t1 - t) / (b.ok ? 0.05 : 0.02)) * big, w = (t - t0) * w0 + 0.6, p = st.pose; if (e <= 0) return; p.legR = [p.legR[0] + 30 * e * Math.sin(w), p.legR[1] + 38 * e * Math.sin(w - 1)]; p.legL = [p.legL[0] - 28 * e * Math.sin(w + 0.35), p.legL[1] - 40 * e * Math.sin(w - 0.65)]; } });
    };

    // ---------------------------------------------------------- choose a move for every pair of keys
    for (let i = 0; i < K.length - 1;) {
      let j = i + 1; const hold = K[j].held ? K[j] : null; if (hold && j < K.length - 1) j++;
      const a = K[i], b = K[j], T = b.t - a.t, D = Math.abs(b.x - a.x), snap = !!b.snapped;
      if (T < 0.002) { for (const s of RL) put(s, { t0: b.t, t1: b.t, to: b.F[s] }); }
      else {
        const v = D / T, both = a.ok && b.ok, go = D < 8 && (b.go === 'walk' || b.go === 'run') ? 'step' : b.go || (!both ? 'air' : D < 330 ? 'step' : v < 950 ? 'walk' : 'run');
        if (go === 'walk') walk(a, b); else if (go === 'run') run(a, b); else if (go === 'skid') skid(a, b); else if (go === 'step' && both) step(a, b, snap); else { if (a.ok) settle(a, snap ? b.t - 0.05 : a.t + T * 0.4); air(a, b, snap); }
      }
      i = j;
    }
    { const z = K[K.length - 1]; settle(z, z.t + 0.4); }

    // ---------------------------------------------------------- one moment
    const foot = (s, t, st, H, base) => {
      const L = TL[s]; let i = L.length - 1; while (i > 0 && L[i].t0 > t) i--; const q = L[i], e = q.to, ik = (F) => M.legIK((F.x - st.x) * st.facing, H - F.h);
      if (t < q.t1 && q.fn) return q.fn(t, st, H, base);
      if (t >= q.t1) return e.free ? { a: base, free: true } : { x: e.x, h: e.h, on: true };
      const u = (t - q.t0) / (q.t1 - q.t0), f = q.from;
      if (e.free) return { a: lift(mix(ik(f), base, sm(u)), H, FL + 26 * sm(u * 2)) };
      const up = q.lift * Math.sin(Math.PI * Math.pow(u, 0.8));
      if (f.free) { if (!q.f0) { const w = joints0(trk(q.t0))['a' + s]; q.f0 = { x: w[0], h: -w[1] }; } return { x: lerp(q.f0.x, e.x, sm(u)), h: lerp(q.f0.h, e.h, sm(u)) + up * clamp(1.4 - q.f0.h / 90, 0, 1) }; }
      return { x: lerp(f.x, e.x, sm(u)), h: lerp(f.h, e.h, u) + up };
    };
    const at = (t) => {
      const st = trk(t), p = st.pose, base = { R: p.legR, L: p.legL }, q = { H: lowOf(p) + st.air, g: 0, own: false }, H0 = q.H; let bd = false;
      for (const m of BD) if (t >= m.t0 && t < m.t1) { m.f(t, st, q); bd = true; }
      const b2 = { R: p.legR, L: p.legL }, F = {}; for (const s of RL) F[s] = foot(s, t, st, q.H, b2[s]);
      if (F.R.free && F.L.free && !bd) return st;
      // a planted foot must stay in reach: the hip gives way, never the foot
      let H = q.H; if (!q.own) for (const s of RL) { const y = F[s]; if (y.x === undefined || y.a) continue; const r = Math.abs(y.x - st.x), w = clamp((288 - r) / 25, 0, 1); if (w > 0) H = lerp(H, Math.min(H, y.h + Math.sqrt(Math.max(0, REACH * REACH - r * r))), w); }
      for (const s of RL) { const y = F[s]; p['leg' + s] = y.a ? (bd && y.free ? lift(y.a, H, FL + 20) : y.a) : M.legIK((y.x - st.x) * st.facing, H - y.h); }
      if (F.R.toe || F.L.toe) p.toes = { R: F.R.toe || TOE0.R, L: F.L.toe || TOE0.L };
      if (q.g > 0) p.loco = q.g;
      st.air = Math.max(0, H - lowOf(p)); st.step = { R: F.R, L: F.L, H0, H }; return st;
    };
    at.steps = STEPS; at.skids = SKID; at.plan = TL; return at;
  };
})(typeof window !== 'undefined' ? window : globalThis);
