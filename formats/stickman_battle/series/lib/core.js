/* STICKMAN ANIME BATTLE SERIES — core: scene system, camera, actors, hits, stage. (white background, 16:9, 60 fps)
 *
 * Load order: ../../lib/stickman.js, motion.js, rig.js, then core.js, fx.js, cast.js, powers.js, then the episode's scenes.
 * Everything is a PURE function of time: any frame can be rendered alone (render.mjs splits a clip over parallel pages).
 *
 * World units: a hero is ~640 tall, ground is y = 0, up is negative. Camera {x, y, z, r}: z = zoom (0.6 = two-shot).
 *
 * Every drawing function takes D = { c, G, t, lt, cam, dark }.
 *   D.G true  = glow pass: c is a small blurred layer, draw fat simple shapes in the power colour
 *   D.G false = sharp pass on the real picture
 */
(function (G) {
  'use strict';
  const S = G.Stickman, M = G.StickMotion, R = G.StickRig;
  const { clamp, lerp, noise1, rgba, mixc, hexRgb } = S, TAU = Math.PI * 2;
  const [W, H] = G.SERIES_SIZE || [1920, 1080], GS = 0.25;
  const X = G.Series = { W, H, TAU, clamp, lerp, noise1, rgba, mixc, hexRgb, scenes: [], CAST: {}, worlds: {}, DEBUG: false };

  // ------------------------------------------------------------ small maths
  X.h = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7 + 74.7) * 43758.5453; return s - Math.floor(s); }; // 0..1
  X.hs = (i, j = 0) => X.h(i, j) * 2 - 1;
  const E = X.E = {
    lin: (u) => u, out: (u) => 1 - Math.pow(1 - u, 3), out5: (u) => 1 - Math.pow(1 - u, 5), in: (u) => u * u * u, in2: (u) => u * u,
    io: (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2), sm: (u) => u * u * (3 - 2 * u),
    back: (u) => 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2),
  };
  X.pr = (t, a, b, e) => (e ? E[e] : E.lin)(clamp((t - a) / (b - a), 0, 1));             // progress of t in [a,b]
  X.env = (t, a, b, fi = 0.15, fo = 0.15) => clamp(Math.min((t - a) / fi, (b - t) / fo), 0, 1); // fade in/out window
  X.key = (t, ks) => { // [[t, v, ease?], ...]
    if (t <= ks[0][0]) return ks[0][1];
    for (let i = 0; i < ks.length - 1; i++) if (t < ks[i + 1][0]) return lerp(ks[i][1], ks[i + 1][1], E[ks[i + 1][2] || 'sm']((t - ks[i][0]) / (ks[i + 1][0] - ks[i][0])));
    return ks[ks.length - 1][1];
  };

  // ------------------------------------------------------------ canvases
  let main, glow, glow2;
  X.init = (canvas) => {
    canvas.width = W; canvas.height = H;
    main = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
    const mk = () => { const k = document.createElement('canvas'); k.width = W * GS; k.height = H * GS; return k.getContext('2d', { willReadFrequently: true }); };
    glow = mk(); glow2 = mk();
  };
  const setCam = (c, cam, s) => {
    const z = cam.z * s, co = Math.cos(cam.r || 0) * z, si = Math.sin(cam.r || 0) * z;
    c.setTransform(co, si, -si, co, (W / 2) * s - co * cam.x + si * cam.y, (H / 2) * s - si * cam.x - co * cam.y);
  };
  X.setCam = setCam;
  X.toScreen = (cam, x, y) => { const co = Math.cos(cam.r || 0) * cam.z, si = Math.sin(cam.r || 0) * cam.z, dx = x - cam.x, dy = y - cam.y; return [W / 2 + co * dx - si * dy, H / 2 + si * dx + co * dy]; };
  X.screen = (D, f) => { D.c.save(); const s = D.G ? GS : 1; D.c.setTransform(s, 0, 0, s, 0, 0); f(D.c); D.c.restore(); };
  function flushGlow(D, amt = 1) {
    glow2.setTransform(1, 0, 0, 1, 0, 0); glow2.clearRect(0, 0, W * GS, H * GS);
    glow2.filter = `blur(${(5 + 7 * Math.min(1.4, D.cam.z)).toFixed(1)}px)`; glow2.drawImage(glow.canvas, 0, 0); glow2.filter = 'none';
    main.save(); main.setTransform(1, 0, 0, 1, 0, 0);
    if (D.dark > 0.5 || D.pal.add) main.globalCompositeOperation = 'lighter';
    main.globalAlpha = amt; main.drawImage(glow2.canvas, 0, 0, W, H); main.restore();
  }

  // ------------------------------------------------------------ scenes
  /* X.scene({ id, t0, t1, actors: {RED: {foe, keys, ...}}, cams, hits, stage, back, mid, front, over, sfx })
   *  keys : [t, pose, x, air, rot, ease, extra]      t is local to the scene. x / rot carry over. facing is automatic (towards foe).
   *         foe = 'ID' or a number (x). foeAt: (t) => 'ID' | number  when the one he looks at changes during the scene (read at every key).
   *         ease 'cut' = teleport at this time. extra = {f: facing, gait, arc, plant, curl, idle}
   *  cams : [t, {x,y,z,r}, {x,y,z,r} | null, ease]    hard cut at t; glides from the first to the second view until the next cut
   *  hits : [t, power 1-4, x, y, id, opt]             spark + ring + shake + hit-stop (+ impact frame from power 3) + sound event
   *  sfx  : [t, name, gain]                           extra sound events (exported to the audio builder)
   *  world: name in X.worlds (worlds.js). none = the training ground. stage.world does the same and may change with time
   *  stage.pal : { add, rock, rockEdge, dust, dustEdge, radial, shadow } colours of debris / dust / speed lines in this place; add = glow adds light (dark places)
   *  stage.rim : [colour, alpha, dx, dy, grow]        light on the edge of every hero (sun, moon ...)
   *  actor extras: reach: [['R'|'L', (t) => [x, y], (t) => 0..1], ...]   that hand is pulled to a world point (holding hands, touching things)
   *                xf: (t) => ({ x, y, s, flip, r })                     moves the whole actor: other floor heights, upside down, circle around the camera
   *                yaw: (t) => radians                                   turns the body in depth (0 right, PI/2 to the camera, PI left, -PI/2 away); keep f: 1
   *                under / overlay: (D, joints, state, t, aura)          extra drawing behind / in front of the body, in actor space
   *  order may be a function of time (who is in front changes while the camera circles)
   */
  X.scene = (sc) => {
    sc.actors = sc.actors || {}; sc.hits = (sc.hits || []).slice().sort((a, b) => a[0] - b[0]); sc.sfx = sc.sfx || [];
    sc.stops = sc.stops || sc.hits.filter((h) => !(h[5] && h[5].nostop)).map((h) => [h[0], h[5] && h[5].stop !== undefined ? h[5].stop : [0, 0.03, 0.05, 0.085, 0.12][h[1]], (h[5] && h[5].rate) || 0]).filter((s) => s[1] > 0);   // rate 0..1: how fast time runs during the stop (0 = frozen, 0.2 = slow motion)
    const raw = {};
    for (const id in sc.actors) {
      const A = sc.actors[id]; A.id = id; A.ch = X.CAST[A.as || id]; A.s = A.scale || A.ch.scale || 1;
      let x = 0, rot = 0;
      raw[id] = A.keys.map((k) => { if (k[2] !== undefined && k[2] !== null) x = k[2]; if (k[4] !== undefined && k[4] !== null) rot = k[4]; return { t: k[0], pose: k[1], x, air: k[3] || 0, rot, ease: k[5], ex: k[6] || {} }; });
    }
    const xAt = (id, t) => { const K = raw[id]; if (!K) return null; let i = 0; while (i < K.length - 1 && K[i + 1].t <= t) i++; const a = K[i], b = K[Math.min(i + 1, K.length - 1)]; return a === b || t <= a.t ? a.x : (b.ease === 'cut' ? a.x : lerp(a.x, b.x, (t - a.t) / (b.t - a.t))); };
    for (const id in sc.actors) {
      const A = sc.actors[id]; let last = A.f || 1; A.cuts = [];
      const ks = [];
      raw[id].forEach((k) => {
        let f = k.ex.f;
        if (f === undefined) { const foe = A.foeAt ? A.foeAt(k.t) : A.foe, fx = typeof foe === 'number' ? foe : foe ? xAt(foe, k.t) : null; f = fx === null || Math.abs(fx - k.x) < 14 ? last : Math.sign(fx - k.x); }
        last = f;
        const q = Object.assign({ t: k.t, pose: k.pose, x: k.x / A.s, air: k.air / A.s, rot: k.rot, facing: f }, k.ex); delete q.f;
        if (q.arc) q.arc /= A.s;
        if (k.ease === 'cut') { A.cuts.push(k.t); ks.push(Object.assign({}, ks[ks.length - 1], { t: k.t - 0.0005, ease: 'hold', gait: undefined, arc: 0 })); q.ease = 'hold'; }
        else if (k.ease) q.ease = k.ease;
        ks.push(q);
      });
      A.trk = R.track(ks, { seed: A.seed || A.ch.n || 1, idle: A.idle });
    }
    // joints of an actor in world units at scene time lt
    sc.J = (id, lt) => { const A = sc.actors[id]; return X.joints(A, sc.warp(lt)); };
    sc.warp = (lt) => {
      let tw = lt;
      for (const [ts, d, r = 0] of sc.stops) { if (lt <= ts || lt >= ts + 2 * d) continue; tw = lt < ts + d ? ts + r * (lt - ts) : ts + r * d + (2 - r) * (lt - ts - d); }
      return tw;
    };
    sc.hits = sc.hits.map((q) => { if (typeof q[2] !== 'string') return q; const [id, j] = q[2].split('.'), A = sc.actors[id], w = X.joints(A, q[0]), p = w[j], o = q[5] || {}; return [q[0], q[1], p[0] + (o.dx || 0), p[1] + (q[3] || 0), q[4] || id, o]; });
    X.scenes.push(sc); X.scenes.sort((a, b) => a.t0 - b.t0);
    return sc;
  };
  // hand targets: two-bone arm IK towards a world point, k = how much the hand obeys it
  const reach = (A, w, tw) => { for (const [side, to, k] of A.reach) { const u = k ? clamp(k(tw), 0, 1) : 1; if (u <= 0) continue; const p = to(tw); if (!p) continue; const s = A.s, x0 = w['h' + side], q = A.xf ? unxf(A.xf(tw), p) : p, tx = lerp(x0[0], q[0] / s, u), ty = lerp(x0[1], (q[1] - (A.lane || 0)) / s, u), U = S.B.UPPER_ARM, L = S.B.FOREARM, a = w.S, dx = tx - a[0], dy = ty - a[1], d = clamp(Math.hypot(dx, dy), Math.abs(U - L) + 4, U + L - 1), b = Math.atan2(dy, dx), g = Math.acos(clamp((U * U + d * d - L * L) / (2 * U * d), -1, 1)) * w.sx; w['e' + side] = [a[0] + Math.cos(b + g) * U, a[1] + Math.sin(b + g) * U]; w['h' + side] = [a[0] + Math.cos(b) * d, a[1] + Math.sin(b) * d]; } return w; };
  // turn the flat pose around its vertical axis: 0 = as drawn, PI/2 = faces the camera, PI = the other way, -PI/2 = shows the back
  const SIDE = { e: 30, h: 46, k: 20, a: 30, t: 40 };
  const turn = (w, a) => { const k = Math.cos(a), q = Math.sin(a), x0 = w.P[0], f = w.sx; for (const j in w) if (Array.isArray(w[j])) w[j][0] = x0 + (w[j][0] - x0) * k + (j.length > 1 ? (j[1] === 'R' ? -1 : 1) * SIDE[j[0]] * q : 0); w.fx = k * f; w.back = clamp((-q - 0.3) / 0.3, 0, 1); if (k < 0) w.sx = w.facing = -f; return w; };
  const jts = (A, tw, st) => { const w = R.joints(st || A.trk(tw)); if (A.yaw) turn(w, A.yaw(tw)); return A.reach ? reach(A, w, tw) : w; };
  const toxf = (q, p) => { const s = q.s === undefined ? 1 : q.s, x = p[0] * s, y = p[1] * s * (q.flip || 1), co = Math.cos(q.r || 0), si = Math.sin(q.r || 0); return [(q.x || 0) + x * co - y * si, (q.y || 0) + x * si + y * co]; };
  const unxf = (q, p) => { const s = q.s === undefined ? 1 : q.s, dx = p[0] - (q.x || 0), dy = p[1] - (q.y || 0), co = Math.cos(q.r || 0), si = Math.sin(q.r || 0); return [(dx * co + dy * si) / s, (-dx * si + dy * co) / s / (q.flip || 1)]; };
  X.jointsAt = jts;                                                                       // joints in the actor's own space (cloth and chains look back in time with it)
  X.joints = (A, tw) => {
    const st = A.trk(tw), w = jts(A, tw, st), s = A.s, ly = A.lane || 0, o = { f: w.sx, st, loc: w }, q = A.xf && A.xf(tw);
    for (const k in w) if (Array.isArray(w[k])) { o[k] = [w[k][0] * s, w[k][1] * s + ly]; if (q) o[k] = toxf(q, o[k]); }
    return o;
  };

  // ------------------------------------------------------------ camera
  function camAt(sc, lt) {
    const C = sc.cams; let i = 0; while (i < C.length - 1 && C[i + 1][0] <= lt) i++;
    const [t0, a, b, e] = C[i], t1 = i < C.length - 1 ? C[i + 1][0] : sc.t1 - sc.t0;
    const va = typeof a === 'function' ? a(lt, sc) : a;
    let v = { x: va.x, y: va.y, z: va.z, r: va.r || 0 };
    if (b) { const u = E[e || 'sm'](clamp((lt - t0) / (t1 - t0), 0, 1)), vb = typeof b === 'function' ? b(lt, sc) : Object.assign({}, v, b); v = { x: lerp(v.x, vb.x, u), y: lerp(v.y, vb.y, u), z: v.z * Math.pow(vb.z / v.z, u), r: lerp(v.r, vb.r || 0, u) }; }
    let sx = 0, sy = 0, sr = 0, pz = 1;
    const add = (age, amp, dur) => { if (age < 0 || age > dur) return; const k = amp * Math.pow(1 - age / dur, 2); sx += k * noise1(age * 34 + amp, 1); sy += k * noise1(age * 38 + amp, 2); sr += k * 0.00045 * noise1(age * 26, 3); };
    for (const h of sc.hits) { const age = lt - h[0], p = h[1]; if (h[0] < t0 - 0.05) continue; add(age, [0, 9, 20, 38, 70][p] * ((h[5] && h[5].shake) || 1), [0, 0.2, 0.32, 0.5, 0.9][p]); if (age >= 0 && age < 0.3 && p >= 2) pz += [0, 0, 0.03, 0.06, 0.09][p] * Math.pow(1 - age / 0.3, 2); }
    for (const q of sc.quakes || []) if (lt > q[0] && lt < q[1]) { const k = q[2] * X.env(lt, q[0], q[1], 0.25, 0.25); sx += k * noise1(lt * 30, 5); sy += k * noise1(lt * 33, 6); }
    v.z *= pz; v.x += sx / v.z; v.y += sy / v.z; v.r += sr; v.cut = t0;
    return v;
  }

  // ------------------------------------------------------------ actors
  const val = (v, lt, d) => (v === undefined ? d : typeof v === 'function' ? v(lt) : v);
  function ribbon(c, pts, w, col) { // tapered trail, newest first
    const n = pts.length; if (n < 3) return; c.beginPath(); const L = [], Rr = [];
    for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, k = w * (1 - i / (n - 1)); L.push([pts[i][0] - dy / l * k, pts[i][1] + dx / l * k]); Rr.push([pts[i][0] + dy / l * k, pts[i][1] - dx / l * k]); }
    c.moveTo(L[0][0], L[0][1]); for (const p of L) c.lineTo(p[0], p[1]); for (const p of Rr.reverse()) c.lineTo(p[0], p[1]); c.closePath(); c.fillStyle = col; c.fill();
  }
  X.ribbon = ribbon;
  X.drawActor = (D, A, lt, tw) => {
    if (A.time) D = Object.assign({}, D, { t: A.time(lt) });          // own clock (frozen time)
    const al = val(A.alpha, lt, 1); if (al <= 0.01) return;
    const c = D.c, ch = A.ch, au = val(A.aura, lt, 1), st = A.trk(tw), loc = jts(A, tw, st), s = A.s;
    let cut = -1e9; for (const q of A.cuts) if (q <= tw) cut = Math.max(cut, q); cut = Math.max(cut, D.cam.cut < lt - 0.001 ? -1e9 : -1e9);
    const hist = (dt) => jts(A, Math.max(cut, tw - dt));
    c.save(); c.globalAlpha *= al; if (A.xf) { const q = A.xf(tw), k = q.s === undefined ? 1 : q.s; c.translate(q.x || 0, q.y || 0); c.rotate(q.r || 0); c.scale(k, k * (q.flip || 1)); } c.translate(0, A.lane || 0); c.scale(s, s);
    if (D.G) { if (A.under) A.under(D, loc, st, lt, au); if (au > 0) ch.glow(D, A, st, loc, au, lt); if (A.overlay) A.overlay(D, loc, st, lt, au); c.restore(); return; }
    // floor shadow
    if (!A.noShadow) { const hgt = Math.max(0, -loc.P[1] - 300), k = clamp(1 - hgt / 1400, 0.15, 1); c.fillStyle = D.pal.shadow || (D.dark > 0.5 ? 'rgba(0,0,0,0.5)' : `rgba(40,40,60,${0.17 * k})`); c.beginPath(); c.ellipse(loc.C[0], 6, 150 * (0.6 + 0.4 * k), 15 * k, 0, 0, TAU); c.fill(); }
    if (A.under) A.under(D, loc, st, lt, au);
    if (ch.behind) ch.behind(D, A, st, loc, au, lt, hist);
    // body ghosts on fast moves
    const p1 = hist(1 / 60), sp = Math.hypot(loc.C[0] - p1.C[0], loc.C[1] - p1.C[1]) * 60;
    if (sp > 900) for (let i = 5; i >= 1; i--) { const dt = i * 0.011, w2 = hist(dt), s2 = A.trk(Math.max(cut, tw - dt)); R.silhouette(c, w2, null, s2.pose, rgba(mixc(ch.color === '#FFFFFF' ? ch.halo : ch.color, [0, 0, 0], 0.15), 0.2 * (1 - i / 6) * clamp((sp - 900) / 1200, 0.3, 1)), 2); }
    // fist / foot trails
    if (A.trail !== false) for (const j of ['hR', 'hL', 'aR', 'aL']) {
      const pts = []; for (let i = 0; i < 9; i++) pts.push(hist(i * 0.012)[j]);
      const v = Math.hypot(pts[0][0] - pts[2][0], pts[0][1] - pts[2][1]) / 0.024;
      if (v > 1700) { const k = clamp((v - 1700) / 2500, 0.25, 1); ribbon(c, pts, 30, rgba(ch.halo, 0.75 * k)); ribbon(c, pts, 17, rgba(ch.color, 0.95 * k)); ribbon(c, pts, 7, `rgba(255,255,255,${0.9 * k})`); }
    }
    const rim = D.stage && D.stage.rim; if (rim && !ch.dark) { c.save(); c.translate(rim[2], rim[3]); R.silhouette(c, loc, hist(1 / 30), st.pose, rgba(rim[0], rim[1]), rim[4] === undefined ? 4 : rim[4]); c.restore(); }
    ch.body(D, A, st, loc, au, lt, hist);
    if (ch.sharp && au > 0.05) ch.sharp(D, A, st, loc, au, lt, hist);
    if (A.overlay) A.overlay(D, loc, st, lt, au);
    c.restore();
  };

  // ------------------------------------------------------------ frame
  const DUR = () => Math.max(...X.scenes.map((s) => s.t1));
  X.duration = DUR;
  X.render = (t) => {
    t = clamp(t, 0, DUR() - 1e-4);
    let sc = X.scenes[0]; for (const s of X.scenes) if (s.t0 <= t + 1e-6) sc = s;
    const lt = Math.abs(t - sc.t0) < 1e-6 ? 0 : t - sc.t0, cam0 = camAt(sc, lt), cam = X.reframe ? X.reframe(cam0, sc, lt, t) : cam0, tw = sc.warp(lt);
    const stg = typeof sc.stage === 'function' ? sc.stage(lt) : sc.stage || {};
    const D = { c: main, G: false, t, lt, cam, dark: stg.dark || 0, pal: stg.pal || {}, sc, stage: stg }, place = X.worlds[stg.world || sc.world];
    main.setTransform(1, 0, 0, 1, 0, 0); main.globalAlpha = 1; main.globalCompositeOperation = 'source-over'; main.filter = 'none';
    (place || X.stage)(D, stg);
    const order = (typeof sc.order === 'function' ? sc.order(lt) : sc.order) || Object.keys(sc.actors), acts = order.map((id) => sc.actors[id]).filter((A) => A && (!A.show || (lt >= A.show[0] && lt < A.show[1])));
    // back glow, back effects, actors
    glow.setTransform(1, 0, 0, 1, 0, 0); glow.clearRect(0, 0, W * GS, H * GS); setCam(glow, cam, GS); D.c = glow; D.G = true;
    if (sc.back) { glow.save(); sc.back(D, lt); glow.restore(); }
    for (const A of acts) X.drawActor(D, A, lt, tw);
    flushGlow(D);
    D.c = main; D.G = false; setCam(main, cam, 1);
    if (sc.back) { main.save(); sc.back(D, lt); main.restore(); }
    for (const A of acts) X.drawActor(D, A, lt, tw);
    // front effects + hits
    const live = sc.hits.filter((h) => lt >= h[0] && lt < h[0] + 1.1 && !(h[5] && h[5].nofx));
    if (sc.front || live.length) {
      for (const g of [true, false]) {
        if (g) { glow.setTransform(1, 0, 0, 1, 0, 0); glow.clearRect(0, 0, W * GS, H * GS); setCam(glow, cam, GS); D.c = glow; D.G = true; } else { D.c = main; D.G = false; setCam(main, cam, 1); }
        for (const h of live) { D.c.save(); X.fx.hit(D, h, lt - h[0]); D.c.restore(); }
        if (sc.front) { D.c.save(); sc.front(D, lt); D.c.restore(); }
        if (g) flushGlow(D);
      }
    }
    if (place && place.fore) { main.save(); place.fore(D, stg); main.restore(); }     // things between the camera and the actors (leaves, mist, snow)
    main.setTransform(1, 0, 0, 1, 0, 0);
    // speed lines + impact frames from hits, then the scene's own overlay
    for (const h of live) {
      const age = lt - h[0], p = h[1]; if (p < 3 || (h[5] && h[5].noimpact)) continue;
      const [sx, sy] = X.toScreen(cam, h[2], h[3]);
      if (age < 0.28) X.fx.radial(D, sx, sy, 1 - age / 0.28, D.pal.radial || (D.dark > 0.5 ? '#ff5068' : '#000'), p === 4 ? 1.2 : 0.8);
      const f = Math.floor(age * 60 + 0.01);
      if (f < 2 || (p === 4 && f >= 4 && f < 6)) X.fx.invert(main, X.CAST[h[4]] ? X.CAST[h[4]].color : '#ffffff', sx, sy, p);
    }
    if (sc.over) { main.save(); sc.over(D, lt); main.restore(); }
    main.setTransform(1, 0, 0, 1, 0, 0); main.globalAlpha = 1; main.globalCompositeOperation = 'source-over';
    return D;
  };

  // events for the audio builder: hits + sfx in global time
  X.events = () => { const o = []; for (const s of X.scenes) { for (const h of s.hits) if (!(h[5] && h[5].mute)) o.push({ t: +(s.t0 + h[0]).toFixed(3), hit: h[1], who: h[4] || '' }); for (const q of s.sfx) o.push({ t: +(s.t0 + q[0]).toFixed(3), sfx: q[1], g: q[2] === undefined ? 1 : q[2] }); } return o.sort((a, b) => a.t - b.t); };

  // ------------------------------------------------------------ stage: the training ground (locked for every EP)
  /* o: { dark 0..1 (white → eclipse black/red), red 0..1 (red tint), dmg 0..1 (destruction), craters: [[x, r]], grey 0..1 (frozen time),
         burn 0..1 (banners burnt), wind, motes } */
  const BANN = ['RED', 'BLUE', 'YELLOW', 'PURPLE', 'CYAN', 'GREEN', 'WHITE', 'VOID', 'ORANGE', 'MAGENTA'];
  const mix3 = (a, b, u) => { const m = mixc(a, b, u); return `rgb(${m[0]},${m[1]},${m[2]})`; };
  X.stage = (D, o) => {
    const c = D.c, cam = D.cam, dk = o.dark || 0, rd = o.red || 0, dmg = o.dmg || 0, t = D.t, z = cam.z;
    const sky0 = mixc(mixc('#ffffff', '#ffe3e6', rd), '#050103', dk), sky1 = mixc(mixc('#f3f5f9', '#ffc4cb', rd), '#3a0410', dk);
    const hy = clamp(H / 2 + (-70 - cam.y) * z, -400, H + 400);
    const g = c.createLinearGradient(0, 0, 0, Math.max(10, hy)); g.addColorStop(0, `rgb(${sky0})`); g.addColorStop(1, `rgb(${sky1})`);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.save(); c.translate(W / 2, H / 2); c.rotate(cam.r || 0); c.translate(-W / 2, -H / 2);
    const X0 = -240, X1 = W + 240;
    // ink-wash mountains
    const ridge = (seed, amp, p, zl, col, step) => { c.beginPath(); c.moveTo(X0, hy + 4); for (let sx = X0; sx <= X1; sx += 30) { const u = (sx - W / 2) / zl + cam.x * p; const n = 0.5 + 0.5 * noise1(u / step, seed) + 0.25 * noise1(u / step * 2.3, seed + 1) + 0.07 * noise1(u / step * 7, seed + 2); c.lineTo(sx, hy - Math.max(0.05, n) * amp * Math.pow(zl, 0.6)); } c.lineTo(X1, hy + 4); c.closePath(); c.fillStyle = col; c.fill(); };
    const zf = (p) => Math.pow(z, p);
    ridge(3, 420, 0.06, zf(0.25), mix3(mixc('#eff1f6', '#ffd6db', rd), '#22040a', dk), 520);
    ridge(9, 260, 0.12, zf(0.35), mix3(mixc('#e6e9f0', '#fbc2c9', rd), '#160207', dk), 380);
    // temple roofs behind the arena
    for (let i = -2; i <= 2; i++) {
      const p = 0.4, zl = zf(0.7) * 0.8, bx = W / 2 + (i * 1500 + 300 - cam.x * p) * zl, big = i % 2 ? 0.8 : 1.15; if (bx < -900 || bx > W + 900) continue;
      const col = mix3(mixc('#dadee7', '#f2aab3', rd), '#0d0104', dk), lit = mix3(mixc('#eceff4', '#ffd0d5', rd), '#2c050c', dk), q = zl * big;
      c.save(); c.translate(bx, hy); c.scale(q, q); if (dmg > 0.6 && i % 2) c.rotate(0.09 * Math.sign(i));
      for (let f = 0; f < 3; f++) { const w = 330 - f * 75, y = -f * 175; c.fillStyle = lit; c.fillRect(-w * 0.62, y - 130, w * 1.24, 132); c.fillStyle = col; for (let k = -2; k <= 2; k++) c.fillRect(k * w * 0.27 - 9, y - 130, 18, 132);
        if (dmg > 0.75 && f === 2 && i !== 0) continue;
        c.beginPath(); c.moveTo(-w - 40, y - 118); c.quadraticCurveTo(-w * 0.6, y - 142, -w * 0.45, y - 192); c.lineTo(w * 0.45, y - 192); c.quadraticCurveTo(w * 0.6, y - 142, w + 40, y - 118); c.quadraticCurveTo(0, y - 134, -w - 40, y - 118); c.fill(); }
      if (dmg <= 0.75 || i === 0) c.fillRect(-7, -600, 14, 70);
      c.restore();
    }
    c.restore();
    // ground plane (world space)
    setCam(c, cam, 1);
    const x0 = cam.x - 1150 / z, x1 = cam.x + 1150 / z, by = Math.max(400, cam.y + (H * 2 / 3) / z), top = -70;
    const gg = c.createLinearGradient(0, top, 0, 700); gg.addColorStop(0, mix3(mixc('#eceef3', '#ffccd2', rd), '#2a040b', dk)); gg.addColorStop(1, mix3(mixc('#cfd3dc', '#e8909c', rd), '#0a0103', dk));
    c.fillStyle = gg; c.fillRect(x0, top, x1 - x0, by - top);
    c.strokeStyle = mix3(mixc('#b9bec9', '#cf7a86', rd), '#7a0a1c', dk); c.lineWidth = 2.5; c.globalAlpha = 0.6; c.beginPath();
    const vy = -1500, k1 = (by - vy) / (top - vy); for (let x = Math.floor(x0 / 260) * 260 - 1040; x <= x1 + 1040; x += 260) { c.moveTo(x, top); c.lineTo(cam.x + (x - cam.x) * k1, by); }
    for (let i = 1, y = 26; i < 9 && y < by; i++) { c.moveTo(x0, top + y); c.lineTo(x1, top + y); y *= 1.75; } c.stroke(); c.globalAlpha = 1;
    c.lineWidth = 5; c.strokeStyle = mix3(mixc('#8f95a3', '#a8404f', rd), '#c01028', dk); c.beginPath(); c.moveTo(x0, top); c.lineTo(x1, top); c.stroke();
    // ten banners, one per hero
    const burn = o.burn || 0, wind = o.wind === undefined ? 1 : o.wind;
    BANN.forEach((id, i) => {
      const bx = -2475 + i * 550; if (bx < x0 - 300 || bx > x1 + 300) return;
      const fall = dmg > 0.55 && X.h(i, 5) < (dmg - 0.4) * 1.2, ht = fall ? 330 + 200 * X.h(i, 6) : 820, col0 = X.CAST[id] ? X.CAST[id].halo : [200, 200, 200];
      c.save(); c.translate(bx, top); if (fall) c.rotate(0.12 * X.hs(i, 8));
      c.fillStyle = mix3(mixc('#8d92a0', '#7a3a44', rd), '#150206', dk); c.fillRect(-9, -ht, 18, ht); c.fillRect(-26, -12, 52, 12);
      if (!fall) {
        c.beginPath(); c.arc(0, -ht, 14, 0, TAU); c.fill(); c.fillRect(-9, -ht + 30, 210, 10);
        const len = 470 * (1 - 0.45 * burn), n = 10; const wv = (q) => (noise1(t * 1.4 * wind - q * 1.3, i) * 26 + Math.sin(t * 3.1 * wind - q * 5 + i) * 12) * q;
        c.beginPath(); for (let k = 0; k <= n; k++) { const q = k / n; c.lineTo(20 + wv(q), -ht + 42 + q * len); }
        if (burn > 0) for (let k = 0; k <= 8; k++) c.lineTo(20 + wv(1) + k * 21, -ht + 42 + len - 60 * burn * X.h(k, i) - 10 * noise1(t * 4, k)); else c.lineTo(103 + wv(1), -ht + 42 + len - 55);
        for (let k = n; k >= 0; k--) { const q = k / n; c.lineTo(188 + wv(q), -ht + 42 + q * len); } c.closePath();
        c.fillStyle = mix3(mixc(mixc(col0, '#ffffff', 0.7), '#1a0306', burn * 0.92), '#0d0103', dk * 0.8); c.fill();
        c.save(); c.clip(); c.fillStyle = burn > 0.3 ? rgba('#ff2038', 0.5 * burn) : 'rgba(255,255,255,0.75)'; c.beginPath(); c.arc(104 + wv(0.35), -ht + 190, 42, 0, TAU); c.fill(); c.fillStyle = burn > 0.3 ? '#1a0306' : rgba(mixc(col0, '#ffffff', 0.25), 1); c.beginPath(); c.arc(104 + wv(0.35), -ht + 190, 26, 0, TAU); c.fill(); c.restore();
      }
      c.restore();
    });
    // craters + cracks + rubble
    for (const q of o.craters || []) X.fx.crater(D, q[0], q[1], q[2] || 1, dk, q[3]);
    if (dmg > 0) for (let i = 0; i < 46; i++) { if (X.h(i, 31) > dmg) continue; const x = -3000 + 6000 * X.h(i, 32), y = -50 + 210 * Math.pow(X.h(i, 33), 1.6), r = (16 + 46 * X.h(i, 34)) * (0.8 + y / 260); if (x < x0 - 80 || x > x1 + 80) continue; X.fx.rock(c, x, y - r * 0.4, r, i, X.h(i, 35) * 6, mix3('#a7acb8', '#14060a', Math.max(dk, 0.25 * rd)), mix3('#6b7080', dk > 0.5 ? '#c01028' : '#43303a', dk)); }
    // drifting motes: something always moves
    const nm = o.motes === undefined ? 26 : o.motes, ember = dk > 0.3 || rd > 0.3 || burn > 0.4;
    for (let i = 0; i < nm; i++) { const sp = 40 + 90 * X.h(i, 2), px = ((X.h(i, 1) * 4000 + t * sp * (ember ? 0.4 : wind) - cam.x * 0.9) % 4000 + 4000) % 4000 - 2000 + cam.x, py = ember ? 120 - ((X.h(i, 3) * 1500 + t * (90 + 160 * X.h(i, 4))) % 1500) : -60 - 1000 * X.h(i, 3) + 40 * Math.sin(t * 0.8 + i); const r = 3 + 6 * X.h(i, 5); c.fillStyle = ember ? (i % 3 ? 'rgba(230,20,46,0.8)' : 'rgba(20,4,8,0.85)') : 'rgba(150,158,175,0.35)'; c.beginPath(); c.arc(px, py, r, 0, TAU); c.fill(); }
    if (o.grey) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'multiply'; c.fillStyle = rgba('#b9bcc6', o.grey); c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over'; }
    c.setTransform(1, 0, 0, 1, 0, 0);
  };
})(typeof window !== 'undefined' ? window : globalThis);
