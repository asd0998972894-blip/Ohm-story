// Scene 1 (0 - 8.0): Ohm waves, his shadow does not. It opens its eyes, and runs out of the chalk line.
import * as THREE from 'three';
import { createLane, castLane, crowd, OUTLINE, rig, num, pick, ramp, dist, E, V, PI, wob, kick, stand, steps, reach, KID_HAND, mix } from './world.js';
import { shadowPuppet } from '../../lib/shadowplay.js';
import { dustRing, sparkBurst } from '../gravity_gone/fx.js';
export default { duration: 8.0, mood: 'day', setup(ctx) {
    const W = createLane(ctx, {}), C = castLane(ctx, W), P = crowd(ctx, [{ who: 0, from: [13.6, -70], to: [13.6, 6], v: 4.0, ph: 13 }, { who: 1, from: [-14, -8], to: [-14, -90], v: 3.4, ph: 6 }, { who: 2, from: [-16.4, -96], to: [-16.4, -16], v: 4.4, ph: 9 }, { who: 6, x: 15.6, z: -34, ry: -0.6, act: 'talk' }, { who: 3, x: 16.6, z: -30.6, ry: 2.6, act: 'talk' }, { who: 4, from: [6.0, -40], to: [6.0, -110], v: 3.8, ph: 2 }], { cs: W.cs, blob: 0.4 });
    const D = shadowPuppet(ctx, { kind: 'horn', color: 0x0c0a1c, alpha: 0.72 }); return { W, C, P, D, pop: dustRing(ctx.scene, { count: 18, size: 0.26, reach: 2.6, color: 0xf4f4f0 }) }; },
  update(g, { camera, actions: A }, { W, C, P, D, pop }) {
    const { O, S, Ch, K } = C, cut = pick([[0, 'a'], [3.08, 'b'], [4.78, 'c'], [6.16, 'd']], g), y = C.y, idl = A.idle(g, 1), Q = W.post, [ox, oz] = C.at;
    W.L.focus(0, -4, 34); W.update(g, {}); P.update(g, {});
    // ---- Ohm: a happy wave that gets slower, a look over the shoulder, a jump ----
    const slow = ramp(g, 1.7, 2.5), wv = Math.sin(g * 11) * 0.32 * (1 - slow); let pose = A.addPose(A.blendPose(A.POSES.relaxed, { ...A.POSES.wave, shoulderR: [-0.2, 0, -2.72 + wv * 0.45], elbowR: [-0.3, 0, wv * 1.5] }, num([[0, 1], [2.3, 1], [2.9, 0.8]], g)), idl), ex = g < 2.05 ? 'happy' : 'surprised', ry = 0.05, hop = 0, z = oz;
    pose = A.addPose(pose, { head: [0.22 * slow, 0.95 * -slow * -1, 0], torso: [0, 0.28 * slow, 0] });
    if (cut === 'b') { ry = 0.6; pose = A.addPose({ ...A.POSES.relaxed, head: [0.42, 0.6, 0] }, idl); ex = 'surprised'; }
    if (cut === 'c') { const u = g - 5.06, k = ramp(g, 4.88, 5.1); hop = u > 0 && u < 0.36 ? 4 * 0.95 * (u / 0.36) * (1 - u / 0.36) : 0; ry = mix(0.6, 0.95, k); pose = A.addPose(A.blendPose({ ...A.POSES.relaxed, head: [0.42, 0.5, 0] }, { ...A.POSES.shocked, head: [0.3, 0.35, 0], hipL: [-0.25, 0, 0.14], hipR: [0.05, 0, -0.14] }, k), idl); ex = 'surprised'; }
    if (g > 5.75) { const k = ramp(g, 5.75, 6.05); ry = mix(0.95, 2.2, k); pose = A.addPose(A.blendPose(pose, { torso: [0.18, 0, 0], head: [0.05, 0, 0], shoulderR: [-1.45, 0.1, -0.1], elbowR: [-0.12, 0, 0], shoulderL: [-0.5, 0, 0.3], elbowL: [-0.6, 0, 0], hipL: [-0.4, 0, 0.06], kneeL: [0.4, 0, 0], hipR: [0.3, 0, -0.06], hipsY: -0.12 }, k), {}); }
    if (cut === 'd') { const k = ramp(g, 7.05, 7.4); ry = mix(2.35, 0.5, ramp(g, 6.9, 7.35)); pose = A.addPose(A.blendPose({ shoulderR: [-1.3, 0, -0.1], elbowR: [-0.2, 0, 0], shoulderL: [-0.2, 0, 0.2], torso: [0.1, 0, 0] }, { ...A.POSES.alert, head: [0.62, 0, 0], torso: [0.12, 0, 0] }, k), idl); ex = g < 7.0 ? 'surprised' : 'scared'; }
    O.place(g, ox, z, ry, pose, ex, { y: y + hop, shadow: 2.3, blink: g > 1 });

    // ---- the shadow: stands still, opens its eyes, tears itself loose and runs ----
    const op = g < 3.32 ? 0 : num([[3.32, 0], [3.46, 0.35], [3.62, 0.3], [3.8, 1.0, E.out], [4.22, 1], [4.27, 0.05], [4.35, 1]], g), out = 5.06, r = Math.max(0, g - out), pull = ramp(g, 4.62, 5.0) * (1 - ramp(g, 5.06, 5.16));
    let sp = OUTLINE(A), yaw = 0, sx = ox, sz = oz, tilt = 0, len = C.len, wav = 0.0;
    if (g > 3.7) sp = A.addPose(sp, { head: [0, 0, num([[3.7, 0], [4.05, 0.22], [4.6, 0.16]], g)] });
    if (pull > 0 && r <= 0) { sp = A.blendPose(sp, { shoulderL: [0, 0, 1.0], elbowL: [0, 0, 0.6], shoulderR: [0, 0, -0.9], elbowR: [0, 0, -0.7], hipL: [0, 0, 0.28], hipR: [0, 0, -0.2] }, pull); tilt = -0.16 * pull; len *= 1 + 0.2 * pull; wav = pull * 1.4; }
    if (r > 0) { const d = 13.5 * r + 5 * r * r, l = Math.hypot(6.0, -26); sx = ox + 6.0 / l * d * 1.0; sz = oz - 26 / l * d; if (r < 0.5) sx += 2.2 * r; else sx += 1.1; yaw = 0.75; sp = steps(d, { run: true, stride: 8 }); sp.shoulderL = [sp.shoulderL[0], 0, 0.5]; sp.shoulderR = [sp.shoulderR[0], 0, -0.5]; wav = 1; len *= 1 + 0.25 * Math.exp(-r * 6); }
    S.set({ t: g, wav }).pose(sp, { yaw, tilt }).onGround([sx, y, sz], C.dir, { len }).face(g > 4.4 ? 'wide' : 'open', { open: op, x: g < 3.75 ? 0 : r > 0 ? 0.6 : -0.8, y: g < 3.75 ? 0 : -0.4 }); Ch.set({ line: 1 });
    pop.set(g - out, V(ox + 0.3, y, oz), 0.9);

    // something else lies on the road, right at the edge of the picture. It has horns. (scene 4 explains it)
    D.set({ t: g, wav: 0.5 }).pose({ shoulderL: [0, 0, 0.7], shoulderR: [0, 0, -0.7], elbowL: [0, 0, 0.5], elbowR: [0, 0, -0.5] }).face('evil', { open: 0 }); const cr = num([[0, 0], [5.4, 1.2, E.lin], [8.0, 9.5, E.in2]], g); D.onGround([-9.4 + cr * 0.9, 0.17, -12.5 - cr * 1.5], [0.5, -0.86], { size: 0.92, len: 1.15 });

    // ---- the little sister, still drawing ----
    const kx = 5.6, kz = -0.6, done = ramp(g, 1.15, 1.6), up = ramp(g, 5.0, 5.35); const draw = A.addPose(A.POSES.crouch, { head: [0.1, 0, 0], shoulderR: [0, 0, 0] }), pk = A.addPose(A.blendPose(A.addPose(draw, { head: [-0.18 * done, 0, 0] }), { ...A.POSES.shocked, head: [0.1, 0, 0] }, up), A.idle(g + 1, 1.2)); stand(K, g, kx + 0.7 * up, kz, -PI / 2 + 0.45, pk, g < 2.7 ? 'smile' : 'wow', { y }); W.cs.set(1, kx, kz, 1.9, 0, 0.19);
    if (up < 0.1 && g < 1.5) reach(K.joints, 'R', V(4.05 + 0.25 * Math.sin(g * 9), y + 0.35, 0.9 - 0.5 * Math.min(1.2, g) + 0.2 * Math.cos(g * 9)), { hand: KID_HAND + 0.3 }); C.hold(C.white);

    // ---- camera ----
    const c = C.headXZ(5.35);
    if (cut === 'a') { rig(camera, [[0, { p: [-2.2, 12.0, 27.5], l: [-1.5, 2.5, 0.4], f: 36 }], [1.25, { p: [-2.0, 11.8, 25.6], l: [-1.4, 2.4, 0.2], f: 36 }], [3.08, { p: [-0.7, 12.0, 21.0], l: [-0.6, 1.7, 0.2], f: 36 }]], g); Q.dof(dist(camera, [ox, 3, oz]), 0.4, 6, 0.2); }
    if (cut === 'b') { rig(camera, [[3.08, { p: [c[0] + 0.5, 8.4, c[1] + 7.6], l: [c[0] + 0.2, 0, c[1] + 0.3], f: 33 }], [4.78, { p: [c[0] + 0.2, 6.8, c[1] + 6.2], l: [c[0], 0, c[1] + 0.35], f: 34, r: 0.05 }]], g); Q.dof(dist(camera, [c[0], 0, c[1]]), 0.8, 8, 0.12); }
    if (cut === 'c') { rig(camera, [[4.78, { p: [-7.4, 6.2, 16.6], l: [0.2, 1.6, 0.4], f: 43, r: -0.02 }], [6.16, { p: [-6.2, 6.6, 17.4], l: [1.8, 1.3, -6.5], f: 45, r: 0.02 }]], g, { shake: kick(g, 5.06, 0.12, 8) }); Q.dof(dist(camera, [0, 2, 2]), 0.3, 6, 0.3); }
    if (cut === 'd') { rig(camera, [[6.16, { p: [2.4, 9.4, 21.0], l: [-0.6, 1.6, -2.6], f: 42 }], [8.0, { p: [1.6, 10.6, 18.6], l: [-1.2, 1.4, 0.6], f: 41 }]], g); Q.dof(dist(camera, [ox, 2, oz]), 0.35, 6, 0.3); }
  } };
