// Test: the Spin Battle EP2 parts (lib/forms.js): Kao = goblin + poison + spear + phoenix + shout,
// Red = slime + earth (rocks) + banana + chicken + meteor, plus the HP bar (lib/hud.js)
import * as THREE from 'three';
import * as F from '../lib/forms.js';
import { createRival } from '../lib/rival.js';
import { createViewer, VIEWER_ACCENTS } from '../lib/viewer.js';
import { createArena, ARENA_TOP } from '../lib/arena.js';
import { createHud, createHpBar } from '../lib/hud.js';
import { setViews } from '../lib/stage.js';
export default {
  duration: 3, mood: 'sunset', bloom: 0.5,
  setup({ scene, stage, lib }) {
    const arena = createArena(scene);
    const kao = createViewer({ name: '@ก้าว', accent: VIEWER_ACCENTS.cyan }); kao.root.position.set(-3.6, ARENA_TOP, 0); kao.root.rotation.y = 0.45; kao.root.scale.setScalar(0.88); scene.add(kao.root);
    const red = createRival(); red.root.position.set(3.6, ARENA_TOP, 0); red.root.rotation.y = -0.45; scene.add(red.root);
    const k = {
      gob: F.goblinKit(kao), spear: F.spearKit(kao, 'R'), phx: F.phoenixKit(scene, kao, { side: -1 }), aK: F.createAura(scene, kao, { seed: 4 }),
      slime: F.slimeKit(scene, red), banana: F.bananaKit(red, 'R'), chick: F.chickenKit(red, { side: 1 }), aR: F.createAura(scene, red, { seed: 9 }), rocks: F.rockOrbitKit(red),
      shout: F.createShout(scene), met: F.createMeteor(scene),
    };
    const hud = createHud(1080, 1920);
    const hpK = createHpBar(hud, { x: 280, y: 1780, w: 440, name: '@ก้าว', color: 0x22d3ff, max: 145 });
    const hpR = createHpBar(hud, { x: 800, y: 1780, w: 440, name: 'เรด', color: 0xff4a4a, max: 196, align: 'right' });
    setViews(stage, [{ camera: stage.camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);
    return { arena, kao, red, k, hpK, hpR, views: stage };
  },
  update(t, { camera, actions: A, lib }, S) {
    const { kao, red, k } = S;
    S.arena.update(t);
    kao.setPose(A.addPose(A.POSES.fightReady, A.idle(t))); red.setPose(A.addPose(A.POSES.fightReady, A.idle(t + 1)));
    kao.setExpression('determined'); red.setExpression('smirk');
    for (const n of ['gob', 'spear', 'phx', 'slime', 'banana', 'chick', 'rocks']) k[n].set(1, t);
    k.aK.update(t, { poison: 1 }); k.aR.update(t, { earth: 1 });
    k.shout.update(t, 9, 9, new THREE.Vector3(-3.4, 5.2, 0.8), new THREE.Vector3(0.6, 0, 0.8));
    k.met.update(t, 1.5, 3.2, new THREE.Vector3(10, 22, -6), new THREE.Vector3(3.6, ARENA_TOP, 0));
    S.hpK.set(145 - t * 30, t, { hpLag: 145 - Math.max(0, t - 0.5) * 30 }); S.hpR.set(196 - t * 20, t);
    lib.cameraAt(camera, [[0, { pos: [0, 6.0, 13.5], look: [0, 4.0, 0], fov: 46 }]], t);
  },
};
