// WORLD MAP: the four kingdoms as coloured quarters of one land, labels pop in (infographic), aerial orbit.
import * as W from '../../lib/world.js';
import { dur, setCam, billboard, fitWidth, L3 } from './common.js';
const Q = [
  { name: 'ไฟ', col: '#ff6a2a', ground: 0x5a2a1a, x: 18, z: -18, castle: { wall: 0x5a2a22, roof: 0xc02010, flag: 0xff6020 } },
  { name: 'น้ำ', col: '#4ac8ff', ground: 0x1a4a8a, x: -18, z: -18, castle: { wall: 0xdde4ee, roof: 0x2a6ad8, flag: 0x4ad8ff } },
  { name: 'ลม', col: '#9affc0', ground: 0x5aa05a, x: -18, z: 18, castle: { wall: 0xe8f0e0, roof: 0x3a9a6a, flag: 0x9affc0 } },
  { name: 'ดิน', col: '#ffc060', ground: 0x8a6a3a, x: 18, z: 18, castle: { wall: 0x8a6a4a, roof: 0x5a4030, flag: 0xffb040 } },
];
export default {
  duration: dur(2), mood: 'day', bloom: 0.4,
  setup({ scene, lib, lights }) {
    lights.key.shadow.camera.left = -45; lights.key.shadow.camera.right = 45; lights.key.shadow.camera.top = 45; lights.key.shadow.camera.bottom = -45; lights.key.shadow.camera.far = 150;
    lights.key.position.set(30, 60, 30);
    scene.fog.near = 90; scene.fog.far = 260;
    W.ground2(scene, { size: 400, color: 0x2a5a9a });          // ocean around the continent
    const fx = [], labels = [], castles = [];
    Q.forEach((q, i) => {
      const slab = W.box(34, 1.2, 34, W.mat(q.ground, { rough: 0.9 }), 0.4); slab.position.set(q.x, 0.4, q.z); scene.add(slab);
      castles.push(W.castle(scene, q.x, q.z, { ...q.castle, s: 0.55, seed: i }));
      const lab = fitWidth(W.textPlane(q.name, { font: 'bold 170px Loma, sans-serif', color: '#ffffff', stroke: q.col, strokeW: 22, glow: q.col }), 11);
      lab.userData.s0 = lab.scale.x; lab.position.set(q.x, 10, q.z); scene.add(lab); labels.push(lab);
    });
    const r = lib.rng(5);
    for (let i = 0; i < 6; i++) fx.push(W.fire(scene, { x: 8 + r() * 18, z: -8 - r() * 18, n: 10, size: 1, h: 3, light: 3, seed: i }));
    const sea = W.water(scene, { w: 30, d: 14, seg: 24, color: 0x2a8ad8, x: -18, z: -6, y: 1.1, amp: 0.25 });
    const swirl = W.windSwirl(scene, { x: -14, y: 1, z: 18, r: 7, h: 6, n: 50 });
    W.floatingIsland(scene, -26, 9, 24, { w: 6, seed: 3 }); W.floatingIsland(scene, -10, 11, 28, { w: 5, seed: 4 });
    W.mountain(scene, 26, 26, { h: 12, w: 12, color: 0x7a5a3a, snow: 0xeeeeee }); W.mountain(scene, 10, 28, { h: 9, w: 10, color: 0x6a4a2a });
    for (let i = 0; i < 18; i++) lib.tree(scene, -30 + r() * 20, 6 + r() * 22, { h: 3 + r() * 2, color: 0x2f8a44, seed: i });
    // treaty stone at the centre
    const ring = new THREE_RING(scene);
    const clouds = [];
    for (let i = 0; i < 5; i++) { const c = W.box(6 + r() * 6, 1.5, 4 + r() * 4, W.mat(0xffffff, { opacity: 0.85 }), 0.6); c.position.set((r() - 0.5) * 90, 30 + r() * 8, (r() - 0.5) * 90); scene.add(c); clouds.push(c); }
    return { fx, labels, castles, sea, swirl, clouds, ring };
  },
  update(t, { camera, actions: A }, s) {
    const k = A.progress(t, 0, dur(2), A.ease.inOut);
    const ang = A.lerp(-0.35, 0.25, k), rad = A.lerp(92, 78, k), y = A.lerp(100, 80, k);
    setCam(camera, [Math.sin(ang) * rad, y, Math.cos(ang) * rad], [0, 2, 0], 48, t);
    s.labels.forEach((l, i) => {
      const p = A.progress(t, 2.6 + i * 0.5, 3.0 + i * 0.5, A.ease.back);
      l.scale.setScalar(Math.max(0.001, p) * l.userData.s0 || 0.001);
      billboard(l, camera); l.position.y = 10 + Math.sin(t * 2 + i) * 0.4;
    });
    s.fx.forEach((f) => f.update(t)); s.sea.update(t); s.swirl.update(t); s.castles.forEach((c) => c.update(t));
    s.clouds.forEach((c, i) => { c.position.x += 0; c.position.x = ((c.userData.x0 ??= c.position.x) + t * 2 + 45) % 90 - 45; });
  },
};
function THREE_RING(scene) {
  const g = W.box(6, 1.6, 6, W.mat(0xdcd8cc), 0.6); g.position.set(0, 0.8, 0); scene.add(g);
  const gem = W.box(1.4, 1.4, 1.4, W.glowMat(0xffffff, 1.5), 0.2); gem.position.set(0, 2.6, 0); scene.add(gem);
  return gem;
}
