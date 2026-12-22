/* Stickman Battle — realistic motion layer ("hand-animated" feel, like Alan-Becker-style stick fights).
 *
 * Load AFTER stickman.js. Does not change stickman.js: it builds fighter states that S.drawFighter() draws as before.
 * Still a PURE function of t (every frame can be rendered alone, so render.mjs can split work across pages).
 *
 * What it adds on top of plain pose-to-pose lerp:
 *   1. Feet stick to the ground (foot lock + 2-bone IK): when the body slides, planted feet stay put, the other foot
 *      steps in an arc. No more ice-skating.
 *   2. Anticipation + overshoot per key: `antic` pulls back before the move (wind-up), `over` goes past and settles.
 *   3. Overlapping action: arms trail the body by a frame or two (`armLag`).
 *   4. Moving holds: breathing, tiny sway and knee bob, so a held pose is never dead still.
 *   5. Gaits: `gait: 'walk' | 'run' | 'sneak'` on a key → real walk/run cycle with planted feet, arm swing, bob.
 *   6. Jump arcs (`arc`), landing squash (pose 'land'), hit-stop (timewarp), smear trails and ghost frames.
 *
 * Usage (episode page):
 *   const M = StickMotion;
 *   const A = M.track([{ t: 0, pose: 'stance', x: -300, facing: 1 }, { t: 1.2, pose: 'stance', x: 100, gait: 'run', ease: 'linear' },
 *                      { t: 1.5, pose: 'punchR', x: 130, ease: 'snap', antic: 0.4 }, ...], { seed: 1 });
 *   const st = A(t);                         // → state for S.drawFighter(ctx, ch, st, ...)
 *   M.drawSmear(ctx, A, t, { color: '#000' }); S.drawFighter(ctx, ch, st);
 */
