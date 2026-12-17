// Test: the spin wheel next to Ohm and his rival Red (lib/wheel.js, lib/rival.js)
import { createWheel, spinAngle, stopAngle } from '../lib/wheel.js';
import { createRival } from '../lib/rival.js';

export default {
  duration: 4, mood: 'studio',
  setup({ scene, createOhm, lib }) {
    lib.ground(scene, { color: 0x3a3a48, studs: false });
    const wheel = createWheel(); wheel.root.position.set(2.2, 0, 0); scene.add(wheel.root);
    const ohm = createOhm(); ohm.root.position.set(-3.2, 0, 0.5); scene.add(ohm.root);
    const red = createRival(); red.root.position.set(-6.8, 0, -1); scene.add(red.root);
    return { wheel, ohm, red, a1: stopAngle(0, 6, { land: 0.6 }) };
  },
  update(t, { camera, actions: A, lib }, { wheel, ohm, red, a1 }) {
    const ang = spinAngle(t, 0.2, 3.2, 0, a1), sp = Math.abs(spinAngle(t + 0.02, 0.2, 3.2, 0, a1) - ang) / 0.02;
    wheel.update(t, { angle: ang, speed: sp, winner: 6, win: 0, face: 0 });
    ohm.setPose(A.addPose(A.POSES.relaxed, A.idle(t))); red.setPose(A.addPose(A.POSES.armsCrossed, A.idle(t + 1)));
    ohm.setExpression('serious'); red.setExpression('smirk');
    lib.cameraAt(camera, [[0, { pos: [-1.5, 4.5, 17], look: [-1.5, 3.6, 0], fov: 38 }]], t);
  },
};
