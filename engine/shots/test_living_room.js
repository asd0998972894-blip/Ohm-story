// Test: realistic living room (lib/interior.js) with blocky Ohm on the sofa.
// Ohm lazily waves "later", then the homework notebook lifts off the desk and floats to him.
import * as I from '../lib/interior.js';

export default {
  duration: 6,
  mood: 'interior',
  bloom: 0.4,
  setup({ scene, stage, createOhm, lib, lights }) {
    const room = I.livingRoom(scene, { time: 'evening', lights, stage });
    const ohm = createOhm(); scene.add(ohm.root);
    const seat = room.sofa.seats[1];
    ohm.root.position.set(...seat);
    const book = I.prop('notebook'); scene.add(book);
    const dust = lib.particles(scene, { count: 300, area: 16, height: 9, color: 0xffe2b0, size: 0.04 });
    dust.points.position.set(-4, 0, -2);
    return { room, ohm, seat, book, dust, deskTop: room.desk.top.toArray() };
  },
  update(t, { camera, actions: A }, s) {
    s.room.tick(t); s.dust.update(t, { drift: 0.25 });
    // pose: relaxed sit -> lazy wave (1.0-2.4) -> notices the floating book (surprised, sits up)
    const wave = A.progress(t, 0.9, 1.4) * (1 - A.progress(t, 2.2, 2.7));
    let pose = A.blendPose(A.POSES.sitSofa, A.POSES.sitLazyWave, Math.max(wave, 0.6 * (1 - A.progress(t, 3.6, 4.2))));
    pose = A.addPose(pose, { elbowR: [Math.sin(t * 9) * 0.25 * wave, 0, 0] });       // little flick of the hand
    const notice = A.progress(t, 3.7, 4.3, A.ease.out);
    pose = A.addPose(pose, { head: [-0.12 * notice, 0.45 * notice, 0], torso: [0.1 * notice, 0.12 * notice, 0] });
    pose = A.addPose(pose, A.idle(t, 0.6));
    s.ohm.setPose(pose);
    s.ohm.setExpression(t < 3.8 ? 'neutral' : 'surprised', A.isBlinking(t));
    // notebook: rests on the desk, rises at 2.6, drifts to hover beside Ohm
    const rise = A.progress(t, 2.6, 5.2, A.ease.inOut);
    const [sx, , sz] = s.seat;
    I.floatProp(s.book, t, { from: s.deskTop, base: [sx - 2.3, 6.3, sz + 3.0], rise, amp: 0.15, spin: 0.15, seed: 1, tilt: 0.9 });
    // camera: slow push in from a wide room view toward Ohm on the sofa
    const k = A.progress(t, 0, 6, A.ease.inOut);
    camera.position.set(A.lerp(4.0, 1.2, k), A.lerp(6.4, 5.0, k), A.lerp(13.5, 9.0, k));
    camera.fov = A.lerp(46, 40, k); camera.updateProjectionMatrix();
    camera.lookAt(A.lerp(-0.8, -0.2, k), A.lerp(3.8, 3.7, k), sz - 0.5);
    camera.rotation.z += Math.sin(t * 1.3) * 0.002;
  },
};
