// The ten knights one by one: second n = knight n (0..9): the person on the left, after the change on the right
import { createHero, HERO_IDS, HERO_POSE } from '../lib/heroes.js'; import * as THREE from 'three';
export default { duration: 10, mood: 'studio',
  setup({ scene, lib }) { lib.ground(scene, { size: 200, color: 0x8fa9c4 }); scene.background = new THREE.Color(0x86a6c8); scene.fog = null; return { ks: {}, scene }; },
  update(t, { camera, actions: A, lib }, S) { const i = Math.floor(t + 1e-6) % 10, id = HERO_IDS[i]; S.ks[i] ??= [0, 1].map((f) => { const h = createHero(id); h.root.position.x = f ? 2.9 : -2.6; h.root.rotation.y = f ? -0.12 : 0.18; S.scene.add(h.root); return h; }); for (const k in S.ks) S.ks[k].forEach((h) => { h.root.visible = +k === i; });
    S.ks[i].forEach((h, f) => { h.setPose(A.addPose(f ? HERO_POSE[id] : A.POSES.relaxed, A.idle(t))); h.setExpression(f ? 'determined' : 'neutral'); h.update(t + 2, { form: f, wind: 0.3 }); }); lib.cameraAt(camera, [[0, { pos: [0, 3.4, 17], look: [0, 3.3, 0], fov: 30 }]], t); } };
