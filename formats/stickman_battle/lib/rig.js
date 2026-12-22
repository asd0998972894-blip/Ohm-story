/* Stickman Battle — "hand-animated" rig (EP2 v2 onwards). Load after stickman.js and motion.js.
 *
 * Why: the reference stick fights move like drawn animation, not like a puppet:
 *   - limbs and spine are rubbery curves, and bend backwards (drag) when they swing fast
 *   - the WHOLE body rotates: flips, tumbles, spinning kicks
 *   - motion flows through the keys on continuous curves (no stop-start between poses)
 *   - fast moves get real motion blur of the whole body + smears
 *
 * Track keys: { t, pose, x, air, rot, facing, ease, arc, plant, curl }
 *   pose  : name in Stickman.POSES (or a pose object)
 *   rot   : whole-body rotation in degrees (positive = forward flip for the way the fighter faces). 360 = full flip.
 *   ease  : 'flow' (default: smooth monotone spline through neighbouring keys, continuous speed),
 *           or any Stickman / StickMotion ease for this segment ('quick' = impact: holds, then snaps in during the last 0.07 s, 'linear', 'in', 'out', 'hold')
 *   arc   : extra jump height (parabola across the segment)
 *   curl  : spine curve (deg), added to the pose's own
 *   plant : false = let the feet slide (dash, knee slide)
 * Same skeleton and proportions as stickman.js, so the characters look the same (black body, glowing eyes, aura).
 */
