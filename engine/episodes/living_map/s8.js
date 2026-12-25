// Scene 8, first half (69.85 - 79.5): Ohm runs back to the ravine with the ink demon behind him. His sister throws the crayon across.
// There is only a stub left: enough for one door. On his side - or on hers.
import * as THREE from 'three';
import { createRavine } from './ravine.js';
import { createMap } from './map.js';
import { V, PI, rig, reach, ohmActor, stand, addPose, blendPose, idle, steps, num, pick, ramp, E, kick, smooth, mix, POSES, wob, clamp01, clearOf, KID_HAND } from './kit.js';
import { holdMap, mapCam, mapWorld, eyesOnly, crayonIn } from './props.js';
import { createSister, createDemon, createDoor, inkOhm, inkPuddle, crayon } from './cast.js';
import { sparkBurst } from './fx.js';
import { T0A } from './times.js';
const T0 = T0A.s8, TH = 72.56, CA = 73.42;
export default { duration: T0A.s8b - T0, mood: 'day', setup(ctx) {
    const W = createRavine(ctx, { seed: 9, bridge: true, keep: clearOf([[0, -28, 7], [2, -34, 6], [-3, -36, 6], [0, -44, 6], [0, -20, 6], [1, 20, 5], [-3, 17, 4]], (x, z, k) => !(z < -14 && z > -90 && Math.abs(x) < (k === 'trunk' ? 12 : 7.5))) }), O = ohmActor(ctx, W.cs), S = createSister(ctx.scene), D = createDemon(ctx.scene), M = createMap(ctx.scene, { w: 2.35, glow: 0.24, tone: 0xe4d2ca }), IH = inkOhm(O.ohm, { hands: true, spots: true }); IH.set(0.6);
    const fly = crayon(0xe2332a, { len: 0.36 }); fly.scale.setScalar(1.5); ctx.scene.add(fly); const cs2 = crayonIn(S.joints, 'R', 0xe2332a, { len: 0.36, hand: 0.8, s: 1.3, rx: PI - 1.3 }), stub = crayon(0xe2332a, { len: 0.24 }); stub.scale.setScalar(1.35); ctx.scene.add(stub);
    return { W, O, S, D, M, fly, cs2, stub, d1: createDoor(ctx.scene), d2: createDoor(ctx.scene), pud: [0, 1, 2].map((i) => inkPuddle(ctx.scene, { seed: 2 + i })), sp: sparkBurst(ctx.scene, { count: 30, color: 0xff7a5a, size: 0.16, speed: 6, life: 0.6, gravity: 5, seed: 4 }) }; },
  update(t, { camera }, { W, O, S, D, M, fly, cs2, stub, d1, d2, pud, sp }) {
    const g = T0 + t, P = W.post, J = O.joints, cut = pick([[0, 'a'], [71.15, 'b'], [72.22, 'c'], [72.74, 'd'], [73.9, 'e'], [74.52, 'f'], [76.9, 'g']], g), sun = 0.9 + 0.05 * ramp(g, 70, 79);
    // ---- Ohm ----
    let x = 0, z = -15.6, ry = 0, y = 0.05, pose = addPose(POSES.alert, idle(g)), ex = 'determined'; const run = (g - 69.85) * 15; let dz = -40;
    if (cut === 'a') { z = -44 + run; dz = z - 15 - 1.5 * wob(g, 0.7); pose = addPose(steps(run, { run: true }), { head: [0.02, 0.45 * ramp(g, 70.3, 70.5) * (1 - ramp(g, 70.8, 71.0)), 0], torso: [0.1, 0, 0] }); ex = g > 70.3 && g < 71 ? 'scared' : 'determined'; }
    if (cut === 'b') { const u = clamp01((g - 71.15) / 0.5), d = 6.4 * E.out(u); z = -22 + d; dz = -34 + 4.2 * ramp(g, 71.15, 72.2); const st = ramp(g, 71.42, 71.62), wv = Math.sin(g * 19) * (1 - ramp(g, 71.7, 72.1)); pose = blendPose(addPose(steps(d + run, { run: true }), {}), addPose({ torso: [-0.22 + 0.1 * wv, 0, 0], head: [0.35, 0, 0], shoulderL: [-0.4 + 0.7 * wv, 0, 1.5], shoulderR: [-0.4 - 0.7 * wv, 0, -1.5], hipL: [-0.5, 0, 0.1], hipR: [0.1, 0, -0.1], kneeL: [0.4, 0, 0], kneeR: [0.4, 0, 0], hipsY: -0.2 }, idle(g)), st); ex = 'scared'; }
    if (cut === 'c') { dz = -28; }
    const jump = Math.sin(clamp01((g - 73.18) / 0.5) * PI);
    if (cut === 'd') { dz = -29; const up = ramp(g, 73.08, 73.36); z = -15.6; y = 0.05 + 1.1 * jump; pose = addPose(addPose(POSES.alert, idle(g)), { head: [-0.22 * up, 0, 0], shoulderL: [-0.5 * up, 0, 0.6 * up], hipL: [-0.5 * jump, 0, 0], kneeL: [0.9 * jump, 0, 0], kneeR: [0.5 * jump, 0, 0] }); ex = g < CA ? 'surprised' : 'happy'; }
    if (cut === 'e') { dz = -29; pose = addPose({ ...POSES.relaxed, head: [0.42, 0, 0], torso: [0.08, 0, 0] }, idle(g, 1.4)); ex = 'surprised'; }
    if (cut === 'f') { dz = -40; pose = addPose({ ...POSES.relaxed, head: [0.4, 0, 0] }, idle(g, 1.2)); ex = 'thinking'; }
    if (cut === 'g') { x = 1.6; z = -19.2; dz = -60; const a = ramp(g, 76.95, 77.3) * (1 - ramp(g, 78.05, 78.3)), b = ramp(g, 78.15, 78.5); pose = addPose({ ...POSES.relaxed, head: [0.05 * b, -0.85 * a + 0.12 * b, 0], torso: [0, -0.25 * a, 0] }, idle(g, 1.4)); ex = 'thinking'; }
    O.place(g, x, z, ry, pose, ex, { y, blink: false }); eyesOnly(O, cut === 'f');
    // ---- sister ----
    const wind = cut === 'c' ? num([[72.22, 0.2], [72.44, 1, E.out], [TH + 0.05, 0, E.in2]], g) : 0, thrown = cut === 'c' && g > TH; const sy = 0.05 + (cut === 'c' ? 0.5 * Math.sin(clamp01((g - 72.46) / 0.28) * PI) : 0); let sp0 = addPose(idle(g), { head: [-0.05, 0, 0] });
    if (cut === 'c') sp0 = addPose({ torso: [mix(0.25, -0.25, wind), mix(0.25, -0.55, wind), 0], shoulderR: [mix(-1.15, -3.3, wind), 0, -0.25], elbowR: [mix(-0.1, -0.7, wind), 0, 0], shoulderL: [mix(0.3, -1.4, wind), 0, 0.4], hipL: [-0.4, 0, 0], hipR: [0.35, 0, 0], head: [-0.1, 0.15, 0] }, idle(g)); if (cut === 'd') sp0 = addPose(sp0, { shoulderR: [-1.2, 0, -0.2], shoulderL: [-0.6, 0, 0.5] }); if (cut === 'g') sp0 = addPose(sp0, { shoulderL: [-0.7, 0, 0.2], shoulderR: [-0.7, 0, -0.2], elbowL: [-1.5, 0, 0], elbowR: [-1.5, 0, 0] });
    stand(S, g, cut === 'g' ? -4.4 : 0, 14.9, PI, sp0, cut === 'c' ? 'wow' : 'sad', { y: sy }); W.cs.set(1, 0, 14.9, 2.6, 0, 0.1); cs2.show(cut === 'c' && !thrown || cut === 'b' || cut === 'a');
    // ---- the crayon in the air ----
    const u = clamp01((g - TH) / (CA - TH)), A0 = V(-0.9, 4.6, 13.6); O.ohm.root.updateMatrixWorld(true); const catchP = V(-1.35, 6.55 + 1.1 * Math.sin(clamp01((CA - 73.18) / 0.5) * PI), -14.5), fp = A0.clone().lerp(catchP, u); fp.y += 5.2 * 4 * u * (1 - u); fly.visible = g > TH && g < CA && (cut === 'c' || cut === 'd'); fly.position.copy(fp); fly.rotation.set(g * 17, 0.5, g * 5);
    if (cut === 'd') { const k = ramp(g, 73.1, CA), dn = ramp(g, 73.55, 73.9), hand = V(catchP.x, catchP.y - 1.1 * (jump < 1 ? (Math.sin(clamp01((CA - 73.18) / 0.5) * PI) - jump) : 0), catchP.z).lerp(V(-0.9, 5.0, -13.6), dn); reach(J, 'R', hand, { k, pole: [-1, -0.4, -0.2] }); if (g >= CA) { const h = O.handR(-1.45, 0.1); stub.position.copy(h); stub.rotation.set(0.4, 0, 0.35 + 0.1 * Math.sin(g * 9)); } }
    sp.set(g - CA, catchP);
    // ---- the map in his left hand, the stub in the right one ----
    M.group.visible = false; if (cut === 'a' || cut === 'b') holdMap(O, M, { at: [1.35, 0.2, 0.8], tilt: 1.0, roll: -0.45, hands: 'L' }); if (cut === 'f') holdMap(O, M, { hands: 'L' });
    const blink = 0.55 + 0.45 * Math.sin(g * 9), gn = cut === 'f' ? num([[74.6, 0], [75.3, 1, E.lin]], g) : 0, gf = cut === 'f' ? num([[75.35, 0], [76.0, 1, E.lin]], g) : 0; M.bend(g, { k: 0.1, flap: 0.008 }); M.paint({ t: g, sun, me: null, red: null, bridge: 0, girl: 0, step: 0.04, near: gn, far: gf, ghost: 1, extra: (q) => { q.fillStyle = '#e2332a'; const pt = (px, py, c) => { q.fillStyle = c; q.beginPath(); q.arc(px, py, 15 + 3 * Math.sin(g * 8), 0, 7); q.fill(); q.strokeStyle = '#2a170e'; q.lineWidth = 4; q.stroke(); }; pt(452, 706, '#23232e'); pt(604, 936, '#e2332a'); } }); void blink;
    if (cut === 'e') { reach(J, 'R', V(-0.35, 3.35, -13.95), { pole: [-1, -0.7, 0.1] }); reach(J, 'L', V(0.55, 3.2, -14.05), { pole: [1, -0.7, 0.1] }); const top = O.handR(-1.2, 0.0), n = V(0, 1, 0); stub.position.copy(top).addScaledVector(n, 0.62).add(V(0.22, 0, 0.1)); stub.rotation.set(0.25, 0.3, 1.42 + 0.04 * Math.sin(g * 4)); } stub.visible = cut === 'e' || (cut === 'd' && g >= CA);
    // ---- the ghost doors: here ... or over there ----
    const G1 = cut === 'g' ? num([[76.92, 0], [77.35, 0.79], [78.0, 0.79], [78.2, 0]], g) : 0, G2 = cut === 'g' ? num([[78.18, 0], [78.65, 0.79]], g) : 0; d1.set(g, { x: -2.2, z: -18.6, ry: PI, draw: G1, glow: 0.6 }); d2.set(g, { x: -7.6, z: 17, ry: PI, draw: G2, glow: 0.6, s: 1.1 });
    // ---- the demon and its flood ----
    const roar = cut === 'a' ? 0.55 + 0.3 * wob(g, 1.1) : cut === 'b' ? num([[71.15, 0.4], [71.5, 1], [72.2, 0.8]], g) : 0.4; const on = cut === 'a' || cut === 'b' || cut === 'd' || cut === 'e'; D.set(g, { x: cut === 'b' ? -0.6 : 0.5, y: -0.4 + 0.6 * Math.abs(Math.sin(g * 5)), z: dz, rise: on ? 1 : 0, s: 0.92, lean: 0.3, roar, nod: 0.22, tilt: 0.08 * Math.sin(g * 5), glow: cut === 'a' || cut === 'b' ? 0.6 : 0.5, L: V(5 + Math.sin(g * 6), 7 + 2.4 * Math.sin(g * 5), dz + 9 + 2 * Math.sin(g * 5)), R: V(-5.4, 7 - 2.4 * Math.sin(g * 5), dz + 9 - 2 * Math.sin(g * 5)) });
    pud.forEach((q, i) => q.set((i - 1) * 6 * (cut === 'g' ? 0.8 : 1), cut === 'g' ? -36 + 7 * ramp(g, 76.9, 79.5) + i : dz - 1 + i * 3, on || cut === 'g' ? 8.5 : 0, g + i, 0.42 + i * 0.01));
    // ---- cameras ----
    if (cut === 'a') rig(camera, [[69.85, { p: [2.3, 2.7, z + 12.5], l: [0.1, 4.7, z - 4], f: 47 }], [71.15, { p: [1.4, 2.2, z + 10.5], l: [0.1, 4.9, z - 4], f: 50 }]], g, { shake: 0.1 });
    if (cut === 'b') rig(camera, [[71.15, { p: [0.9, 1.9, -4.6], l: [0, 5.8, -22], f: 48 }], [72.22, { p: [0.5, 1.4, -5.8], l: [-0.1, 6.8, -22], f: 50 }]], g, { shake: 0.08 + 0.08 * roar });
    if (cut === 'c') rig(camera, [[72.22, { p: [1.8, 2.3, 6.2], l: [0, 2.9, 14.9], f: 42 }], [72.74, { p: [1.2, 2.0, 7.2], l: [-0.1, 3.4, 14.9], f: 46 }]], g);
    if (cut === 'd') { if (g < CA) { const k = smooth(clamp01((g - 72.74) / (CA - 72.74))), p = fp.clone().add(V(mix(1.9, 1.5, k), mix(0.9, 0.2, k), mix(4.6, 6.8, k))), l = fp.clone().lerp(V(-0.5, 5.6, -15), 0.06 + 0.56 * k * k); rig(camera, [[72.74, { p: p.toArray(), l: l.toArray(), f: 46 }]], g); } else rig(camera, [[CA, { p: [0.15, 7.7, -7.8], l: [-0.8, 6.3, -14.8], f: 45 }], [73.9, { p: [0.4, 5.7, -7.9], l: [-0.5, 5.0, -15.1], f: 41 }]], g, { shake: 0.05 * kick(g, CA, 1, 5) }); }
    if (cut === 'e') { stub.updateMatrixWorld(true); const h = stub.localToWorld(V(0, 0.28, 0)); rig(camera, [[73.9, { p: [h.x + 0.5, h.y + 2.7, h.z + 3.6], l: [h.x + 0.05, h.y - 0.25, h.z], f: 40 }], [74.52, { p: [h.x + 0.25, h.y + 2.3, h.z + 2.9], l: [h.x + 0.03, h.y - 0.12, h.z], f: 36 }]], g); }
    if (cut === 'f') mapCam(camera, M, { px: mix(500, 530, ramp(g, 74.5, 76.9)), py: mix(780, 810, ramp(g, 74.5, 76.9)), d: mix(3.3, 3.0, ramp(g, 74.5, 76.9)), f: 48, lean: 0.12, roll: 0.03 * wob(g, 0.3), t: g });
    if (cut === 'g') rig(camera, [[76.9, { p: [0.4, 9.2, -34.0], l: [-0.25, 4.0, -14], f: 50 }], [78.1, { p: [0.3, 9.4, -33.6], l: [-0.35, 4.4, -13], f: 48 }], [79.5, { p: [0.2, 9.6, -31.5], l: [-2.3, 4.4, -2], f: 33 }]], g, { ease: E.io });
    // ---- light: the last red minutes of the day ----
    W.sky.setSun(0.13, mix(0.13, 0.1, ramp(g, 70, 79.5)), 0.97); W.L.focus(x, cut === 'c' ? 15 : cut === 'g' ? 0 : z, cut === 'g' ? 42 : 22, { h: cut === 'g' ? 20 : 4 }); W.L.fillFrom(-6, 9, cut === 'c' ? -20 : 14); W.L.rimFrom(6, 12, cut === 'c' ? 40 : -40);
    W.update(g, camera, { a: 'crimson', dusk: 0.8, br: { cut: 99 }, fog: cut === 'g' ? 0.6 : 0.9, gust: 0.4, shaft: 0.07 }); W.L.lights.fill.intensity *= cut === 'g' || cut === 'f' ? 1 : 1.9;
    if (cut === 'e') P.dof(camera.position.distanceTo(stub.position), 1.2, 9, 0.1); else if (cut === 'g') P.dof(mix(15, 47, ramp(g, 78.0, 78.4)), 0.35, 9, 0.3); else if (cut === 'd' && g < CA) P.dof(camera.position.distanceTo(fp), 0.4, 9, 0.35); else P.dof(0, 0); P.u.zoom.value.z = 0; P.u.shock.value.w = 0; void THREE; void KID_HAND;
  } };
