// THE MORNING AFTER: Ohm walks out of the forest into his burnt village; smoke still rises. Side tracking -> wide.
import * as W from '../../lib/world.js';
import { dur, palmMark, setCam, L3 } from './common.js';
export default {
  duration: dur(18), mood: 'sunset', bloom: 0.45,
  setup({ scene, createOhm, lib, lights }) {
    lights.key.position.set(-14, 6, -10); lights.key.intensity = 2.2; lights.key.color.set(0xffb878); lights.hemi.intensity = 0.7;
    scene.background.set(0xd89070); scene.fog.color.set(0xc08a74); scene.fog.near = 30; scene.fog.far = 140;
    const v = W.ruinedVillage(scene, lib, { seed: 41 });
    const ohm = createOhm(); ohm.root.rotation.y = 0; scene.add(ohm.root);
    palmMark(ohm).set(0.5);
    const ash = lib.particles(scene, { count: 300, area: 40, height: 14, color: 0x9a8a80, size: 0.08, seed: 3 });
    return { v, ohm, ash };
  },
  update(t, { camera, actions: A }, { v, ohm, ash }) {
    const D = dur(18), wk = A.progress(t, 0, D - 0.6, (x) => x);
    ohm.root.position.set(1.5, 0, A.lerp(-32, -16, wk));
    const stopK = A.progress(t, D - 1.0, D);
    ohm.setPose(A.addPose(A.blendPose(A.walk(t, { speed: 0.75 }), A.POSES.sad, stopK), { head: [0.15, Math.sin(t * 0.8) * 0.3, 0] }));
    ohm.setExpression('sad', A.isBlinking(t));
    v.update(t); ash.update(t, { fall: 0.6, drift: 0.8 });
    const z = ohm.root.position.z, k = A.progress(t, 0, D, A.ease.inOut);
    setCam(camera, L3(A, [4.0, 5.2, z - 7], [3.0, 9.0, z - 13], k), L3(A, [1.0, 4.4, z + 6], [0.5, 3.0, z + 30], k), A.lerp(42, 48, k), t);
  },
};
