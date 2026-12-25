// Preview of the parts added for Spin Battle EP3: goblin + hammer + dog (viewer), bow + cat + second form (Red), tornado.
import * as THREE from 'three';
import { createRival } from '../lib/rival.js'; import { createViewer } from '../lib/viewer.js';
import { createArena, ARENA_TOP } from '../lib/arena.js'; import * as F from '../lib/forms.js';
export default {
  duration: 4, mood: 'sunset', bloom: 0.5,
  setup({ scene, lights, stage }) {
    const arena = createArena(scene); lights.key.position.set(6, 14, 12); lights.hemi.intensity = 1.2; stage.renderer.toneMappingExposure = 1.1;
    const you = createViewer({ name: '@EMS' }), red = createRival(); you.root.position.set(2.6, ARENA_TOP, 0); red.root.position.set(-2.6, ARENA_TOP, 0); scene.add(you.root, red.root);
    return { arena, you, red, gob: F.goblinKit(you), ham: F.hammerKit(you), dog: F.dogKit(you, { pos: [1.6, 0, 2.6] }), bow: F.bowKit(red), cat: F.catKit(red, { pos: [-0.6, 0, 3] }), two: F.secondFormKit(red), tor: F.createTornado(scene), aura: F.createAura(scene, you) };
  },
  update(t, { camera, actions: A }, S) {
    S.arena.update(t); S.gob.set(1, t); S.you.root.scale.setScalar(F.GOBLIN_SCALE); S.ham.set(1); S.dog.set(1, t); S.cat.set(1, t); S.two.set(t > 1 ? 1 : 0, t); S.bow.set(1, t > 2 ? 1 : 0); S.aura.update(t, { wind: 1 });
    S.you.setPose(A.addPose(A.POSES.relaxed, A.idle(t))); S.you.setExpression('smirk');
    S.red.setPose(t > 2 ? { shoulderL: [-1.55, 0, 0], shoulderR: [-1.5, -0.75, 0], elbowR: [-1.6, 0, 0], torso: [0, -0.3, 0], head: [0, 0.3, 0] } : A.POSES.relaxed); S.red.setExpression('smirk');
    S.tor.set(1, t, new THREE.Vector3(0.2, ARENA_TOP, -5), 1);
    const a = t > 2 ? -1.0 : 0.15; camera.position.set(Math.sin(a) * 13, 5, Math.cos(a) * 13); camera.fov = 58; camera.updateProjectionMatrix(); camera.lookAt(0, 3.2, 0);
  },
};
