/* STICKMAN BATTLE, FLAT STYLE — core: skeleton, key drawings, in-betweens, ropes, camera, frame.
 *
 * The look the owner asked for (EP.3 redo): plain flat stick figures in a calm grey place, two or three fighters in constant close contact,
 * one long camera take, a new pose on nearly every drawing. 24 drawings per second, shown in a 60 fps file (like film on TV).
 *
 * Units: a hero is ~650 tall, the floor is y = 0, up is negative. Times are DRAWINGS (1/24 s), always whole numbers for keys.
 *
 * A pose is written for a fighter who looks to the right (+x = forward):
 *   pose(name, h, lean, curl, head, R, L, r, l, hx)
 *     h     height of the hip above the floor (standing 318, fighting stance 250, deep lunge 170)     hx  hip in front of the origin
 *     lean  lower back, degrees from upright, + = forward.  curl = how much the upper back bends on from there.  head = the head on top of that
 *     R, L  arm: [angle, reach 0..1, side]   angle 0 = down, 90 = forward, 180 = up, -90 = back. side -1 = elbow the unnatural way
 *                { g: x }                    hand on the floor, x in front of the origin
 *     r, l  leg: a number                    foot on the floor, that far in front of the origin
 *                '+.9' / '-.97'              foot on the floor in front of / behind the hip, the leg stretched to that part of its length
 *                [angle, reach, side]        leg in the air, measured from the hip
 *
 * A fighter is a list of keys:  a.to(d, 'pose', { ... })
 *     x / m    origin: absolute / moved forward from the last key           y     hip lifted by that much (in the air)
 *     f        looks to 1 = right, -1 = left (stays until changed)          rot   whole body turned, + = forward roll. Back to upright by itself
 *     e        spacing into this key: k pose to pose · x punch (body first, hand last) · xk kick · h was hit · s slow drift · u rising · n falling · l even · q sudden
 *     add/set  change numbers of the pose, e.g. add: { h: -20, a: 5 }, set: { R: [90, 1] }       sw  swap the arms
 *     hit      { by: 'hL', to: 'RAVEN.H', dx, dy }   the whole body is moved so that this joint touches that joint of the other one
 *     R, L     '@BLUE.hR' (hand on that point) · { block: 'BLUE.hR', at: 0.5 } (forearm meets that point)
 *     near     { to: 'RAVEN', gap, u, back, max }   origin that far in front of him (u = only that part of the way, back = at most that far backwards)     face: 'RAVEN'  looks at him
 *     pin      { j: 'aR', to: 'RAVEN.hR', dx, dy }   the whole body hangs on that point (carried, thrown)
 *     slide    feet drag over the floor instead of stepping
 *  a.lash(d, i, { to, up, n })   rope i of the fighter shoots out, reaches `to` at drawing d and comes back after n drawings
 */
