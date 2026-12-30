// Scene 2, today: Ohm stands next to the same empty swing and looks at the torn sky. If the king could come back - where is father?
import * as W from './world.js'; import { K2 as K } from './times.js'; const { V, X, rig, ramp, E, PI, addPose, HILL } = W;
export default { duration: K.len, mood: 'night', setup(ctx) { const S = W.createHill(ctx, { era: 'now', tearZ: -200, tearW: 24, tearH: 320 }), O = W.ohmActor(ctx, S), M = X.createHorde(ctx.scene, 1500, { far: true, seed: 3 }), B = X.createSnow(ctx.scene, { n: 300, box: [60, 34, 60], color: 0xff6a30, gold: 0.4, size: 0.24, speed: 2.0, up: true, seed: 4 }), L = W.keeper(ctx.scene, { color: 0xd8dcff, k: 18 }); return { S, O, M, B, L }; },
  update(t, { camera, stage }, { S, O, M, B, L }) { const i = t < K.where ? 0 : 1, Y = HILL, sway = 0.07 * Math.sin(t * 1.5);
    S.update(t, { tear: { k: 1 + 0.15 * Math.sin(t * 9) }, sway, sky: {} });
    if (i === 0) { M.begin(); for (let j = 0; j < 1500; j++) { const w = M.who[j], m = X.march(w, 1500, t, { x0: 0, hw: 46, z0: -205, z1: -72, v: 8, lanes: 34 }); M.put(w, m.x, Math.max(0, W.hillY(m.x, m.z)), m.z, 0.1 * Math.sin(w.ph), { ph: m.ph, run: 0.9 }); } M.end(); } else { M.begin(); M.end(); }
    const down = ramp(t, K.where + 0.55, K.where + 1.15), P0 = { ...W.POSES.stand, head: [i ? -0.10 + 0.30 * down : -0.12, i ? -0.18 * down : 0, 0], torso: [-0.03, 0, 0], shoulderL: [0.04, 0, 0.12], elbowL: [-0.2, 0, 0] };
    O.place(t, 2.9, 0.2, i ? PI - 0.35 : PI, addPose(P0, W.idle(t, 1.2)), i ? (t < K.where + 0.7 ? 'puzzled' : 'sad') : 'sad'); W.reach(O, 'L', S.swing.at(sway, 2.7, S.swing.w, 0.15)); void E;
    S.L.focus(0, 0, 24, { y: Y });
    if (i === 0) rig(camera, [[K.now, { p: [5.6, Y + 4.6, 14.5], l: [0.6, Y + 9.6, -20], f: 50 }], [K.where, { p: [5.2, Y + 4.5, 12.8], l: [0.7, Y + 9.0, -20], f: 49 }]], t);
    else { const h = O.headAt(0.5); rig(camera, [[K.where, { p: [h.x - 0.4, h.y + 0.15, h.z - 9.8], l: [h.x - 0.45, h.y - 0.4, h.z], f: 36 }], [K.len, { p: [h.x - 1.5, h.y + 0.10, h.z - 6.9], l: [h.x - 0.25, h.y - 0.05, h.z], f: 34 }]], t, { ease: E.lin }); }
    B.set(t, V(0, Y + 6, 0), 0.8, stage.height); S.post.flash(0, [1, 1, 1]); L.set(O.headAt(), camera, i ? 1.1 : 0.4); } };