(function (G) {
  'use strict';
  const S = G.Stickman, M = G.StickMotion;
  const { B, POSES, clamp, lerp, noise1, rgba, mixc, vec } = S;
  const E = M.E, TAU = Math.PI * 2;

  // ---------------------------------------------------------------- extra dynamic poses
  const P = (lean, armR, armL, legR, legL, hands, curl) => ({ lean, armR, armL, legR, legL, hands: hands || { R: 'fist', L: 'fist' }, curl: curl || 0 });
  const OPEN = { R: 'open', L: 'open' };
  const MORE = {
    fightIdle: P(10, [62, 150], [20, 158], [30, 6], [-30, -14]),
    lowGuard: P(22, [70, 150], [30, 160], [64, -24], [-40, -70]),
    lunge: P(38, [92, 94], [-60, -30], [80, 30], [-60, -70], null, 10),
    jab: P(26, [94, 92], [40, 160], [48, 12], [-42, -20]),
    cross: P(34, [40, 160], [96, 92], [56, 16], [-50, -34], null, 8),
    hook: P(18, [120, 40], [30, 160], [40, 8], [-38, -16], null, -6),
    elbow: P(30, [150, 10], [20, 150], [50, 14], [-44, -24]),
    kneeUp: P(-6, [80, 160], [-40, 20], [100, -10], [-10, -6]),
    sideKick: P(-34, [60, 150], [-90, -60], [96, 92], [-12, -8], null, -10),
    spinKick: P(-20, [100, 60], [-100, -60], [110, 100], [-20, -10], OPEN),
    flyKick: P(30, [-80, -110], [-120, -150], [76, 74], [-60, -110]),
    tuck: P(30, [80, 160], [60, 170], [130, -20], [120, -30], null, 25),
    sprawl: P(-20, [150, 120], [-150, -120], [60, 40], [-50, -20], OPEN, -15),
    flung: P(-50, [170, 150], [-170, -140], [50, 70], [-30, 10], OPEN, -20),
    hurtBend: P(55, [30, 10], [-30, -10], [36, 20], [-26, -14], OPEN, 30),
    headSnap: P(-40, [140, 170], [-120, -100], [44, 30], [-24, -10], OPEN, -25),
    dashLow: P(60, [-70, -100], [-90, -110], [90, 20], [-60, -80], null, 15),
    landCrouch: P(34, [50, 110], [-30, 70], [92, -36], [-30, -94], OPEN, 10),
    slideKneel: P(20, [70, 140], [-20, 120], [96, -84], [-8, -92], null, 5),
    cartwheel: P(0, [170, 175], [-170, -175], [60, 60], [-60, -60], OPEN),
    blockHigh: P(4, [130, 175], [110, 170], [30, 8], [-30, -12], OPEN),
    parry: P(12, [100, 140], [60, 150], [34, 8], [-34, -16], OPEN),
    windUp: P(-12, [-70, 30], [60, 150], [26, 10], [-44, -18], null, -10),
    bigWind: P(-22, [-110, -40], [70, 150], [20, 10], [-50, -24], null, -15),
    taunt: P(-4, [96, 100], [-20, -10], [20, 6], [-20, -6], { R: 'open', L: 'fist' }),
    beckon: P(-6, [80, 130], [-10, 0], [22, 6], [-22, -6], OPEN),
    shrug: P(-2, [40, 140], [-40, -140], [18, 4], [-18, -4], OPEN),
    exhausted: P(40, [20, 10], [-10, -4], [40, 10], [-30, -10], OPEN, 20),
  };
  for (const k in MORE) if (!POSES[k]) POSES[k] = MORE[k];
  const poseOf = (p) => (typeof p === 'string' ? (POSES[p] || (() => { throw new Error('unknown pose ' + p); })()) : p);

  // pose <-> flat vector
  const CH = ['lean', 'aR0', 'aR1', 'aL0', 'aL1', 'lR0', 'lR1', 'lL0', 'lL1', 'curl', 'x', 'air', 'rot'];
  function toVec(k) {
    const p = k.P;
    return [p.lean, p.armR[0], p.armR[1], p.armL[0], p.armL[1], p.legR[0], p.legR[1], p.legL[0], p.legL[1],
      (p.curl || 0) + (k.curl || 0), k.x, k.air, k.rot];
  }
  function fromVec(v, hands) {
    return { pose: { lean: v[0], armR: [v[1], v[2]], armL: [v[3], v[4]], legR: [v[5], v[6]], legL: [v[7], v[8]], curl: v[9], hands },
      x: v[10], air: Math.max(0, v[11]), rot: v[12] };
  }

  // ---------------------------------------------------------------- track
  function track(keys, opts = {}) {
    keys = keys.slice().sort((a, b) => a.t - b.t);
    const K = [];
    keys.forEach((k, i) => {
      const prev = K[i - 1], q = Object.assign({}, k);
      q.P = poseOf(k.pose);
      for (const f of ['x', 'facing', 'rot']) if (q[f] === undefined) q[f] = prev ? prev[f] : (f === 'facing' ? 1 : 0);
      if (q.air === undefined) q.air = 0;
      q.V = toVec(q);
      K.push(q);
    });
    const n = K.length, D = CH.length;
    // monotone (PCHIP) tangents per channel: smooth, continuous speed, never overshoots a hold
    const T = K.map(() => new Array(D).fill(0));
    for (let c = 0; c < D; c++) {
      for (let i = 1; i < n - 1; i++) {
        const h0 = K[i].t - K[i - 1].t, h1 = K[i + 1].t - K[i].t;
        if (h0 <= 0 || h1 <= 0) continue;
        const d0 = (K[i].V[c] - K[i - 1].V[c]) / h0, d1 = (K[i + 1].V[c] - K[i].V[c]) / h1;
        if (d0 * d1 <= 0) continue;
        const w0 = 2 * h1 + h0, w1 = h1 + 2 * h0;
        T[i][c] = (w0 + w1) / (w0 / d0 + w1 / d1);
      }
    }
    const seed = opts.seed || 1, idleAmt = opts.idle === undefined ? 1 : opts.idle;
    for (const k of K) {
      const W = S.worldJoints({ pose: k.P, x: k.x, air: 0, facing: k.facing, spin: 0 });
      k.feet = { R: W.aR, L: W.aL };
      k.grounded = k.air <= 0.5 && Math.abs(k.rot - Math.round(k.rot / 360) * 360) < 6 && Math.abs(k.P.lean) < 55;
    }

    function raw(t) {
      let i = 0;
      while (i < n - 1 && K[i + 1].t <= t) i++;
      const a = K[i], b = K[Math.min(i + 1, n - 1)];
      if (a === b || t <= a.t) { const r = fromVec(a.V, a.P.hands); r.facing = a.facing; r.a = a; r.b = a; r.w = 0; return r; }
      const h = b.t - a.t, w = clamp((t - a.t) / h, 0, 1), v = new Array(D);
      const e = b.ease || 'flow';
      if (e === 'flow') {
        const w2 = w * w, w3 = w2 * w, h00 = 2 * w3 - 3 * w2 + 1, h10 = w3 - 2 * w2 + w, h01 = -2 * w3 + 3 * w2, h11 = w3 - w2;
        const Ta = T[i], Tb = T[i + 1];
        for (let c = 0; c < D; c++) v[c] = h00 * a.V[c] + h10 * h * Ta[c] + h01 * b.V[c] + h11 * h * Tb[c];
      } else if (e === 'quick') {      // impact: hold the previous pose, snap in during the last frames (not at the start)
        const d = Math.min(h, 0.07), x = clamp((t - (b.t - d)) / d, 0, 1), u = 1 - (1 - x) * (1 - x);
        for (let c = 0; c < D; c++) v[c] = lerp(a.V[c], b.V[c], u);
      } else {
        const u = M.shape(w, b);
        for (let c = 0; c < D; c++) v[c] = lerp(a.V[c], b.V[c], u);
      }
      if (b.arc) v[11] += 4 * b.arc * w * (1 - w);
      const r = fromVec(v, w < 0.5 ? a.P.hands : b.P.hands);
      r.facing = w < 0.5 ? a.facing : b.facing; r.a = a; r.b = b; r.w = w;
      return r;
    }

    return function at(t) {
      const r = raw(t), { a, b, w } = r, pose = r.pose;
      // breathing / sway on holds
      let bob = 0;
      const idle = (b.idle !== undefined ? b.idle : idleAmt) * (r.air > 1 ? 0.3 : 1);
      if (idle > 0) {
        const br = Math.sin(t * 2 * Math.PI / 2.4 + seed);
        pose.lean += (br * 1.4 + noise1(t * 0.8, seed) * 1.8) * idle;
        pose.armR = [pose.armR[0] + noise1(t * 0.9, seed + 3) * 3 * idle, pose.armR[1] + noise1(t * 1.1, seed + 5) * 4 * idle];
        pose.armL = [pose.armL[0] + noise1(t * 0.9, seed + 7) * 3 * idle, pose.armL[1] + noise1(t * 1.1, seed + 9) * 4 * idle];
        bob = (0.5 + 0.5 * br) * 6 * idle;
      }
      const st = { pose, x: r.x, air: r.air, rot: r.rot, facing: r.facing, spin: 0 };
      const both = a !== b && a.grounded && b.grounded && a.facing === b.facing && b.plant !== false && r.air <= 0.5;
      if (b.gait && both) { // natural walk / run: upright body, stride matched to the speed
        const sp = Math.abs(b.x - a.x) / Math.max(0.01, b.t - a.t), back = (b.x - a.x) * a.facing < 0;
        const g = Object.assign({}, M.GAITS[b.gait] || M.GAITS.run), running = b.gait === 'run' || b.gait === 'sprint';
        g.stride = running ? clamp(sp / 3.0, 150, 260) : clamp(sp / 1.8, 70, 130);   // ~3 steps/s running, ~1.8 walking
        if (back) { g.lean = running ? 6 : -2; g.kick = 0; g.lift *= 0.7; }          // backing away while facing the opponent
        const gp = M.gaitPose(g, (r.x - a.x) * a.facing);
        const bl = clamp(Math.min((t - a.t) / 0.12, (b.t - t) / 0.12), 0, 1);
        const L2 = (p, q) => [lerp(p[0], q[0], bl), lerp(p[1], q[1], bl)];
        pose.legR = L2(pose.legR, gp.legR); pose.legL = L2(pose.legL, gp.legL);
        if (back) { pose.armR = L2(pose.armR, POSES.fightIdle.armR); pose.armL = L2(pose.armL, POSES.fightIdle.armL); }
        else { pose.armR = L2(pose.armR, gp.arms.armR); pose.armL = L2(pose.armL, gp.arms.armL); }
        pose.lean = lerp(pose.lean, g.lean, bl);               // replace the stance lean (adding it made the run a hunched crawl)
        pose.curl = lerp(pose.curl || 0, 0, bl);
        st.gait = bl;
        return st;
      }
      if (both) { // planted feet: keep world x, swing the moving foot in an arc, legs by IK
        const W = S.worldJoints(st), hip = W.P, f = a.facing, mv = {};
        for (const s of ['R', 'L']) mv[s] = Math.abs(b.feet[s][0] - a.feet[s][0]);
        const bigR = mv.R >= mv.L, twoMove = Math.min(mv.R, mv.L) >= 30;
        for (const s of ['R', 'L']) {
          const fa = a.feet[s], fb = b.feet[s];
          let fx, fy, lift = 0;
          if (mv[s] < 30) { fx = lerp(fa[0], fb[0], w); fy = lerp(fa[1], fb[1], w); }
          else {
            const first = (s === 'R') === bigR, w0 = twoMove ? (first ? 0 : 0.35) : 0, w1 = twoMove ? (first ? 0.65 : 1) : 1;
            const ws = E.inOut(clamp((w - w0) / (w1 - w0), 0, 1));
            fx = lerp(fa[0], fb[0], ws); fy = lerp(fa[1], fb[1], ws); lift = Math.sin(Math.PI * ws) * Math.min(80, mv[s] * 0.35);
          }
          pose['leg' + s] = M.legIK((fx - hip[0]) * f, fy - lift - (hip[1] - bob));
        }
      } else if (bob && a.grounded && b.grounded && r.air <= 0.5) {
        const W = S.worldJoints(st);
        for (const s of ['R', 'L']) pose['leg' + s] = M.legIK((W['a' + s][0] - W.P[0]) * W.facing, W['a' + s][1] - (W.P[1] - bob));
      }
      return st;
    };
  }

  // ---------------------------------------------------------------- joints with spine curl + whole-body rotation
  /* returns world joints like Stickman.worldJoints, plus W.C (torso control point for the curved spine) */
  function joints(st) {
    const pose = st.pose, up = vec(180 - pose.lean), J = { P: [0, 0] };
    const add = (p, d, l) => [p[0] + d[0] * l, p[1] + d[1] * l];
    const curl = (pose.curl || 0) * Math.PI / 180;
    // spine is an arc: chest direction turns by curl
    const upC = vec(180 - pose.lean - (pose.curl || 0));
    J.C = add(J.P, up, B.TORSO * 0.55);
    J.N = add(J.C, upC, B.TORSO * 0.47); J.S = add(J.C, upC, B.TORSO * 0.41);
    const headDir = vec(180 - pose.lean - (pose.curl || 0) * 1.3);
    J.H = add(J.N, headDir, B.NECK + B.HEAD_R);
    for (const s of ['L', 'R']) {
      const [ua, la] = pose['arm' + s], [ul, ll] = pose['leg' + s];
      const ca = (pose.curl || 0);
      J['e' + s] = add(J.S, vec(ua + ca * 0.5), B.UPPER_ARM); J['h' + s] = add(J['e' + s], vec(la + ca * 0.5), B.FOREARM);
      J['k' + s] = add(J.P, vec(ul), B.THIGH); J['a' + s] = add(J['k' + s], vec(ll), B.SHIN);
      J['t' + s] = [J['a' + s][0] + (s === 'L' ? -1 : 1) * B.FOOT, J['a' + s][1]];
    }
    void curl;
    // ground height from the UNROTATED body (so flips do not bob), then rotate around the torso middle
    let low = -1e9;
    for (const k in J) low = Math.max(low, J[k][1] + (k === 'H' ? B.HEAD_R : B.LIMB_W / 2));
    const rot = (st.rot || 0) * Math.PI / 180;
    if (rot) {
      const c = J.C, cs = Math.cos(rot), sn = Math.sin(rot);
      for (const k in J) { const dx = J[k][0] - c[0], dy = J[k][1] - c[1]; J[k] = [c[0] + dx * cs - dy * sn, c[1] + dx * sn + dy * cs]; }
    }
    const fac = st.facing || 1, W = {};
    let py = -low - (st.air || 0), lowR = -1e9;
    for (const k in J) lowR = Math.max(lowR, py + J[k][1] + (k === 'H' ? B.HEAD_R : B.LIMB_W / 2));
    if (lowR > 0) py -= lowR;                                  // never sink through the floor
    for (const k in J) W[k] = [st.x + J[k][0] * fac, py + J[k][1]];
    W.sx = fac; W.facing = fac;
    return W;
  }

  // ---------------------------------------------------------------- drawing (rubbery limbs)
  /* limb through 3 points as a curve; drag: [dx,dy] pushes the middle back against the motion */
  function limb(ctx, a, m, b, drag, kk) {
    // round the joint without looping past it on sharp bends (k < 1 keeps the curve near the knee/elbow)
    const k = kk === undefined ? 0.42 : kk, cx = m[0] + k * (m[0] - (a[0] + b[0]) / 2) + drag[0], cy = m[1] + k * (m[1] - (a[1] + b[1]) / 2) + drag[1];
    ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(cx, cy, b[0], b[1]);
  }
  function dragOf(W, Wp, k, amt) {
    if (!Wp) return [0, 0];
    const dx = W[k][0] - Wp[k][0], dy = W[k][1] - Wp[k][1], L = Math.hypot(dx, dy);
    if (L < 4) return [0, 0];
    const m = Math.min(1, L / 120) * amt;
    return [-dx / L * m * 38, -dy / L * m * 38];
  }
  function bodyPath(ctx, W, Wp, dk) {
    ctx.beginPath();
    for (const s of ['L', 'R']) {
      limb(ctx, W.S, W['e' + s], W['h' + s], dragOf(W, Wp, 'h' + s, dk ? dk.arm : 1));
      limb(ctx, W.P, W['k' + s], W['a' + s], dragOf(W, Wp, 'a' + s, dk ? dk.leg : 0.7), dk ? dk.k : 0.42);
      ctx.moveTo(W['a' + s][0], W['a' + s][1]); ctx.lineTo(W['t' + s][0], W['t' + s][1]);
    }
  }
  function spinePath(ctx, W) {
    ctx.beginPath(); ctx.moveTo(W.P[0], W.P[1]);
    const cx = 2 * W.C[0] - (W.P[0] + W.N[0]) / 2, cy = 2 * W.C[1] - (W.P[1] + W.N[1]) / 2;
    ctx.quadraticCurveTo(lerp(cx, W.C[0], 0.5), lerp(cy, W.C[1], 0.5), W.N[0], W.N[1]); ctx.lineTo(W.H[0], W.H[1]);
  }
  function fists(ctx, W, pose, grow) {
    for (const s of ['L', 'R']) {
      const h = W['h' + s], e = W['e' + s], dx = h[0] - e[0], dy = h[1] - e[1], L = Math.hypot(dx, dy) || 1;
      ctx.beginPath(); ctx.arc(h[0] + dx / L * 5, h[1] + dy / L * 5, ((pose.hands || {})[s] === 'open' ? 14 : B.FIST_R) + grow, 0, TAU); ctx.fill();
    }
  }
  function silhouette(ctx, W, Wp, pose, color, grow = 0, dk) {
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    bodyPath(ctx, W, Wp, dk); ctx.lineWidth = B.LIMB_W + grow * 2; ctx.stroke();
    spinePath(ctx, W); ctx.lineWidth = B.TORSO_W + grow * 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(W.H[0], W.H[1], B.HEAD_R + grow, 0, TAU); ctx.fill();
    fists(ctx, W, pose, grow);
  }
  function eyes(ctx, W, color, core, zoom, glow, rot) {
    const hx = W.H[0], hy = W.H[1], f = W.sx;
    ctx.save(); ctx.translate(hx, hy); ctx.rotate((rot || 0) * Math.PI / 180 * f); ctx.translate(12 * f, 2);
    ctx.fillStyle = core; ctx.shadowColor = color; ctx.shadowBlur = 26 * zoom * (glow || 1);
    for (const sg of [-1, 1]) {
      const ex = sg * 21, k = sg;
      ctx.beginPath(); ctx.moveTo(ex + k * 14, -9); ctx.lineTo(ex - k * 11, -1); ctx.lineTo(ex - k * 10, 5); ctx.lineTo(ex + k * 12, 4);
      ctx.closePath(); ctx.fill(); ctx.fill();
    }
    ctx.restore();
  }
  /* draw a fighter. trk: the track function (needed for drag + motion blur). opt: {zoom, aura, eyeGlow, blur, noEyes, flash} */
  function draw(ctx, ch, trk, t, opt = {}) {
    const st = trk(t), W = joints(st), Wp = joints(trk(t - 1 / 30)), c = ch.color, zoom = opt.zoom || 1;
    const aura = opt.aura === undefined ? 1 : opt.aura;
    const g = st.gait || 0, dk = { arm: 1 - 0.6 * g, leg: 0.7 * (1 - g), k: 0.42 - 0.3 * g };  // walking/running: firm legs
    // whole-body motion blur when the body travels fast
    const speed = Math.hypot(W.C[0] - Wp.C[0], W.C[1] - Wp.C[1]) * 30;
    if (opt.blur !== false && speed > 700) {
      const nB = 6, k = clamp((speed - 700) / 1500, 0, 1);
      for (let i = nB; i >= 1; i--) {
        const s2 = trk(t - i * 0.012 * (1 + k)), Wb = joints(s2);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        silhouette(ctx, Wb, null, s2.pose, rgba(c, 0.10 * (1 - i / (nB + 1)) * (0.5 + k)), 4); ctx.restore();
        silhouette(ctx, Wb, null, s2.pose, `rgba(0,0,0,${0.22 * (1 - i / (nB + 1))})`, 0);
      }
    }
    if (aura > 0) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.shadowColor = rgba(c, Math.min(1, 0.9 * aura)); ctx.shadowBlur = 55 * zoom * (0.6 + 0.4 * aura);
      silhouette(ctx, W, Wp, st.pose, rgba(c, Math.min(1, 0.55 * aura)), 6, dk);
      ctx.shadowBlur = 18 * zoom; silhouette(ctx, W, Wp, st.pose, rgba(c, Math.min(1, 0.8 * aura)), 3, dk);
      ctx.restore();
    }
    silhouette(ctx, W, Wp, st.pose, opt.flash ? rgba(mixc([0, 0, 0], [255, 255, 255], opt.flash), 1) : '#000', 0, dk);
    if (!opt.noEyes) eyes(ctx, W, c, ch.eye || rgba(mixc(c, [255, 255, 255], 0.6), 1), zoom, opt.eyeGlow || 1, st.rot);
    return W;
  }

  G.StickRig = { track, joints, draw, silhouette, eyes, MORE_POSES: MORE };
})(typeof window !== 'undefined' ? window : globalThis);
