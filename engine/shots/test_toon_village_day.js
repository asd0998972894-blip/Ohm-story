// Test: the toon world by day (lib/toonworld.js). Ohm waves on the plaza; the town of houses and
// thatched huts, cone trees and the castle sit behind him under soft moving clouds.
import * as T from '../lib/toonworld.js';

export default {
  duration: 5,
  mood: 'day',
  bloom: 0.35,
  setup({ scene, stage, createOhm, lights }) {
    T.toonLighting(stage, lights, 'day');
    T.kingdom(scene, { mode: 'day', seed: 2 });
    const dof = T.cinematicDOF(stage, { focus: 80, aperture: 0.0002, maxblur: 0.003 });
    const ohm = createOhm(); ohm.root.position.set(0, 0, 6); ohm.root.rotation.y = 0.25; scene.add(ohm.root);
    return { ohm, dof };
  },
  update(t, { camera, actions: A, lib }, { ohm, dof }) {
    T.tick(t);
    const pose = A.poseAt([[0, 'relaxed'], [1.0, 'relaxed'], [1.5, 'wave'], [3.6, 'wave'], [4.2, 'relaxed']], t);
    const waveSwing = t > 1.5 && t < 3.6 ? { elbowR: [Math.sin(t * 9) * 0.35, 0, 0] } : {};
    ohm.setPose(A.addPose(A.addPose(pose, waveSwing), A.idle(t)));
    ohm.setExpression('happy', A.isBlinking(t));
    lib.cameraAt(camera, [
      [0, { pos: [84, 66, 175], look: [-15, 14, -90], fov: 40 }],
      [2, { pos: [5, 3.2, 24], look: [-14, 12, -60], fov: 38 }],
      [5, { pos: [2.5, 3.4, 15], look: [-2, 5, -5], fov: 34 }],
    ], t);
    const near = A.progress(t, 1.2, 2.2);
    dof.focus = A.lerp(250, camera.position.distanceTo(ohm.root.position), near);
    dof.aperture = A.lerp(0.00001, 0.00012, near);
  },
};
