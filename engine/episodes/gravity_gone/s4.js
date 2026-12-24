// Scene 4 (36.7 - 50.2): a girl is slipping off the lamp post. Ohm runs over floating cars, leaps, and catches her. And his pocket starts to glow.
import * as THREE from 'three';
import { createStreet, ohmActor, rig, num, pick, ramp, dist, E, V, PI, wob, HOP, kick, steps, reach, mix, smooth } from './world.js';
import * as F from '../../lib/floatworld.js';
import * as T from '../../lib/toonworld.js';
import { girlWithKite, pocketHeart } from './props.js';
import { sparkBurst, dustRing } from './fx.js';
const T0 = 36.7, HIT = 42.85, LAND = 43.92, LAMP = V(11.85, 14.32, 18.95), clamp = (x) => Math.max(0, Math.min(1, x));
const CA = [3.4, 0.7, 11.2, 0.62], CB = [7.6, 1.7, 15.0, 0.95];            // the two cars he uses as stairs: x, height, z, turn
export default { duration: 13.5, mood: 'day', setup(ctx) {
    const { scene } = ctx, W = createStreet(ctx, { storm: false }), O = ohmActor(ctx, W), G = girlWithKite(scene), H = pocketHeart(O.joints, scene);
    return { W, O, G, H, spark: sparkBurst(scene, { count: 46, color: 0xffe08a, size: 0.32, speed: 15, life: 0.7, gravity: 5, intensity: 3 }), dust: dustRing(scene, { count: 40, size: 0.5, reach: 6.5 }), pat: dustRing(scene, { count: 16, size: 0.24, reach: 2.4 }) };
  },
  update(t, { camera, actions: A, stage }, { W, O, G, H, spark, dust, pat }) {
    const g = T0 + t, P = W.post, cut = pick([[0, 'a'], [38.35, 'b'], [39.5, 'c'], [40.22, 'd'], [41.66, 'e'], [42.5, 'f'], [43.27, 'g'], [44.42, 'h'], [46.98, 'i'], [48.72, 'j']], g), idl = A.idle(g, 1), J = O.joints;
    const up = 0.55 + (g - 36.7) * 0.03, act = cut === 'd' || cut === 'e'; W.L.focus(cut === 'a' || cut === 'd' ? 4 : 8, cut === 'a' || cut === 'd' ? 6 : 16, cut === 'a' || cut === 'd' ? 50 : 30, { dir: cut === 'i' || cut === 'j' ? [-13, 17, 24] : [-9, 26, 22] });
    // ---- his way up: hood, roof, leap ----
    const p0 = V(1.6, 0, 3.6), pA = V(CA[0] - 0.5, 4.1, CA[2] - 2.2), pB = V(CB[0], CB[1] + 5.4, CB[2]), dipA = g > 40.86 ? 0.5 * Math.exp(-(g - 40.86) * 5) * Math.sin((g - 40.86) * 13) + 0.5 * ramp(g, 40.86, 41.2) : 0, dipB = g > 41.32 ? 0.4 * Math.exp(-(g - 41.32) * 4) * Math.sin((g - 41.32) * 11) : 0, push = g > 41.94 ? 1.6 * smooth((g - 41.94) / 0.9) : 0;
    W.update(g, { up, twist: 1.2, carFn: (c, i) => (act && i === 0 ? { p: V(CA[0], CA[1] - dipA, CA[2]), r: [0.05 + dipA * 0.1, CA[3] + PI, 0.03] } : act && i === 1 ? { p: V(CB[0], CB[1] - dipB - push, CB[2]), r: [0.03 - push * 0.08, CB[3] - PI, 0.02] } : i < 2 ? { p: V(c.x - (i ? 0 : 3), c.h * 0.75 + 4 + wob(g, 0.12, i) * 0.6, c.z - 14), r: c.a } : null),
      itemFn: (o) => (Math.abs(o.x) < 15 && o.z > 1 && o.z < 36 && o.x > -8 ? [0, -90, 0, 0, 0, 0, 0.01] : null), personFn: (q) => (q.p.x > 10 && q.p.z > 20 ? false : null), bench: [25, 24, -14, 0.4, -1.2, 0.3] });

    // ---- the girl ----
    const slip = num([[38.55, 0], [38.75, 0.3, E.out], [39.1, 0.34], [39.25, 0.62, E.out], [41.75, 0.7], [41.95, 1, E.in2]], g), loose = Math.max(0, g - 41.9), gy = 16.25 + 0.1 * wob(g, 0.5) + slip * 0.42 + (loose ? 0.45 * loose + 1.3 * loose * loose : 0);
    let gp = V(13.05 + 0.14 * wob(g, 0.31) - 0.2 * ramp(g, 41.9, 42.5), gy, 18.7), grx = PI + 0.12 * wob(g, 0.42), gry = PI - 0.45, grz = 0.14 * wob(g, 0.35, 1), ex = 'sad', gpose = { ...F.floatPose(g * 1.5, 0.2, 'flail') }, clasp = null, kp = V(14.6 + 0.8 * wob(g, 0.2), gp.y + 6.4 + 0.3 * wob(g, 0.4), 16.5), kr = [0.15, 0.3 + 0.2 * wob(g, 0.17), -0.12 + 0.1 * wob(g, 0.3)], ky = 0;
    const HAND = V(11.78, 16.62, 18.15);                                   // where the two hands meet
    if (cut === 'e' || cut === 'f') { const k = clamp(loose / 0.95); gp.set(12.85 - 0.25 * k, gy, 18.6); if (g > HIT) gp.y = 18.2 + 0.05 * Math.sin((g - HIT) * 40) * Math.exp(-(g - HIT) * 9) - 0.12 * ramp(g, HIT, HIT + 0.1); ex = g > HIT ? 'wow' : 'sad'; }
    const fall = clamp((g - 43.27) / (LAND - 43.27)), fy = 1 - fall * fall;
    if (cut === 'g') { const k = smooth(clamp((g - 43.27) / 0.55)); gp.set(mix(12.6, 11.1, k), mix(1.86, 18.1, fy) + (g > LAND ? 0 : 0), 18.3); grx = PI * (1 - k); gry = PI * (1 - k) - 0.3 * k; if (g > LAND) { gp.y = 1.86; } ex = g > LAND + 0.15 ? 'laugh' : 'wow'; gpose = A.blendPose(gpose, { shoulderL: [-0.5, 0, 1.6], shoulderR: [-0.4, 0, -0.9], kneeL: [0.4 * (g < LAND ? 1 : 0.3), 0, 0], kneeR: [0.5 * (g < LAND ? 1 : 0.2), 0, 0], hipL: [-0.3 * (g < LAND ? 1 : 0.2), 0, 0], hipR: [-0.35 * (g < LAND ? 1 : 0.2), 0, 0] }, k); }
    let gl = 0; const onGround = cut === 'h' || cut === 'i' || cut === 'j';
    if (onGround) {                                                        // let go: up she goes. Hold: down she comes
      gl = num([[44.52, 0], [45.25, 1.75, E.in2], [45.5, 1.95, E.out], [46.02, 0, E.in2], [46.38, 0], [46.66, 0.55, E.in2], [46.82, 0, E.in2]], g); const k = clamp(gl / 0.7); gp.set(11.05, 1.86 + gl, 18.1); grx = -0.12 * k; gry = -0.28; grz = 0.13 * wob(g, 0.8) * k; gpose = A.addPose(A.blendPose({ shoulderL: [-0.5, 0, 0.6], elbowL: [-1.0, 0, 0], head: [-0.12, -0.3, 0] }, { ...F.floatPose(g * 1.8, 0.1, 'flail'), head: [0.1, -0.2, 0] }, k), idl); ex = gl > 0.15 ? 'wow' : cut === 'h' && g < 45 ? 'laugh' : cut === 'j' ? 'wow' : 'puzzled'; if (cut === 'i') gpose.head = [-0.2, -0.75, 0];
    }
    if (onGround && gl < 0.02) G.stand(g, gp.x, gp.z, gry, gpose, ex); else G.hover(gp, grx, gry, grz, gpose, ex); W.cs.set(W.extraShadow, gp.x, gp.z, 2.3, Math.max(0, gp.y - 1.86));
    if (g < 41.93) { G.reach('L', LAMP.clone().add(V(0.05 - slip * 0.12, 0.05 + slip * 0.4, 0.02 + 0.02 * Math.sin(g * 40) * slip)), { pole: [1, 0.3, 0.3] }); G.reach('R', gp.clone().add(V(1.25, 0.3, 0.6)), { pole: [-1, 0, 0.4], k: 0.8 }); }

    // ---- Ohm ----
    let o = V(3, 0, 5), ry = 0.62, rx = 0, rz = 0, y = 0, oe = 'determined', pose = A.POSES.alert, ground = true;
    if (cut === 'a' || cut === 'b') { O.ohm.root.visible = false; } else O.ohm.root.visible = true;
    if (cut === 'c') { const d = (g - 39.5) * 9.5; o = V(-2.2 + d * 0.62, 0, -3.0 + d * 0.78); ry = 0.66; pose = A.addPose(steps(d, { run: true }), { head: [-0.28, 0, 0] }); oe = g < 39.75 ? 'surprised' : 'determined'; }
    if (cut === 'd' || cut === 'e') {
      const seg = (a, b, t0, t1, h) => { const u = clamp((g - t0) / (t1 - t0)); const q = a.clone().lerp(b, u); q.y += 4 * h * u * (1 - u); return q; }, dir = Math.atan2(HAND.x - pB.x, HAND.z - pB.z);
      const jump = { shoulderL: [-2.2, 0, 0.5], shoulderR: [-1.2, 0, -0.7], elbowL: [-0.7, 0, 0], elbowR: [-0.9, 0, 0], hipL: [-1.15, 0, 0], kneeL: [1.5, 0, 0], hipR: [0.5, 0, 0], kneeR: [0.6, 0, 0], torso: [0.14, 0, 0], head: [-0.35, 0, 0] }, jump2 = { ...jump, hipR: [-1.15, 0, 0], kneeR: [1.5, 0, 0], hipL: [0.5, 0, 0], kneeL: [0.6, 0, 0], shoulderR: [-2.2, 0, -0.5], shoulderL: [-1.2, 0, 0.7] }, sq = (k) => A.blendPose(A.POSES.alert, { ...A.POSES.crouch, head: [-0.7, 0, 0], shoulderL: [0.7, 0, 0.3], shoulderR: [0.7, 0, -0.3] }, k);
      if (g < 40.52) { const u = (g - 40.22) / 0.3; o = p0.clone().lerp(V(2.3, 0, 5.6), u); pose = A.addPose(steps(2.2 * u + 7, { run: true }), { head: [-0.35, 0, 0] }); ry = 0.5; }
      else if (g < 40.86) { o = seg(V(2.3, 0, 5.6), pA, 40.52, 40.86, 1.6); pose = jump; ry = 0.45; }
      else if (g < 40.98) { o = pA.clone(); o.y -= dipA; pose = sq(0.75 * Math.sin((g - 40.86) / 0.12 * PI)); ry = 0.75; }
      else if (g < 41.32) { o = seg(pA, pB, 40.98, 41.32, 1.8); pose = jump2; ry = 0.85; }
      else if (g < 41.96) { o = pB.clone(); o.y -= dipB; const k = num([[41.32, 0], [41.4, 0.7, E.out], [41.55, 0.35], [41.86, 0.95], [41.96, 0.2, E.in2]], g); pose = sq(k); ry = dir; }
      ground = g < 40.52;
      if (g >= 41.96) { const u = clamp((g - 41.96) / (HIT - 41.96)); o = pB.clone().lerp(V(10.2, 10.35, 17.9), u); o.y = mix(pB.y, 10.35, 1 - Math.pow(1 - u, 2.1)); ry = mix(dir, 0.35, u); rx = 0.16 * (1 - u); pose = A.blendPose(sq(0.2), { shoulderL: [-2.9, 0, 0.1], elbowL: [-0.1, 0, 0], shoulderR: [0.5, 0, -0.9], elbowR: [-0.6, 0, 0], hipR: [-0.9, 0, -0.05], kneeR: [1.3, 0, 0], hipL: [0.45, 0, 0.05], kneeL: [0.5, 0, 0], head: [-0.5, 0.2, 0], torso: [-0.12, 0, 0] }, ramp(u, 0, 0.35)); }
    }
    const swing = 0.12 * Math.sin((g - HIT) * 9) * Math.exp(-(g - HIT) * 4);
    if (cut === 'f') { const u = clamp((g - 41.96) / (HIT - 41.96)); o = pB.clone().lerp(V(10.2, 10.35, 17.9), u); o.y = mix(pB.y, 10.35, 1 - Math.pow(1 - u, 2.1)) - 0.2 * ramp(g, HIT, HIT + 0.12); ry = 0.35; rz = g > HIT ? swing : 0; pose = { shoulderL: [-2.9, 0, 0.1], elbowL: [-0.1, 0, 0], shoulderR: [0.2, 0, -1.0], elbowR: [-0.7, 0, 0], hipR: [-0.7, 0, -0.05], kneeR: [1.1, 0, 0], hipL: [0.35, 0, 0.05], kneeL: [0.5, 0, 0], head: [-0.42, 0.42, 0], torso: [-0.12, 0, 0] }; oe = g > HIT + 0.12 ? 'happy' : 'determined'; ground = false; }
    if (cut === 'g') { const s = g > LAND ? Math.exp(-(g - LAND) * 5) : 0; o = V(mix(10.2, 8.45, smooth(fall)), 10.1 * fy, 18.0); ry = 0.3; pose = A.blendPose({ shoulderL: [-1.9, 0, 0.7], elbowL: [-0.2, 0, 0], shoulderR: [-0.3, 0, -1.5], elbowR: [-0.5, 0, 0], hipL: [-0.6, 0, 0.12], hipR: [-0.3, 0, -0.12], kneeL: [0.9, 0, 0], kneeR: [0.8, 0, 0], head: [0.2, 0, 0] }, A.addPose(A.blendPose(A.POSES.relaxed, A.POSES.crouch, Math.min(1, s * 1.1)), idl), g > LAND ? 1 : 0); oe = g > LAND ? (g > LAND + 0.22 ? 'happy' : 'surprised') : 'surprised'; ground = g > LAND; }
    if (onGround) { o = V(8.4, 0, 18); ry = 0.12; const lookG = num([[44.45, 0.35], [44.8, 0.5], [45.4, 0.55], [46.1, 0.6], [46.95, 0.55]], g); pose = A.addPose({ ...A.POSES.relaxed, head: [-0.06 - 0.12 * clamp(gl), lookG, 0] }, idl); oe = g < 44.75 ? 'happy' : gl > 0.1 && g < 45.45 ? 'surprised' : 'thinking'; }
    if (cut === 'i') { const k = ramp(g, 47.55, 47.9), d = ramp(g, 48.25, 48.6); pose = A.addPose({ ...A.POSES.relaxed, shoulderR: [-1.15 * (1 - k), 0.35 * (1 - k), -0.1], elbowR: [-1.7 * (1 - k), 0, 0], head: [0.1 * (1 - k) + 0.42 * d, mix(0.3, -0.05, k) - 0.3 * d, 0.07 * (1 - k)] }, idl); oe = g < 48.3 ? 'thinking' : 'surprised'; }
    if (cut === 'j') { const k = ramp(g, 48.85, 49.1); pose = A.addPose({ ...A.POSES.relaxed, shoulderR: [-0.35 * k, 0, -0.1 - 1.15 * k], elbowR: [-0.7 * k, 0, 0], head: [0.42, -0.55, 0], torso: [0.08, -0.08, -0.05 * k] }, idl); oe = 'surprised'; }
    O.ohm.root.rotation.order = 'YXZ'; O.place(g, o.x, o.z, ry, pose, oe, { y: o.y, rx, rz, blink: cut !== 'f' }); if (!ground) W.cs.set(0, 0, -999, 0.01); if (!O.ohm.root.visible) W.cs.set(0, 0, -999, 0.01);

    // ---- hands ----
    if (cut === 'e' && g > 41.93) { const k = ramp(g, 41.95, 42.3); G.reach('L', V(mix(12.0, 11.9, k), gp.y - 1.7, 18.4), { pole: [1, 0, 0.5] }); G.reach('R', gp.clone().add(V(1.25, 0.3, 0.6)), { pole: [-1, 0, 0.4], k: 0.8 }); }
    if (cut === 'f') { const k = clamp((g - 42.5) / (HIT - 42.5)), c = g > HIT ? HAND.clone().add(V(0, -0.2 * ramp(g, HIT, HIT + 0.12), 0)) : null; G.reach('L', (c || HAND.clone().add(V(0.15 * (1 - k), 0.7 * (1 - k), 0))).clone().add(V(0.05, 0.16, 0)), { pole: [1, 0.2, 0.4] }); G.reach('R', gp.clone().add(V(1.25, 0.3, 0.6)), { pole: [-1, 0, 0.4], k: 0.8 }); reach(J, 'L', (c || HAND.clone().add(V(-0.1 * (1 - k), -0.9 * (1 - k), 0))).clone().add(V(0, -0.2, 0)), { pole: [0.6, 0, -1] }); }
    if (cut === 'g') { const c = g < LAND ? V(mix(11.7, 9.85, smooth(fall)), mix(2.55, 16.3, fy), 18.35) : V(9.85, 2.5, 18.4); reach(J, 'L', c, { pole: [0.6, 0, -1] }); G.reach('R', c, { pole: [-1, 0, -0.4] }); }
    if (onGround) { const free = Math.max(ramp(g, 44.5, 44.62) * (1 - ramp(g, 45.24, 45.42)), ramp(g, 46.36, 46.42) * (1 - ramp(g, 46.6, 46.68))), c = V(9.85, 2.45 + gl * 0.95, 18.4), rest = V(9.85, 2.6, 18.75); reach(J, 'L', c.clone().lerp(rest, free * (g > 46 ? 0.35 : 1)), { pole: [0.5, -0.3, -1] }); G.reach('R', c.clone().add(V(0.05 + 0.25 * free, 0.25 * free, 0)), { pole: [-1, -0.2, -0.5], k: 1 - 0.55 * free * (g < 46 ? 1 : 0.2) }); }
    const kh = G.hand(cut === 'g' || onGround ? 'L' : 'R'); if (cut === 'g' || onGround) { kp = V(13.4 + 0.6 * wob(g, 0.2), 11.5 + 0.4 * wob(g, 0.3) + (1 - fall) * 9 * (cut === 'g' ? 1 : 0), 15.5); } G.fly(g, kp, kr, kh, { sag: 0.2, wave: 0.25, trail: [0.25 * wob(g, 0.4), -1, 0.1] });

    // ---- effects ----
    H.set(cut === 'j' ? ramp(g, 48.84, 48.98) * (0.45 + 0.95 * F.heartbeat((g - 48.92) / 0.72)) : cut === 'i' ? 0 : 0); spark.set(g - HIT, HAND.clone().add(V(0, 0, 0.3)), stage.height); dust.set(g - LAND, V(8.45, 0.1, 18)); pat.set(cut === 'h' ? (g > 46.7 ? g - 46.82 : g - 46.02) : -1, V(11.05, 0.45, 18.1));
    P.flash(0.4 * kick(g, HIT, 1, 16), [1, 0.93, 0.7]); P.shockFrom(HAND, g > HIT ? (g - HIT) * 0.9 : 0, g > HIT && g < HIT + 0.5 ? 0.012 * (1 - (g - HIT) / 0.5) : 0);

    // ---- camera ----
    if (cut === 'a') { rig(camera, [[36.7, { p: [4.6, 5.0, 33], l: [12.6, 16.6, 18], f: 46, r: 0.06 }], [38.35, { p: [6.0, 7.6, 31], l: [12.9, 17.0, 18], f: 42, r: 0.02 }]], g); P.dof(dist(camera, [12.6, 15, 18]), 0.3, 6, 0.3); }
    if (cut === 'b') { rig(camera, [[38.35, { p: [9.0, 15.8, 28.0], l: [12.35, 15.35, 18.7], f: 35, r: -0.06 }], [39.5, { p: [9.6, 15.6, 26.6], l: [12.35, 15.4, 18.7], f: 33, r: -0.03 }]], g, { shake: 0.04 * (kick(g, 38.67, 1, 5) + kick(g, 39.18, 1, 5)) }); P.dof(dist(camera, [12.4, 14.8, 18.7]), 0.6, 8, 0.12); }
    if (cut === 'c') { rig(camera, [[39.5, { p: [6.2, 1.2, 11.4], l: [-1.2, 3.8, -2], f: 46, r: 0.05 }], [40.22, { p: [6.8, 1.3, 12.6], l: [1.6, 3.9, 2], f: 48, r: 0.02 }]], g, { shake: 0.03 }); P.dof(dist(camera, o), 0.4, 7, 0.16); }
    if (cut === 'd') { rig(camera, [[40.22, { p: [-1.2, 2.3, -3.2], l: [8.0, 8.8, 17], f: 56, r: -0.03 }], [41.66, { p: [-0.6, 3.4, -1.6], l: [8.8, 11.2, 17], f: 54, r: 0.02 }]], g, { shake: kick(g, 40.86, 0.12, 9) + kick(g, 41.32, 0.12, 9) }); P.dof(18, 0.25, 6, 0.6); }
    if (cut === 'e') { rig(camera, [[41.66, { p: [1.4, 7.4, 33], l: [9.4, 11.4, 17], f: 47, r: 0.05 }], [42.5, { p: [2.6, 9.6, 32], l: [10.2, 13.4, 17.6], f: 45, r: 0.02 }]], g); P.dof(dist(camera, [10, 12, 17]), 0.3, 6, 0.25); }
    if (cut === 'f') { rig(camera, [[42.5, { p: [8.8, 14.6, 29.2], l: [11.1, 16.3, 18.3], f: 40, r: 0.09 }], [HIT, { p: [9.3, 14.9, 28.0], l: [11.1, 16.35, 18.3], f: 37, r: 0.05 }], [43.27, { p: [9.5, 15.0, 27.7], l: [11.1, 16.2, 18.3], f: 36, r: 0.03 }]], g, { shake: kick(g, HIT, 0.16, 8) }); P.dof(dist(camera, HAND), 0.6, 8, 0.12); }
    if (cut === 'g') { rig(camera, [[43.27, { p: [4.6, 1.5, 33], l: [10.6, 12.0, 18], f: 48, r: 0.03 }], [LAND, { p: [5.2, 1.5, 32], l: [9.8, 4.4, 18], f: 46, r: 0.02 }, E.in2], [44.42, { p: [5.6, 1.8, 31.2], l: [9.6, 3.9, 18], f: 44, r: 0.01 }]], g, { shake: kick(g, LAND, 0.4, 6) }); P.dof(dist(camera, [9.5, 3, 18]), 0.35, 6, 0.3); }
    if (cut === 'h') { rig(camera, [[44.42, { p: [9.0, 3.2, 33.2], l: [9.75, 4.0, 18], f: 41 }], [46.98, { p: [9.2, 3.4, 31.6], l: [9.75, 4.1, 18], f: 41 }]], g, { shake: kick(g, 46.02, 0.08, 9) }); P.dof(dist(camera, [9.5, 3, 18]), 0.45, 7, 0.2); }
    if (cut === 'i') { rig(camera, [[46.98, { p: [7.2, 5.0, 26.8], l: [8.55, 4.85, 18], f: 36 }], [48.72, { p: [7.7, 4.95, 24.6], l: [8.45, 4.85, 18], f: 35 }]], g); P.dof(dist(camera, [8.4, 5, 18.6]), 0.65, 8, 0.1); }
    if (cut === 'j') { rig(camera, [[48.72, { p: [2.2, 3.2, 23.6], l: [7.6, 3.0, 18], f: 39, r: 0.03 }], [50.2, { p: [3.2, 2.5, 22.2], l: [7.35, 2.15, 18], f: 34, r: 0 }]], g); P.dof(dist(camera, [7.4, 1.9, 18]), 0.7, 8, 0.12); }
  } };
