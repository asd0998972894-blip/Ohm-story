// Cover plate of this episode: the crying dragon fills the cave, and Ohm in front of it cannot believe his eyes.
// node render_ep.mjs thumb.js ../../../episodes/2026-12-26_dragon_fire/thumbnail/plate.jpg --at 0 --cols 1
import * as THREE from 'three'; import * as D from '../../lib/dragon.js'; import { createCave, ohmActor, torch, rig, V } from './world.js';
export default { duration: 4, mood: 'day', setup(ctx) { const S = createCave(ctx), O = ohmActor(ctx, S), T = torch(ctx.scene, O), d = D.createDragon({ scale: 1.3 }), key = new THREE.PointLight(0xfff0dc, 34, 40, 1.2), low = new THREE.PointLight(0xffe2c4, 7, 22, 1.2); ctx.scene.add(d.root, key, low); return { S, O, T, d, key, low }; },
  update(_, { camera, actions: A }, { S, O, T, d, key, low }) {
    const g = 3.35; S.L.set('cave'); S.u.heart.value = 0; S.fire(g, 1); d.root.position.set(0, 0, 0); d.root.rotation.y = 0.05; key.position.set(5, 11, 17); low.position.set(3, 5, 19);
    d.pose(g, { wing: 0.95, flap: 0.3, lid: 0.02, sad: 1, ear: 0.75, cry: 1, jaw: 0.32, neck: [0.1, 0, 0], headR: [0.06, 0, 0.10], look: [0.05, -0.05], armL: [-1.25, -0.55, 0.15], armR: [-1.25, 0.55, -0.15] });
    O.place(g, 3.7, 9.6, -0.22, { ...A.POSES.shocked, head: [-0.02, -0.12, 0.05], shoulderL: [-0.6, 0, 0.5], elbowL: [-1.5, 0, 0], shoulderR: [-0.35, 0, -0.35], elbowR: [-0.5, 0, 0] }, 'surprised', { blink: false }); T.set(g, 0, { visible: false });
    rig(camera, [[0, { p: [1.4, 5.4, 25], l: [0.6, 6.6, 0], f: 45 }], [9, { p: [1.4, 5.4, 25], l: [0.6, 6.6, 0], f: 45 }]], 0, { life: 0 }); S.SK.set(g, 0, camera); } };
