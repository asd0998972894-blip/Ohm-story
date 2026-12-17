// TORCHES: from the palace wall (Ohm's point of view) we see the ridge north of the city: thousands of torches flare up
// left to right (ignite 80.96 = local 2.7), then red eyes (82.28 = local 4.0) (78.30-84.10).
import * as THREE from 'three';
import * as F from '../../lib/fireland.js';
import { dur, setCam, L3, applyLook, fireValley, armyRidge, RIDGE, WALLTOP } from './common.js';
export default {
  duration: dur(19), mood: 'night', bloom: 0.75, aperture: 0.0002,
  setup({ stage, scene, lib, lights, createOhm }) {
    applyLook(stage, scene, lights, 'night');
    const V = fireValley(scene, lib, { night: true, darkTowers: [] }); armyRidge(scene);
    const pts = []; for (let i = 0; i <= 8; i++) { const x = 112 - i * 28; pts.push([x, RIDGE.h, RIDGE.z + 10 + Math.sin(i * 1.3) * 3]); }
    const H = F.torchHorde(scene, pts, { n: 2400, rows: 7, rowDz: -3, t0: 1.0, dur: 2.5, seed: 9, size: 4.2, eyeSize: 1.5 });
    const ohm = createOhm(); ohm.root.position.copy(WALLTOP); ohm.root.visible = false; scene.add(ohm.root);
    const warm = new THREE.PointLight(0xff8a4a, 26, 22, 1.4); warm.position.set(WALLTOP.x + 2, WALLTOP.y + 7, WALLTOP.z + 6); scene.add(warm);
    const moon = new THREE.DirectionalLight(0x8a9ad0, 1.1); moon.position.set(-60, 90, -220); moon.target.position.set(0, 40, 60); scene.add(moon, moon.target);
    return { V, H, ohm };
  },
  update(t, { camera, actions: A }, { V, H, ohm }) {
    V.update(t + 23, 1); H.update(t, 1);
    ohm.setPose(A.addPose(A.blendPose(A.POSES.relaxed, A.POSES.alert, A.progress(t, 2.4, 3.2, A.ease.out)), A.idle(t))); ohm.setExpression('serious', false);
    const k = A.progress(t, 0, dur(19), A.ease.inOut), pan = A.progress(t, 1.2, 4.6, A.ease.inOut);
    setCam(camera, L3(A, [1.5, 40.0, -104.0], [1.0, 39.0, -100.0], k), [A.lerp(10, -22, pan), A.lerp(45.5, 46.5, k), RIDGE.z], A.lerp(21, 18, k), t);
  },
  focusOn() { return new THREE.Vector3(0, 46, 95); },
};
