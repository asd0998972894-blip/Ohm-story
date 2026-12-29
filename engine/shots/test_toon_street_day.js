// Test: the toon world's modern street (lib/toonworld.js street + car). Ohm waits on the sidewalk, a car drives
// past him, he turns to watch it go. Shows asphalt, markings, curbs, lamps, houses, trees, parked cars, mountains.
import * as T from '../lib/toonworld.js';

export default {
  duration: 5,
  mood: 'day',
  bloom: 0.15,
  setup({ scene, stage, createOhm, lights }) {
    T.toonLighting(stage, lights, 'day');
    const S = T.street(scene, { mode: 'day', seed: 4 });
    const mover = T.car(S.root, { x: 1.8, z: -60, ry: 0, type: 'sedan', color: 0xd83a3a, mode: 'day' });   // in street metres
    const dof = T.cinematicDOF(stage, { focus: 30, aperture: 0.00006, maxblur: 0.003 });
    const ohm = createOhm(); ohm.root.position.set(S.sidewalkX - 1, 0.54, 6); ohm.root.rotation.y = -0.5; scene.add(ohm.root);
    return { S, mover, ohm, dof };
  },
  update(t, { camera, actions: A, lib }, { S, mover, ohm, dof }) {
    T.tick(t);
    const speed = 14;                                                  // metres per second
    mover.group.position.z = -62 + t * speed;
    mover.update(t, { speed });
    const carZ = mover.group.position.z * S.scale;
    const look = Math.max(-0.2, Math.min(1.0, (ohm.root.position.z - carZ) / 60));
    const pose = A.poseAt([[0, 'relaxed'], [3.2, 'relaxed'], [3.8, 'wave'], [5, 'wave']], t);
    ohm.setPose(A.addPose(A.addPose(pose, { head: [0, look * 0.6, 0] }), A.idle(t)));
    ohm.setExpression(t < 2.6 ? 'surprised' : 'happy', A.isBlinking(t));
    lib.cameraAt(camera, [
      [0, { pos: [S.sidewalkX + 1.5, 4, 30], look: [-4, 5, -80], fov: 40 }],
      [5, { pos: [S.sidewalkX + 1, 3.8, 22], look: [-2, 5, -60], fov: 38 }],
    ], t);
    dof.focus = camera.position.distanceTo(ohm.root.position);
  },
};
