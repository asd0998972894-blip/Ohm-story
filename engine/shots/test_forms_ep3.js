// Look check of the EP3 parts: goblin + shield + cat (viewer), robot + hammer + unicorn (Red), ice block.
import * as THREE from 'three';
import { createRival } from '../lib/rival.js';
import { createViewer, VIEWER_ACCENTS } from '../lib/viewer.js';
import * as F from '../lib/forms.js';
export default {
  duration: 4, mood: 'sunset',
  setup({ scene, lib }) {
    lib.ground(scene, { color: 0x6a5a5a });
    const you = createViewer({ name: '@ปองคุณ', accent: VIEWER_ACCENTS.yellow }), red = createRival();
    you.root.position.set(-1.6, 0, 0); you.root.scale.setScalar(0.86); red.root.position.set(1.9, 0, -4); scene.add(you.root, red.root);
    return { you, red, gob: F.goblinKit(you), sh: F.shieldKit(you), cat: F.catKit(you, { pos: [-2.0, 0, 1.6] }), rob: F.robotKit(red), ham: F.hammerKit(red), uni: F.unicornKit(red, { pos: [2.6, 0, -1] }), aY: F.createAura(scene, you), aR: F.createAura(scene, red, { seed: 5 }), ice: F.iceBlock(scene) };
  },
  update(t, { camera, actions: A }, S) {
    S.you.setPose(A.addPose(A.POSES.fightReady, A.idle(t))); S.red.setPose(A.addPose(A.POSES.fightReady, A.idle(t))); S.you.setExpression('determined'); S.red.setExpression('smirk');
    S.gob.set(1, t); S.sh.set(1); S.cat.set(1, t); S.rob.set(1, t); S.ham.set(1); S.uni.set(1, t, { heal: t > 2 ? 1 : 0 }); S.aY.update(t, { wind: 1 }); S.aR.update(t, { ice: 1 });
    S.ice.set(t > 3 ? 1 : 0); S.ice.group.position.copy(S.you.root.position); S.ice.group.scale.multiplyScalar(0.9);
    const a = t * 0.35 - 0.6; camera.position.set(Math.sin(a) * 14, 5, Math.cos(a) * 14); camera.fov = 50; camera.updateProjectionMatrix(); camera.lookAt(0.3, 3, -1.5);
  },
};
