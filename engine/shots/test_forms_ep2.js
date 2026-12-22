// Test: the EP2 forms (werewolf + sword + wolf + lightning vs vampire + shield + eagle + water).
import * as THREE from 'three';
import { createArena, ARENA_TOP } from '../lib/arena.js';
import { createRival } from '../lib/rival.js';
import { createViewer, VIEWER_ACCENTS } from '../lib/viewer.js';
import * as F from '../lib/forms.js';
export default {
  duration: 6, mood: 'sunset', bloom: 0.5,
  setup({ scene, stage, lights }) {
    const arena = createArena(scene);
    lights.key.position.set(-9, 15, 12); lights.key.color.set(0xffb27a); lights.hemi.intensity = 1.05; lights.hemi.color.set(0x9aa0ff); stage.renderer.toneMappingExposure = 1.1;
    const spy = createViewer({ name: '@สปาย', accent: VIEWER_ACCENTS.yellow }); spy.root.position.set(2.6, ARENA_TOP, 2); scene.add(spy.root);
    const red = createRival(); red.root.position.set(-2.8, ARENA_TOP, 2); scene.add(red.root);
    return { arena, spy, red, a: F.werewolfKit(spy), sw: F.swordKit(spy), wolf: F.wolfKit(spy, { side: 1, pos: [2.4, 0, -2.5] }), au: F.createAura(scene, spy), v: F.vampireKit(red), sh: F.shieldKit(red), eg: F.eagleKit(red, { side: -1 }), au2: F.createAura(scene, red, { seed: 8 }), bolt: F.createBolt(scene) };
  },
  update(t, { camera, actions: A }, S) {
    S.arena.update(t); const back = t > 4;
    S.a.set(1, t, { rage: t > 3 ? 1 : 0 }); S.sw.set(1); S.wolf.set(1, t); S.v.set(1, t, { batsK: 1, wind: t > 4 ? 0.5 : 0 }); S.sh.set(1); S.eg.set(1, t);
    S.au.update(t, { lightning: 1 }); S.au2.update(t, { water: 1 });
    S.spy.setPose(A.addPose({ shoulderR: [-0.9, 0, -0.35], elbowR: [-1.2, 0, 0], shoulderL: [-0.6, 0, 0.3], elbowL: [-1.0, 0, 0] }, A.idle(t)));
    S.red.setPose(A.addPose({ shoulderL: [-0.5, 0, 0.2], elbowL: [-1.1, 0, 0], shoulderR: [-0.4, 0, -0.35], elbowR: [-0.9, 0, 0] }, A.idle(t)));
    S.bolt.update(t, new THREE.Vector3(-6, 11, 0), new THREE.Vector3(6, 9.5, 0), 1);
    const an = back ? 2.8 : (t - 2) * 0.35; camera.position.set(Math.sin(an) * 19, 5.5, 2 + Math.cos(an) * 19); camera.fov = 46; camera.updateProjectionMatrix(); camera.lookAt(0, 4.4, 2);
  },
};
