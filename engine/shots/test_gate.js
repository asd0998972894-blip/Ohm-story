import * as T from '../lib/toonworld.js';
export default {
  duration: 4, mood: 'mystery', bloom: 0.7,
  setup({ scene, stage, lights, createOhm }) {
    T.toonLighting(stage, lights, 'dungeon');
    const Gt = T.dungeonGate(scene);
    const ohm = createOhm(); scene.add(ohm.root); ohm.root.position.copy(Gt.stepsFront); ohm.root.position.z += 20; ohm.root.rotation.y = Math.PI;
    return { Gt, ohm };
  },
  update(t, { camera, actions: A, lib }, s) {
    T.tick(t); s.Gt.tick(t); s.ohm.setPose(A.addPose(A.POSES.stand, A.idle(t)));
    lib.cameraAt(camera, [[0, { pos: [0, 8, 30], look: [0, 25, -78], fov: 55 }], [4, { pos: [0, 10, 10], look: [0, 25, -78], fov: 55 }]], t);
  },
};
