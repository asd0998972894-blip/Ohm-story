// Shot 17 (59.25-62.50) "บอสคำรามเสียงดัง จนพื้นสั่นสะเทือน!" : roar, falling rocks, heavy camera shake, Ohm stumbles
import * as THREE from 'three';
import { createDungeon } from '../../lib/dungeon.js';
import { createBoss } from '../../lib/monsters.js';
import { createSoundWaves } from '../../lib/fx_sound.js';
import { caveLights, camera, kf, XP, fallingRocks, faceLight } from './common.js';
const START = 59.25, L = (g) => g - START, ROAR = L(59.4), QUAKE = L(60.0);
const STAND = { shoulderL: [-0.1, 0, 0.25], shoulderR: [-0.1, 0, -0.25], elbowL: [-0.4, 0, 0], elbowR: [-0.4, 0, 0], head: [-0.05, 0, 0], torso: [0.05, 0, 0] };
const ROARP = { shoulderL: [-0.6, 0, 1.0], shoulderR: [-0.6, 0, -1.0], elbowL: [-1.2, 0, 0], elbowR: [-1.2, 0, 0], head: [-0.45, 0, 0], torso: [-0.18, 0, 0], hipL: [-0.2, 0, 0.12], kneeL: [0.25, 0, 0], hipR: [-0.2, 0, -0.12], kneeR: [0.25, 0, 0], hipsY: -0.6 };
export default {
  duration: 3.25, mood: 'danger', bloom: 0.6,
  setup({ scene, stage, lights, createOhm }) {
    const d = createDungeon(scene, { kind: 'chamber', torchLights: 2 });
    caveLights(scene, stage, lights, 'chamber', [0, 0, 4]);
    const ohm = createOhm(); ohm.root.position.set(0.4, 0, 14); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    const boss = createBoss(); boss.root.position.set(0, 0, -8); scene.add(boss.root);
    let sd = 5; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    const rocks = fallingRocks(scene, Array.from({ length: 16 }, (_, i) => ({ t0: QUAKE + i * 0.13 + r() * 0.1, x: (r() - 0.5) * 22, z: 14 - r() * 26, size: 0.4 + r() * 0.9 })));
    const roarW = createSoundWaves(scene);
    const fl = faceLight(scene, { color: 0xffd0b0, intensity: 10 }); fl.position.set(3, 7, 20);
    const bl = faceLight(scene, { color: 0xff7a4a, intensity: 30, distance: 30 }); bl.position.set(0, 8, 4);
    return { d, ohm, boss, rocks, roarW };
  },
  update(t, { camera: cam, actions: A }, s) {
    const open = kf(t, [[ROAR - 0.1, 0], [ROAR + 0.3, 1], [2.7, 1], [3.25, 0.4]]);
    s.boss.setPose(A.addPose(A.blendPose(STAND, ROARP, open), { head: [Math.sin(t * 30) * 0.03 * open, 0, 0] }));
    s.boss.setJaw(open); s.boss.setEyes(1, t);
    s.d.update(t, { lavaK: 1, dustFall: 1.2 });
    s.rocks(t);
    s.roarW.update(t, [0, 0.35, 0.7, 1.05, 1.4].map((o) => ({ t0: ROAR + 0.2 + o, pos: [0, 15.5, -5], dir: [0, -0.25, 1], power: 2.2, color: 0xff6a4a })));
    const sway = Math.sin(t * 17) * 0.06 * kf(t, [[QUAKE, 0], [QUAKE + 0.3, 1], [3.25, 0.5]]);
    s.ohm.setPose(A.addPose(A.poseAt([[0, 'alert'], [QUAKE + 0.5, 'alert'], [QUAKE + 0.8, XP.stumble], [3.25, XP.stumble]], t), { torso: [0, 0, sway] }));
    s.ohm.setExpression('scared', false);
    const quake = { t0: QUAKE, amp: 0.35, dur: 2.6, freq: 38 };
    camera(cam, t, { pos: kf(t, [[0, [7, 4.2, 27]], [3.25, [6, 4.6, 25]]]), look: kf(t, [[0, [0, 7.5, 0]], [3.25, [0, 8, 0]]]), fov: 46, shakes: [{ t0: ROAR, amp: 0.12, dur: 0.6 }, quake] });
  },
};
