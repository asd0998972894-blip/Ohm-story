// Scene 2 (3.9 - 18.3): yesterday evening. Ohm finds a tiny, terribly heavy stone under the old tree and takes it home.
import * as THREE from 'three';
import { createHill, ohmActor, rig, num, pick, ramp, dist, E, V, PI, wob, kick, steps, reach, mix, pathX, hillY } from './world.js';
import * as F from '../../lib/floatworld.js';
import { dustRing } from './fx.js';
import { rng } from '../../lib/stage.js';
const T0 = 3.9, NEST = V(0, 0.62, 6.6), HX = 0.4, HZ = 14.5;                 // where the stone lies, where he stands to look at it
export default { duration: 14.4, mood: 'day', setup(ctx) { const W = createHill(ctx, { mode: 'dusk' }), O = ohmActor(ctx, W), S = F.heartStone({ size: 0.4 }); ctx.scene.add(S.group);
    // loose leaves and pebbles of the nest: the first things that stop falling
    const r = rng(8), L = Array.from({ length: 46 }, (_, i) => ({ x: (r() - 0.5) * 4.4, z: 5.4 + r() * 4.2, ph: r(), v: 0.5 + r() * 0.9, s: 0.7 + r() * 0.7, stone: i % 4 === 3, w: [(r() - 0.5) * 3, (r() - 0.5) * 3, (r() - 0.5) * 3] })), mk = (g, n) => { const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: true }), n); m.frustumCulled = false; m.castShadow = true; ctx.scene.add(m); return m; }, la = L.filter((o) => !o.stone), lb = L.filter((o) => o.stone), ma = mk(new THREE.IcosahedronGeometry(0.29, 0).scale(1.1, 0.13, 0.75), la.length), mb = mk(new THREE.DodecahedronGeometry(0.12, 0), lb.length), c = new THREE.Color(); la.forEach((o, i) => ma.setColorAt(i, c.set([0xd87a2a, 0xb8541e, 0xe8a03a, 0xc8402a][i % 4]))); lb.forEach((o, i) => mb.setColorAt(i, c.set([0x8a7a68, 0x9a8a74, 0x6e5a48][i % 3])));
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), loose = { show(on) { ma.visible = mb.visible = on; }, update(g, t0) { [[ma, la], [mb, lb]].forEach(([m, l]) => { l.forEach((o, i) => { const u = Math.max(0, g - t0 - o.ph * 1.1), k = Math.min(1, u * 1.6), sh = u > 0 ? 0 : g > t0 - 0.3 ? 0.02 * Math.sin(g * 60 + i) : 0; q.setFromEuler(e.set(o.w[0] * u + 0.1, o.ph * 6 + o.w[1] * u, o.w[2] * u)); m.setMatrixAt(i, M.compose(V(o.x + Math.sin(g * 1.2 + o.ph * 9) * 0.3 * k, 0.17 + sh + o.v * u * 0.8 + u * u * 0.32 * o.v, o.z + 0.2 * k * Math.cos(g + o.ph * 5)), q, V(o.s, o.s, o.s))); }); m.instanceMatrix.needsUpdate = true; }); } };
    return { W, O, S, loose, dust: dustRing(ctx.scene, { count: 26, size: 0.34, reach: 3.4, color: 0xb79a6a }), pat: dustRing(ctx.scene, { count: 14, size: 0.2, reach: 1.6, color: 0xb79a6a }) }; },
  update(t, { camera, actions: A }, { W, O, S, loose, dust, pat }) {
    const g = T0 + t, P = W.post, cut = pick([[0, 'a'], [6.45, 'b'], [8.12, 'c'], [9.62, 'd'], [12.15, 'e'], [13.72, 'f'], [15.0, 'g']], g), idl = A.idle(g, 1), beat = F.heartbeat(g / 0.95), taken = g > 9.62;
    W.tree.cave.visible = cut !== 'b' && cut !== 'g';
    const front = cut === 'd' || cut === 'e' || cut === 'f'; if (cut === 'a') W.L.focus(2, 22, 52); else if (front) W.L.focus(0, 12, 26, { dir: [-15, 17, 17] }); else W.L.focus(0, 14, 34);
    W.update(g, { glow: taken ? 0.04 : num([[6.4, 0.3], [8.2, 0.42], [9.4, 0.8]], g) * (0.75 + 0.35 * beat), pulse: beat, lift: g > 15.5 ? 0.85 : 0, liftT: 15.55, exp: cut === 'b' || cut === 'g' ? 1.12 : 1 }); W.tree.nest.visible = !taken; loose.show(taken); loose.update(g, 16.45);

    let x = HX, z = HZ, ry = 0.12, rz = 0, y = 0, pose = A.POSES.relaxed, ex = 'neutral', sp = null, glow = 0.45 + 0.35 * beat, spin = [0, 0.3, 0];
    if (cut === 'a') { const d = (g - 3.9) * 4.6; z = 42 - d; x = pathX(z); ry = PI + 0.12; pose = A.addPose(steps(d, { amount: 0.85 }), { head: [-0.16, 0.12 * Math.sin(g * 1.7), 0] }); y = hillY(x, z) + 0.05; sp = NEST.clone(); }
    if (cut === 'b') {                                                      // seen from inside the hollow: something glints, he bends down to look
      const d = Math.min(1, (g - 6.45) / 0.75), k = ramp(g, 7.12, 7.7); z = 16.2 - 3.6 * d; x = 0.35; ry = PI + 0.03; pose = A.blendPose(steps(3.6 * d, { amount: 0.8 * (1 - ramp(g, 7.0, 7.25)) }), { ...A.POSES.crouch, torso: [0.5, 0, 0], head: [-0.38, 0.06 * wob(g, 0.5), 0.07], hipL: [-1.25, 0, 0.1], hipR: [-1.25, 0, -0.1], kneeL: [1.7, 0, 0], kneeR: [1.7, 0, 0], footL: [-0.45, 0, 0], footR: [-0.45, 0, 0], shoulderL: [-0.95, 0, 0.12], shoulderR: [-0.95, 0, -0.12], elbowL: [-0.5, 0, 0], elbowR: [-0.5, 0, 0], hipsY: -1.0 }, k); pose = A.addPose(pose, idl); ex = g > 6.95 ? 'surprised' : 'neutral'; sp = NEST.clone();
    }
    if (cut === 'c') { x = -1.15; z = 9.15; ry = PI - 0.22; pose = A.addPose(A.addPose(A.POSES.crouch, { torso: [0.25, 0, 0], head: [0.1, 0, 0] }), idl); ex = 'surprised'; sp = NEST.clone(); }
    if (cut === 'd') {                                                      // so small, two fingers are enough... and then it pulls him down
      const up = { ...A.POSES.relaxed, shoulderR: [-1.28, 0.42, 0], elbowR: [-1.3, 0, 0], head: [-0.02, -0.2, 0.06] }, drop = E.in2(Math.min(1, Math.max(0, (g - 10.93) / 0.2))), lift = ramp(g, 11.5, 12.1), low = { torso: [0.78, -0.1, 0], head: [-0.35, 0, 0], hipL: [-1.25, 0, 0.14], hipR: [-1.2, 0, -0.14], kneeL: [1.25, 0, 0], kneeR: [1.2, 0, 0], footL: [-0.25, 0, 0], footR: [-0.2, 0, 0], shoulderL: [-0.4, 0, 0.5], elbowL: [-0.6, 0, 0], hipsY: -0.62 };
      pose = A.addPose(A.blendPose(up, low, drop), idl); if (lift) pose = A.blendPose(pose, { torso: [0.34, 0, 0], head: [-0.1, 0, 0], hipL: [-0.75, 0, 0.16], hipR: [-0.75, 0, -0.16], kneeL: [0.9, 0, 0], kneeR: [0.9, 0, 0], footL: [-0.15, 0, 0], footR: [-0.15, 0, 0], hipsY: -0.3 }, lift); ex = g < 10.93 ? 'happy' : g < 11.45 ? 'surprised' : 'determined';
    }
    if (cut === 'e') { pose = A.addPose({ ...A.POSES.relaxed, head: [0.26, 0.0, 0.05 * wob(g, 0.35)], torso: [0.04, 0, 0] }, idl); ex = g < 12.5 ? 'surprised' : 'happy'; }
    if (cut === 'f') {                                                      // into the pocket: one side of him gets very heavy
      const put = ramp(g, 13.8, 14.2), lean = num([[14.2, 0], [14.36, 0.27, E.out], [14.6, 0.17], [15.0, 0.2]], g); rz = lean; ry = 0.18; pose = A.addPose(A.blendPose({ ...A.POSES.relaxed, head: [0.16, -0.1, 0] }, { ...A.POSES.relaxed, torso: [0.1, 0, 0.05], head: [0.2 - 0.25 * ramp(g, 14.4, 14.7), -0.35 * (1 - ramp(g, 14.4, 14.7)), -0.12] }, put), idl); if (lean) pose = A.addPose(pose, { shoulderL: [0, 0, lean * 2.4], shoulderR: [0, 0, -lean * 0.5], hipL: [0, 0, -lean * 0.5], hipR: [0, 0, -lean * 0.9] }); ex = g < 14.28 ? 'happy' : g < 14.62 ? 'surprised' : 'happy';
    }
    if (cut === 'g') { const d = (g - 15.0) * 4.2 + 1.5; z = 13.5 + d; x = 0.2 + pathX(z); ry = 0.05; rz = 0.15 + 0.05 * Math.sin(d * 1.23); y = hillY(x, z); pose = A.addPose(steps(d, { amount: 0.9 }), { shoulderL: [0, 0, 0.35] }); ex = 'happy'; }
    O.place(g, x, z, ry, pose, ex, { y, rz });

    // ---- the stone in his hand ----
    const J = O.joints; if (cut === 'c') { const k = ramp(g, 8.3, 9.1); reach(J, 'R', NEST.clone().add(V(-0.35 - 0.5 * (1 - k), 0.5 + 0.7 * (1 - k), 0.62 + 1.3 * (1 - k))), { pole: [-0.6, 0.5, -1] }); reach(J, 'L', V(-2.3, 1.4, 7.9), { pole: [0.6, 0.2, -1] }); }
    if (cut === 'd') {
      if (g < 10.95) sp = O.handR(-1.55, 0.12, 0.1); else { const shake = 0.05 * Math.sin(g * 47) * ramp(g, 11.45, 11.6), lift = ramp(g, 11.5, 12.12), gp = V(HX - 0.35 + 0.35 * lift, 0.5 + 2.1 * lift + shake, HZ + 1.8 - 0.05 * lift), dr = Math.min(1, (g - 10.95) / 0.17); if (dr < 1) sp = O.handR(-1.5, 0.12, 0.1); else { sp = gp; reach(J, 'R', gp.clone().add(V(-0.42, 0.06, -0.08)), { pole: [-0.8, 0.1, -0.7] }); if (g > 11.42) reach(J, 'L', gp.clone().add(V(0.42, 0.06, -0.08)), { pole: [0.8, 0.1, -0.7], k: ramp(g, 11.42, 11.56) }); const hr = O.handR(-1.42, 0.16, 0.12), hl = O.handL(-1.42, 0.16, -0.12), m = ramp(g, 11.42, 11.62); sp = hr.lerp(hl, 0.5 * m).add(V(0.1 * (1 - m), 0, 0.2 * m)); sp.y = Math.max(0.42, sp.y); } }
    }
    if (cut === 'e') { const p = V(HX + 0.05, 3.42 + 0.05 * wob(g, 0.4), HZ + 1.75); reach(J, 'R', p.clone().add(V(-0.45, -0.3, -0.05)), { pole: [-0.9, -0.8, -0.4] }); reach(J, 'L', p.clone().add(V(0.45, -0.3, -0.05)), { pole: [0.9, -0.8, -0.4] }); sp = p.add(V(0, 0.12, 0.1)); spin = [0, 0.5 * Math.sin(g * 1.1), 0]; }
    if (cut === 'f') { const k = ramp(g, 13.75, 14.15), pk = O.pocketR(-0.7), a = V(HX - 0.5, 3.3, HZ + 1.5), h = a.clone().lerp(pk.clone().add(V(-0.12, 0.35, 0.1)), k); const back = ramp(g, 14.3, 14.6); reach(J, 'R', h, { pole: [-1, -0.2, -0.6], k: 1 - back }); if (g < 14.18) sp = h.clone().add(V(0, -0.1 - 0.3 * k, 0.32 * (1 - k))); }
    S.group.visible = !!sp; if (sp) { S.group.position.copy(sp); S.group.rotation.set(...spin); S.set({ glow: cut === 'a' ? 0.7 : glow, push: 0.012 + 0.02 * beat }); S.light.intensity *= front ? 0.3 : 1; S.halo.material.opacity *= front ? 0.6 : 1; }
    dust.set(g - 11.13, V(HX - 0.35, 0.05, HZ + 2.15)); pat.set(-1, V());

    // ---- camera ----
    if (cut === 'a') { rig(camera, [[3.9, { p: [15, 3.8, 72], l: [-1.0, 19.5, 0], f: 50, r: 0.015 }], [6.45, { p: [11.5, 4.8, 63], l: [-0.5, 17.5, 0], f: 49, r: 0 }]], g); P.dof(40, 0.0, 6, 0.6); }
    if (cut === 'b') { rig(camera, [[6.45, { p: [1.0, 1.35, 1.0], l: [-0.1, 2.9, 12], f: 54, r: 0.03 }], [8.12, { p: [0.55, 1.25, 1.7], l: [0.05, 2.55, 12], f: 50, r: 0.0 }]], g, { near: 0.1 }); P.dof(num([[6.45, 5.5], [7.1, 5.5], [7.6, 10.8]], g), 0.6, 8, 0.12); }
    if (cut === 'c') { rig(camera, [[8.12, { p: [2.9, 2.0, 11.2], l: [-0.1, 0.75, 6.8], f: 40, r: -0.03 }], [9.62, { p: [2.2, 1.55, 9.9], l: [-0.05, 0.75, 6.7], f: 37, r: 0 }]], g, { near: 0.1 }); P.dof(dist(camera, NEST), 0.8, 8, 0.12); }
    if (cut === 'd') { const dip = num([[10.93, 0], [11.13, 1.35, E.in2], [11.5, 1.2], [12.15, 0.45]], g); rig(camera, [[9.62, { p: [2.8, 4.2, 26.6], l: [0.2, 4.0 - dip, HZ], f: 37 }], [10.9, { p: [2.3, 4.0, 25.4], l: [0.2, 4.0 - dip, HZ], f: 36.5 }], [12.15, { p: [2.4, 3.4, 25.2], l: [0.2, 3.8 - dip, HZ], f: 37 }]], g, { shake: kick(g, 11.13, 0.3, 7) }); P.dof(dist(camera, [HX, 3.5, HZ + 1]), 0.45, 7, 0.16); }
    if (cut === 'e') { rig(camera, [[12.15, { p: [1.5, 4.5, 21.4], l: [HX, 4.25, HZ], f: 35 }], [13.72, { p: [1.1, 4.4, 20.2], l: [HX, 4.3, HZ], f: 34 }]], g); P.dof(dist(camera, [HX, 4.6, HZ + 0.6]), 0.6, 8, 0.14); }
    if (cut === 'f') { rig(camera, [[13.72, { p: [-3.6, 2.7, 24.6], l: [0.1, 3.1, HZ], f: 37, r: 0 }], [15.0, { p: [-3.2, 2.9, 24.0], l: [0.0, 3.2, HZ], f: 37, r: -0.02 }]], g, { shake: kick(g, 14.32, 0.12, 8) }); P.dof(dist(camera, [HX, 3, HZ + 0.6]), 0.45, 7, 0.16); }
    if (cut === 'g') { rig(camera, [[15.0, { p: [1.5, 1.1, 2.2], l: [0.4, 2.7, 14], f: 50, r: 0 }], [18.3, { p: [1.2, 1.5, 3.8], l: [0.3, 3.2, 14], f: 52, r: 0.03 }]], g, { near: 0.1 }); P.dof(num([[15.0, 14], [16.3, 18], [16.85, 6.4]], g), 0.75, 8, 0.14); }
  } };
