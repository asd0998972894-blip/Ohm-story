/* Stickman Battle — shared 2D renderer (HTML canvas), reused by every episode.
 *
 * Same skeleton and proportions as formats/stickman_battle/generate_characters.py, so the video characters
 * match the character sheet. Everything here is a PURE function of time t: any frame can be rendered alone,
 * which lets render.mjs split a clip across parallel browser pages.
 *
 * World units = pixels of the 1024 character sheet. Ground is y = 0, up is negative y.
 * Angles (same as the generator): 0 = down, 90 = forward (the way the fighter faces), 180 = up, -90 = back.
 */
(function (G) {
  'use strict';
  const B = { HEAD_R: 60, NECK: 14, TORSO: 190, UPPER_ARM: 118, FOREARM: 112, THIGH: 150, SHIN: 148, FOOT: 30,
    LIMB_W: 24, TORSO_W: 30, FIST_R: 18 };

  // the 10 characters of the sheet (OHMSTORY_CHARACTERS)
  const CHARS = {
    RED: { color: '#FF1744', element: 'blood' }, BLUE: { color: '#00BFFF', element: 'ice' },
    YELLOW: { color: '#FFD700', element: 'time' }, PURPLE: { color: '#A020F0', element: 'shadow' },
    CYAN: { color: '#00E5FF', element: 'lightning' }, GREEN: { color: '#39FF14', element: 'poison' },
    WHITE: { color: '#FFFFFF', element: 'divine' }, VOID: { color: '#4B0082', element: 'void', eye: '#CD96FF' },
    ORANGE: { color: '#FF6D00', element: 'fire' }, MAGENTA: { color: '#FF00FF', element: 'gravity' },
  };

  // ---------------------------------------------------------------- math helpers
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = {
    linear: (t) => t,
    inOut: (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
    out: (t) => 1 - Math.pow(1 - t, 3),
    in: (t) => t * t * t,
    snap: (t) => 1 - Math.pow(1 - t, 5),
    hold: (t) => 0,
  };
  function vec(a) { const r = a * Math.PI / 180; return [Math.sin(r), Math.cos(r)]; }
  function rng(seed) { // mulberry32
    let s = (seed >>> 0) || 1;
    return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function hexRgb(h) { h = h.replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16)); }
  function rgba(c, a) { const [r, g, b] = Array.isArray(c) ? c : hexRgb(c); return `rgba(${r},${g},${b},${a})`; }
  function mixc(c1, c2, t) { const a = Array.isArray(c1) ? c1 : hexRgb(c1), b = Array.isArray(c2) ? c2 : hexRgb(c2);
    return a.map((v, i) => Math.round(v + (b[i] - v) * t)); }
  function noise1(x, seed = 0) { // smooth value noise, -1..1
    const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    const h = (n) => { const s = Math.sin((n + seed * 57.13) * 127.1) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };
    return lerp(h(i), h(i + 1), u);
  }

  // ---------------------------------------------------------------- poses (facing right)
  const P = (lean, armR, armL, legR, legL, hands) => ({ lean, armR, armL, legR, legL, hands: hands || { R: 'fist', L: 'fist' } });
  const OPEN = { R: 'open', L: 'open' };
  const POSES = {
    stance: P(8, [60, 150], [-20, 130], [28, 10], [-28, -12]),
    guard: P(4, [70, 160], [30, 165], [24, 8], [-26, -10]),
    powerup: P(0, [32, 14], [-32, -14], [26, 8], [-26, -8]),
    roar: P(-8, [125, 150], [-125, -150], [26, 8], [-26, -8], OPEN),
    dash: P(42, [-62, -92], [-82, -104], [72, 12], [-52, -74]),
    punchR: P(22, [88, 92], [-28, 125], [42, 10], [-36, -16]),
    punchL: P(22, [22, 140], [88, 92], [42, 10], [-36, -16]),
    uppercut: P(-10, [150, 175], [-20, 120], [30, 5], [-30, -20]),
    kick: P(-18, [40, 140], [-62, -40], [100, 95], [-6, -6]),
    throwR: P(16, [86, 86], [-52, -82], [36, 10], [-34, -14], OPEN),
    jumpTuck: P(10, [60, 150], [-20, 140], [110, 10], [88, -12]),
    diveKick: P(38, [-115, -135], [-135, -155], [48, 46], [-22, -105]),
    hurt: P(-35, [150, 172], [-150, -122], [42, 22], [-22, -12], OPEN),
    lyingBack: P(-88, [30, 70], [150, 135], [86, 90], [96, 92], OPEN),
    kneelUp: P(18, [42, 8], [-12, -6], [82, 2], [4, -88]),
    palmSlam: P(36, [32, 6], [-58, -96], [72, 6], [-62, -22], OPEN),
    raise: P(-8, [162, 176], [-162, -176], [26, 8], [-26, -8], OPEN),
    block: P(0, [100, 122], [-20, 30], [26, 8], [-28, -10], OPEN),
    spin: P(0, [90, 90], [-90, -90], [16, 4], [-16, -4], OPEN),
    charge: P(-10, [-32, 62], [-44, 52], [42, 14], [-42, -16], OPEN),
    beam: P(20, [88, 90], [80, 86], [46, 10], [-46, -22], OPEN),
    beamPush: P(30, [90, 92], [84, 88], [50, 8], [-58, -30], OPEN),
    beamStrain: P(2, [86, 96], [80, 92], [34, 12], [-36, -12], OPEN),
    kneelHurt: P(42, [16, 4], [-8, 2], [4, -88], [-4, -92]),
    lyingFace: P(92, [104, 96], [80, 90], [-86, -92], [-94, -90], OPEN),
    victory: P(-6, [166, 176], [-26, -10], [18, 5], [-18, -5]),
    frozenPose: P(10, [70, 150], [-10, 140], [30, 8], [-30, -12]),
    airGuard: P(12, [70, 160], [30, 165], [60, 10], [-20, -60]),
  };
  function lerpPose(a, b, t) {
    const L = (x, y) => [lerp(x[0], y[0], t), lerp(x[1], y[1], t)];
    return { lean: lerp(a.lean, b.lean, t), armR: L(a.armR, b.armR), armL: L(a.armL, b.armL), legR: L(a.legR, b.legR),
      legL: L(a.legL, b.legL), hands: t < 0.5 ? a.hands : b.hands };
  }

  // keyframe track: [{t, pose:'name'|obj, x, air, facing, ease, spin}] → state at t
  function sampleTrack(track, t) {
    let i = 0;
    while (i < track.length - 1 && track[i + 1].t <= t) i++;
    const a = track[i], b = track[Math.min(i + 1, track.length - 1)];
    const pa = typeof a.pose === 'string' ? POSES[a.pose] : a.pose;
    const pb = typeof b.pose === 'string' ? POSES[b.pose] : b.pose;
    let u = 0;
    if (b !== a && t > a.t) u = (ease[b.ease || 'inOut'])(clamp((t - a.t) / (b.t - a.t), 0, 1));
    const g = (k, d) => (a[k] === undefined ? d : a[k]);
    const h = (k, d) => (b[k] === undefined ? g(k, d) : b[k]);
    return {
      pose: lerpPose(pa, pb, u),
      x: lerp(g('x', 0), h('x', g('x', 0)), u),
      air: lerp(g('air', 0), h('air', 0), u),
      facing: u < 0.5 ? g('facing', 1) : h('facing', g('facing', 1)),
      spin: lerp(g('spin', 0), h('spin', 0), u),
    };
  }
  function sampleValue(keys, t) { // [[t, v, ease?], ...]
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 0; i < keys.length - 1; i++) {
      const [t0, v0] = keys[i], [t1, v1, e] = keys[i + 1];
      if (t < t1) return lerp(v0, v1, ease[e || 'inOut']((t - t0) / (t1 - t0)));
    }
    return keys[keys.length - 1][1];
  }

  // ---------------------------------------------------------------- skeleton
  function skeleton(pose) {
    const up = vec(180 - pose.lean), J = { P: [0, 0] };
    const add = (p, d, l) => [p[0] + d[0] * l, p[1] + d[1] * l];
    J.N = add(J.P, up, B.TORSO); J.S = add(J.P, up, B.TORSO - 12); J.H = add(J.N, up, B.NECK + B.HEAD_R);
    for (const s of ['L', 'R']) {
      const [ua, la] = pose['arm' + s], [ul, ll] = pose['leg' + s];
      J['e' + s] = add(J.S, vec(ua), B.UPPER_ARM); J['h' + s] = add(J['e' + s], vec(la), B.FOREARM);
      J['k' + s] = add(J.P, vec(ul), B.THIGH); J['a' + s] = add(J['k' + s], vec(ll), B.SHIN);
      J['t' + s] = [J['a' + s][0] + (s === 'L' ? -1 : 1) * B.FOOT, J['a' + s][1]];
    }
    return J;
  }

  // fighter state → world joints (handles facing, spin and standing on the ground)
  function worldJoints(st) {
    const J = skeleton(st.pose);
    let low = J.H[1] + B.HEAD_R;
    for (const k in J) low = Math.max(low, J[k][1] + B.LIMB_W / 2);
    const sx = st.facing * Math.cos((st.spin || 0) * Math.PI * 2);
    const py = -low - (st.air || 0), W = {};
    for (const k in J) W[k] = [st.x + J[k][0] * sx, py + J[k][1]];
    W.sx = sx; W.facing = st.facing;
    return W;
  }
  function dirOf(a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; }
  function palm(W, s, ext = 20) { const d = dirOf(W['e' + s], W['h' + s]); return [W['h' + s][0] + d[0] * ext, W['h' + s][1] + d[1] * ext]; }

  // ---------------------------------------------------------------- body
  function bodyPath(ctx, W, pose, scale = 1) {
    ctx.beginPath();
    const seg = (pts) => { ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); };
    for (const s of ['L', 'R']) { seg([W.P, W['k' + s], W['a' + s]]); seg([W['a' + s], W['t' + s]]); seg([W.S, W['e' + s], W['h' + s]]); }
    seg([W.P, W.N]); seg([W.N, W.H]);
  }
  function handShapes(ctx, W, pose, grow, fill) {
    for (const s of ['L', 'R']) {
      const d = dirOf(W['e' + s], W['h' + s]), h = W['h' + s];
      if ((pose.hands || {})[s] === 'open') {
        ctx.beginPath(); ctx.arc(h[0] + d[0] * 4, h[1] + d[1] * 4, 13 + grow, 0, 7); fill();
        const base = Math.atan2(d[0], d[1]) * 180 / Math.PI;
        ctx.beginPath();
        for (const off of [-34, -12, 10, 32]) {
          const f = vec(base + off * (W.sx < 0 ? -1 : 1)), b0 = [h[0] + d[0] * 6, h[1] + d[1] * 6];
          ctx.moveTo(b0[0], b0[1]); ctx.lineTo(b0[0] + f[0] * 24, b0[1] + f[1] * 24);
        }
        const lw = ctx.lineWidth; ctx.lineWidth = 7 + grow * 2; ctx.stroke(); ctx.lineWidth = lw;
      } else {
        ctx.beginPath(); ctx.arc(h[0] + d[0] * 5, h[1] + d[1] * 5, B.FIST_R + grow, 0, 7); fill();
      }
    }
  }
  function drawSilhouette(ctx, W, pose, color, grow = 0) {
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    bodyPath(ctx, W, pose); ctx.lineWidth = B.LIMB_W + grow * 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W.P[0], W.P[1]); ctx.lineTo(W.N[0], W.N[1]); ctx.lineWidth = B.TORSO_W + grow * 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(W.H[0], W.H[1], B.HEAD_R + grow, 0, 7); ctx.fill();
    ctx.lineWidth = B.LIMB_W + grow * 2;
    handShapes(ctx, W, pose, grow, () => ctx.fill());
  }
  function eyes(ctx, W, color, coreColor, zoom, glow = 1) {
    const hx = W.H[0] + 12 * W.sx, hy = W.H[1] + 2;
    ctx.save(); ctx.fillStyle = coreColor; ctx.shadowColor = color; ctx.shadowBlur = 26 * zoom * glow;
    for (const sg of [-1, 1]) {
      const ex = hx + sg * 21 * Math.abs(W.sx) ;
      const k = sg * Math.max(0.35, Math.abs(W.sx));
      ctx.beginPath();
      ctx.moveTo(ex + k * 14, hy - 9); ctx.lineTo(ex - k * 11, hy - 1); ctx.lineTo(ex - k * 10, hy + 5); ctx.lineTo(ex + k * 12, hy + 4);
      ctx.closePath(); ctx.fill(); ctx.fill();
    }
    ctx.restore();
  }

  /* draw one fighter. opt: {zoom, aura (0..2), flash (0..1 white), dim (0..1), noGlow, eyeGlow} */
  function drawFighter(ctx, ch, st, opt = {}) {
    const W = worldJoints(st), c = ch.color, zoom = opt.zoom || 1, aura = opt.aura === undefined ? 1 : opt.aura;
    if (!opt.noGlow && aura > 0) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.shadowColor = rgba(c, Math.min(1, 0.9 * aura)); ctx.shadowBlur = 55 * zoom * (0.6 + 0.4 * aura);
      drawSilhouette(ctx, W, st.pose, rgba(c, Math.min(1, 0.55 * aura)), 6);
      ctx.shadowBlur = 18 * zoom; drawSilhouette(ctx, W, st.pose, rgba(c, Math.min(1, 0.8 * aura)), 3);
      ctx.restore();
    }
    const bodyCol = opt.flash ? rgba(mixc([0, 0, 0], [255, 255, 255], opt.flash), 1) : '#000';
    drawSilhouette(ctx, W, st.pose, bodyCol, 0);
    if (!opt.noEyes) eyes(ctx, W, c, ch.eye || rgba(mixc(c, [255, 255, 255], 0.6), 1), zoom, opt.eyeGlow || 1);
    return W;
  }

  // ---------------------------------------------------------------- particles (pure functions of t)
  /* continuous emitter: births at `rate`/s between t0..t1, each lives `life` s. spawn(r, k) → particle,
     draw(ctx, p, age, u) where u = age/life */
  function emitter(ctx, t, o) {
    if (t < o.t0) return;
    const kmax = Math.floor((Math.min(t, o.t1) - o.t0) * o.rate);
    const kmin = Math.max(0, Math.floor((t - o.life - o.t0) * o.rate));
    for (let k = kmin; k <= kmax; k++) {
      const tb = o.t0 + k / o.rate, age = t - tb;
      if (age < 0 || age > o.life) continue;
      const r = rng((o.seed || 1) * 7919 + k * 104729), p = o.spawn(r, k, tb);
      const life = p.life || o.life; if (age > life) continue;
      p.x0 = p.x; p.y0 = p.y;
      p.x = p.x0 + (p.vx || 0) * age; p.y = p.y0 + (p.vy || 0) * age + 0.5 * (p.g || 0) * age * age;
      o.draw(ctx, p, age, age / life);
    }
  }
  /* one-shot burst at t0 of n particles */
  function burst(ctx, t, o) {
    const age = t - o.t0; if (age < 0) return;
    for (let k = 0; k < o.n; k++) {
      const r = rng((o.seed || 1) * 31337 + k * 7907), p = o.spawn(r, k);
      const life = p.life || o.life; if (age > life) continue;
      const drag = p.drag || 0, dk = drag ? (1 - Math.exp(-drag * age)) / drag : age;
      p.x0 = p.x; p.y0 = p.y;
      p.x = p.x0 + (p.vx || 0) * dk; p.y = p.y0 + (p.vy || 0) * dk + 0.5 * (p.g || 0) * age * age;
      o.draw(ctx, p, age, age / life);
    }
  }

  // ---------------------------------------------------------------- element auras
  function flameShape(ctx, x, y, h, w, sway) {
    ctx.beginPath(); ctx.moveTo(x - w / 2, y);
    ctx.bezierCurveTo(x - w * 0.6, y - h * 0.45, x + sway * 0.6 - w * 0.15, y - h * 0.7, x + sway, y - h);
    ctx.bezierCurveTo(x + sway * 0.6 + w * 0.15, y - h * 0.7, x + w * 0.6, y - h * 0.45, x + w / 2, y);
    ctx.quadraticCurveTo(x, y + w * 0.45, x - w / 2, y); ctx.closePath();
  }
  function fireTongue(ctx, x, y, h, w, sway, a) {
    ctx.fillStyle = `rgba(255,50,0,${0.55 * a})`; flameShape(ctx, x, y, h, w, sway); ctx.fill();
    ctx.fillStyle = `rgba(255,120,0,${0.75 * a})`; flameShape(ctx, x, y, h * 0.7, w * 0.66, sway * 0.7); ctx.fill();
    ctx.fillStyle = `rgba(255,225,120,${0.9 * a})`; flameShape(ctx, x, y, h * 0.38, w * 0.36, sway * 0.4); ctx.fill();
  }
  function samplePath(pts, n) {
    const out = [], seg = []; let tot = 0;
    for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); seg.push(l); tot += l; }
    for (let k = 0; k < n; k++) {
      let s = tot * k / Math.max(1, n - 1), i = 0;
      while (i < seg.length - 1 && s > seg[i]) { s -= seg[i]; i++; }
      const u = seg[i] ? s / seg[i] : 0;
      out.push([lerp(pts[i][0], pts[i + 1][0], u), lerp(pts[i][1], pts[i + 1][1], u)]);
    }
    return out;
  }
  /* fire aura: flame tongues along arms and legs + rising embers. level 0..3 */
  function fireAura(ctx, W, t, level, zoom, seed = 1) {
    if (level <= 0) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const spots = [];
    for (const s of ['L', 'R']) {
      samplePath([W['e' + s], W['h' + s]], 4).forEach((p) => spots.push([p, 1]));
      spots.push([W['h' + s], 1.6]);
      samplePath([W['k' + s], W['a' + s]], 4).forEach((p) => spots.push([p, 0.9]));
    }
    samplePath([W.P, W.N], 3).forEach((p) => spots.push([p, 0.8]));
    spots.forEach(([p, big], i) => {
      for (let j = 0; j < 2; j++) {
        const ph = (t * (1.6 + (i % 3) * 0.3) + i * 0.37 + j * 0.5) % 1;
        const h = (40 + 50 * big) * level * Math.sin(Math.PI * ph) * (0.7 + 0.3 * noise1(t * 3 + i, seed));
        const w = (20 + 14 * big) * Math.min(1.6, 0.6 + 0.4 * level);
        fireTongue(ctx, p[0] + noise1(i * 3.1 + j, seed) * 8, p[1] - ph * 30 * level, h, w, noise1(t * 4 + i + j, seed) * 20, 0.9);
      }
    });
    ctx.restore();
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    emitter(ctx, t, { t0: -10, t1: 1e9, rate: 18 * level, life: 1.4, seed: seed + 11,
      spawn: (r) => ({ x: W.P[0] + (r() - 0.5) * 260, y: W.P[1] + 120 - r() * 360, vx: (r() - 0.5) * 60, vy: -120 - r() * 140, s: 2 + r() * 4 }),
      draw: (c, p, age, u) => { c.fillStyle = `rgba(255,${180 - 120 * u | 0},40,${1 - u})`; c.beginPath(); c.arc(p.x, p.y, p.s * (1 - u * 0.5), 0, 7); c.fill(); } });
    ctx.restore();
  }
  function diamond(ctx, x, y, L, w, ang) {
    const c = Math.cos(ang), s = Math.sin(ang);
    ctx.beginPath(); ctx.moveTo(x + c * L / 2, y + s * L / 2); ctx.lineTo(x - s * w / 2, y + c * w / 2);
    ctx.lineTo(x - c * L / 2, y - s * L / 2); ctx.lineTo(x + s * w / 2, y - c * w / 2); ctx.closePath();
  }
  function iceShard(ctx, x, y, L, ang, a, col = [150, 225, 255]) {
    diamond(ctx, x, y, L, L * 0.34, ang);
    ctx.fillStyle = rgba(col, 0.55 * a); ctx.fill();
    ctx.strokeStyle = `rgba(255,255,255,${0.9 * a})`; ctx.lineWidth = 2; ctx.stroke();
  }
  /* ice aura: orbiting crystals + snow + low frost mist. front: true = only crystals in front of the body */
  function iceAura(ctx, W, t, level, zoom, front, seed = 2) {
    if (level <= 0) return;
    const cx = (W.S[0] + W.P[0]) / 2, cy = (W.S[1] + W.P[1]) / 2;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const n = Math.round(10 * level);
    for (let i = 0; i < n; i++) {
      const r = rng(seed * 100 + i), a0 = r() * 6.283, sp = 0.6 + r() * 0.7, R = 150 + r() * 120, hy = (r() - 0.5) * 420;
      const ang = a0 + t * sp, inFront = Math.sin(ang) > 0;
      if (inFront !== front) continue;
      const x = cx + Math.cos(ang) * R, y = cy + hy + Math.sin(ang) * 30;
      iceShard(ctx, x, y, (18 + r() * 26) * (inFront ? 1 : 0.8), ang * 0.5 + t * 2 * sp, inFront ? 1 : 0.5);
    }
    if (front) {
      emitter(ctx, t, { t0: -10, t1: 1e9, rate: 14 * level, life: 2.2, seed: seed + 5,
        spawn: (r) => ({ x: cx + (r() - 0.5) * 420, y: cy - 330 + r() * 200, vx: (r() - 0.5) * 40, vy: 60 + r() * 60, s: 1.5 + r() * 3 }),
        draw: (c, p, age, u) => { c.fillStyle = `rgba(220,245,255,${Math.sin(Math.PI * u)})`; c.beginPath(); c.arc(p.x + Math.sin(age * 3 + p.s) * 10, p.y, p.s, 0, 7); c.fill(); } });
    } else {
      const g = ctx.createRadialGradient(cx, 0, 10, cx, 0, 260);
      g.addColorStop(0, `rgba(120,210,255,${0.25 * level})`); g.addColorStop(1, 'rgba(0,120,255,0)');
      ctx.fillStyle = g; ctx.save(); ctx.translate(cx, 0); ctx.scale(1, 0.22); ctx.translate(-cx, 0);
      ctx.beginPath(); ctx.arc(cx, 0, 260, 0, 7); ctx.fill(); ctx.restore();
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------- generic effects
  function jagged(r, a, b, disp, depth = 5) {
    let pts = [a, b];
    for (let d = 0; d < depth; d++) {
      const nw = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++) {
        const p = pts[i], q = pts[i + 1], dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1, off = (r() * 2 - 1) * disp;
        nw.push([(p[0] + q[0]) / 2 - dy / L * off, (p[1] + q[1]) / 2 + dx / L * off], q);
      }
      pts = nw; disp *= 0.55;
    }
    return pts;
  }
  function polyline(ctx, pts) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); }
  function shockwave(ctx, t, o) { // {t0, dur, x, y, r, color, squash, width}
    const u = (t - o.t0) / o.dur; if (u < 0 || u > 1) return;
    const R = o.r * ease.out(u);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(o.x, o.y); ctx.scale(1, o.squash || 1);
    ctx.strokeStyle = rgba(o.color, (1 - u) * 0.9); ctx.lineWidth = (o.width || 26) * (1 - u) + 2;
    ctx.shadowColor = rgba(o.color, 1); ctx.shadowBlur = 30 * (o.zoom || 1);
    ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.stroke(); ctx.restore();
  }
  function glowOrb(ctx, x, y, r, color, a = 1) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(0.25, rgba(color, 0.9 * a)); g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore();
  }

  G.Stickman = { B, CHARS, POSES, ease, clamp, lerp, vec, rng, rgba, mixc, hexRgb, noise1, lerpPose, sampleTrack, sampleValue,
    skeleton, worldJoints, dirOf, palm, drawSilhouette, drawFighter, eyes, emitter, burst, fireAura, iceAura, fireTongue, flameShape,
    iceShard, diamond, jagged, polyline, shockwave, glowOrb, samplePath };
})(typeof window !== 'undefined' ? window : globalThis);

