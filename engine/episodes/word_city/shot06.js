// Scene 6 (8.5 s): dusk. The old man, mum and kid walk off; Ohm waves goodbye (100 again). Camera cranes up over the
// glowing city - counters shining above everyone.  VO: l22 0.3 | l23 3.7
import * as T from '../../lib/toonworld.js';
import { buildSet, crowd, traffic, wordCounter, mouthZip, townie, cutCam, makeOhm } from './common.js';

import { withSubs } from './subs.js';

export default withSubs({
  duration: 8.5, mood: 'sunset', bloom: 0.45,
  setup({ scene, stage, lights, createOhm }) {
    const set = buildSet(scene, stage, lights, { mode: 'dusk', seed: 4 });
    const cr = crowd(scene, { seed: 6, density: 1.4 });
    const tr = traffic(scene, set.S, { cars: 3, seed: 21 });
    const O = makeOhm(scene, createOhm, { x: 16, z: 8, ry: Math.PI, n: 100 });
    const old = townie(60, { old: true, beard: true, shirt: 0x8a6a4a, pants: 0x4a3a2a, hairStyle: 'short' }); scene.add(old.root);
    wordCounter(old.root, { n: 0, y: old.height + 0.9 }); mouthZip(old.head).set(1);
    const kid = townie(70, { kid: true, shirt: 0xf2c94c, pants: 0x24486a, skin: 0xf5d0b5, hair: 0x4a2e1a }); scene.add(kid.root);
    wordCounter(kid.root, { n: 63, y: kid.height + 0.8, size: 0.9 });
    const mom = townie(71, { hairStyle: 'long', shirt: 0xbb6bd9, skin: 0xf5d0b5, hair: 0x4a2e1a }); scene.add(mom.root);
    wordCounter(mom.root, { n: 0, y: mom.height + 1.0 }); mouthZip(mom.head).set(1);
    return { cr, tr, O, group: [[old, 2], [kid, 7.5], [mom, 12]] };
  },
  update(t, { camera, actions: A }, s) {
    T.tick(t); s.cr.update(t); s.tr.update(t);
    for (const [p, off] of s.group) {
      const z = off - t * 3.2; p.root.position.set(18.5, 0, z); p.root.rotation.y = Math.PI;
      p.setPose(A.addPose(A.walk(t + off, { speed: 0.75 }), t < 2.5 && p === s.group[0][0] ? { shoulderR: [-0.3, 0, -2.3 + Math.sin(t * 8) * 0.3], elbowR: [-0.8, 0, 0] } : {}));
      p.setExpression('happy', A.isBlinking(t, off));
    }
    const { ohm, counter } = s.O;
    ohm.root.rotation.y = Math.PI - 0.35;
    ohm.setPose(A.addPose(A.poseAt([[0, { shoulderR: [-0.3, 0, -2.3], elbowR: [-0.9, 0, 0] }], [3.4, { shoulderR: [-0.3, 0, -2.3], elbowR: [-0.9, 0, 0] }], [4.2, 'relaxed'], [8.5, 'relaxed']], t),
      A.addPose(t < 3.4 ? { shoulderR: [0, 0, Math.sin(t * 8) * 0.3] } : {}, A.idle(t))));
    ohm.setExpression('happy', A.isBlinking(t));
    counter.set(100);
    cutCam(camera, [
      [0, 3.6, { pos: [12.5, 6.0, -5], look: [16.5, 5.4, 7], fov: 38 }, { pos: [13, 6.2, -3], look: [16.5, 5.6, 7], fov: 34 }],
      [3.6, 8.5, { pos: [20, 9, 22], look: [16, 5, 4], fov: 40 }, { pos: [48, 85, 110], look: [14, 0, -30], fov: 44 }],
    ], t);
  },
}, 56.6);
