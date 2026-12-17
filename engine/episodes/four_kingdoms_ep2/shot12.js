// ATTACK: over the commander's shoulder — he hurls a black fireball straight at Ohm. Quick push after it.
import * as W from '../../lib/world.js';
import { dur, temple, commanderWithFlame, setCam, L3 } from './common.js';
export default {
  duration: dur(12), mood: 'mystery', bloom: 0.6,
  setup({ scene, createOhm, lib, lights }) {
    const set = temple(scene, lib, lights, {});
    set.doorLight.intensity = 14;
    const { c, flame } = commanderWithFlame(scene, { z: 8.5 });
    const ohm = createOhm(); ohm.root.position.set(0, 0, -3.7); scene.add(ohm.root);
    const fb = W.fireball(scene, { size: 1.0 });
    return { ...set, c, flame, ohm, fb, hp: new W.THREE.Vector3() };
  },
  update(t, { camera, actions: A }, { dust, c, flame, ohm, fb, hp }) {
    const wind = A.progress(t, 0, 0.6, A.ease.inOut), thr = A.progress(t, 0.6, 0.9, A.ease.out);
    let pose = A.blendPose(A.POSES.stand, { shoulderR: [-2.4, 0, -0.4], elbowR: [-0.8, 0, 0], torso: [0, -0.35, 0] }, wind);
    pose = A.blendPose(pose, { shoulderR: [-1.5, 0, -0.05], elbowR: [-0.05, 0, 0], torso: [0.12, 0.2, 0], hipL: [-0.3, 0, 0], kneeL: [0.3, 0, 0] }, thr);
    c.setPose(A.addPose(pose, { capeSway: thr * 0.25 })); c.setExpression('angry');
    flame.update(t, 1 - thr);
    c.hands.R.getWorldPosition(hp);
    const fly = A.progress(t, 0.85, 2.4, (x) => x);
    fb.group.visible = t > 0.82; fb.update(t, 1);
    fb.group.position.set(A.lerp(hp.x, 0.4, fly), A.lerp(hp.y - 0.5, 5.0, fly), A.lerp(hp.z, -1.2, fly));
    ohm.setPose(A.addPose(A.POSES.alert, A.idle(t))); ohm.setExpression('scared', false);
    dust.update(t, { drift: 0.3 });
    const k = A.progress(t, 0.8, dur(12), A.ease.in);
    setCam(camera, L3(A, [-2.6, 7.2, 13.5], [-1.0, 5.8, 5.0], k), L3(A, [0.5, 5.2, 0], [0.2, 5.0, -3.0], k), A.lerp(40, 34, k), t);
  },
};
