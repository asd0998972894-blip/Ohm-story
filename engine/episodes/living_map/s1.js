// Scene 1 (0 - 6.24): the map in Ohm's hands draws his footprints as he walks. Then a second, red trail appears behind him - but he came alone.
import { T0A } from './times.js';
import { createJungle } from './jungle.js';
import { createMap, pathAt } from './map.js';
import { V, PI, rig, ohmActor, addPose, idle, steps, num, pick, ramp, E, kick, smooth, mix, clearOf, POSES } from './kit.js';
import { holdMap, mapCam, eyesOnly } from './props.js';

export default { duration: T0A.s2 - T0A.s1, mood: 'day', setup(ctx) {
    const W = createJungle(ctx, { seed: 5, z0: -64, z1: 92, keep: clearOf([[0, 4, 5], [0, -2, 5], [1, 9, 4]]) }), O = ohmActor(ctx, W.cs), M = createMap(ctx.scene, { w: 2.35, glow: 0.24, tone: 0xe4d2ca }); return { W, O, M }; },
  update(t, { camera }, { W, O, M }) {
    const g = t, P = W.post, cut = pick([[0, 'a'], [2.03, 'b'], [3.6, 'c'], [4.95, 'd']], g);
    const d = num([[0, 0], [2.9, 13.5, E.lin], [3.35, 14.6, E.out]], g), z = 22 - d, x = W.path(z), ry = PI + Math.atan2(W.path(z - 1) - W.path(z + 1), -2) * -1 - PI, walking = 1 - ramp(g, 2.95, 3.3);
    const up = ramp(g, 2.0, 2.42), turn = ramp(g, 5.35, 5.95), head = cut === 'd' ? [mix(0.3, -0.05, ramp(g, 5.0, 5.25)), 1.12 * turn, 0.06 * turn] : cut === 'b' ? [mix(0.42, -0.08, up), 0.5 * Math.sin((g - 2.35) * 3.4) * up, 0] : [0.4, 0, 0];
    const pose = addPose(addPose(steps(d, { amount: walking }), idle(g, 1.4)), { head, torso: [0.02, 0.34 * turn, 0] }); O.place(g, x, z, PI, pose, cut === 'd' ? (g < 5.12 ? 'neutral' : 'scared') : cut === 'b' ? (g < 2.3 ? 'neutral' : 'thinking') : 'neutral', { y: 0.33, blink: cut !== 'd' });
    const low = cut === 'b' ? up : cut === 'd' ? 0.7 : 0; holdMap(O, M, { at: [0, 1.05 - 0.3 * low, 1.95 - 0.1 * low], tilt: 0.98 + 0.16 * low + 0.03 * Math.sin(g * 9) * walking, roll: 0.02 * Math.sin(g * 4.5) * walking });
    // his own prints (dark) step up the path; the red ones pop in behind him
    const me = 0.165 + 0.245 * Math.min(1, d / 13), red = num([[1.1, 0], [1.14, 0.03], [2.0, 0.165, E.lin], [3.6, 0.2], [4.95, 0.345, E.lin], [6.2, 0.37]], g);
    M.bend(g, { k: 0.12, flap: 0.012 }); M.paint({ t: g, sun: 0.42, me, red: g > 1.12 ? red : null, girl: 1, step: 0.04 }); eyesOnly(O, cut === 'a' || cut === 'c');
    // ---- cameras ----
    if (cut === 'a') { const [ax, ay] = pathAt(0.24), k = ramp(g, 0.9, 1.9); mapCam(camera, M, { px: mix(512, ax + 40, k * 0.8), py: mix(780, ay - 30, k * 0.8), d: mix(3.9, 2.8, k), f: 50, lean: 0.1, side: 0.04 * Math.sin(g * 1.4), roll: 0.012 * Math.sin(g * 4.5), t: g }); }
    else if (cut === 'c') { const [ax, ay] = pathAt(mix(0.17, 0.28, ramp(g, 3.6, 4.95))); mapCam(camera, M, { px: ax + 20, py: ay, d: mix(2.15, 1.75, ramp(g, 3.6, 4.95)), f: 50, lean: 0.16, side: 0.1 * (1 - ramp(g, 3.6, 4.95)), roll: -0.05, t: g }); }
    else if (cut === 'b') { const k = ramp(g, 2.03, 3.6); rig(camera, [[2.03, { p: [x + 2.0, 3.2, z - 8.4], l: [x + 0.1, 3.3, z + 1], f: 44 }], [3.6, { p: [x + 1.2, 5.2, z - 12.4], l: [x - 0.2, 3.7, z + 4], f: 44 }]], g); void k; }
    else rig(camera, [[4.95, { p: [x - 1.2, 5.0, z - 7.6], l: [x + 0.1, 4.6, z], f: 36 }], [6.24, { p: [x - 2.0, 5.1, z - 5.9], l: [x + 0.5, 4.85, z + 1], f: 36 }]], g);
    const dark = cut === 'd' ? ramp(g, 5.2, 6.1) : 0; W.L.focus(x, z - 2, cut === 'b' ? 34 : 16); W.update(g, camera, { gust: 0.6 * kick(g, 5.35, 1, 1.6) + dark * 0.4, dim: 1 - 0.42 * dark, exp: 1 - 0.14 * dark, b: 'late', k: 0.25 + 0.3 * dark, shaft: 0.16 });
    if (cut === 'a' || cut === 'c') P.dof(camera.position.distanceTo(M.group.position), 1.4, 9, 0.2); else if (cut === 'd') P.dof(camera.position.distanceTo(O.headAt(0.5, 0.6)), 1.1, 10, 0.05); else P.dof(0, 0);
    P.u.vig.value += 0.35 * dark; P.u.flash.value.w = 0; if (g > 6.12) P.u.fade.value = 1 - 0.0 * ramp(g, 6.12, 6.24); else P.u.fade.value = 1; void smooth;
  } };
