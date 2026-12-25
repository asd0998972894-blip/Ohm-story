// Scene 5 (34.12 - 43.95): Ohm runs for his life over the old rope bridge, cuts the ropes, the bridge falls into the ravine.
// On the map the red prints stop at the edge - and never move again.
import { T0A } from './times.js';
import * as THREE from 'three';
import { createRavine, createAxe, GAP } from './ravine.js';
import { createMap, pathAt, EDGE } from './map.js';
import { V, PI, rig, reach, ohmActor, addPose, blendPose, idle, steps, num, pick, ramp, E, kick, smooth, mix, POSES, wob, clamp01, hash, clearOf } from './kit.js';
import { holdMap, mapCam, eyesOnly } from './props.js';
import { createShadow } from './cast.js';
import { mistWall } from './jungle.js';
import { sparkBurst, dustRing } from './fx.js';
const T0 = T0A.s5, C1 = 36.44, C2 = 37.0, DROP = 37.6;

export default { duration: T0A.s6a - T0, mood: 'day', setup(ctx) {
    const W = createRavine(ctx, { seed: 9, keep: clearOf([[-12, -9.5, 6], [-8, -12.5, 5], [11, -8, 6], [8, -12, 5], [0, -24, 7], [-2, -30, 6], [3, -21, 5], [28, -8, 7], [24, -4, 6], [0, 30, 4], [3, -33, 8], [2, -27, 5]]) }), O = ohmActor(ctx, W.cs), M = createMap(ctx.scene, { w: 2.35, glow: 0.24, tone: 0xe4d2ca }), S = createShadow(ctx.scene, { scale: 3.7 }), mist = mistWall(ctx.scene, { w: 130, h: 50, color: [1.0, 0.7, 0.3] }), axe = createAxe();
    const hold = new THREE.Group(); hold.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, -0.66, -0.75), V(0, -0.75, 0.66), V(-1, 0, 0))); hold.position.set(0, -1.12 - 0.75 * 0.85, 0.1 + 0.66 * 0.85); hold.scale.setScalar(0.9); O.joints.elbowR.add(hold); hold.add(axe); const rest = createAxe(); ctx.scene.add(rest); return { W, O, M, S, mist, axe, rest, sp: [1, 2].map((s) => sparkBurst(ctx.scene, { count: 34, color: 0xffe0a0, size: 0.2, speed: 11, life: 0.6, gravity: 12, seed: s })), dust: dustRing(ctx.scene, { count: 20, color: 0xe0b880, reach: 3.6, size: 0.3 }) }; },
  update(t, { camera }, { W, O, M, S, mist, axe, rest, sp, dust }) {
    const g = T0 + t, P = W.post, J = O.joints, cut = pick([[0, 'a'], [35.0, 'b'], [36.14, 'c'], [36.74, 'c2'], [37.42, 'd'], [39.02, 'e'], [41.3, 'f'], [42.92, 'g']], g);
    const br = { sway: 1 + 0.8 * kick(g, 36.0, 1, 1), feet: [], tilt: g > C1 ? g - C1 : null, cut: g > DROP ? g - DROP : null };
    // ---- the run ----
    let x = 0, z = -17, ry = PI, y = 0.05, pose = idle(g), ex = 'scared'; const rz = num([[34.12, 33], [35.0, 15.5, E.lin], [36.16, -15.6, E.lin]], g);
    if (cut === 'a' || cut === 'b') { z = rz; x = 0.25 * Math.sin(g * 3); if (Math.abs(z) < GAP) { br.feet = [[z, 1.3 + 0.7 * Math.abs(Math.sin(g * 11))]]; br.sway = 2.2; } y = Math.abs(z) < GAP + 0.3 ? W.bridge.height(z, g, br) : 0.05; pose = addPose(steps(33 - z, { run: true }), { head: [0.05, 0.2 * Math.sin(g * 2.6), 0], shoulderL: [-0.2, 0, 0.1], shoulderR: [-0.2, 0, -0.1] }); }
    if (cut === 'b') { const back = ramp(g, 35.35, 35.55) * (1 - ramp(g, 35.75, 35.95)); pose = addPose(pose, { head: [0, 0.9 * back, 0], torso: [0, 0.25 * back, 0] }); }
    const chop = cut === 'c' || cut === 'c2' || cut === 'd'; if (chop) {                                      // two chops: the rope on the left post, then the one on the right
      const two = cut !== 'c', hit = two ? C2 : C1; x = two ? 2.35 : -2.35; z = -17.15; y = 0.05; const lift = two ? num([[36.74, 0.75], [36.84, 1, E.out], [C2, 0, E.in2], [37.4, 0], [37.75, 0.1]], g) : num([[36.14, 0.35], [36.3, 1, E.out], [C1, 0, E.in2], [36.74, 0.12]], g), sq = kick(g, hit, 1, 8), wind = ramp(lift, 0.3, 1); ry = two ? 0.06 : -0.06;
      pose = addPose({ shoulderR: [mix(-0.92, -2.75, lift), 0.1, -0.12], shoulderL: [mix(-0.92, -2.75, lift), -0.1, 0.12], elbowR: [mix(-0.12, -0.9, lift), 0, 0], elbowL: [mix(-0.25, -1.0, lift), 0, 0], torso: [mix(0.4, -0.24, lift), 0, 0], head: [mix(-0.2, 0.16, lift), 0, 0], hipL: [-0.55 + 0.25 * wind, 0, 0.12], hipR: [0.34, 0, -0.12], kneeL: [0.5 - 0.3 * wind, 0, 0], kneeR: [0.3, 0, 0], hipsY: -0.14 - 0.16 * sq }, idle(g)); ex = 'determined';
      if (g > 37.42) { const k = ramp(g, 37.42, 37.75); pose = blendPose(pose, addPose({ ...POSES.alert, shoulderR: [-0.3, 0, -0.2], elbowR: [-0.5, 0, 0] }, idle(g)), k); pose = addPose(pose, { head: [0.25 * k, 0, 0] }); ex = 'surprised'; } }
    if (cut === 'e' || cut === 'f') { z = -19; ry = PI + (cut === 'f' ? PI : 0); pose = addPose(POSES.relaxed, idle(g, 1.5)); if (cut === 'f') { const sigh = Math.sin(clamp01((g - 41.55) / 1.0) * PI), wipe = num([[41.9, 0], [42.15, 1], [42.55, 1], [42.85, 0]], g); pose = addPose(pose, { torso: [-0.1 * sigh, 0, 0], head: [mix(0.36, 0.02, ramp(g, 41.35, 41.65)) + 0.12 * ramp(g, 42.0, 42.3), 0, 0], hipsY: 0.05 * sigh }); if (wipe > 0) pose = blendPose(pose, { ...pose, shoulderR: [-2.25, 0.2, -0.45], elbowR: [-1.95, 0, 0] }, wipe); ex = g < 41.75 ? 'thinking' : 'happy'; } }
    if (cut === 'g') { const d = (g - 42.92) * 5.4; z = -20 - d; ry = PI; pose = addPose(steps(d), { head: [0.02, 0.1, 0] }); ex = 'happy'; y = 0.33; }
    O.place(g, x, z, ry, pose, ex, { y, blink: cut === 'f' }); if (cut === 'e') holdMap(O, M, {}); else if (cut === 'f') holdMap(O, M, { at: [0.45, 0.35, 1.5], tilt: 1.35, roll: -0.15, hands: ramp(g, 41.9, 42.1) > 0 ? 'L' : 'LR' }); else M.group.visible = false; eyesOnly(O, cut === 'e');
    axe.visible = chop; if (chop) { axe.updateWorldMatrix(true, false); reach(J, 'L', axe.localToWorld(V(0, -0.35, 0)), { k: g > 37.42 ? 1 - ramp(g, 37.42, 37.6) : 1 }); } rest.visible = !axe.visible; rest.position.set(-2.4, 1.6, -15.2); rest.rotation.set(0.25, 0.4, 0.25); rest.scale.setScalar(0.9);
    M.bend(g, { k: 0.12 }); const red = num([[39.02, 0.36], [39.94, EDGE - 0.012, E.lin]], g); M.paint({ t: g, sun: 0.52, me: 0.735, red, girl: 1, bridge: 0, step: 0.04 });
    sp[0].set(g - C1, V(-2.55, 3.2, -13.9)); sp[1].set(g - C2, V(2.55, 3.2, -13.9)); dust.set(g - 36.15, V(-2.35, 0.05, -16.8), 0.8);
    // ---- the follower, far away on the other side ----
    const far = cut === 'g' ? 1 : 0; S.root.position.set(5.0, -0.3, 44); S.root.rotation.set(0, PI, 0); S.setPose({ shoulderL: [0.05, 0, 0.14], shoulderR: [0.05, 0, -0.14], head: [0.12, 0, 0] }); S.set(far, 0.2, g); mist.set(g, cut === 'g' ? 0.3 : cut === 'a' ? 0.2 : 0.1, 0, 12, 54, camera);
    // ---- cameras ----
    if (cut === 'a') rig(camera, [[34.12, { p: [1.6, 2.6, 6.5], l: [0, 3.4, 30], f: 46 }], [35.0, { p: [1.2, 2.5, 3.0], l: [0.1, 3.0, 16], f: 48 }]], g, { shake: 0.05 });
    if (cut === 'b') rig(camera, [[35.0, { p: [19, 5.6, rz * 0.4 + 6], l: [0, 1.4, rz - 1.5], f: 46 }], [36.14, { p: [16, 4.6, rz * 0.4 - 1], l: [0, 1.6, rz - 1.0], f: 44 }]], g, { shake: 0.03 });
    if (cut === 'c') rig(camera, [[36.14, { p: [-13.2, 3.9, -9.0], l: [-2.3, 3.25, -15.75], f: 43 }], [36.74, { p: [-12.2, 3.5, -9.7], l: [-2.3, 3.1, -15.6], f: 42 }]], g, { shake: 0.16 * kick(g, C1, 1, 8) });
    if (cut === 'c2') rig(camera, [[36.74, { p: [11.4, 2.0, -7.9], l: [2.3, 3.45, -15.6], f: 45 }], [37.42, { p: [11.8, 2.1, -7.7], l: [2.1, 3.1, -15.3], f: 46 }]], g, { shake: 0.2 * kick(g, C2, 1, 7) });
    if (cut === 'd') rig(camera, [[37.42, { p: [25, 8.5, -15], l: [0, -1.5, -1], f: 56 }], [39.02, { p: [24, 6.5, -13], l: [0, -9.5, 5], f: 58 }]], g, { shake: 0.08 * kick(g, DROP + 0.95, 1, 4) });
    if (cut === 'e') { const k = ramp(g, 39.9, 41.2), u = mix(0.43, EDGE + 0.012, ramp(g, 39.02, 40.0)), [ax, ay] = pathAt(u); mapCam(camera, M, { px: ax - 8, py: ay + 6, d: mix(2.0, 1.3, k), f: 48, lean: mix(0.42, 0.24, k), side: mix(0.14, -0.05, k), roll: -0.04, t: g }); }
    if (cut === 'f') rig(camera, [[41.3, { p: [1.5, 4.7, -12.0], l: [0.1, 4.1, -19], f: 38 }], [42.92, { p: [0.9, 4.7, -13.0], l: [0.1, 4.3, -19], f: 37 }]], g);
    if (cut === 'g') rig(camera, [[42.92, { p: [3.0, 3.4, -33.5], l: [-0.4, 5.0, 10], f: 40 }], [43.95, { p: [2.7, 3.6, -33.0], l: [-0.3, 5.6, 10], f: 37 }]], g);
    const wide = cut === 'b' || cut === 'd'; W.L.focus(0, cut === 'a' ? 20 : cut === 'g' ? -14 : z, wide ? 40 : 24, { y: wide ? -4 : 0 }); W.update(g, camera, { b: 'late', k: 0.45 + 0.2 * ramp(g, 41, 43), dusk: 0.15, br, fog: wide ? 0.8 : 1, gust: 0.3, shaft: 0.12 });
    if (cut === 'e') P.dof(camera.position.distanceTo(M.group.position), 1.2, 9, 0.2); else if (cut === 'f') P.dof(camera.position.distanceTo(O.headAt(0.5, 0.6)), 0.8, 9, 0.08); else P.dof(0, 0); P.u.zoom.value.z = 0; void hash; void smooth; void wob;
  } };
