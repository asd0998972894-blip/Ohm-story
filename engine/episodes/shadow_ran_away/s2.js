// Scene 2 (8.0 - 21.1): the sister does not know him any more, his hand turns to glass, and the sun is the clock.
import * as THREE from 'three';
import { createLane, castLane, crowd, rig, num, pick, ramp, dist, E, V, PI, wob, kick, stand, steps, KID_HAND, mix, personAt } from './world.js';
import * as T from '../../lib/toonworld.js';
const T0 = 8.0;
export default { duration: 13.1, mood: 'day', setup(ctx) {
    const W = createLane(ctx, { a: 'morning', b: 'dusk', skySize: 1024 }), C = castLane(ctx, W), P = crowd(ctx, [{ who: 0, from: [13.6, -70], to: [13.6, 6], v: 4.0, ph: 13 }, { who: 1, from: [-14, -8], to: [-14, -90], v: 3.4, ph: 6 }, { who: 2, from: [-16.4, -96], to: [-16.4, -16], v: 4.4, ph: 9 }, { who: 4, from: [6.0, -40], to: [6.0, -110], v: 3.8, ph: 2 }], { cs: W.cs, blob: 0.4 }); C.S.visible = false;
    const sun = T.glowSprite(ctx.scene, { color: 0xffb060, size: 90, intensity: 1.5 }), motes = T.floaters(ctx.scene, { count: 60, center: [-2.6, 3, 4.6], area: 3.4, height: 7, color: 0xbfe4ff, size: 0.24, rise: 2.2 }); return { W, C, P, sun, motes }; },
  update(t, { camera, actions: A, lights }, { W, C, P, sun, motes }) {
    const g = T0 + t, { O, S, G, Ch, K } = C, cut = pick([[0, 'a'], [9.42, 'b'], [11.62, 'c'], [13.3, 'd'], [15.5, 'e'], [17.25, 'f'], [18.8, 'g']], g), y = C.y, idl = A.idle(g, 1), Q = W.post, [ox, oz] = C.at, kx = 5.0, kz = 2.6;
    // the day runs past during the warning: morning -> sunset in two seconds
    const day = cut === 'e' ? E.io(Math.min(1, (g - 15.5) / 1.75)) : cut === 'f' ? 1 : cut === 'g' ? 0 : 0, sunA = mix(0.72, 0.02, day), se = W.sky.u.sunDir;
    if (se) { const v = V(-0.35 + 0.35 * day, sunA, -1).normalize(); if (cut === 'e' || cut === 'f') (se.value ?? se).copy(v); }
    const kd = cut === 'e' ? [-10 + 10 * day, mix(24, 5, day), -26] : cut === 'f' ? [2, 6, -26] : [-14, 24, 20];
    W.L.focus(0, cut === 'e' ? -20 : -4, cut === 'e' ? 70 : 34, { dir: kd }); W.update(g, { look: 'morning', look2: 'dusk', mixK: day, sun: day, spin: 0.01 + 0.0 * day }); P.update(g + (cut === 'e' ? (g - 15.5) * 3 : 0), {});
    sun.visible = cut === 'e' || cut === 'f'; sun.position.set(-35 + 35 * day, mix(72, 6, day) + (cut === 'f' ? 2 : 0), -150); sun.material.opacity = 0.35 + 0.4 * day;

    // ---- Ohm ----
    let x = ox, z = oz, ry = 0.95, pose = A.addPose(A.POSES.relaxed, idl), ex = 'scared', yy = y, body = 1, parts = {};
    if (cut === 'a') { const k = ramp(g, 8.3, 8.75); ry = mix(0.35, 1.15, k); pose = A.addPose({ ...A.POSES.alert, head: [mix(0.5, 0.1, k), 0.2 * k, 0], shoulderR: [mix(-0.2, -1.0, ramp(g, 8.6, 9.0)), 0.3, -0.15], elbowR: [-0.55, 0, 0] }, idl); ex = 'surprised'; }
    if (cut === 'b') { ry = 1.2; pose = A.addPose({ ...A.POSES.relaxed, shoulderR: [-0.9 + 0.5 * ramp(g, 10.8, 11.4), 0.3, -0.1], elbowR: [-0.5, 0, 0], head: [0.12, 0, 0.08 * ramp(g, 10.8, 11.2)] }, idl); }
    if (cut === 'c') { const tr = 0.03 * Math.sin(g * 34) * ramp(g, 12.4, 12.8); ry = 0.2; pose = A.addPose({ torso: [0.06, 0, 0], head: [0.34, -0.2, 0], shoulderR: [-1.35 + tr, 0.42, 0.1], elbowR: [-0.95, tr, 0], shoulderL: [-0.35, 0, 0.12], elbowL: [-0.5, 0, 0] }, A.idle(g, 0.5)); ex = g < 12.3 ? 'surprised' : 'scared'; parts = { elbowR: num([[12.1, 1], [13.0, 0.26, E.io]], g) }; }
    if (cut === 'd') { ry = 0.1 + 0.25 * wob(g, 0.4); const tr = 0.03 * Math.sin(g * 30); pose = A.addPose({ torso: [0.1, 0, 0], head: [0.3, 0.1 * wob(g, 0.6), 0], shoulderR: [-0.95 + tr, 0.35, 0.05], elbowR: [-1.1, 0, 0], shoulderL: [-0.95 - tr, -0.35, -0.05], elbowL: [-1.1, 0, 0] }, idl); parts = { elbowR: 0.26, shoulderR: num([[13.4, 1], [14.6, 0.5]], g), elbowL: num([[13.5, 1], [14.5, 0.35]], g) }; body = num([[14.3, 1], [15.5, 0.94]], g); }
    if (cut === 'e') { x = 1.2; z = 7; ry = PI - 0.06; pose = A.addPose({ ...A.POSES.relaxed, head: [-0.12, 0, 0], shoulderL: [0, 0, 0.16], shoulderR: [0, 0, -0.16] }, idl); body = 0.96; parts = { elbowR: 0.35, elbowL: 0.4 }; }
    if (cut === 'f') { x = 0; z = 4.4; ry = 0.0; pose = A.addPose({ ...A.POSES.sad, head: [num([[17.25, 0.1], [18.8, 0.32]], g), 0, 0] }, idl); ex = 'sad'; body = num([[17.35, 0.85], [18.25, 0.28, E.io], [18.8, 0.04, E.io]], g); }
    if (cut === 'g') { x = ox + 0.4; ry = 1.25; pose = A.addPose({ ...A.POSES.sad, head: [0.22, 0, 0], torso: [0.1, 0, 0], shoulderR: [-0.7, 0.2, 0], elbowR: [-0.4, 0, 0] }, idl); ex = 'sad'; body = 1; parts = { elbowR: 0.28, elbowL: 0.4 }; const k = ramp(g, 20.35, 20.9); if (k > 0) { pose = A.blendPose(pose, { ...A.POSES.alert, torso: [0.15, 0, 0], head: [0, 0, 0], shoulderR: [-0.4, 0, -0.2], elbowR: [-1.3, 0, 0], shoulderL: [-0.4, 0, 0.2], elbowL: [-1.3, 0, 0] }, k); ex = 'determined'; } }
    O.place(g, x, z, ry, pose, ex, { y: yy, shadow: 2.2 * Math.max(0.05, body), blink: true }); G.set(body, parts); motes.points.visible = cut === 'c' || cut === 'd' || cut === 'f'; motes.update(g); motes.points.material.opacity = cut === 'c' ? 0.6 * ramp(g, 12.2, 12.8) : 0.7; Ch.mesh.visible = cut !== 'f';

    // ---- the sister: polite, curious, and a stranger ----
    const til = cut === 'b' ? 0.26 * ramp(g, 9.7, 10.15) : cut === 'g' ? -0.16 * ramp(g, 19.3, 19.7) : 0.05, back = cut === 'g' ? ramp(g, 19.5, 20.1) : 0;
    let kp = A.addPose({ ...A.POSES.relaxed, head: [-0.3, 0, til], shoulderL: [-0.3, 0, -0.1], elbowL: [-1.2, 0.5, 0], shoulderR: [-0.35, 0, 0.1], elbowR: [-1.3, -0.5, 0] }, A.idle(g + 1, 1.3)), kex = g < 9.6 ? 'neutral' : 'puzzled', kr = -PI / 2 - 0.12; if (cut === 'b') { kr = -0.5; if (g > 10.55) kex = g < 11.5 ? 'neutral' : 'puzzled'; kp = A.addPose(kp, { head: [0.16, -0.05, 0] }); }
    if (cut === 'g') kp = A.addPose(kp, { head: [0, 0.35 * back, 0] });
    if (cut === 'e' || cut === 'f') K.root.visible = false; else { K.root.visible = true; stand(K, g, kx + back * 0.5, kz, kr + (cut === 'g' ? 0.35 : 0), kp, kex, { y }); W.cs.set(1, kx, kz, 1.9, 0, y + 0.02); } C.hold(C.white); C.white.visible = K.root.visible; if (!K.root.visible) W.cs.set(1, 0, -9999, 0.01);

    // ---- camera ----
    if (cut === 'a') { rig(camera, [[8.0, { p: [-8.2, 7.6, 14.6], l: [0.2, 2.7, 3.2], f: 43 }], [9.42, { p: [-9.6, 7.2, 12.6], l: [0.9, 2.7, 3.2], f: 41 }]], g); Q.dof(dist(camera, [1.4, 3, 3]), 0.3, 6, 0.3); }
    if (cut === 'b') { rig(camera, [[9.42, { p: [2.7, 4.5, 11.2], l: [4.8, 2.75, 2.6], f: 31 }], [11.62, { p: [3.1, 4.1, 9.7], l: [4.9, 2.8, 2.6], f: 31 }]], g); Q.dof(dist(camera, [kx, 3, kz]), 0.9, 8, 0.1); }
    if (cut === 'c') { rig(camera, [[11.62, { p: [-4.6, 7.1, 12.6], l: [-2.7, 4.35, 5.6], f: 34 }], [13.3, { p: [-4.0, 6.7, 11.0], l: [-2.8, 4.35, 5.8], f: 32 }]], g); Q.dof(dist(camera, [-2.8, 4.3, 7]), 0.7, 8, 0.15); }
    if (cut === 'd') { rig(camera, [[13.3, { p: [1.6, 6.0, 14.8], l: [-2.2, 3.6, 4.6], f: 40 }], [15.5, { p: [0.4, 6.6, 18.6], l: [-2.0, 3.4, 4.0], f: 42 }]], g); Q.dof(dist(camera, [ox, 3, oz]), 0.5, 6, 0.2); }
    if (cut === 'e') { rig(camera, [[15.5, { p: [1.6, 4.6, 22.5], l: [0.8, 9.0, -20], f: 50 }], [17.25, { p: [0.6, 4.2, 20.0], l: [0.4, 6.6, -20], f: 47 }]], g); Q.dof(dist(camera, [x, 3, z]), 0.12, 60, 0.6); }
    if (cut === 'f') { rig(camera, [[17.25, { p: [-0.6, 4.6, 15.0], l: [0, 4.3, 2.0], f: 38 }], [18.8, { p: [0.4, 4.8, 13.4], l: [0, 4.4, 2.0], f: 38 }]], g); Q.dof(dist(camera, [0, 4, 4.4]), 0.6, 8, 0.15); }
    if (cut === 'g') { rig(camera, [[18.8, { p: [13.4, 5.6, 2.8], l: [-1, 3.1, 3.7], f: 41 }], [21.1, { p: [12.2, 5.2, 3.0], l: [-1, 3.3, 3.9], f: 38 }]], g); Q.dof(dist(camera, [ox, 4, oz]), 0.4, 6, 0.25); }
  } };
