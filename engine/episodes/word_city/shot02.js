// Scene 2 (10.4 s): Ohm arrives, talks non-stop at the stall, counter crashes 100 -> 3.
// VO: l06 0.2 | l07 1.8–5.9 | l08 6.1 | l09 7.6 (pause end 8.7)
import * as T from '../../lib/toonworld.js';
import { talking } from '../../lib/townsfolk.js';
import { buildSet, crowd, traffic, wordCounter, townie, cutCam, makeOhm, ohmTalk, HAND_ON_MOUTH } from './common.js';

const drop = (t) => { if (t < 1.9) return 100; if (t > 5.9) return 3; const k = (t - 1.9) / 4.0; return 100 - 97 * (1 - Math.pow(1 - k, 1.6)); };

import { withSubs } from './subs.js';

export default withSubs({
  duration: 10.4, mood: 'day', bloom: 0.3,
  setup({ scene, stage, lights, createOhm }) {
    const set = buildSet(scene, stage, lights, { mode: 'day', seed: 4 });
    const cr = crowd(scene, { seed: 2 });
    const tr = traffic(scene, set.S, { cars: 3, seed: 11 });
    const vendor = townie(11, { shirt: 0xffffff, hairStyle: 'bald', beard: true }); vendor.root.position.set(11.8, 0, -10); vendor.root.rotation.y = Math.PI / 2; scene.add(vendor.root);
    const vc = wordCounter(vendor.root, { n: 81, y: vendor.height + 1.1 });
    const O = makeOhm(scene, createOhm, { x: 17.5, z: 50, ry: Math.PI });
    return { cr, tr, vendor, vc, O };
  },
  update(t, { camera, actions: A }, s) {
    T.tick(t); s.cr.update(t); s.tr.update(t);
    const { ohm, counter } = s.O;
    if (t < 1.8) {                                   // walking in, waving
      ohm.root.position.set(17.5, 0, 46 - t * 6); ohm.root.rotation.y = Math.PI;
      ohm.setPose(A.addPose(A.walk(t, { speed: 1.2 }), t > 0.4 ? { shoulderR: [-0.3, 0, -2.3 + Math.sin(t * 9) * 0.3], elbowR: [-0.9, 0, 0] } : {}));
      ohm.setExpression('happy', A.isBlinking(t));
    } else {                                         // at the stall, chatting
      ohm.root.position.set(17.8, 0, -4.2); ohm.root.rotation.y = -1.65 + A.progress(t, 6.0, 6.5) * 0.5;
      const gest = A.poseAt([[1.8, 'relaxed'], [2.4, 'wave'], [3.0, { shoulderR: [-1.3, 0, -0.5], elbowR: [-0.6, 0, 0] }], [3.6, { shoulderL: [-1.2, 0, 0.6], elbowL: [-0.7, 0, 0] }], [4.3, 'pointFwd'], [5.0, { shoulderR: [-0.8, 0, -0.9], elbowR: [-0.9, 0, 0], shoulderL: [-0.8, 0, 0.9], elbowL: [-0.9, 0, 0] }], [5.8, 'relaxed'], [6.3, 'shocked'], [8.3, 'shocked'], [8.7, HAND_ON_MOUTH], [10.4, HAND_ON_MOUTH]], t);
      ohm.setPose(A.addPose(gest, A.idle(t)));
      ohm.setExpression(t < 5.9 ? ohmTalk(t) : t < 7.6 ? 'surprised' : 'scared', t > 6 && A.isBlinking(t));
    }
    counter.set(drop(t));
    const lastTick = t > 5.9 && t < 6.2 ? 1.25 : 1;
    counter.pop(t > 7.6 ? 1 + 0.12 * Math.max(0, Math.sin(t * 9)) : lastTick);
    s.vendor.setPose(A.addPose({ head: [0, Math.sin(t * 6) * (t > 2 && t < 6 ? 0.12 : 0), 0], torso: [t > 3 ? -0.08 : 0, 0, 0] }, A.idle(t + 1)));
    s.vendor.setExpression(t > 2.5 ? 'surprised' : 'smile', A.isBlinking(t, 4));
    cutCam(camera, [
      [0, 1.8, { pos: [15.5, 3.2, 20], look: [17.5, 5.5, 38], fov: 38 }, { pos: [16, 3.6, 22], look: [17.5, 5.8, 34], fov: 38 }],
      [1.8, 6.0, { pos: [8, 7.2, 8], look: [16.2, 5.4, -5.5], fov: 44 }, { pos: [9.5, 7.0, 5], look: [16.4, 5.6, -5.5], fov: 42 }],
      [6.0, 7.6, { pos: [9.5, 6.4, 0], look: [17.8, 5.8, -4.2], fov: 36 }, { pos: [10.5, 6.3, -0.6], look: [17.8, 5.8, -4.2], fov: 33 }],
      [7.6, 10.4, { pos: [10.6, 5.8, -1.2], look: [17.8, 5.6, -4.2], fov: 38 }, { pos: [11.6, 5.7, -1.6], look: [17.8, 5.6, -4.2], fov: 35 }],
    ], t);
  },
}, 14.5);
