// Scene 4 (12 s): the ball rolls into the road, the kid runs after it, a car comes, mum (0 words, zipped) can't shout,
// Ohm stands up and spends his last 3 words: "ระวัง! รถมา!". Kid jumps back, car stops.
// VO: l13 0.2 | l14 2.6 (pause end 3.77) | l15 4.85 | l16 7.6 | l17 9.45 (pause end 10.12)
import * as THREE from 'three';
import * as T from '../../lib/toonworld.js';
import { buildSet, crowd, wordCounter, mouthZip, townie, cutCam, makeOhm, sitPose, LAYOUT, ringBurst, W } from './common.js';

const BALL0 = [18.5, 10], KID0 = [20.5, 10.5];
const ballX = (t) => t < 0.9 ? BALL0[0] : t < 2.9 ? BALL0[0] - 12.5 * (1 - Math.pow(1 - (t - 0.9) / 2.0, 2)) : 6.0;
const carZ = (t) => t < 10 ? -230 + 22 * t : -10 + 22 * Math.min(1, t - 10) - 11 * Math.pow(Math.min(1, t - 10), 2);

import { withSubs } from './subs.js';

export default withSubs({
  duration: 12, mood: 'day', bloom: 0.3,
  setup({ scene, stage, lights, createOhm }) {
    const set = buildSet(scene, stage, lights, { mode: 'day', seed: 4 });
    const cr = crowd(scene, { seed: 4, skip: [22] });
    const threat = T.car(set.S.root, { x: 1.8, z: -70, ry: 0, type: 'sedan', color: 0x3a6ad8, mode: 'day', seed: 31 });
    const O = makeOhm(scene, createOhm, { x: LAYOUT.benchX + 0.4, z: LAYOUT.benchZ, ry: -Math.PI / 2, n: 3 });
    const old = townie(60, { old: true, beard: true, shirt: 0x8a6a4a, pants: 0x4a3a2a, hairStyle: 'short' });
    old.root.position.set(LAYOUT.benchX + 0.4, 0, LAYOUT.bench2Z); old.root.rotation.y = -Math.PI / 2; scene.add(old.root);
    wordCounter(old.root, { n: 100, y: old.height + 0.9, style: 'gold' });
    const kid = townie(70, { kid: true, shirt: 0xf2c94c, pants: 0x24486a, skin: 0xf5d0b5, hair: 0x4a2e1a }); scene.add(kid.root);
    const kc = wordCounter(kid.root, { n: 64, y: kid.height + 0.8, size: 0.9 });
    const mom = townie(71, { hairStyle: 'long', shirt: 0xbb6bd9, skin: 0xf5d0b5, hair: 0x4a2e1a }); mom.root.position.set(20.5, 0, 13.5); mom.root.rotation.y = -Math.PI / 2 - 0.3; scene.add(mom.root);
    wordCounter(mom.root, { n: 0, y: mom.height + 1.0 });
    const mz = mouthZip(mom.head); mz.set(1);
    const b = T.ball(scene, { x: BALL0[0], z: BALL0[1], radius: 0.3 * W });
    const rings = ringBurst(scene, { color: 0xffe27a });
    return { cr, threat, O, old, kid, kc, mom, b, rings, seatY: set.bench1.seatY };
  },
  update(t, { camera, actions: A }, s) {
    T.tick(t); s.cr.update(t);
    // car
    const cz = carZ(t); s.threat.group.position.z = cz; const v = t < 10 ? 22 : 22 * Math.max(0, 1 - (t - 10));
    s.threat.update(t < 10 ? t * 22 : 220 + (cz + 10), { speed: 1 }); s.threat.group.position.y = t > 10 && t < 11 ? 0.02 * Math.sin(t * 60) : 0;
    s.threat.group.rotation.x = t > 10 && t < 10.9 ? -0.03 : 0;
    const carWorldZ = cz * W;
    // ball
    const bx = ballX(t); let bz = BALL0[1];
    let bxx = bx, by = 0.3 * W;
    if (t > 4.6 && t < 10.0) { bxx = s.kid.root.position.x - 0.6; by = 3.0; bz = s.kid.root.position.z + 1.0; }   // in kid's hands
    if (t >= 10.0) { const k = A.progress(t, 10.0, 10.6); bxx = 7 + k * 6; bz = 11; by = 3.0; }
    s.b.group.position.set(bxx, by, bz); s.b.mesh.rotation.z = (BALL0[0] - bx) / (0.3 * W);
    // kid
    const kid = s.kid;
    if (t < 2.6) {
      kid.root.position.set(KID0[0], 0, KID0[1]); kid.root.rotation.y = -Math.PI / 2;
      kid.setPose(A.addPose(A.poseAt([[0, 'relaxed'], [0.6, { hipR: [0.5, 0, 0], kneeR: [0.6, 0, 0] }], [0.9, { hipR: [-0.9, 0, 0], kneeR: [0.1, 0, 0], shoulderL: [-0.5, 0, 0.3] }], [1.4, 'relaxed'], [2.6, 'relaxed']], t), A.idle(t, 1.2)));
      kid.setExpression(t > 0.9 && t < 2.6 ? 'happy' : 'smile', A.isBlinking(t, 2));
    } else if (t < 4.4) {
      const k = A.progress(t, 2.6, 4.4, A.ease.linear);
      kid.root.position.set(KID0[0] - k * 13, 0, KID0[1]); kid.root.rotation.y = -Math.PI / 2;
      kid.setPose(A.walk(t, { speed: 2.4, run: true })); kid.setExpression('happy', false);
    } else if (t < 10.0) {
      kid.root.position.set(7.5, 0, KID0[1]); kid.root.rotation.y = -Math.PI / 2 + A.progress(t, 5.2, 6.0) * 0.6;
      kid.setPose(A.addPose(A.poseAt([[4.4, 'crouch'], [5.0, { shoulderL: [-1.2, 0.4, 0], elbowL: [-0.8, 0, 0], shoulderR: [-1.2, -0.4, 0], elbowR: [-0.8, 0, 0], head: [0.4, 0, 0] }], [10, { shoulderL: [-1.2, 0.4, 0], elbowL: [-0.8, 0, 0], shoulderR: [-1.2, -0.4, 0], elbowR: [-0.8, 0, 0], head: [0.4, 0, 0] }]], t), A.idle(t, 1)));
      kid.setExpression('smile', A.isBlinking(t, 2));
    } else {
      const k = A.progress(t, 10.0, 10.6, A.ease.out);
      kid.root.position.set(7.5 + k * 5.5, k < 1 ? Math.sin(k * Math.PI) * 1.2 : 0, KID0[1]); kid.root.rotation.y = Math.PI / 2 * (k > 0.3 ? 1 : -1);
      kid.setPose(k < 1 ? A.walk(t, { speed: 2.6, run: true }) : A.addPose('shocked' && A.POSES.shocked, A.idle(t))); kid.setExpression('scared', false);
      kid.root.rotation.y = k < 1 ? Math.PI / 2 : -Math.PI / 2;
    }
    // mum
    s.mom.setPose(A.addPose(A.poseAt([[0, 'relaxed'], [4.6, 'relaxed'], [5.1, { shoulderR: [-1.5, 0, -0.2], elbowR: [-0.1, 0, 0], shoulderL: [-1.2, 0, 0.4], elbowL: [-0.4, 0, 0], torso: [0.12, 0, 0] }], [10.2, { shoulderR: [-1.5, 0, -0.2], elbowR: [-0.1, 0, 0], shoulderL: [-1.2, 0, 0.4], elbowL: [-0.4, 0, 0], torso: [0.12, 0, 0] }], [10.8, 'relaxed']], t), A.idle(t * 1.5, 1.5)));
    s.mom.setExpression(t < 2.6 ? 'smile' : t < 10.6 ? 'scared' : 'sad', A.isBlinking(t, 6));
    // old man watches
    s.old.setPose(A.addPose(A.addPose(sitPose(s.seatY), { head: [0, t > 3 ? -0.5 : 0, 0], torso: [t > 9.5 ? -0.1 : 0, 0, 0] }), A.idle(t + 3, 0.5)));
    s.old.setExpression(t < 3 ? 'smile' : 'surprised', A.isBlinking(t, 9));
    // Ohm
    const { ohm, counter, zip } = s.O;
    const sit = A.addPose(sitPose(s.seatY), { shoulderR: [-0.4, 0, -0.1], elbowR: [-1.0, 0, 0] });
    const SHOUT = { shoulderR: [-1.4, 0.2, -0.6], elbowR: [-0.2, 0, 0], shoulderL: [-1.2, -0.2, 0.6], elbowL: [-0.3, 0, 0], torso: [0.18, 0, 0], head: [-0.15, 0, 0] };
    const ox = t < 8.3 ? LAYOUT.benchX + 0.4 : LAYOUT.benchX + 0.4 - A.progress(t, 8.3, 9.3) * 2.6;
    ohm.root.position.set(ox, 0, LAYOUT.benchZ);
    let pose = A.poseAt([[0, sit], [3.0, sit], [3.6, A.addPose(sit, { head: [0, 0, 0], torso: [0.1, 0, 0] })], [7.7, A.addPose(sit, { torso: [0.1, 0, 0] })], [8.3, 'alert'], [9.3, 'alert'], [9.45, SHOUT], [12, SHOUT]], t);
    if (t > 8.3 && t < 9.3) pose = A.addPose(pose, A.walk(t, { speed: 1.6, amount: 0.8 }));
    ohm.setPose(A.addPose(pose, A.idle(t)));
    ohm.setExpression(t < 3 ? 'neutral' : t < 7.6 ? 'scared' : t < 9.45 ? 'determined' : t < 10.8 ? 'angry' : 'surprised', t < 9 && A.isBlinking(t));
    const n = 3 - [9.55, 10.15, 10.45].filter((x) => t >= x).length;
    counter.set(n); counter.pop([9.55, 10.15, 10.45].some((x) => t >= x && t < x + 0.2) ? 1.3 : 1);
    zip.set(A.progress(t, 10.6, 10.9, A.ease.out));
    s.rings.group.position.set(ox - 1, 5.0, LAYOUT.benchZ); s.rings.group.rotation.y = -Math.PI / 2;
    s.rings.update(t < 9.45 ? 0 : (t - 9.45) / 1.4);
    cutCam(camera, [
      [0, 2.5, { pos: [2, 6.5, 22], look: [17, 3, 9], fov: 42 }, { pos: [2.5, 6, 20], look: [12, 2.5, 9.5], fov: 42 }],
      [2.5, 4.8, { pos: [16, 5, 26], look: [6, 3, -30], fov: 40 }, { pos: [15.5, 5, 24], look: [6, 3, -30], fov: 38 }],
      [4.8, 7.5, { pos: [13.5, 6.4, 7.5], look: [20.5, 5.6, 13.5], fov: 38 }, { pos: [14.5, 6.3, 8.5], look: [20.5, 5.6, 13.5], fov: 34 }],
      [7.5, 9.4, { pos: [8.5, 5.4, 7.5], look: [16, 4.6, 4], fov: 40 }, { pos: [9.5, 5.8, 6.5], look: [14, 5.4, 4], fov: 36 }],
      [9.4, 10.1, { pos: [7.5, 5.6, -6.5], look: [12.5, 5.2, 4], fov: 42 }, { pos: [8, 5.6, -5.5], look: [12.5, 5.2, 4], fov: 38 }, A.ease.out],
      [10.1, 10.9, { pos: [24, 10, -2], look: [7, 3, 8], fov: 44 }, { pos: [23, 10, -1], look: [7, 3, 8], fov: 42 }],
      [10.9, 12, { pos: [-2, 3, 36], look: [9.5, 2.8, 6], fov: 42 }, { pos: [-1.5, 3, 34], look: [9.5, 2.8, 6], fov: 42 }],
    ], t);
  },
}, 34.3);
