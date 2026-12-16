// WATER KINGDOM: white-blue castle by the sea, waves, the Water King spreads his arms and a water spout rises.
import * as W from '../../lib/world.js';
import { dur, setCam, L3 } from './common.js';
export default {
  duration: dur(4), mood: 'day', bloom: 0.45,
  setup({ scene, lib, lights }) {
    scene.background.set(0x7ab8f0); lights.key.position.set(-8, 14, 12);
    const sea = W.water(scene, { w: 160, d: 160, seg: 70, color: 0x1f6ac0, y: 0.3, amp: 0.45 });
    const rockBase = W.box(9, 1.6, 8, W.mat(0x8a8a90), 0.3); rockBase.position.set(0, 0.2, 0); scene.add(rockBase);
    const beach = W.box(60, 1, 18, W.mat(0xe8d8a8), 0.3); beach.position.set(-10, 0.1, -24); scene.add(beach);
    const cs = W.castle(scene, -5, -24, { wall: 0xdde4ee, roof: 0x2a6ad8, flag: 0x4ad8ff, s: 1.1 });
    const king = W.createKing('water'); king.root.position.set(0, 1, 0); scene.add(king.root);
    const spouts = [[-6, 3], [6, 2], [-9, -6], [10, -8]].map(([x, z], i) => W.fire(scene, { x, z, y: 0.2, n: 18, size: 1.3, h: 7, spread: 1.2, light: 0, seed: i + 20, c1: 0xdaf4ff, c2: 0x2a8ad8, speed: 0.8 }));
    const hand = ['L', 'R'].map((s, i) => W.fire(king.hands[s], { y: -0.6, n: 10, size: 0.5, h: 1.5, light: 3, seed: 30 + i, c1: 0xdaf4ff, c2: 0x2a9aff }));
    const spray = lib.particles(scene, { count: 250, area: 30, height: 10, color: 0xdaf0ff, size: 0.08, seed: 8 });
    return { sea, cs, king, spouts, hand, spray };
  },
  update(t, { camera, actions: A }, { sea, cs, king, spouts, hand, spray }) {
    const op = A.progress(t, 0.3, 1.2, A.ease.back);
    let pose = A.blendPose(A.POSES.stand, { shoulderL: [-0.4, 0, 1.45], shoulderR: [-0.4, 0, -1.45], elbowL: [-0.2, 0, 0], elbowR: [-0.2, 0, 0], head: [-0.1, 0, 0] }, op);
    king.setPose({ ...A.addPose(pose, A.idle(t)), capeSway: Math.sin(t * 2.4) * 0.12 });
    king.setExpression('stern', A.isBlinking(t, 1));
    sea.update(t); cs.update(t); spray.update(t, { drift: 0.6 });
    spouts.forEach((s) => s.update(t, A.progress(t, 0.8, 1.8)));
    hand.forEach((h) => h.update(t, op));
    const k = A.progress(t, 0, dur(4));
    setCam(camera, L3(A, [-9, 4, 15], [6, 3.5, 14], k), L3(A, [-1, 5.5, -2], [0, 5.5, -2], k), 40, t);
  },
};
