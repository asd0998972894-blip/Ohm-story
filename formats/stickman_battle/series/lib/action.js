/* STICKMAN ANIME BATTLE SERIES — action layer (EP.3 onwards): low wide poses, snap timing, big words. Guide: ../MOTION_GUIDE.md
 *
 * Load order: powers.js → legs.js → action.js → ultimates.js. It only ADDS things: a page that does not load it (EP.1) looks exactly as before.
 *
 *   X.fight({...})   same as X.scene({...}) plus:
 *     actors[ID].keys = X.act([[t, pose, x, air, rot, 'snap', extra], ...])   'snap' = arrives in 0.045 s; the pose before it keeps sinking (moving hold)
 *     hits : [t, power, 'ID.joint' | x, y, id, { dir, heavy, charge }]        dir (degrees, 0 = right, -90 = up) → new burst; heavy → impact frames
 *     dash : [[ID, t0, t1]]           afterimage left behind + body blur
 *     skid : [[ID, t0, t1]]           row of dust and a furrow under a body that slides on the ground
 *     dims : [[t0, t1, alpha, colour, fadeIn, fadeOut]]   darkens the stage only, never the fighters
 *     says : [[t0, t1, ID, 'TEXT', { size, dx, dy, shout }]]                  words above the head, in the speaker's colour
 *     titles: [[t0, t1, ID, 'SKILL NAME', { dy, dx, max, tall, wide, hgt, gap, hold }]]   giant torn letters behind the fighters
 *                (dx, dy = middle in screen pixels, wide = share of the picture width, hgt = height of the letters in pixels)
 *                                     gap = room between the words for a body; hold = seconds the stage stays dark after the letters are gone
 *   X.follow([IDs], { z, y })   camera that follows the middle of the fighters
 */
