// "MY MASTER HAS BEEN LOOKING FOR YOU": at the doorway the commander stops, turns his head back, red eyes flare
// in the dark — then black smoke swallows him and he is gone. Close push.
import * as THREE from 'three';
import * as W from '../../lib/world.js';
import { dur, temple, setCam, L3 } from './common.js';
export default {
  duration: dur(17), mood: 'mystery', bloom: 0.6,
  setup({ scene, lib, lights }) {
    const set = temple(scene, lib, lights, { doorEmissive: 0.04 });
    set.doorLight.intensity = 4; lights.hemi.intensity = 0.5;
    set.dust.points.visible = false;   // review: a near-camera mote read as a stray white square
    const key = new THREE.PointLight(0x8a90ff, 40, 16, 1.4); key.position.set(3.0, 9.0, 8.0); scene.add(key);
    const rim = new THREE.PointLight(0xff3a2a, 60, 14, 1.4); rim.position.set(-2.0, 8.0, 15.5); scene.add(rim);
    const c = W.createCommander(); c.root.position.set(0, 0, 12.2); scene.add(c.root);   // facing out (+z), back to us
    const eyes = W.haloSprite(0xff2020, 1.4); eyes.position.set(0, 0.8, 0.95); c.joints.head.add(eyes);
    const sm = W.smoke(scene, { x: 0, y: 0, z: 12.4, n: 26, size: 4, h: 9, color: 0x08060a, opacity: 0.95, seed: 7, speed: 0.35, spread: 4 });
    return { ...set, c, eyes, sm };
  },
  update(t, { camera, actions: A }, { dust, c, eyes, sm }) {
    const D = dur(17), stop = A.progress(t, 0, 1.0), turn = A.progress(t, 2.2, 3.2, A.ease.inOut), flare = A.progress(t, 3.8, 4.3);
    const gone = A.progress(t, 5.0, 6.6, A.ease.inOut);
    c.root.position.z = 12.2 + (1 - stop) * -1.2;
    c.setPose(A.addPose(A.blendPose(A.walk(t, { speed: 0.7, amount: 1 - stop }), { head: [0, Math.PI * 0.62 * turn, 0], torso: [0, 0.35 * turn, 0] }, stop), { capeSway: Math.sin(t * 2) * 0.06 }));
    c.setExpression('stern');
    sm.update(t, A.progress(t, 4.6, 5.4)); W.setOpacity(c.root, 1 - gone);
    eyes.material.opacity = flare * (0.7 + 0.3 * Math.sin(t * 9)) * (1 - gone); eyes.visible = flare > 0.01 && gone < 0.99;
    dust.update(t, { drift: 0.3 });
    const k = A.progress(t, 0, D, A.ease.inOut);
    setCam(camera, L3(A, [2.2, 6.2, 3.5], [1.0, 7.2, 7.2], k), L3(A, [0, 6.5, 12], [0, 7.5, 12.2], k), A.lerp(40, 32, k), t);
  },
};
