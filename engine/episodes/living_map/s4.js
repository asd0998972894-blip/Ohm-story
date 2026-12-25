// Scene 4 (24.97 - 34.12): a few steps on the stones, then the red prints appear on the map behind him. He turns round:
// in the golden mist stands a huge shadow with two horns - and it screams.
import { T0A } from './times.js';
import * as THREE from 'three';
import { createJungle, mistWall, WIND } from './jungle.js';
import { createMap, pathAt } from './map.js';
import { V, PI, rig, ohmActor, addPose, blendPose, idle, steps, num, pick, ramp, E, kick, smooth, mix, POSES, wob, clamp01, hash, clearOf } from './kit.js';
import { holdMap, mapCam, eyesOnly } from './props.js';
import { createShadow } from './cast.js';
const T0 = T0A.s4, ZS = 6, SH = 37;                                                                        // where he stops, how far behind him the shadow stands

export default { duration: T0A.s5 - T0, mood: 'day', setup(ctx) {
    const path = (z) => 1.8 * Math.sin((z - 6) * 0.052) * smooth(Math.abs(z - 6) / 20), W = createJungle(ctx, { seed: 17, z0: -70, z1: 96, path, keep: clearOf([[8.5, 14, 6], [8.5, 5, 6], [8.5, 9, 6], [0, -3, 6], [3, -8, 6], [2, 0, 5], [2, 10, 4]], (x, z, k) => !(z > 24 && z < 62 && Math.abs(x - path(z)) < (k === 'trunk' ? 17 : k === 'banana' ? 12 : 8))) }), O = ohmActor(ctx, W.cs), M = createMap(ctx.scene, { w: 2.35, glow: 0.24, tone: 0xe4d2ca });
    const S = createShadow(ctx.scene, { scale: 4.4 }), mist = [mistWall(ctx.scene, { w: 150, h: 60, color: [1.0, 0.78, 0.38] }), mistWall(ctx.scene, { w: 150, h: 30, color: [1.0, 0.7, 0.32] })]; return { W, O, M, S, mist, path }; },
  update(t, { camera }, { W, O, M, S, mist, path }) {
    const g = T0 + t, P = W.post, cut = pick([[0, 'a'], [26.42, 'b'], [28.3, 'c'], [29.36, 'd'], [31.36, 'e'], [32.72, 'f']], g);
    // ---- Ohm walks, stops, turns, runs ----
    const d = num([[24.97, 0], [27.6, 14.5, E.lin], [28.2, 16.4, E.out]], g), run = Math.max(0, g - 33.38), rd = run > 0 ? 13 * run * Math.min(1, 0.45 + run) : 0, z = ZS + 16.4 - d - rd, x = path(z), back = num([[28.5, 0], [29.15, 1]], g) * (1 - num([[33.0, 0], [33.4, 1]], g)), ry = PI + back * (PI - 0.35) * -1, walking = 1 - ramp(g, 27.8, 28.25);
    const scream = num([[31.4, 0], [31.62, 1, E.out], [32.6, 0.9], [33.1, 0]], g), blow = cut === 'e' || cut === 'f' ? scream : 0;
    let pose = addPose(steps(d, { amount: walking }), idle(g, 1.3)), ex = 'happy', y = 0.33;
    if (cut === 'a') pose = addPose(pose, { head: [0.02, 0.5 * Math.sin((g - 25) * 3.4), 0] }); else ex = 'neutral';
    if (cut === 'c') { pose = addPose(pose, { head: [mix(0.34, -0.02, ramp(g, 28.3, 28.6)), 0.7 * ramp(g, 28.45, 28.75) * (1 - ramp(g, 28.9, 29.2)), 0] }); ex = g < 28.55 ? 'thinking' : 'surprised'; }
    if (cut === 'd') { pose = addPose(blendPose(POSES.alert, POSES.shocked, ramp(g, 30.1, 30.6)), addPose(idle(g), { head: [-0.12 - 0.12 * ramp(g, 30.0, 30.6), 0, 0] })); ex = 'scared'; }
    if (cut === 'e' || cut === 'f') { pose = addPose(POSES.shocked, addPose(idle(g * 2), { torso: [-0.2 * blow, 0, 0], head: [0.12 * blow, 0, 0], shoulderL: [-0.6 * blow, 0, 0.3 * blow], shoulderR: [-0.6 * blow, 0, -0.3 * blow] })); ex = 'scared'; if (run > 0) pose = blendPose(pose, addPose(steps(rd, { run: true }), { head: [-0.05, 0.2 * Math.sin(g * 5), 0] }), Math.min(1, run * 6)); }
    const drop = 0; O.place(g, x, z, cut === 'f' ? PI + back * (PI) : ry, pose, ex, { y: y + drop, blink: cut !== 'f', shadow: 3.7 });
    if (cut === 'a' || cut === 'b' || cut === 'c') { const low = cut === 'c' ? ramp(g, 28.5, 28.9) : 0; holdMap(O, M, { at: [0, (cut === 'a' ? 0.55 : 1.0) - 0.3 * low, 1.95 - 0.1 * low], tilt: (cut === 'a' ? 1.2 : 0.98) + 0.2 * low + 0.03 * Math.sin(g * 9) * walking }); } else { holdMap(O, M, { at: [run > 0 ? -1.0 : -1.35, run > 0 ? 0.4 : 0.1, run > 0 ? 0.9 : 0.7], tilt: 1.0, roll: 0.5, hands: 'R' }); }
    const [, ] = [0, 0]; M.bend(g, { k: 0.12, flap: 0.012 + 0.05 * blow }); const red = num([[26.44, 0.0], [26.5, 0.03], [28.2, 0.235, E.lin], [30, 0.25]], g); M.paint({ t: g, sun: 0.26, me: 0.2 + 0.075 * clamp01((g - 25) / 3), red: g > 26.46 ? red : null, girl: 1, step: 0.04 }); eyesOnly(O, cut === 'b');
    // ---- the thing in the mist ----
    const seen = cut === 'd' || cut === 'e' ? ramp(g, 29.4, 30.0) : 0, sz = ZS + SH - 1.2 * ramp(g, 29.4, 31.2), arms = num([[31.36, 0], [31.56, 1, E.back], [32.7, 0.9]], g); S.root.position.set(path(ZS + SH) * 0.4, -0.5, sz); S.root.rotation.set(-0.1 * arms, PI, 0.02 * wob(g, 0.4)); S.setPose(addPose({ shoulderL: [mix(0.05, -0.35, arms), 0, mix(0.16, 2.3, arms)], shoulderR: [mix(0.05, -0.35, arms), 0, mix(-0.16, -2.3, arms)], elbowL: [-0.2, 0, 0.0], elbowR: [-0.2, 0, 0], head: [-0.2 * arms, 0.1 * wob(g, 0.6) * (1 - arms), 0], hipL: [0, 0, 0.06], hipR: [0, 0, -0.06] }, {})); S.set(seen, 0.2, g);
    mist[0].set(g, (cut === 'd' || cut === 'e' ? 0.3 : 0.24) * (0.85 + 0.15 * wob(g, 0.2)), 0, 13, sz + 9, camera); mist[1].set(g, cut === 'd' || cut === 'e' ? 0.13 : 0.1, 0, 3, sz - 8, camera);
    // ---- cameras ----
    if (cut === 'a') rig(camera, [[24.97, { p: [x + 8.6, 2.5, z - 7.4], l: [x + 0.2, 3.3, z - 0.6], f: 42 }], [26.42, { p: [x + 7.0, 3.0, z - 9.0], l: [x, 3.5, z - 0.2], f: 40 }]], g);
    if (cut === 'b') { const u = mix(0.05, 0.19, ramp(g, 26.42, 28.3)), [ax, ay] = pathAt(u + 0.05); mapCam(camera, M, { px: ax + 34, py: ay - 10, d: mix(1.5, 1.72, ramp(g, 26.42, 28.3)), f: 52, lean: 0.86, side: mix(-0.34, 0.16, ramp(g, 26.42, 28.3)), roll: 0.04, t: g }); }
    if (cut === 'c') rig(camera, [[28.3, { p: [x + 2.6, 4.8, z - 9.4], l: [x + 0.1, 4.0, z], f: 38 }], [29.36, { p: [x + 1.4, 4.9, z - 8.4], l: [x, 4.2, z], f: 37 }]], g);
    if (cut === 'd') { const cz = ZS; rig(camera, [[29.36, { p: [x + 3.4, 3.4, cz - 14.5], l: [x - 0.4, 5.4, cz + 26], f: 42 }], [30.1, { p: [x + 3.2, 3.1, cz - 13.8], l: [x - 0.3, 6.6, cz + 26], f: 42 }], [31.36, { p: [x + 2.9, 2.6, cz - 12.6], l: [x - 0.2, 8.6, cz + 26], f: 39 }]], g); }
    if (cut === 'e') rig(camera, [[31.36, { p: [x + 1.2, 2.2, ZS + 2], l: [0.2, 9.6, ZS + 37], f: 42 }], [31.62, { p: [x + 0.6, 2.0, ZS + 5], l: [0.2, 10.4, ZS + 37], f: 46 }, E.out], [32.72, { p: [x + 0.2, 2.0, ZS + 9], l: [0, 11.0, ZS + 37], f: 48 }]], g, { shake: 0.16 * scream });
    if (cut === 'f') rig(camera, [[32.72, { p: [x + 0.5, 4.9, ZS + 5.0], l: [x, 4.75, ZS], f: 38 }], [33.36, { p: [x + 0.4, 4.7, ZS + 5.6], l: [x, 4.4, ZS], f: 42 }], [34.12, { p: [x + 0.4, 3.9, ZS + 5.0], l: [x, 3.3, ZS - 9], f: 42 }]], g, { shake: 0.06 * scream });
    // the scream pushes everything away
    WIND.dir.value.set(0, 0, -1); const late = ramp(g, 28.8, 30.2); W.L.focus(x, cut === 'd' || cut === 'e' ? ZS + 14 : z, cut === 'a' ? 26 : cut === 'd' || cut === 'e' ? 34 : 18); if (cut === 'f') W.L.fillFrom(0, 8, 30);
    W.update(g, camera, { b: 'late', k: late * 0.75, gust: 2.4 * scream, dusk: 0.12 * late, shaft: cut === 'd' || cut === 'e' ? 0.1 : 0.15, fog: cut === 'd' || cut === 'e' ? 0.75 : 1, dim: cut === 'f' ? 1.1 : 1 });
    if (cut === 'b') P.dof(1.55, 1.8, 10, 0.16); else if (cut === 'c') P.dof(camera.position.distanceTo(O.headAt(0.5, 0.6)), 0.9, 9, 0.06); else if (cut === 'a') P.dof(camera.position.distanceTo(O.headAt(0.3, 0)), 0.7, 9, 0.12); else if (cut === 'f') P.dof(camera.position.distanceTo(O.headAt(0.5, 0.6)), 0.8, 9, 0.12); else P.dof(0, 0);
    P.u.shock.value.w = 0; if (cut === 'e') { const tau = (g - 31.5) % 0.42; if (g > 31.5 && g < 32.7) P.shockFrom(V(S.root.position.x, 13.5, sz - 3), tau * 2.1, 0.8 * (1 - tau / 0.42)); P.u.zoom.value.set(0.5, 0.6, 0.035 * scream); P.u.chroma.value = 0.05 * scream; } else { P.u.zoom.value.z = 0; P.u.chroma.value = 0; } void THREE; void hash;
  } };
