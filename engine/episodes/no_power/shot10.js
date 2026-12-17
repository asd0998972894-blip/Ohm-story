// S10 16.40-18.33 "ผมวางมือลงไป" : extreme close-up, Ohm's hand comes up and presses flat on the crystal face.
import * as W from './common.js';
const { THREE, A } = W;
const OZ = W.PLAZA[1] + 4.4;

export default {
  duration: 1.93, mood: 'mystery', bloom: 0.55,
  setup(ctx) {
    const { scene, createOhm } = ctx;
    const city = W.buildCity(ctx, { preset: 'golden', shadowCenter: [0, 3, -102], shadowSize: 10, plazaFocus: [0, -96], plazaLights: 2, lampLights: 1 });
    const ohm = createOhm(); ohm.root.position.set(0.3, W.stepY(4.4), OZ); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    ohm.setPose(W.POSE.palmOn); const target = W.ohmHand(ohm, 'R').clone();
    return { city, ohm, target };
  },
  update(t, ctx, { city, ohm, target }) {
    const T = t + 16.4; city.tick(T);
    const reach = A.progress(t, 0.15, 1.05, A.ease.inOut);
    ohm.setPose(A.addPose(A.blendPose(A.POSES.relaxed, W.POSE.palmOn, reach), A.idle(T, 0.4))); ohm.setExpression('determined', A.isBlinking(T));
    city.crystal.setIntensity(1 + (t > 1.05 ? 0.12 * Math.sin((t - 1.05) * 14) * Math.exp(-(t - 1.05) * 3) : 0));
    const k = A.progress(t, 0, 1.93, A.ease.out);
    const p = target.clone().add(new THREE.Vector3(A.lerp(11.5, 9.0, k), A.lerp(0.8, 0.4, k), A.lerp(4.8, 3.6, k)));
    W.cam(ctx, t, p.toArray(), target.clone().add(new THREE.Vector3(-0.6, -0.7, 1.0)).toArray(), 36);
  },
};