(function (G) {
  'use strict';
  const X = G.Series, S = G.Stickman, M = G.StickMotion, R = G.StickRig, F = X.fx, B = S.B;
  const { clamp, lerp, noise1, rgba, mixc, h, hs, pr, env, E, TAU, W, H } = X, DEG = 180 / Math.PI;
  const poseOf = (p) => (typeof p === 'string' ? S.POSES[p] || (() => { throw new Error('unknown pose ' + p); })() : p);
  const tone = (k) => (k.color === '#FFFFFF' ? rgba(k.halo, 1) : k.color);

  // ================================================================ 1. poses
  // two-bone arm: hand at (dx forward, dy down) from the shoulder. e = -1 elbow back (normal), 1 elbow up / forward
  const armIK = (dx, dy, e = -1) => { const U = B.UPPER_ARM, L = B.FOREARM, d = Math.hypot(dx, dy) || 1, q = clamp(d, Math.abs(U - L) + 2, U + L - 0.5), tx = dx * q / d, ty = dy * q / d, th = Math.atan2(tx, ty) + e * Math.acos(clamp((U * U + q * q - L * L) / (2 * U * q), -1, 1)); return [th * DEG, Math.atan2(tx - Math.sin(th) * U, ty - Math.cos(th) * U) * DEG]; };
  /* X.low(hip, front, back, lean, armR, armL, o): hip = height above the floor (standing 298), feet at front / back of the hip.
   * An arm is [upper, fore] in degrees (0 down, 90 forward, 180 up) or { x, y, e } = where the hand is (x from the hip, y above the floor).
   * The result carries .sink: the same pose a little lower, used for the moving hold. */
  X.low = (hip, front, back, lean, armR, armL, o = {}) => {
    const mk = (hp, ln) => { const curl = o.curl || 0, a = S.vec(180 - ln), b = S.vec(180 - ln - curl), sx = (a[0] * 0.55 + b[0] * 0.41) * B.TORSO, sy = (a[1] * 0.55 + b[1] * 0.41) * B.TORSO;
      const arm = (q) => (Array.isArray(q) ? q : armIK(q.x - sx, hp - (q.y || 0) - sy, q.e).map((v) => v - curl * 0.5));
      return { lean: ln, curl, armR: arm(armR), armL: arm(armL), legR: o.legR || M.legIK(front, hp), legL: o.legL || M.legIK(back, hp), hands: o.hands || { R: 'fist', L: 'fist' } }; };
    const p = mk(hip, lean); p.sink = mk(hip * (o.sink || 0.84), lean + (lean < 0 ? -4 : 4)); return p;
  };
  const low = X.low, OPEN = { R: 'open', L: 'open' };
  const NEW = {
    // stances
    aWide: low(150, 235, -235, 14, [66, 40], [-64, -36], { curl: 6 }), aWideLow: low(88, 268, -268, 22, [74, 30], [-70, -28], { curl: 10, sink: 0.9 }), aGuard: low(185, 130, -190, 24, [66, 148], [26, 156], { curl: 8 }),
    aFour: low(140, 40, -215, 84, { x: 265, y: 0 }, { x: 150, y: 0 }, { curl: -22, hands: OPEN }), aFourLow: low(96, 70, -250, 92, { x: 285, y: 0 }, { x: 165, y: 0 }, { curl: -26, hands: OPEN, sink: 0.9 }),
    aDash: low(200, 0, 0, 80, [-86, -92], [-104, -98], { curl: -8, legR: [84, 30], legL: [-82, -86] }), aLand: low(88, 70, -210, 60, { x: 150, y: 0 }, [-124, -150], { curl: -8 }),
    // punches: coil → hit
    aCoil: low(140, 120, -215, 8, [-86, 20], [72, 146], { curl: -14 }), aLunge: low(118, 165, -270, 42, [90, 91], [-82, -112], { curl: 8, sink: 0.72 }),
    aCoilL: low(150, 130, -205, 30, [66, 150], [-96, -20], { curl: 6 }), aLungeL: low(126, 175, -262, 44, [-70, -130], [90, 91], { curl: 10, sink: 0.72 }),
    aUpCoil: low(74, 120, -248, 58, [-34, 26], [78, 150], { curl: 22 }), aUpper: low(284, 26, -84, -16, [166, 178], [-46, -22], { curl: -18, sink: 0.96 }),
    aHookCoil: low(130, 150, -220, 2, [-120, -60], [60, 150], { curl: -18 }), aHook: low(112, 190, -262, 34, [112, 62], [-90, -140], { curl: 18 }),
    aBigCoil: low(120, 175, -250, -20, [-128, -74], [84, 128], { curl: -22 }), aBig: low(96, 205, -282, 56, [89, 90], [-96, -124], { curl: 6, sink: 0.8 }),
    // kicks
    aSweepCoil: low(80, 60, -150, 40, [70, 140], { x: -110, y: 0 }, { curl: 20 }), aSweep: low(86, 284, -46, -34, [118, 150], { x: -230, y: 0, e: 1 }, { curl: 12 }),
    aKick: low(236, 0, -46, -58, [30, 80], [-120, -84], { curl: -8, legR: [97, 95] }), aKickHigh: low(288, 0, -20, -52, [20, 60], [-128, -96], { curl: -8, legR: [131, 129], sink: 0.97 }),
    aAxeUp: low(292, 0, -10, -16, [30, 110], [-70, -40], { legR: [170, 172], curl: -8 }), aAxe: low(200, 0, -60, 34, [-40, -20], [-80, -50], { legR: [68, 62], curl: 14 }),
    aBackKick: low(210, 0, 70, -76, [150, 175], { x: -250, y: 0, e: 1 }, { legR: [100, 97] }), aKnee: low(270, 0, -70, 14, [60, 150], [-60, 20], { legR: [112, -14], curl: 14 }),
    // in the air
    aTuck: low(150, 0, 0, 46, [96, 40], [80, 30], { curl: 40, legR: [140, -8], legL: [126, -22] }), aDive: low(150, 0, 0, 62, [82, 82], [-96, -128], { curl: 4, legR: [-34, -84], legL: [-64, -96] }),
    aSlamUp: low(200, 0, 0, -26, [196, 214], [188, 204], { curl: -26, legR: [44, -40], legL: [-20, -96] }), aSlam: low(130, 160, -230, 66, [44, 24], [52, 32], { curl: 24 }),
    aHover: low(260, 0, 0, -10, [126, 158], [-126, -158], { curl: -10, legR: [30, -30], legL: [-12, -52], hands: OPEN }), aSky: low(236, 130, -170, -10, [176, 179], [-46, -18], { curl: -8, hands: { R: 'open', L: 'fist' } }),
    // being hit
    hGut: low(226, 60, -130, 40, [92, 62], [74, 40], { curl: 34, hands: OPEN }), hUp: low(268, 120, -66, -34, [60, 96], [-70, -30], { curl: -40, hands: OPEN }), hDown: low(128, 110, -190, 76, [8, -30], [-60, -88], { curl: 34, hands: OPEN }),
    hSpin: low(214, 150, -160, 26, [-40, -90], [120, 84], { curl: 30, hands: OPEN }), aSpring: low(136, 44, -74, 16, [-52, -34], [-74, -52], { curl: 10 }), aCup: low(118, 190, -200, 34, { x: 200, y: 96 }, { x: 176, y: 84 }, { curl: 12, hands: OPEN }), aThrow: low(262, 84, -118, -18, [168, 176], [156, 168], { curl: -14, hands: OPEN }),
    hFold: low(200, 0, 0, 58, [104, 84], [96, 78], { curl: 52, legR: [92, 62], legL: [80, 48], hands: OPEN }), hFly: low(200, 0, 0, 22, [108, 100], [84, 78], { curl: 36, legR: [86, 92], legL: [62, 74], hands: OPEN }), hArch: low(200, 0, 0, -58, [-150, -170], [170, 150], { curl: -44, legR: [40, 10], legL: [10, -40], hands: OPEN }),
    hSkid: low(120, 60, -262, 74, { x: 270, y: 0 }, [-118, -96], { curl: -20, hands: OPEN }), hKneel: low(150, 96, -120, 46, { x: 170, y: 0 }, [-20, 30], { curl: 14, legL: [-8, -92] }),
    // the villain: same idea, hands a little higher because of the claws
    vLow: low(196, 120, -170, 30, [48, 84], [-34, 16], { curl: 10, hands: OPEN }), vFour: low(150, 60, -210, 78, { x: 262, y: 52 }, { x: 120, y: 52 }, { curl: -30, hands: OPEN }), vSkid: low(128, 70, -262, 70, { x: 262, y: 50 }, [-126, -112], { curl: -18, hands: OPEN }),
    vSwing: low(150, 170, -250, 40, [86, 66], [-96, -124], { curl: 14, hands: OPEN }), vSwingUp: low(210, 120, -190, -12, [150, 168], [-70, -40], { curl: -16, hands: OPEN }), vCoil: low(150, 130, -220, -8, [-134, -178], [66, 110], { curl: -26, hands: OPEN }),
  };
  for (const k in NEW) { if (S.POSES[k]) throw new Error('pose name already used: ' + k); S.POSES[k] = NEW[k]; }
  X.ACTION_POSES = Object.keys(NEW);

  // ================================================================ 2. timing: snap in, then a hold that never freezes
  X.act = (L) => {
    const K = []; let x = 0;
    L.forEach((k, i) => {
      const q = [k[0], k[1], k[2] === undefined || k[2] === null ? x : k[2], k[3], k[4], k[5], Object.assign({}, k[6])];
      if (q[5] === 'snap') {
        const p = L[i - 1], d = q[6].snap || 0.045, pe = (p && p[6]) || {};
        if (p && q[0] - d > p[0] + 0.03) { const P = poseOf(p[1]); x += pe.drift || 0; if (k[2] === undefined || k[2] === null) q[2] = x; const ex = { plant: pe.slide ? false : undefined, held: true }; if (pe.f) ex.f = pe.f; K.push([q[0] - d, P.sink && !p[3] ? P.sink : P, x, (p[3] || 0) + (pe.fall || 0), null, 'out', ex]); }
        q[5] = 'out'; q[6].plant = false; q[6].snapped = true;
      }
      x = q[2]; K.push(q);
    });
    return K;
  };

  // ================================================================ 3. buffers and body masks
  let bufs; const buf = (i) => { bufs = bufs || [0, 1, 2].map(() => { const k = document.createElement('canvas'); k.width = W; k.height = H; return k.getContext('2d', { willReadFrequently: true }); }); return bufs[i]; };
  const clear = (c) => { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.filter = 'none'; c.clearRect(0, 0, W, H); return c; };
  X.buf = (i) => clear(buf(i));
  X.view = (c, cam) => { const z = cam.z, co = Math.cos(cam.r || 0) * z, si = Math.sin(cam.r || 0) * z; c.setTransform(co, si, -si, co, W / 2 - co * cam.x + si * cam.y, H / 2 - si * cam.x - co * cam.y); };
  const shown = (D, lt = D.lt) => ((typeof D.sc.order === 'function' ? D.sc.order(lt) : D.sc.order) || Object.keys(D.sc.actors)).filter((id) => { const A = D.sc.actors[id], a = typeof A.alpha === 'function' ? A.alpha(lt) : A.alpha === undefined ? 1 : A.alpha; return a > 0.3 && (!A.show || (lt >= A.show[0] && lt < A.show[1])); });
  // the bodies of `ids` in one flat colour. o: { lt, behind }  → canvas (screen size)
  X.mask = (D, ids, color, o = {}) => {
    const c = clear(buf(0)), lt = o.lt === undefined ? D.lt : o.lt, tw = o.tw === undefined ? D.sc.warp(lt) : o.tw; X.view(c, D.cam);
    for (const id of ids) { const A = D.sc.actors[id], st = A.trk(tw), loc = R.joints(st), hist = (dt) => R.joints(A.trk(tw - dt)), d = Object.assign({}, D, { c, G: false }); c.save(); c.translate(0, A.lane || 0); c.scale(A.s, A.s); if (o.behind && A.ch.behind) A.ch.behind(d, A, st, loc, 1, lt, hist); A.ch.body(d, A, st, loc, 1, lt, hist); c.restore(); }
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = color; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over'; return c.canvas;
  };
  const paste = (c, img, a = 1, blur = 0) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = a; if (blur) c.filter = `blur(${blur}px)`; c.drawImage(img, 0, 0); c.restore(); };
  X.paste = paste;

  // the stage can be dimmed without touching the fighters
  const stage0 = X.stage;
  X.stage = (D, o) => { stage0(D, o); const q = o.dim; D.dim = q ? q[0] : 0; if (D.dim > 0.004) { D.c.setTransform(1, 0, 0, 1, 0, 0); D.c.globalAlpha = Math.min(1, q[0]); D.c.fillStyle = q[1]; D.c.fillRect(0, 0, W, H); D.c.globalAlpha = 1; } };

  // ================================================================ 4. effects of a blow
  // normal hit: spear-shaped star (2-4 frames) → jagged ball → puffs and shards that fly on in the direction of the blow
  F.burst = (D, x, y, deg, age, size, id, seed = 1) => {
    if (age < 0 || age > 0.45) return; const c = D.c, k = F.col(id), a = deg / DEG, f = Math.floor(age * 60 + 0.01), T = tone(k), core = k.dark ? '#160006' : '#fff';
    if (D.G) { if (age < 0.2) { c.fillStyle = rgba(k.halo, 1 - age / 0.2); c.beginPath(); c.ellipse(x + Math.cos(a) * size * 0.7, y + Math.sin(a) * size * 0.7, size * 2, size * 1.25, a, 0, TAU); c.fill(); } return; }
    c.save(); c.translate(x, y);
    if (f < 5) { const st = (q, g) => { const n = 13; c.beginPath(); for (let i = 0; i < n * 2; i++) { const th = i * Math.PI / n, cs = Math.cos(th), r = (i % 2 ? size * 0.36 : size * (0.62 + 0.6 * h(seed + (f >> 1), i) + 2.7 * Math.pow(Math.max(0, cs), 12) + 0.7 * Math.pow(Math.max(0, -cs), 10))) * q + g; c.lineTo(Math.cos(a + th) * r, Math.sin(a + th) * r); } c.closePath(); }; const q = f < 3 ? 1 : 0.8; st(q, size * 0.07 + 4); c.fillStyle = k.edge; c.fill(); st(q, 0); c.fillStyle = T; c.fill(); st(q * 0.62, 0); c.fillStyle = core; c.fill(); }
    else if (f < 10) { const jag = (r) => { c.beginPath(); for (let i = 0; i < 26; i++) { const t2 = i / 26 * TAU + f, q = r * (i % 2 ? 0.84 : 1 + 0.12 * h(f, i)); c.lineTo(Math.cos(t2) * q, Math.sin(t2) * q); } c.closePath(); }; const r = size * (1.0 + 0.03 * (f - 5)), z = 1 - (f - 5) * 0.13; jag(r); F.cel(c, T, k.edge, size * 0.05 + 3); jag(r * 0.62 * z); c.fillStyle = core; c.fill(); }
    const u = clamp((age - 0.08) / 0.37, 0, 1);
    if (age > 0.09 && size > 85) { const L = []; for (let i = 0; i < 7; i++) { const t2 = a + (i - 3) * 0.85 + hs(seed, i) * 0.4, d = size * (0.45 + 0.75 * h(seed, i + 9)) * (0.5 + 0.8 * E.out(u)); L.push([Math.cos(t2) * d + Math.cos(a) * size * 0.9 * u, Math.sin(t2) * d - size * 0.4 * u, size * (0.42 + 0.26 * h(seed, i + 20)) * (0.8 + 0.4 * u) * (1 - 0.35 * u)]); } const PU = D.pal.puff || (D.dim > 0.4 ? ['#2b2c36', '#6d7080'] : ['#a9afbd', '#eef0f5']); F.cloud(c, L, [[1.07, PU[0], 0, 0], [1, PU[1], 0, 0]], 0.7 * Math.pow(1 - u, 1.1)); }
    const n = 7 + Math.round(size / 16); for (let i = 0; i < n; i++) { const t2 = a + hs(seed, i + 40) * (i % 3 ? 0.55 : 2.6), v = size * (5 + 11 * h(seed, i + 50)), d = v * (1 - Math.exp(-age * 5)) / 5 * 1.6, r = size * (0.1 + 0.12 * h(seed, i + 60)) * (1 - age / 0.45); if (r < 1.5) continue; c.save(); c.translate(Math.cos(t2) * d, Math.sin(t2) * d + 500 * age * age); c.rotate(t2); F.poly(c, [[r * 3.4, 0], [-r, r * 0.8], [-r * 0.6, -r * 0.8]]); c.fillStyle = i % 2 ? T : k.edge; c.fill(); c.restore(); }
    c.restore(); };
  // soft spiky ring that grows past the edge of the picture
  F.spikes = (D, x, y, age, Rm, color, dur = 0.42, a0 = 0.5) => { if (D.G || age < 0 || age > dur) return; const c = D.c, u = age / dur, r = Rm * E.out(u), n = 54, fr = Math.floor(age * 30); c.save(); c.translate(x, y); c.globalAlpha = a0 * Math.pow(1 - u, 1.2); c.fillStyle = color; c.beginPath(); for (let i = 0; i <= n * 2; i++) { const t = i / (n * 2) * TAU, q = r * (i % 2 ? 1 : 1.1 + 0.22 * h(fr, i)); c.lineTo(Math.cos(t) * q, Math.sin(t) * q); } for (let i = n * 2; i >= 0; i--) { const t = i / (n * 2) * TAU, q = r * (i % 2 ? 0.84 : 0.7 - 0.12 * h(fr, i + 200)); c.lineTo(Math.cos(t) * q, Math.sin(t) * q); } c.fill('evenodd'); c.restore(); };
  // thin cut line: shoots across in 2 frames, stays 4, closes
  F.cut = (D, x, y, deg, L, w, age, id, dur = 0.16) => { if (age < 0 || age > dur) return; const c = D.c, k = F.col(id), u = age / dur, g = Math.min(1, age / 0.034), e = w * (u < 0.35 ? 1 : 1 - (u - 0.35) / 0.65); c.save(); c.translate(x, y); c.rotate(deg / DEG); const sh = (q) => { c.beginPath(); c.moveTo(-L / 2, 0); c.quadraticCurveTo(0, -e * q, -L / 2 + L * g, 0); c.quadraticCurveTo(0, e * q, -L / 2, 0); c.closePath(); }; if (D.G) { sh(3); c.fillStyle = rgba(k.halo, 0.9); c.fill(); } else { sh(1.7); c.fillStyle = k.dark ? '#0a0002' : k.edge; c.fill(); sh(1); c.fillStyle = tone(k); c.fill(); sh(0.4); c.fillStyle = '#fff'; c.fill(); } c.restore(); };

  // impact frames of a heavy blow: black with white bodies → white with black bodies → plain light
  const impact = (D, q, age) => {
    const f = Math.floor(age * 60 + 0.01); if (f < 0 || f > 6) return; const c = D.c, o = q[5], k = F.col(q[4]), T = tone(k), [sx, sy] = X.toScreen(D.cam, q[2], q[3]), ids = shown(D);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    const neg = f < 3; c.fillStyle = neg ? '#060208' : '#ffffff'; c.fillRect(0, 0, W, H);
    const g = c.createRadialGradient(sx, sy, 20, sx, sy, 1050); g.addColorStop(0, rgba(k.halo, 1)); g.addColorStop(0.35, rgba(k.halo, neg ? 0.55 : 0.6)); g.addColorStop(1, rgba(k.halo, 0)); c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (f < 5) {
      F.radial(D, sx, sy, 1, neg ? '#ffffff' : '#0a0508', 1.35); const rim = X.mask(D, ids, neg ? T : '#ffffff', { behind: true }); paste(c, rim, 1, 9); paste(c, rim, 1, 4); paste(c, X.mask(D, ids, neg ? '#ffffff' : '#07040a', { behind: true }));
      X.view(c, D.cam); F.burst(D, q[2], q[3], o.dir || 0, 0.02 + f * 0.004, (o.size || 1) * 170, q[4], 5);
    }
    c.restore(); };

  // ================================================================ 5. movement helpers drawn around the fighters
  const LIMBS = [['S', 'eR', 'hR'], ['S', 'eL', 'hL'], ['P', 'kR', 'aR'], ['P', 'kL', 'aL']];
  const lastCut = (A, tw) => { let c = -1e9; for (const q of A.cuts) if (q <= tw) c = Math.max(c, q); return c; };
  // fan smear: the area a fast arm or leg swept during the last frames
  const fans = (D, sc, lt) => { const c = D.c, tw = sc.warp(lt), n = 8, dt = 0.0075; for (const id of shown(D)) { const A = sc.actors[id], k = A.ch, T = k.dark ? '#c00a26' : tone(k), cut = lastCut(A, tw), J = []; for (let i = 0; i <= n; i++) { const st = A.trk(Math.max(cut, tw - i * dt)), w = R.joints(st); w.step = (st.pose.loco || 0) > 0.3; J.push(w); }
    const hip = [J[0].P[0] - J[n].P[0], J[0].P[1] - J[n].P[1]]; for (const [, m, e] of LIMBS) { const dx = J[0][e][0] - J[n][e][0] - hip[0], dy = J[0][e][1] - J[n][e][1] - hip[1], L = Math.hypot(dx, dy); if (L < 110 || J[0].step) continue; const s = A.s, ly = A.lane || 0, p = (i, j, u) => [lerp(J[i][m][0], J[i][j][0], u) * s, lerp(J[i][m][1], J[i][j][1], u) * s + ly]; for (let i = 0; i < n; i++) { const al = (1 - i / n) * (D.G ? 0.4 : 0.62); c.fillStyle = rgba(D.G ? k.halo : i < 2 && !k.dark ? mixc(k.halo, '#ffffff', 0.55) : k.halo, al); F.poly(c, [p(i, e, 1.1), p(i + 1, e, 1.1), p(i + 1, e, 0.1), p(i, e, 0.1)]); c.fill(); } } void T; } };
  // dash: the shape stays behind in the power colour, the body itself is a blur
  const dashes = (D, sc, lt) => { for (const [id, t0, t1, o = {}] of sc.dash) { const A = sc.actors[id], age = lt - t0; if (age < -0.02 || age > 0.6) continue; const c = D.c, k = A.ch; if (!D.G && age >= 0) { const u = age / 0.5; if (u < 1) { const m = X.mask(D, [id], k.dark ? '#d0102c' : rgba(k.halo, 1), { tw: sc.warp(t0) }); paste(c, m, (o.a || 0.75) * (1 - u) * (1 - u), 3); } }
      if (!D.G && lt < t1 + 0.05) { const n = 14, tw = sc.warp(lt), cut = lastCut(A, tw); for (let i = n; i >= 1; i--) { const st = A.trk(Math.max(cut, tw - i * 0.0036)); c.save(); c.translate(0, A.lane || 0); c.scale(A.s, A.s); R.silhouette(c, R.joints(st), null, st.pose, i % 3 ? `rgba(8,4,8,${0.17 * (1 - i / (n + 2))})` : rgba(k.halo, 0.3 * (1 - i / (n + 2))), i * 0.4); c.restore(); } }
      if (!D.G && age >= 0 && age < 0.3) { const a = sc.J(id, t0), b = sc.J(id, t1), u = age / 0.3, x0 = lerp(a.C[0], b.C[0], E.in2(u)), x1 = lerp(a.C[0], b.C[0], E.out5(Math.min(1, age / (t1 - t0 + 0.02)))); for (let i = 0; i < 9; i++) { const y = lerp(a.C[1], b.C[1], 0.5) + hs(i, 8) * 210 * A.s, w = (3 + 9 * h(i, 3)) * (1 - u); c.fillStyle = i % 3 ? rgba(k.halo, 0.85 * (1 - u)) : `rgba(20,16,24,${0.7 * (1 - u)})`; F.poly(c, [[lerp(x0, x1, 0.25 * h(i, 5)), y], [lerp(x0, x1, 0.6), y - w], [x1, y], [lerp(x0, x1, 0.6), y + w]]); c.fill(); } } } };
  /* charged fists or feet: a jagged ball of power that trails against the movement. parts: joint names, size in world units */
  X.charged = (D, id, lt, size, parts = ['hR', 'hL']) => { const c = D.c, A = D.sc.actors[id], k = A.ch, J = D.sc.J(id, lt), Jp = D.sc.J(id, lt - 0.034), T = tone(k), f = Math.floor(D.t * 24); parts.forEach((p, j) => { const [x, y] = J[p], vx = x - Jp[p][0], vy = y - Jp[p][1], sp = Math.hypot(vx, vy), a = sp > 14 ? Math.atan2(-vy, -vx) : -Math.PI / 2, L = size * (1.5 + Math.min(2.2, sp / 80)); if (D.G) { c.fillStyle = rgba(k.halo, 0.95); c.beginPath(); c.arc(x, y, size * 1.7, 0, TAU); c.fill(); return; }
      c.save(); c.translate(x, y); const fl = (q, w) => { c.beginPath(); for (let i = 0; i <= 14; i++) { const u = i / 14, t = a - Math.PI / 2 - u * Math.PI, r = size * w * (1 + 0.16 * hs(f, i + j * 20)); c.lineTo(Math.cos(t + Math.PI) * -r, Math.sin(t + Math.PI) * -r); } const n = 3; for (let i = 0; i < n; i++) { const b = a + (i - 1) * 0.36 + 0.12 * hs(f, i + 40), l = L * q * (i === 1 ? 1 : 0.7) * (0.8 + 0.4 * h(f, i + 50 + j)); c.lineTo(Math.cos(b - 0.2) * size * w * 0.95, Math.sin(b - 0.2) * size * w * 0.95); c.lineTo(Math.cos(b) * l, Math.sin(b) * l); c.lineTo(Math.cos(b + 0.2) * size * w * 0.95, Math.sin(b + 0.2) * size * w * 0.95); } c.closePath(); }; fl(1.12, 1.16); c.fillStyle = k.edge; c.fill(); fl(1, 1); c.fillStyle = T; c.fill(); fl(0.66, 0.7); c.fillStyle = k.hot || rgba(mixc(k.halo, '#ffffff', 0.6), 1); c.fill(); fl(0.36, 0.44); c.fillStyle = k.dark ? '#160006' : '#fff'; c.fill(); c.restore(); }); };
  // slide on the ground: puffs are born one after another along the path
  // colours of a place (stage.pal, all optional): skid [edge, fill, light], furrow, pole [dark, light], puff [edge, fill], spikes
  const skids = (D, sc, lt) => { if (D.G) return; const c = D.c; for (const q of sc.skid) { const [id, t0, t1, o = {}] = q; if (lt < t0 || lt > t1 + 0.8) continue; if (!q.puffs) { q.puffs = []; let d = 1e9, px = null; for (let t = t0; t <= t1; t += 1 / 120) { const j = sc.J(id, t), x = j.P[0]; if (px !== null) d += Math.abs(x - px); px = x; if (d > 105) { q.puffs.push([t, x]); d = 0; } } q.x0 = sc.J(id, t0).P[0]; }
      const x1 = sc.J(id, Math.min(lt, t1)).P[0], fade = 1 - pr(lt, t1 + 0.2, t1 + 0.8), dir = Math.sign(sc.J(id, t1).P[0] - q.x0) || 1; const SK = D.pal.skid || ['#8f96a7', '#e9ecf2', '#ffffff']; c.fillStyle = rgba(D.pal.furrow || '#3a3d49', 0.5 * fade); F.poly(c, [[q.x0, 8], [x1, 2], [x1, 20], [q.x0, 14]]); c.fill();
      const P0 = []; q.puffs.forEach(([t, x], i) => { const u = (lt - t) / 0.62; if (u <= 0 || u >= 1) return; for (let j = 0; j < 4; j++) { const r = (o.size || 1) * (46 + 64 * h(i, j)) * E.out(Math.min(1, u * 3.4)) * Math.pow(1 - u, 0.55); P0.push([x + hs(i, j + 5) * 70 + dir * 90 * u, 10 - r * 0.7 - (40 + 150 * h(i, j + 9)) * u, r]); } }); F.cloud(c, P0, [[1.1, SK[0], 0, 0], [1, SK[1], 0, 0], [0.62, SK[2], -0.16, -0.24]], 1); } };

  // blurred banner poles close to the lens: they rush past when the camera moves, so speed is felt. a = strength
  X.poles = (D, a = 1, step = 1500, depth = 2.1) => { if (D.G || a <= 0) return; const c = D.c, z = D.cam.z, sp = step * depth * z; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.filter = 'blur(13px)'; c.globalAlpha = a * 0.9; const x0 = -D.cam.x * depth * z, i0 = Math.floor((-x0 - W) / sp); for (let i = i0; i < i0 + 6; i++) { const x = W / 2 + x0 + (i + 0.5) * sp; if (x < -500 || x > W + 500) continue; const w = 150 * z; const PL = D.pal.pole || ['#7d879d', '#b4bccd']; c.fillStyle = PL[0]; c.fillRect(x - w / 2, -60, w, H + 120); c.fillStyle = PL[1]; c.fillRect(x - w * 0.36, -60, w * 0.4, H + 120); } c.restore(); };

  // ================================================================ 6. words
  const FONT = '"Inter Display", "Inter", sans-serif';
  const letters = (c, str, track) => { const o = []; let x = 0; for (let i = 0; i < str.length; i++) { const w = c.measureText(str.slice(0, i + 1)).width - c.measureText(str.slice(0, i)).width; o.push([str[i], x + w / 2]); x += w + track; } const w = x - track; return { w, L: o.map(([s, q]) => [s, q - w / 2]) }; };
  // speech: big, above the head, one colour and temper per character. No bubble.
  const say = (D, q) => { const [t0, t1, id, str, o = {}] = q, t = D.lt; if (t < t0 || t > t1) return; const c = D.c, k = X.CAST[id], A = D.sc.actors[id], bad = k.dark, sz = o.size || (o.shout ? 170 : 116), out = pr(t, t1 - 0.12, t1, 'in2'); let hx = 0, hy = 0; for (let i = 0; i < 6; i++) { const J = D.sc.J(id, Math.max(0, t - i * 0.03)); hx += J.H[0] / 6; hy += J.H[1] / 6; } const [sx, sy] = X.toScreen(D.cam, hx, hy - 78 * A.s);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.font = `${bad ? '' : 'italic '}900 ${sz}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; const { w, L } = letters(c, str, sz * (bad ? 0.05 : 0.005)), px = clamp(sx + (o.dx || 0), w / 2 + 70, W - w / 2 - 70), py = clamp(sy - 26 + (o.dy || 0), sz + 40, H - 60) - 16 * out; let wi = 0; const fr = Math.floor(D.t * 14);
    const G2 = L.map(([s, x], i) => { if (s === ' ') wi++; const a = t - t0 - wi * 0.075, i2 = pr(a, 0, 0.09, 'out5'); return { s, x: px + x * (1 + 0.25 * (1 - i2)) + (bad || o.shout ? hs(fr, i) * sz * 0.022 : 0), y: py + (1 - i2) * -sz * 0.35 + (bad || o.shout ? hs(fr, i + 40) * sz * 0.03 : 0), r: bad ? hs(fr, i + 80) * 0.035 : 0, k: 1 + 0.55 * (1 - i2), a: a < 0 ? 0 : Math.min(1, a / 0.05) }; });
    const pass = (fn) => { for (const g of G2) { if (!g.a) continue; c.save(); c.globalAlpha = g.a * (1 - out); c.translate(g.x, g.y); c.rotate(g.r); c.scale(g.k, g.k); fn(g.s); c.restore(); } };
    pass((s) => { c.lineWidth = sz * 0.3; c.strokeStyle = 'rgba(255,255,255,0.95)'; c.strokeText(s, 0, 0); }); pass((s) => { c.lineWidth = sz * 0.17; c.strokeStyle = bad ? '#e0102e' : k.edge; c.strokeText(s, 0, 0); }); pass((s) => { c.fillStyle = bad ? '#0b0004' : k.color === '#FFFFFF' ? '#fff' : k.color; c.fillText(s, 0, 0); }); c.restore(); };
  // giant skill name: fills the width, torn into strips that shake, settle, then fly apart
  const title = (D, q) => { const [t0, t1, id, str, o = {}] = q, t = D.lt; if (t < t0 || t > t1) return; const c = D.c, k = X.CAST[id], a = t - t0, inn = pr(a, 0, 0.1, 'out5'), out = pr(t, t1 - 0.2, t1, 'in2'), fr = Math.floor(D.t * 24), b = clear(buf(1)), gap = (o.gap || 0) + 'px';
    b.font = `italic 900 300px ${FONT}`; const s0 = Math.min(o.max || 400, 300 * (W * (o.wide || 0.92) - (o.gap || 0) * (str.split(' ').length - 1)) / b.measureText(str).width), tall = o.tall || (o.hgt ? clamp(o.hgt / (0.72 * s0), 0.8, 2.8) : clamp(480 / s0, 1.35, 2.3)), xc = W / 2 + (o.dx || 0), sz = s0 * (1 + 0.7 * (1 - inn));
    if (D.G) { c.save(); c.setTransform(0.25, 0, -0.03, 0.25 * tall, xc / 4, (H / 2 + (o.dy || 0)) / 4); c.font = `italic 900 ${sz}px ${FONT}`; c.wordSpacing = gap; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = sz * 0.1; c.lineJoin = 'round'; c.globalAlpha = 0.85 * (1 - out); c.strokeStyle = c.fillStyle = rgba(k.halo, 1); c.strokeText(str, 0, sz * 0.04); c.fillText(str, 0, sz * 0.04); c.restore(); return; }
    b.setTransform(1, 0, -0.12, tall, xc, H / 2 + (o.dy || 0)); b.font = `italic 900 ${sz}px ${FONT}`; b.wordSpacing = gap; b.textAlign = 'center'; b.textBaseline = 'middle'; b.fillStyle = '#fff'; b.fillText(str, 0, sz * 0.04); b.wordSpacing = '0px';
    const tint = (cl) => { const d = clear(buf(2)); d.drawImage(b.canvas, 0, 0); d.globalCompositeOperation = 'source-in'; d.fillStyle = cl; d.fillRect(0, 0, W, H); d.globalCompositeOperation = 'source-over'; return d.canvas; };
    const y0 = H / 2 + (o.dy || 0) - sz * tall * 0.62, hh = sz * tall * 1.24, n = 22, sh = lerp(150, 7, pr(a, 0.04, 0.3, 'out')); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = Math.min(1, a / 0.03);
    const layer = (img, dx, dy, m, only) => { let y = y0; for (let i = 0; i < n && y < y0 + hh; i++) { const e = hh / n * (0.45 + 1.1 * h(i, 11)), off = hs(fr, i) * sh * m * (h(fr, i + 50) < 0.55 ? 0.25 : 1) + (i % 2 ? 1 : -1) * out * (900 + 1300 * h(i, 13)); if (!only || h(fr, i + 90) < only) c.drawImage(img, 0, Math.max(0, y), W, e + 1, off + dx, Math.max(0, y) + dy, W, e + 1); y += e; } };
    const bad = k.dark; layer(tint(bad ? '#000' : k.edge), 14, 18, 1); layer(tint(bad ? '#ff1430' : tone(k)), 0, 0, 1); if (a < 0.3 || out > 0) layer(tint('#fff'), 0, 0, 1, a < 0.07 ? 1 : 0.35); if (bad && a > 0.1) layer(tint('#0a0002'), 0, 0, 1, 0.16); c.restore(); };

  // ================================================================ 7. camera and scene
  X.follow = (ids, o = {}) => (lt, sc) => { let x = 0, y = 0, w = 0; const T = sc.t1 - sc.t0, sp = o.span || 0.16; for (let i = -4; i <= 4; i++) { const t = clamp(lt + i * sp / 4 + (o.lead || 0), 0, T), k = 5 - Math.abs(i); for (const id of ids) { const J = sc.J(id, t); x += J.C[0] * k; y += J.C[1] * k; w += k; } } const val = (v, d) => (v === undefined ? d : typeof v === 'function' ? v(lt) : v); return { x: x / w + val(o.dx, 0), y: o.y === undefined ? Math.min(-330, y / w - 60) : val(o.y), z: val(o.z, 0.8), r: val(o.r, 0) }; };
  X.fight = (sc) => {
    for (const k of ['dash', 'skid', 'dims', 'says', 'titles']) sc[k] = sc[k] || [];
    for (const id in sc.actors) if (sc.actors[id].trail === undefined) sc.actors[id].trail = false; // the fan smears below replace the old limb trails
    const u = { back: sc.back, front: sc.front, over: sc.over, stage: sc.stage };
    sc.hits = (sc.hits || []).map((q) => (q[5] && q[5].dir !== undefined ? [q[0], q[1], q[2], q[3], q[4], Object.assign({ nofx: true }, q[5])] : q));
    for (const q of sc.hits) if (q[5] && q[5].heavy) { const ch = q[5].charge === undefined ? 0.3 : q[5].charge; sc.dims.push([q[0] - ch, q[0] + 0.4, 0.66, '#08050c', Math.max(0.02, ch), 0.24]); }
    for (const q of sc.titles) { const k = X.CAST[q[2]], o = q[4] || {}; if (o.dim !== 0) sc.dims.push([q[0], q[1] + (o.hold || 0), 0.95, k.dark ? '#190006' : rgba(mixc(k.edge, '#000000', 0.62), 1), 0.03, 0.12]); }
    sc.stage = (lt) => { const o = Object.assign({}, typeof u.stage === 'function' ? u.stage(lt) : u.stage || {}); let b = [0, '#000']; for (const q of sc.dims) { const a = q[2] * env(lt, q[0], q[1], q[4] === undefined ? 0.12 : q[4], q[5] === undefined ? 0.15 : q[5]); if (a > b[0]) b = [a, q[3]]; } o.dim = b; return o; };
    sc.back = (D, lt) => { for (const q of sc.titles) { if (!D.G && lt >= q[0] && lt <= q[1]) F.streaks(D, 0.55, 1, rgba(X.CAST[q[2]].halo, 1), -0.06); title(D, q); } if (u.back) { D.c.save(); u.back(D, lt); D.c.restore(); } dashes(D, sc, lt); fans(D, sc, lt); };
    sc.front = (D, lt) => {
      for (const q of sc.hits) { const o = q[5] || {}, age = lt - q[0]; if (o.dir === undefined || age < 0 || age > 0.9) continue; const p = q[1], sz = [0, 62, 92, 140, 190][p] * (o.size || 1), sd = Math.floor(q[0] * 91) + p; F.burst(D, q[2], q[3], o.dir, age, sz, q[4], sd); if (p >= 2) F.spikes(D, q[2], q[3], age - 0.05, [0, 0, 420, 1200, 2600][p], D.pal.spikes || (D.dim > 0.4 ? '#c9ccd8' : '#8d93a4'), [0, 0, 0.26, 0.4, 0.5][p], 0.42); if (p >= 3 && q[3] > -900 && !o.air) { F.debris(D, q[2], 0, age, p === 4 ? 24 : 11, p === 4 ? 1500 : 950, sd); F.dust(D, q[2], 0, age, p === 4 ? 30 : 12, p === 4 ? 620 : 260, sd, D.dim > 0.25 ? mixc(D.pal.dust || '#eceef3', D.pal.dust ? '#14060c' : '#4a4c5a', D.pal.dust ? D.dim * 0.6 : D.dim) : undefined); } }
      skids(D, sc, lt); if (u.front) { D.c.save(); u.front(D, lt); D.c.restore(); } };
    sc.over = (D, lt) => { for (const q of sc.hits) if (q[5] && q[5].heavy) impact(D, q, lt - q[0]); if (u.over) { D.c.save(); u.over(D, lt); D.c.restore(); } for (const q of sc.says) say(D, q); };
    const track = R.track; R.track = (ks, o) => X.legs(track(ks, o), ks, o);                                // every actor gets feet that really step (legs.js)
    try { return X.scene(sc); } finally { R.track = track; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