/* ---- added for EP2 (time + gravity). Appended only: nothing above is changed, so EP1 renders the same. ---- */
(function (G) {
  'use strict';
  const S = G.Stickman, { rgba, rng, lerp, noise1, vec } = S;
  const TAU = Math.PI * 2;
  const P = (lean, armR, armL, legR, legL, hands) => ({ lean, armR, armL, legR, legL, hands: hands || { R: 'fist', L: 'fist' } });
  Object.assign(S.POSES, {
    walkA: P(6, [24, 10], [-24, -40], [30, 8], [-26, -48]),
    walkB: P(6, [-24, -40], [24, 10], [-26, -48], [30, 8]),
    pointUp: P(-4, [168, 178], [-18, 20], [24, 8], [-26, -8], { R: 'open', L: 'fist' }),
    snapUp: P(-2, [150, 200], [-18, 20], [24, 8], [-26, -8], { R: 'open', L: 'fist' }),
    float: P(-20, [120, 150], [-110, -140], [30, 50], [-10, 20], { R: 'open', L: 'open' }),
    windUp: P(-6, [-40, 40], [40, 120], [30, 10], [-34, -16]),
  });

  /* irregular rock: dark stone with a coloured rim light */
  function rockShape(ctx, x, y, s, rot, a, seed, rim = '#FF00FF') {
    const r = rng(seed * 991 + 7), n = 7;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.beginPath();
    for (let i = 0; i < n; i++) { const an = i / n * TAU, rr = s * (0.65 + r() * 0.45); ctx[i ? 'lineTo' : 'moveTo'](Math.cos(an) * rr, Math.sin(an) * rr); }
    ctx.closePath();
    ctx.fillStyle = `rgba(28,24,36,${a})`; ctx.fill();
    ctx.strokeStyle = rgba(rim, 0.75 * a); ctx.lineWidth = Math.max(2, s * 0.09); ctx.stroke();
    ctx.fillStyle = `rgba(90,80,110,${0.5 * a})`; ctx.beginPath(); ctx.arc(-s * 0.25, -s * 0.25, s * 0.25, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function ring(ctx, cx, cy, R, tilt, rot, color, a, ticks) { // tilted clock ring with tick marks
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(tilt); ctx.scale(1, 0.32);
    ctx.strokeStyle = rgba(color, 0.8 * a); ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke();
    ctx.lineWidth = 4;
    for (let i = 0; i < ticks; i++) { const an = rot + i / ticks * TAU, L = i % 3 === 0 ? 26 : 12;
      ctx.beginPath(); ctx.moveTo(Math.cos(an) * R, Math.sin(an) * R); ctx.lineTo(Math.cos(an) * (R - L), Math.sin(an) * (R - L)); ctx.stroke(); }
    ctx.restore();
  }

  /* time aura: two golden clock rings turning around the body + rising gold motes. level 0..3 */
  function timeAura(ctx, W, t, level, zoom, seed = 3) {
    if (level <= 0) return;
    const cx = (W.S[0] + W.P[0]) / 2, cy = (W.S[1] + W.P[1]) / 2, a = Math.min(1, level);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.shadowColor = '#FFD700'; ctx.shadowBlur = 20 * zoom;
    ring(ctx, cx, cy - 40, 170 + 25 * level, 0.35, t * 1.4, '#FFD700', a, 12);
    ring(ctx, cx, cy + 60, 140 + 20 * level, -0.45, -t * 2.1, '#FFE680', a * 0.8, 12);
    ctx.shadowBlur = 0;
    S.emitter(ctx, t, { t0: -10, t1: 1e9, rate: 16 * level, life: 1.6, seed: seed + 9,
      spawn: (r) => ({ x: cx + (r() - 0.5) * 300, y: cy + 200 - r() * 300, vx: (r() - 0.5) * 30, vy: -90 - r() * 90, s: 4 + r() * 6, rot: r() * 6 }),
      draw: (c, p, age, u) => { S.diamond(c, p.x, p.y, p.s * 2, p.s, p.rot + age * 3); c.fillStyle = `rgba(255,${215 + 30 * u | 0},${60 + 120 * u | 0},${Math.sin(Math.PI * u)})`; c.fill(); } });
    ctx.restore();
  }

  /* gravity aura: rocks orbiting (front/back split like iceAura) + motes pulled inward + a dark ground ring */
  function gravityAura(ctx, W, t, level, zoom, front, seed = 4) {
    if (level <= 0) return;
    const cx = (W.S[0] + W.P[0]) / 2, cy = (W.S[1] + W.P[1]) / 2;
    const n = Math.round(7 * level);
    for (let i = 0; i < n; i++) {
      const r = rng(seed * 100 + i), a0 = r() * TAU, sp = 0.5 + r() * 0.6, R = 170 + r() * 130, hy = (r() - 0.5) * 380;
      const ang = a0 + t * sp, inFront = Math.sin(ang) > 0;
      if (inFront !== front) continue;
      const x = cx + Math.cos(ang) * R, y = cy + hy + Math.sin(ang) * 34 + Math.sin(t * 2 + i) * 10;
      rockShape(ctx, x, y, (12 + r() * 18) * (inFront ? 1 : 0.8), t * sp + i, inFront ? 1 : 0.6, seed * 10 + i);
    }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    if (front) {
      S.emitter(ctx, t, { t0: -10, t1: 1e9, rate: 22 * level, life: 1.0, seed: seed + 3,
        spawn: (r) => ({ a: r() * TAU, d: 260 + r() * 200, s: 2 + r() * 3 }),
        draw: (c, p, age, u) => { const d = p.d * (1 - u * u), an = p.a + u * 2.2; c.fillStyle = `rgba(255,${80 + 120 * u | 0},255,${u})`;
          c.beginPath(); c.arc(cx + Math.cos(an) * d, cy + Math.sin(an) * d * 0.8, p.s, 0, TAU); c.fill(); } });
    } else {
      const g = ctx.createRadialGradient(cx, 0, 10, cx, 0, 280);
      g.addColorStop(0, `rgba(255,0,255,${0.22 * level})`); g.addColorStop(1, 'rgba(120,0,160,0)');
      ctx.fillStyle = g; ctx.save(); ctx.translate(cx, 0); ctx.scale(1, 0.22); ctx.translate(-cx, 0);
      ctx.beginPath(); ctx.arc(cx, 0, 280, 0, TAU); ctx.fill(); ctx.restore();
      ctx.strokeStyle = `rgba(255,80,255,${0.35 * Math.min(1, level)})`; ctx.lineWidth = 3;
      for (let k = 0; k < 3; k++) { const ph = (t * 0.8 + k / 3) % 1, R = 300 * (1 - ph);
        ctx.save(); ctx.translate(cx, 0); ctx.scale(1, 0.2); ctx.globalAlpha = ph; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke(); ctx.restore(); }
    }
    ctx.restore();
  }

  /* afterimages: earlier poses drawn as fading coloured silhouettes (speed / time skip). stAt(t) → fighter state */
  function afterimages(ctx, stAt, t, o) { // {n, dt, color, alpha}
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let k = o.n || 5; k >= 1; k--) {
      const st = stAt(t - k * (o.dt || 0.04)), W = S.worldJoints(st);
      S.drawSilhouette(ctx, W, st.pose, rgba(o.color, (o.alpha || 0.5) * (1 - k / ((o.n || 5) + 1))), 0);
    }
    ctx.restore();
  }

  Object.assign(S, { rockShape, timeAura, gravityAura, afterimages, clockRing: ring });
})(typeof window !== 'undefined' ? window : globalThis);
