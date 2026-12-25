// Scene 2 (6.24 - 20.12): this morning. The little sister is gone; only her drawings, her crayons and an old map with a tiny waving girl are left.
// When the sun on the map sets, everybody inside turns to ink. Ohm touches the map - and it swallows him.
import { T0A } from './times.js';
import * as THREE from 'three';
import { createBedroom, ROOM } from './bedroom.js';
import { createMap, pathAt } from './map.js';
import { V, PI, rig, ohmActor, addPose, blendPose, idle, steps, num, pick, ramp, E, kick, smooth, mix, POSES, wob, clamp01, reach, hash } from './kit.js';
import { layMap, mapCam, mapWorld, inkRings } from './props.js';
import { inkSplash } from './cast.js';
const T0 = T0A.s2, [MX, MY, MZ] = ROOM.map;

export default { duration: T0A.s3 - T0, mood: 'day', setup(ctx) {
    const W = createBedroom(ctx), O = ohmActor(ctx, W.cs), M = createMap(ctx.scene, { w: 3.7, glow: 0.16, tone: 0xe0d2cc }); layMap(M, MX, MY, MZ, 0.1);
    const glow = new THREE.PointLight(0xffd890, 0, 16, 1.6); ctx.scene.add(glow); return { W, O, M, glow, rings: inkRings(ctx.scene), splash: inkSplash(ctx.scene, { count: 46, speed: 8, size: 0.2, seed: 8, up: 1.4 }) }; },
  update(t, { camera }, { W, O, M, glow, rings, splash }) {
    const g = T0 + t, P = W.post, J = O.joints, cut = pick([[0, 'a'], [7.32, 'a2'], [8.27, 'b'], [9.86, 'c'], [10.84, 'd'], [11.78, 'e'], [13.1, 'f'], [14.62, 'g'], [16.9, 'h'], [17.95, 'i'], [18.74, 'j']], g);
    // ---- the map ----
    const sun = num([[13.1, 0.03], [13.35, 0.04], [14.42, 1.03, E.in2]], g), warn = clamp01((g - 14.2) / 0.95), melt = ramp(g, 16.02, 16.85), pull = num([[18.86, 0], [19.72, 1, E.in2]], g), night = cut === 'f' || cut === 'g' ? ramp(g, 13.7, 14.45) : cut === 'h' ? 0.75 * (1 - ramp(g, 17.4, 17.9)) : 0;
    const ex = cut === 'f' || cut === 'g' || cut === 'e' ? [[330, 700, melt], [246, 905, clamp01(melt * 1.3 - 0.1)], [690, 640, clamp01(melt * 1.2 - 0.05)]] : null; const back = cut === 'h' || cut === 'i' || cut === 'j';
    const touch = 18.36, rip = Math.max(0, g - touch), swirl = g > touch ? Math.min(1, rip * 1.4) : 0; M.group.position.y = MY + 0.16 * swirl; M.bend(g, { k: 0.015, flap: 0.002 + 0.012 * swirl * (1 - ramp(g, 19.8, 20.1)) });
    M.paint({ t: g, sun: back ? 0.06 : sun, girl: 1, warn: back ? 1 : warn, exp: back ? [[330, 700, 1], [246, 905, 1], [690, 640, 1]] : ex, me: g > 19.8 ? 0.03 : null, extra: swirl > 0 && g < 19.9 ? (q) => { q.save(); q.translate(512, 830); q.lineCap = 'round'; for (let i = 0; i < 7; i++) { q.strokeStyle = i % 2 ? '#0c0810' : '#2a1a24'; q.lineWidth = 34 * swirl; q.beginPath(); for (let k = 0; k <= 40; k++) { const u = k / 40, a = i / 7 * 6.283 + u * 4.6 - g * 9, r = 20 + u * 420 * swirl; q.lineTo(Math.cos(a) * r, Math.sin(a) * r * 1.1); } q.stroke(); } q.fillStyle = '#050308'; q.beginPath(); q.ellipse(0, 0, 110 * swirl, 124 * swirl, 0, 0, 7); q.fill(); q.restore(); } : null }); const C = mapWorld(M, 512, 830, 0.02);
    rings.set(g - touch, C.clone().add(V(0, 0.03, 0)), 3.2, 0.8); splash.set(g - 19.7, C.clone().add(V(0, 0.2, 0)), 0.75, 0.05);
    // ---- Ohm ----
    const kneel = { hipL: [-1.35, 0, 0.12], kneeL: [2.2, 0, 0], hipR: [-0.5, 0, -0.1], kneeR: [1.9, 0, 0], hipsY: -1.45, torso: [0.42, 0, 0], head: [0.42, 0, 0], shoulderL: [-0.5, 0, 0.18], elbowL: [-0.4, 0, 0], shoulderR: [-0.5, 0, -0.18], elbowR: [-0.4, 0, 0] };
    let x = 7.6, z = -8, ry = -0.5, y = 0, pose = addPose(POSES.relaxed, idle(g)), exx = 'neutral'; W.box.set((i) => i === 0);
    if (cut === 'a') { const d = num([[6.3, 0], [7.4, 5.2, E.out]], g), k = 1 - ramp(g, 7.0, 7.4); z = -13.4 + d; x = 8.7 - d * 0.16; ry = -0.18; pose = addPose(addPose(steps(d, { amount: k }), idle(g)), { head: [0.02, num([[6.7, 0.3], [7.0, -0.55], [7.32, -0.6]], g), 0] }); exx = 'neutral'; }
    if (cut === 'a2') { const d = num([[7.32, 0], [7.8, 1.5, E.out]], g); x = -3.2 - d * 0.5; z = 1.2 + d * 0.65; ry = -0.86; pose = addPose(addPose(steps(d, { amount: 1 - ramp(g, 7.55, 7.8) }), idle(g)), { head: [0.12, 0.35 * Math.sin((g - 7.5) * 5) * ramp(g, 7.6, 7.8), 0], shoulderL: [0, 0, 0.1 * ramp(g, 7.7, 8.0)] }); exx = 'sad'; }
    if (cut === 'd' || back || cut === 'h') { x = MX + 0.05; z = MZ + 3.35; ry = PI; pose = addPose(kneel, idle(g, 1.2)); if (cut === 'd') pose = addPose(pose, { head: [-0.42, 0.1 * wob(g, 0.5), 0], torso: [-0.12, 0, 0] }); exx = cut === 'h' ? (g < 17.35 ? 'scared' : 'determined') : cut === 'd' ? 'surprised' : 'determined'; if (cut === 'h') pose = addPose(pose, { head: [-0.12 * ramp(g, 17.3, 17.6), 0.1 * wob(g, 0.4), 0] }); }
    if (cut === 'i') exx = g < touch ? 'determined' : 'surprised'; if (cut === 'j') exx = 'surprised';
    if (cut === 'b' || cut === 'c' || cut === 'e' || cut === 'f' || cut === 'g') O.hide(); else if (cut === 'j') {                                                     // pulled in, arm first, spinning
      const k = pull, sh = Math.min(1, Math.max(0, g - 18.74) * 6) * (1 - k), s = Math.max(0.02, 1 - k * 0.97), at = V(mix(x, C.x, smooth(k)), mix(2.4, 0.3, k * k) + 1.5 * Math.sin(k * PI) * (1 - k * 0.4), mix(z - 0.3, C.z, smooth(k))); if (k < 1) { O.air(g, at, 0.5 + 2.1 * smooth(k * 1.5) + 0.05 * Math.sin(g * 60) * sh, PI + k * k * 13, 0.2 * Math.sin(g * 50) * sh, blendPose(addPose(kneel, { shoulderR: [-1.6, 0, 0], head: [-0.7, 0, 0] }), { shoulderL: [-2.6, 0, 0.5], shoulderR: [-3.0, 0, -0.15], hipL: [-0.3, 0, 0.25], hipR: [0.35, 0, -0.25], kneeL: [0.5, 0, 0], kneeR: [0.9, 0, 0], head: [-0.5, 0, 0] }, smooth(k * 2.4)), 'surprised', { h: 2.6, blink: false, s }); O.ohm.root.scale.set(s * (1 - 0.3 * k), s * (1 + 0.5 * Math.sin(k * PI)), s * (1 - 0.3 * k)); } else O.hide();
    } else { O.place(g, x, z, ry, pose, exx, { y, blink: cut !== 'i' }); if (cut === 'h' || cut === 'i') { const k = cut === 'i' ? num([[17.95, 0.35], [18.16, 0.55], [touch, 1, E.in2]], g) : 0.45 * ramp(g, 17.45, 17.92); reach(J, 'R', V(mix(x + 0.9, C.x + 0.05, k), mix(1.9, 0.42, k), mix(z - 1.4, C.z, k)), { k: Math.min(1, k * 1.6 + 0.1) }); } }
    // ---- light ----
    const cp = pull * (1 - ramp(g, 19.75, 20)), room = cut === 'j' ? 1 - 0.25 * cp : 1 - 0.55 * night; glow.position.set(C.x, 1.6, C.z - 0.4); glow.intensity = (cut === 'h' ? 7 + 1.4 * wob(g, 1.7) : 0) + 11 * kick(g, touch, 1, 3) + (cut === 'j' ? 12 * cp : 0); W.L.focus(cut === 'a' ? 2 : MX, cut === 'a' ? 0 : MZ, cut === 'a' || cut === 'a2' || cut === 'b' ? 22 : 12);
    // ---- cameras ----
    if (cut === 'a') rig(camera, [[6.24, { p: [1.2, 5.0, 1.6], l: [8.0, 3.8, -11], f: 40 }], [7.32, { p: [2.4, 4.7, -0.6], l: [8.0, 3.8, -10], f: 40 }]], g);
    if (cut === 'a2') rig(camera, [[7.32, { p: [1.9, 7.6, -8.2], l: [-8.9, 1.5, 6.5], f: 46 }], [8.27, { p: [1.0, 7.2, -7.2], l: [-9.3, 1.7, 6.9], f: 43 }]], g);
    if (cut === 'b') rig(camera, [[8.27, { p: [3.4, 4.6, 3.6], l: [2.2, 4.7, -11], f: 46 }], [9.86, { p: [-3.2, 4.7, 1.0], l: [-3.3, 4.7, -11], f: 46 }]], g, { ease: E.out });
    if (cut === 'c') rig(camera, [[9.86, { p: [4.6, 4.7, 4.0], l: [4.0, 0.2, 0.2], f: 40 }], [10.84, { p: [2.7, 3.4, 3.6], l: [2.95, 0.2, 0.7], f: 38 }]], g, { ease: E.out });
    if (cut === 'd') rig(camera, [[10.84, { p: [-3.8, 5.2, -5.0], l: [-0.6, 1.9, 3.4], f: 44 }], [11.78, { p: [-2.7, 4.7, -3.6], l: [-0.7, 1.6, 3.2], f: 43 }]], g);
    if (cut === 'e') { const k = ramp(g, 11.78, 12.9); mapCam(camera, M, { px: mix(520, 590, k), py: mix(600, 505, k), d: mix(4.0, 1.75, k), f: 44, lean: 0.22, roll: mix(0.05, -0.03, k), t: g }); }
    if (cut === 'f') { const k = ramp(g, 13.1, 14.6); mapCam(camera, M, { px: 512, py: mix(600, 560, k), d: mix(7.6, 7.0, k), f: 44, lean: 0.12, t: g }); }
    if (cut === 'g') { const k = ramp(g, 15.6, 16.7); mapCam(camera, M, { px: mix(512, 430, k), py: mix(560, 760, k), d: mix(7.0, 3.9, k), f: 44, lean: 0.12, roll: -0.04 * k, t: g }); }
    if (cut === 'h') rig(camera, [[16.9, { p: [MX + 1.0, 1.25, MZ - 2.6], l: [MX + 0.1, 3.35, z], f: 42 }], [17.95, { p: [MX + 0.8, 1.35, MZ - 1.7], l: [MX + 0.1, 3.3, z], f: 41 }]], g);
    if (cut === 'i') rig(camera, [[17.95, { p: [MX - 3.4, 2.3, MZ - 2.7], l: [MX + 0.3, 1.0, MZ + 1.2], f: 40 }], [18.74, { p: [MX - 2.8, 1.9, MZ - 2.0], l: [MX + 0.1, 0.7, MZ + 1.0], f: 38 }]], g, { shake: 0.03 * kick(g, touch, 1, 4) });
    if (cut === 'j') { const k = num([[19.72, 0], [20.12, 1, E.in2]], g); rig(camera, [[18.74, { p: [-3.4, 5.6, -8.6], l: [MX + 0.1, 2.0, MZ + 1.2], f: 47 }], [19.72, { p: [-2.6, 5.4, -6.6], l: [C.x, 1.4, C.z], f: 47 }]], g, { shake: 0.05 * cp + 0.05 * kick(g, 19.7, 1, 6) }); if (k > 0) { camera.position.lerp(V(C.x, 0.6, C.z - 0.4), k); camera.lookAt(C.x, 0, C.z); camera.updateMatrixWorld(true); } }
    W.update(g, camera, { door: cut === 'a' ? ramp(g, 6.24, 6.75) : 1, dim: room, exp: cut === 'f' || cut === 'g' ? 1.02 : 1, bulb: cut === 'j' ? 1 - 0.6 * cp : 1, win: 1 - 0.6 * night, shaft: 0.07 * (1 - night) });
    // things in the room are pulled along
    W.bear.position.y = 2.3 + 0.5 * Math.max(0, Math.sin(clamp01((g - 19.0) / 0.7) * PI)); const D = (d, k = 0.9, b = 0.1) => P.dof(d, k, 9, b); if (cut === 'a' || cut === 'a2') P.dof(0, 0); else if (cut === 'h') D(camera.position.distanceTo(O.headAt(0.5, 0.6)), 1.0, 0.05); else if (cut === 'i') D(4.4, 0.9, 0.14); else P.dof(0, 0);
    P.u.shock.value.set(0.5, 0.5, Math.max(0, g - 19.7) * 1.7, g > 19.7 ? 0.9 * kick(g, 19.7, 1, 4) : 0); P.u.zoom.value.z = cut === 'j' ? 0.25 * cp : 0; const fl = Math.max(ramp(g, 19.95, 20.11), 0.2 * kick(g, touch, 1, 9) * (cut === 'i' ? 1 : 0)); P.flash(fl, fl > 0.5 || g > 19.9 ? [0.95, 0.84, 0.6] : [1, 0.95, 0.8]); void pathAt; void hash;
  } };
