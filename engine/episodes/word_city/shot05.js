// Scene 5 (10.3 s): kid safe, hugs mum. Ohm's mouth is zipped (0). The old man stands, walks over and gives Ohm a
// glowing orb of his 100 saved words; Ohm's counter climbs back to 100 (gold), the old man's goes to 0 - he just smiles.
// VO: l18 0.3 (pause end 1.37) | l19 3.1 | l20 4.5 (pause end 5.81) | l21 7.1
import * as THREE from 'three';
import * as T from '../../lib/toonworld.js';
import { buildSet, crowd, wordCounter, mouthZip, townie, cutCam, makeOhm, sitPose, LAYOUT, W } from './common.js';

const OHM = [13.8, 4], OLD_END = [14.2, 10.2];

import { withSubs } from './subs.js';

export default withSubs({
  duration: 10.3, mood: 'day', bloom: 0.35,
  setup({ scene, stage, lights, createOhm }) {
    const set = buildSet(scene, stage, lights, { mode: 'day', seed: 4 });
    const cr = crowd(scene, { seed: 5, skip: [22] });
    const car = T.car(set.S.root, { x: 1.8, z: 1, ry: 0, type: 'sedan', color: 0x3a6ad8, mode: 'day', seed: 31 });
    const O = makeOhm(scene, createOhm, { x: OHM[0], z: OHM[1], ry: -Math.PI / 2, n: 0 });
    O.zip.set(1);
    const old = townie(60, { old: true, beard: true, shirt: 0x8a6a4a, pants: 0x4a3a2a, hairStyle: 'short' }); scene.add(old.root);
    const oc = wordCounter(old.root, { n: 100, y: old.height + 0.9, style: 'gold' });
    const oz = mouthZip(old.head);
    const kid = townie(70, { kid: true, shirt: 0xf2c94c, pants: 0x24486a, skin: 0xf5d0b5, hair: 0x4a2e1a }); kid.root.position.set(15, 0, 11); kid.root.rotation.y = Math.PI / 2; scene.add(kid.root);
    wordCounter(kid.root, { n: 64, y: kid.height + 0.8, size: 0.9 });
    const mom = townie(71, { hairStyle: 'long', shirt: 0xbb6bd9, skin: 0xf5d0b5, hair: 0x4a2e1a }); mom.root.position.set(17.6, 0, 11.5); mom.root.rotation.y = -Math.PI / 2; scene.add(mom.root);
    wordCounter(mom.root, { n: 0, y: mom.height + 1.0 }); mouthZip(mom.head).set(1);
    // orb of words
    const orb = new THREE.Group(); scene.add(orb);
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 2), new THREE.MeshBasicMaterial({ color: 0xffe27a, toneMapped: false })); orb.add(core);
    const halo = T.glowSprite(orb, { color: 0xffd040, size: 4, intensity: 2 });
    const light = new THREE.PointLight(0xffd060, 30, 14); orb.add(light);
    const sparks = []; for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.12), new THREE.MeshBasicMaterial({ color: 0xfff2b0, toneMapped: false })); orb.add(m); sparks.push(m); }
    return { cr, car, O, old, oc, oz, kid, mom, orb, sparks, seatY: set.bench1.seatY };
  },
  update(t, { camera, actions: A }, s) {
    T.tick(t); s.cr.update(t);
    // car rolls away slowly from t=3
    const cz = 1 + Math.max(0, t - 3) ** 2 * 1.2; s.car.group.position.z = cz; s.car.update(cz, { speed: 1 });
    // kid + mum hug
    s.mom.root.position.x = 17.6 - A.progress(t, 0, 0.8) * 1.4;
    const HUG = { shoulderL: [-1.3, -0.5, 0], elbowL: [-0.9, 0, 0], shoulderR: [-1.3, 0.5, 0], elbowR: [-0.9, 0, 0] };
    s.mom.setPose(A.addPose(A.addPose(HUG, { torso: [0.3, 0, 0], hipsY: -0.2, hipL: [-0.3, 0, 0], hipR: [-0.3, 0, 0], kneeL: [0.4, 0, 0], kneeR: [0.4, 0, 0] }), A.idle(t, 0.6)));
    s.mom.setExpression('happy', false);
    s.kid.setPose(A.addPose({ shoulderL: [-2.4, 0, 0.3], elbowL: [-0.4, 0, 0], shoulderR: [-2.4, 0, -0.3], elbowR: [-0.4, 0, 0], head: [-0.3, 0, 0] }, A.idle(t, 0.6)));
    s.kid.setExpression('happy', false);
    // old man: sit -> stand (3.1-3.9) -> walk to Ohm (3.9-5.0) -> hands out -> pat (7.4-8.6)
    const old = s.old;
    const p = A.progress(t, 3.9, 5.0, A.ease.inOut);
    const sx = LAYOUT.benchX + 0.4 + (OLD_END[0] - LAYOUT.benchX - 0.4) * p, sz = LAYOUT.bench2Z + (OLD_END[1] - LAYOUT.bench2Z) * p;
    old.root.position.set(sx, 0, sz);
    old.root.rotation.y = t < 3.9 ? -Math.PI / 2 : t < 5.0 ? -Math.PI / 2 - A.progress(t, 3.9, 4.4) * (Math.PI / 2 + 0.25) : Math.PI - 0.1;
    const GIVE = { shoulderL: [-1.3, -0.3, 0], elbowL: [-0.5, 0, 0], shoulderR: [-1.3, 0.3, 0], elbowR: [-0.5, 0, 0] };
    const PAT = { shoulderR: [-1.6, 0.2, -0.1], elbowR: [-0.3, 0, 0] };
    let op = A.poseAt([[0, sitPose(s.seatY)], [3.1, sitPose(s.seatY)], [3.9, 'relaxed'], [5.0, 'relaxed'], [5.3, GIVE], [6.6, GIVE], [7.2, 'relaxed'], [7.6, PAT], [8.6, PAT], [9.1, 'relaxed']], t);
    if (t > 3.9 && t < 5.0) op = A.addPose(op, A.walk(t, { speed: 1.3, amount: 0.8 }));
    old.setPose(A.addPose(op, A.idle(t + 3, 0.5)));
    old.setExpression(t < 3 ? 'smile' : 'happy', A.isBlinking(t, 9));
    s.oc.set(t < 5.0 ? 100 : 100 - 100 * A.progress(t, 5.0, 5.8, A.ease.linear), t < 5.8 ? 'gold' : 'zero');
    s.oz.set(A.progress(t, 6.0, 6.3));
    // orb: forms in the old man's hands 4.9, rises, flies to Ohm 5.3-5.9, bursts into his counter
    const from = new THREE.Vector3(OLD_END[0], 5.2, OLD_END[1] - 2.4), to = new THREE.Vector3(OHM[0], 7.2, OHM[1]);
    const k = A.progress(t, 5.3, 5.9);
    s.orb.position.copy(from).lerp(to, k); s.orb.position.y += Math.sin(k * Math.PI) * 1.5;
    const vis = t > 4.9 && t < 6.0;
    s.orb.visible = vis; s.orb.scale.setScalar(vis ? Math.min(1, (t - 4.9) / 0.3) * (1 + 0.1 * Math.sin(t * 20)) : 0.001);
    s.sparks.forEach((m, i) => { const a = t * 4 + i * 0.63; m.position.set(Math.cos(a) * 1.1, Math.sin(a * 1.3) * 0.8, Math.sin(a) * 1.1); });
    // Ohm
    const { ohm, counter, zip } = s.O;
    ohm.root.rotation.y = t < 3.2 ? -Math.PI / 2 : -Math.PI / 2 + A.progress(t, 3.2, 4.2) * (Math.PI / 2);
    ohm.setPose(A.addPose(A.poseAt([[0, 'relaxed'], [1.4, { head: [0.25, 0, 0], shoulderL: [0.1, 0, 0.1], shoulderR: [0.1, 0, -0.1] }], [3.2, { head: [0.25, 0, 0] }], [4.0, 'relaxed'], [5.6, 'lookUp'], [6.2, 'shocked'], [7.0, 'relaxed'], [9.5, { shoulderR: [-0.4, 0, -0.2], elbowR: [-1.4, 0, 0] }]], t), A.idle(t)));
    ohm.setExpression(t < 4.4 ? 'sad' : t < 5.9 ? 'surprised' : 'happy', A.isBlinking(t));
    const up = A.progress(t, 5.9, 6.8, A.ease.out);
    counter.set(t < 5.9 ? 0 : 100 * up, t < 5.9 ? 'zero' : 'gold'); counter.pop(t > 5.9 && t < 6.9 ? 1.15 + 0.1 * Math.sin(t * 25) : 1);
    zip.set(1 - A.progress(t, 5.9, 6.1));
    cutCam(camera, [
      [0, 1.4, { pos: [9, 5, 20], look: [15.5, 3.6, 11], fov: 40 }, { pos: [10, 5, 18.5], look: [15.5, 3.8, 11], fov: 38 }],
      [1.4, 3.0, { pos: [8.2, 5.4, 2.4], look: [13.8, 5.3, 4], fov: 34 }, { pos: [9.2, 5.4, 2.8], look: [13.8, 5.3, 4], fov: 30 }],
      [3.0, 4.4, { pos: [5.5, 5.4, 11], look: [16, 4.4, 16], fov: 40 }, { pos: [6.5, 5.5, 10.5], look: [15.5, 4.8, 14.5], fov: 40 }],
      [4.4, 7.0, { pos: [9.5, 7, -4], look: [14, 5.6, 8], fov: 42 }, { pos: [10, 7, -2.5], look: [14, 5.8, 8], fov: 40 }],
      [7.0, 10.3, { pos: [9.5, 6.4, 15], look: [13.8, 5.6, 5], fov: 38 }, { pos: [10.5, 6.2, 13], look: [13.8, 5.6, 5], fov: 34 }],
    ], t);
  },
}, 46.3);
