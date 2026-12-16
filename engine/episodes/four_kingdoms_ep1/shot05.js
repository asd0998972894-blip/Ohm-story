// WIND KINGDOM: floating islands, the Wind King points to the sky, leaves and wind streaks swirl around him.
import * as W from '../../lib/world.js';
import { dur, setCam } from './common.js';
export default {
  duration: dur(5), mood: 'day', bloom: 0.45,
  setup({ scene, lib, lights }) {
    scene.background.set(0xa8e0d0); scene.fog.color.set(0xb8e8d8); scene.fog.near = 30; scene.fog.far = 120;
    lights.key.position.set(8, 16, 10);
    const main = W.floatingIsland(scene, 0, -0.6, 0, { w: 12, seed: 1 });
    W.floatingIsland(scene, -16, 5, -22, { w: 16, seed: 2 });
    const cs = W.castle(scene, -16, -22, { wall: 0xe8f0e0, roof: 0x3a9a6a, flag: 0x9affc0, s: 0.8 }); cs.group.position.y = 5.6;
    const isl = [[18, -6, -18, 7], [14, 10, -30, 5], [-20, -8, 6, 6], [22, 2, 8, 4]].map(([x, y, z, w], i) => W.floatingIsland(scene, x, y, z, { w, seed: i + 5 }));
    for (let i = 0; i < 3; i++) lib.tree(scene, -3 + i * 3, -3.5, { h: 3, color: 0x4aa060, seed: i });
    const r = lib.rng(4), clouds = [];
    for (let i = 0; i < 16; i++) { const c = W.box(5 + r() * 6, 1.4, 3 + r() * 4, W.mat(0xffffff, { opacity: 0.9 }), 0.6); c.position.set((r() - 0.5) * 80, -10 + r() * 30, -10 - r() * 50); scene.add(c); clouds.push(c); }
    const king = W.createKing('wind'); king.root.position.y = 0; scene.add(king.root);
    const sw = W.windSwirl(scene, { r: 5, h: 8, n: 90, color: 0x9ae07a });
    return { king, sw, cs, isl, clouds };
  },
  update(t, { camera, actions: A }, { king, sw, cs, isl, clouds }) {
    const p = A.progress(t, 0.3, 1.0, A.ease.back);
    king.setPose({ ...A.addPose(A.blendPose(A.POSES.stand, A.POSES.pointUp, p), A.idle(t)), capeSway: 0.25 + Math.sin(t * 5) * 0.12 });
    king.setExpression(p > 0.5 ? 'happy' : 'neutral', A.isBlinking(t, 3));
    sw.update(t, 0.4 + p * 0.6); cs.update(t);
    isl.forEach((g, i) => { g.position.y += Math.sin(t * 0.8 + i) * 0.01; });
    clouds.forEach((c, i) => { c.position.x = ((c.userData.x0 ??= c.position.x) + t * 3 + 40) % 80 - 40; });
    const a = A.lerp(-0.7, 0.5, A.progress(t, 0, dur(5)));
    setCam(camera, [Math.sin(a) * 15, 5 + A.progress(t, 0, dur(5)) * 1.5, Math.cos(a) * 15], [0, 5.5, 0], 40, t);
  },
};
