// Scene 6, first half (67.1 - 71.4): it has to go back. They run, and behind them one house after the other tears loose.
import { createStreet, ohmActor, rig, num, pick, ramp, dist, E, V, PI, wob, kick, steps, reach, mix, smooth } from './world.js';
import * as F from '../../lib/floatworld.js';
import { girlWithKite } from './props.js';
import { chips } from './fx.js';
const T0 = 67.1, clamp = (x) => Math.max(0, Math.min(1, x));
const TEAR = [70.72, 70.4, 69.62, 69.2, 68.95, 68.75, 68.6, 71.15, 66.1, 69.42, 69.05, 68.85, 68.7, 68.55];   // when each house lets go (same order as HOUSES)
export default { duration: 4.3, mood: 'day', setup(ctx) {
    const W = createStreet(ctx, {}), O = ohmActor(ctx, W), G = girlWithKite(ctx.scene), S = F.heartStone({ size: 0.4 }); ctx.scene.add(S.group);
    return { W, O, G, S, bits: chips(ctx.scene, W.houses.map((h, i) => [TEAR[i], h.x * 0.93, h.z, 1, 12]).filter((h, i) => i !== 8), { count: 34, rise: 2.2, size: 1.8 }) };
  },
  update(t, { camera, actions: A }, { W, O, G, S, bits }) {
    const g = T0 + t, P = W.post, cut = pick([[0, 'a'], [68.26, 'b'], [69.2, 'c'], [70.3, 'd']], g), J = O.joints, mixK = num([[67.1, 0.62], [71.4, 0.95]], g), b = F.heartbeat((g - 67) / 0.5);
    W.L.focus(cut === 'a' ? 9 : 0, cut === 'a' ? 26 : cut === 'c' ? 14 : 22, cut === 'a' ? 26 : 56, { dir: [-13, 20, 22] });
    W.update(g, { up: 1.0 + (g - 67.1) * 0.03, twist: 1.6, look2: 'storm', mixK, spin: 0.05, bench: [25, 30, -14, 0.4, -1.2, 0.3], itemFn: (o) => (Math.abs(o.x) < 13 && o.z > 0 ? [0, -90, 0, 0, 0, 0, 0.01] : null), personFn: (q) => (q.p.z > 20 ? false : null),
      houseFn: (h, i) => { const u = Math.max(0, g - TEAR[i]), pre = ramp(g, TEAR[i] - 0.45, TEAR[i]), sh = 0.07 * Math.sin(g * 51 + i) * pre * (1 - ramp(u, 0.4, 1)); return [Math.max(0, 9.5 * u * u * (u < 0.9 ? 1 : 0) + (u >= 0.9 ? 7.7 + 11 * (u - 0.9) : 0)) + sh, 0.02 * Math.sin(g * 43 + i) * pre * (1 - ramp(u, 0.3, 0.9)) + 0.09 * Math.sin(i * 2.1) * smooth(u / 1.5), 0.11 * Math.sin(i * 1.7 + 1) * smooth(u / 1.5)]; } });
    W.houses.forEach((h, i) => { if (h.hole) h.hole.visible = g > TEAR[i]; }); bits.update(g);

    let o = V(9.2, 0, 27), ry = 0.12, pose, ex = 'determined', sp, q, gr = [0, -0.25, 0], qp, qx = 'wow', run = 0, glow = 0.55 + 0.5 * b, qy = 0;
    if (cut === 'a') {
      const k = ramp(g, 67.62, 67.86), look = num([[67.1, 0.1], [67.55, 0.1], [67.78, 0.62], [68.05, 0.55], [68.26, 0.3]], g); sp = V(8.75, 3.0, 28.55); pose = A.addPose({ ...A.POSES.alert, head: [num([[67.1, 0.32], [67.5, 0.32], [67.75, 0.02]], g), look, 0], shoulderL: [-0.2, 0, 0.25] }, A.idle(g, 1.3)); q = V(11.9, 0, 27.2); qp = A.addPose({ shoulderL: [-0.4, 0, 0.6], elbowL: [-0.9, 0, 0], head: [-0.22, -0.5, 0] }, A.idle(g + 2, 1.3)); W.__k = k;
    } else {
      const v = 11.5, z0 = cut === 'b' ? 2 : cut === 'c' ? 12 : 19.5, d = (g - (cut === 'b' ? 68.26 : cut === 'c' ? 69.2 : 70.3)) * v; run = d; o = V(cut === 'd' ? 3 : 1.2, 0, z0 + d); ry = 0.03; pose = A.addPose(steps(d + 3, { run: true }), { head: [0, cut === 'c' ? 0.1 : 0, 0] }); ex = cut === 'd' ? 'scared' : 'determined'; sp = null; qy = 0.55 + 0.35 * Math.sin(d * 0.9); q = V(o.x + 1.75, 1.86 + qy, o.z - 1.9); gr = [0.75 + 0.1 * Math.sin(d * 0.8), 0.0, 0.12 * Math.sin(d * 0.7)]; qp = { shoulderR: [-2.4, 0, -0.1], shoulderL: [0.6, 0, 1.0], elbowL: [-0.4, 0, 0], head: [-0.6, 0, 0], hipL: [0.35 + 0.5 * Math.sin(d * 1.6), 0, 0], hipR: [0.35 - 0.5 * Math.sin(d * 1.6), 0, 0], kneeL: [0.6, 0, 0], kneeR: [0.6, 0, 0] };
      pose.shoulderL = [0.55, 0, 0.35]; pose.elbowL = [-0.15, 0, 0]; pose.shoulderR = [-0.42 + 0.14 * Math.sin(d * 1.23), 0.35, -0.12]; pose.elbowR = [-1.45, 0, 0];
    }
    O.place(g, o.x, o.z, ry, pose, ex); if (cut === 'a') G.stand(g, q.x, q.z, gr[1], qp, qx); else G.hover(q, ...gr, qp, qx); W.cs.set(W.extraShadow, q.x, q.z, 2.3, Math.max(0, q.y - 1.86));
    if (cut === 'a') { const k = W.__k, c = V(10.75, 2.35, 27.55); reach(J, 'R', sp.clone().add(V(-0.2, -0.42, -0.1)), { pole: [-0.9, -0.8, -0.4] }); reach(J, 'L', sp.clone().add(V(0.42, -0.25, -0.05)).lerp(c, k), { pole: [0.9, -0.5, -0.6] }); G.reach('R', O.handL(-1.1, 0, 0).lerp(O.handL(-0.4, 0, 0.3), 1 - k), { pole: [-0.6, -0.3, -1] }); }
    else { G.reach('R', O.handL(-1.1, 0, 0), { pole: [-0.6, 0, -1] }); sp = O.handR(-1.45, 0.42, 0.1); }
    S.group.position.copy(sp); S.group.rotation.set(0, 0.25, 0); S.set({ glow, push: 0.02 + 0.03 * b }); S.light.intensity *= 0.6; S.halo.material.opacity *= 0.7;
    const kh = G.hand('L'), kp = cut === 'a' ? V(14.6 + 0.4 * wob(g, 0.3), 11.5, 25) : V(q.x + 1.6 + 0.6 * wob(g, 0.6), q.y + 4.2 + 0.4 * wob(g, 0.8), q.z - 5.0); G.fly(g, kp, cut === 'a' ? [0.15, 0.3, -0.1] : [-0.55, 0.2 * wob(g, 0.7), 0.25 * wob(g, 0.9)], kh, { sag: 0.1, wave: 0.2, trail: cut === 'a' ? [0.2, -1, 0.1] : [0.3 * wob(g, 0.8), -0.5, -1], amp: 1.4 });

    if (cut === 'a') { rig(camera, [[67.1, { p: [7.0, 3.9, 37.2], l: [9.8, 3.9, 27], f: 37, r: 0.03 }], [68.26, { p: [7.9, 3.9, 35.4], l: [9.9, 4.1, 27], f: 36, r: 0 }]], g, { shake: 0.02 }); P.dof(dist(camera, [9, 4, 27.6]), 0.5, 7, 0.18); }
    if (cut === 'b') { rig(camera, [[68.26, { p: [-0.6, 1.1, 14.4], l: [1.6, 4.4, -4], f: 50, r: 0.05 }], [69.2, { p: [-0.9, 1.4, 25.2], l: [1.7, 4.2, 6], f: 50, r: -0.03 }, E.lin]], g, { shake: 0.07 }); P.dof(dist(camera, [o.x, 3, o.z]), 0.35, 6, 0.4); }
    if (cut === 'c') { rig(camera, [[69.2, { p: [4.5, 9.5, 37], l: [0.2, 7.0, -8], f: 56, r: 0.03 }], [70.3, { p: [3.0, 12.5, 47], l: [0.2, 9.0, -4], f: 56, r: -0.02 }, E.lin]], g, { shake: 0.08 }); P.dof(30, 0.1, 5, 0.9); }
    if (cut === 'd') { rig(camera, [[70.3, { p: [11.5, 1.5, 34.5], l: [-9.5, 6.4, 11], f: 54, r: -0.04 }], [71.4, { p: [12.5, 1.4, 39], l: [-15, 11.5, 20], f: 56, r: 0.03 }]], g, { shake: 0.09 + kick(g, 70.4, 0.25, 5) }); P.dof(16, 0.15, 5, 0.9); }
  } };
