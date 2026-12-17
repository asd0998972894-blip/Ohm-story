// RESOLVE: on the hill behind the village Ohm looks to the horizon where the four kingdoms' castles stand; he clenches
// his fist and the white light glows. Crane up over his shoulder.
import * as THREE from 'three';
import * as W from '../../lib/world.js';
import { dur, palmMark, setCam, L3 } from './common.js';
const CASTLES = [
  { x: -120, z: -250, wall: 0x5a2a22, roof: 0xc02010, flag: 0xff6020 },
  { x: -40, z: -290, wall: 0xdde4ee, roof: 0x2a6ad8, flag: 0x4ad8ff },
  { x: 40, z: -290, wall: 0xe8f0e0, roof: 0x3a9a6a, flag: 0x9affc0 },
  { x: 120, z: -250, wall: 0x8a6a4a, roof: 0x5a4030, flag: 0xffb040 },
];
export default {
  duration: dur(19), mood: 'sunset', bloom: 0.5, aperture: 0.0006,
  setup({ scene, createOhm, lib, lights }) {
    lights.key.position.set(-10, 8, -20); lights.key.intensity = 2.4; lights.key.color.set(0xffc080); lights.hemi.intensity = 0.8;
    scene.background.set(0xe8a070); scene.fog.color.set(0xd8a080); scene.fog.near = 80; scene.fog.far = 600;
    W.nature.ground(scene, { size: 600, color: 0x4a7a3a, hills: 9, flatR: 40, tuftArea: 40 });
    W.nature.mound(scene, { x: 0, z: 0, w: 30, d: 30, h: 2.2, kind: 'grass', color: 0x4a7a3a, seed: 5 });
    const cs = CASTLES.map((c, i) => { const g = W.castle(scene, c.x, c.z, { ...c, s: 1.3, seed: i }); return g; });
    for (let i = 0; i < 6; i++) W.mountain(scene, -300 + i * 120, -380 - (i % 2) * 40, { h: 70 + (i % 3) * 20, w: 90, color: 0x8a7a8a, snow: 0xeeeef4, seed: i + 1 });
    const r = lib.rng(9), spots = [];
    for (let i = 0; i < 260; i++) { const x = (r() - 0.5) * 360, z = -50 - r() * 120; if (Math.abs(x) < 8 && z > -60) continue; spots.push([x, 0, z, 0.9 + r() * 0.6]); }
    W.instancedTrees(scene, spots, { color: 0x2f6a34 });
    const ohm = createOhm(); ohm.root.position.set(0, 2.1, 0); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    lights.key.castShadow = true;
    const mark = palmMark(ohm);
    const glow = W.haloSprite(0xffffff, 1); scene.add(glow);
    return { cs, ohm, mark, glow, hp: new THREE.Vector3() };
  },
  update(t, { camera, actions: A }, { cs, ohm, mark, glow, hp }) {
    const D = dur(19), fist = A.progress(t, 2.4, 3.2, A.ease.out);
    let pose = A.blendPose(A.POSES.relaxed, { shoulderL: [-0.5, 0, 0.25], elbowL: [-1.6, 0, 0], head: [-0.06, 0, 0], torso: [-0.04, 0, 0] }, fist);
    ohm.setPose(A.addPose(pose, A.idle(t))); ohm.setExpression(fist > 0.5 ? 'determined' : 'serious', A.isBlinking(t));
    mark.set(0.6 + fist * 1.2, t);
    W.ohmHand(ohm, 'L').getWorldPosition(hp); glow.position.copy(hp); glow.material.opacity = fist * 0.5; glow.scale.setScalar(2 + fist * 2);
    cs.forEach((c) => c.update(t));
    const k = A.progress(t, 0, D, A.ease.inOut);
    setCam(camera, L3(A, [1.2, 8.4, 9], [1.6, 13, 13], k), L3(A, [0, 4.0, -60], [0, 4, -260], k), A.lerp(40, 40, k), t);
  },
};
