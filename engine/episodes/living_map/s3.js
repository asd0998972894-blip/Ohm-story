// Scene 3 (20.12 - 24.97): Ohm falls into a world that is only drawn on paper. Where he lands, the drawing becomes real: colour floods out, plants pop up,
// and the dashes of the map turn into stepping stones that lead to the temple.
import { T0A } from './times.js';
import * as THREE from 'three';
import { createJungle, WIND } from './jungle.js';
import { templeOutside } from './temple.js';
import { createMap } from './map.js';
import { V, PI, rig, ohmActor, addPose, blendPose, idle, steps, num, pick, ramp, E, kick, smooth, mix, POSES, wob, clamp01, hash, clearOf, pop } from './kit.js';
import { holdMap } from './props.js';
import { inkSplash } from './cast.js';
import { dustRing } from './fx.js';
const T0 = T0A.s3, LAND = 21.1, FLOOD = 22.14, Z = 18;

export default { duration: T0A.s4 - T0, mood: 'day', setup(ctx) {
    const W = createJungle(ctx, { seed: 11, z0: -120, z1: 60, path: (z) => 1.6 * Math.sin((z - Z) * 0.05), keep: clearOf([[0, 27, 6], [2, 33, 5], [0, 40, 5], [-6, 10, 4], [0, 10, 4]]), far: 70, dash: { a: Z - 4, b: -112, n: 25 } }), O = ohmActor(ctx, W.cs), M = createMap(ctx.scene, { w: 2.35, glow: 0.24, tone: 0xe4d2ca }), Te = templeOutside(ctx.scene, { z: -176, s: 1.35 });
    return { W, O, M, Te, ink: inkSplash(ctx.scene, { count: 70, speed: 10, size: 0.36, seed: 3, up: 1.2 }), dust: dustRing(ctx.scene, { count: 30, color: 0xf0d8a0, reach: 6 }) }; },
  update(t, { camera }, { W, O, M, Te, ink, dust }) {
    const g = T0 + t, P = W.post, cut = pick([[0, 'a'], [21.3, 'b'], [23.42, 'c']], g), x0 = W.path(Z), P0 = V(x0, 0.05, Z);
    // ---- he falls, sits, stands up ----
    const fall = clamp01((g - T0) / (LAND - T0)), sit = { ...POSES.sitGround, shoulderL: [0.5, 0, 0.55], shoulderR: [0.5, 0, -0.55], head: [-0.1, 0, 0], hipsY: -2.0 };
    if (g < LAND) { const y = mix(34, 2.6, fall * fall), k = 1 - fall; O.air(g, V(x0 + Math.sin(g * 3) * 1.2 * k, y, Z), mix(5.4, 0, smooth(fall)), PI * 0 + 2.4 * k, 0.5 * Math.sin(g * 6) * k, addPose(blendPose({ shoulderL: [-0.6, 0, 2.1], shoulderR: [-0.4, 0, -2.0], hipL: [-0.9 + 0.5 * Math.sin(g * 14), 0, 0.2], hipR: [-0.7 - 0.5 * Math.sin(g * 14), 0, -0.2], kneeL: [0.9, 0, 0], kneeR: [0.7, 0, 0], head: [-0.2, 0, 0] }, sit, smooth((fall - 0.75) * 4)), {}), 'surprised', { h: 2.6, blink: false }); }
    else { const sq = kick(g, LAND, 1, 9), up = ramp(g, 21.75, 22.2), lk = ramp(g, 22.2, 22.5), pose = addPose(blendPose(sit, addPose(POSES.relaxed, { shoulderL: [-0.4, 0, 0.35], shoulderR: [-0.4, 0, -0.35], elbowL: [-0.4, 0, 0], elbowR: [-0.4, 0, 0] }), up), idle(g)); pose.hipsY = (pose.hipsY || 0) - 0.55 * Math.sin(Math.min(1, Math.max(0, (g - 21.75) / 0.45)) * PI) * 0.3; const turn = num([[21.3, 0], [21.6, 0.55], [21.85, -0.5], [22.2, 0], [22.7, 0.55], [23.1, -0.6], [23.42, 0.1]], g); pose.head = [mix(0.12, -0.14, lk), turn, 0]; const away = cut === 'c'; O.place(g, x0, Z, away ? PI : 0, pose, g < 22.2 ? (g < 21.75 ? 'surprised' : 'thinking') : g < 22.9 ? 'surprised' : 'happy', { y: 0.05 }); O.ohm.root.scale.set(1 + 0.12 * sq, 1 - 0.2 * sq, 1 + 0.12 * sq); }
    // the map flutters down after him and lands in his hands
    const mf = clamp01((g - 21.3) / 0.75), held = g > 22.05; M.bend(g, { k: 0.12, flap: held ? 0.012 : 0.05 }); if (held) holdMap(O, M, { at: [0, 0.95, 1.85], tilt: 1.12, k: ramp(g, 22.05, 22.25) }); else { M.group.visible = g > 21.2; M.group.position.set(x0 + Math.sin(g * 5) * 1.6 * (1 - mf) + 0, mix(9.5, 2.9, mf), Z + 1.85 + 0.6 * (1 - mf)); M.group.rotation.set(-0.6 + 0.4 * Math.sin(g * 6), PI + 0.4 * Math.sin(g * 4.3) * (1 - mf), 0.3 * Math.sin(g * 5.4) * (1 - mf), 'YXZ'); }
    M.paint({ t: g, sun: 0.1, me: 0.03, girl: 1, step: 0.04 }); ink.set(g - LAND, P0, 1, 0.02); dust.set(g - FLOOD - 0.1, P0, 1);
    // ---- the drawing comes to life ----
    const R = num([[LAND, 0.5], [FLOOD, 0.9], [22.55, 9, E.in2], [23.3, 60, E.in2], [23.7, 150]], g), sk = 1 - ramp(g, 23.5, 23.9); WIND.c.value.set ? WIND.c.value.set(P0.x, 0, P0.z) : 0; WIND.grow.value = g < 23.75 ? Math.max(6, R * 0.95) : 9999;
    P.sketch(sk, g < LAND ? 0 : R, P0, { soft: 1.6 }); const st = (i) => { const t0 = 23.5 + i * 0.058; return pop(g, t0, 0.3); }; W.dash.set(st);
    // ---- cameras ----
    if (cut === 'a') { const y = mix(34, 2.6, fall * fall); rig(camera, [[T0, { p: [x0 + 2.4, 2.0, Z + 11], l: [x0, 26, Z], f: 52 }], [LAND, { p: [x0 + 1.4, 2.6, Z + 10], l: [x0, 2.8, Z], f: 50 }], [21.3, { p: [x0 + 1.4, 2.7, Z + 9.8], l: [x0, 2.7, Z], f: 50 }]], g, { ease: E.in2, shake: 0.22 * kick(g, LAND, 1, 7) }); void y; }
    if (cut === 'b') rig(camera, [[21.3, { p: [x0 - 1.4, 3.0, Z + 7.4], l: [x0, 2.6, Z], f: 44 }], [22.1, { p: [x0 - 1.8, 3.7, Z + 8.4], l: [x0, 3.1, Z], f: 44 }], [23.42, { p: [x0 - 4.6, 8.4, Z + 17.5], l: [x0 + 0.2, 4.4, Z - 4], f: 50 }]], g);
    if (cut === 'c') rig(camera, [[23.42, { p: [x0 + 1.4, 5.0, Z + 8.5], l: [x0 - 0.2, 4.2, Z - 12], f: 48 }], [24.97, { p: [x0 + 0.6, 12.5, Z + 13], l: [x0, 9.5, Z - 60], f: 46 }]], g, { ease: E.io });
    W.L.focus(x0, cut === 'c' ? Z - 14 : Z, cut === 'c' ? 48 : 30); W.update(g, camera, { fog: cut === 'c' ? 0.5 : 0.75, gust: 0.8 * kick(g, FLOOD, 1, 1.4), shaft: 0.13, a: 'gold' }); Te.group.visible = cut === 'c'; if (cut === 'c') Te.update(g);
    P.dof(0, 0); P.u.fade.value = 1; const f = 1 - ramp(g, T0, T0 + 0.16); P.flash(f, [0.95, 0.84, 0.6]); P.u.shock.value.w = 0; if (g > FLOOD && g < FLOOD + 0.9) P.shockFrom(P0.clone().add(V(0, 0.5, 0)), (g - FLOOD) * 1.1, 0.7 * (1 - (g - FLOOD) / 0.9)); void wob; void hash; void THREE; void steps;
  } };
