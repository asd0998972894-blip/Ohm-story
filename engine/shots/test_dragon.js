// Test: the ancient black dragon (lib/monsters.js) on the ruined peak. Orbit to check its design from all sides.
import * as T from '../lib/toonworld.js';
import { dragon } from '../lib/monsters.js';
export default {
  duration: 6, mood: 'danger', bloom: 0.6,
  setup({ scene, stage, lights, createOhm }) {
    T.toonLighting(stage, lights, 'storm');
    const W = T.ruinedPeak(scene, { seed: 3 });
    const D = dragon(scene, { scale: 1.6 }); D.root.position.set(0, 0, 40); D.root.rotation.y = Math.PI;
    const ohm = createOhm(); scene.add(ohm.root);
    return { W, D, ohm };
  },
  update(t, { camera, lib, actions: A }, { W, D, ohm }) {
    T.tick(t); W.tick(t);
    D.update(t, { spread: 1, flap: 0.3, roar: A.progress(t, 2, 3) * (1 - A.progress(t, 4, 5)), core: 0.6 });
    ohm.setPose(A.addPose(A.POSES.alert, A.idle(t)));
    const a = -0.6 + t * 0.45, R = 95;
    camera.position.set(Math.sin(a) * R, 22, 40 + Math.cos(a) * -R);
    camera.fov = 45; camera.updateProjectionMatrix(); camera.lookAt(0, 18, 30);
  },
};
