// Scene 3 (9.4 s): Ohm sits silent on a bench (hand on mouth, red 3). Pan to the old man on the next bench: gold 100,
// feeding pigeons, never says a word.  VO: l10 0.3 | l11 3.3 (pause end 4.83) | l12 6.4
import * as T from '../../lib/toonworld.js';
import { buildSet, crowd, traffic, wordCounter, townie, cutCam, makeOhm, sitPose, HAND_ON_MOUTH, pigeons, LAYOUT } from './common.js';

import { withSubs } from './subs.js';

export default withSubs({
  duration: 9.4, mood: 'day', bloom: 0.3,
  setup({ scene, stage, lights, createOhm }) {
    const set = buildSet(scene, stage, lights, { mode: 'day', seed: 4 });
    const cr = crowd(scene, { seed: 3 });
    const tr = traffic(scene, set.S, { cars: 2, seed: 15 });
    const seatY = set.bench1.seatY;
    const O = makeOhm(scene, createOhm, { x: LAYOUT.benchX + 0.4, z: LAYOUT.benchZ, ry: -Math.PI / 2, n: 3 });
    const old = townie(60, { old: true, beard: true, shirt: 0x8a6a4a, pants: 0x4a3a2a, hairStyle: 'short' });
    old.root.position.set(LAYOUT.benchX + 0.4, 0, LAYOUT.bench2Z); old.root.rotation.y = -Math.PI / 2; scene.add(old.root);
    const oc = wordCounter(old.root, { n: 100, y: old.height + 0.9, style: 'gold' });
    const birds = pigeons(scene, { center: [11.8, LAYOUT.bench2Z + 1], count: 5 });
    return { cr, tr, O, old, oc, birds, seatY };
  },
  update(t, { camera, actions: A }, s) {
    T.tick(t); s.cr.update(t); s.tr.update(t); s.birds.update(t);
    const { ohm, counter } = s.O;
    const sit = sitPose(s.seatY);
    ohm.setPose(A.addPose(A.addPose(sit, A.poseAt([[0, HAND_ON_MOUTH], [5, HAND_ON_MOUTH], [5.8, { shoulderR: [-0.4, 0, -0.1], elbowR: [-1.0, 0, 0], head: [0, 0.6, 0] }], [9.4, { shoulderR: [-0.4, 0, -0.1], elbowR: [-1.0, 0, 0], head: [0, 0.6, 0] }]], t)), A.idle(t, 0.6)));
    ohm.setExpression(t < 5 ? 'sad' : 'thinking', A.isBlinking(t));
    counter.set(3);
    // old man: sits, tosses crumbs now and then, calm smile
    const toss = (t % 2.6) < 0.6 ? Math.sin(((t % 2.6) / 0.6) * Math.PI) : 0;
    s.old.setPose(A.addPose(A.addPose(sitPose(s.seatY), { shoulderR: [-0.7 - toss * 0.6, 0, -0.2], elbowR: [-0.9 + toss * 0.5, 0, 0], shoulderL: [-0.3, 0, 0.1], elbowL: [-0.8, 0, 0] }), A.idle(t + 3, 0.5)));
    s.old.setExpression('smile', A.isBlinking(t, 9));
    s.oc.pop(t > 4.8 && t < 5.2 ? 1.25 : 1);
    cutCam(camera, [
      [0, 3.2, { pos: [5, 6.5, -6], look: [16, 4.2, 4], fov: 40 }, { pos: [7, 6.0, -3], look: [16, 4.4, 4], fov: 36 }],
      [3.2, 6.3, { pos: [6, 5.5, 2], look: [16, 4.2, 6], fov: 40 }, { pos: [6.5, 5.5, 9], look: [16, 4.6, 16], fov: 36 }],
      [6.3, 9.4, { pos: [5, 5.0, 11], look: [16, 4.4, 16.5], fov: 38 }, { pos: [7, 5.2, 12], look: [16, 4.6, 16.5], fov: 34 }],
    ], t);
  },
}, 24.9);