(function (G) {
  'use strict';
  const TAU = Math.PI * 2, RAD = Math.PI / 180, W = 1920, H = 1080, FPS = 24;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, u) => a + (b - a) * u;
  const h = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7 + 74.7) * 43758.5453; return s - Math.floor(s); }, hs = (i, j = 0) => h(i, j) * 2 - 1;
  const noise1 = (x, sd = 0) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hs(i, sd + 0.37), hs(i + 1, sd + 0.37), u); };
  const wrap = (a) => { a = (a + 180) % 360; if (a < 0) a += 360; return a - 180; };
  const pw = (u, k) => 1 - Math.pow(1 - u, k), sm = (u) => u * u * (3 - 2 * u);
  // body: lengths of the approved characters, only the lines are thicker (as in the owner's reference clip)
  const B = { HR: 64, NECK: 12, T1: 96, T2: 92, UA: 116, FA: 112, TH: 150, SH: 148, AH: 27, LW: 54, TW: 58, HAND: 24 };
  const Q = (G.Flat = { W, H, FPS, TAU, RAD, B, clamp, lerp, h, hs, noise1, wrap, pw, sm, CAST: {}, POSES: {}, PLACES: {}, scenes: [], hidden: [] });
  Q.pose = (name, hh, a, c, n, R, L, r, l, hx = 0) => { Q.POSES[name] = { h: hh, a, c, n, R, L, r, l, hx }; };

  // ------------------------------------------------------------------ two-bone limbs. All angles in degrees, 0 = down, 90 = forward
  const elbow = (d, a, b) => Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)) / RAD;
  // local target (forward, down) → [upper, lower] angles. side +1: elbow under the line / -1: above. Legs use the mirrored side (knee forward)
  const ik = (fx, fy, a, b, side) => { const d = clamp(Math.hypot(fx, fy), Math.abs(a - b) + 6, a + b - 0.6), g = Math.atan2(fx, fy) / RAD, u = g - side * elbow(d, a, b), ex = Math.sin(u * RAD) * a, ey = Math.cos(u * RAD) * a, tx = Math.sin(g * RAD) * d, ty = Math.cos(g * RAD) * d; return [u, Math.atan2(tx - ex, ty - ey) / RAD]; };
  Q.ik = ik;

  // ------------------------------------------------------------------ joints of a state
  const dn = (p, a, l) => [p[0] + Math.sin(a * RAD) * l, p[1] + Math.cos(a * RAD) * l], up = (p, a, l) => [p[0] + Math.sin(a * RAD) * l, p[1] - Math.cos(a * RAD) * l];
  function joints(st, s) {
    const J = { P: [st.X, st.Y], f: st.f, rot: st.rot, s, a3: st.a3 };
    J.C = up(J.P, st.a1, B.T1 * s); J.S = up(J.C, st.a2, B.T2 * s); J.H = up(J.S, st.a3, (B.NECK + B.HR) * s); J.A = up(J.S, st.a2, -12 * s);
    for (const q of ['R', 'L']) {
      J['e' + q] = dn(J.A, st['u' + q], B.UA * s); J['h' + q] = dn(J['e' + q], st['u' + q] + st['v' + q], B.FA * s);
      J['k' + q] = dn(J.P, st['t' + q], B.TH * s); J['a' + q] = dn(J['k' + q], st['t' + q] + st['w' + q], B.SH * s);
    }
    if (st.rot) { const c = J.C.slice(), co = Math.cos(st.rot * RAD), si = Math.sin(st.rot * RAD); for (const k in J) if (Array.isArray(J[k])) { const x = J[k][0] - c[0], y = J[k][1] - c[1]; J[k] = [c[0] + x * co - y * si, c[1] + x * si + y * co]; } }
    // nothing sinks into the floor. A knee that would go far below it lies on the floor
    for (const q of ['R', 'L']) { const k = J['k' + q], g = -B.LW / 2 * s; if (k[1] > g + 26 * s && J['a' + q][1] < g + 12 * s) { const dy = g - J.P[1], r = B.TH * s; if (Math.abs(dy) < r) J['k' + q] = [J.P[0] + (k[0] >= J.P[0] ? 1 : -1) * Math.sqrt(r * r - dy * dy), g]; } }
    let low = 0; const rd = { P: B.TW / 2, C: B.TW / 2, S: B.TW / 2, H: B.HR, kR: B.LW / 2, kL: B.LW / 2, aR: B.AH, aL: B.AH };
    for (const k in rd) low = Math.max(low, J[k][1] + rd[k] * s);
    J.sunk = low; if (low > 0) { const stay = {}; for (const q of ['R', 'L']) if (st['g' + q] && J['a' + q][1] > -B.AH * s - 12) stay[q] = [J['a' + q][0], Math.min(J['a' + q][1], -B.AH * s)]; for (const k in J) if (Array.isArray(J[k])) J[k][1] -= low;      // the body is lifted out of the floor, feet that stand on it stay where they are
      for (const q in stay) { const w = stay[q], r = ik((w[0] - J.P[0]) * st.f, w[1] - J.P[1], B.TH * s, B.SH * s, -1); J['k' + q] = dn(J.P, st.f * r[0], B.TH * s); J['a' + q] = dn(J['k' + q], st.f * r[1], B.SH * s); if (J['k' + q][1] > -B.LW / 2 * s) { const g = -B.LW / 2 * s, dy = g - J.P[1], t = B.TH * s; if (Math.abs(dy) < t) J['k' + q] = [J.P[0] + (J['k' + q][0] >= J.P[0] ? 1 : -1) * Math.sqrt(t * t - dy * dy), g]; } } }
    const fl = -B.LW / 2 * s; for (const q of ['R', 'L']) { const e = J['e' + q], w = J['h' + q]; if (w[1] <= fl && e[1] <= fl) continue; const x = w[0], y = Math.min(w[1], fl), dx = x - J.A[0], dy = y - J.A[1]; let best = null; for (const sd of [1, -1]) { const r = ik(dx, dy, B.UA * s, B.FA * s, sd), E = dn(J.A, r[0], B.UA * s), O = Math.hypot(E[0] - e[0], E[1] - e[1]) + (E[1] > fl ? 1e4 + E[1] : 0); if (!best || O < best[0]) best = [O, E, dn(E, r[1], B.FA * s)]; } J['e' + q] = best[1]; J['h' + q] = best[2]; }
    for (const q of ['R', 'L']) { const g = st['g' + q], a = J['a' + q], k = J['k' + q], sh = Math.atan2(a[0] - k[0], a[1] - k[1]); const flat = clamp(1 - (-(a[1] + B.AH * s)) / (40 * s), 0, 1) * (g ? 1 : 0.6), ang = st.f * 90, air = sh / RAD + st.f * 62, d = air + wrap(ang - air) * flat; let ox = Math.sin(d * RAD), oy = Math.cos(d * RAD); const lim = (-a[1] - B.AH * s) / (24 * s); if (oy > lim && lim > -1) { oy = clamp(lim, -1, 1); ox = (ox < 0 ? -1 : 1) * Math.sqrt(1 - oy * oy); } J['o' + q] = [ox, oy]; }      // the tip of the foot stays above the floor
    return J;
  }
  Q.joints = joints;
  const armRoot = (st, s) => up(up(up([st.X, st.Y], st.a1, B.T1 * s), st.a2, B.T2 * s), st.a2, -12 * s);      // where the arms start, before anything is moved off the floor

  // ------------------------------------------------------------------ spacing: [root, spine, head, upper arm, forearm, thigh, shin] as functions of 0..1
  const all = (f) => [f, f, f, f, f, f, f];
  const EASE = {
    k: [(u) => pw(u, 1.7), (u) => pw(u, 1.7), (u) => pw(u, 1.4), (u) => pw(u, 1.5), (u) => pw(u, 1.2), (u) => pw(u, 1.6), (u) => pw(u, 1.6)],
    x: [(u) => pw(u, 2.6), (u) => pw(u, 2.0), (u) => pw(u, 1.6), (u) => Math.pow(u, 1.15), (u) => Math.pow(u, 2), (u) => pw(u, 2), (u) => pw(u, 2)],
    xk: [(u) => pw(u, 2.4), (u) => pw(u, 2), (u) => pw(u, 1.6), (u) => pw(u, 1.4), (u) => pw(u, 1.4), (u) => Math.pow(u, 1.1), (u) => Math.pow(u, 1.9)],
    h: [(u) => pw(u, 1.9), (u) => pw(u, 2.6), (u) => pw(u, 3.4), (u) => pw(u, 1.25), (u) => u, (u) => pw(u, 1.3), (u) => u],
    s: all((u) => pw(u, 1.25)), e: all(sm), l: all((u) => u), q: all((u) => pw(u, 4)),
    u: [(u) => u, (u) => pw(u, 1.6), (u) => pw(u, 1.5), (u) => pw(u, 1.4), (u) => pw(u, 1.2), (u) => pw(u, 1.4), (u) => pw(u, 1.2)], n: [(u) => u, (u) => pw(u, 1.3), (u) => pw(u, 1.3), (u) => pw(u, 1.3), (u) => pw(u, 1.2), (u) => u, (u) => u],
  };
  const YE = { u: (u) => pw(u, 2), n: (u) => u * u };
  Q.EASE = EASE;

  // ------------------------------------------------------------------ a fighter
  class Actor {
    constructor(sc, id, o) { this.sc = sc; this.id = id; this.ch = Q.CAST[o.as || id]; this.s = o.s || this.ch.s || 1; this.keys = []; this.o = o; this.show = o.show || [0, 1e9]; this.f0 = o.f || 1; if (o.pose) this.to(o.d || 0, o.pose, { x: o.x || 0, f: o.f || 1, y: o.y || 0 }); }
    to(d, name, o = {}) {
      const base = typeof name === 'string' ? Q.POSES[name] : name; if (!base) throw new Error(this.id + ': no pose ' + name);
      const p = Object.assign({}, base); if (o.add) for (const k in o.add) p[k] = (p[k] || 0) + o.add[k]; if (o.set) Object.assign(p, o.set); if (o.sw) { const t = p.R; p.R = p.L; p.L = t; } if (o.lw) { const t = p.r; p.r = p.l; p.l = t; }
      if (o.R !== undefined) p.R = o.R; if (o.L !== undefined) p.L = o.L;
      const t = Math.round((this.sc.base + d) * 1000) / 1000, prev = this.keys[this.keys.length - 1];
      if (prev && t <= prev.d) throw new Error(`${this.id}: key ${name} at ${t} is not after ${prev.name} at ${prev.d}`);
      const k = { d: t, name: typeof name === 'string' ? name : 'own', p, o, f: 0, x: o.x !== undefined ? o.x : null, m: o.m || 0, y: o.y || 0, rot: o.rot, e: o.e || 'k' };
      this.keys.push(k); return this;
    }
    // running and walking, one key per half step: n steps, arms and legs change sides. m = way per step
    run(d, n, m = 250, o = {}) { const w = o.w || 0, q = o.q || 2; for (let i = 0; i < n; i++) { this.to(d + i * 2 * q, 'runA', Object.assign({ m: m / 2, sw: (i + w) % 2, lw: (i + w) % 2, e: 'l' }, o.a)); this.to(d + (i * 2 + 1) * q, 'runB', Object.assign({ m: m / 2, sw: (i + w) % 2, lw: (i + w) % 2, e: 'l' }, o.b)); } return this; }
    walk(d, n, q = 5, m, o = {}) { const w = o.w || 0; m = m || 224 * this.s; for (let i = 0; i < n; i++) { this.to(d + i * 2 * q, o.A || 'stepA', Object.assign({ m: m / 2, sw: (i + w) % 2, e: 'l' }, o.a)); this.to(d + (i * 2 + 1) * q, o.B || 'stepB', Object.assign({ m: m / 2, sw: (i + w) % 2, e: 'l' }, o.b)); } return this; }
    // same pose a little later, sinking: nothing ever stands still
    keep(d, o = {}) { const k = this.keys[this.keys.length - 1]; return this.to(d, k.p, Object.assign({ e: 's', y: k.y, rot: k.rot, add: { h: -5, a: 1.5, n: 1 } }, o)); }
  }

  Actor.prototype.lash = function (d, i, o) { (this.lashes = this.lashes || []).push(Object.assign({ d: this.sc.base + d, i, up: 200, n: 3 }, o)); return this; };
  // a rope that is thrown at something: out in 3 drawings, back in 5
  function lashRopes(A, sc) { for (const l of A.lashes || []) { const w0 = l.d - 3, w1 = l.d + l.n, w2 = w1 + 5, R = A.ropes[l.i]; for (let d = 0; d < sc.len; d++) { const t = sc.warp[d]; if (t < w0 || t > w2) continue; const J = A.F[d], u = t < l.d ? Math.pow((t - w0) / 3, 1.6) : t <= w1 ? 1 : 1 - Math.pow((t - w1) / 5, 1.5), base = R[d], a = base[0], T = typeof l.to === 'string' ? sc.actors[l.to.split('.')[0]].jt(l.follow ? t : Math.min(t, l.d), l.to.split('.')[1]) : l.to, N = 28, P = [], e = l.over || 0; const c1 = [a[0] - J.f * 210, a[1] - l.up], c2 = [T[0] - (T[0] - a[0]) * 0.35, T[1] - l.up * 0.9]; for (let i = 0; i <= N; i++) { const v = i / N, q = v * u * (1 + e * 0.1), m = 1 - q, cx = m * m * m * a[0] + 3 * m * m * q * c1[0] + 3 * m * q * q * c2[0] + q * q * q * T[0], cy = m * m * m * a[1] + 3 * m * m * q * c1[1] + 3 * m * q * q * c2[1] + q * q * q * T[1], k = v * (base.length - 1), g = Math.min(base.length - 2, Math.floor(k)), bx = lerp(base[g][0], base[g + 1][0], k - g), by = lerp(base[g][1], base[g + 1][1], k - g), w = clamp(u * 1.8, 0, 1), wv = Math.sin(v * 9 - t * 1.3) * 16 * Math.sin(Math.PI * v); P.push([lerp(bx, cx, w), Math.min(-8, lerp(by, cy + wv, w))]); } R[d] = P; } } }

  // first pass: where the body is (needs the others only through `hit`)
  function solveBody(A, i) {
    const k = A.keys[i], prev = A.keys[i - 1], p = k.p, s = A.s, near = (id) => { const K = A.sc.actors[id].keys; let j = 0; while (j < K.length - 1 && K[j + 1].d <= k.d && K[j + 1].st) j++; return K[j]; };      // where somebody else is just now (his last solved key)
    k.f = k.o.f !== undefined ? k.o.f : prev ? prev.f : A.f0; if (k.o.face) { const T = near(k.o.face), dx = (T.st ? T.x : A.sc.actors[k.o.face].keys[0].x || 0) - (prev ? prev.x : k.x || 0); if (Math.abs(dx) > 30) k.f = dx > 0 ? 1 : -1; } if (k.o.turn) k.f = -(prev ? prev.f : A.f0); const f0 = k.f; if (k.o.away) k.f = -k.f; const f = k.f;
    if (k.o.near) { const N = k.o.near, T = near(N.to), px = prev ? prev.x : k.x || 0; let x = (T.st ? T.x : px) - f0 * N.gap; if (N.apart && (x - px) * f0 > 0) x = px; if (N.back !== undefined && (x - px) * f0 < -N.back) x = px - f0 * N.back; if (N.max && Math.abs(x - px) > N.max) x = px + Math.sign(x - px) * N.max; k.x = px + (x - px) * (N.u === undefined ? 1 : N.u) + f0 * (k.o.m || 0); }
    if (k.x === null) k.x = prev ? prev.x + f * k.m : 0;
    k.rotW = k.rot === undefined ? (prev ? Math.round(prev.rotW / 360) * 360 : 0) : (prev ? Math.round((prev.rotW - (prev.rot || 0) * prev.f) / 360) * 360 : 0) + f * k.rot;
    place(A, k, prev);
    if (k.o.hit) { const q = Object.assign({}, k.o.hit), [id, jn] = q.to.split('.'), T = A.sc.actors[id]; need(T, k, A); if ('ak'.includes(q.by[0])) q.by = q.by[0] + (k.foot.R.g && !k.foot.L.g ? 'L' : k.foot.L.g && !k.foot.R.g ? 'R' : q.by[1]); k.by = q.by; const tg = T.jt(k.d, jn), me = joints(k.st, s)[q.by]; if (!tg) throw new Error('no joint ' + q.to); const gap = (q.gap === undefined ? (jn === 'H' ? B.HR * T.s : B.TW / 2 * T.s) + (q.by[0] === 'a' ? 26 : 24) * s * 0.7 : q.gap); const want = [tg[0] - f * gap + (q.dx || 0) * f, tg[1] + (q.dy || 0)];
      k.x += want[0] - me[0]; place(A, k, prev, { by: q.by, y: want[1], x: want[0] }); for (let n = 0; n < 5 && 'ah'.includes(q.by[0]); n++) { const e = want[0] - joints(k.st, s)[q.by][0]; if (Math.abs(e) < 3) break; k.x += e; k.swap = undefined; place(A, k, prev, { by: q.by, y: want[1], x: want[0] }); } k.aim = want; k.hitAt = [tg[0] - f * gap * 0.75, tg[1] + (q.dy || 0)]; }
    if (k.o.pin) { const q = k.o.pin, [id, jn] = q.to.split('.'); need(A.sc.actors[id], k, A); const tg = A.sc.actors[id].jt(k.d, jn), me = joints(k.st, s)[q.j]; k.x += tg[0] + (q.dx || 0) - me[0]; k.y -= tg[1] + (q.dy || 0) - me[1]; place(A, k, prev); }
  }
  const need = (T, k, A) => { const K = T.keys; let i = 0; while (i < K.length - 1 && K[i + 1].d <= k.d) i++; if (!K[i].st || (K[i].d < k.d && K[i + 1] && !K[i + 1].st)) throw new Error(`${T.id} needs a key at ${k.d} (base ${A.sc.base}): ${A.id} touches there (${k.name})`); };
  function place(A, k, prev, aim) {
    const p = k.p, s = A.s, f = k.f, st = { f, rot: k.rotW, X: k.x + f * (p.hx || 0) * s, Y: -(p.h * s + k.y) };
    st.a1 = f * p.a; st.a2 = f * (p.a + p.c); st.a3 = f * (p.a + p.c + p.n);
    // feet: use the two feet so that they travel as little as possible, a foot that is nearly right stays where it is
    const toe = (v) => { if (typeof v !== 'string') return v; const e = Math.abs(+v) * (B.TH + B.SH), y = p.h + (k.y < 45 ? k.y / s : 0) - B.AH; return (p.hx || 0) + (v[0] === '-' ? -1 : 1) * Math.sqrt(Math.max(400, e * e - y * y)); };
    const air = (v) => { if (typeof v !== 'number' || k.y < 45) return v; const x = v - (p.hx || 0), y = p.h - B.AH; return [Math.atan2(x, y) / RAD, Math.min(0.99, Math.hypot(x, y) / (B.TH + B.SH))]; };
    let a = air(toe(p.r)), b = air(toe(p.l)); const fx = (v) => k.x + f * v * s, pf = prev && prev.foot, dist = (q, v) => (pf && pf[q].g && typeof v === 'number' ? Math.abs(pf[q].x - fx(v)) : typeof v === 'number' ? 60 : 0);
    if (k.swap === undefined) { const na = typeof a === 'number', nb = typeof b === 'number'; k.swap = !pf || k.o.keepLegs || k.o.lw !== undefined ? false : na !== nb && pf.R.g !== pf.L.g ? (na ? 'R' : 'L') !== (pf.R.g ? 'R' : 'L') : dist('R', a) + dist('L', b) > dist('R', b) + dist('L', a) + 4; }      // a standing leg stays the standing leg
    if (k.swap) { const t = a; a = b; b = t; }
    k.foot = {}; const reach = (B.TH + B.SH) * s - 1;
    for (const [q, v] of [['R', a], ['L', b]]) if (typeof v === 'number') { let x = fx(v); if (pf && pf[q].g && !k.o.slide && Math.abs(pf[q].x - x) < 40 * s) x = pf[q].x; k.foot[q] = { g: true, x, y: -B.AH * s }; const dx = Math.abs(x - st.X); if (dx < reach) st.Y = Math.max(st.Y, -B.AH * s - Math.sqrt(reach * reach - dx * dx)); }
    for (const [q, v] of [['R', a], ['L', b]]) {
      let r; if (typeof v === 'number') { const F = k.foot[q]; r = ik((F.x - st.X) * f, F.y - st.Y, B.TH * s, B.SH * s, -1); st['g' + q] = true; }
      else { const d = v[1] * (B.TH + B.SH) * s, g = v[0] * RAD; r = ik(Math.sin(g) * d, Math.cos(g) * d, B.TH * s, B.SH * s, -(v[2] || 1)); st['g' + q] = false; k.foot[q] = { g: false }; }
      if (aim && aim.by === 'a' + q) { const kn = [st.X, st.Y]; r = ik((aim.x - kn[0]) * f, aim.y - kn[1], B.TH * s, B.SH * s, -1); st['g' + q] = false; }
      st['t' + q] = f * r[0]; st['w' + q] = wrap(f * (r[1] - r[0]));
    }
    k.st = st; const S = armRoot(st, s);
    for (const q of ['R', 'L']) { const v = p[q]; let r;
      if (aim && aim.by === 'h' + q) r = ik((aim.x - S[0]) * f, aim.y - S[1], B.UA * s, B.FA * s, 1);
      else if (Array.isArray(v)) { const d = v[1] * (B.UA + B.FA) * s, g = v[0] * RAD; r = ik(Math.sin(g) * d, Math.cos(g) * d, B.UA * s, B.FA * s, v[2] || 1); }
      else if (v && v.g !== undefined) { let x = k.x + f * v.g * s; const ph = prev && prev.hand && prev.hand[q]; if (ph && Math.abs(ph - x) < 44 * s) x = ph; (k.hand = k.hand || {})[q] = x; r = ik((x - S[0]) * f, -B.HAND * s - S[1], B.UA * s, B.FA * s, v.s || 1); }
      else { (k.late = k.late || {})[q] = v; r = [40, 60]; }
      st['u' + q] = f * r[0]; st['v' + q] = wrap(f * (r[1] - r[0])); }
  }
  // second pass: hands that go to somebody else (blocks, grabs)
  function solveHands(A, k) {
    if (!k.late) return; const s = A.s, f = k.f, S = armRoot(k.st, s);
    for (const q in k.late) { let v = k.late[q], r; const pt = (ref) => { const [id, jn] = ref.replace('@', '').split('.'); return A.sc.actors[id].jt(k.d, jn); };
      if (typeof v === 'string') { const t = pt(v); r = ik((t[0] - S[0]) * f, t[1] - S[1], B.UA * s, B.FA * s, 1); k.miss = Math.max(0, Math.hypot(t[0] - S[0], t[1] - S[1]) - (B.UA + B.FA) * s); }
      else if (v.to) { const t = pt(v.to), x = t[0] + f * (v.dx || 0), y = t[1] + (v.dy || 0); r = ik((x - S[0]) * f, y - S[1], B.UA * s, B.FA * s, v.s || 1); k.miss = Math.max(0, Math.hypot(x - S[0], y - S[1]) - (B.UA + B.FA) * s); }
      else { // forearm across the attack: elbow on a circle around the shoulder and on a circle around the contact point
        const t = pt(v.block), c = [(t[0] - S[0]) * f + (v.dx || 0), t[1] - S[1] + (v.dy || 0)], D = Math.hypot(c[0], c[1]); let best = null;
        for (const at of [v.at || 0.55, 0.45, 0.65, 0.35, 0.75, 0.25, 0.9]) { const a = B.UA * s, b = B.FA * s * at; if (D > a + b || D < Math.abs(a - b)) continue; const g = Math.atan2(c[0], c[1]) / RAD, e = elbow(D, a, b), u = g - (v.s || 1) * e, ex = Math.sin(u * RAD) * a, ey = Math.cos(u * RAD) * a; best = [u, Math.atan2(c[0] - ex, c[1] - ey) / RAD]; break; }
        if (!best) { best = ik(c[0], c[1], B.UA * s, B.FA * s, v.s || 1); k.miss = Math.max(0, D - (B.UA + B.FA) * s); } r = best; }
      k.st['u' + q] = f * r[0]; k.st['v' + q] = wrap(f * (r[1] - r[0])); }
    k.late = null;
  }
  const turnTo = (a, b, dir) => { let d = wrap(b - a); if (dir > 0 && d < 0) d += 360; if (dir < 0 && d > 0) d -= 360; return d; };
  // state between two keys
  Actor.prototype.state = function (d) {
    const K = this.keys; let i = 0; while (i < K.length - 1 && K[i + 1].d <= d) i++; const a = K[i]; let b = K[i + 1]; if ((!b || b.e === 'cut') && d > a.d && a.y < 30 && !DOWN.has(a.name)) b = Object.assign({}, a, { d: a.d + 920, e: 's', o: { slide: 1 } }); if (!b || d <= a.d) return a.st; if (b.e === 'cut') return a.st;      // after the last key: he goes on breathing
    const u = (d - a.d) / (b.d - a.d), E = EASE[b.e] || EASE.k, A = a.st, C = b.st, o = {}, via = b.o.via || {}, s = this.s, ye = YE[b.e] || E[0];
    o.f = u < (b.o.turnAt || 0.5) ? A.f : C.f; o.rot = lerp(A.rot, C.rot, b.o.rotE ? EASE[b.o.rotE][0](u) : (b.e === 'u' || b.e === 'n' || b.e === 'l' ? u : E[1](u)));
    const br = breath(a, b, u); o.X = lerp(A.X, C.X, E[0](u)); o.Y = lerp(A.Y, C.Y, ye(u)) - (b.o.arc ? 4 * b.o.arc * u * (1 - u) : 0) - br * 9 * s;
    for (const [q, j, w] of [['a1', 1, -0.8], ['a2', 1, -3], ['a3', 2, 1.5]]) o[q] = A[q] + (C[q] - A[q]) * E[j](u) + o.f * w * br;
    for (const q of ['R', 'L']) {
      o['u' + q] = A['u' + q] + turnTo(A['u' + q], C['u' + q], via[q]) * E[3](u); o['v' + q] = lerp(A['v' + q], C['v' + q], E[4](u)) + o.f * 5 * br; o['u' + q] += o.f * (q === 'R' ? -4 : -2.5) * br;
      const fa = a.foot[q], fb = b.foot[q], g = A['g' + q] && C['g' + q]; o['g' + q] = g || (u < 0.5 ? A['g' + q] : C['g' + q]);
      if (g && Math.abs(wrap(o.rot)) < 0.5) { const su = E[5](u), D = Math.abs(fb.x - fa.x), x = lerp(fa.x, fb.x, su), lift = b.o.slide || D < 2 ? 0 : Math.sin(Math.PI * su) * Math.min(70 * s, 12 + D * 0.3), r = ik((x - o.X) * o.f, fa.y - lift - o.Y, B.TH * s, B.SH * s, -1); o['t' + q] = o.f * r[0]; o['w' + q] = wrap(o.f * (r[1] - r[0])); o['m' + q] = D > 2 && !b.o.slide; }
      else { o['t' + q] = A['t' + q] + turnTo(A['t' + q], C['t' + q], via['l' + q]) * E[5](u); o['w' + q] = lerp(A['w' + q], C['w' + q], E[6](u)); }
    }
    return o;
  };
  // breathing: every slow movement on the feet (9 drawings or more) carries one breath, a long one a breath every two seconds. Nothing at the keys themselves
  const DOWN = new Set(['back', 'faceDown', 'slam', 'bounce', 'limp', 'held', 'tossed']);
  const breath = (a, b, u) => (b && b.d - a.d >= 9 && !'unlcut'.includes(b.e) && a.y < 30 && b.y < 30 ? Math.pow(Math.sin(Math.PI * u * Math.max(1, Math.round((b.d - a.d) / 46))), 2) * clamp((b.d - a.d - 5) / 14, 0, 1) : 0);
  // one joint at a time. 'aK' / 'kK' = foot / knee of the leg that is in the air (the kicking leg), 'bR' / 'tR' = middle / tip of the blade on that arm
  Actor.prototype.jt = function (d, n) { const J = this.at(d); if (n[0] === 'b' || n[0] === 't') return this.ch.tipOf(J, n[1], n[0] === 't' ? 1 : 0.5); if (n[1] !== 'K') return J[n]; const K = this.keys; let i = 0; while (i < K.length - 1 && K[i + 1].d <= d + 1e-6) i++; const one = (k) => k && k.foot && k.foot.R.g !== k.foot.L.g, k = one(K[i]) ? K[i] : one(K[i + 1]) ? K[i + 1] : K[i]; return J[n[0] + (k.foot.R.g && !k.foot.L.g ? 'L' : 'R')]; };
  Actor.prototype.seg = function (t) { const K = this.keys; let i = 0; while (i < K.length - 1 && K[i].d < t - 1e-6) i++; return K[i]; };
  // joints at any time (also between drawings: used for smears and motion blur). Feet that leave the floor late are held above it
  Actor.prototype.at = function (d) {
    const st = this.state(d), J = joints(st, this.s), f = st.f, s = this.s, K = this.keys;
    let i = 0; while (i < K.length - 1 && K[i + 1].d <= d) i++; const a = K[i], b = K[i + 1];
    if (b && a.hand && b.hand && d > a.d) for (const q in a.hand) if (b.hand[q] !== undefined) { const u = (d - a.d) / (b.d - a.d), x = lerp(a.hand[q], b.hand[q], sm(u)), lift = Math.abs(a.hand[q] - b.hand[q]) > 4 ? Math.sin(Math.PI * u) * 30 * s : 0, r = ik((x - J.A[0]) * f, -B.HAND * s - lift - J.A[1], B.UA * s, B.FA * s, 1); J['e' + q] = dn(J.A, f * r[0], B.UA * s); J['h' + q] = dn(J['e' + q], f * r[1], B.FA * s); }
    J.st = st; return J;
  };

  // ------------------------------------------------------------------ ropes: scarf tails, capes, chains. Simulated once, drawing by drawing
  /* o: { n, len, at: (J) => [x, y], dir: (J) => angle it leaves the body (deg, 0 = right, 90 = down), stiff 0..1, g gravity, drag 0..1, wave, home: (J, i, u, t) => [x, y] } */
  function simRope(A, R, frames) {
    const n = R.n || 9, sg = (R.len * A.s) / (n - 1), out = [], sub = 4; let p = null, q = null, a0 = null;
    const dead = A.o.out ? frames.findIndex((_, d) => A.o.out(A.sc.warp[d]) > 0.5) : -1;      // his light is out: floating chains fall down
    for (let d = 0; d < frames.length; d++) {
      const J = frames[d], a1 = R.at(J), an = (R.dir ? R.dir(J) : 90) * RAD;
      if (!p || (a0 && Math.hypot(a1[0] - a0[0], a1[1] - a0[1]) > 900)) { p = []; for (let i = 0; i < n; i++) p.push([a1[0] + Math.cos(an) * sg * i, Math.min(-8, a1[1] + Math.sin(an) * sg * i)]); q = p.map((v) => v.slice()); a0 = a1; }
      for (let k = 1; k <= sub; k++) {
        const u = k / sub, ax = lerp(a0[0], a1[0], u), ay = lerp(a0[1], a1[1], u), t = (d + u) / FPS;
        for (let i = 1; i < n; i++) { const v = i / (n - 1), dr = R.drag === undefined ? 0.93 : R.drag, vx = (p[i][0] - q[i][0]) * dr, vy = (p[i][1] - q[i][1]) * dr; q[i] = p[i].slice(); const slack = dead >= 0 && d >= dead, wv = (R.wave || 0) * (0.3 + v) * (slack ? 0.1 : 1);
          let fx = noise1(t * 1.6 + v * 1.3, R.seed || 1) * wv, fy = (slack ? 1.5 : R.g === undefined ? 1.5 : R.g) + noise1(t * 1.9 + v * 1.7 + 9, (R.seed || 1) + 3) * wv * 0.7;
          if (R.home && !slack) { const hm = R.home(J, i, v, t), kh = R.pull || 0.03; fx += (hm[0] - p[i][0]) * kh; fy += (hm[1] - p[i][1]) * kh; }
          p[i][0] += vx + fx; p[i][1] += vy + fy; }
        p[0][0] = ax; p[0][1] = ay;
        if (R.stiff) { const x1 = ax + Math.cos(an) * sg, y1 = ay + Math.sin(an) * sg; p[1][0] = lerp(p[1][0], x1, R.stiff); p[1][1] = lerp(p[1][1], y1, R.stiff); }
        for (let it = 0; it < 5; it++) for (let i = 1; i < n; i++) { const x = p[i][0] - p[i - 1][0], y = p[i][1] - p[i - 1][1], l = Math.hypot(x, y) || 1, e = (l - sg) / l; if (i === 1) { p[1][0] -= x * e; p[1][1] -= y * e; } else { p[i][0] -= x * e * 0.6; p[i][1] -= y * e * 0.6; p[i - 1][0] += x * e * 0.4; p[i - 1][1] += y * e * 0.4; if (i - 1 === 0) { p[0][0] = ax; p[0][1] = ay; } } }
        if (R.back && Math.abs(wrap(J.rot)) < 50) for (let i = 1; i < n; i++) { const y = p[i][1]; let sx; if (y < J.S[1]) sx = J.S[0] + (J.S[0] - J.C[0]) * 0.2; else if (y < J.C[1]) sx = lerp(J.S[0], J.C[0], (y - J.S[1]) / Math.max(1, J.C[1] - J.S[1])); else if (y < J.P[1]) sx = lerp(J.C[0], J.P[0], (y - J.C[1]) / Math.max(1, J.P[1] - J.C[1])); else sx = J.P[0]; const lim = sx - J.f * (R.back + 16 * i / n) * A.s, over = (p[i][0] - lim) * J.f; if (over > 0) { p[i][0] -= J.f * over * 0.45; q[i][0] = lerp(q[i][0], p[i][0], 0.6); } }
        for (let i = 1; i < n; i++) if (p[i][1] > -7) { p[i][1] = -7; q[i][0] = lerp(q[i][0], p[i][0], 0.5); }
      }
      a0 = a1; out.push(p.map((v) => v.slice()));
    }
    return out;
  }

  // ------------------------------------------------------------------ a scene (one long take)
  /* Q.scene({ id, len, place, order, make: (s) => {...} })   make() writes the fight. s.actor(id, {...}), s.beat(n), s.fx(...), s.cam(...), s.stop(d, n), s.say(...) */
  Q.scene = (o) => {
    const sc = Object.assign({ base: 0, actors: {}, events: [], cams: [], stops: [], says: [], tints: [] }, o);
    sc.actor = (id, q) => (sc.actors[id] = new Actor(sc, id, q));
    sc.beat = (n) => { sc.base += n; return sc; };
    sc.fx = (d, type, q = {}) => { sc.events.push(Object.assign({ d: sc.base + d, type }, q)); return sc; };
    sc.cam = (d, q) => { sc.cams.push(Object.assign({ d: sc.base + d }, q)); return sc; };
    sc.stop = (d, n) => { sc.stops.push([sc.base + d, n]); return sc; };
    sc.make(sc); sc.stops.sort((a, b) => a[0] - b[0]);
    // resolve bodies in the order of time, whoever needs somebody else last
    const L = []; for (const id in sc.actors) sc.actors[id].keys.forEach((k, i) => L.push([k.d, k.o.hit || k.o.pin ? 2 : k.o.near ? 1 : 0, id, i])); L.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    for (const [, , id, i] of L) solveBody(sc.actors[id], i);
    for (let r = 0; r < 2; r++) for (const [, , id, i] of L) { const A = sc.actors[id], k = A.keys[i]; if (r === 0 && k.late) k.late0 = Object.assign({}, k.late); if (r === 1 && k.late0) k.late = k.late0; solveHands(A, k); }
    // drawing → time of the fight. During a stop the bodies only creep
    const n = sc.len, warp = []; let tau = 0, hold = 0, creep = 0, si = 0;
    for (let d = 0; d < n; d++) { if (!hold && si < sc.stops.length && sc.stops[si][0] <= tau) { hold = sc.stops[si++][1]; creep = 0; } if (hold > 0) { warp.push(tau + creep); creep += 0.05; if (--hold === 0) tau++; } else warp.push(tau++); }
    sc.warp = warp; sc.real = (t) => { let d = 0; while (d < n - 1 && warp[d] + 1e-6 < t) d++; return d; };
    sc.J = {}; sc.sim = {};
    for (const id in sc.actors) { const A = sc.actors[id], F = warp.map((t) => A.at(t)); sc.J[id] = F; A.F = F;
      // hair and loose pieces swing late
      let sx = 0, vx = 0, sy = 0, vy = 0; A.sway = F.map((J, d) => { const p = F[Math.max(0, d - 1)], ax = clamp((p.H[0] - J.H[0]) / 60, -2, 2), ay = clamp((p.H[1] - J.H[1]) / 60, -2, 2); vx = vx * 0.55 + (ax - sx) * 0.5; sx += vx; vy = vy * 0.55 + (ay - sy) * 0.5; sy += vy; return [sx, sy]; });
      A.ropes = (A.ch.ropes || []).map((R) => simRope(A, R, F)); const at = (t) => (t === undefined ? -1 : t > warp[n - 1] + 0.99 ? 1e9 : sc.real(t)); A.turn = at(A.o.awake); A.shedD = at(A.o.shed); }
    for (const id in sc.actors) lashRopes(sc.actors[id], sc);
    sc.events = sc.events.filter((e) => e.d <= warp[n - 1] + 0.99); // what begins after the end of the scene is not shown
    for (const e of sc.events) { e.r = sc.real(e.d); const who = typeof e.at === 'string' ? e.at : typeof e.id === 'string' ? e.id : ''; e.q = (sc.actors[who.split('.')[0]] || { o: {} }).o.q || 0; if (e.at && typeof e.at === 'string') { const [id, jn] = e.at.split('.'); e.p = sc.actors[id].jt(e.d, jn).slice(); } else if (e.at) e.p = e.at.slice(); if (e.p) { e.p[0] += e.dx || 0; e.p[1] += e.dy || 0; if (e.y !== undefined) e.p[1] = e.y; } if (e.dirOf && sc.actors[e.dirOf].state(e.d).f < 0) e.dir = 180 - (e.dir || 0); }
    sc.events.sort((a, b) => a.d - b.d); bakeCam(sc); (sc.hidden ? Q.hidden : Q.scenes).push(sc); let t = 0; for (const q of Q.scenes) { const a = q.from || 0, z = q.to || q.len; q.d0 = t - a; q.g0 = t; q.g1 = t + z - a; t = q.g1; } Q.LEN = t; return sc;
  };

  // ------------------------------------------------------------------ camera: follows the fighters like a hand-held dolly, one take
  /* s.cam(d, { on: ['BLUE', 'RAVEN'], z, fl, dx, r, k })   z = zoom, fl = height of the floor line on screen (0..1), k = how fast it follows, cut: 1 = jump there */
  function bakeCam(sc) {
    const C = sc.cams.sort((a, b) => a.d - b.d); let x = null, y = 0, z = 0, r = 0, fl = 0.77, vx = 0; const out = [];
    for (let d = 0; d < sc.len; d++) {
      const t = sc.warp[d]; let i = 0; while (i < C.length - 1 && C[i + 1].d <= t) i++; const c = C[i] || {}; if (c.path) { if (!c.p0) c.p0 = { x: x || 0, z: z || 0.6, fl, r }; const p = c.path(t, c.p0); x = p.x; z = p.z; fl = p.fl; r = p.r || 0; vx = 0; out.push({ x, y: -(fl - 0.5) * H / z, z, r: r + 0.0022 * noise1(d / 34, 4), fl }); continue; } const on = c.on || Object.keys(sc.actors); let a = 1e9, b = -1e9, top = 0, wx = 0, wn = 0;
      for (const id of on) { const J = sc.J[id][d], w = (c.w && c.w[id]) || 1; a = Math.min(a, J.C[0]); b = Math.max(b, J.C[0]); top = Math.min(top, J.H[1]); wx += J.C[0] * w; wn += w; }
      let tz = c.z || 0.68; const need = b - a + 620; if (c.fit !== 0 && c.x === undefined) tz = Math.min(tz, W / need); const tx = c.x !== undefined ? c.x : wx / wn + (c.dx || 0), tfl = c.fl === undefined ? clamp(0.77 + (tz - 0.68) * 0.25, 0.7, 0.84) : c.fl;
      const k = c.k || 0.14, kz = c.kz || 0.09; if (x === null || (c.cut && Math.abs(c.d - t) < 0.5)) { x = tx; z = tz; r = c.r || 0; fl = tfl; vx = 0; } else { vx = vx * 0.55 + (tx - x) * k * 0.45; x += vx; z += (tz - z) * kz; r += ((c.r || 0) - r) * 0.08; fl += (tfl - fl) * 0.08; }
      // keep a high jump in the picture
      const topPx = fl * H + top * z; if (topPx < 60 && !c.lock) fl += (60 - topPx) / H * 0.35;
      out.push({ x, y: -(fl - 0.5) * H / z, z, r: r + 0.0022 * noise1(d / 34, 4), fl });
    }
    // jolts
    for (const e of sc.events) { const p = e.shake || 0; if (!p) continue; for (let a = 0; a < 9; a++) { const c = out[e.r + a]; if (!c) break; const m = p * Math.pow(1 - a / 9, 2); c.x += hs(a, e.r) * m / c.z; c.y += hs(a + 5, e.r) * m * 0.8 / c.z; c.z *= 1 + 0.0016 * m * (1 - a / 9); c.r += hs(a + 9, e.r) * m * 0.0002; } }
    sc.C = out;
  }
  const setCam = (c, m) => { const z = m.z, co = Math.cos(m.r) * z, si = Math.sin(m.r) * z; c.setTransform(co, si, -si, co, W / 2 - co * m.x + si * m.y, H / 2 - si * m.x - co * m.y); };
  Q.setCam = setCam; Q.toScreen = (m, x, y) => { const co = Math.cos(m.r) * m.z, si = Math.sin(m.r) * m.z, dx = x - m.x, dy = y - m.y; return [W / 2 + co * dx - si * dy, H / 2 + si * dx + co * dy]; };

  // ------------------------------------------------------------------ frame
  let main, layer, mid, acc, tinted; const mkc = () => { const k = document.createElement('canvas'); k.width = W; k.height = H; return k.getContext('2d'); };
  Q.init = (cv) => { cv.width = W; cv.height = H; main = cv.getContext('2d', { alpha: false }); layer = mkc(); mid = mkc(); acc = mkc(); tinted = mkc(); for (const k in Q.PLACES) if (Q.PLACES[k].build) Q.PLACES[k].build(); };
  const deep = (m, q) => { const z = 1 / (1 / m.z + q); return Object.assign({}, m, { z, y: m.y * m.z / z }); };      // the camera for somebody who stands q further back
  Q.deep = deep;
  // drawing d of a scene, painted into c (always 1920 x 1080). inner = a picture inside the picture: no fades
  Q.paint = (c, sc, d, inner) => {
    const cam = sc.C[d], t = sc.warp[d], D = { c, sc, d, t, cam, layer, mid, acc };
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.filter = 'none';
    const P = Q.PLACES[sc.place]; D.box = Object.values(sc.actors).map((A) => (t >= A.show[0] && t < A.show[1] && !A.o.q ? A.F[d] : null)); P.back(D, sc.look || {}); Q.fx.under(D);
    const order = (typeof sc.order === 'function' ? sc.order(t) : sc.order) || Object.keys(sc.actors);
    for (const id of order) { const A = sc.actors[id]; if (typeof id === 'function') { setCam(c, cam); id(D); continue; } if (!A || t < A.show[0] || t >= A.show[1]) continue; const m = A.o.q ? deep(cam, A.o.q) : cam, ti = A.o.tint && A.o.tint(t), cl = A.o.clip && A.o.clip(t); if (cl) { c.save(); setCam(c, m); c.beginPath(); c.rect(cl[0] > 0 ? -1e5 : cl[1], -1e5, cl[0] > 0 ? 1e5 + cl[1] : 2e5, 2e5); c.clip(); }
      if (ti && ti[1] > 0.01) { const k = tinted; k.setTransform(1, 0, 0, 1, 0, 0); k.globalAlpha = 1; k.globalCompositeOperation = 'source-over'; k.clearRect(0, 0, W, H); setCam(k, m); Q.drawActor(Object.assign({}, D, { c: k, cam: m }), A); k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = 'source-atop'; k.globalAlpha = Math.min(1, ti[1]); k.fillStyle = ti[0]; k.fillRect(0, 0, W, H); k.globalAlpha = 1; k.globalCompositeOperation = 'source-over'; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(k.canvas, 0, 0); }
      else { setCam(c, m); Q.drawActor(m === cam ? D : Object.assign({}, D, { cam: m }), A); } if (cl) c.restore(); }
    setCam(c, cam); Q.fx.over(D); c.setTransform(1, 0, 0, 1, 0, 0); P.front(D, sc.look || {}); Q.fx.screen(D); if (sc.over) sc.over(D);
    if (sc.fade && !inner) { const [a = 0, b = 0, col = '#000000'] = sc.fade, d1 = d - (sc.from || 0), n1 = (sc.to || sc.len) - (sc.from || 0), k = Math.max(a ? 1 - (d1 + 0.5) / a : 0, b ? 1 - (n1 - d1 - 0.5) / b : 0); if (k > 0) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = Math.min(1, k); c.fillStyle = col; c.fillRect(0, 0, W, H); } }
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; return D;
  };
  Q.sceneAt = (g) => { g = clamp(Math.floor(g + 1e-6), 0, Q.LEN - 1); let sc = Q.scenes[0]; for (const s of Q.scenes) if (s.g0 <= g) sc = s; return [sc, g - sc.d0]; };
  Q.render = (g) => { const [sc, d] = Q.sceneAt(g); return Q.paint(main, sc, d); };      // g = drawing number in the whole episode
  // everything that makes a sound, in seconds: contacts, steps, slides, and the air in front of every blow. pan -1 .. 1 = where on the screen
  Q.events = () => { const o = []; for (const s of Q.scenes) { if (!s.puffs) Q.fxPrep(s);
      const put = (r, x, q) => { if (r < (s.from || 0) || r >= (s.to || s.len)) return; const c = s.C[clamp(Math.round(r), 0, s.len - 1)]; o.push(Object.assign({ t: +((s.d0 + r) / FPS).toFixed(4), pan: isFinite(x) ? +clamp((x - c.x) * c.z / (W / 2), -1.6, 1.6).toFixed(2) : 0 }, q)); };
      for (const e of s.events) if (e.sfx) put(e.r, e.p ? (e.q ? s.C[e.r].x + (e.p[0] - s.C[e.r].x) / (1 + e.q * s.C[e.r].z) : e.p[0]) : s.C[e.r].x, { sfx: e.sfx, p: e.pow || 1, n: e.n, id: ((typeof e.at === 'string' && e.at) || (typeof e.from === 'string' && e.from) || e.id || '').split('.')[0] || undefined });
      for (const a of s.auto) put(a.d, a.x, { sfx: a.type, p: +a.p.toFixed(2), n: a.n, id: a.id });
      for (const id in s.actors) { const A = s.actors[id]; for (const k of A.keys) if ((k.e === 'x' || k.e === 'xk') && k.d >= A.show[0] && k.d < A.show[1]) { const j = k.e === 'xk' ? 'a' : 'h', v = Math.max(...['R', 'L'].map((q) => { const m = A.jt(k.d, j + q), n = A.jt(k.d - 1, j + q); return Math.hypot(m[0] - n[0], m[1] - n[1]); })); put(s.real(k.d), k.st.X, { sfx: 'strike', p: +clamp(v / 260, 0.4, 1.5).toFixed(2), kick: k.e === 'xk' ? 1 : 0, id }); } }
    } return o.sort((a, b) => a.t - b.t); };
})(typeof window !== 'undefined' ? window : globalThis);
