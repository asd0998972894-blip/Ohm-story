// FIRE KINGDOM: red castle among lava, the Fire King raises his arms and flames burst from his hands.
import * as W from '../../lib/world.js';
import { dur, setCam, L3 } from './common.js';
export default {
  duration: dur(3), mood: 'sunset', bloom: 0.6,
  setup({ scene, lib, lights }) {
    lights.key.position.set(6, 9, 10); lights.key.color.set(0xffb070); lights.key.intensity = 2.2; lights.hemi.intensity = 0.4;
    scene.background.set(0x2a0a08); scene.fog.color.set(0x6a2010);
    W.ground2(scene, { color: 0x2e1610 });
    const r = lib.rng(3);
    for (let i = 0; i < 14; i++) { const p = new W.THREE.Mesh(new W.THREE.CircleGeometry(1.5 + r() * 2, 24), W.glowMat(0xff5a10, 1.8)); p.rotation.x = -Math.PI / 2; p.scale.y = 0.5 + r() * 0.4; p.position.set((r() - 0.5) * 50, 0.06, -5 - r() * 30); scene.add(p); }
    for (let i = 0; i < 10; i++) lib.rock(scene, (r() - 0.5) * 40, -4 - r() * 25, { s: 1 + r() * 2, color: 0x2a1a14, seed: i });
    W.mountain(scene, -22, -40, { h: 24, w: 22, color: 0x3a2018, seed: 2 }); W.mountain(scene, 24, -45, { h: 30, w: 24, color: 0x341c16, seed: 3 });
    const cs = W.castle(scene, 0, -20, { wall: 0x5a2a22, roof: 0xc02010, flag: 0xff6020, s: 1.1 });
    const fires = [[-9, -12], [9, -10], [-14, -24], [15, -26]].map(([x, z], i) => W.fire(scene, { x, z, n: 16, size: 1.6, h: 5, spread: 1.5, light: 8, seed: i + 1 }));
    const king = W.createKing('fire'); scene.add(king.root);
    const hf = ['L', 'R'].map((s, i) => W.fire(king.hands[s], { y: -0.6, n: 14, size: 0.7, h: 2.6, spread: 0.3, light: 6, seed: 9 + i }));
    const embers = lib.particles(scene, { count: 300, area: 30, height: 14, color: 0xff8a3a, size: 0.09, seed: 4 });
    return { king, hf, fires, cs, embers };
  },
  update(t, { camera, actions: A }, { king, hf, fires, cs, embers }) {
    const up = A.progress(t, 0.3, 1.1, A.ease.back);
    let pose = A.blendPose(A.POSES.stand, { shoulderL: [-0.3, 0, 2.3], shoulderR: [-0.3, 0, -2.3], elbowL: [-0.4, 0, 0], elbowR: [-0.4, 0, 0], head: [-0.15, 0, 0], torso: [-0.05, 0, 0] }, up);
    king.setPose({ ...A.addPose(pose, A.idle(t)), capeSway: Math.sin(t * 2) * 0.05 + up * 0.15 });
    king.setExpression(up > 0.5 ? 'angry' : 'stern', A.isBlinking(t, 2));
    hf.forEach((f) => f.update(t, A.progress(t, 0.7, 1.3)));
    fires.forEach((f) => f.update(t)); cs.update(t); embers.update(t, { fall: -1.2, drift: 0.5 });
    const k = A.progress(t, 0, dur(3));
    setCam(camera, L3(A, [4, 1.6, 17], [2, 2.4, 12.5], k), L3(A, [0, 6.5, -3], [0, 6, -1], k), A.lerp(40, 36, k), t);
  },
};
