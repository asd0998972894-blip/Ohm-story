// Test: every transformation used in spin-battle ep1 (lib/forms.js) on Ohm and Red
import * as F from '../lib/forms.js';
import { createRival } from '../lib/rival.js';
export default {
  duration: 3, mood: 'mystery', bloom: 0.5,
  setup({ scene, createOhm, lib }) {
    lib.ground(scene, { color: 0x3a3a48, studs: false });
    const ohm = createOhm(); ohm.root.position.set(-3.5, 0, 0); ohm.root.rotation.y = 0.5; scene.add(ohm.root);
    const red = createRival(); red.root.position.set(3.5, 0, 0); red.root.rotation.y = -0.5; scene.add(red.root);
    const k = {
      dragon: F.dragonKit(ohm), banana: F.bananaKit(ohm), phoenix: F.phoenixKit(scene, ohm, { side: 1 }), aO: F.createAura(scene, ohm),
      robot: F.robotKit(red), hammer: F.hammerKit(red), wolf: F.wolfKit(red, { side: 1 }), aR: F.createAura(scene, red, { seed: 9 }),
    };
    return { ohm, red, k };
  },
  update(t, { camera, actions: A, lib }, { ohm, red, k }) {
    ohm.setPose(A.addPose(A.POSES.fightReady, A.idle(t))); red.setPose(A.addPose(A.POSES.fightReady, A.idle(t + 1)));
    ohm.setExpression('determined'); red.setExpression('smirk');
    for (const n of ['dragon', 'banana', 'phoenix', 'robot', 'hammer', 'wolf']) k[n].set(1, t);
    k.aO.update(t, { fire: 1 }); k.aR.update(t, { water: 1 });
    lib.cameraAt(camera, [[0, { pos: [0, 5, 19], look: [0, 3.8, 0], fov: 40 }]], t);
  },
};
