// Scene 3 (18.3 - 36.7): a sunny morning, and nothing stays down. Coffee, uncle, cars, people, the cat... but not Ohm.
import * as THREE from 'three';
import { createStreet, ohmActor, makePerson, WHO, rig, num, pick, ramp, dist, E, V, PI, wob, HOP, kick, hover, stand, personAt, smooth, mix, CROWD, CARS } from './world.js';
import * as F from '../../lib/floatworld.js';
import * as T from '../../lib/toonworld.js';
import { sparkBurst, dustRing } from './fx.js';
const T0 = 18.3, UX = 14.8, UZ = 7.5;                                     // uncle's place on the pavement
export default { duration: 18.4, mood: 'day', setup(ctx) {
    const { scene } = ctx, crowd = CROWD.filter((p) => !(p.x > 10 && p.z > -12 && p.z < 30)), W = createStreet(ctx, { storm: false, crowd, cars: CARS.map((c, i) => (i === 0 ? { ...c, keep: true } : c)), sky: { sunDir: [0.42, 0.34, -0.84] } }), O = ohmActor(ctx, W);
    const U = makePerson(WHO.uncle); scene.add(U.root); const C = F.coffee(); scene.add(C.cup, C.air); C.cup.scale.setScalar(0.95);
    // the hole in the clouds, far above the town
    const cl = []; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, q = 62 + (i % 3) * 26; cl.push([Math.cos(a) * q, 178 + (i % 4) * 9, Math.sin(a) * q, 20 + (i % 5) * 4]); } const clouds = F.puffClouds(scene, cl, { seed: 9 });
    const spark = sparkBurst(scene, { count: 40, color: 0xfff2b0, size: 7, speed: 26, life: 0.7, gravity: 0, intensity: 5 }), glint = T.glowSprite(scene, { color: 0xffffff, size: 20, intensity: 4 }), ring = dustRing(scene, { count: 46 });
    return { W, O, U, C, clouds, spark, glint, ring, A2: ctx.actions };
  },
  update(t, { camera, actions: A, stage }, { W, O, U, C, clouds, spark, glint, ring }) {
    const g = T0 + t, P = W.post, cut = pick([[0, 'a'], [21.45, 'b'], [23.68, 'c'], [24.58, 'd'], [25.36, 'e'], [26.75, 'f'], [30.08, 'g'], [31.02, 'h'], [31.95, 'i'], [33.4, 'j'], [35.08, 'k']], g), idl = A.idle(g, 1);
    const up = num([[23.5, 0], [24.5, 0.16, E.in2], [26.7, 0.5, E.lin], [33.4, 0.9, E.lin], [36.7, 1.25, E.lin]], g);
    W.L.focus(cut === 'a' || cut === 'b' ? 13 : cut === 'e' ? -2 : 0, cut === 'a' || cut === 'b' ? 6 : -8, cut === 'a' || cut === 'b' ? 22 : 54, cut === 'a' || cut === 'b' ? { dir: [-14, 26, 22] } : undefined);
    const red = W.cars[0], lift = Math.max(0, g - 23.74);
    W.update(g, { up, sun: 0, spin: 0.05, twist: num([[33, 0.4], [36.7, 1.4]], g), bench: g < 23.7 ? [16.6, 0, 1.2, 0, -PI / 2, 0] : null,
      itemFn: (o) => ((Math.abs(o.x) < 10 && o.z > 1) || (cut === 'd' && o.type === 'umbrella' && o.x > 9 && o.z > -34) ? [0, -90, 0, 0, 0, 0, 0.01] : null),
      personFn: (q, i) => { if (cut !== 'j' || q.p.x !== -1.2) return null; const u = (g - 33.4) / 1.22; if (u > 1) return false; hover(q, V(3 + 3 * Math.sin(u * 2), mix(74, 170, E.in2(u) * 0.6 + u * 0.4), -4 - 2 * u), 0.7 + u, g * 0.9, 0.4, F.floatPose(g * 1.4, 0.1, 'flail'), 'wow'); return true; },
      ground: (q, i) => { const a = g * 1.0 + q.p.ph * 9; return { pose: A.addPose({ shoulderR: [-0.6 + Math.sin(a * 2.3) * 0.25, 0, -0.2], elbowR: [-1.1, 0, 0], shoulderL: [-0.1, 0, 0.12], elbowL: [-0.3, 0, 0], head: [0, Math.sin(a * 0.6) * 0.3, 0] }, A.idle(a, 1.3)), expr: 'smile' }; },
      carFn: (c, i) => { if (cut === 'j' && i === 3) { const u = (g - 33.4) / 1.7; return { p: V(-9 - 3 * u, 60 + 66 * u, -12), r: [0.5 + u, u * 1.4, 0.6] }; } if (i || g > 24.7) return null; const y = 1.4 * lift + 7.6 * lift * lift; return { p: V(c.x + 1.6, y, c.z + 6), r: [-0.24 * smooth(lift / 0.5) + 0.1 * lift, 0.25 + 0.3 * lift, 0.16 * lift] }; } });

    // ---- uncle and his coffee ----
    const show = cut === 'a' || cut === 'b'; U.root.visible = C.cup.visible = show || cut === 'e'; C.air.visible = show && g > 19.93; const uy = Math.max(0, g - 22.72), rise = uy > 0 ? 0.5 * uy + 4.4 * uy * uy : 0;
    if (show) {
      const sip = ramp(g, 18.4, 19.5), gasp = ramp(g, 20.0, 20.3), fl = ramp(g, 22.6, 23.0), cupPose = { shoulderR: [-1.22 - 0.1 * sip, 0.42, 0.0], elbowR: [-1.12, 0, 0], shoulderL: [0.05, 0, 0.12], elbowL: [-0.3, 0, 0], head: [0.1 * sip - 0.12 * gasp, -0.08 * gasp, 0] }, eyes = num([[20.0, 0.0], [21.3, -0.42], [22.6, -0.5]], g);
      let pose = A.addPose(A.blendPose(cupPose, { ...cupPose, shoulderL: [-0.9, 0, 0.75], elbowL: [-0.9, 0, 0], torso: [-0.1, 0, 0] }, gasp), { head: [eyes * gasp, 0, 0], ...(({ head, ...r }) => r)(idl) }); pose = A.blendPose(pose, { ...F.floatPose(g * 1.5, 0.3, 'flail'), shoulderR: [-1.7 + Math.sin(g * 9) * 0.3, 0.3, 0], elbowR: [-0.8, 0, 0] }, fl);
      const h = 3.0 * U.scale; if (g < 22.72) stand(U, g, UX, UZ, -0.55, pose, g < 20.05 ? 'smile' : 'wow'); else hover(U, V(UX - uy * 0.4, h + rise, UZ), -0.25 * uy, -0.55 + uy * 0.5, 0.35 * uy, pose, 'wow'); W.cs.set(W.extraShadow, UX, UZ, 3.4, rise);
      const hand = personAt(U, 'elbowR', 0, -0.95, 0.5), tilt = g < 22.7 ? 0 : uy * 0.7; C.cup.position.copy(hand).add(V(-0.08, -0.25, 0.1)); C.cup.rotation.set(0, 0.9, tilt); C.inside.visible = g < 20.02;
      const cu = clamp((g - 19.95) / 1.5), ca = C.cup.position.clone().add(V(0, 0.72 + 2.15 * E.out(cu) * 0.9 + 0.1 * wob(g, 0.35), 0)).add(V(-0.45 * cu, 0, 0.5 * cu)).add(V(0, uy * 1.2, 0)); C.air.position.copy(ca); C.update(g, { wobble: 0.05 + 0.13 * cu, spread: Math.max(0, (cu - 0.25)) * 1.2, stretch: num([[19.95, 0.55], [20.15, 1.7, E.out], [20.7, 0.86], [21.2, 1.06], [21.6, 1]], g) }); C.air.scale.setScalar(0.8 * clamp((g - 19.95) / 0.14 + 0.35));
    } else if (cut === 'e') { hover(U, V(UX - 1.5, 7 + (g - 25.3) * 4, UZ - 6), 0.3, g * 0.4, 0.5, F.floatPose(g, 0.4, 'flail'), 'wow'); C.cup.position.set(UX - 4, 11 + (g - 25) * 4, UZ - 8); C.cup.rotation.set(0.6, g, 0.8); }
    clouds.update(g, (o) => { const a = g * 0.05, c = Math.cos(a), s = Math.sin(a); return [o.x * c - o.z * s, o.y, o.x * s + o.z * c, o.s]; }); clouds.meshes.forEach((m) => { m.visible = cut === 'j'; });

    // ---- the cat drifts past, fast asleep ----
    const cat = W.cat; cat.group.visible = cut === 'f' || cut === 'g' || cut === 'e'; const cx = num([[26.75, -7.6], [27.6, -4.0, E.lin], [29.4, 3.9, E.lin], [30.4, 8.4, E.lin]], g); if (cat.group.visible) { cat.group.scale.setScalar(1.18); if (cut === 'e') cat.group.position.set(6, 16, 12); else cat.group.position.set(cx + 0.2, 4.55 + 0.25 * wob(g, 0.4), 10.4); cat.group.rotation.set(0.12 + 0.1 * wob(g, 0.23), 0.12 + 0.16 * wob(g, 0.17, 1), 0.2 * wob(g, 0.21, 2) - 0.08, 'YXZ'); cat.update(g, { snore: 1 }); }

    // ---- Ohm ----
    let x = 3, z = 5, y = 0, ry = 0.02, ex = 'surprised', pose = A.POSES.alert, land = 0;
    if (cut === 'f' || cut === 'g') {
      const f = clamp((cx + 6) / 12), hy = mix(-0.62, 0.62, f), dead = g > 28.95; pose = A.addPose(A.blendPose(A.POSES.alert, A.POSES.relaxed, ramp(g, 28.7, 29.2)), { ...idl, head: [dead ? 0.05 : -0.04, hy, dead ? 0.05 : 0] }); ex = dead ? 'neutral' : 'surprised';
      if (g > 29.9) { const k = ramp(g, 30.1, 30.5), d = ramp(g, 30.55, 30.95); pose = A.addPose(A.blendPose(A.POSES.relaxed, { shoulderL: [-1.0, -0.2, 0.25], shoulderR: [-1.0, 0.2, -0.25], elbowL: [-1.25, 0, 0], elbowR: [-1.25, 0, 0] }, k), { ...idl, head: [0.1 + 0.32 * k + 0.1 * d, hy * (1 - k), 0] }); ex = 'thinking'; }
    } else if (cut === 'h') { const tap = Math.max(0, Math.sin((g - 31.1) * 13)) * (g > 31.15 && g < 31.75 ? 1 : 0); pose = A.addPose({ ...A.POSES.relaxed, footR: [-0.42 * tap, 0, 0] }, idl); }
    else if (cut === 'i') {                                                 // he tries it himself: crouch, jump... and lands like a safe
      const c = ramp(g, 32.0, 32.28) * (1 - ramp(g, 32.3, 32.42)), air = g > 32.34 && g < 32.92; y = HOP(g, 32.34, 3.5, 0.58); land = g >= 32.92 ? Math.exp(-(g - 32.92) * 5.5) : 0; const sq = Math.max(c, land * 1.05);
      pose = A.addPose(A.blendPose(A.POSES.relaxed, A.POSES.crouch, Math.min(1, sq)), idl); if (air) pose = A.blendPose(pose, { shoulderL: [-0.4, 0, 2.3], shoulderR: [-0.4, 0, -2.3], hipL: [-0.5, 0, 0.12], hipR: [-0.2, 0, -0.12], kneeL: [0.9, 0, 0], kneeR: [0.7, 0, 0], head: [-0.3, 0, 0] }, 0.9); ex = air ? 'happy' : g < 32.34 ? 'determined' : 'surprised'; if (land > 0.02) pose.shoulderL = [-0.3, 0, 0.5 + 0.7 * land], pose.shoulderR = [-0.3, 0, -0.5 - 0.7 * land];
    } else if (cut === 'j' || cut === 'k') { const lookUp = cut === 'j' ? -0.62 : num([[35.08, -0.5], [35.9, -0.46], [36.15, -0.12], [36.7, -0.06]], g), gulp = kick(g, 36.2, 0.12, 6); pose = A.addPose({ ...A.POSES.alert, shoulderL: [-0.3, 0, 0.32], shoulderR: [-0.3, 0, -0.32] }, { ...idl, head: [lookUp + gulp, 0.08 * wob(g, 0.3), 0], torso: [-0.05, 0, 0] }); ex = 'scared'; }
    else pose = A.addPose({ ...A.POSES.alert, head: [-0.3, 0, 0] }, idl);
    O.ohm.root.visible = !show && cut !== 'c' && cut !== 'd'; O.place(g, x, z, ry, pose, ex, { y, blink: cut !== 'k' || g < 35.9 }); if (!O.ohm.root.visible) W.cs.set(0, 0, -999, 0.01); ring.set(g - 32.92, V(3, 0.1, 5));

    // ---- something reaches the hole in the clouds and is gone ----
    const gone = 34.62, hp = V(3 + 4 * Math.sin(1.4), 176, -6), gl = g > gone ? Math.exp(-(g - gone) * 5) * ramp(g, gone, gone + 0.05) : 0; glint.visible = cut === 'j' && gl > 0.01; glint.position.copy(hp); glint.scale.setScalar(34 * gl); glint.material.rotation = g * 2; spark.set(cut === 'j' ? g - gone : -1, hp, stage.height);

    // ---- camera ----
    if (cut === 'a') { rig(camera, [[18.3, { p: [6.6, 4.3, 21.5], l: [14.9, 5.6, 6.5], f: 40 }], [19.7, { p: [9.6, 4.6, 16.6], l: [14.9, 4.85, 7.2], f: 34 }], [21.45, { p: [10.4, 4.9, 15.2], l: [14.75, 5.5, 7.5], f: 33 }]], g); P.dof(dist(camera, [UX, 4.6, UZ]), 0.75, 8, 0.08); }
    if (cut === 'b') { rig(camera, [[21.45, { p: [9.2, 0.9, 16.4], l: [15.0, 3.2, 6.6], f: 46, r: -0.03 }], [22.7, { p: [9.6, 0.8, 15.8], l: [15, 3.2, 6.8], f: 46, r: -0.03 }], [23.68, { p: [9.4, 0.9, 15.6], l: [14.7, 11.0, 6.5], f: 50, r: 0.02 }, E.in2]], g); P.dof(11, 0.5, 7, 0.14); }
    if (cut === 'c') { rig(camera, [[23.68, { p: [3.4, 1.1, 10.5], l: [-3.6, 2.6, -3], f: 50, r: 0.06 }], [24.58, { p: [3.0, 1.0, 10.0], l: [-3.4, 8.6, -3], f: 54, r: 0.0 }, E.in2]], g, { shake: kick(g, 23.76, 0.1, 6) }); P.dof(15, 0.4, 7, 0.15); }
    if (cut === 'd') { rig(camera, [[24.58, { p: [17.4, 2.2, -20.5], l: [14.6, 7.0, -33], f: 50, r: 0.06 }], [25.36, { p: [17.0, 3.2, -19.6], l: [14.4, 8.4, -33], f: 50, r: 0.02 }]], g); P.dof(dist(camera, [15.8, 7, -32]), 0.4, 7, 0.3); }
    if (cut === 'e') { rig(camera, [[25.36, { p: [10, 6, 48], l: [-1, 6, -10], f: 52, r: 0.03 }], [26.75, { p: [6, 27, 50], l: [-1, 8, -22], f: 54, r: -0.02 }, E.out]], g); P.dof(50, 0, 6); }
    if (cut === 'f' || cut === 'g') { rig(camera, [[26.75, { p: [3.4, 4.6, 19.0], l: [2.2, 4.9, 5], f: 40 }], [28.9, { p: [3.1, 4.7, 17.2], l: [2.9, 4.95, 5], f: 38 }], [30.08, { p: [3.0, 4.8, 16.4], l: [3.0, 4.95, 5], f: 37 }], [31.02, { p: [3.0, 5.0, 14.6], l: [3.0, 4.6, 5], f: 37 }]], g); P.dof(dist(camera, [3, 5, 6.5]), 0.6, 7, 0.22); }
    if (cut === 'h') { rig(camera, [[31.02, { p: [5.4, 0.8, 11.6], l: [2.7, 1.0, 5], f: 40, r: 0.04 }], [31.95, { p: [4.6, 0.9, 10.6], l: [2.8, 1.0, 5], f: 38, r: 0.02 }]], g); P.dof(dist(camera, [3, 0.6, 5.6]), 0.8, 8, 0.1); }
    if (cut === 'i') { rig(camera, [[31.95, { p: [6.8, 1.7, 21.5], l: [2.6, 4.6, 5], f: 42, r: 0.02 }], [32.9, { p: [6.5, 1.6, 21.0], l: [2.6, 4.8, 5], f: 42, r: 0.02 }], [33.4, { p: [6.4, 1.7, 20.2], l: [2.7, 4.4, 5], f: 41, r: 0.02 }]], g, { shake: kick(g, 32.92, 0.42, 6) }); P.dof(dist(camera, [3, 4, 5]), 0.35, 6, 0.25); }
    if (cut === 'j') { rig(camera, [[33.4, { p: [5.6, 1.6, 10.6], l: [2.4, 13, -1], f: 62, r: 0.05 }], [34.3, { p: [5.2, 1.5, 10.2], l: [2.2, 42, -6], f: 60, r: 0.0 }], [35.08, { p: [5.2, 1.5, 10.2], l: [2.6, 52, -6], f: 44, r: -0.05 }]], g); P.dof(40, 0, 6); }
    if (cut === 'k') { rig(camera, [[35.08, { p: [4.6, 6.4, 13.6], l: [2.9, 5.1, 5], f: 40 }], [36.7, { p: [3.7, 5.9, 11.0], l: [2.95, 5.05, 5], f: 38 }]], g); P.dof(dist(camera, [3, 5, 5.6]), 0.7, 8, 0.1); }
    camera.updateMatrixWorld(true);
  } };
const clamp = (x) => Math.max(0, Math.min(1, x));
