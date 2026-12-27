// Scene 4 (p4): the worst substitute anyone has seen, and where the ball goes every time.
import * as W from './world.js'; import { LEN } from './vo_cues.js';
const { V, PI, ramp, mix, E } = W, C = W.cut(1.62, 3.02, 5.72, 7.42, 9.0, 9.92, 11.4, 13.02);
// shot 3: he trips on the ball at (0, 20); shot 4: he misses it at (-6, -20); shots 7 and 8 show both again from above
const T1 = 4.55, L1 = 5.12, W2 = 6.78;
const mates = { a: [15, 6], b: [-24, -34] };
const roll1 = (u) => V(mix(0.4, mates.a[0], E.io(u)), 0.8, mix(18.6, mates.a[1], E.out(u))), roll2 = (u) => V(mix(-6, mates.b[0], E.out(u)), 0.8, mix(-21.4, mates.b[1], E.out(u)));
const POST = W.path([[12.9, [-14, 0.8, -84]], [13.5, [-14, 0.8, -84]], [13.98, [-13.45, 6.2, -119.2], { h: 0.8 }], [15.4, [-46, 1.0, -84], { h: 9 }]]);
const CAM = [
  [[0, { p: [70.4, 5.4, 11.5], l: [84, 4.3, 22.7], f: 52 }], [1.7, { p: [71.6, 5.0, 12.2], l: [84.2, 4.1, 22.6], f: 50 }]],
  [[1.6, { p: [59, 3.4, 26], l: [74, 4.2, 20], f: 46 }], [3.05, { p: [38, 3.0, 23], l: [56, 4.0, 20], f: 46 }]],
  [[3.0, { p: [15.5, 3.6, 29], l: [0.8, 3.2, 34], f: 48 }], [4.45, { p: [15, 3.0, 15], l: [0.2, 2.9, 20.4], f: 48 }], [5.15, { p: [14, 2.6, 5.6], l: [0, 2.0, 10.4], f: 46 }, E.lin], [5.8, { p: [13, 2.4, 4.6], l: [0.2, 1.5, 9.4], f: 44 }, E.out]],
  [[5.7, { p: [4.6, 3.6, -33], l: [-5.6, 3.6, -20], f: 44 }], [6.7, { p: [3.4, 3.2, -32], l: [-5.8, 3.4, -20], f: 42 }], [7.5, { p: [3.0, 2.8, -31.4], l: [-6, 2.6, -20], f: 42 }]],
  [[7.4, { p: [55, 3.4, 26], l: [92, 8.4, 14], f: 46 }], [9.05, { p: [57, 3.4, 23], l: [92, 8.2, 14.5], f: 42 }]],
  [[8.95, { p: [2.9, 1.7, -2.2], l: [0, 1.1, 6.4], f: 38 }], [9.95, { p: [2.2, 1.6, -1.2], l: [0, 1.3, 6.4], f: 35 }]],
  [[9.9, { p: [10, 36, 32], l: [8.4, 0, 10], f: 53 }], [11.45, { p: [10, 33, 28], l: [9.2, 0, 9], f: 50 }]],
  [[11.4, { p: [6, 34, -4], l: [-14, 0, -27], f: 44 }], [13.05, { p: [1, 30, -8], l: [-15.5, 0, -28], f: 42 }]],
  [[13.0, { p: [-20, 6.4, -64], l: [-12.6, 4.4, -98], f: 46 }], [13.55, { p: [-19.5, 5.8, -68], l: [-12.8, 5, -112], f: 46 }], [14.0, { p: [-22.5, 4.6, -97], l: [-13.2, 6.0, -119], f: 46 }], [15.2, { p: [-24.5, 4.8, -99.5], l: [-13.4, 6.4, -119], f: 48 }, E.out]],
];
const FALL = (t, t0, t1) => W.clamp01((t - t0) / (t1 - t0));
export default { duration: LEN.s4, mood: 'day', bloom: 0.3,
  setup(ctx) { const dur = LEN.s4, sc = ctx.scene, at = (t) => (t < 5.7 ? [0, 12] : t < 9 ? [-6, -20] : t < 11.4 ? [8, 10] : t < 13 ? [-15, -26] : [-14, -90]), M = W.createMatch(ctx, { dur, ballAt: at, kdir: [-44, 76, 30], follow: 0.12 }), D = W.dugout(sc, { x: 86, z: 20 }), coach = W.makePerson(W.COACH); sc.add(coach.root);
    const run = W.runner([[1.0, 82, 20], [1.6, 77, 20], [2.4, 66, 20], [3.2, 52, 20]]), dr = W.runner([[2.6, 3, 40], [3.2, 1.8, 33], [3.9, 0.7, 26], [4.5, 0.2, 20.6], [5.12, 0, 13.2], [5.6, 0, 11.6], [16, 0, 11.4]]), dust = W.dustRing(sc, { color: 0x9fd078, reach: 6, size: 0.6 }), dust2 = W.dustRing(sc, { color: 0x9fd078, reach: 5, size: 0.55, seed: 8 }), sp = W.sparkBurst(sc, { count: 70, color: 0xfff0b0, speed: 26, size: 0.5, intensity: 2, life: 0.7 });
    const line = W.threads2(sc, 60), ring = [0, 1].map(() => W.T.glowSprite(sc, { color: 0xffe08a, size: 1, intensity: 0.8 })), paper = W.paperBalls(sc, [[8.2, -92, 9, 20], [8.5, -94, 9, 8]], { from: [-14, 10, 9] }); return { M, D, coach, run, dr, dust, dust2, sp, line, ring, paper }; },
  update(t, { camera }, { M, coach, run, dr, dust, dust2, sp, line, ring }) {
    const i = C(t), boo = i === 4;
    M.update(t, { look: 'day', crowd: { cheer: boo ? 0.5 : i === 8 && t > 14 ? 1.1 : 0.5, speed: boo ? 9 : 6, arms: boo ? 1 : i === 8 ? 0.9 : 0.4 }, score: [2, 2, '86:30', 0] });
    // coach
    const pt = ramp(t, 1.05, 1.35), cw = t < 1.0; coach.root.visible = i < 2; W.stand(coach, 81.6, 26.0, cw ? 2.4 + 0.5 * Math.sin(t * 3.0) : 2.6, W.addPose(W.addPose(W.POSES.relaxed, W.idle(t)), cw ? { shoulderR: [-2.5, 0, -0.35], elbowR: [-1.9, 0, 0.15 * Math.sin(t * 20)], head: [0.12, 0, 0.1] } : { shoulderR: [-1.5 * pt, 0, 0.1], elbowR: [-0.06, 0, 0], torso: [0.08, 0, 0] }), cw ? 'puzzled' : 'neutral');
    // Ohm
    const ball0 = V(0.4, 0.8, 18.4); let bf = () => ball0, tr = 0;
    if (i === 0) M.ohm(t, 85.55, 20, -PI / 2 + 0.25, W.addPose(W.addPose(W.BENCH, W.idle(t, 1.2)), { shoulderL: [-0.7, -0.15, 0.05], shoulderR: [-0.7, 0.15, -0.05], elbowL: [-0.6, 0, 0], elbowR: [-0.6, 0, 0], head: [0.25 - 0.35 * pt, -0.35 * pt, 0] }), t > 1.1 ? 'surprised' : 'sad');
    else if (i === 1) { const r = run(t); M.ohm(t, r.x, r.z, r.ry, W.moving(r, t), 'neutral'); }
    else if (i === 2 || i === 5 || i === 6) {
      const tt = i === 2 ? t : i === 5 ? 9 : mix(4.2, 6.2, FALL(t, 9.92, 10.9)), r = dr(tt), f = FALL(tt, T1, L1), dn = tt >= L1; let pose = W.moving(r, tt), y = 0, rx = 0; if (tt > T1) { pose = W.blendPose(pose, W.FLAIL(tt), Math.min(1, f * 4)); rx = mix(0, 1.52, W.smooth(f)); y = 1.5 * Math.sin(f * PI) + 0.62 * W.smooth(f); } if (dn) { pose = W.blendPose(W.FLAIL(L1), W.FLAT, FALL(tt, L1, L1 + 0.2)); rx = PI / 2; y = 0.62 + 0.5 * Math.exp(-(tt - L1) * 9) * Math.abs(Math.sin((tt - L1) * 16)); }
      if (i === 5) { const pk = ramp(t, 9.25, 9.5); pose = W.addPose(W.FLAT, { head: [-0.95 - 0.1 * pk, -0.5 - 0.28 * (1 - pk) + 0.1 * pk, 0.05 * Math.sin(t * 3)], shoulderL: [0, 0, 0.1 * Math.sin(t * 3)] }); }
      M.ohm(t, r.x, r.z, PI, pose, i === 5 ? (t < 9.4 ? 'sad' : 'thinking') : tt < T1 ? 'neutral' : 'scared', { y, rx, blink: i !== 5, shadow: 3.4 }); dust.set(tt - L1, V(0, 0.2, 10.4), 1);
      const u0 = (q) => (q < 4.42 ? (() => { const a = dr(q); return V(a.x + 0.35, 0.8, a.z - 1.9 - 0.7 * Math.abs(Math.sin(q * 7))); })() : roll1(W.clamp01((q - 4.5) / 1.35))); bf = (q) => u0(i === 2 ? q : i === 5 ? 9 : mix(4.2, 6.2, (q - 9.92) / 0.98)); tr = i === 6 ? 0.25 : 0; }
    else if (i === 3 || i === 7) {
      const tt = i === 3 ? t : mix(6.3, 8.2, FALL(t, 11.42, 12.5)), k = FALL(tt, 6.1, 7.05), f = FALL(tt, W2 + 0.03, 7.18); let pose = k < 1 ? W.KICK(Math.min(0.78, k)) : W.KICK(0.78), y = 0, rx = 0, ry = PI; if (tt < 6.1) pose = W.addPose(W.POSES.alert, W.idle(t)); if (f > 0) { rx = -0.9 * W.smooth(f); y = 1.6 * Math.sin(Math.min(1, f) * PI); pose = W.blendPose(pose, { ...W.POSES.sitGround, shoulderL: [-1.2, 0, 1.2], shoulderR: [-1.2, 0, -1.2] }, W.smooth(f * 1.2)); rx *= 1 - ramp(tt, 7.05, 7.2); }
      M.ohm(t, -6 - 0.3, mix(-17.0, -18.6, W.smooth(k)) + 0.4 * f, ry, pose, tt < W2 ? 'determined' : 'scared', { y, rx }); dust2.set(tt - 7.18, V(-6, 0.2, -18), 1); const g = (q) => { const b = q > 7.02 ? roll2(W.clamp01((q - 7.02) / 1.1)) : V(-6, 0.8, -21.4 + 0.0); return b; }; bf = (q) => g(i === 3 ? q : mix(6.3, 8.2, (q - 11.42) / 1.08)); tr = i === 7 ? 0.25 : 0; }
    else M.ohm(t, 0, 10, PI, W.POSES.sad, 'sad');
    if (i === 8) { bf = POST; tr = t > 13.5 && t < 14 ? 0.7 : 0.1; }
    M.B.set(t, bf, { trail: tr, colors: i === 8 ? [0xffffff, 0x9fd0ff] : [0xfff0b0, 0xffc040], width: 0.9, show: i > 1 && i !== 4 });
    M.keep(0, 114, PI, W.READY(t)); M.star(-10, i > 6 ? -52 : 40, i > 6 ? 0 : PI, W.addPose(W.LAUGH(t), {}), 'laugh');
    // the two team-mates who get the ball; everyone else plays on or laughs
    const g1 = i === 6 ? ramp(t, 10.55, 10.75) : 0, g2 = i === 7 ? ramp(t, 12.35, 12.55) : 0;
    M.teams(t, (k, j, r) => { if (i === 4) { const L = { a4: [69, 21.6, -1.25], a5: [71.4, 16.2, -1.7], h5: [75.5, 23.4, -1.3] }[k + j]; if (L) return { x: L[0], z: L[1], ry: L[2], pose: W.LAUGH(t, j * 1.9), ex: 'laugh' }; return Math.abs(r.x) > 40 ? { hide: true } : null; } if (i === 0 || i === 1) return Math.abs(r.x) > 40 && Math.abs(r.z - 20) < 24 ? { hide: true } : null; if (k === 'h' && j === 0 && (i === 6 || i === 2)) return { x: mates.a[0] + 1.6, z: mates.a[1] - 1.4, ry: -0.85, pose: W.addPose(g1 ? W.blendPose(W.POSES.alert, { ...W.POSES.alert, hipR: [-0.6, 0, 0] }, g1 * (1 - ramp(t, 10.8, 11.1))) : W.POSES.alert, W.idle(t)), ex: g1 > 0.5 ? 'wow' : 'neutral' };
      if (k === 'h' && j === 1 && (i === 7 || i === 3)) return { x: mates.b[0] - 1.7, z: mates.b[1] - 1.2, ry: 0.95, pose: W.addPose(g2 ? W.blendPose(W.POSES.alert, { ...W.POSES.alert, hipR: [-0.6, 0, 0] }, g2 * (1 - ramp(t, 12.6, 12.9))) : W.POSES.alert, W.idle(t)), ex: g2 > 0.5 ? 'wow' : 'neutral' };
      if (i === 8 && k === 'h' && j === 1) { const u = (t - 13.22) / 0.55; return { x: -14.8, z: mix(-79, -81.6, W.clamp01((t - 13) / 0.45)), ry: PI, pose: t > 14.05 ? { ...W.POSES.sad, shoulderL: [-2.6, 0, 0.6], shoulderR: [-2.6, 0, -0.6], elbowL: [-1.7, 0, 0], elbowR: [-1.7, 0, 0] } : u > 0 && u < 1 ? W.KICK(u) : W.moving({ v: 14, d: t * 14 }, t), ex: t > 14 ? 'wow' : 'neutral' }; }
      if (i === 8) { if (k === 'a' && r.z > -112 && r.z < -76 && r.x < 4) return { x: r.x + 14 }; if (k === 'h' && j < 9 && r.z < -60) return { x: r.x + 10 }; return null; }
      if ((i === 2 || i === 3) && Math.abs(r.x - (i === 2 ? 5 : -3)) < 8 && r.z > (i === 2 ? 4 : -36) && r.z < (i === 2 ? 44 : -8)) return { hide: true };
      if (k === 'a' && t > 5) return { pose: W.addPose(W.LAUGH(t, j), {}), ex: 'laugh' }; return null; });
    if (i === 8) { const u = W.clamp01((t - 13.6) / 0.45), dv = W.E.out(u); W.stand(M.G, mix(2, -8.6, dv), -117.6, 0, u > 0 ? W.DIVE : W.READY(t), 'wow', { y: 3.4 * Math.sin(Math.min(1, u) * PI * 0.62) - (t > 14.05 ? Math.min(2.6, (t - 14.05) * 7) : 0) + (u > 0 ? 0.6 : 0), rz: 1.35 * dv }); M.gkOwn = true; const kk = W.kick(t, 13.98, 1, 4); M.st.goals[1].group.position.x = 0.35 * kk * Math.sin(t * 55); } sp.set(t - 13.98, V(-13.3, 6.2, -119));
    // glowing path from each mistake to a team-mate's foot
    const lp = i === 6 ? [(u) => roll1(u), ramp(t, 10.05, 10.75)] : i === 7 ? [(u) => roll2(u), ramp(t, 11.85, 12.5)] : null; line.set(lp ? lp[0] : null, lp ? lp[1] : 0, t); const at = [i === 6 ? g1 : 0, i === 7 ? g2 : 0]; ring.forEach((r, j) => { const m = j ? mates.b : mates.a; r.visible = at[j] > 0.01; r.position.set(m[0], 1, m[1]); r.scale.setScalar(9 * at[j] * (0.85 + 0.15 * Math.sin(t * 12)) + 0.01); });
    const sh = W.kick(t, L1, i === 2 ? 0.4 : 0, 7) + W.kick(t, 7.18, i === 3 ? 0.3 : 0, 7) + W.kick(t, 13.98, 0.5, 6) + (boo ? 0.06 : 0); W.shot(camera, CAM, i, t, { shake: sh });
    M.clear(camera, [[V(85.5, 4, 20), V(82.6, 4, 26.6)], [V(60, 3, 20), V(74, 3, 20)], [V(0, 3, 18), V(0, 2, 9)], [V(-6, 3, -19)], [], [V(0, 1.6, 6.4)], [], [], [V(-13.4, 6, -119), V(-14, 3, -86)]][i], 3.6, i === 8 ? [M.H[1], M.G] : [M.G]);
    const F = [[84, 22, 26], [66, 20, 26], [2, 20, 26], [-6, -20, 24], [72, 19, 26], [0, 11, 16], [8, 12, 34], [-15, -26, 34], [-14, -100, 44]][i]; M.L.focus(...F); M.post.dof(camera.position.distanceTo(V(F[0], 3, F[1])), [0.5, 0.4, 0.35, 0.35, 0, 0.8, 0, 0, 0][i], 9, 0.14); } };
