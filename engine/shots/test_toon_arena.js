// Toon World: Spin Battle arena at dusk (lib/arena.js). Establishing crane down onto Ohm on the ring.
import { createArena, ARENA_TOP } from '../lib/arena.js';
import * as T from '../lib/toonworld.js';  // cinematicDOF

export default {
  duration: 5, mood: 'sunset', bloom: 0.55,
  setup({ scene, stage, lights, createOhm }) {
    const arena = createArena(scene);
    // same warm key / violet rim as the Spin Battle episodes
    lights.key.color.set(0xffb27a); lights.key.intensity = 2.6; lights.key.position.set(-9, 15, 12);
    Object.assign(lights.key.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, far: 80 }); lights.key.shadow.camera.updateProjectionMatrix();
    lights.rim.color.set(0xd0a0ff); lights.rim.intensity = 2.1; lights.rim.position.set(10, 11, -14);
    lights.hemi.color.set(0x9aa0ff); lights.hemi.groundColor.set(0x3a2a24); lights.hemi.intensity = 1.05;
    lights.fill.color.set(0x6a5a8a); lights.fill.intensity = 0.6;
    const ohm = createOhm(); ohm.root.position.set(0, ARENA_TOP, 3); scene.add(ohm.root);
    const dof = T.cinematicDOF(stage, { focus: 60, aperture: 0.00008, maxblur: 0.003 });
    return { arena, ohm, dof };
  },
  update(t, { camera, actions: A, lib }, { arena, ohm, dof }) {
    arena.update(t);
    const pose = A.poseAt([[0, 'relaxed'], [2.6, 'relaxed'], [3.3, 'fightReady']], t);
    ohm.setPose(A.addPose(pose, A.idle(t)));
    ohm.setExpression(t < 2.8 ? 'neutral' : 'determined', A.isBlinking(t));
    lib.cameraAt(camera, [
      [0, { pos: [7, 34, 60], look: [0, 2, -10], fov: 40 }],
      [5, { pos: [5, 4.2, 16], look: [0.5, 4.2, 0], fov: 36 }],
    ], t);
    dof.focus = camera.position.distanceTo(ohm.root.position);
  },
};
