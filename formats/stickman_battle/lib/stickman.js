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
    // EP2 additions: one-sided poses that read clearly in side view
    flare: P(8, [95, 100], [-60, -80], [36, 10], [-36, -16], OPEN),       // front palm pushed at the opponent
    skyPoint: P(-4, [176, 180], [-30, -12], [24, 8], [-24, -8], OPEN),    // one hand straight up (summon)
    flyPose: P(55, [-50, -70], [-62, -80], [24, 12], [-14, -26]),         // flying, arms swept back
    slashR: P(30, [118, 96], [-46, -70], [52, 10], [-44, -20], OPEN),     // blade-hand slash forward
    crouch: P(26, [70, 150], [20, 155], [84, -30], [-30, -90]),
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
  /* eyes. profile 0 = both eyes side by side (EP1 look); profile 1 = side view, eyes at the front of the head so
     the fighter looks straight at whoever it faces (the far eye is small and half hidden) */
  function eyes(ctx, W, color, coreColor, zoom, glow = 1, profile = 0) {
    const hy = W.H[1] + 2;
    ctx.save(); ctx.fillStyle = coreColor; ctx.shadowColor = color; ctx.shadowBlur = 26 * zoom * glow;
    const eye = (ex, k, sc) => {
      ctx.beginPath();
      ctx.moveTo(ex + k * 14 * sc, hy - 9 * sc); ctx.lineTo(ex - k * 11 * sc, hy - 1 * sc); ctx.lineTo(ex - k * 10 * sc, hy + 5 * sc);
      ctx.lineTo(ex + k * 12 * sc, hy + 4 * sc); ctx.closePath(); ctx.fill(); ctx.fill();
    };
    if (profile > 0) {
      const f = Math.sign(W.sx) || 1, a = Math.abs(W.sx);
      const front = W.H[0] + lerp(12, 34, profile) * W.sx;
      eye(front, -f * Math.max(0.35, a), 1);                         // near eye, high corner points backwards (angry look)
      ctx.globalAlpha = 1 - profile * 0.45;
      eye(front + f * lerp(42, 20, profile) * a, -f * Math.max(0.35, a), lerp(1, 0.55, profile)); // far eye peeking at the edge
    } else {
      const hx = W.H[0] + 12 * W.sx;
      for (const sg of [-1, 1]) eye(hx + sg * 21 * Math.abs(W.sx), sg * Math.max(0.35, Math.abs(W.sx)), 1);
    }
    ctx.restore();
  }

  /* draw one fighter. opt: {zoom, aura (0..2), flash (0..1 white), dim (0..1), noGlow, eyeGlow, profile (0..1, see eyes)} */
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
    if (!opt.noEyes) eyes(ctx, W, c, ch.eye || rgba(mixc(c, [255, 255, 255], 0.6), 1), zoom, opt.eyeGlow || 1, opt.profile || 0);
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

  function star4(ctx, x, y, r, ang = 0) { // 4-point sparkle
    ctx.beginPath();
    for (let i = 0; i < 8; i++) { const a = ang + i * Math.PI / 4, rr = i % 2 ? r * 0.22 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill();
  }
  /* divine light aura (WHITE): soft white-violet body glow, halo disc + rays behind the head, rising sparkles.
     front: false = parts behind the body, true = parts in front. level 0..3 */
  function divineAura(ctx, W, t, level, zoom, front, seed = 7) {
    if (level <= 0) return;
    const cx = (W.S[0] + W.P[0]) / 2, cy = (W.S[1] + W.P[1]) / 2, L = Math.min(level, 3);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    if (!front) {
      // tall body glow
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1, 1.9);
      const g = ctx.createRadialGradient(0, 0, 20, 0, 0, 170 + 40 * L);
      g.addColorStop(0, `rgba(235,230,255,${0.34 * L})`); g.addColorStop(0.55, `rgba(170,160,255,${0.16 * L})`); g.addColorStop(1, 'rgba(120,110,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 170 + 40 * L, 0, 7); ctx.fill(); ctx.restore();
      // halo disc + slowly turning rays behind the head
      const hx = W.H[0], hy = W.H[1], R = 95 + 18 * L;
      const hg = ctx.createRadialGradient(hx, hy, 10, hx, hy, R * 1.5);
      hg.addColorStop(0, `rgba(255,250,225,${0.5 * Math.min(1, L)})`); hg.addColorStop(0.5, `rgba(255,236,170,${0.22 * Math.min(1, L)})`); hg.addColorStop(1, 'rgba(255,220,140,0)');
      ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(hx, hy, R * 1.5, 0, 7); ctx.fill();
      ctx.fillStyle = `rgba(255,245,210,${0.16 * Math.min(1.5, L)})`;
      for (let i = 0; i < 18; i++) {
        const a = i / 18 * 6.283 + t * 0.25, w = 0.05, r1 = R * (1.9 + 0.5 * Math.sin(i * 2.7 + t * 1.3)) * Math.min(1.4, 0.6 + 0.4 * L);
        ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + Math.cos(a - w) * r1, hy + Math.sin(a - w) * r1); ctx.lineTo(hx + Math.cos(a + w) * r1, hy + Math.sin(a + w) * r1); ctx.fill();
      }
      ctx.strokeStyle = `rgba(255,236,170,${0.55 * Math.min(1, L)})`; ctx.lineWidth = 5; ctx.shadowColor = 'rgba(255,220,140,1)'; ctx.shadowBlur = 24 * zoom;
      ctx.beginPath(); ctx.arc(hx, hy, R, 0, 7); ctx.stroke();
      ctx.shadowBlur = 0;
      // light pool on the ground
      ctx.save(); ctx.translate(cx, 0); ctx.scale(1, 0.2);
      const pg = ctx.createRadialGradient(0, 0, 10, 0, 0, 300);
      pg.addColorStop(0, `rgba(255,245,220,${0.3 * L})`); pg.addColorStop(1, 'rgba(200,190,255,0)');
      ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(0, 0, 300, 0, 7); ctx.fill(); ctx.restore();
    } else {
      emitter(ctx, t, { t0: -10, t1: 1e9, rate: 16 * L, life: 1.8, seed: seed + 3,
        spawn: (r) => ({ x: cx + (r() - 0.5) * 300, y: 0 - r() * 80, vx: (r() - 0.5) * 30, vy: -180 - r() * 160, s: 5 + r() * 9, ph: r() * 6 }),
        draw: (c, p, age, u) => { c.fillStyle = `rgba(255,250,230,${Math.sin(Math.PI * u)})`; star4(c, p.x + Math.sin(age * 2 + p.ph) * 14, p.y, p.s * (1 - u * 0.4), age * 2); } });
      for (let i = 0; i < Math.round(6 * L); i++) { // orbiting specks
        const r = rng(seed * 50 + i), a = r() * 6.283 + t * (0.8 + r()), R = 140 + r() * 80;
        const x = cx + Math.cos(a) * R, y = cy + (r() - 0.5) * 380 + Math.sin(a) * 20;
        if (Math.sin(a) < 0) continue;
        ctx.fillStyle = 'rgba(255,255,255,0.9)'; star4(ctx, x, y, 6 + r() * 6, t * 3);
      }
    }
    ctx.restore();
  }
  /* void aura (VOID): a dark violet column around the body, tilted orbit rings, specks pulled INTO the body.
     front: false = behind the body (glow + back half of rings), true = front half + inward specks. level 0..3 */
  function voidAura(ctx, W, t, level, zoom, front, seed = 8) {
    if (level <= 0) return;
    const cx = (W.S[0] + W.P[0]) / 2, cy = (W.S[1] + W.P[1]) / 2, L = Math.min(level, 3);
    if (!front) {
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1, 2.0);
      const g = ctx.createRadialGradient(0, 0, 20, 0, 0, 160 + 40 * L);
      g.addColorStop(0, `rgba(10,0,25,${Math.min(0.85, 0.45 * L)})`); g.addColorStop(0.7, `rgba(40,0,80,${0.3 * L})`); g.addColorStop(1, 'rgba(40,0,80,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 160 + 40 * L, 0, 7); ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      const g2 = ctx.createRadialGradient(0, 0, 100 + 30 * L, 0, 0, 175 + 45 * L);
      g2.addColorStop(0, 'rgba(110,30,220,0)'); g2.addColorStop(0.7, `rgba(120,40,230,${0.22 * L})`); g2.addColorStop(1, 'rgba(90,20,200,0)');
      ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(0, 0, 175 + 45 * L, 0, 7); ctx.fill();
      ctx.restore();
      // dark pool on the ground that eats the floor light
      ctx.save(); ctx.translate(cx, 0); ctx.scale(1, 0.2);
      const pg = ctx.createRadialGradient(0, 0, 10, 0, 0, 320);
      pg.addColorStop(0, `rgba(0,0,0,${Math.min(0.8, 0.35 * L)})`); pg.addColorStop(0.75, `rgba(60,10,120,${0.18 * L})`); pg.addColorStop(1, 'rgba(60,10,120,0)');
      ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(0, 0, 320, 0, 7); ctx.fill(); ctx.restore();
    }
    // tilted orbit rings, back half or front half
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    [[-0.42, 200, 1.4], [0.5, 170, -1.1]].forEach(([tilt, rx, sp], k) => {
      ctx.save(); ctx.translate(cx, cy - 20 + k * 60); ctx.rotate(tilt);
      const a0 = front ? 0 : Math.PI, segs = 24;
      for (let i = 0; i < segs; i++) {
        const a = a0 + i / segs * Math.PI, a1 = a0 + (i + 1) / segs * Math.PI;
        const head = (((a - t * sp) % 6.283) + 6.283) % 6.283 / 6.283;       // brighter moving streak
        ctx.strokeStyle = `rgba(170,90,255,${(0.25 + 0.55 * Math.pow(head, 3)) * Math.min(1, L)})`; ctx.lineWidth = 6 + 8 * Math.pow(head, 3);
        ctx.beginPath(); ctx.ellipse(0, 0, rx * (0.8 + 0.1 * L), 46, 0, a, a1); ctx.stroke();
      }
      ctx.restore();
    });
    ctx.restore();
    if (front) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      emitter(ctx, t, { t0: -10, t1: 1e9, rate: 22 * L, life: 0.9, seed: seed + 9,
        spawn: (r) => { const a = r() * 6.283, R = 260 + r() * 200; return { x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R * 1.2, ax: a, R, s: 3 + r() * 4 }; },
        draw: (c, p, age, u) => { const k = 1 - Math.pow(u, 1.6), x = cx + Math.cos(p.ax + u * 1.2) * p.R * k, y = cy + Math.sin(p.ax + u * 1.2) * p.R * 1.2 * k;
          c.fillStyle = `rgba(190,120,255,${Math.sin(Math.PI * u)})`; c.beginPath(); c.arc(x, y, p.s * (0.4 + k), 0, 7); c.fill(); } });
      ctx.restore();
    }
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
    iceShard, diamond, star4, divineAura, voidAura, jagged, polyline, shockwave, glowOrb, samplePath };
})(typeof window !== 'undefined' ? window : globalThis);
