// Cover plates for Spin Battle EP2 (no HUD). t < 1: vampire Red (top half), t >= 1: werewolf สปาย with the lightning sword (bottom half).
//   node render.mjs episodes/spin_battle_ep2/thumb.js red.png --w 1080 --h 960 --still 0.4     (and --still 1.4 for สปาย)
// The title text is added afterwards (episodes/2026-12-17_spin_battle_ep2/thumbnail/thumb.html).
import * as THREE from 'three';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createRival } from '../../lib/rival.js';
import { createViewer, VIEWER_ACCENTS } from '../../lib/viewer.js';
import * as F from '../../lib/forms.js';

export default {
  duration: 2, mood: 'sunset', bloom: 0.5,
  setup({ scene, stage, lights }) {
    const arena = createArena(scene);
    lights.key.position.set(-7, 14, 14); lights.key.color.set(0xffc090); lights.hemi.intensity = 1.2; lights.hemi.color.set(0x9aa0ff); stage.renderer.toneMappingExposure = 1.15;
    const spy = createViewer({ name: '@สปาย', accent: VIEWER_ACCENTS.yellow }); if (spy.tag) spy.tag.visible = false; scene.add(spy.root);
    const red = createRival(); scene.add(red.root);
    return { stage, arena, spy, red, wolfman: F.werewolfKit(spy), sword: F.swordKit(spy, 'R'), auraS: F.createAura(scene, spy, { seed: 4 }), vamp: F.vampireKit(red), shield: F.shieldKit(red, 'L'),
      eagle: F.eagleKit(red, { side: 1 }), auraR: F.createAura(scene, red, { seed: 8 }), bolts: [1, 2, 3, 4].map((s) => F.createBolt(scene, { seed: s })) };
  },
  update(t, { camera, actions: A }, S) {
    const top = t < 1, V = (x, y, z) => new THREE.Vector3(x, y, z); S.arena.update(t + 3);
    S.red.root.position.set(0, ARENA_TOP, 0); S.spy.root.position.set(0, ARENA_TOP, 0); S.red.root.visible = top; S.spy.root.visible = !top;
    S.wolfman.set(top ? 0 : 1, 2.2, { rage: 1 }); S.sword.set(top ? 0 : 1, { charge: 1 }); S.auraS.update(2.4, { lightning: top ? 0 : 1 });
    S.vamp.set(top ? 1 : 0, 2.3, { batsK: 1, wind: 0.8 }); S.shield.set(top ? 1 : 0); S.eagle.set(top ? 1 : 0, 0.55); S.eagle.group.position.set(3.9, 6.6, -1.6); S.auraR.update(2.4, { water: top ? 1 : 0 });
    S.red.setPose(A.addPose({ head: [0.05, -0.12, 0], torso: [0.08, 0.2, 0], shoulderL: [-0.6, 0, 0.5], elbowL: [-1.1, 0, 0], shoulderR: [-1.0, 0, -0.7], elbowR: [-1.1, 0, 0] }, A.idle(0.3)));
    S.spy.setPose(A.addPose({ head: [0.06, 0.1, 0], torso: [0.12, -0.2, 0], shoulderR: [-1.0, 0, -0.95], elbowR: [-1.0, 0, 0], shoulderL: [-0.7, 0, 0.7], elbowL: [-1.2, 0, 0] }, A.idle(0.3)));
    S.spy.setExpression('angry'); S.red.setExpression('smirk'); S.stage.renderer.toneMappingExposure = top ? 1.15 : 0.95;
    S.bolts[0].update(2.3, V(1.2, 12, -0.5), V(0.35, 7.75, 1), top ? 0 : 1); S.bolts[1].update(2.3, V(8, 13, -6), V(5.5, 0.5, -4), top ? 0 : 1);
    S.bolts[2].update(2.3, V(3, 13, -8), V(7, 5, -6), top ? 0 : 0.8); S.bolts[3].update(2.3, V(-7, 14, -6), V(-6.2, 0.6, -5), top ? 0 : 0.9);
    camera.fov = 40; if (top) { camera.position.set(1.4, 3.8, 12.2); camera.lookAt(0.35, 6.3, 0); } else { camera.position.set(-1.2, 4.2, 11.4); camera.lookAt(0.1, 5.3, 0); } camera.updateProjectionMatrix();
  },
};
