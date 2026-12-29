// Test: the toon world at night (lib/toonworld.js). Aerial crane over the castle town while a red beam
// fires from the spire into a swirling sky, then down to Ohm on the plaza as a magic circle ignites under him.
import * as T from '../lib/toonworld.js';

export default {
  duration: 6,
  mood: 'mystery',
  bloom: 0.7,
  setup({ scene, stage, createOhm, lights }) {
    T.toonLighting(stage, lights, 'night');
    const K = T.kingdom(scene, { mode: 'night', seed: 1 });
    const top = K.castle.spireTop;
    const beam = T.energyBeam(scene, { from: [top.x, top.y - 6, top.z], to: [top.x - 20, 700, top.z - 180], color: 0xff3344, width: 2.6 });
    const circle = T.magicCircle(scene, { x: 0, z: 2, radius: 7, color: 0xff2a3a });
    const rift = T.rift(scene, { position: [-130, 75, -110], height: 75, width: 26 });
    rift.mesh.rotation.y = 0.6;
    const bolt = T.lightning(scene, { from: [220, 280, -200], to: [160, 0, -130], seed: 4, width: 1.0 });
    const fires = [[-120, 140], [100, 175], [-175, -25], [180, 30]].map(([x, z], i) => T.toonFire(scene, { x, z, scale: 6, seed: i + 1 }));
    const dust = T.floaters(scene, { center: [0, 0, 4], area: 34, height: 10, color: 0xffc880, size: 0.12, count: 220 });
    const dof = T.cinematicDOF(stage, { focus: 450, aperture: 0.0002, maxblur: 0.003 });
    const ohm = createOhm(); ohm.root.position.set(0, 0, 2); scene.add(ohm.root);
    return { ohm, beam, circle, rift, bolt, fires, dust, dof };
  },
  update(t, { camera, actions: A, lib }, { ohm, beam, circle, rift, bolt, fires, dust, dof }) {
    T.tick(t);
    dust.update(t);
    beam.update(t, { grow: A.progress(t, 0.3, 1.6, A.ease.out) });
    circle.update(t, { on: A.progress(t, 3.0, 3.6, A.ease.out) });
    rift.open = A.progress(t, 3.6, 4.6, A.ease.out);
    bolt.update(t, { on: t > 4.3 && t < 4.9 ? 1 : 0 });
    fires.forEach((f) => f.update(t));
    // Ohm: alert idle, then looks up at the sky when the circle lights
    let pose = A.poseAt([[0, 'alert'], [3.2, 'alert'], [3.8, 'lookUp'], [5.2, 'lookUp'], [5.8, 'fightReady']], t);
    ohm.setPose(A.addPose(pose, A.idle(t)));
    ohm.setExpression(t < 3.3 ? 'serious' : t < 5.2 ? 'surprised' : 'determined', A.isBlinking(t));
    // camera: aerial crane down over the town -> low angle on Ohm with the castle behind
    lib.cameraAt(camera, [
      [0, { pos: [210, 290, 400], look: [0, 50, -180], fov: 40 }],
      [2.8, { pos: [6, 4, 26], look: [-12, 16, -60], fov: 38 }],
      [6, { pos: [3.5, 1.6, 13], look: [0, 6.5, 0], fov: 34 }],
    ], t);
    // depth of field: deep focus in the aerial, then focus on Ohm with the castle softly blurred
    const near = A.progress(t, 2.0, 3.2);
    dof.focus = A.lerp(450, camera.position.distanceTo(ohm.root.position), near);
    dof.aperture = A.lerp(0.00001, 0.00012, near);
  },
};