(function (G) {
  'use strict';
  const S = G.Stickman;
  if (!S) throw new Error('motion.js needs stickman.js loaded first');
  const { B, POSES, clamp, lerp, noise1, rgba } = S;
  const DEG = 180 / Math.PI, LEG = B.THIGH + B.SHIN;

  // ---------------------------------------------------------------- extra poses (added, existing ones untouched)
  const P = (lean, armR, armL, legR, legL, hands) => ({ lean, armR, armL, legR, legL, hands: hands || { R: 'fist', L: 'fist' } });
  const OPEN = { R: 'open', L: 'open' };
  const EXTRA = {
    relaxed: P(3, [8, 18], [-6, 10], [14, 4], [-14, -4], OPEN),          // standing, arms hanging (talking / waiting)
    crouch: P(24, [55, 120], [-5, 110], [78, -28], [-28, -82]),           // wind-up before a jump
    land: P(30, [40, 95], [-40, 60], [84, -30], [-30, -88], OPEN),        // squash on landing
    windupR: P(-6, [-60, 40], [50, 150], [32, 10], [-36, -16]),          // pulled-back punch arm
    recoil: P(-22, [120, 160], [-70, -20], [36, 18], [-30, -14], OPEN),  // small hit reaction (stays standing)
    lookBack: P(-4, [10, 20], [-10, 0], [16, 4], [-16, -4], OPEN),
    point: P(2, [96, 92], [-8, 6], [18, 6], [-18, -6], { R: 'open', L: 'fist' }),
    flex: P(-4, [140, 60], [-140, -60], [26, 8], [-26, -8]),              // "I'm the strongest" double biceps
    sidestep: P(10, [70, 150], [20, 155], [40, 14], [-40, -18]),
  };
  for (const k in EXTRA) if (!POSES[k]) POSES[k] = EXTRA[k];
  const poseOf = (p) => (typeof p === 'string' ? (POSES[p] || (() => { throw new Error('unknown pose ' + p); })()) : p);

  // ---------------------------------------------------------------- easing + anticipation / overshoot shaping
  const out = (t) => 1 - Math.pow(1 - t, 3);
  const E = Object.assign({}, S.ease, {
    settle: (t) => 1 - Math.exp(-6 * t) * Math.cos(3 * Math.PI * t),     // overshoots and wobbles in
    quick: (t) => 1 - Math.pow(1 - t, 8),                                   // reaches the pose almost at once, then holds
    smooth: (t) => t * t * t * (t * (6 * t - 15) + 10),
  });
  /* w: 0..1 linear time in the segment. key: {ease, antic, over}
     antic A: first 30% pulls BACK by A·35% of the move (wind-up), then the action.
     over O: action ends at 1 + O·25% at 72% of the segment, then settles back to 1. */
  function shape(w, key) {
    const base = E[key.ease || 'inOut'] || E.inOut, A = key.antic || 0, O = key.over || 0;
    if (!A && !O) return base(w);
    const p = A ? (key.anticAt || 0.3) : 0, q = O ? 0.72 : 1, dip = -A * 0.35, peak = 1 + O * 0.25;
    if (w < p) return dip * out(w / p);
    if (w < q) return lerp(dip, peak, base((w - p) / (q - p)));
    return lerp(peak, 1, E.smooth((w - q) / (1 - q)));
  }

  // ---------------------------------------------------------------- 2-bone leg IK (local, facing right, y down)
  function legIK(fx, fy, T = B.THIGH, Sh = B.SHIN) {
    const d = Math.hypot(fx, fy) || 1, dd = clamp(d, Math.abs(T - Sh) + 2, T + Sh - 0.5), k = dd / d;
    const tx = fx * k, ty = fy * k, base = Math.atan2(tx, ty);
    const A = Math.acos(clamp((T * T + dd * dd - Sh * Sh) / (2 * T * dd), -1, 1));
    const th = base + A, kx = Math.sin(th) * T, ky = Math.cos(th) * T;   // knee bends forward
    return [th * DEG, Math.atan2(tx - kx, ty - ky) * DEG];
  }
  const lerp2 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
  function mixPose(a, b, u) {
    return { lean: lerp(a.lean, b.lean, u), armR: lerp2(a.armR, b.armR, u), armL: lerp2(a.armL, b.armL, u),
      legR: lerp2(a.legR, b.legR, u), legL: lerp2(a.legL, b.legL, u), hands: u < 0.5 ? a.hands : b.hands };
  }
  const clonePose = (p) => mixPose(p, p, 0);

  // ---------------------------------------------------------------- gaits
  /* stride: hip travel per step; stance: fraction of the cycle a foot is on the ground (<0.5 → flight = run);
     hip: hip height as fraction of leg length; bob: hip up/down (px); lift: foot lift (px); lean: body lean (deg) */
  const GAITS = {
    walk: { stride: 120, stance: 0.62, hip: 0.93, bob: 9, lift: 34, lean: 6, arm: 22, fore: 18, kick: 0 },
    sneak: { stride: 80, stance: 0.7, hip: 0.8, bob: 4, lift: 22, lean: 22, arm: 10, fore: 70, kick: 0 },
    run: { stride: 230, stance: 0.36, hip: 0.86, bob: -16, lift: 80, lean: 24, arm: 48, fore: 95, kick: 70 },
    sprint: { stride: 320, stance: 0.3, hip: 0.84, bob: -20, lift: 100, lean: 38, arm: 62, fore: 100, kick: 110 },
  };
  /* legs + arms for a gait at signed hip travel s (px, along facing). Returns partial pose. */
  function gaitPose(g, s) {
    const C = g.stride * 2, half = C * g.stance / 2, res = { arms: {} }, foot = {};
    const cyc = s / C;
    for (const [side, off] of [['R', 0], ['L', 0.5]]) {
      const p = (((cyc + off) % 1) + 1) % 1;
      let fx, lift = 0;
      if (p < g.stance) fx = half - (p / g.stance) * 2 * half;                    // planted: moves back as hip passes
      else {
        const u = (p - g.stance) / (1 - g.stance);
        fx = -half + E.inOut(u) * 2 * half - Math.sin(Math.PI * u) * g.kick * (1 - u);  // swing forward (+ heel kick)
        lift = Math.sin(Math.PI * Math.min(1, u * 1.15)) * g.lift;
      }
      foot[side] = { fx, lift, p };
    }
    const pR = foot.R.p, hipH = g.hip * LEG + g.bob * Math.cos(2 * Math.PI * (2 * pR - g.stance));
    for (const side of ['R', 'L']) {
      const f = foot[side];
      res['leg' + side] = legIK(f.fx, hipH - B.LIMB_W / 2 - f.lift);
      const other = side === 'R' ? foot.L : foot.R;                              // arm swings with the opposite leg
      const sw = clamp(other.fx / (half + 1), -1.4, 1.4) * g.arm;
      res.arms['arm' + side] = [sw, sw + g.fore + Math.max(0, sw) * 0.4];
    }
    return res;
  }

  // ---------------------------------------------------------------- the track
  /* keys: [{ t, pose, x, air, facing, spin, ease, antic, over, arc, gait, lag, idle, plant }]
       arc: extra jump height (px) as a parabola across the segment (air at both ends can stay 0)
       gait: 'walk' | 'run' | 'sprint' | 'sneak' on the key you walk TO; use ease 'linear' for steady speed
       plant: false → no foot lock for this segment (e.g. sliding on knees)
     opts: { seed, armLag (s, default 0.035), idle (0..2, default 1), footLock (default true) } */
  function track(keys, opts = {}) {
    keys = keys.slice().sort((p, q) => p.t - q.t);
    const K = [];
    keys.forEach((k, i) => {                       // x / facing carry over from the previous (filled) key
      const prev = K[i - 1], q = Object.assign({}, k);
      q.P = poseOf(k.pose);
      if (q.x === undefined) q.x = prev ? prev.x : 0;
      if (q.facing === undefined) q.facing = prev ? prev.facing : 1;
      K.push(q);
    });
    for (let i = 0; i < K.length; i++) {
      if (K[i].air === undefined) K[i].air = 0;
      if (K[i].spin === undefined) K[i].spin = i ? K[i - 1].spin : 0;   // spin carries over (whole turns = upright)
      const W = S.worldJoints({ pose: K[i].P, x: K[i].x, air: 0, facing: K[i].facing, spin: 0 });
      K[i].feet = { R: W.aR, L: W.aL };
      K[i].grounded = K[i].air <= 0.5 && Math.abs(K[i].P.lean) < 50 && Math.abs(K[i].spin - Math.round(K[i].spin)) < 1e-6;
    }
    const seed = opts.seed || 1, armLag = opts.armLag === undefined ? 0.035 : opts.armLag;
    const idleAmt = opts.idle === undefined ? 1 : opts.idle, footLock = opts.footLock !== false;

    function seg(t) {
      let i = 0;
      while (i < K.length - 1 && K[i + 1].t <= t) i++;
      const a = K[i], b = K[Math.min(i + 1, K.length - 1)];
      const w = b === a ? 0 : clamp((t - a.t) / (b.t - a.t), 0, 1);
      return { a, b, w, u: b === a ? 0 : shape(w, b) };
    }
    function raw(t) {
      const { a, b, w, u } = seg(t);
      return { a, b, w, u, pose: mixPose(a.P, b.P, u), x: lerp(a.x, b.x, u),
        air: Math.max(0, lerp(a.air, b.air, u) + (b.arc ? 4 * b.arc * w * (1 - w) : 0)),
        facing: w < 0.5 ? a.facing : b.facing, spin: lerp(a.spin, b.spin, u) };
    }

    return function at(t) {
      const r = raw(t), { a, b, w } = r, pose = r.pose;
      // 3. overlapping action: arms come from a moment ago
      const lag = b.lag !== undefined ? b.lag : armLag;
      if (lag > 0) { const p2 = raw(t - lag).pose; pose.armR = p2.armR; pose.armL = p2.armL; pose.hands = p2.hands; }

      // 4. moving hold: breathing + sway
      let bob = 0;
      const idle = (b.idle !== undefined ? b.idle : idleAmt) * (r.air > 1 ? 0.3 : 1);
      if (idle > 0) {
        const br = Math.sin(t * 2 * Math.PI / 2.7 + seed);
        pose.lean += (br * 1.2 + noise1(t * 0.8, seed) * 1.6) * idle;
        for (const s of ['armR', 'armL']) pose[s] = [pose[s][0] + noise1(t * 0.9, seed + (s === 'armR' ? 3 : 7)) * 3 * idle,
          pose[s][1] + noise1(t * 1.1, seed + (s === 'armR' ? 5 : 9)) * 4 * idle];
        bob = (0.5 + 0.5 * br) * 5 * idle;
      }

      const st = { pose, x: r.x, air: r.air, facing: r.facing, spin: r.spin };
      const both = a.grounded && b.grounded && a.facing === b.facing && a.spin === b.spin && b.plant !== false && r.air <= 0.5;

      // 5. gait (walk / run): legs + arms from the cycle, blended in/out over 0.12 s
      if (b.gait && both && b !== a) {
        const g = GAITS[b.gait] || GAITS.walk, gp = gaitPose(g, (r.x - a.x) * a.facing);
        const bl = clamp(Math.min((t - a.t) / 0.12, (b.t - t) / 0.12), 0, 1);
        pose.legR = lerp2(pose.legR, gp.legR, bl); pose.legL = lerp2(pose.legL, gp.legL, bl);
        if (b.gaitArms !== false) { pose.armR = lerp2(pose.armR, gp.arms.armR, bl); pose.armL = lerp2(pose.armL, gp.arms.armL, bl); }
        pose.lean += g.lean * bl;
        return st;
      }

      // 1. foot lock: planted feet keep their world x, moving feet step in an arc, legs solved with IK
      if (footLock && both && b !== a) {
        const W = S.worldJoints(st), hip = W.P, f = a.facing, moves = {};
        for (const s of ['R', 'L']) moves[s] = Math.abs(b.feet[s][0] - a.feet[s][0]);
        const bigR = moves.R >= moves.L;
        for (const s of ['R', 'L']) {
          const fa = a.feet[s], fb = b.feet[s], d = moves[s];
          let fx, fy, lift = 0;
          if (d < 30) { fx = lerp(fa[0], fb[0], w); fy = lerp(fa[1], fb[1], w); }
          else {
            const first = (s === 'R') === bigR, both2 = Math.min(moves.R, moves.L) >= 30;
            const w0 = both2 ? (first ? 0 : 0.35) : 0, w1 = both2 ? (first ? 0.65 : 1) : 1;
            const ws = E.inOut(clamp((w - w0) / (w1 - w0), 0, 1));
            fx = lerp(fa[0], fb[0], ws); fy = lerp(fa[1], fb[1], ws); lift = Math.sin(Math.PI * ws) * Math.min(70, d * 0.3);
          }
          pose['leg' + s] = legIK((fx - hip[0]) * f, fy - lift - (hip[1] - bob));
        }
      } else if (bob && both) {
        // holding still: re-solve legs only to add the breathing knee bob
        const W = S.worldJoints(st);
        for (const s of ['R', 'L']) pose['leg' + s] = legIK((W['a' + s][0] - W.P[0]) * W.facing, W['a' + s][1] - (W.P[1] - bob));
      }
      return st;
    };
  }

  // ---------------------------------------------------------------- hit-stop / time warp
  /* freeze characters for `dur` seconds at each stop time, then run 1.5x for 2·dur to catch up, so the
     fighters stay in sync with effects/camera (which use real t). stops: [[t, dur], ...] → time for the track. */
  function timewarp(t, stops) {
    let tw = t;
    for (const [ts, d] of stops) tw -= d * clamp((t - ts) / d, 0, 1) - d * clamp((t - ts - d) / (2 * d), 0, 1);
    return tw;
  }

  // ---------------------------------------------------------------- smear trails + ghosts
  /* tapered trails behind fast hands / feet / head (the classic smear frame). stAt: track function.
     o: { color, alpha, span (s, default 0.08), min (px of travel to show, default 60), parts, width } */
  function drawSmear(ctx, stAt, t, o = {}) {
    const span = o.span || 0.08, n = 7, min = o.min || 60, parts = o.parts || ['hR', 'hL', 'tR', 'tL', 'H'];
    const JF = o.joints || S.worldJoints;  // StickRig.joints for the rotating rig
    const Ws = []; for (let k = 0; k <= n; k++) Ws.push(JF(stAt(t - span * k / n)));
    ctx.save(); ctx.fillStyle = o.color ? (o.color.startsWith('rgba') ? o.color : rgba(o.color, o.alpha === undefined ? 0.9 : o.alpha)) : 'rgba(0,0,0,0.9)';
    if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = 24; }
    for (const pt of parts) {
      const pts = Ws.map((W) => W[pt]);
      let len = 0; for (let k = 1; k < pts.length; k++) len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
      if (len < min) continue;
      const w0 = (pt === 'H' ? B.HEAD_R * 1.6 : B.LIMB_W * 1.4) * (o.width || 1), L = [], R = [];
      for (let k = 0; k < pts.length; k++) {
        const p = pts[k], q = pts[Math.min(k + 1, pts.length - 1)], pr = pts[Math.max(k - 1, 0)];
        const dx = q[0] - pr[0], dy = q[1] - pr[1], l = Math.hypot(dx, dy) || 1, wk = w0 * (1 - k / n) / 2;
        L.push([p[0] - dy / l * wk, p[1] + dx / l * wk]); R.push([p[0] + dy / l * wk, p[1] - dx / l * wk]);
      }
      ctx.beginPath(); ctx.moveTo(L[0][0], L[0][1]);
      for (const p of L) ctx.lineTo(p[0], p[1]);
      for (let k = R.length - 1; k >= 0; k--) ctx.lineTo(R[k][0], R[k][1]);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  /* fading copies of the body where it was a moment ago (only when the hip moves fast) */
  function drawGhosts(ctx, stAt, t, color, o = {}) {
    const n = o.n || 4, dt = o.dt || 0.03, min = o.min || 600; // min hip speed px/s
    const W0 = S.worldJoints(stAt(t)), W1 = S.worldJoints(stAt(t - dt));
    if (Math.hypot(W0.P[0] - W1.P[0], W0.P[1] - W1.P[1]) / dt < min) return;
    ctx.save(); ctx.globalCompositeOperation = o.blend || 'source-over';
    for (let k = n; k >= 1; k--) {
      const st = stAt(t - k * dt);
      S.drawSilhouette(ctx, S.worldJoints(st), st.pose, rgba(color, (o.alpha || 0.35) * (1 - k / (n + 1))), 0);
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------- key helpers (return arrays of keys to spread into a track)
  /* punch with wind-up, contact, short hold and recovery. side 'R'|'L'. reach: px forward on contact */
  function punch(t, x, o = {}) {
    const side = o.side || 'R', reach = o.reach || 30, f = o.facing || 1, guard = o.guard || 'guard';
    return [
      { t: t - (o.wind || 0.16), pose: guard, x },
      { t, pose: side === 'R' ? 'punchR' : 'punchL', x: x + reach * f, ease: 'quick', antic: o.antic === undefined ? 0.5 : o.antic },
      { t: t + (o.hold || 0.1), pose: side === 'R' ? 'punchR' : 'punchL', x: x + reach * f },
      { t: t + (o.hold || 0.1) + (o.back || 0.24), pose: guard, x, ease: 'out', over: 0.3 },
    ];
  }
  /* getting hit: snap into recoil/hurt, knocked back `push` px, then recover with a settle */
  function hit(t, x, o = {}) {
    const f = o.facing || 1, push = o.push === undefined ? 90 : o.push, big = o.big;
    return [
      { t, pose: big ? 'hurt' : 'recoil', x: x - push * 0.25 * f, ease: 'quick', lag: 0.06 },
      { t: t + (o.slide || 0.28), pose: big ? 'hurt' : 'recoil', x: x - push * f, ease: 'out' },
      { t: t + (o.slide || 0.28) + (o.back || 0.35), pose: o.recover || 'guard', x: x - push * f, ease: 'inOut', over: 0.25 },
    ];
  }
  /* jump from x0 to x1: crouch (squash) → take off → arc → land squash → recover */
  function jump(t, x0, x1, o = {}) {
    const h = o.height || 380, air = o.dur || 0.6, pose = o.pose || 'jumpTuck';
    return [
      { t: t - 0.18, pose: o.from || 'stance', x: x0 },
      { t, pose: 'crouch', x: x0, ease: 'out' },
      { t: t + 0.06, pose, x: lerp(x0, x1, 0.06), air: 30, ease: 'quick' },
      { t: t + 0.06 + air, pose: o.landPose || pose, x: x1, air: 0, arc: h, ease: 'linear', spin: o.spin || 0 },
      { t: t + 0.12 + air, pose: 'land', x: x1, ease: 'quick', spin: o.spin || 0 },
      { t: t + 0.45 + air, pose: o.to || 'stance', x: x1, ease: 'out', over: 0.2, spin: o.spin || 0 },
    ];
  }

  G.StickMotion = { track, shape, E, legIK, gaitPose, GAITS, mixPose, clonePose, timewarp, drawSmear, drawGhosts,
    punch, hit, jump, EXTRA_POSES: EXTRA };
})(typeof window !== 'undefined' ? window : globalThis);
