// THE BURST (peak): slow motion — the black fireball closes in, Ohm throws up his hand, and white light explodes
// from his palm as a shield. Side close-up, then wide flash with shake.
import * as THREE from 'three';
import * as W from '../../lib/world.js';
import { dur, temple, palmMark, setCam, L3 } from './common.js';
const BURST = 3.45;   // "ระเบิดออก" in the narration
const _v = new THREE.Vector3();
export default {
  duration: dur(13), mood: 'mystery', bloom: 0.6,
  setup({ scene, camera, createOhm, lib, lights }) {
    const set = temple(scene, lib, lights, {});
    set.doorLight.intensity = 12;
    const ohm = createOhm(); ohm.root.position.set(0, 0, -3.7); scene.add(ohm.root);
    const mark = palmMark(ohm);
    const fb = W.fireball(scene, { size: 1.0 });
    const sh = W.shieldBurst(scene, { r: 2.8 }); sh.group.position.set(0.7, 5.0, -1.7);
    const ov = W.screenOverlay(scene, camera);
    return { ...set, ohm, mark, fb, sh, ov };
  },
  update(t, { camera, actions: A, lights }, { T, dust, ohm, mark, fb, sh, ov }) {
    const raise = A.progress(t, 0.3, 1.1, A.ease.out), b = A.progress(t, BURST, BURST + 0.35, A.ease.out);
    let pose = A.blendPose(A.POSES.alert, { shoulderL: [-1.6, 0, 0.12], elbowL: [-0.4, 0, 0], head: [0.15, 0.4, 0], torso: [0.08, 0.3, 0], hipL: [-0.2, 0, 0.1], kneeL: [0.3, 0, 0], hipsY: -0.12 }, raise);
    pose = A.blendPose(pose, { shoulderL: [-1.55, 0, 0.05], elbowL: [-0.1, 0, 0], head: [-0.02, 0.05, 0], torso: [-0.05, 0.05, 0], hipL: [-0.35, 0, 0.1], kneeL: [0.35, 0, 0], hipsY: -0.15 }, b);
    ohm.setPose(A.addPose(pose, A.idle(t, 0.5)));
    ohm.root.updateMatrixWorld(true); mark.orb.getWorldPosition(_v); sh.group.position.set(_v.x, _v.y, _v.z + 0.4);   // shield grows out of the palm
    ohm.setExpression(t < BURST ? 'scared' : 'surprised', t > 1.2 && t < BURST);   // eyes shut just before the burst
    mark.set(0.8 + A.progress(t, 2.6, BURST) * 0.7, t);   // review: the palm glow alone washed out the close-up
    const fly = A.progress(t, 0, BURST, (x) => 1 - Math.pow(1 - x, 1.6));
    fb.group.position.set(0.6, 5.0, A.lerp(4.5, -1.2, fly)); fb.update(t * 0.4, 1 - b); fb.group.visible = b < 0.97;
    sh.update(t, b, A.progress(t, BURST + 0.5, BURST + 1.6) * 0.55);   // review: keep Ohm readable after the flash
    sh.halo.material.opacity *= 0.45;
    T.glyphs.forEach((g) => { g.material.emissiveIntensity = 1 + b * 3; }); lights.hemi.intensity = 0.55 + b * 0.35;
    dust.update(t, { drift: 0.3 + b * 2 });
    ov.set(0xffffff, Math.max(0, b - A.progress(t, BURST + 0.1, BURST + 0.6)) * 0.4);
    let pos, look, fov;
    if (t < BURST) { const k = A.progress(t, 0, BURST, A.ease.inOut); pos = L3(A, [6.6, 5.2, -0.4], [5.0, 5.1, -1.4], k); look = L3(A, [0.3, 5.0, -2.0], [0.3, 5.0, -2.9], k); fov = A.lerp(40, 34, k); }
    else { const k = A.progress(t, BURST, dur(13), A.ease.out); pos = L3(A, [-3, 7.5, 12], [-2.4, 7.0, 10.5], k); look = [0, 4.8, -2]; fov = 46; }
    setCam(camera, pos, look, fov, t, W.shake(t, b * 0.2 * (1 - A.progress(t, BURST + 0.4, dur(13)))));
  },
};
