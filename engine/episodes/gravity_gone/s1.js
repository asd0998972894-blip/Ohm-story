// Scene 1 (0 - 3.9): the hook. The whole town floats up, and only Ohm stays on the ground.
import { createStreet, ohmActor, rig, num, ramp, dist, E, wob, PI } from './world.js';
export default { duration: 3.9, mood: 'day', setup(ctx) { const W = createStreet(ctx, { storm: false }), O = ohmActor(ctx, W); return { W, O }; },
  update(t, { camera, actions: A }, { W, O }) {
    const P = W.post, cut = t < 2.2 ? 'a' : 'b', idl = A.idle(t, 1);
    W.L.focus(0, -8, 52); W.update(t + 2, { up: num([[0, 0.2], [2.2, 0.66, E.io], [3.9, 0.84, E.lin]], t) });
    if (cut === 'a') {                                                                                    // he stands with his back to us while everything around him is leaving the ground
      O.place(t, 2.1, 5.5, PI - 0.1, A.addPose(A.blendPose(A.POSES.alert, { ...A.POSES.lookUp, shoulderL: [-0.2, 0, 0.3], shoulderR: [-0.2, 0, -0.3], elbowL: [-0.5, 0, 0], elbowR: [-0.5, 0, 0] }, ramp(t, 0.3, 1.5)), idl), 'surprised');
      rig(camera, [[0, { p: [0.9, 1.3, 19.4], l: [0.1, 6.3, -8], f: 55, r: 0.05 }], [0.5, { p: [0.9, 1.5, 19.8], l: [0.1, 6.9, -8], f: 55, r: 0.04 }], [2.2, { p: [0.3, 4.6, 24.0], l: [-0.4, 13.0, -14], f: 54, r: -0.02 }]], t); P.dof(26, 0.25, 6, 0.6);
    } else {                                                                                              // he looks around, down at his own feet, then at us
      const look = num([[2.2, [-0.12, -0.4]], [2.5, [0.36, 0.0]], [2.95, [0.36, 0.05]], [3.22, [-0.03, 0.0], E.out], [3.9, [-0.03, 0.0]]], t), sh = ramp(t, 2.92, 3.25);
      O.place(t, 3, 5, 0.05, A.addPose(A.blendPose({ ...A.POSES.alert, head: [0, 0, 0] }, { shoulderL: [-0.5, 0, 0.55], shoulderR: [-0.5, 0, -0.55], elbowL: [-1.15, 0, 0], elbowR: [-1.15, 0, 0], torso: [-0.03, 0, 0] }, sh), { ...idl, head: [look[0], look[1], wob(t, 0.4) * 0.02] }), t < 2.95 ? 'surprised' : 'thinking');
      rig(camera, [[2.2, { p: [3.9, 3.0, 19.8], l: [2.3, 5.3, 5], f: 44 }], [3.9, { p: [3.4, 3.7, 16.2], l: [2.7, 5.2, 5], f: 41 }, E.out]], t); P.dof(dist(camera, [3, 5, 5]), 0.5, 7, 0.14);
    }
  } };
