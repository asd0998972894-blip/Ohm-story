// Cover plate for this episode: the cat commands from its cushion, the whole town obeys, and Ohm in front does not.
// Render a still (from engine/episodes/gravity_gone): node render_ep.mjs ../orange_cat_king/thumb.js ../../../episodes/2026-12-24_orange_cat_king/thumbnail/plate.jpg --at 0 --cols 1
// The title text is added afterwards (episodes/2026-12-24_orange_cat_king/thumbnail/thumb.html).
import * as THREE from 'three';
import { createTown, ringList, ohmActor, ACT, dist, cam, createCat, CAT, addPose } from './world.js';
const FAN = [[-3.9, 18.2], [-0.3, 17.6], [-2.2, 21.6]];
export default { duration: 4, mood: 'mystery', setup(ctx) {
    const list = ringList({ n: 60, r0: 13, r1: 45, zMax: 24, gap: 4.0, south: 0.6, seed: 5, first: FAN, keep: [[4.2, 24, 6.5], [0, 22, 6]] }).filter((p, i) => i < FAN.length || p.z < 15);
    const W = createTown(ctx, { list }), O = ohmActor(ctx, W), cat = createCat(), big = new THREE.Group(); big.add(cat.group); ctx.scene.add(big); const key = new THREE.PointLight(0xfff0dc, 7, 26, 1.3), rim = new THREE.PointLight(0xffd0a0, 0, 30, 1.3); ctx.scene.add(key, rim); return { W, O, cat, big, key, rim };
  },
  update(_, { camera, actions: A }, { W, O, cat, big, key, rim }) {
    const g = 40, P = W.post; W.update(g, { clock: [23, 50, 0], look: 'night', look2: 'gold', mixK: 0.25, warmK: 1.2 });
    big.position.set(-0.3, W.F.seat - 0.15, 1.0); big.scale.setScalar(2.05); cat.place(0, 0, 0, 0.05); cat.set({ ...CAT.order, paw: [1, -1.95, 0.42, -0.85, 1.15], head: [0.10, 0, 0], tail: [0.35, 0.2, 0.2, 0.1, 0.2] }, { lid: 0.4, pupil: 0.4 }); cat.ring(0.35, 0.12);
    W.crowd(g, (p, i) => (i < FAN.length ? { ry: [0.35, 0.15, 0.3][i], pose: ACT.neko(0.3 * i, 1, 0.2), expr: 'cheer', ears: 1 } : { pose: ACT.bow(g, 1, p.ph * 6), expr: 'cheer', ears: 1 }));
    O.place(g, 4.2, 20.4, -0.12, addPose({ ...A.POSES.relaxed, shoulderL: [-0.55, 0.1, 0.62], elbowL: [-1.3, 0, 0], shoulderR: [-0.35, -0.1, -0.35], elbowR: [-1.0, 0, 0] }, { head: [0.02, 0.0, 0.10] }), 'thinking', { blink: false });
    cam(camera, 0, [[0, [2.2, 3.7, 33.6], [2.6, 10.6, 6], 47], [9, [2.2, 3.7, 33.6], [2.6, 10.6, 6], 47]], { life: 0 }); W.L.focus(0, 8, 30); key.position.set(5, 7, 28); rim.position.set(-3, 16, 12);
    P.dof(dist(camera, [0.5, 6, 14]), 0.12); P.flash(0); P.u.bloom.value *= 0.55;
  } };
