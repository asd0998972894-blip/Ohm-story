// Scene 1 (0 - 4.3 s): the cat raises a paw, the whole town goes down on its knees, and Ohm is the only one left standing.
import { V, ACT, PI, CAT, blendCat, createTown, ringList, createCat, ohmActor, chime, cam, ramp, num, pick, wob, E, dist, addPose, blendPose } from './world.js';
import { soundRings } from '../../lib/catworld.js';
const OP = [7.5, 23];
export default { duration: 4.3, mood: 'mystery', setup(ctx) { const W = createTown(ctx, { list: ringList({ n: 62, r0: 14, r1: 46, zMax: 41, gap: 4.3, south: 0.62, first: [[2.2, 22.4], [12.6, 21], [4.2, 27.4], [10.4, 28.6], [3.4, 18.0], [12.0, 15.6], [0.2, 26.8], [15.6, 26.4], [1.2, 16.0], [7.4, 33.2], [16.8, 19.6]], keep: [[...OP, 4.4]] }) }), O = ohmActor(ctx, W), cat = createCat(); ctx.scene.add(cat.group); return { W, O, cat, R: soundRings(ctx.scene) }; },
  update(g, { camera, actions: A }, { W, O, cat, R }) {
    const cut = pick([[0, 'a'], [1.5, 'b'], [2.72, 'c']], g), P = W.post; W.update(g, { clock: [23, 10, 0], look: 'night', warmK: cut === 'a' ? 0.5 : 1.6 });
    const up = ramp(g, 0.02, 0.36), sh = ramp(g, 0.5, 0.68) * (1 - ramp(g, 1.0, 1.3)), c = chime(g, [[0.52, 1], [0.95, 0.7], [1.55, 1], [2.2, 0.6]]);
    cat.place(0, W.F.seat, 0, num([[0, -0.12], [1.5, 0.06]], g)); cat.set(blendCat(CAT.sit, { ...CAT.order, paw: [1, -1.95 - 0.12 * wob(g, 1.6), 0.42, -0.85, 1.15], tail: [0.35, 0.2, 0.2, 0.1, wob(g, 0.8) * 0.25] }, up), { lid: 0.42 - 0.25 * sh, pupil: 0.35, talk: sh, ear: [wob(g, 2) > 0.9 ? 0.6 : 0, 0] }); cat.ring(c.k, c.sw);
    W.folk.clear(cut === 'a' ? [[2, 14, 0, 0]] : []);
    W.crowd(g, (p) => { const d = Math.hypot(p.x, p.z), k = ramp(g, 1.55 + d * 0.012 + p.ph * 0.16, 1.98 + d * 0.012 + p.ph * 0.16); return { pose: ACT.bow(g, k, p.ph * 6), expr: g < 1.6 ? 'wow' : 'cheer' }; });
    const lk = num([[2.7, 0], [3.0, 0.55], [3.35, 0.55], [3.7, -0.5], [4.0, -0.5], [4.3, 0]], g), shr = ramp(g, 3.45, 3.72);
    O.place(g, OP[0], OP[1], PI + 0.3, addPose(blendPose(A.POSES.relaxed, { shoulderL: [-0.55, 0.1, 0.55], elbowL: [-1.25, 0, 0], shoulderR: [-0.55, -0.1, -0.55], elbowR: [-1.25, 0, 0], head: [-0.02, 0, 0.1] }, shr), { ...A.idle(g, 1.2), head: [0.02, lk, 0], hipsY: -0.04 * shr }), g < 3.4 ? 'surprised' : 'thinking', { blink: g > 3.8 });
    P.flash(0); if (cut === 'a') { cam(camera, g, [[0, [1.0, 10.7, 6.7], [0.02, 10.75, 0], 38], [1.5, [2.2, 9.6, 12.4], [0, 10.6, 0], 40, E.out]], { shake: 0.05 * sh }); W.L.focus(0, 0, 14, 9); P.dof(dist(camera, [0, 10.6, 0.8]), 0.5); }
    if (cut === 'b') { cam(camera, g, [[1.5, [-8, 13, 45], [0, 14, -4], 56], [2.72, [-3, 21, 49], [0, 11, -2], 56, E.out]]); W.L.focus(0, 16, 44); P.dof(40, 0); }
    if (cut === 'c') { cam(camera, g, [[2.72, [0.6, 10.8, 2.5], [7.3, 2.6, 24], 44], [4.3, [3.4, 8.6, 9.0], [7.5, 3.3, 23.4], 40, E.out]]); W.L.focus(7, 24, 26); P.dof(dist(camera, [7.5, 5, 22.4]), 0.15); }
    R.update(cat.bellAt(), camera, cut === 'c' ? [] : c.rings.map((r) => [...r, cut === 'b' ? 2.6 : 0.8]));
  } };
