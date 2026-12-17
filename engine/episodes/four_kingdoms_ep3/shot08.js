// THE DOORS OPEN: the giant doors swing inward, golden light pours out over Ohm (39.88-41.72).
import { dur, setCam, L3 } from './common.js';
import { gateSet, guardPose, GUARD_X, GUARD_Z, OHM_Z } from './shot06.js';
export default {
  duration: dur(8), mood: 'sunset', bloom: 0.7, aperture: 0.0004,
  setup({ stage, scene, createOhm, lib, lights }) {
    const S = gateSet(scene, lights, stage);
    const ohm = createOhm(); ohm.root.position.set(0, 0, OHM_Z); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    return { ...S, ohm };
  },
  update(t, { camera, actions: A }, { G, guards, embers, ohm }) {
    const open = A.progress(t, 0, 1.8, A.ease.inOut);
    G.update(t + 39.88, 0.08 + open * 0.92); embers.update(t);
    ohm.setPose(A.addPose(A.POSES.relaxed, A.idle(t))); ohm.setExpression('serious', A.isBlinking(t));
    guards.forEach((g, i) => { const s = i ? 1 : -1; g.root.position.set(s * (GUARD_X + 2.6), 0, GUARD_Z - 2.6); g.root.rotation.y = s * 1.2; g.setPose(A.addPose(guardPose(A, i, 0, t), { torso: [0.3, 0, 0], head: [0.3, 0, 0] })); g.spear.children[0].rotation.z = 0; });
    const k = A.progress(t, 0, dur(8), A.ease.out);
    setCam(camera, L3(A, [1.5, 3.2, 34], [1, 3.6, 28], k), L3(A, [0, 11, 0], [0, 10.5, 0], k), 42, t);
  },
};
