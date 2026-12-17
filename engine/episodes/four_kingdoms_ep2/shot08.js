// THE ARMY FOLLOWS THE LIGHT: red-eyed soldiers with torches march out of the night forest toward the temple.
import * as THREE from 'three';
import * as W from '../../lib/world.js';
import { dur, army, HOLD, setCam, L3 } from './common.js';
export default {
  duration: dur(8), mood: 'mystery', bloom: 0.55,
  setup({ scene, lib, lights }) {
    lights.key.intensity = 1.6; scene.fog.far = 160;
    W.forest(scene, lib, { seed: 82, zMin: -60, zMax: 80, path: 9, n: 200 });
    const T = W.temple(scene, { x: 0, z: 0 });
    const a = army(scene, { rows: 3, cols: 3, z0: 34, dx: 3.6, dz: 4.2, torchIdx: [0, 2, 4, 6, 8] });
    const embers = lib.particles(scene, { count: 200, area: 24, height: 10, color: 0xff8a3a, size: 0.08, seed: 8 }); embers.points.position.set(0, 0, 36);
    return { T, a, embers };
  },
  update(t, { camera, actions: A }, { T, a, embers }) {
    a.list.forEach(({ s, ph, z0 }) => { s.root.position.z = z0 - t * 2.3; s.setPose(A.addPose(A.walk(t + ph, { speed: 0.9 }), HOLD)); s.setExpression('angry'); });
    a.torches.forEach((f) => f.update(t)); embers.update(t, { fall: -1.2, drift: 0.6 }); embers.points.position.z = 36 - t * 2.3;
    T.door.material.emissiveIntensity = 0.9 + Math.sin(t * 2) * 0.2;
    const k = A.progress(t, 0, dur(8), A.ease.inOut);
    setCam(camera, L3(A, [7.5, 1.3, 20], [5.0, 1.8, 16], k), L3(A, [0, 6, 34], [0, 8, 4], k), 44, t);
  },
};
