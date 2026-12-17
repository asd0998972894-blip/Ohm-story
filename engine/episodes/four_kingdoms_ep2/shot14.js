// THE BLACK FLAME VANISHES: it shatters into white sparks against the shield and is gone; Ohm lowers his hand
// and stares at his glowing palm. Slow push in.
import * as W from '../../lib/world.js';
import { dur, temple, palmMark, sparks, setCam, L3 } from './common.js';
export default {
  duration: dur(14), mood: 'mystery', bloom: 0.55,
  setup({ scene, createOhm, lib, lights }) {
    const set = temple(scene, lib, lights, {});
    set.doorLight.intensity = 12;
    const ohm = createOhm(); ohm.root.position.set(0, 0, -3.7); scene.add(ohm.root);
    const mark = palmMark(ohm);
    const fb = W.fireball(scene, { size: 1.0 }); fb.group.position.set(0.7, 5.0, -0.9);
    const sh = W.shieldBurst(scene, { r: 2.8 }); sh.group.position.set(0.7, 5.0, -1.7);
    const sp = sparks(scene, { n: 70, r: 6 }); sp.group.position.set(0.7, 5.0, -1.0);
    return { ...set, ohm, mark, fb, sh, sp };
  },
  update(t, { camera, actions: A, lights }, { T, dust, ohm, mark, fb, sh, sp }) {
    const crack = A.progress(t, 0, 1.0), pop = A.progress(t, 0.95, 2.2, A.ease.out);
    fb.update(t, (1 - crack * 0.6) * (1 - pop)); fb.group.visible = pop < 0.6;
    fb.group.position.x = 0.7 + W.shake(t, 0.15 * (1 - pop))[0];
    sp.update(t, t < 0.95 ? 0 : pop);
    sh.update(t, 1, A.progress(t, 0.2, 1.4));
    const lower = A.progress(t, 2.0, 2.9, A.ease.inOut);
    let pose = A.blendPose({ shoulderL: [-1.55, 0, 0.05], elbowL: [-0.1, 0, 0], hipL: [-0.35, 0, 0.1], kneeL: [0.35, 0, 0], hipsY: -0.15 },
      { shoulderL: [-0.9, -0.4, 0.1], elbowL: [-1.2, 0, 0], head: [0.4, 0.1, 0], torso: [0.06, 0, 0] }, lower);
    ohm.setPose(A.addPose(pose, A.idle(t)));
    ohm.setExpression(t < 2.4 ? 'surprised' : 'thinking', A.isBlinking(t));
    mark.set(1.6 - lower * 0.4, t);
    T.glyphs.forEach((g) => { g.material.emissiveIntensity = 3 - pop * 2; }); lights.hemi.intensity = 1.2 - pop * 0.6;
    dust.update(t, { drift: 0.5 });
    const k = A.progress(t, 0, dur(14), A.ease.inOut);
    setCam(camera, L3(A, [4.6, 5.4, 5.0], [1.8, 5.3, 2.0], k), L3(A, [0.5, 5.0, -1.8], [0.2, 4.9, -3.4], k), A.lerp(40, 34, k), t);
  },
};
